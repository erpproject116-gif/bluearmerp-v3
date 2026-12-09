"""Generate P03B migration 349: bluearm_app role, RLS, link-guard triggers."""
from __future__ import annotations

import os
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
TABLES_GO = ROOT / "internal/modules/sampledata/tables.go"
OUT = ROOT / "migrations/349_sample_guard.sql"

# Must match api/internal/modules/sampledata/shared_refs.go SharedParentTables.
SHARED_PARENTS = frozenset(
    {
        "tenants",
        "users",
        "fin_accounts",
        "quo_tax_types",
        "tenant_settings",
        "tenant_modules",
        "inv_units",
        "tenant_standard_field_settings",
        "tenant_branding",
    }
)

RLS_EXPR = """(case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)"""


def parse_tagged_tables() -> list[str]:
    text = TABLES_GO.read_text(encoding="utf-8")
    return re.findall(r'"([a-z0-9_]+)"', text)


def fetch_tables_with_sample_batch(db_url: str) -> set[str]:
    sql = """
    select table_name from information_schema.columns
    where table_schema = 'public' and column_name = 'sample_batch_id';
    """
    proc = subprocess.run(
        ["psql", db_url, "-t", "-A", "-c", sql],
        capture_output=True,
        text=True,
        check=False,
    )
    return {line.strip() for line in proc.stdout.splitlines() if line.strip()}


def fetch_fk_triggers(db_url: str, tagged: set[str]) -> list[tuple[str, str, str, str]]:
    """Return (child_table, child_col, parent_table, parent_col) for FK into tagged tables."""
    sql = """
    select distinct c.conrelid::regclass::text,
           a.attname,
           c.confrelid::regclass::text,
           af.attname
    from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
    join pg_attribute af on af.attrelid = c.confrelid and af.attnum = any(c.confkey)
    where c.contype = 'f'
      and c.conkey is not null
      and array_length(c.conkey, 1) = 1
    order by 1, 2;
    """
    proc = subprocess.run(
        ["psql", db_url, "-t", "-A", "-F", "|", "-c", sql],
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        print(proc.stderr, file=sys.stderr)
        raise SystemExit(f"psql failed: {proc.returncode}")

    out: list[tuple[str, str, str, str]] = []
    seen: set[tuple[str, str, str]] = set()
    for line in proc.stdout.splitlines():
        if not line.strip():
            continue
        parts = line.split("|")
        if len(parts) != 4:
            continue
        child, child_col, parent, parent_col = [p.strip() for p in parts]
        child = child.replace("public.", "")
        parent = parent.replace("public.", "")
        if parent not in tagged:
            continue
        key = (child, child_col, parent)
        if key in seen:
            continue
        seen.add(key)
        out.append((child, child_col, parent, parent_col))
    return out


def main() -> None:
    tagged_list = parse_tagged_tables()
    tagged = set(tagged_list)
    db_url = os.environ.get("DATABASE_URL", "postgresql://postgres:postgres@127.0.0.1:54322/postgres")
    with_batch = fetch_tables_with_sample_batch(db_url)
    fks = [
        fk
        for fk in fetch_fk_triggers(db_url, tagged)
        if fk[0] in with_batch or fk[0] in tagged
    ]

    lines: list[str] = [
        "-- P03B: central sample guard (RLS + link guards). Generated; re-run script after TaggedTables changes.",
        "begin;",
        "",
        "do $$ begin",
        "  if not exists (select 1 from pg_roles where rolname = 'bluearm_app') then",
        "    create role bluearm_app nologin nobypassrls;",
        "  end if;",
        "end $$;",
        "grant bluearm_app to postgres;",
        "grant usage on schema public to bluearm_app;",
        "grant select, insert, update, delete on all tables in schema public to bluearm_app;",
        "grant usage, select on all sequences in schema public to bluearm_app;",
        "grant execute on all functions in schema public to bluearm_app;",
        "alter default privileges for role postgres in schema public",
        "  grant select, insert, update, delete on tables to bluearm_app;",
        "alter default privileges for role postgres in schema public",
        "  grant usage, select on sequences to bluearm_app;",
        "alter default privileges for role postgres in schema public",
        "  grant execute on functions to bluearm_app;",
        "",
        "create or replace function public.sample_link_guard() returns trigger",
        "language plpgsql as $$",
        "declare",
        "  parent_tbl text := TG_ARGV[0];",
        "  fk_col text := TG_ARGV[1];",
        "  parent_pk text := coalesce(TG_ARGV[2], 'id');",
        "  ref_val bigint;",
        "  child_batch bigint;",
        "  parent_batch bigint;",
        "  shared_parents text[] := array["
        + ",".join(f"'{t}'" for t in sorted(SHARED_PARENTS))
        + "];",
        "begin",
        "  if TG_TABLE_NAME = any(shared_parents) then",
        "    return new;",
        "  end if;",
        "  child_batch := coalesce(",
        "    new.sample_batch_id,",
        "    nullif(current_setting('app.sample_write_batch', true), '')::bigint",
        "  );",
        "  execute format('select ($1).%I', fk_col) into ref_val using new;",
        "  if ref_val is null then",
        "    return new;",
        "  end if;",
        "  if parent_tbl = any(shared_parents) then",
        "    return new;",
        "  end if;",
        "  execute format(",
        "    'select sample_batch_id from public.%I where %I = $1',",
        "    parent_tbl, parent_pk) into parent_batch using ref_val;",
        "  if child_batch is null and parent_batch is not null then",
        "    raise exception 'SAMPLE_LINK_BLOCKED' using errcode = 'SMP01';",
        "  end if;",
        "  if child_batch is not null and parent_batch is null then",
        "    raise exception 'SAMPLE_LINK_BLOCKED' using errcode = 'SMP01';",
        "  end if;",
        "  if child_batch is not null and parent_batch is not null and child_batch is distinct from parent_batch then",
        "    raise exception 'SAMPLE_LINK_BLOCKED' using errcode = 'SMP01';",
        "  end if;",
        "  return new;",
        "end;",
        "$$;",
        "",
    ]

    for t in tagged_list:
        lines.extend(
            [
                f"alter table public.{t} enable row level security;",
                f"drop policy if exists bluearm_app_all on public.{t};",
                f"create policy bluearm_app_all on public.{t} as permissive for all to bluearm_app",
                "  using (true) with check (true);",
                f"drop policy if exists sample_world on public.{t};",
                f"create policy sample_world on public.{t} as restrictive for all to bluearm_app",
                f"  using {RLS_EXPR}",
                f"  with check {RLS_EXPR};",
                "",
            ]
        )

    for child, child_col, parent, parent_pk in fks:
        if child not in tagged and child not in SHARED_PARENTS:
            # child might be untagged referencing tagged parent — still guard inserts/updates
            pass
        trig = f"trg_sample_link_{child}_{child_col}"
        if len(trig) > 63:
            trig = "trg_sample_link_" + str(abs(hash((child, child_col))))[:12]
        lines.append(f"drop trigger if exists {trig} on public.{child};")
        lines.append(
            f"create trigger {trig} before insert or update of {child_col} on public.{child}"
        )
        lines.append(
            f"  for each row execute function public.sample_link_guard('{parent}', '{child_col}', '{parent_pk}');"
        )

    lines.append("")
    lines.append("commit;")
    OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {OUT} ({len(tagged_list)} tables, {len(fks)} link triggers)")


if __name__ == "__main__":
    main()