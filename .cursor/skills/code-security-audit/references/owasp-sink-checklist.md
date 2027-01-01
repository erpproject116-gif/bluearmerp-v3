# OWASP & Dangerous Sink Quick-Reference Checklist

Use during Phase 2 of `code-security-audit` to ensure systematic coverage across languages.

## 1. AuthN / AuthZ & Multi-Tenant Isolation
- [ ] Every non-public route enforces authentication middleware/guard.
- [ ] Every object fetch/update/delete scopes query by authenticated `userId` / `tenantId` (prevents IDOR).
- [ ] Role/permission checks read from verified server session/JWT claims—never client headers or body fields.
- [ ] JWT verification pins allowed `algorithms` (blocks `alg: none` and RS256→HS256 confusion) and validates `exp`, `iss`, `aud`.
- [ ] Password resets, OTPs, and login endpoints enforce rate limiting and constant-time comparison (`timingSafeEqual`).

## 2. Injection Sinks
- [ ] **SQL/NoSQL**: All queries use parameterized placeholders or strict ORM bindings; no string interpolation in `ORDER BY`, `LIMIT`, or raw SQL.
- [ ] **Command**: Avoid `sh -c`, `shell: true`, `os.system`, `eval`, `exec`; pass argument arrays to `execFile`/`spawn`/`subprocess.run(..., shell=False)`.
- [ ] **XSS / Template**: No unescaped `innerHTML`, `outerHTML`, `dangerouslySetInnerHTML`, `v-html`, or server-side template rendering of user strings.
- [ ] **Deserialization**: Avoid `pickle.loads`, `yaml.load` (use `safe_load`), `unserialize`, or unsafe `JSON.parse` prototype pollution (`__proto__`, `constructor`).

## 3. SSRF, Redirects & Filesystem
- [ ] Server-side HTTP fetches of user URLs validate scheme (`https:`), resolve DNS, and block private/loopback/link-local/metadata IPs (`127.0.0.0/8`, `10.0.0.0/8`, `169.254.169.254`, `::1`).
- [ ] Open redirects validate target URLs against an allowlist of relative paths or trusted origins.
- [ ] File uploads validate size, MIME/magic bytes, strip user-controlled paths, and store outside executable web roots.
- [ ] Zip/tar extraction guards against Zip Slip (`../` entries escaping target directory).

## 4. Cryptography, Webhooks & Secrets
- [ ] Passwords hashed with Argon2id, scrypt, or bcrypt (never MD5/SHA1/raw SHA256).
- [ ] Tokens/session IDs generated with CSPRNG (`crypto.randomBytes`, `secrets.token_urlsafe`).
- [ ] Webhooks verify HMAC signatures over raw request bytes with constant-time comparison and replay timestamp window.
- [ ] No hardcoded API keys, private keys, or credentials in source, configs, or git history.

## 5. Business Logic & Config
- [ ] Mass assignment prevented via explicit field allowlists (Zod/Pydantic/DTO) rather than spreading `req.body` into DB models.
- [ ] Financial/quota/inventory mutations run inside atomic DB transactions or conditional updates (`WHERE balance >= amount`).
- [ ] CORS does not reflect arbitrary `Origin` with `Access-Control-Allow-Credentials: true`.
- [ ] Session cookies set `HttpOnly`, `Secure`, and `SameSite=Lax` (or `Strict`).
