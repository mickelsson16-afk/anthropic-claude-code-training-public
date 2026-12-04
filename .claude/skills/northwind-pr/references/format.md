# Northwind pull request format

Title: `<TICKET-ID>: <what it does>`

Body, with these four headings in this order:

## What changed

One plain-language paragraph: what the app can do now that it could not before. No file list and no bullets.

Follow it with one line starting `**Business impact:**`.

## How I verified it

The commands that were run and what they output, copied from the evidence file, for example `` `npm test`: Tests 12 passed ``. A check marked `NOT RUN` or `FAIL` is reported that way. Manual checks say who did them and what appeared.

## Acceptance criteria

Every checkbox from the ticket, in the ticket's wording. Leave a box unticked unless it is fully met, and add `Partial:` or `Not met:` with the reason.

## Deliberately not done

Anything out of scope, left for a follow-up, or noticed and not fixed. Write `Nothing.` only if that is true.
