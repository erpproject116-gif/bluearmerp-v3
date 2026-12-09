package supabaseadmin

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"time"

)

type SessionTokens struct {
	AccessToken  string `json:"access_token"`
	RefreshToken string `json:"refresh_token"`
	ExpiresIn    int    `json:"expires_in"`
	TokenType    string `json:"token_type"`
	UserID       string `json:"-"`
}

func adminBaseAndKey() (base, key string, err error) {
	base = strings.TrimRight(strings.TrimSpace(os.Getenv("SUPABASE_URL")), "/")
	key = strings.TrimSpace(os.Getenv("SUPABASE_SERVICE_ROLE_KEY"))
	if base == "" || key == "" {
		return "", "", fmt.Errorf("supabase admin not configured")
	}
	return base, key, nil
}

// CreateGuestAuthUser creates a confirmed throw-away user for one-click guest demos.
func CreateGuestAuthUser(ctx context.Context) (userID, email, password string, err error) {
	base, key, err := adminBaseAndKey()
	if err != nil {
		return "", "", "", err
	}
	idBytes := make([]byte, 16)
	if _, err := rand.Read(idBytes); err != nil {
		return "", "", "", err
	}
	// Use a stable private-use domain; reserved TLDs like .example are often rejected by Auth.
	email = fmt.Sprintf("guest-%x@guest.bluearm.local", idBytes)
	pw, err := randomPassword(32)
	if err != nil {
		return "", "", "", err
	}
	body := map[string]any{
		"email":          email,
		"password":       pw,
		"email_confirm":  true,
		"user_metadata":  map[string]any{"guest_demo": true},
		"app_metadata":   map[string]any{"guest_demo": true},
	}
	raw, _ := json.Marshal(body)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, base+"/auth/v1/admin/users", bytes.NewReader(raw))
	if err != nil {
		return "", "", "", err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("apikey", key)
	req.Header.Set("Authorization", "Bearer "+key)

	client := &http.Client{Timeout: 25 * time.Second}
	res, err := client.Do(req)
	if err != nil {
		return "", "", "", err
	}
	defer res.Body.Close()
	respBody, _ := io.ReadAll(io.LimitReader(res.Body, 1<<20))
	if res.StatusCode >= 300 {
		return "", "", "", fmt.Errorf("supabase create user %d: %s", res.StatusCode, strings.TrimSpace(string(respBody)))
	}
	var parsed struct {
		ID string `json:"id"`
	}
	if err := json.Unmarshal(respBody, &parsed); err != nil {
		return "", "", "", err
	}
	if strings.TrimSpace(parsed.ID) == "" {
		return "", "", "", fmt.Errorf("supabase create user returned empty id")
	}
	return parsed.ID, email, pw, nil
}

// SignInWithPassword exchanges email/password for a Supabase session (no custom JWT minting).
func SignInWithPassword(ctx context.Context, email, password string) (SessionTokens, error) {
	base := strings.TrimRight(strings.TrimSpace(os.Getenv("SUPABASE_URL")), "/")
	anon := strings.TrimSpace(os.Getenv("SUPABASE_ANON_KEY"))
	if base == "" || anon == "" {
		return SessionTokens{}, fmt.Errorf("supabase auth not configured")
	}
	body := map[string]string{"email": email, "password": password}
	raw, _ := json.Marshal(body)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, base+"/auth/v1/token?grant_type=password", bytes.NewReader(raw))
	if err != nil {
		return SessionTokens{}, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("apikey", anon)

	client := &http.Client{Timeout: 25 * time.Second}
	res, err := client.Do(req)
	if err != nil {
		return SessionTokens{}, err
	}
	defer res.Body.Close()
	respBody, _ := io.ReadAll(io.LimitReader(res.Body, 1<<20))
	if res.StatusCode >= 300 {
		return SessionTokens{}, fmt.Errorf("supabase sign-in %d: %s", res.StatusCode, strings.TrimSpace(string(respBody)))
	}
	var tok SessionTokens
	if err := json.Unmarshal(respBody, &tok); err != nil {
		return SessionTokens{}, err
	}
	if tok.AccessToken == "" {
		return SessionTokens{}, fmt.Errorf("supabase sign-in returned no access_token")
	}
	return tok, nil
}

// DeleteAuthUser removes a throw-away guest auth user (cleanup).
func DeleteAuthUser(ctx context.Context, authUserID string) error {
	authUserID = strings.TrimSpace(authUserID)
	if authUserID == "" {
		return nil
	}
	base, key, err := adminBaseAndKey()
	if err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodDelete, base+"/auth/v1/admin/users/"+authUserID, nil)
	if err != nil {
		return err
	}
	req.Header.Set("apikey", key)
	req.Header.Set("Authorization", "Bearer "+key)
	client := &http.Client{Timeout: 25 * time.Second}
	res, err := client.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	if res.StatusCode >= 300 && res.StatusCode != 404 {
		b, _ := io.ReadAll(io.LimitReader(res.Body, 4096))
		return fmt.Errorf("supabase delete user %d: %s", res.StatusCode, strings.TrimSpace(string(b)))
	}
	return nil
}

func randomPassword(n int) (string, error) {
	const alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%"
	buf := make([]byte, n)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	for i := range buf {
		buf[i] = alphabet[int(buf[i])%len(alphabet)]
	}
	return string(buf), nil
}