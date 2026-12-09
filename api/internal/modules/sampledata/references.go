package sampledata

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
)

// assertNoRealReferences refuses removal when a non-sample row points at a tagged sample row.
func assertNoRealReferences(ctx context.Context, tx pgx.Tx, batchID int64) error {
	rows, err := tx.Query(ctx, `
		select distinct c.conrelid::regclass::text as child_table, a.attname as child_col,
		       c.confrelid::regclass::text as parent_table, af.attname as parent_col
		from pg_constraint c
		join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
		join pg_attribute af on af.attrelid = c.confrelid and af.attnum = c.confkey[1]
		where c.contype = 'f'
		  and c.confrelid::regclass::text = any($1)`, taggedTableArray())
	if err != nil {
		return err
	}
	defer rows.Close()

	for rows.Next() {
		var childTable, childCol, parentTable, parentCol string
		if err := rows.Scan(&childTable, &childCol, &parentTable, &parentCol); err != nil {
			return err
		}
		childTable = trimRegclass(childTable)
		parentTable = trimRegclass(parentTable)
		if !tableAllowed(childTable) || !tableAllowed(parentTable) {
			continue
		}
		q := fmt.Sprintf(`
			select c.id from public.%s c
			where c.%s in (
			  select sr.row_id::bigint from public.sample_batch_rows sr
			  where sr.batch_id = $1 and sr.table_name = $2
			)
			and not exists (
			  select 1 from public.sample_batch_rows sr2
			  where sr2.batch_id = $1 and sr2.table_name = $3 and sr2.row_id = c.id::text
			)
			limit 1`, childTable, childCol)
		var blockedID int64
		err := tx.QueryRow(ctx, q, batchID, parentTable).Scan(&blockedID)
		if err == nil {
			return blockedRefError{ChildTable: childTable, ChildID: blockedID, ParentTable: parentTable}
		}
		if !errors.Is(err, pgx.ErrNoRows) {
			continue
		}
	}
	if err := rows.Err(); err != nil {
		return err
	}
	return assertKnownSampleReferences(ctx, tx, batchID)
}

func assertKnownSampleReferences(ctx context.Context, tx pgx.Tx, batchID int64) error {
	checks := []struct{ child, col, parent string }{
		{"inv_price_list_items", "item_id", "inv_items"},
		{"sa_sales_lines", "item_id", "inv_items"},
		{"po_purchase_order_lines", "item_id", "inv_items"},
	}
	for _, c := range checks {
		if !tableAllowed(c.child) || !tableAllowed(c.parent) {
			continue
		}
		q := fmt.Sprintf(`
			select c.id from public.%s c
			where c.%s in (
			  select sr.row_id::bigint from public.sample_batch_rows sr
			  where sr.batch_id = $1 and sr.table_name = $2
			)
			and not exists (
			  select 1 from public.sample_batch_rows sr2
			  where sr2.batch_id = $1 and sr2.table_name = $3 and sr2.row_id = c.id::text
			)
			limit 1`, c.child, c.col)
		var id int64
		err := tx.QueryRow(ctx, q, batchID, c.parent, c.child).Scan(&id)
		if err == nil {
			return blockedRefError{ChildTable: c.child, ChildID: id, ParentTable: c.parent}
		}
		if !errors.Is(err, pgx.ErrNoRows) {
			continue
		}
	}
	return nil
}

func taggedTableArray() []string {
	out := make([]string, len(TaggedTables))
	for i, t := range TaggedTables {
		out[i] = "public." + t
	}
	return out
}

func trimRegclass(s string) string {
	if len(s) > 7 && s[:7] == "public." {
		return s[7:]
	}
	return s
}

func tableAllowed(name string) bool {
	for _, t := range TaggedTables {
		if t == name {
			return true
		}
	}
	return false
}