package pos

import "testing"

func TestValidateCartQtyPrice(t *testing.T) {
	if got := validateCartQtyPrice(1, 10); got != nil {
		t.Fatalf("valid line must pass, got %#v", got)
	}
	if got := validateCartQtyPrice(0, 10); got == nil || got["qty"] == "" {
		t.Fatalf("qty 0 must fail, got %#v", got)
	}
	if got := validateCartQtyPrice(-3, 10); got == nil || got["qty"] == "" {
		t.Fatalf("negative qty must fail, got %#v", got)
	}
	if got := validateCartQtyPrice(1, -1); got == nil || got["unit_price"] == "" {
		t.Fatalf("negative price must fail, got %#v", got)
	}
	if got := validateCartQtyPrice(0, -1); got == nil || got["qty"] == "" || got["unit_price"] == "" {
		t.Fatalf("both must fail, got %#v", got)
	}
	// Zero price (freebie) is allowed; only negative is rejected.
	if got := validateCartQtyPrice(1, 0); got != nil {
		t.Fatalf("zero price must be allowed, got %#v", got)
	}
}
