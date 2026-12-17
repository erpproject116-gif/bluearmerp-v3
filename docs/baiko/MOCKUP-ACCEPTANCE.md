# Baiko mockup acceptance (1440 / 390)

Compare live UI under `.baiko-root` to handoff PNGs in `baiko-agent-handoff/mockups/png/`.

| Mockup | Surface | Check |
|--------|---------|--------|
| 01 desktop streaming | `/app/baiko` | Status pill, work-log steps (rings), user brand bubble, composer + context chips |
| 02 answer + approval | `/app/baiko` | Sources footer, slip DraftCard (Why, Approve / Edit in module / Deny), feedback |
| 03 admin settings/usage | Help feedback › Baiko tabs | Settings toggles + privacy seg + budgets; usage KPIs + day bars |
| 04 admin review | Baiko review | Reason tag, Mark reviewed / Ignore |
| 05 phone clarify | Panel or `/app/baiko` @ 390 | Clarify options, composer attach/hold-to-talk |
| 06 phone approval | 390 | Deny + Approve min-height 48 |
| 07 phone history | 390 History | Bottom sheet, Today/Yesterday/Older, Remembered |
| 08 attach camera | Composer ＋ | Take photo / Choose photo / Choose file sheet |
| 09 feedback memory | Answer footer | Thumbs, down reasons, Remember card |
| 10 empty briefing | Empty `/app/baiko` | Greeting + briefing card when enabled + quick chips |
| 11 states | Banners / skeleton | Offline, off-by-admin, loading skeleton, expired slip |

**Guards:** `npm run check:nav`, `node scripts/check-ui-rules.mjs` on touched files, `npx tsc -b`.

**Not claimed without screenshots:** pixel-perfect match. Implementer must capture 1440 desktop and 390 phone for 01–11 after deploy.
