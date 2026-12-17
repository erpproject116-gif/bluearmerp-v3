package draftengine

import "sync"

// PhaseATypes are the draft types enabled in Phase A.
var PhaseATypes = []string{
	"quotation",
	"sales_order",
	"sales_invoice",
	"purchase_request",
	"purchase_order",
}

var (
	registryMu sync.RWMutex
	typeReg    = map[string]TypeSpec{}
)

func init() {
	registerPhaseASales()
	registerPhaseAPurchasing()
	registerPhaseBTypes()
	registerPhaseCCore()
}

// PhaseBEnabled flips when Phase B is turned on after its staging OK.
var PhaseBEnabled = false

// IsTypeSupported reports whether drafts for this type may proceed past the gate.
func IsTypeSupported(key string) bool {
	if isPhaseAType(key) {
		return true
	}
	if PhaseBEnabled {
		for _, t := range PhaseBTypes {
			if t == key {
				return true
			}
		}
	}
	if PhaseCEnabled {
		for _, t := range PhaseCTypes {
			if t == key {
				return true
			}
		}
	}
	return false
}

// RegisterType adds or replaces a type spec (tests may re-register).
func RegisterType(spec TypeSpec) {
	registryMu.Lock()
	defer registryMu.Unlock()
	typeReg[spec.Key] = spec
}

// LookupType returns a registered type spec.
func LookupType(key string) (TypeSpec, bool) {
	registryMu.RLock()
	defer registryMu.RUnlock()
	s, ok := typeReg[key]
	return s, ok
}

// AllRegisteredTypes returns every registered type key.
func AllRegisteredTypes() []string {
	registryMu.RLock()
	defer registryMu.RUnlock()
	out := make([]string, 0, len(typeReg))
	for k := range typeReg {
		out = append(out, k)
	}
	return out
}

// RegistryTypeIDs returns every type id currently known to the draft engine lexicon registry.
// Until later phases expand registration, this is the Phase A set.
func RegistryTypeIDs() []string {
	return append([]string{}, PhaseATypes...)
}

func mustPhaseAComplete() error {
	for _, id := range PhaseATypes {
		if _, ok := LookupType(id); !ok {
			return errMissingType(id)
		}
	}
	return nil
}

type missingTypeError string

func (e missingTypeError) Error() string { return "draftengine: missing type " + string(e) }

func errMissingType(id string) error { return missingTypeError(id) }
