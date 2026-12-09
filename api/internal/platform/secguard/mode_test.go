package secguard

import (
	"os"
	"testing"
)

func TestParse(t *testing.T) {
	cases := []struct {
		in   string
		want Mode
	}{
		{"log", Log},
		{"LOG", Log},
		{"enforce", Enforce},
		{"on", Enforce},
		{"true", Enforce},
		{"1", Enforce},
		{"off", Off},
		{"false", Off},
		{"", Off},
		{"nope", Off},
		{"  log  ", Log},
	}
	for _, tc := range cases {
		if got := Parse(tc.in); got != tc.want {
			t.Errorf("Parse(%q)=%s want %s", tc.in, got, tc.want)
		}
	}
}

func TestFromEnvFallbackAndFailClosed(t *testing.T) {
	const key = "SECGUARD_TEST_MODE_UNIT"
	t.Setenv(key, "")
	_ = os.Unsetenv(key)
	if got := FromEnv(key, Log); got != Log {
		t.Fatalf("empty env: got %s want log", got)
	}
	t.Setenv(key, "enforce")
	if got := FromEnv(key, Off); got != Enforce {
		t.Fatalf("enforce: got %s", got)
	}
	t.Setenv(key, "garbage")
	if got := FromEnv(key, Enforce); got != Off {
		t.Fatalf("invalid must fail closed to off, got %s", got)
	}
}

func TestShouldHelpers(t *testing.T) {
	if Off.ShouldLog() || Off.ShouldEnforce() {
		t.Fatal("off must not log or enforce")
	}
	if !Log.ShouldLog() || Log.ShouldEnforce() {
		t.Fatal("log must log but not enforce")
	}
	if !Enforce.ShouldLog() || !Enforce.ShouldEnforce() {
		t.Fatal("enforce must log and enforce")
	}
}
