package copilot

import (
	"crypto/sha256"
	"encoding/hex"
	"regexp"
	"sort"
	"strings"
	"unicode"

	"github.com/bluearm/bluearm-erp-v3/api/internal/modules/helpassistant"
	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
)

// OpsSystemPromptVersion pins the fixed system instructions for context-cache stability (S4.4).
const OpsSystemPromptVersion = "baiko-ops-v1"

// GreetingFixedReply is returned with UsedAI=false and no DashScope call (S4.5 / C1).
const GreetingFixedReply = `Hi! I'm Baiko. Ask about your shop data — stock, overdue bills, cash — or how to use a Bluearm screen. You can also tap a starter chip.`

var greetingExact = map[string]struct{}{
	"hi": {}, "hello": {}, "hey": {}, "yo": {}, "sup": {},
	"good morning": {}, "good afternoon": {}, "good evening": {},
	"magandang umaga": {}, "magandang hapon": {}, "magandang gabi": {},
	"kumusta": {}, "kamusta": {}, "musta": {},
	"salamat": {}, "salamat po": {}, "thanks": {}, "thank you": {}, "thank you!": {},
	"ty": {}, "thx": {}, "ok thanks": {}, "ok salamat": {},
}

var greetingOnlyRe = regexp.MustCompile(`(?i)^(hi|hello|hey|yo|sup|thanks?|thank you|salamat( po)?|kumusta|kamusta|musta)[!?.]*$`)

// IsGreetingOrThanks reports short social openers/thanks that need no model call.
func IsGreetingOrThanks(query string) bool {
	q := strings.TrimSpace(strings.ToLower(query))
	if q == "" {
		return false
	}
	q = strings.Map(func(r rune) rune {
		if unicode.IsPunct(r) {
			return -1
		}
		return r
	}, q)
	q = strings.Join(strings.Fields(q), " ")
	if _, ok := greetingExact[q]; ok {
		return true
	}
	return greetingOnlyRe.MatchString(strings.TrimSpace(query)) && len([]rune(q)) <= 24
}

// summaryModel picks qwen-flash for tool summaries (S4.1); medium reserved for multi-step/draft later.
func summaryModel(cfg helpassistant.Config) string {
	if strings.TrimSpace(cfg.SmallModel) != "" {
		return cfg.SmallModel
	}
	return cfg.MediumModel
}

type toolSpec struct {
	Name string
	Args map[string]any
}

// filterToolSpecsForUser keeps only registry tools the user may run (S4.3).
func filterToolSpecsForUser(tu auth.TenantUser, specs []toolSpec) []toolSpec {
	if len(specs) == 0 {
		return specs
	}
	out := make([]toolSpec, 0, len(specs))
	for _, s := range specs {
		meta, ok := LookupTool(s.Name)
		if !ok {
			continue
		}
		if !toolPermitted(tu, meta) {
			continue
		}
		out = append(out, s)
	}
	return out
}

func toolPermitted(tu auth.TenantUser, meta ToolMeta) bool {
	if meta.Permission == "" || tu.IsTenantOwner || tu.IsPlatformSuperadmin {
		return true
	}
	if meta.Risk == "draft" {
		return tu.HasPermission(meta.Permission, auth.AccessWrite) || tu.HasPermission(meta.Permission, auth.AccessRead)
	}
	return tu.HasPermission(meta.Permission, auth.AccessRead)
}

// permissionVersion fingerprints effective permissions for tool-cache keys (S4.4).
func permissionVersion(tu auth.TenantUser) string {
	if tu.IsTenantOwner || tu.IsPlatformSuperadmin {
		return "owner"
	}
	m := tu.PermissionsMap()
	if len(m) == 0 {
		return tu.TenantRole + "|empty"
	}
	keys := make([]string, 0, len(m))
	for k, v := range m {
		keys = append(keys, k+"="+v)
	}
	sort.Strings(keys)
	sum := sha256.Sum256([]byte(strings.Join(keys, "|")))
	return hex.EncodeToString(sum[:8])
}
