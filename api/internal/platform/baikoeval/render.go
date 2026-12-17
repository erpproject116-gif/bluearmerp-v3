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

// ReplacePreflightBlocks swaps only the BAIKO-EVAL marked regions in PREFLIGHT.md.
func ReplacePreflightBlocks(content, p41, d10 string) string {
	content = replaceBetween(content, "<!-- BAIKO-EVAL:P41:BEGIN -->", "<!-- BAIKO-EVAL:P41:END -->", strings.TrimSpace(p41))
	content = replaceBetween(content, "<!-- BAIKO-EVAL:D10:BEGIN -->", "<!-- BAIKO-EVAL:D10:END -->", strings.TrimSpace(d10))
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