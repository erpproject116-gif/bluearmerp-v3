# Spec — baiko-cost

## Requirement: Every model or speech call is behind the budget gate
The paths are copilot ask (all modes), agent loop, help/compose, CMS generate, voice, and openai-compat if it reaches a model.
- Scenario: any limit hit (company tokens/day, user tokens/day, company voice s/day, user voice s/day, ₱/month) → no call to Alibaba, plain "paused" message, typing and record tables still work.
- Scenario: the check itself fails → no call (fail closed).

## Requirement: The ₱ month counts tokens and voice
Monthly spend SHALL equal token spend plus voice spend for the Manila calendar month, priced by the model used, at `BAIKO_USD_PHP_RATE` (default 64.05).

## Requirement: Limits are never unlimited
- Scenario: admin sends 0 or a negative number → 422, not saved.
- Scenario: admin sends more than the maximum, or a user limit above the company limit → 422.
- Scenario: an old stored 0 → treated as the default limit.

## Requirement: 80% alert reaches people
Crossing 80% of any company limit SHALL create one in-app bell notification per owner/admin per period. No email or SMS.

## Requirement: Voice length is measured by the server
The browser's stated duration SHALL NOT be used for limits or cost. Unreadable or over-30-second clips are refused before any call.
