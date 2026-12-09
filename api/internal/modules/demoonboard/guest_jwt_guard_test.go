package demoonboard

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// Ensures guest session code does not mint Supabase JWTs with SUPABASE_JWT_SECRET.
func TestGuestDemoDoesNotMintJWTWithJWTSecret(t *testing.T) {
	root := filepath.Join("..", "..", "..")
	var hits []string
	_ = filepath.Walk(filepath.Join(root, "internal", "modules", "demoonboard"), func(path string, info os.FileInfo, err error) error {
		if err != nil || info.IsDir() || !strings.HasSuffix(path, ".go") || strings.HasSuffix(path, "_test.go") {
			return nil
		}
		b, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		text := string(b)
		if strings.Contains(text, "SUPABASE_JWT_SECRET") && strings.Contains(text, "jwt.New") {
			hits = append(hits, path)
		}
		return nil
	})
	if len(hits) > 0 {
		t.Fatalf("demoonboard must not mint JWTs: %v", hits)
	}
}