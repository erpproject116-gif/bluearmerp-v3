package main

import (
	"context"
	"flag"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/baikoeval"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/config"
)

func main() {
	tenantID := flag.Int64("tenant-id", 0, "tenant id (required)")
	fromStr := flag.String("from", "", "Manila local start time, e.g. 2026-12-20T09:00")
	toStr := flag.String("to", "", "Manila local end time (exclusive), e.g. 2026-12-20T11:00")
	userID := flag.Int64("user-id", 0, "optional user id filter")
	clipsPath := flag.String("clips", "", "optional text file with clip scripts (one per line)")
	outPath := flag.String("out", "", "write markdown report to this file (default: stdout)")
	writePreflight := flag.Bool("write-preflight", false, "replace BAIKO-EVAL blocks in docs/baiko/PREFLIGHT.md")
	confirm := flag.Bool("i-confirm-test-company", false, "allow non-demo tenants")
	flag.Parse()

	if *tenantID <= 0 || *fromStr == "" || *toStr == "" {
		fmt.Fprintln(os.Stderr, "usage: baiko-eval-export --tenant-id ID --from TIME --to TIME [--user-id UID] [--clips file] [--out file] [--write-preflight]")
		os.Exit(2)
	}

	cfg := config.Load()
	if cfg.DatabaseURL == "" {
		fmt.Fprintln(os.Stderr, "database URL not configured (set SUPABASE_URL + SUPABASE_DB_PASSWORD or DATABASE_URL)")
		os.Exit(1)
	}

	from, err := baikoeval.ParseManilaTime(*fromStr)
	if err != nil {
		fmt.Fprintln(os.Stderr, err.Error())
		os.Exit(1)
	}
	to, err := baikoeval.ParseManilaTime(*toStr)
	if err != nil {
		fmt.Fprintln(os.Stderr, err.Error())
		os.Exit(1)
	}
	if !to.After(from) {
		fmt.Fprintln(os.Stderr, "--to must be after --from")
		os.Exit(1)
	}

	clipScripts, err := baikoeval.ReadClipFile(*clipsPath)
	if err != nil {
		fmt.Fprintf(os.Stderr, "clips file: %v\n", err)
		os.Exit(1)
	}

	ctx := context.Background()
	pool, err := pgxpool.New(ctx, cfg.DatabaseURL)
	if err != nil {
		fmt.Fprintf(os.Stderr, "connect: %v\n", err)
		os.Exit(1)
	}
	defer pool.Close()

	var uidPtr *int64
	if *userID > 0 {
		uidPtr = userID
	}

	if err := runExport(ctx, pool, *tenantID, uidPtr, from, to, clipScripts, *confirm, *outPath, *writePreflight); err != nil {
		fmt.Fprintln(os.Stderr, err.Error())
		os.Exit(1)
	}
}

func runExport(ctx context.Context, pool *pgxpool.Pool, tenantID int64, userID *int64, from, to time.Time, clipScripts []string, confirm bool, outPath string, writePreflight bool) error {
	var clips []baikoeval.VoiceClipRow
	var runs []baikoeval.RunRow
	err := baikoeval.WithReadOnlyTx(ctx, pool, func(tx pgx.Tx) error {
		if err := baikoeval.EnsureDemoTenant(ctx, tx, tenantID, confirm); err != nil {
			return err
		}
		var lerr error
		clips, lerr = baikoeval.LoadClips(ctx, tx, tenantID, userID, from, to, clipScripts)
		if lerr != nil {
			return lerr
		}
		runs, lerr = baikoeval.LoadRuns(ctx, tx, tenantID, userID, from, to)
		return lerr
	})
	if err != nil {
		return err
	}

	p41 := baikoeval.RenderP41Markdown(clips)
	d10 := baikoeval.RenderD10Markdown(runs)
	d12Phrases := baikoeval.FillD12RunIDs(baikoeval.DefaultD12Phrases(), runs)
	d12 := baikoeval.RenderD12Markdown(d12Phrases)
	report := strings.Builder{}
	report.WriteString("## P4.1 voice clips (export)\n\n")
	report.WriteString(p41)
	report.WriteString("\n## D10 questions (export)\n\n")
	report.WriteString(d10)
	report.WriteString("\n## D12 draft actions (export)\n\n")
	report.WriteString(d12)
	body := report.String()

	if writePreflight {
		candidates := []string{
			filepath.Join("docs", "baiko", "PREFLIGHT.md"),
			filepath.Join("..", "..", "docs", "baiko", "PREFLIGHT.md"),
		}
		var path string
		for _, c := range candidates {
			if _, err := os.Stat(c); err == nil {
				path = c
				break
			}
		}
		if path == "" {
			return fmt.Errorf("PREFLIGHT.md not found (run from repo root or api/)")
		}
		raw, err := os.ReadFile(path)
		if err != nil {
			return fmt.Errorf("read PREFLIGHT.md: %w", err)
		}
		updated := baikoeval.ReplacePreflightBlocksWithD12(string(raw), p41, d10, d12)
		if err := os.WriteFile(path, []byte(updated), 0o644); err != nil {
			return err
		}
		fmt.Fprintln(os.Stderr, "Updated", path)
		return nil
	}

	if outPath != "" {
		return os.WriteFile(outPath, []byte(body), 0o644)
	}
	fmt.Print(body)
	return nil
}