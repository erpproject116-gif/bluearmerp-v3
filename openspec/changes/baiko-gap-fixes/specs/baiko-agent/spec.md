# baiko-agent — delta (Phase 1)

## ADDED Requirements
The Phase 1 requirements in `baiko-agent-plan/openspec/changes/baiko-agent-v2/specs/baiko-agent/spec.md` apply unchanged, with these additions:

### Requirement: Agent loop inside limits
The agent loop SHALL check budgets (S1.7) before every model step and SHALL stop with a plain partial answer when steps, tokens or time run out.

### Requirement: Registry is the only tool path
The agent SHALL see and call only tools from the registry that fit the question and the user's permissions.

### Requirement: Every number has a source
Answers SHALL show sources, and the answer checker SHALL refuse numbers not found in tool rows.

### Requirement: Measured again
After the loop is built, the 20-question measurement SHALL be re-run and limits changed only with John's OK.
