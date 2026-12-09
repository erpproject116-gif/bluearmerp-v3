package samplescope

import (
	"context"
	"os"
	"testing"

	"github.com/jackc/pgx/v5"
)

func testConn(t *testing.T) *pgx.Conn {
	t.Helper()
	url := os.Getenv("DATABASE_URL")
	if url == "" {
		t.Skip("DATABASE_URL not set")
	}
	ctx := context.Background()
	conn, err := pgx.Connect(ctx, url)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { conn.Close(ctx) })
	return conn
}

func TestPolicyMatrixInvItems(t *testing.T) {
	ctx := context.Background()
	conn := testConn(t)

	var tenantID int64
	if err := conn.QueryRow(ctx, `insert into tenants (company_name, company_code, status) values ('SG-T','SGT','active') returning id`).Scan(&tenantID); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _, _ = conn.Exec(ctx, `delete from tenants where id = $1`, tenantID) })

	var realID, sampleID int64
	if err := conn.QueryRow(ctx, `
		insert into inv_items (tenant_id, item_code, item_name)
		values ($1,'REAL-1','Real item') returning id`, tenantID).Scan(&realID); err != nil {
		t.Fatal(err)
	}
	batchID := int64(999001)
	if err := conn.QueryRow(ctx, `
		insert into inv_items (tenant_id, item_code, item_name)
		values ($1,'SMP-1','Sample item') returning id`, tenantID).Scan(&sampleID); err != nil {
		t.Fatal(err)
	}
	if _, err := conn.Exec(ctx, `update inv_items set sample_batch_id = $2 where id = $1`, sampleID, batchID); err != nil {
		t.Fatal(err)
	}

	cases := []struct {
		view     string
		wantReal bool
		wantSmp  bool
	}{
		{"real", true, false},
		{"", true, false},
		{"bogus", true, false},
		{"sample", false, true},
		{"engine", true, true},
	}
	for _, c := range cases {
		if _, err := conn.Exec(ctx, `set role bluearm_app`); err != nil {
			t.Fatal(err)
		}
		if _, err := conn.Exec(ctx, `select set_config('app.sample_view', $1, false)`, c.view); err != nil {
			t.Fatal(err)
		}
		var cntReal, cntSample int
		if err := conn.QueryRow(ctx, `select count(*) from inv_items where id = $1`, realID).Scan(&cntReal); err != nil {
			t.Fatal(err)
		}
		if err := conn.QueryRow(ctx, `select count(*) from inv_items where id = $1`, sampleID).Scan(&cntSample); err != nil {
			t.Fatal(err)
		}
		_, _ = conn.Exec(ctx, `reset role`)
		if c.wantReal && cntReal != 1 {
			t.Fatalf("view=%q real visible=%d", c.view, cntReal)
		}
		if !c.wantReal && cntReal != 0 {
			t.Fatalf("view=%q real hidden", c.view)
		}
		if c.wantSmp && cntSample != 1 {
			t.Fatalf("view=%q sample visible", c.view)
		}
		if !c.wantSmp && cntSample != 0 {
			t.Fatalf("view=%q sample hidden", c.view)
		}
	}
}