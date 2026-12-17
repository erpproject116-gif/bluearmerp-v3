package draftengine

// PhaseATypes are the draft types enabled in Phase A (Step 0 registry stub).
// Full TypeSpec registration lands in Phase A.2.
var PhaseATypes = []string{
	"quotation",
	"sales_order",
	"sales_invoice",
	"purchase_request",
	"purchase_order",
}

// RegistryTypeIDs returns every type id currently known to the draft engine lexicon registry.
// Until A.2 lands, this is the Phase A set plus other lexicon keys used for routing prep.
func RegistryTypeIDs() []string {
	return append([]string{}, PhaseATypes...)
}
