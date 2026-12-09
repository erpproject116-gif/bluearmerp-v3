package demodata

import (
	"errors"
	"testing"
)

func TestValidateDemoTarget(t *testing.T) {
	tests := []struct {
		name       string
		company    string
		isDemo     bool
		leadgen    string
		cms        string
		wantErr    error
	}{
		{
			name:    "demo sandbox ok",
			company: "DEMO_ACME",
			isDemo:  true,
			leadgen: "BLUEARM",
			cms:     "BLUEARM",
		},
		{
			name:    "non demo refused",
			company: "ACME",
			isDemo:  false,
			wantErr: errNotDemoTenant,
		},
		{
			name:    "leadgen code refused",
			company: "bluearm",
			isDemo:  true,
			leadgen: "BLUEARM",
			wantErr: errReservedDemoTarget,
		},
		{
			name:    "cms code refused",
			company: " BLUEARM ",
			isDemo:  true,
			cms:     "BLUEARM",
			wantErr: errReservedDemoTarget,
		},
		{
			name:    "distinct cms and leadgen allows demo copy",
			company: "DEMO000",
			isDemo:  true,
			leadgen: "LEADGEN",
			cms:     "CMSPUB",
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			err := ValidateDemoTarget(tc.company, tc.isDemo, tc.leadgen, tc.cms)
			if tc.wantErr == nil {
				if err != nil {
					t.Fatalf("unexpected error: %v", err)
				}
				return
			}
			if !errors.Is(err, tc.wantErr) {
				t.Fatalf("expected %v, got %v", tc.wantErr, err)
			}
		})
	}
}