## ADDED Requirements

### Requirement: Ask only what is missing or unclear
Baiko SHALL ask one short question (or one compact checklist) at a time, only for required values that are missing or have more than one match, with at most 5 choices showing key details.

#### Scenario: Several laptops
- **WHEN** "laptop" matches 3 items
- **THEN** Baiko asks "Which laptop?" and lists each with price, stock at the user's branch and unit

#### Scenario: Several customers
- **WHEN** "sm seaside" matches 2 customers
- **THEN** Baiko asks which one, with a detail that tells them apart

### Requirement: Never guess money, quantities or accounts silently
#### Scenario: No price found
- **WHEN** no price comes from the user, the price list or the item
- **THEN** Baiko asks for the price and doesn't fill one

#### Scenario: Very low price said
- **WHEN** the user's price is below half the list price
- **THEN** Baiko keeps it but asks the user to confirm

### Requirement: Confirmation summary before the card
Before the draft card, Baiko SHALL show every value, its source and flags, and wait for "ok" or a change.

#### Scenario: Change and cancel
- **WHEN** the user says "change qty to 10" or "wag na"
- **THEN** the summary updates, or the draft is dropped and Baiko says so

### Requirement: Price flags and "same as last time" (John, 17 Dec 2026)
Price order SHALL be: user's stated price → customer's price list → item list price → ask. A price below half the list price, or below cost, SHALL be flagged with a confirmation question. "Same as last time" SHALL only be offered as a choice, never picked automatically, showing date and source document.

#### Scenario: Below cost
- **WHEN** the user states a price below the item's cost
- **THEN** Baiko asks "That price is below cost (₱…). Keep it?" and flags it in the summary

#### Scenario: Same as last time
- **WHEN** the user says "same as last time"
- **THEN** Baiko offers the last price as a choice with its date and document, and waits for the pick

### Requirement: Holiday and Sunday flags
A date on a company holiday SHALL be flagged with "continue?", not blocked. A delivery date on a Sunday SHALL be flagged the same way.

### Requirement: Expiry offers a rebuild
Pending drafts SHALL last 2 hours while asking and 30 minutes once the card is ready. On expiry Baiko SHALL say the draft expired and offer to rebuild it from the same answers.
