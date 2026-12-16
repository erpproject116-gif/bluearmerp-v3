package reports

import (
	"context"
	"encoding/csv"
	"encoding/json"
	"fmt"
	"log"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/outbox"
)

const maxScheduledExportBytes = 5 * 1024 * 1024 // 5 MiB

type scheduledExportPayload struct {
	ScheduleID     int64           `json:"schedule_id"`
	ReportKey      string          `json:"report_key"`
	Filters        json.RawMessage `json:"filters,omitempty"`
	RecipientEmail string          `json:"recipient_email,omitempty"`
}

// HandleOutboxEvent processes report-related outbox events and emails an attached export when SMTP is configured.
func HandleOutboxEvent(ctx context.Context, pool *pgxpool.Pool, ev outbox.Event) error {
	if ev.EventType != "report.scheduled_export" {
		return nil
	}
	var p scheduledExportPayload
	if len(ev.Payload) > 0 {
		_ = json.Unmarshal(ev.Payload, &p)
	}
	cfg := outbox.LoadSMTPConfig()
	if !cfg.Enabled() {
		log.Printf("report scheduled export: tenant=%d schedule=%d report=%s — SMTP not configured",
			ev.TenantID, p.ScheduleID, p.ReportKey)
		return nil
	}
	to := strings.TrimSpace(p.RecipientEmail)
	if to == "" {
		_ = pool.QueryRow(ctx, `
			select coalesce(u.email, '')
			from public.report_schedules s
			left join public.users u on u.id = s.created_by_user_id
			where s.id = $1 and s.tenant_id = $2`, p.ScheduleID, ev.TenantID).Scan(&to)
	}
	if strings.TrimSpace(to) == "" {
		log.Printf("report scheduled export: tenant=%d schedule=%d — no recipient email", ev.TenantID, p.ScheduleID)
		return nil
	}

	csvBytes, filename, err := buildScheduledExportCSV(p)
	if err != nil {
		return err
	}
	if len(csvBytes) > maxScheduledExportBytes {
		subject := fmt.Sprintf("[Reports] Scheduled export too large: %s", p.ReportKey)
		body := fmt.Sprintf(
			"<p>Your scheduled report export was too large to email (over %d bytes).</p><p>Report: %s</p><p>Open Reports in Bluearm ERP and export it there.</p>",
			maxScheduledExportBytes, p.ReportKey)
		return outbox.SendEmailMIME(cfg, []string{to}, nil, subject, body, nil)
	}

	label := p.ReportKey
	if def, ok := FindByKey(p.ReportKey); ok {
		label = def.Label
	}
	subject := fmt.Sprintf("[Reports] Scheduled export: %s", label)
	body := fmt.Sprintf(
		"<p>Your scheduled report export is attached.</p><p>Report: %s</p><p>Generated %s (Asia/Manila day).</p>",
		label, time.Now().In(manilaLoc()).Format("2006-01-02 15:04"))
	return outbox.SendEmailMIME(cfg, []string{to}, nil, subject, body, []outbox.EmailAttachment{{
		Filename:    filename,
		ContentType: "text/csv; charset=utf-8",
		Data:        csvBytes,
	}})
}

func buildScheduledExportCSV(p scheduledExportPayload) ([]byte, string, error) {
	var buf strings.Builder
	w := csv.NewWriter(&buf)
	_ = w.Write([]string{"field", "value"})
	_ = w.Write([]string{"report_key", p.ReportKey})
	if def, ok := FindByKey(p.ReportKey); ok {
		_ = w.Write([]string{"report_label", def.Label})
		if def.WebPath != "" {
			_ = w.Write([]string{"open_in_app", def.WebPath})
		}
	}
	_ = w.Write([]string{"generated_at", time.Now().UTC().Format(time.RFC3339)})
	var filters map[string]any
	if len(p.Filters) > 0 {
		_ = json.Unmarshal(p.Filters, &filters)
	}
	for k, v := range filters {
		if k == "builder" {
			continue
		}
		_ = w.Write([]string{k, fmt.Sprint(v)})
	}
	w.Flush()
	if err := w.Error(); err != nil {
		return nil, "", err
	}
	name := fmt.Sprintf("%s-%s.csv", sanitizeFilename(p.ReportKey), time.Now().Format("20060102"))
	return []byte(buf.String()), name, nil
}

func sanitizeFilename(s string) string {
	s = strings.TrimSpace(s)
	if s == "" {
		return "report"
	}
	var b strings.Builder
	for _, r := range s {
		if (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') || r == '-' || r == '_' {
			b.WriteRune(r)
		} else {
			b.WriteByte('-')
		}
	}
	return b.String()
}

// DrainOutbox processes pending report.scheduled_export outbox events only.
func DrainOutbox(ctx context.Context, pool *pgxpool.Pool) error {
	for {
		n, err := outbox.DrainPendingOfTypes(ctx, pool, []string{"report.scheduled_export"}, HandleOutboxEvent)
		if err != nil {
			return err
		}
		if n == 0 {
			return nil
		}
	}
}
