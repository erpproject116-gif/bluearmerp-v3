package demoonboard

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"strings"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/config"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/outbox"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

var reminderTiers = []int16{11, 4, 1}

type reminderCandidate struct {
	SignupID     int64
	Email        string
	TenantID     int64
	LeadTenantID *int64
	LeadID       *int64
	DaysLeft     int
}

// postRemind sends demo expiry reminder emails (11 / 4 / 1 days left) for email-based demos.
func (s *service) postRemind(w http.ResponseWriter, r *http.Request) {
	secret := strings.TrimSpace(s.cfg.DemoJobSecret)
	if secret == "" {
		response.Err(w, http.StatusServiceUnavailable, "Demo job secret not configured.", "ERR_UNAVAILABLE")
		return
	}
	if strings.TrimSpace(r.Header.Get("X-Demo-Job-Secret")) != secret {
		response.Err(w, http.StatusUnauthorized, "Invalid job secret.", "ERR_UNAUTHORIZED")
		return
	}

	ctx := r.Context()
	sent, skipped, err := s.runDemoReminders(ctx)
	if err != nil {
		response.Err(w, http.StatusInternalServerError, "Failed to process demo reminders.", "ERR_INTERNAL")
		return
	}
	response.OK(w, map[string]any{"sent": sent, "skipped": skipped}, "OK")
}

func (s *service) runDemoReminders(ctx context.Context) (sent, skipped int, err error) {
	if !outbox.MailConfigured() {
		log.Printf("demoonboard: remind skipped — mail not configured")
		return 0, 0, nil
	}

	includeBooking, bookingURL := bookingHandoffFromConfig(s.cfg)

	rows, err := s.pool.Query(ctx, `
		select ds.id, ds.email, t.id,
		       ds.lead_tenant_id, ds.lead_id,
		       greatest(0, ceil(extract(epoch from (t.demo_expires_at - now())) / 86400.0))::int as days_left
		from public.demo_signups ds
		join public.tenants t on t.id = ds.tenant_id
		where ds.status = 'provisioned'
		  and t.is_demo = true
		  and t.guest_auth_user_id is null
		  and t.demo_expires_at is not null
		  and t.demo_expires_at > now()`)
	if err != nil {
		return 0, 0, err
	}
	defer rows.Close()

	for rows.Next() {
		var c reminderCandidate
		if err := rows.Scan(&c.SignupID, &c.Email, &c.TenantID, &c.LeadTenantID, &c.LeadID, &c.DaysLeft); err != nil {
			return sent, skipped, err
		}
		for _, tier := range reminderTiers {
			if int(tier) != c.DaysLeft {
				continue
			}
			var exists bool
			if err := s.pool.QueryRow(ctx,
				`select exists(select 1 from public.demo_reminders where demo_signup_id = $1 and tier = $2)`,
				c.SignupID, tier).Scan(&exists); err != nil {
				return sent, skipped, err
			}
			if exists {
				skipped++
				continue
			}
			subject, body := reminderEmail(int(tier), c.DaysLeft, includeBooking, bookingURL)
			if err := outbox.DeliverText(c.Email, subject, body); err != nil {
				log.Printf("demoonboard: remind signup %d tier %d: %v", c.SignupID, tier, err)
				continue
			}
			if _, err := s.pool.Exec(ctx, `
				insert into public.demo_reminders (demo_signup_id, tier) values ($1, $2)`,
				c.SignupID, tier); err != nil {
				log.Printf("demoonboard: remind track signup %d tier %d: %v", c.SignupID, tier, err)
				continue
			}
			s.appendReminderLeadNote(ctx, c, tier)
			sent++
		}
	}
	return sent, skipped, rows.Err()
}

func bookingHandoffFromConfig(cfg config.Config) (include bool, url string) {
	url = strings.TrimSpace(cfg.BookingURL)
	include = cfg.BookingCtaEnabled && strings.HasPrefix(url, "https://") && len(url) > len("https://")
	return include, url
}

// reminderEmail builds subject and plain-text body for a reminder tier.
func reminderEmail(tier, daysLeft int, includeBooking bool, bookingURL string) (subject, body string) {
	subject = fmt.Sprintf("Your Bluearm practice store — %d day(s) left", daysLeft)
	body = fmt.Sprintf(
		"Hi,\n\nYour free practice store demo expires in %d day(s).\n\nYou can keep exploring until it closes, or start a new demo anytime from our site.\n",
		daysLeft,
	)
	if includeBooking {
		body += fmt.Sprintf("\nBook a free consultation: %s\n", bookingURL)
	}
	body += "\n— Bluearm ERP\n"
	return subject, body
}

func (s *service) appendReminderLeadNote(ctx context.Context, c reminderCandidate, tier int16) {
	if c.LeadTenantID == nil || c.LeadID == nil {
		return
	}
	line := fmt.Sprintf("\n[reminder] Demo expiry reminder sent (tier %d days, %d days left).", tier, c.DaysLeft)
	_, _ = s.pool.Exec(ctx, `
		update public.crm_leads
		set notes = coalesce(notes, '') || $3,
		    updated_at = now()
		where tenant_id = $1 and id = $2`,
		*c.LeadTenantID, *c.LeadID, line)
}