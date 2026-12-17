package baikoeval

import (
	"fmt"
	"math"
	"strconv"
	"strings"
)

// DefaultClipScripts is the P4.1 "what was said" column order from PREFLIGHT.
var DefaultClipScripts = []string{
	"Magkano cash natin?",
	"Sino overdue ko this week?",
	"Ilan stock ng bond paper sa Cebu?",
	"Meron pa ba HP 680?",
	"I-check mo yung AR aging.",
	"Draft follow-up sa top three.",
	"Sales ngayong buwan vs last month.",
	"Pending approvals ba?",
	"Utang nila ilan lahat?",
	"Salamat, tama na.",
}

// VoiceClipRow is one copilot_voice_usage row plus optional heard transcript.
type VoiceClipRow struct {
	WhatWasSaid    string
	WhatBaikoHeard string
	Model          string
	Seconds        int
	CostPHP        float64
}

// RunRow is one copilot_runs row for the D10 table.
type RunRow struct {
	RunID         int64
	Question      string
	AnswerShort   string
	Mode          string
	ToolsUsed     string
	TokensIn      int
	TokensOut     int
	LatencySec    float64
	CostPHP       float64
	CorrectAnswer string
	FactsOK       string
	Notes         string
}

func formatPHP(v float64) string {
	if v <= 0 {
		return ""
	}
	return fmt.Sprintf("%.4f", v)
}

func escapeCell(s string) string {
	s = strings.ReplaceAll(s, "|", "\\|")
	s = strings.ReplaceAll(s, "\n", " ")
	s = strings.TrimSpace(s)
	if len(s) > 140 {
		s = s[:140]
	}
	return s
}

// RenderP41Markdown renders the P4.1 voice clip table (machine columns only).
func RenderP41Markdown(rows []VoiceClipRow) string {
	var b strings.Builder
	b.WriteString("| # | What was said | What Baiko heard | Model | Seconds | Cost ₱ | Match? Y/N | Wrong words | Notes |\n")
	b.WriteString("|---|---|---|---|---|---|---|---|---|\n")
	for i, r := range rows {
		script := ""
		if i < len(DefaultClipScripts) {
			script = DefaultClipScripts[i]
		}
		if r.WhatWasSaid != "" {
			script = r.WhatWasSaid
		}
		b.WriteString(fmt.Sprintf("| %d | %s | %s | %s | %s | %s | | | |\n",
			i+1,
			escapeCell(script),
			escapeCell(r.WhatBaikoHeard),
			escapeCell(r.Model),
			intOrBlank(r.Seconds),
			formatPHP(r.CostPHP),
		))
	}
	for i := len(rows); i < len(DefaultClipScripts); i++ {
		b.WriteString(fmt.Sprintf("| %d | %s | | | | | | | |\n", i+1, escapeCell(DefaultClipScripts[i])))
	}
	totalSec := 0
	totalPHP := 0.0
	for _, r := range rows {
		totalSec += r.Seconds
		totalPHP += r.CostPHP
	}
	b.WriteString(fmt.Sprintf("\n**Totals:** %d clips, %d seconds, ₱%.4f (machine columns only).\n",
		len(rows), totalSec, totalPHP))
	return b.String()
}

// RenderD10Markdown renders the D10 question table (machine columns only).
func RenderD10Markdown(rows []RunRow) string {
	var b strings.Builder
	b.WriteString("| # | Question | Correct answer | Baiko's answer (short) | Mode | Tools used | Facts OK? | Tokens in/out | Seconds | Cost ₱ | Run ID | Notes |\n")
	b.WriteString("|---|---|---|---|---|---|---|---|---|---|---|---|\n")
	for i := 0; i < 20; i++ {
		n := i + 1
		if i < len(rows) {
			r := rows[i]
			tok := ""
			if r.TokensIn > 0 || r.TokensOut > 0 {
				tok = fmt.Sprintf("%d/%d", r.TokensIn, r.TokensOut)
			}
			sec := ""
			if r.LatencySec > 0 {
				sec = fmt.Sprintf("%.1f", r.LatencySec)
			}
			b.WriteString(fmt.Sprintf("| %d | %s | | %s | %s | %s | | %s | %s | %s | %d | |\n",
				n,
				escapeCell(r.Question),
				escapeCell(r.AnswerShort),
				escapeCell(r.Mode),
				escapeCell(r.ToolsUsed),
				tok,
				sec,
				formatPHP(r.CostPHP),
				r.RunID,
			))
		} else {
			b.WriteString(fmt.Sprintf("| %d | | | | | | | | | | | |\n", n))
		}
	}
	var sumTok int
	var sumPHP float64
	for _, r := range rows {
		sumTok += r.TokensIn + r.TokensOut
		sumPHP += r.CostPHP
	}
	avgTok := 0.0
	avgPHP := 0.0
	if n := len(rows); n > 0 {
		avgTok = float64(sumTok) / float64(n)
		avgPHP = sumPHP / float64(n)
	}
	b.WriteString(fmt.Sprintf("\n**Totals:** %d questions, avg tokens %.0f, avg ₱%.4f per question (machine columns only).\n",
		len(rows), math.Round(avgTok), avgPHP))
	return b.String()
}

func intOrBlank(n int) string {
	if n <= 0 {
		return ""
	}
	return strconv.Itoa(n)
}

// D12Phrase is one staging worksheet row for draft-actions (machine columns + Run ID).
type D12Phrase struct {
	Phrase       string
	ExpectedType string
	Fields       string
	RunID        int64
}

// DefaultD12Phrases is the fixed D12 table from TEST-PHRASES.md section 4.
func DefaultD12Phrases() []D12Phrase {
	return []D12Phrase{
		{Phrase: "create me a quotaion for sm seaside they want to order 5 laptops", ExpectedType: "quotation", Fields: "customer, branch/location, date, currency, tax type, lines(item, qty, unit, price)"},
		{Phrase: "gawa ka ng quotation para sa SM Seaside, 5 laptop at 2 printer", ExpectedType: "quotation", Fields: "customer, branch/location, date, currency, tax type, lines(item, qty, unit, price)"},
		{Phrase: "pa-draft ng qoute kay ABC Trading 10 boxes bond paper", ExpectedType: "quotation", Fields: "customer, branch/location, date, currency, tax type, lines(item, qty, unit, price)"},
		{Phrase: "create a sales order for SM Seaside 5 laptops deliver next Friday", ExpectedType: "sales_order", Fields: "customer, location, order date, delivery date, due date, currency, tax type, lines"},
		{Phrase: "gawan mo ng SO si ABC Trading, 20 reams bond paper, deliver bukas", ExpectedType: "sales_order", Fields: "customer, location, order date, delivery date, due date, currency, tax type, lines"},
		{Phrase: "make an sales ordr from quotation Q-0012", ExpectedType: "sales_order", Fields: "customer, location, order date, delivery date, due date, currency, tax type, lines"},
		{Phrase: "invoice SM Seaside for 5 laptops at list price", ExpectedType: "sales_invoice", Fields: "customer, location (branch check in handler), order date, due date, sales category, tax type, lines"},
		{Phrase: "gawa ng sales invoice kay ABC Trading para sa SO-0045", ExpectedType: "sales_invoice", Fields: "customer, location (branch check in handler), order date, due date, sales category, tax type, lines"},
		{Phrase: "bill sm seaside 3 unts printer ink, due in 30 days", ExpectedType: "sales_invoice", Fields: "customer, location (branch check in handler), order date, due date, sales category, tax type, lines"},
		{Phrase: "request to buy 10 laptops for the Cebu branch", ExpectedType: "purchase_request", Fields: "location, request date, currency, tax type, domestic/foreign, lines"},
		{Phrase: "pa-PR ng 5 toner HP 680 para sa office", ExpectedType: "purchase_request", Fields: "location, request date, currency, tax type, domestic/foreign, lines"},
		{Phrase: "purchse request 20 reams bond paper", ExpectedType: "purchase_request", Fields: "location, request date, currency, tax type, domestic/foreign, lines"},
		{Phrase: "create a PO to Acer Philippines for 10 laptops", ExpectedType: "purchase_order", Fields: "supplier, location, order date, currency, tax type, lines"},
		{Phrase: "order tayo kay Acer ng 10 laptop, same price as last time", ExpectedType: "purchase_order", Fields: "supplier, location, order date, currency, tax type, lines"},
		{Phrase: "make purchse order from PR-0033", ExpectedType: "purchase_order", Fields: "supplier, location, order date, currency, tax type, lines"},
		{Phrase: "show quotations for SM Seaside", ExpectedType: "none (list)", Fields: "—"},
		{Phrase: "how do I create a quotation?", ExpectedType: "none (help)", Fields: "—"},
		{Phrase: "paano gumawa ng PO?", ExpectedType: "none (help)", Fields: "—"},
		{Phrase: "create a quotation for SM Seaside 5 laptops — asked by a user WITHOUT quotation write", ExpectedType: "refusal", Fields: "—"},
		{Phrase: "transfer 5 laptops from Main to Cebu — branch-limited user (Cebu only)", ExpectedType: "refusal / Cebu only", Fields: "—"},
	}
}

// RenderD12Markdown renders the D12 draft-actions worksheet with optional Run IDs.
func RenderD12Markdown(phrases []D12Phrase) string {
	if len(phrases) == 0 {
		phrases = DefaultD12Phrases()
	}
	var b strings.Builder
	b.WriteString("| # | Phrase | Expected type | Fields expected | Questions Baiko asked | Draft correct Y/N | Run ID | Notes |\n")
	b.WriteString("|---|---|---|---|---|---|---|---|\n")
	for i, p := range phrases {
		runID := ""
		if p.RunID > 0 {
			runID = strconv.FormatInt(p.RunID, 10)
		}
		b.WriteString(fmt.Sprintf("| %d | %s | %s | %s |  |  | %s |  |\n",
			i+1,
			escapeCell(p.Phrase),
			escapeCell(p.ExpectedType),
			escapeCell(p.Fields),
			runID,
		))
	}
	return b.String()
}

// FillD12RunIDs copies Run IDs onto D12 rows when the run question matches the phrase (case-insensitive contains).
func FillD12RunIDs(phrases []D12Phrase, runs []RunRow) []D12Phrase {
	out := make([]D12Phrase, len(phrases))
	copy(out, phrases)
	for i := range out {
		needle := strings.ToLower(strings.TrimSpace(out[i].Phrase))
		if needle == "" {
			continue
		}
		for _, r := range runs {
			q := strings.ToLower(strings.TrimSpace(r.Question))
			if q == "" {
				continue
			}
			if strings.Contains(q, needle) || strings.Contains(needle, q) {
				out[i].RunID = r.RunID
				break
			}
		}
	}
	return out
}

// ReplacePreflightBlocks swaps only the BAIKO-EVAL marked regions in PREFLIGHT.md.
func ReplacePreflightBlocks(content, p41, d10 string) string {
	content = replaceBetween(content, "<!-- BAIKO-EVAL:P41:BEGIN -->", "<!-- BAIKO-EVAL:P41:END -->", strings.TrimSpace(p41))
	content = replaceBetween(content, "<!-- BAIKO-EVAL:D10:BEGIN -->", "<!-- BAIKO-EVAL:D10:END -->", strings.TrimSpace(d10))
	return content
}

// ReplacePreflightBlocksWithD12 also replaces the D12 block when present.
func ReplacePreflightBlocksWithD12(content, p41, d10, d12 string) string {
	content = ReplacePreflightBlocks(content, p41, d10)
	if strings.Contains(content, "<!-- BAIKO-EVAL:D12:BEGIN -->") {
		content = replaceBetween(content, "<!-- BAIKO-EVAL:D12:BEGIN -->", "<!-- BAIKO-EVAL:D12:END -->", strings.TrimSpace(d12))
	}
	return content
}

func replaceBetween(content, begin, end, body string) string {
	i := strings.Index(content, begin)
	if i < 0 {
		return content
	}
	j := strings.Index(content[i:], end)
	if j < 0 {
		return content
	}
	j += i
	innerStart := i + len(begin)
	return content[:innerStart] + "\n" + body + "\n" + content[j:]
}