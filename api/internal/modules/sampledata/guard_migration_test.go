package sampledata

import (
	"context"
	"os"
	"regexp"
	"strings"
	"testing"
)

func TestMigration349CoversTaggedTables(t *testing.T) {
	url := os.Getenv("DATABASE_URL")
	if url == "" {
		t.Skip("DATABASE_URL not set")
	}
	raw, err := os.ReadFile("../../../migrations/349_sample_guard.sql")
	if err != nil {
		t.Fatal(err)
	}
	sql := string(raw)
	for _, table := range TaggedTables {
		if !strings.Contains(sql, "public."+table) {
			t.Fatalf("migration missing table %s", table)
		}
	}
}

func TestTaggedTablesMatchSampleBatchColumns(t *testing.T) {
	url := os.Getenv("DATABASE_URL")
	if url == "" {
		t.Skip("DATABASE_URL not set")
	}
	ctx := context.Background()
	pool := testPool(t)
	rows, err := pool.Query(ctx, `
		select table_name from information_schema.columns
		where table_schema = 'public' and column_name = 'sample_batch_id'`)
	if err != nil {
		t.Fatal(err)
	}
	defer rows.Close()
	inDB := map[string]bool{}
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err != nil {
			t.Fatal(err)
		}
		inDB[name] = true
	}
	tagged := map[string]bool{}
	for _, tname := range TaggedTables {
		tagged[tname] = true
		if !inDB[tname] {
			t.Fatalf("TaggedTables lists %s but no sample_batch_id column", tname)
		}
	}
	for name := range inDB {
		if strings.HasPrefix(name, "sample_") {
			continue
		}
		if !tagged[name] {
			t.Fatalf("table %s has sample_batch_id but is not in TaggedTables", name)
		}
	}
}

func TestMigrationHasLinkGuardTriggers(t *testing.T) {
	if os.Getenv("DATABASE_URL") == "" {
		t.Skip("DATABASE_URL not set")
	}
	raw, err := os.ReadFile("../../../migrations/349_sample_guard.sql")
	if err != nil {
		t.Fatal(err)
	}
	if !regexp.MustCompile(`sample_link_guard`).Match(raw) {
		t.Fatal("missing sample_link_guard function")
	}
}