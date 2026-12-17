package draftengine

import (
	"sort"
	"strings"
	"unicode"
)

// PartnerHit is a customer/supplier candidate.
type PartnerHit struct {
	ID           int64
	Name         string
	Kind         string // customer | vendor
	City         string
	TenantID     int64
	LastDocDate  string
	OpenBalance  float64
}

// ItemHit is an item candidate with price/stock details for choices.
type ItemHit struct {
	ID        int64
	Code      string
	Name      string
	Unit      string
	ListPrice float64
	Cost      float64
	StockQty  float64
	TenantID  int64
}

// LocationHit is a branch/location candidate.
type LocationHit struct {
	ID       int64
	Name     string
	TenantID int64
}

// ResolveStores is the data access for resolvers (real DB or fakes in tests).
type ResolveStores struct {
	Partners  []PartnerHit
	Items     []ItemHit
	Locations []LocationHit
}

// ResolvePartners matches partner text within one tenant (never cross-tenant).
func ResolvePartners(store ResolveStores, tenantID int64, text string, kind string) []PartnerHit {
	text = strings.TrimSpace(strings.ToLower(text))
	if text == "" {
		return nil
	}
	words := fieldsLoose(text)
	var hits []PartnerHit
	for _, p := range store.Partners {
		if p.TenantID != tenantID {
			continue
		}
		if kind != "" && p.Kind != kind {
			continue
		}
		name := strings.ToLower(p.Name)
		if !allWordsMatch(name, words) {
			continue
		}
		hits = append(hits, p)
	}
	sort.Slice(hits, func(i, j int) bool {
		di := editDist(strings.ToLower(hits[i].Name), text)
		dj := editDist(strings.ToLower(hits[j].Name), text)
		if di != dj {
			return di < dj
		}
		return hits[i].Name < hits[j].Name
	})
	if len(hits) > 5 {
		hits = hits[:5]
	}
	return hits
}

// ResolveItems matches item code/name within tenant.
func ResolveItems(store ResolveStores, tenantID int64, text string) []ItemHit {
	text = strings.TrimSpace(strings.ToLower(text))
	if text == "" {
		return nil
	}
	words := fieldsLoose(text)
	var hits []ItemHit
	for _, it := range store.Items {
		if it.TenantID != tenantID {
			continue
		}
		blob := strings.ToLower(it.Code + " " + it.Name)
		if !allWordsMatch(blob, words) && !strings.Contains(blob, text) {
			// allow singular/plural: laptop ↔ laptops
			stem := strings.TrimSuffix(text, "s")
			if stem == text || !strings.Contains(blob, stem) {
				continue
			}
		}
		hits = append(hits, it)
	}
	sort.Slice(hits, func(i, j int) bool {
		return hits[i].ListPrice > hits[j].ListPrice
	})
	if len(hits) > 5 {
		hits = hits[:5]
	}
	return hits
}

// ResolveLocations returns locations for the tenant filtered by allowed IDs (branch isolation).
func ResolveLocations(store ResolveStores, tenantID int64, text string, allowedIDs []int64) []LocationHit {
	allow := map[int64]bool{}
	for _, id := range allowedIDs {
		allow[id] = true
	}
	text = strings.TrimSpace(strings.ToLower(text))
	var hits []LocationHit
	for _, loc := range store.Locations {
		if loc.TenantID != tenantID {
			continue
		}
		if len(allow) > 0 && !allow[loc.ID] {
			continue
		}
		if text != "" && !strings.Contains(strings.ToLower(loc.Name), text) {
			continue
		}
		hits = append(hits, loc)
	}
	return hits
}

// PriceDecision applies John's price order and flags.
type PriceDecision struct {
	Price           float64
	Source          ValueSource
	FlagBelowHalf   bool
	FlagBelowCost   bool
	ListPrice       float64
	Cost            float64
	SameAsLastOffer bool // never auto-pick
	SameAsLastLabel string
}

// ResolveSellingPrice implements: user said → price list (caller) → item list → ask.
func ResolveSellingPrice(userSaid *float64, priceListRate float64, item ItemHit, offerSameAsLast bool, lastLabel string) PriceDecision {
	d := PriceDecision{ListPrice: item.ListPrice, Cost: item.Cost}
	if userSaid != nil {
		d.Price = *userSaid
		d.Source = SourceUserSaid
	} else if priceListRate > 0 {
		d.Price = priceListRate
		d.Source = SourceCustomerPriceList
	} else if item.ListPrice > 0 {
		d.Price = item.ListPrice
		d.Source = SourceItemListPrice
	}
	if item.ListPrice > 0 && d.Price > 0 && d.Price < item.ListPrice/2 {
		d.FlagBelowHalf = true
	}
	cost := item.Cost
	if cost <= 0 {
		cost = 0 // purchase_price / standard_costs filled by caller into Cost
	}
	if cost > 0 && d.Price > 0 && d.Price < cost {
		d.FlagBelowCost = true
	}
	if offerSameAsLast {
		d.SameAsLastOffer = true
		d.SameAsLastLabel = lastLabel
	}
	return d
}

func fieldsLoose(s string) []string {
	var out []string
	var b strings.Builder
	flush := func() {
		if b.Len() > 0 {
			out = append(out, b.String())
			b.Reset()
		}
	}
	for _, r := range strings.ToLower(s) {
		if unicode.IsLetter(r) || unicode.IsDigit(r) {
			b.WriteRune(r)
		} else {
			flush()
		}
	}
	flush()
	return out
}

func allWordsMatch(hay string, words []string) bool {
	if len(words) == 0 {
		return false
	}
	for _, w := range words {
		if !strings.Contains(hay, w) {
			return false
		}
	}
	return true
}

func editDist(a, b string) int {
	return levenshtein(a, b)
}
