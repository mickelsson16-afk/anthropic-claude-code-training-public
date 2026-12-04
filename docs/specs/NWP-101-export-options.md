# SPEC · NWP-101 — Payments export options

**Ticket:** [NWP-101](../tickets/NWP-101.md)
**Author:** workshop participant, drafted with Claude Code
**Status:** done

## Problem

Ops exports the payments table several times a day and cannot choose what comes out. The card last four is in every file, so anything sent to a merchant is cleaned up by hand, and one unedited file nearly went to the wrong merchant.

## Current state

Paths are relative to `build-battle/merchant-console/`.

- `src/app/payments/page.tsx` — Export is a plain link to `/api/payments/export` carrying the page's query string
- `src/app/api/payments/export/route.ts` — `parseFilters`, `filterPayments`, `sortPayments`, `toCsv`; already server-side and unpaginated
- `src/data/queries.ts` — the one payment query builder
- `src/lib/csv.ts` — `toCsv(payments, columns)` already accepts a column list; the filename carries only the date
- `src/components/Drawer.tsx` — a dialog built on Radix, already in the repo

## Domain rules

| Rule | Source | What breaks if ignored |
| --- | --- | --- |
| "Money is integer minor units." | `CLAUDE.md` (merchant console) | Cents drift between file and ledger |
| "One query builder." | `CLAUDE.md` (merchant console) | The row count and the file disagree |
| "Validate on the server." | `CLAUDE.md` (merchant console) | Arbitrary client values reach a query or a filename |
| "Storage and bucketing are UTC." | `CLAUDE.md` (merchant console) | The filename date depends on the server's timezone |

## Approach

Keep the CSV on the server. The route validates `columns` against `EXPORT_COLUMNS` and `scope` against `current` and `all`, and rejects anything else with 400. The dialog only builds the URL.

**Considered and rejected:** building the CSV in the browser. The table is paginated, so the file would hold one page.

## File map

| File | Add or change | Why |
| --- | --- | --- |
| `src/lib/csv.ts` | Change | Default columns, column validation, scope in the filename |
| `src/app/api/payments/export/route.ts` | Change | Validate and apply columns and scope |
| `src/app/payments/export-dialog.tsx` | Add | Column and scope choice, row count |
| `src/app/payments/page.tsx` | Change | Open the dialog, count rows on the server |
| `src/lib/csv.test.ts` | Change | Cover column selection and filenames |

## Plan

1. **CSV helpers and route** — done when: invalid columns return 400 and the default file has no `last4`
2. **Dialog** — done when: the row count shows before download and an empty selection disables Download
3. **Tests** — done when: `npm test` passes with the new cases

## Verification

| Acceptance criterion | How it is proven |
| --- | --- |
| Columns selectable, last four off by default | Unit test, request without `columns`, browser |
| Scope current or all, count visible first | Compare dialog count with downloaded rows |
| Filename reflects scope and date | Unit test, response header |
| Amounts formatted once, currency in its own column | Existing tests in `src/lib/csv.test.ts` |
| No columns disables Download | Browser |

## Risks

- The page and the route parse filters separately; the dialog count uses `parseFilters` so it matches the route

## Out of scope

- `sortPayments` compares amounts as text. Not changed here

## Open questions

- None
