package demoonboard

import "testing"

func TestVerifyTurnstileMissingToken(t *testing.T) {
	_, err := verifyTurnstile("1x0000000000000000000000000000000AA", "", "")
	if err != errTurnstileMissing {
		t.Fatalf("want missing token, got %v", err)
	}
}

func TestVerifyTurnstileNoSecret(t *testing.T) {
	_, err := verifyTurnstile("", "token", "")
	if err != errTurnstileNotConfigured {
		t.Fatalf("want not configured, got %v", err)
	}
}

func TestVerifyTurnstileCloudflareTestSecret(t *testing.T) {
	// Cloudflare published always-pass test secret (integration; no network in -short).
	if testing.Short() {
		t.Skip("short")
	}
	ok, err := verifyTurnstile("1x0000000000000000000000000000000AA", "XXXX.DUMMY.TOKEN.XXXX", "")
	if err != nil {
		t.Skipf("cloudflare unreachable: %v", err)
	}
	if !ok {
		t.Fatal("expected success with test secret")
	}
}