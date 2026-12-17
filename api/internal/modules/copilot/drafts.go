package copilot

import (
	"context"
	"encoding/json"
	"errors"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
)

var (
	errDraftNotFound = errors.New("draft not found")
	errDraftExpired  = errors.New("draft expired")
	errDraftDecided  = errors.New("draft already decided")
)

type storedDraft struct {
	ID                 string
	TenantID           int64
	UserID             int64
	SessionID          *int64
	RunID              *int64
	DraftType          string
	Payload            map[string]any
	Summary            string
	Reason             string
	Evidence           json.RawMessage
	RequiredPermission string
	Status             string
	IdempotencyKey     *string
	Result             json.RawMessage
	ExpiresAt          time.Time
}

// StoreActionDraft persists a server-built draft and returns its id (30 min TTL).
func StoreActionDraft(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, sessionID *int64, draft actionDraft, reason string) (string, error) {
	return storeActionDraftTTL(ctx, pool, tu, sessionID, draft, reason, 30*time.Minute)
}

// storeActionDraftTTL persists a draft with an explicit expires_at duration from now.
func storeActionDraftTTL(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, sessionID *int64, draft actionDraft, reason string, ttl time.Duration) (string, error) {
	if pool == nil || tu.TenantID <= 0 || tu.AppUserID <= 0 {
		return "", errors.New("invalid store context")
	}
	if ttl <= 0 {
		ttl = 30 * time.Minute
	}
	payload := sanitizeDraftPayload(draft.Type, draft.Payload)
	payloadJSON, _ := json.Marshal(payload)
	summary := strings.TrimSpace(draft.Summary)
	if summary == "" {
		summary = "Review this suggestion."
	}
	if strings.TrimSpace(reason) == "" {
		reason = summary
	}
	evidence := draft.Evidence
	if evidence == nil {
		evidence = []map[string]any{}
	}
	evidenceJSON, _ := json.Marshal(evidence)
	ttlSecs := int64(ttl.Seconds())
	var id string
	err := pool.QueryRow(ctx, `
		insert into public.copilot_action_drafts (
		  tenant_id, user_id, session_id, draft_type, payload, summary, reason, evidence, status, expires_at
		) values ($1, $2, $3, $4, $5::jsonb, $6, $7, $8::jsonb, 'pending', now() + ($9::bigint * interval '1 second'))
		returning id::text`,
		tu.TenantID, tu.AppUserID, sessionID, draft.Type, string(payloadJSON), summary, reason, string(evidenceJSON), ttlSecs,
	).Scan(&id)
	return id, err
}

func loadPendingDraft(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, draftID string) (*storedDraft, error) {
	draftID = strings.TrimSpace(draftID)
	if draftID == "" {
		return nil, errDraftNotFound
	}
	var d storedDraft
	var payload []byte
	var evidence []byte
	var idem *string
	var result []byte
	err := pool.QueryRow(ctx, `
		select id::text, tenant_id, user_id, session_id, run_id, draft_type, payload, summary, reason,
		  evidence, coalesce(required_permission, ''), status, idempotency_key, result, expires_at
		from public.copilot_action_drafts
		where id = $1::uuid and tenant_id = $2 and user_id = $3`,
		draftID, tu.TenantID, tu.AppUserID,
	).Scan(
		&d.ID, &d.TenantID, &d.UserID, &d.SessionID, &d.RunID, &d.DraftType, &payload, &d.Summary, &d.Reason,
		&evidence, &d.RequiredPermission, &d.Status, &idem, &result, &d.ExpiresAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, errDraftNotFound
		}
		return nil, err
	}
	_ = json.Unmarshal(payload, &d.Payload)
	if d.Payload == nil {
		d.Payload = map[string]any{}
	}
	d.Evidence = evidence
	d.IdempotencyKey = idem
	d.Result = result
	if d.Status != "pending" {
		return &d, errDraftDecided
	}
	if time.Now().After(d.ExpiresAt) {
		_, _ = pool.Exec(ctx, `
			update public.copilot_action_drafts set status = 'expired', decided_at = now()
			where id = $1::uuid and tenant_id = $2 and status = 'pending'`, draftID, tu.TenantID)
		return &d, errDraftExpired
	}
	return &d, nil
}

func markDraftApproved(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, draftID, idempotencyKey string, result any) (already bool, err error) {
	resultJSON, _ := json.Marshal(result)
	if strings.TrimSpace(idempotencyKey) != "" {
		var existing string
		// Per-draft idempotency (S2.2): same key on another draft must not short-circuit this one.
		err = pool.QueryRow(ctx, `
			select id::text
			from public.copilot_action_drafts
			where id = $1::uuid and tenant_id = $2 and idempotency_key = $3 and status = 'approved'`,
			draftID, tu.TenantID, idempotencyKey,
		).Scan(&existing)
		if err == nil {
			return true, nil
		}
		if !errors.Is(err, pgx.ErrNoRows) {
			return false, err
		}
	}
	ct, err := pool.Exec(ctx, `
		update public.copilot_action_drafts
		set status = 'approved', decided_at = now(), result = $4::jsonb,
		  idempotency_key = coalesce(nullif($3, ''), idempotency_key)
		where id = $1::uuid and tenant_id = $2 and user_id = $5 and status = 'pending'`,
		draftID, tu.TenantID, idempotencyKey, string(resultJSON), tu.AppUserID,
	)
	if err != nil {
		return false, err
	}
	if ct.RowsAffected() == 0 {
		return false, errDraftDecided
	}
	return false, nil
}

func markDraftDenied(ctx context.Context, pool *pgxpool.Pool, tu auth.TenantUser, draftID string) error {
	ct, err := pool.Exec(ctx, `
		update public.copilot_action_drafts
		set status = 'denied', decided_at = now()
		where id = $1::uuid and tenant_id = $2 and user_id = $3 and status = 'pending'`,
		draftID, tu.TenantID, tu.AppUserID,
	)
	if err != nil {
		return err
	}
	if ct.RowsAffected() == 0 {
		return errDraftNotFound
	}
	return nil
}

func draftToAction(d *storedDraft) actionDraft {
	out := actionDraft{
		Type:    d.DraftType,
		Summary: d.Summary,
		Payload: d.Payload,
		DraftID: d.ID,
		Reason:  d.Reason,
	}
	if len(d.Evidence) > 0 {
		var ev []map[string]any
		if json.Unmarshal(d.Evidence, &ev) == nil {
			out.Evidence = ev
		}
	}
	return out
}
