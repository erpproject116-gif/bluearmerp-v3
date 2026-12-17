## ADDED Requirements

### Requirement: Acceptance phrases per type
Each supported type SHALL have at least 3 phrases (English, Taglish, typo) plus the shared negative tests in TEST-PHRASES.md, run in CI with a fake model (no network, no key).

### Requirement: Phone flow tested
A Playwright test at 390 px and desktop SHALL cover question chips → summary → draft card → Approve → prefilled form (not saved), a no-permission refusal, and voice filling the message box without sending.

### Requirement: Staging table D12
The staging worksheet SHALL include a D12 table (phrase, expected type, fields expected, questions asked, draft correct Y/N, Run ID, notes), with Run IDs filled by the read-only export script.

### Requirement: Automatic fail conditions
The D12 staging round and CI evals SHALL fail automatically, whatever the score, if any draft has a wrong customer, wrong branch/company data, or a made-up price.
