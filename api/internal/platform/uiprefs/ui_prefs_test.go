package uiprefs

import (
	"context"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"sync"
	"testing"

	"github.com/go-chi/chi/v5"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth"
)

type memStore struct {
	mu   sync.Mutex
	rows map[k]bool
}

type k struct {
	user   int64
	tenant int64
}

func (m *memStore) Get(_ context.Context, userID, tenantID int64) (bool, bool, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	v, ok := m.rows[k{userID, tenantID}]
	return v, ok, nil
}

func (m *memStore) Set(_ context.Context, userID, tenantID int64, enabled bool) (bool, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	key := k{userID, tenantID}
	if _, ok := m.rows[key]; !ok {
		return false, nil
	}
	m.rows[key] = enabled
	return true, nil
}

func seed() *memStore {
	return &memStore{rows: map[k]bool{
		{user: 1, tenant: 10}: false,
		{user: 2, tenant: 10}: false,
		{user: 1, tenant: 20}: false,
	}}
}

func router(store Store) http.Handler {
	r := chi.NewRouter()
	register(r, store)
	return r
}

func asUser(r *http.Request, user, tenant int64, preview bool, supportID int64, supportMode string) *http.Request {
	tu := auth.TenantUser{
		AppUserID:         user,
		TenantID:          tenant,
		RolePreviewActive: preview,
		SupportSessionID:  supportID,
		SupportAccessMode: supportMode,
	}
	return r.WithContext(context.WithValue(r.Context(), auth.UserContextKey, tu))
}

func TestUnauthenticated(t *testing.T) {
	h := router(seed())
	for _, method := range []string{http.MethodGet, http.MethodPatch} {
		req := httptest.NewRequest(method, "/users/me/ui-preferences", strings.NewReader(`{"simple_view_enabled":true}`))
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, req)
		if rec.Code != http.StatusUnauthorized {
			t.Fatalf("%s status %d", method, rec.Code)
		}
	}
}

func TestDefaultOffAndSelfOnly(t *testing.T) {
	store := seed()
	h := router(store)

	get := httptest.NewRequest(http.MethodGet, "/users/me/ui-preferences", nil)
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, asUser(get, 1, 10, false, 0, ""))
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), `"simple_view_enabled":false`) {
		t.Fatalf("default get: %d %s", rec.Code, rec.Body.String())
	}

	patch := httptest.NewRequest(http.MethodPatch, "/users/me/ui-preferences", strings.NewReader(`{"simple_view_enabled":true}`))
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, asUser(patch, 1, 10, false, 0, ""))
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), `"simple_view_enabled":true`) {
		t.Fatalf("patch self: %d %s", rec.Code, rec.Body.String())
	}

	other := httptest.NewRequest(http.MethodGet, "/users/me/ui-preferences", nil)
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, asUser(other, 2, 10, false, 0, ""))
	if !strings.Contains(rec.Body.String(), `"simple_view_enabled":false`) {
		t.Fatalf("user B changed: %s", rec.Body.String())
	}

	otherTenant := httptest.NewRequest(http.MethodGet, "/users/me/ui-preferences", nil)
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, asUser(otherTenant, 1, 20, false, 0, ""))
	if !strings.Contains(rec.Body.String(), `"simple_view_enabled":false`) {
		t.Fatalf("other tenant changed: %s", rec.Body.String())
	}
}

func TestRejectsForeignIDsAndUnknownFields(t *testing.T) {
	h := router(seed())
	cases := []struct {
		method string
		url    string
		body   string
	}{
		{http.MethodPatch, "/users/me/ui-preferences", `{"simple_view_enabled":true,"user_id":2}`},
		{http.MethodPatch, "/users/me/ui-preferences", `{"simple_view_enabled":true,"tenant_id":99}`},
		{http.MethodPatch, "/users/me/ui-preferences", `{"simple_view_enabled":true,"tenant_role":"owner"}`},
		{http.MethodPatch, "/users/me/ui-preferences", `{}`},
		{http.MethodPatch, "/users/me/ui-preferences?user_id=2", `{"simple_view_enabled":true}`},
		{http.MethodPatch, "/users/me/ui-preferences?tenant_id=99", `{"simple_view_enabled":true}`},
		{http.MethodGet, "/users/me/ui-preferences?user_id=2", ``},
		{http.MethodGet, "/users/me/ui-preferences?id=2", ``},
	}
	for _, tc := range cases {
		req := httptest.NewRequest(tc.method, tc.url, strings.NewReader(tc.body))
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, asUser(req, 1, 10, false, 0, ""))
		if rec.Code != http.StatusBadRequest {
			t.Fatalf("%s %s body %s → %d %s", tc.method, tc.url, tc.body, rec.Code, rec.Body.String())
		}
	}
}

func TestReadOnlyModesBlocked(t *testing.T) {
	store := seed()
	h := router(store)
	preview := httptest.NewRequest(http.MethodPatch, "/users/me/ui-preferences", strings.NewReader(`{"simple_view_enabled":true}`))
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, asUser(preview, 1, 10, true, 0, ""))
	if rec.Code != http.StatusForbidden {
		t.Fatalf("preview %d", rec.Code)
	}
	support := httptest.NewRequest(http.MethodPatch, "/users/me/ui-preferences", strings.NewReader(`{"simple_view_enabled":true}`))
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, asUser(support, 1, 10, false, 9, "read_only"))
	if rec.Code != http.StatusForbidden {
		t.Fatalf("support %d", rec.Code)
	}
	got, _, _ := store.Get(context.Background(), 1, 10)
	if got {
		t.Fatal("blocked patch wrote a value")
	}
}

func TestMissingUser(t *testing.T) {
	h := router(seed())
	req := httptest.NewRequest(http.MethodGet, "/users/me/ui-preferences", nil)
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, asUser(req, 99, 10, false, 0, ""))
	if rec.Code != http.StatusNotFound {
		t.Fatalf("missing %d", rec.Code)
	}
}

func TestMigrationFilesAreLockSafeAndReversible(t *testing.T) {
	up, err := os.ReadFile("../../../migrations/354_user_simple_view_enabled.sql")
	if err != nil {
		t.Fatal(err)
	}
	text := string(up)
	if !strings.Contains(text, "set local lock_timeout = '5s'") {
		t.Fatal("missing lock_timeout")
	}
	if !strings.Contains(text, "simple_view_enabled boolean not null default false") {
		t.Fatal("column must default false")
	}
	down, err := os.ReadFile("../../../migrations/rollback/354_user_simple_view_enabled.down.sql")
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(down), "drop column if exists simple_view_enabled") {
		t.Fatal("rollback must drop the column")
	}
}
