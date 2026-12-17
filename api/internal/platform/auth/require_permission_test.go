package auth

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestRequirePermissionLevels(t *testing.T) {
	okHandler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusNoContent)
	})
	mw := RequirePermission("quotation.quotations_new", AccessWrite)

	cases := []struct {
		name string
		tu   TenantUser
		want int
	}{
		{
			name: "read only",
			tu:   TenantUser{AppUserID: 1, TenantID: 1}.WithPermissions(map[string]string{"quotation.quotations_new": AccessRead}),
			want: http.StatusForbidden,
		},
		{
			name: "no access",
			tu:   TenantUser{AppUserID: 1, TenantID: 1}.WithPermissions(map[string]string{}),
			want: http.StatusForbidden,
		},
		{
			name: "write",
			tu:   TenantUser{AppUserID: 1, TenantID: 1}.WithPermissions(map[string]string{"quotation.quotations_new": AccessWrite}),
			want: http.StatusNoContent,
		},
		{
			name: "owner",
			tu:   TenantUser{AppUserID: 1, TenantID: 1, IsTenantOwner: true},
			want: http.StatusNoContent,
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			rr := httptest.NewRecorder()
			req := httptest.NewRequest(http.MethodPost, "/quotations", nil)
			req = req.WithContext(context.WithValue(req.Context(), UserContextKey, tc.tu))
			mw(okHandler).ServeHTTP(rr, req)
			if rr.Code != tc.want {
				t.Fatalf("status = %d, want %d", rr.Code, tc.want)
			}
		})
	}
}

func TestRequirePermissionUnauthenticated(t *testing.T) {
	mw := RequirePermission("sales.sales_new", AccessWrite)
	rr := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodPost, "/sales", nil)
	mw(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusNoContent)
	})).ServeHTTP(rr, req)
	if rr.Code != http.StatusUnauthorized {
		t.Fatalf("status = %d, want 401", rr.Code)
	}
}
