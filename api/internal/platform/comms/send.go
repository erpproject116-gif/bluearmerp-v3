package comms

import (
	"context"
	"encoding/base64"
	"fmt"
	"log"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/outbox"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/tenantguard"
)

// TemplateVars are substituted into email templates ({{key}}).
type TemplateVars map[string]string

// EmailFileAttachment is a binary file to attach to outbound mail.
type EmailFileAttachment struct {
	Filename    string
	ContentType string
	Data        []byte
}

// SendDocumentEmailParams configures a document email send.
type SendDocumentEmailParams struct {
	TenantID         int64
	SentByUserID     *int64
	DocType          string
	DocID            int64
	ToAddrs          []string
	CcAddrs          []string
	Subject          string
	BodyText         string
	BodyIsHTML       bool
	AttachmentName   string
	AttachmentData   []byte
	AttachmentType   string
	ExtraAttachments []EmailFileAttachment
	TemplateVars     TemplateVars
}

// SendDocumentEmail logs the send, enqueues outbox delivery, and drains pending events.
func SendDocumentEmail(ctx context.Context, pool *pgxpool.Pool, p SendDocumentEmailParams) (SentMessage, error) {
	if tenantguard.IsDemo(ctx, pool, p.TenantID) {
		log.Printf("comms: skip document email for demo tenant %d", p.TenantID)
		return SentMessage{}, fmt.Errorf("email sending is disabled on demo workspaces")
	}
	to := trimAddrs(p.ToAddrs)
	if len(to) == 0 {
		return SentMessage{}, fmt.Errorf("at least one recipient is required")
	}
	cc := trimAddrs(p.CcAddrs)

	subject := strings.TrimSpace(p.Subject)
	body := strings.TrimSpace(p.BodyText)
	bodyIsHTML := p.BodyIsHTML
	if subject == "" {
		subject = DefaultDocumentSubject(p.TemplateVars)
	}
	if body == "" {
		body = DefaultDocumentBody(p.TemplateVars)
		if body != "" {
			bodyIsHTML = false
		}
	}
	if subject == "" || body == "" {
		tplSubject, tplBody, err := loadEmailTemplate(ctx, pool, p.TenantID, p.DocType)
		if err != nil {
			return SentMessage{}, err
		}
		if subject == "" {
			subject = applyTemplate(tplSubject, p.TemplateVars)
		}
		if body == "" {
			body = applyTemplate(tplBody, p.TemplateVars)
			bodyIsHTML = false
		}
	}
	if subject == "" {
		subject = fmt.Sprintf("%s #%d", p.DocType, p.DocID)
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return SentMessage{}, err
	}
	defer tx.Rollback(ctx)

	sentID, err := InsertSentMessageTx(ctx, tx, InsertSentMessageParams{
		TenantID:     p.TenantID,
		Channel:      "email",
		DocType:      p.DocType,
		DocID:        p.DocID,
		ToAddrs:      to,
		CcAddrs:      cc,
		Subject:      subject,
		BodyText:     body,
		SentByUserID: p.SentByUserID,
	})
	if err != nil {
		return SentMessage{}, err
	}
	if err := InsertThreadLinkTx(ctx, tx, sentID, p.DocType, p.DocID); err != nil {
		return SentMessage{}, err
	}

	payload := documentEmailPayload{
		SentMessageID: sentID,
		BodyIsHTML:    bodyIsHTML,
	}
	var atts []documentEmailAttachment
	if len(p.AttachmentData) > 0 {
		name := p.AttachmentName
		if name == "" {
			name = "document.pdf"
		}
		ct := p.AttachmentType
		if ct == "" {
			ct = "application/pdf"
		}
		atts = append(atts, documentEmailAttachment{
			Name:   name,
			Type:   ct,
			Base64: base64.StdEncoding.EncodeToString(p.AttachmentData),
		})
		// Legacy single-attachment fields for older workers.
		payload.AttachmentName = name
		payload.AttachmentType = ct
		payload.AttachmentBase64 = atts[0].Base64
	}
	for _, extra := range p.ExtraAttachments {
		if len(extra.Data) == 0 {
			continue
		}
		name := strings.TrimSpace(extra.Filename)
		if name == "" {
			name = "attachment"
		}
		ct := strings.TrimSpace(extra.ContentType)
		if ct == "" {
			ct = "application/octet-stream"
		}
		atts = append(atts, documentEmailAttachment{
			Name:   name,
			Type:   ct,
			Base64: base64.StdEncoding.EncodeToString(extra.Data),
		})
	}
	payload.Attachments = atts

	key := fmt.Sprintf("document.email:%s:%d:%d", p.DocType, p.DocID, sentID)
	if err := outbox.EnqueueTx(ctx, tx, p.TenantID, "document.email", key, payload); err != nil {
		return SentMessage{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return SentMessage{}, err
	}

	_ = DrainOutbox(ctx, pool)
	sm, err := loadSentMessage(ctx, pool, p.TenantID, sentID)
	if err != nil {
		return SentMessage{}, err
	}
	if sm.Status == "failed" {
		msg := "Email delivery failed"
		if sm.ErrorMessage != nil && strings.TrimSpace(*sm.ErrorMessage) != "" {
			msg = strings.TrimSpace(*sm.ErrorMessage)
		}
		return sm, fmt.Errorf("%s", msg)
	}
	if sm.Status == "pending" {
		return sm, fmt.Errorf("email queued but not delivered yet (check SMTP/Gmail configuration)")
	}
	return sm, nil
}

// DefaultDocumentSubject builds "{item_name} {doc_type} - {company_name}".
func DefaultDocumentSubject(vars TemplateVars) string {
	item := strings.TrimSpace(vars["item_name"])
	doc := strings.TrimSpace(vars["doc_type"])
	company := strings.TrimSpace(vars["company_name"])
	head := strings.TrimSpace(strings.Join([]string{item, doc}, " "))
	if company != "" {
		if head != "" {
			return head + " - " + company
		}
		return company
	}
	return head
}

// DefaultDocumentBody builds a plain-text summary from template vars when no body is provided.
func DefaultDocumentBody(vars TemplateVars) string {
	party := strings.TrimSpace(vars["customer_name"])
	if party == "" {
		party = strings.TrimSpace(vars["supplier_name"])
	}
	doc := strings.TrimSpace(vars["doc_type"])
	if doc == "" {
		doc = "document"
	}
	ref := strings.TrimSpace(vars["reference_no"])
	company := strings.TrimSpace(vars["company_name"])
	total := strings.TrimSpace(vars["grand_total"])
	item := strings.TrimSpace(vars["item_name"])
	date := strings.TrimSpace(vars["doc_date"])

	var b strings.Builder
	if party != "" {
		fmt.Fprintf(&b, "Dear %s,\n\n", party)
	} else {
		b.WriteString("Hello,\n\n")
	}
	if ref != "" {
		fmt.Fprintf(&b, "Please find attached our %s %s. A summary is below.\n\n", doc, ref)
	} else {
		fmt.Fprintf(&b, "Please find attached our %s. A summary is below.\n\n", doc)
	}
	if ref != "" {
		fmt.Fprintf(&b, "%s no.: %s\n", doc, ref)
	}
	if date != "" {
		fmt.Fprintf(&b, "Date: %s\n", date)
	}
	if party != "" {
		fmt.Fprintf(&b, "Party: %s\n", party)
	}
	if item != "" {
		fmt.Fprintf(&b, "Item: %s\n", item)
	}
	if total != "" {
		fmt.Fprintf(&b, "Grand total: %s\n", total)
	}
	b.WriteString("\nThe PDF document is attached to this email.\n")
	if company != "" {
		fmt.Fprintf(&b, "\nThank you,\n%s\n", company)
	} else {
		b.WriteString("\nThank you.\n")
	}
	return strings.TrimSpace(b.String())
}

func loadEmailTemplate(ctx context.Context, pool *pgxpool.Pool, tenantID int64, docType string) (subject, body string, err error) {
	err = pool.QueryRow(ctx, `
		select subject_tpl, body_tpl
		from public.com_email_templates
		where tenant_id = $1 and doc_type = $2`, tenantID, docType).Scan(&subject, &body)
	if err == pgx.ErrNoRows {
		return "", "", nil
	}
	return subject, body, err
}

func applyTemplate(tpl string, vars TemplateVars) string {
	out := tpl
	for k, v := range vars {
		out = strings.ReplaceAll(out, "{{"+k+"}}", v)
	}
	return out
}

func trimAddrs(addrs []string) []string {
	var out []string
	seen := map[string]bool{}
	for _, a := range addrs {
		a = strings.TrimSpace(a)
		if a == "" || seen[strings.ToLower(a)] {
			continue
		}
		seen[strings.ToLower(a)] = true
		out = append(out, a)
	}
	return out
}

// ParseAddrs splits comma/semicolon-separated addresses.
func ParseAddrs(raw string) []string {
	raw = strings.ReplaceAll(raw, ";", ",")
	parts := strings.Split(raw, ",")
	var out []string
	for _, p := range parts {
		p = strings.TrimSpace(p)
		if p != "" {
			out = append(out, p)
		}
	}
	return out
}
