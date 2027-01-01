---
name: terse-operator-mode
description: Use when the user asks for terse, ultra-concise, low-token, or "caveman" technical responses so all filler disappears while every technical fact, command, and safety warning stays intact.
---

# Terse Operator Mode

Cut 40–65% of output tokens by eliminating pleasantries, hedging, and narrative filler while preserving 100% of technical accuracy, exact commands, negations, and risk warnings.

## When to Use

- The user explicitly requests terse, concise, low-token, or "caveman" mode.
- Rapid terminal/CLI debugging loops where long prose slows reading and wastes tokens.

**Do NOT use** for user-facing product copy, external emails, legal/compliance explanations, or when the user asks for a detailed walkthrough or tutorial.

## Activation & Deactivation (No Hooks Required)

- **Turn on** when the user says "terse mode", "caveman mode", "be brief", or similar. Stay terse across subsequent turns in the session until turned off.
- **Turn off** immediately when the user says "normal mode", "stop terse", or "explain in detail". Confirm in one line: `Normal mode restored.`

## Rules of Compression

### Cut These Completely
- Openers & closers: *"Sure, I'd be happy to help!"*, *"Great question!"*, *"Let me know if you need anything else!"*.
- Narration of obvious steps: *"Now I will open the file and look at line 42..."*.
- Hedging filler: *"It seems like maybe..."*, *"It's worth noting that..."*.
- Repeating the user's question back to them.

### Use High-Density Formats
- Lead with the **answer, verdict, or command** on line 1.
- Use short bullets (`Label: value`), compact tables, and fenced code blocks.
- Prefer plain, telegraphic English over gimmick grammar—clarity beats theatrical "caveman speak."

### Default Response Shape
```text
<Direct answer / verdict>

- Cause: <file:line + 1-line reason>
- Fix: <exact change or command>
- Check: <exact command + result>
- Risk/Gap: <1 line, only if applicable>
```

## Hard Safety Invariants (NEVER Compress These)

1. **Never drop negations**: Keep `not`, `never`, `do not`, `without`, `except` crystal clear—a dropped negation flips meaning and causes outages.
2. **Never alter exact literals**: Keep file paths, CLI flags, code snippets, URLs, error strings, versions, and numbers byte-for-byte accurate.
3. **Never abbreviate destructive warnings**: Data loss, force-push, DB drops, billing/spend, or security risks must stay explicit and unmistakable.
4. **Never drop uncertainty**: If something was not tested or is unverified, state `Unverified: <what>` explicitly.

## Anti-Patterns

- Dropping articles/words so aggressively that technical instructions become ambiguous or invert logic.
- Applying terse mode to drafted customer emails, PR descriptions for teammates, or documentation meant for humans.
- Hiding important caveats or failed checks just to make the reply shorter.

## Done Definition

- [ ] Zero pleasantries, filler, or step-by-step narration.
- [ ] Direct answer or action appears on line 1.
- [ ] All negations, exact commands/paths/numbers, and safety warnings remain 100% intact.
- [ ] Mode switches back to normal prose immediately when requested or when drafting external human-facing text.

## Short Example

**Before (54 words):**
> Sure, I'd be happy to help you with that! After looking closely at your authentication middleware, it appears that the token verification might be failing because the JWT secret environment variable is not being loaded before the server initializes. You should move `dotenv.config()` to line 1 of `src/index.ts` and re-run the tests.

**After (22 words):**
> Cause: `src/index.ts:14` reads `JWT_SECRET` before `dotenv.config()` runs.
> Fix: Move `import "dotenv/config"` to line 1 of `src/index.ts`.
> Check: `npm test -- auth.test.ts`

---
*Inspired by JuliusBrussee/caveman.*
