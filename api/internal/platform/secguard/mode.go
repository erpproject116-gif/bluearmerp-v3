// Package secguard provides tri-state security guards: off | log | enforce.
// Risky checks start in log mode so legitimate traffic is observed before blocking.
package secguard

import (
	"log"
	"os"
	"strings"
)

// Mode is the tri-state for a named security guard.
type Mode int

const (
	// Off disables the guard entirely.
	Off Mode = iota
	// Log records would-block events without changing behavior.
	Log
	// Enforce blocks (or skips) the unsafe action.
	Enforce
)

// Parse maps a string to Mode. Unknown or empty values fail closed to Off
// unless a non-Off fallback is supplied via FromEnv.
func Parse(s string) Mode {
	switch strings.ToLower(strings.TrimSpace(s)) {
	case "log":
		return Log
	case "enforce", "on", "true", "1":
		return Enforce
	case "off", "false", "0":
		return Off
	default:
		return Off
	}
}

func (m Mode) String() string {
	switch m {
	case Log:
		return "log"
	case Enforce:
		return "enforce"
	default:
		return "off"
	}
}

// FromEnv reads key; empty uses fallback. Invalid non-empty values fail closed to Off.
func FromEnv(key string, fallback Mode) Mode {
	raw := strings.TrimSpace(os.Getenv(key))
	if raw == "" {
		return fallback
	}
	switch strings.ToLower(raw) {
	case "log":
		return Log
	case "enforce", "on", "true", "1":
		return Enforce
	case "off", "false", "0":
		return Off
	default:
		return Off
	}
}

// ShouldLog is true for log and enforce modes.
func (m Mode) ShouldLog() bool { return m == Log || m == Enforce }

// ShouldEnforce is true only for enforce mode.
func (m Mode) ShouldEnforce() bool { return m == Enforce }

// WouldBlock logs a structured would-block line when mode is log or enforce.
func WouldBlock(mode Mode, guard, detail string) {
	if !mode.ShouldLog() {
		return
	}
	log.Printf("secguard: would-block guard=%s mode=%s detail=%s", guard, mode.String(), detail)
}
