---
name: code-security-audit
description: Use when auditing a codebase, API, or pull request for security vulnerabilities so findings are threat-modeled, locally verified, and free of false-positive noise.
---

# Code Security Audit

Perform a rigorous, evidence-backed security audit on any repository using only local code inspection and free tooling—separating proven exploitable paths from theoretical lint noise.

## When to Use

- Pre-release security review of a web app, API, CLI, mobile app, or library.
- Auditing auth, payments, file uploads, webhooks, multi-tenant isolation, or sensitive PR diffs.

## Workflow

### Phase 1: Scope Lock & Threat Model (Before Scanning)
1. **Define Scope**: List target directories, entry points, and out-of-scope paths (e.g., test fixtures, vendored examples). Never run active attacks against live external systems.
2. **Map Assets & Trust Boundaries**:
   - What must be protected? (user PII, credentials, tenant data, billing, admin actions, filesystem/RCE).
   - Who are the actors? (unauthenticated internet, authenticated standard user, cross-tenant user, admin, CI/supply chain).
   - Where does untrusted data enter? (HTTP params/headers/bodies, webhooks, uploaded files, DB/external API responses, env/CLI args).

### Phase 2: Attack-Surface & Sink Enumeration
Systematically trace entry points to dangerous sinks (see `references/owasp-sink-checklist.md` for the full sink checklist):
1. **AuthN & AuthZ / IDOR**: Every mutating or sensitive read endpoint must verify *both* identity and object-level ownership/tenant scope.
2. **Injection**: SQL/NoSQL queries, shell commands (`exec`, `spawn`, `subprocess`), template engines, LDAP/GraphQL, XSS (`innerHTML`, `dangerouslySetInnerHTML`).
3. **SSRF & Path Traversal**: User-controlled URLs fetched server-side; user-controlled filenames joined into filesystem paths without canonicalization + prefix check.
4. **Secrets & Crypto**: Hardcoded keys, weak hashing (MD5/SHA1 for passwords), predictable tokens (`Math.random`), unverified JWT signatures/algorithms, missing webhook HMAC verification.
5. **Business Logic & Race Conditions**: Double-spend/TOCTOU, price/role tampering in request bodies (mass assignment), missing rate limits on auth/OTP/reset endpoints.
6. **Dependencies & Config**: Run free local audit tools if available (`npm audit`, `pip-audit`, `cargo audit`, `git grep` for secrets), check CORS (`*` with credentials), CSP, cookie flags (`HttpOnly`, `Secure`, `SameSite`).

### Phase 3: Bounded Local Verification (Evidence → Finding → Path)
For every candidate issue, **prove reachability** before reporting it:
1. Trace the complete path: `Untrusted Source (file:line)` → `Transforms/Sanitizers` → `Dangerous Sink (file:line)`.
2. Check whether middleware, framework defaults, or validation schemas already block the attack.
3. Score **Priority** (Critical / High / Medium / Low based on impact) separately from **Certainty** (Confirmed / Likely / Needs Runtime Check).
4. **Drop or downgrade** anything where you cannot show an actual untrusted-to-sink path.

### Phase 4: Minimal-Diff Remediation & Structured Report
Produce a concise report containing:
1. **Scope & Threat Model Summary** (plus explicit limits of what was *not* audited).
2. **Findings Table**: `ID | Severity | Certainty | Category | Location (file:line) | Summary`.
3. **Detailed Findings** (for Critical/High/Medium):
   - **Boundary & Path**: exact source → sink chain with `file:line`.
   - **Impact**: concrete exploit outcome.
   - **Smallest Effective Fix**: minimal code change that eliminates the root cause without breaking callers.
   - **Verification Test**: how to prove the fix closes the hole.

## Hard Rules

- **Require a boundary and a result**: No finding without (a) an untrusted input crossing a trust boundary and (b) a concrete security impact.
- **No live exploitation**: Only inspect source code and run isolated local unit/repro tests—never probe production or third-party hosts.
- **Smallest effective fix**: Recommend targeted, idiomatic source fixes rather than sweeping rewrites.
- **Never leak secrets in the report**: Redact any discovered keys/tokens (show only first 4 chars + file:line).

## Anti-Patterns

- Dumping 50 generic static-analysis warnings without checking whether the code is even reachable.
- Reporting missing HTTP security headers as "Critical" while missing an unauthenticated IDOR.
- Recommending regex blocklists for SQL/XSS/path-traversal instead of parameterized queries, context-aware escaping, or canonical path prefix checks.

## Done Definition

- [ ] Scope, assets, actors, and trust boundaries are explicitly documented.
- [ ] All 6 attack-surface categories (plus free local dependency/secret checks if applicable) were inspected.
- [ ] Every reported finding includes an exact `Source → Sink` path, separate Priority & Certainty, and a minimal fix.
- [ ] Audit limits (unexamined services, runtime-only configs, infra) are explicitly stated.

## Short Example

- **SEC-01 | High | Confirmed | Path Traversal | `src/files/download.ts:29`**
  - **Path:** `req.query.name` (`download.ts:14`) → `path.join(UPLOAD_DIR, name)` (`download.ts:29`) → `res.sendFile(fullPath)`. No canonicalization or prefix check.
  - **Impact:** `?name=../../.env` reads arbitrary server files readable by the app user.
  - **Fix:** Resolve `const resolved = path.resolve(UPLOAD_DIR, path.basename(name))` and assert `resolved.startsWith(path.resolve(UPLOAD_DIR) + path.sep)` before reading.

---
*Inspired by cloudflare/security-audit-skill and zhaoxuya520/reverse-skill.*
