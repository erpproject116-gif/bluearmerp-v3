package draftengine

import (
	"strings"
	"unicode"
)

// IntentKind is the coarse route from the draft intent gate.
type IntentKind string

const (
	IntentNone     IntentKind = "none"
	IntentDraft    IntentKind = "draft"
	IntentQuestion IntentKind = "question"
	IntentHelp     IntentKind = "help"
)

// IntentResult is the gate decision before classifyIntent / help / ops.
type IntentResult struct {
	Kind      IntentKind
	TypeKey   string // e.g. quotation; empty when not draft
	Supported bool   // false → refuse "not supported yet" (Phase B/C until their phase)
	Score     int
	Reason    string
}

// PhaseBTypes and PhaseCTypes are known to the lexicon but refused until their phase.
var PhaseBTypes = []string{
	"delivery_receipt", "collection", "rfq", "goods_receipt",
	"supplier_bill", "supplier_payment", "stock_transfer", "stock_adjustment",
}

var PhaseCTypes = []string{
	"customer", "supplier", "item", "lead", "follow_up",
	"journal_entry", "expense", "sales_return", "credit_note", "work_order",
}

// GateIntent classifies a user message for draft routing (lexicon + guards).
// modelTieBreak is optional; when nil and the score is unsure, returns IntentNone with Reason "unsure".
func GateIntent(query string, modelTieBreak func(q string) IntentResult) IntentResult {
	lex, err := LoadLexiconV1()
	if err != nil {
		return IntentResult{Kind: IntentNone, Reason: "lexicon_unavailable"}
	}
	norm := normalizeIntentText(query)
	if norm == "" {
		return IntentResult{Kind: IntentNone, Reason: "empty"}
	}

	if isHelpGuard(norm) {
		return IntentResult{Kind: IntentHelp, Reason: "help_guard"}
	}
	if isListOrReadGuard(norm) {
		return IntentResult{Kind: IntentQuestion, Reason: "list_or_read_guard"}
	}

	hasVerb := hasCreateVerb(norm, lex.CreateVerbs)
	typeHits := matchTypeNouns(norm, lex.Types)
	typeHits = preferSpecificTypes(norm, typeHits)

	if !hasVerb && len(typeHits) == 0 {
		return IntentResult{Kind: IntentNone, Reason: "no_create_signal"}
	}

	// Noun without create verb: treat as unsure / not draft (e.g. "quotation for SM" alone is weak).
	if !hasVerb {
		if modelTieBreak != nil {
			return modelTieBreak(query)
		}
		return IntentResult{Kind: IntentNone, Reason: "unsure_no_verb", Score: 1}
	}

	if len(typeHits) == 0 {
		// Create verb but no known type — may be legacy action path; leave to classifyIntent.
		return IntentResult{Kind: IntentNone, Reason: "create_verb_no_type", Score: 2}
	}

	best := typeHits[0]
	supported := IsTypeSupported(best)
	res := IntentResult{
		Kind:      IntentDraft,
		TypeKey:   best,
		Supported: supported,
		Score:     10,
		Reason:    "lexicon_match",
	}
	if !supported {
		res.Reason = "phase_not_enabled"
	}
	return res
}

// preferSpecificTypes disambiguates overlapping hits (e.g. "sales order" vs bare "order").
func preferSpecificTypes(norm string, hits []string) []string {
	if len(hits) == 0 {
		return hits
	}
	joined := " " + norm + " "
	// "make sales ordr from quotation Q-0012" → sales_order, not quotation.
	if strings.Contains(norm, "sales ordr") || strings.Contains(joined, " sales order ") ||
		(strings.Contains(joined, " from quotation ") && (strings.Contains(joined, " sales ") || strings.Contains(joined, " so ") || strings.Contains(norm, "ordr"))) {
		return []string{"sales_order"}
	}
	if strings.Contains(joined, " delivery receipt ") || strings.HasPrefix(norm, "delivery receipt") ||
		strings.Contains(joined, " make a dr ") || strings.HasPrefix(norm, "make a dr ") ||
		(strings.Contains(joined, " dr ") && strings.Contains(joined, " for ")) {
		return []string{"delivery_receipt"}
	}
	// Prefer sales invoice when those words appear (even if SO-#### is a source ref).
	if strings.Contains(joined, " sales invoice ") || strings.HasPrefix(norm, "sales invoice") {
		return []string{"sales_invoice"}
	}
	// "gawan mo ng SO …" — SO is the document being created.
	if (strings.Contains(joined, " ng so ") || strings.Contains(joined, " mo ng so ") || strings.HasPrefix(norm, "so ")) &&
		!strings.Contains(joined, " invoice ") && !strings.Contains(joined, " quotation ") {
		return []string{"sales_order"}
	}
	if strings.Contains(joined, " goods receipt ") || strings.HasPrefix(norm, "receive po") || strings.HasPrefix(norm, "recieve po") {
		return []string{"goods_receipt"}
	}
	if len(hits) <= 1 {
		return hits
	}
	hasSalesOrder := strings.Contains(joined, " sales order ") || strings.Contains(joined, " so ") ||
		strings.HasPrefix(norm, "so ") || strings.Contains(norm, "sales ordr")
	hasPurchaseOrder := strings.Contains(joined, " purchase order ") || strings.Contains(joined, " po ") ||
		strings.Contains(norm, "purchse order") || strings.Contains(norm, "order kay") || strings.Contains(norm, "order tayo")
	hasSalesInvoice := strings.Contains(joined, " sales invoice ") || strings.HasPrefix(norm, "invoice ") || strings.HasPrefix(norm, "bill ")
	out := make([]string, 0, len(hits))
	for _, h := range hits {
		switch h {
		case "sales_order":
			if hasSalesOrder || !hasPurchaseOrder {
				out = append(out, h)
			}
		case "purchase_order":
			if hasPurchaseOrder || (!hasSalesOrder && strings.Contains(joined, " order ")) {
				out = append(out, h)
			}
		case "sales_invoice":
			if hasSalesInvoice || containsHit(hits, "sales_invoice") {
				out = append(out, h)
			}
		case "quotation":
			// Drop quotation when the phrase is clearly converting from a quotation.
			if strings.Contains(joined, " from quotation ") {
				continue
			}
			out = append(out, h)
		default:
			out = append(out, h)
		}
	}
	if len(out) == 0 {
		return hits
	}
	return out
}

func containsHit(hits []string, key string) bool {
	for _, h := range hits {
		if h == key {
			return true
		}
	}
	return false
}

// NotSupportedYetMessage is the plain refusal until a type's phase lands.
func NotSupportedYetMessage(typeKey string) string {
	label := typeKey
	switch typeKey {
	case "delivery_receipt":
		label = "delivery receipts"
	case "goods_receipt":
		label = "goods receipts"
	case "stock_transfer":
		label = "stock transfers"
	case "stock_adjustment":
		label = "stock adjustments"
	case "supplier_bill":
		label = "supplier bills"
	case "supplier_payment":
		label = "supplier payments"
	case "sales_return":
		label = "sales returns"
	case "credit_note":
		label = "credit notes"
	case "journal_entry":
		label = "journal entries"
	case "work_order":
		label = "work orders"
	case "follow_up":
		label = "follow-up tasks"
	default:
		if label != "" {
			label = strings.ReplaceAll(label, "_", " ") + "s"
		} else {
			label = "that"
		}
	}
	return "I can't prepare " + label + " yet. Open the matching screen in BluearmERP to do it."
}

// UnsureSuggestionsMessage replaces the silent finance-summary fallback.
func UnsureSuggestionsMessage() string {
	return "I'm not sure what you need — did you mean: check cash, list overdue customers, or prepare a quotation?"
}

func isPhaseAType(key string) bool {
	for _, t := range PhaseATypes {
		if t == key {
			return true
		}
	}
	return false
}

func normalizeIntentText(q string) string {
	q = strings.ToLower(strings.TrimSpace(q))
	var b strings.Builder
	b.Grow(len(q))
	prevSpace := false
	for _, r := range q {
		if unicode.IsLetter(r) || unicode.IsDigit(r) || r == '-' {
			b.WriteRune(r)
			prevSpace = false
			continue
		}
		if !prevSpace {
			b.WriteByte(' ')
			prevSpace = true
		}
	}
	return strings.TrimSpace(b.String())
}

func isHelpGuard(norm string) bool {
	helpPrefixes := []string{
		"how do i", "how to", "how can i", "paano", "pano", "what is", "ano ang", "ano ba",
		"explain", "help me", "help with",
	}
	for _, p := range helpPrefixes {
		if strings.HasPrefix(norm, p) || strings.Contains(norm, " "+p+" ") {
			return true
		}
	}
	// "?" with no create verb handled by caller; bare help words:
	if strings.HasPrefix(norm, "help") {
		return true
	}
	return false
}

func isListOrReadGuard(norm string) bool {
	// Command-style only (prefix), so "at list price" does not block invoice drafts.
	prefixes := []string{
		"show ", "list ", "find ", "ilan ", "magkano ", "status of ", "status ng ",
		"nasaan ", "where is ", "what s the status", "what is the status",
		"how many ", "how much ", "what s the status of ",
	}
	for _, g := range prefixes {
		if strings.HasPrefix(norm, g) {
			return true
		}
	}
	if strings.Contains(norm, " status of ") || strings.Contains(norm, " status ng ") {
		return true
	}
	return false
}

func hasCreateVerb(norm string, verbs []string) bool {
	tokens := strings.Fields(norm)
	joined := " " + norm + " "
	for _, v := range verbs {
		v = strings.ToLower(strings.TrimSpace(v))
		if v == "" {
			continue
		}
		if strings.Contains(v, " ") {
			if strings.Contains(joined, " "+v+" ") || strings.HasPrefix(norm, v+" ") {
				return true
			}
			continue
		}
		for _, t := range tokens {
			if t == v || editDistanceOK(t, v) {
				return true
			}
		}
		// Taglish prefixes: pa-draft, i-deliver, etc.
		if strings.HasPrefix(v, "pa-") || strings.HasPrefix(v, "i-") {
			if strings.Contains(joined, " "+v) || strings.Contains(joined, " "+strings.TrimPrefix(v, "pa-")) {
				return true
			}
		}
	}
	// Extra create-ish verbs from design not only in JSON.
	extras := []string{
		"create", "make", "draft", "prepare", "gawa", "gawan", "gumawa", "gawin",
		"invoice", "bill", "order", "request", "transfer", "adjust", "receive", "pay",
		"record", "enter", "issue", "return", "ilipat", "bayaran", "singilin",
	}
	for _, v := range extras {
		for _, t := range tokens {
			if t == v {
				return true
			}
		}
		if strings.Contains(joined, " "+v+" ") || strings.HasPrefix(norm, v+" ") {
			return true
		}
	}
	// pa-PR / pa-RFQ style
	for _, t := range tokens {
		if strings.HasPrefix(t, "pa-") && len(t) > 3 {
			return true
		}
	}
	return false
}

func matchTypeNouns(norm string, types map[string]lexiconTypeSpec) []string {
	joined := " " + norm + " "
	tokens := strings.Fields(norm)
	type scored struct {
		key   string
		score int
	}
	var hits []scored
	for key, spec := range types {
		best := 0
		for _, noun := range append(append([]string{}, spec.Nouns...), spec.Typos...) {
			n := strings.ToLower(strings.TrimSpace(noun))
			if n == "" {
				continue
			}
			wordCount := len(strings.Fields(n))
			spanBonus := wordCount * 3 // multi-word beats bare SO/PO abbreviations
			if strings.Contains(n, " ") {
				if strings.Contains(joined, " "+n+" ") || strings.HasPrefix(norm, n+" ") || strings.HasSuffix(norm, " "+n) || norm == n {
					sc := 10 + spanBonus
					if sc > best {
						best = sc
					}
				}
				continue
			}
			for _, t := range tokens {
				if t == n {
					sc := 8 + spanBonus
					// Short abbreviations (so, po, pr, dr, or) are weaker than full nouns.
					if len(n) <= 3 {
						sc = 3
					}
					if sc > best {
						best = sc
					}
				} else if editDistanceOK(t, n) {
					sc := 6
					if len(n) <= 3 {
						sc = 2
					}
					if sc > best {
						best = sc
					}
				}
			}
		}
		if best > 0 {
			hits = append(hits, scored{key: key, score: best})
		}
	}
	if len(hits) == 0 {
		return nil
	}
	pref := append(append([]string{}, PhaseATypes...), append(PhaseBTypes, PhaseCTypes...)...)
	rank := map[string]int{}
	for i, k := range pref {
		rank[k] = i
	}
	for i := 0; i < len(hits); i++ {
		for j := i + 1; j < len(hits); j++ {
			ri, rj := rank[hits[i].key], rank[hits[j].key]
			if hits[j].score > hits[i].score || (hits[j].score == hits[i].score && rj < ri) {
				hits[i], hits[j] = hits[j], hits[i]
			}
		}
	}
	out := make([]string, 0, len(hits))
	for _, h := range hits {
		out = append(out, h.key)
	}
	return out
}

func editDistanceOK(a, b string) bool {
	if a == b {
		return true
	}
	la, lb := len(a), len(b)
	if la < 4 || lb < 4 {
		return false
	}
	maxDist := 1
	if la >= 6 && lb >= 6 {
		maxDist = 2
	}
	return levenshtein(a, b) <= maxDist
}

func levenshtein(a, b string) int {
	if a == b {
		return 0
	}
	ra, rb := []rune(a), []rune(b)
	if len(ra) == 0 {
		return len(rb)
	}
	if len(rb) == 0 {
		return len(ra)
	}
	prev := make([]int, len(rb)+1)
	cur := make([]int, len(rb)+1)
	for j := range prev {
		prev[j] = j
	}
	for i := 1; i <= len(ra); i++ {
		cur[0] = i
		for j := 1; j <= len(rb); j++ {
			cost := 0
			if ra[i-1] != rb[j-1] {
				cost = 1
			}
			del := prev[j] + 1
			ins := cur[j-1] + 1
			sub := prev[j-1] + cost
			cur[j] = del
			if ins < cur[j] {
				cur[j] = ins
			}
			if sub < cur[j] {
				cur[j] = sub
			}
		}
		prev, cur = cur, prev
	}
	return prev[len(rb)]
}
