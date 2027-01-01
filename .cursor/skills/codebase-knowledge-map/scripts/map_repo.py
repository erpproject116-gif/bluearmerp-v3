#!/usr/bin/env python3
"""Zero-dependency deterministic repository indexer for codebase-knowledge-map.
Scans source files, counts lines by language, extracts local import edges,
and identifies high-centrality hub files.
"""
import argparse, json, os, re, subprocess, sys
from collections import Counter, defaultdict
from pathlib import Path

IGNORE_DIRS = {
    ".git", "node_modules", "dist", "build", "out", "target", "coverage",
    ".next", ".nuxt", ".venv", "venv", "__pycache__", ".cache", ".pytest_cache",
    ".mypy_cache", ".ruff_cache", ".agent-memory", "vendor", "Pods", ".gradle",
}
CODE_EXTS = {
    ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".py", ".go", ".rs",
    ".java", ".kt", ".swift", ".rb", ".php", ".cs", ".cpp", ".c", ".h",
    ".sql", ".prisma", ".graphql", ".vue", ".svelte",
}
IMPORT_PATTERNS = [
    re.compile(r"""(?:import|export)s+.*?froms+['"]([^'"]+)['"]"""),
    re.compile(r"""require(s*['"]([^'"]+)['"]s*)"""),
    re.compile(r"""^s*(?:from|import)s+([a-zA-Z0-9_.]+)""", re.MULTILINE),
]

def git_head(root: Path) -> str:
    try:
        return subprocess.check_output(
            ["git", "rev-parse", "--short", "HEAD"], cwd=root, stderr=subprocess.DEVNULL
        ).decode().strip()
    except Exception:
        return "unknown"

def scan(root: Path):
    files = []
    lang_counts = Counter()
    lang_lines = Counter()
    inbound = Counter()
    edges = defaultdict(list)

    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if d not in IGNORE_DIRS and not d.startswith("."))
        for fname in sorted(filenames):
            fpath = Path(dirpath) / fname
            ext = fpath.suffix.lower()
            if ext not in CODE_EXTS:
                continue
            rel = fpath.relative_to(root).as_posix()
            try:
                text = fpath.read_text(encoding="utf-8", errors="ignore")
            except OSError:
                continue
            line_count = text.count("\n") + (1 if text else 0)
            lang_counts[ext] += 1
            lang_lines[ext] += line_count
            files.append({"path": rel, "ext": ext, "lines": line_count})

            seen = set()
            for pat in IMPORT_PATTERNS:
                for m in pat.finditer(text):
                    target = m.group(1)
                    if target not in seen:
                        seen.add(target)
                        edges[rel].append(target)
                        if target.startswith(".") or "/" in target:
                            norm = os.path.normpath(os.path.join(os.path.dirname(rel), target)).replace("\\", "/")
                            inbound[norm] += 1
                        else:
                            inbound[target] += 1

    largest = sorted(files, key=lambda x: x["lines"], reverse=True)[:15]
    top_targets = [{"target": k, "inbound": v} for k, v in inbound.most_common(20)]
    return {
        "root": str(root.resolve()),
        "git_head": git_head(root),
        "total_code_files": len(files),
        "languages": {ext: {"files": lang_counts[ext], "lines": lang_lines[ext]} for ext in sorted(lang_counts)},
        "largest_files": largest,
        "top_imported_targets": top_targets,
    }

def main():
    p = argparse.ArgumentParser(description="Generate deterministic repo index JSON.")
    p.add_argument("root", nargs="?", default=".", help="Repository root directory")
    p.add_argument("--out", default="", help="Optional output JSON path")
    args = p.parse_args()
    data = scan(Path(args.root))
    payload = json.dumps(data, indent=2)
    if args.out:
        out_path = Path(args.out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(payload + "\n", encoding="utf-8")
        print(f"Wrote {out_path} ({data['total_code_files']} files, HEAD {data['git_head']})")
    else:
        print(payload)

if __name__ == "__main__":
    main()
