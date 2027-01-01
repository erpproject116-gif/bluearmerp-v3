---
name: finish-with-evidence
description: Use when a task must be carried through to truly done: define done up front, finish every part, verify with real checks, and hand back proof of what works and what is still open.
---

# Finish with evidence

Agents often stop at "mostly done": a draft with placeholders, a fix that was never run, a file that was never opened. This skill makes "done" a checkable state and requires proof before claiming it.

Inspired by the "finish the job and show receipts" idea in lennoxsaint/Skills (MIT) and by common "finisher" skills. "termino" in the source list could not be matched to a specific public skill; this covers the finish-the-task intent. Written from scratch.

## When this applies

- The user asks you to finish, complete, wrap up, or "make sure it's done".
- A task has several parts and some could quietly be skipped.
- Earlier work was reported done but turned out incomplete.
- Before delivering any file, document, build, or result the user will rely on.

It does not grant permission to send, publish, submit, pay, delete, or deploy. Those still need the user's explicit approval.

## Step 1: Write the done contract

Before starting, write a short contract. If the task is tiny, keep it to one line.

- **Outcome:** what will exist when finished, in one sentence.
- **Audience:** who will use or read it, and how they will open it.
- **Done checks:** 3 to 7 concrete checks that prove it works. Each must be observable ("the file opens and shows 3 sheets", not "looks good").
- **Out of scope:** what you will not do, so scope does not creep.
- **Go actions:** anything that needs the user's approval before it happens.

If the user gave acceptance criteria, use them as the done checks. If a check cannot be verified with available tools, say so now and name the substitute check.

## Step 2: Break it into finishable parts

- List the parts. Each part ends in something checkable.
- Mark dependencies and do the blocking parts first.
- Keep a visible checklist with one item in progress at a time.

## Step 3: Do the work, and close loops as you go

- No placeholders left behind: no TODO, TBD, lorem ipsum, "xxx", empty sections, or "insert here" unless the user asked for a template.
- No silent scope cuts. If a part cannot be done, record it as open with the reason.
- If you change approach, update the done contract and say why.

## Step 4: Verify as the audience would

Check the result the way the person receiving it will meet it:

- **Files:** open or render them. Check page count, sheets, slides, images, links, and that nothing is cut off.
- **Code:** run the build, tests, or the actual command. Read the output, not just the exit code.
- **Writing:** read it end to end against the request. Check names, numbers, dates, and links.
- **Data:** recompute key totals independently; check row counts and units.
- **Research:** confirm each key claim has a source you actually opened.

Then run a **gap pass**: compare the result against every item in the original request and every done check. Look for what is missing, not only what is wrong.

## Step 5: Fix, then re-verify

- Fix what failed and re-run the check that failed, plus any check the fix could affect.
- If a failure cannot be fixed, keep it in the open list. Do not relabel it as done.

## Step 6: Hand back a receipt

End with a short receipt:

```
Done: <outcome in one line>
Checked:
- <check> -> <what you observed>
- <check> -> <what you observed>
Not checked / open:
- <item> -> <why, and what would close it>
Needs your go:
- <send / publish / submit / delete>, if any
Files: <paths or attachments>
```

Keep it short. The receipt is proof, not a diary.

## Status words

Use these exactly, so "done" keeps its meaning:

- **Done:** every done check passed and was observed.
- **Done with open items:** usable, but listed items remain; each has a reason.
- **Blocked:** cannot continue without something from the user or an outside system. Say what.
- **Not done:** do not use "done" anywhere if a required check failed.

## Hard rules

- Never claim a check passed unless you ran it and saw the result.
- Never say "should work" in place of a check. If you could not test it, say "not tested" and why.
- Never hide a partial result behind a confident summary.
- Never send, publish, submit, purchase, or delete to "finish" the task without approval.
- Do not pad the receipt with steps the user did not ask about.

## Anti-patterns

- Declaring done right after writing, without opening the output.
- Checking only the part you changed and missing what it broke.
- Leaving TODOs or sample data in a deliverable.
- Reporting "all tests pass" when tests were skipped or none exist.
- Asking the user to verify things you could verify yourself.

## Done means

The done contract's checks all pass, the gap pass found nothing missing, and the receipt lists every check with its observed result plus any open items.

## Example

User: "Finish the monthly sales report spreadsheet."

Contract:
- Outcome: one .xlsx with January sales by region, totals, and a chart.
- Audience: the manager, opened in Excel.
- Done checks: file opens; 3 region rows plus total; totals match source CSV; chart shows all regions; no placeholder text.
- Out of scope: commentary email.

Receipt:

```
Done: monthly sales report, sales-jan.xlsx
Checked:
- Opens in LibreOffice -> 1 sheet, no errors
- Rows -> North, South, East, Total
- Total 1,284,500 matches source CSV sum
- Chart -> 3 bars, labels correct
- Placeholders -> none found
Not checked / open:
- Excel on Windows not tested (opened in LibreOffice)
Needs your go: none
Files: sales-jan.xlsx
```
