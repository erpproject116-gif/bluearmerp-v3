package aggcache

import (
	"go/parser"
	"go/token"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
)

// TestNoDirectKeyOutsidePackage fails if another package calls aggcache.Key(.
func TestNoDirectKeyOutsidePackage(t *testing.T) {
	root, err := filepath.Abs(filepath.Join("..", "..", ".."))
	if err != nil {
		t.Fatal(err)
	}
	cmd := exec.Command("go", "list", "-f", "{{.Dir}}", "./...")
	cmd.Dir = root
	out, err := cmd.Output()
	if err != nil {
		t.Skip("go list:", err)
	}
	fset := token.NewFileSet()
	for _, dir := range strings.Split(string(out), "\n") {
		dir = strings.TrimSpace(dir)
		if dir == "" || strings.Contains(dir, "aggcache") {
			continue
		}
		_ = filepath.Walk(dir, func(path string, info os.FileInfo, walkErr error) error {
			if walkErr != nil || info.IsDir() || !strings.HasSuffix(path, ".go") || strings.HasSuffix(path, "_test.go") {
				return nil
			}
			file, perr := parser.ParseFile(fset, path, nil, 0)
			if perr != nil {
				return nil
			}
			for _, imp := range file.Imports {
				if strings.Contains(imp.Path.Value, "aggcache") {
					raw, rerr := os.ReadFile(path)
					if rerr != nil {
						return nil
					}
					if strings.Contains(string(raw), "aggcache.Key(") {
						t.Errorf("%s uses aggcache.Key; use KeyCtx", path)
					}
				}
			}
			return nil
		})
	}
}