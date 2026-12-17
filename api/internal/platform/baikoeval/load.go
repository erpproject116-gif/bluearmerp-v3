package baikoeval

import (
	"context"
	"errors"
	"fmt"
	"os"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var ErrNotDemoTenant = errors.New("tenant is not a demo company; pass --i-confirm-test-company to override")

// EnsureDemoTenant refuses non-demo tenants unless override is set.
func EnsureDemoTenant(ctx context.Context, tx pgx.Tx, tenantID int64, confirm bool) error {
	var isDemo bool
	err := tx.QueryRow(ctx, `select coalesce(is_demo, false) from public.tenants where id = $1`, tenantID).Scan(&isDemo)
	if err != nil {
		return fmt.Errorf("could not read company: %w", err)
	}
	if !isDemo && !confirm {
		return ErrNotDemoTenant
	}
	return nil
}

// LoadClips reads voice usage rows and optional transcript matches.
func LoadClips(ctx context.Context, tx pgx.Tx, tenantID int64, userID *int64, from, to time.Time, clipScripts []string) ([]VoiceClipRow, error) {
	args := []any{tenantID, from, to}
	userFilter := ""
	if userID != nil && *userID > 0 {
		userFilter = " and v.user_id = $4 "
		args = append(args, *userID)
	}
	q := `
		select v.seconds, coalesce(v.model,''), coalesce(v.est_cost_php,0),
		       (
		         select m.content from public.copilot_messages m
		         join public.copilot_sessions s on s.id = m.session_id
		         where s.tenant_id = v.tenant_id
		           and (v.user_id is null or s.user_id = v.user_id)
		           and m.role = 'user'
		           and m.created_at >= v.created_at
		           and m.created_at <= v.created_at + interval '120 seconds'
		         order by m.created_at asc
		         limit 1
		       ) as heard
		from public.copilot_voice_usage v
		where v.tenant_id = $1
		  and v.created_at >= $2 and v.created_at < $3` + userFilter + `
		order by v.created_at asc`
	rows, err := tx.Query(ctx, q, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []VoiceClipRow
	for rows.Next() {
		var r VoiceClipRow
		var heard *string
		if err := rows.Scan(&r.Seconds, &r.Model, &r.CostPHP, &heard); err != nil {
			return nil, err
		}
		if heard != nil {
			r.WhatBaikoHeard = strings.TrimSpace(*heard)
		}
		out = append(out, r)
	}
	for i := range out {
		if i < len(clipScripts) {
			out[i].WhatWasSaid = clipScripts[i]
		}
	}
	return out, rows.Err()
}

// LoadRuns reads copilot_runs and related question/tools for D10.
func LoadRuns(ctx context.Context, tx pgx.Tx, tenantID int64, userID *int64, from, to time.Time) ([]RunRow, error) {
	args := []any{tenantID, from, to}
	userFilter := ""
	if userID != nil && *userID > 0 {
		userFilter = " and r.user_id = $4 "
		args = append(args, *userID)
	}
	q := `
		select r.id, r.mode, coalesce(r.prompt_tokens,0), coalesce(r.completion_tokens,0),
		       coalesce(r.latency_ms,0), coalesce(r.est_cost_php,0),
		       (
		         select string_agg(s.tool_name, ', ' order by s.seq)
		         from public.copilot_run_steps s where s.run_id = r.id
		       ) as tools,
		       (
		         select m.content from public.copilot_messages m
		         where m.session_id = r.session_id and m.role = 'user'
		           and m.created_at <= r.created_at
		         order by m.created_at desc limit 1
		       ) as question,
		       (
		         select left(m.content, 140) from public.copilot_messages m
		         where m.session_id = r.session_id and m.role = 'assistant'
		           and m.created_at >= r.created_at
		         order by m.created_at asc limit 1
		       ) as answer_short
		from public.copilot_runs r
		where r.tenant_id = $1
		  and r.created_at >= $2 and r.created_at < $3` + userFilter + `
		order by r.created_at asc`
	rows, err := tx.Query(ctx, q, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []RunRow
	for rows.Next() {
		var r RunRow
		var qText, ans, tools *string
		var latencyMs int
		if err := rows.Scan(&r.RunID, &r.Mode, &r.TokensIn, &r.TokensOut, &latencyMs, &r.CostPHP, &tools, &qText, &ans); err != nil {
			return nil, err
		}
		if qText != nil {
			r.Question = *qText
		}
		if ans != nil {
			r.AnswerShort = *ans
		}
		if tools != nil {
			r.ToolsUsed = *tools
		}
		if latencyMs > 0 {
			r.LatencySec = float64(latencyMs) / 1000.0
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

// ReadClipFile reads one line per clip script from an optional file.
func ReadClipFile(path string) ([]string, error) {
	if strings.TrimSpace(path) == "" {
		return DefaultClipScripts, nil
	}
	raw, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	var lines []string
	for _, ln := range strings.Split(string(raw), "\n") {
		ln = strings.TrimSpace(ln)
		if ln == "" || strings.HasPrefix(ln, "#") {
			continue
		}
		lines = append(lines, ln)
	}
	if len(lines) == 0 {
		return DefaultClipScripts, nil
	}
	return lines, nil
}

// WithReadOnlyTx runs fn inside BEGIN READ ONLY.
func WithReadOnlyTx(ctx context.Context, pool *pgxpool.Pool, fn func(pgx.Tx) error) error {
	tx, err := pool.BeginTx(ctx, pgx.TxOptions{AccessMode: pgx.ReadOnly, IsoLevel: pgx.RepeatableRead})
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	if err := fn(tx); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

// ParseManilaTime parses a local Manila timestamp (no zone in string).
func ParseManilaTime(s string) (time.Time, error) {
	loc, err := time.LoadLocation("Asia/Manila")
	if err != nil {
		return time.Time{}, err
	}
	s = strings.TrimSpace(s)
	for _, layout := range []string{"2006-01-02T15:04:05", "2006-01-02T15:04", "2006-01-02 15:04:05", "2006-01-02 15:04"} {
		if t, err := time.ParseInLocation(layout, s, loc); err == nil {
			return t, nil
		}
	}
	return time.Time{}, fmt.Errorf("invalid Manila time %q", s)
}