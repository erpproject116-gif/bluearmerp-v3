package sampledata

import (
	"context"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/config"
)

// LoadStandardForGuestPool loads the standard ph_retail batch for a pre-warmed guest tenant.
// Caller supplies a placeholder owner user row for posting steps that require a user id.
func LoadStandardForGuestPool(ctx context.Context, pool *pgxpool.Pool, cfg config.Config, tenantID, placeholderUserID int64, idempotencyKey string) (int64, error) {
	svc := &Service{Pool: pool, Cfg: cfg}
	actor := auth.TenantUser{
		TenantID:      tenantID,
		AppUserID:     placeholderUserID,
		IsTenantOwner: true,
		IsStoreAdmin:  true,
		TenantRole:    "store_admin",
	}
	idempotencyKey = strings.TrimSpace(idempotencyKey)
	if idempotencyKey == "" {
		return 0, errIdempotencyKey
	}
	// Lite is enough for practice-store UX and is the path that stays stock-balanced today.
	// Standard still appends HR/approvals on top of the same lite docs once stock math is solid.
	return svc.loadInternal(ctx, actor, idempotencyKey, "lite")
}

func (s *Service) loadInternal(ctx context.Context, actor auth.TenantUser, idempotencyKey, tier string) (int64, error) {
	if !s.Enabled() {
		return 0, errEngineDisabled
	}
	tier = strings.ToLower(strings.TrimSpace(tier))
	if tier != "lite" && tier != "standard" {
		return 0, errInvalidTier
	}
	batchID, alreadyLoaded, err := s.reserveBatch(ctx, actor, idempotencyKey, tier)
	if err != nil {
		return batchID, err
	}
	if alreadyLoaded {
		return batchID, nil
	}
	return s.finishLoad(ctx, actor, batchID, tier)
}