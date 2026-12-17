package draftengine

import "time"

// RiskLevel for draft cards and Approve behaviour.
type RiskLevel string

const (
	RiskLow    RiskLevel = "low"
	RiskMedium RiskLevel = "medium"
	RiskHigh   RiskLevel = "high"
)

// ApproveMode controls what Approve does.
type ApproveMode string

const (
	ApprovePrefillForm ApproveMode = "prefill_form"
	ApproveOpenScreen  ApproveMode = "open_screen"
	ApproveCreateRecord ApproveMode = "create_record" // legacy CRM follow-up / recurring expense only
)

// FieldKind describes how a field is resolved and validated.
type FieldKind string

const (
	FieldCustomer  FieldKind = "customer"
	FieldSupplier  FieldKind = "supplier"
	FieldItem      FieldKind = "item"
	FieldLocation  FieldKind = "location"
	FieldDate      FieldKind = "date"
	FieldMoney     FieldKind = "money"
	FieldQty       FieldKind = "qty"
	FieldUnit      FieldKind = "unit"
	FieldEnum      FieldKind = "enum"
	FieldText      FieldKind = "text"
	FieldDocRef    FieldKind = "doc_ref"
	FieldCurrency  FieldKind = "currency"
	FieldTaxType   FieldKind = "tax_type"
)

// ValueSource tags where a resolved value came from.
type ValueSource string

const (
	SourceUserSaid         ValueSource = "user_said"
	SourceUserPicked       ValueSource = "user_picked"
	SourceRecord           ValueSource = "record"
	SourceCustomerPriceList ValueSource = "customer_price_list"
	SourceItemListPrice    ValueSource = "item_list_price"
	SourceLastSale         ValueSource = "last_sale"
	SourceCompanyDefault   ValueSource = "company_default"
	SourceActiveBranch     ValueSource = "active_branch"
	SourceToday            ValueSource = "today"
)

// SourcedValue is one resolved field with provenance.
type SourcedValue struct {
	Value   any         `json:"value"`
	Label   string      `json:"label,omitempty"`
	Source  ValueSource `json:"source"`
	Flagged bool        `json:"flagged,omitempty"`
	Note    string      `json:"note,omitempty"`
}

// FieldSpec describes a header field on a TypeSpec.
type FieldSpec struct {
	Name     string
	Kind     FieldKind
	Required bool
	Ask      string
}

// LineSpec describes line items.
type LineSpec struct {
	ItemRequired bool
	QtyRequired  bool
	MinLines     int
}

// TypeSpec registers one draftable transaction type.
type TypeSpec struct {
	Key             string
	Label           string
	ModuleCode      string
	WritePermission string
	Risk            RiskLevel
	ApproveMode     ApproveMode
	SeedKind        string
	UIPath          string
	Header          []FieldSpec
	Lines           *LineSpec
}

// DraftLine is one line on a draft in progress.
type DraftLine struct {
	ItemID    int64
	ItemLabel string
	Qty       float64
	UnitLabel string
	Price     *float64
}

// Draft is the in-memory draft being validated (payload later).
type Draft struct {
	TypeKey    string
	PartnerID  int64
	LocationID int64
	DocDate    time.Time
	Lines      []DraftLine
	ModuleOn   bool // set by caller from module enablement
}

// Problem is one validation issue.
type Problem struct {
	Field   string `json:"field"`
	Code    string `json:"code"`
	Message string `json:"message"`
}
