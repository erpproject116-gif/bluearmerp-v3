package purchases

import (
	"context"
	"regexp"
	"strconv"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"
)

// BillWithholdingLine is a proposed WHT row for purchases seed / modal apply.
// tax_code_id is set when ATC/code matches an active tenant withholding code.
type BillWithholdingLine struct {
	TaxCodeID  *int64  `json:"tax_code_id,omitempty"`
	ATCCode    string  `json:"atc_code,omitempty"`
	Code       string  `json:"code,omitempty"`
	RatePct    float64 `json:"rate_pct,omitempty"`
	BaseAmount float64 `json:"base_amount"`
	Matched    bool    `json:"matched"`
	RawSnippet string  `json:"raw_snippet,omitempty"`
}

var (
	// ATC codes such as WI010 / WC010 / WE170.
	billATCStrictRe = regexp.MustCompile(`(?i)\b(W[ICEW][A-Z0-9]{2,5})\b`)
	billEWTRateRe   = regexp.MustCompile(`(?i)(?:ewt|cwt|withholding(?:\s+tax)?|creditable\s+withholding)\s*(?:@|at|:)?\s*(\d+(?:\.\d+)?)\s*%`)
	billTaxBaseRe   = regexp.MustCompile(`(?i)(?:taxable\s+base|ewt\s*base|withholding\s*base|base\s*amount)\s*[:#]?\s*([\d,]+(?:\.\d{1,2})?)`)
)

type whtCodeRow struct {
	ID      int64
	Code    string
	ATC     string
	RatePct float64
}

func extractBillWithholdingHints(fullText string) []BillWithholdingLine {
	hints := make([]BillWithholdingLine, 0, 4)
	seenATC := map[string]struct{}{}

	rate := 0.0
	if m := billEWTRateRe.FindStringSubmatch(fullText); len(m) > 1 {
		rate, _ = strconv.ParseFloat(m[1], 64)
	}
	base := 0.0
	if m := billTaxBaseRe.FindStringSubmatch(fullText); len(m) > 1 {
		base = parseLooseMoney(m[1])
	}

	for _, m := range billATCStrictRe.FindAllStringSubmatch(fullText, 8) {
		atc := strings.ToUpper(strings.ReplaceAll(strings.TrimSpace(m[1]), " ", ""))
		if atc == "" {
			continue
		}
		if _, ok := seenATC[atc]; ok {
			continue
		}
		seenATC[atc] = struct{}{}
		hints = append(hints, BillWithholdingLine{
			ATCCode:    atc,
			RatePct:    rate,
			BaseAmount: base,
			RawSnippet: m[0],
		})
	}

	// If EWT mentioned with a rate/base but no ATC, still propose a review row.
	if len(hints) == 0 && (rate > 0 || base > 0 || billEWTRateRe.MatchString(fullText)) {
		hints = append(hints, BillWithholdingLine{
			RatePct:    rate,
			BaseAmount: base,
			RawSnippet: "ewt",
		})
	}
	if len(hints) > 10 {
		hints = hints[:10]
	}
	return hints
}

func matchBillWithholdingCodes(ctx context.Context, pool *pgxpool.Pool, tenantID int64, hints []BillWithholdingLine) []BillWithholdingLine {
	if len(hints) == 0 {
		return hints
	}
	codes, err := loadActiveWithholdingCodes(ctx, pool, tenantID)
	if err != nil || len(codes) == 0 {
		return hints
	}
	out := make([]BillWithholdingLine, 0, len(hints))
	for _, h := range hints {
		matched := h
		if row, ok := findWHTCode(codes, h.ATCCode, h.RatePct); ok {
			id := row.ID
			matched.TaxCodeID = &id
			matched.Code = row.Code
			matched.ATCCode = firstNonEmpty(h.ATCCode, row.ATC)
			if matched.RatePct <= 0 {
				matched.RatePct = row.RatePct
			}
			matched.Matched = true
		}
		out = append(out, matched)
	}
	return out
}

func loadActiveWithholdingCodes(ctx context.Context, pool *pgxpool.Pool, tenantID int64) ([]whtCodeRow, error) {
	rows, err := pool.Query(ctx, `
		select id, code, coalesce(atc_code,''), rate_pct::float8
		from public.fin_withholding_tax_codes
		where tenant_id = $1 and active = true
		order by coalesce(atc_code, code)`, tenantID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []whtCodeRow
	for rows.Next() {
		var r whtCodeRow
		if err := rows.Scan(&r.ID, &r.Code, &r.ATC, &r.RatePct); err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

func findWHTCode(codes []whtCodeRow, atc string, rate float64) (whtCodeRow, bool) {
	atc = strings.ToUpper(strings.TrimSpace(atc))
	if atc != "" {
		for _, c := range codes {
			if strings.EqualFold(c.ATC, atc) || strings.EqualFold(c.Code, atc) {
				return c, true
			}
		}
	}
	// Rate-only fallback when a single code shares that rate.
	if rate > 0 {
		var hits []whtCodeRow
		for _, c := range codes {
			if almostEqualRate(c.RatePct, rate) {
				hits = append(hits, c)
			}
		}
		if len(hits) == 1 {
			return hits[0], true
		}
	}
	return whtCodeRow{}, false
}

func almostEqualRate(a, b float64) bool {
	d := a - b
	if d < 0 {
		d = -d
	}
	return d < 0.05
}

func parseLooseMoney(raw string) float64 {
	s := strings.ReplaceAll(strings.TrimSpace(raw), ",", "")
	v, _ := strconv.ParseFloat(s, 64)
	return v
}

func firstNonEmpty(a, b string) string {
	if strings.TrimSpace(a) != "" {
		return a
	}
	return b
}
