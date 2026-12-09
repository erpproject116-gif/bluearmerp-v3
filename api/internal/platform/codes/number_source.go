package codes

import (
	"context"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5"
)

// NumberSource controls how document and master codes are allocated.
// Zero value keeps legacy behaviour: allocate_tenant_code only.
type NumberSource struct {
	Prefix   string // e.g. SMP-
	Series   string // e.g. smp:sa_sales — stored in tenant_code_sequences.entity_type
	Explicit string // when set, use as-is and skip counters
}

func (s NumberSource) entityType(defaultEntity string) string {
	if strings.TrimSpace(s.Series) != "" {
		return strings.TrimSpace(s.Series)
	}
	return defaultEntity
}

// AllocateCode returns a document or master code without touching real counters when Explicit is set
// or when Series is an smp:-style isolated series.
func AllocateCode(ctx context.Context, tx pgx.Tx, tenantID int64, defaultEntity string, src NumberSource) (string, error) {
	explicit := strings.TrimSpace(src.Explicit)
	if explicit != "" {
		return explicit, nil
	}
	entity := src.entityType(defaultEntity)
	var code string
	if err := tx.QueryRow(ctx, `select public.allocate_tenant_code($1, $2)`, tenantID, entity).Scan(&code); err != nil {
		return "", err
	}
	if p := strings.TrimSpace(src.Prefix); p != "" && !strings.HasPrefix(code, p) {
		code = p + code
	}
	return code, nil
}

// DeleteSampleSeries removes counter rows created under smp: entity types / sequence keys for a tenant.
func DeleteSampleSeries(ctx context.Context, tx pgx.Tx, tenantID int64) error {
	if _, err := tx.Exec(ctx, `
		delete from public.tenant_code_sequences
		where tenant_id = $1 and entity_type like 'smp:%'`, tenantID); err != nil {
		return fmt.Errorf("tenant_code_sequences: %w", err)
	}
	if _, err := tx.Exec(ctx, `
		delete from public.tenant_daily_sequences
		where tenant_id = $1 and sequence_key like 'smp:%'`, tenantID); err != nil {
		return fmt.Errorf("tenant_daily_sequences: %w", err)
	}
	return nil
}