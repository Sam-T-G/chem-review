# D-0043: MO is its own module, with four routes in src/app/mo/, one saved list and one id grammar

- Status: proposed
- Date: 2026-11-26
- Decided by: Lead (the card and the names are Sam's, from the plan's cluster C)
- Teams: lead, mo, shell, platform

## Context
The plan (`D-platform/platform.md` §3.4 and §6.4) makes MO a module of its own, with its practice as a tab inside it rather than a Lewis-style part. One home card opens it, and four routes open its four tabs (Lessons, Waves, Free build, Practice).

## Decision
[TBD: filled by W4a.] The plan's draft: the folder `src/modules/mo/`, a store made per mount, the routes `/mo`, `/mo/waves`, `/mo/build`, `/mo/practice` in `src/app/mo/`, one saved list `mo` with ids `L<n>`, `X<n>`, `L<n>:<moKey>`, `x:`, `xm:`, `xs:` and `q:`, and one saved place.

## Consequences
[TBD: filled by W4a.] The W0 hooks hold the four routes, `src/modules/mo/contract.ts` and a closed registry entry.
