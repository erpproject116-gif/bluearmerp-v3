package purchases

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/quotation"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

type billPageText struct {
	Page   int     `json:"page"`
	Text   string  `json:"text"`
	Width  float64 `json:"width,omitempty"`
	Height float64 `json:"height,omitempty"`
}

type billParseRequest struct {
	Pages []billPageText `json:"pages"`
}

type billMatchRequest struct {
	Lines     []quotation.ParsedRfqLine `json:"lines"`
	PartnerID *int64                    `json:"partner_id,omitempty"`
}

type partnerCandidate struct {
	ID          int64  `json:"id"`
	PartnerCode string `json:"partner_code"`
	CompanyName string `json:"company_name"`
	TIN         string `json:"tin,omitempty"`
}

func parseBillImport(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Not authenticated.", "ERR_UNAUTHORIZED")
			return
		}
		var body billParseRequest
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			response.Validation(w, map[string]string{"body": "Invalid JSON."})
			return
		}
		if len(body.Pages) == 0 {
			response.Validation(w, map[string]string{"pages": "At least one page is required."})
			return
		}

		pages := make([]quotation.RfqPageInput, len(body.Pages))
		var b strings.Builder
		for i, p := range body.Pages {
			pages[i] = quotation.RfqPageInput{Page: p.Page, Text: p.Text, Width: p.Width, Height: p.Height}
			if b.Len() > 0 {
				b.WriteByte('\n')
			}
			b.WriteString(p.Text)
		}
		fullText := b.String()
		docType := quotation.ClassifyRfqDocument(pages, nil)
		blocked, reason := billImportBlockedReason(docType, fullText)
		if blocked {
			response.OK(w, map[string]any{
				"document_type":  string(docType),
				"blocked":        true,
				"blocked_reason": reason,
				"header":         BillHeader{},
				"lines":          []any{},
				"line_count":     0,
			}, "Document rejected for bill import.")
			return
		}

		header := extractBillHeader(fullText)
		result, _ := quotation.ParseRfqDeterministic(pages, nil, quotation.RfqParseOptions{})
		lines := result.Lines
		if len(lines) > 200 {
			lines = lines[:200]
		}

		candidates := lookupVendorCandidates(r.Context(), pool, tu.TenantID, header)
		whtHints := extractBillWithholdingHints(fullText)
		whtLines := matchBillWithholdingCodes(r.Context(), pool, tu.TenantID, whtHints)
		response.OK(w, map[string]any{
			"document_type":      string(docType),
			"blocked":            false,
			"header":             header,
			"lines":              lines,
			"line_count":         len(lines),
			"table_detected":     result.TableDetected,
			"partner_candidates": candidates,
			"withholding_lines":  whtLines,
		}, "Bill parsed.")
	}
}

func matchBillImportItems(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tu, ok := auth.FromContext(r.Context())
		if !ok {
			response.Err(w, http.StatusUnauthorized, "Not authenticated.", "ERR_UNAUTHORIZED")
			return
		}
		var body billMatchRequest
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			response.Validation(w, map[string]string{"body": "Invalid JSON."})
			return
		}
		var partnerID int64
		if body.PartnerID != nil {
			partnerID = *body.PartnerID
		}
		if len(body.Lines) > 200 {
			body.Lines = body.Lines[:200]
		}
		out := quotation.MatchRfqLines(r.Context(), pool, tu.TenantID, partnerID, body.Lines)
		response.OK(w, map[string]any{"lines": out}, "Items matched.")
	}
}

// billImportBlockedReason rejects RFQ/BOQ/spec; accepts invoice_like and
// unknown pages that still carry invoice signals.
func billImportBlockedReason(docType quotation.RfqDocumentType, fullText string) (bool, string) {
	switch docType {
	case quotation.RfqDocumentInvoiceLike:
		return false, ""
	case quotation.RfqDocumentRFQ, quotation.RfqDocumentGovernmentSpec,
		quotation.RfqDocumentGovernmentAnnex, quotation.RfqDocumentSpreadsheetBOQ:
		return true, "This looks like an RFQ or BOQ, not a supplier invoice. Use Smart RFQ import instead."
	case quotation.RfqDocumentSpecSheet:
		return true, "This looks like a specification sheet, not a supplier invoice."
	case quotation.RfqDocumentUnknown:
		if hasInvoiceSignals(fullText) {
			return false, ""
		}
		return true, "Could not recognize a supplier invoice or receipt. Check the scan or try a clearer photo."
	default:
		return true, "This document type is not supported for bill import."
	}
}

func lookupVendorCandidates(ctx context.Context, pool *pgxpool.Pool, tenantID int64, header BillHeader) []partnerCandidate {
	out := make([]partnerCandidate, 0, 5)
	tin := strings.TrimSpace(header.VendorTIN)
	name := strings.TrimSpace(header.VendorName)
	if tin == "" && name == "" {
		return out
	}
	if tin != "" {
		rows, err := pool.Query(ctx, `
			select id, partner_code, company_name, coalesce(tin,'')
			from public.inv_partners
			where tenant_id = $1 and deleted_at is null
			  and replace(coalesce(tin,''), '-', '') = replace($2, '-', '')
			order by id
			limit 5`, tenantID, tin)
		if err == nil {
			defer rows.Close()
			for rows.Next() {
				var c partnerCandidate
				if rows.Scan(&c.ID, &c.PartnerCode, &c.CompanyName, &c.TIN) == nil {
					out = append(out, c)
				}
			}
		}
		if len(out) > 0 {
			return out
		}
	}
	if name == "" {
		return out
	}
	rows, err := pool.Query(ctx, `
		select id, partner_code, company_name, coalesce(tin,'')
		from public.inv_partners
		where tenant_id = $1 and deleted_at is null
		  and company_name ilike $2
		order by company_name
		limit 5`, tenantID, "%"+name+"%")
	if err != nil {
		return out
	}
	defer rows.Close()
	for rows.Next() {
		var c partnerCandidate
		if rows.Scan(&c.ID, &c.PartnerCode, &c.CompanyName, &c.TIN) == nil {
			out = append(out, c)
		}
	}
	return out
}
