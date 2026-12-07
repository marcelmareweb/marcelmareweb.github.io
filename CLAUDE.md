# CLAUDE.md: Should We Invest in Solar?

A self-paced online course from The Spotted Ape, developed as its own offering
with its own repository and release cycle. It is published from this repository
(`marcelmareweb/marcelmareweb.github.io`, public) to https://marcelmareweb.github.io.
This file governs further development.

**This repository is public.** Planning, commercial and decision documents live
outside it, in `../solar-course-private/`, and are described in
`CLAUDE.local.md` (not committed). Never copy them, or prices, payment, legal or
learner details, into this repository.

## Start of every session

1. Read `CLAUDE.local.md`, then the progress and decision files it points to.
2. Run `npm run verify` if you are about to change code, so you know the baseline.

## The goal

A learner can complete the course alone, start to finish, with no instructor, no
account and no required video. Every change must keep that true.

Priority when sources conflict: this file → the product specification (private)
→ `solar-course-spec/` (registers and JSON data) → the decision record (private).

## Authority

- **Content, teaching and code decisions:** make them, then record each one, with
  the reason, in the private decision record. Do not stop to ask about wording,
  structure, checks, layout or refactoring.
- **Owner decisions:** commercial, legal, rights, data and launch questions are
  the owner's. If a task depends on one, ask, and meanwhile build so the decision
  stays open.
- **Pushing `main` publishes the live site** (`.github/workflows/deploy.yml`).
  Work on a branch; merge to `main` and push only when told to, after
  `npm run verify` passes. Never change DNS or edit the main site repository
  without an explicit instruction in this session.

## Commands

Node 24 (`.nvmrc`); `npm install` once.

| Command | What it does |
|---|---|
| `npm run dev` | Dev server at http://localhost:4321 |
| `npm run check` | Content integrity check, then `astro check` |
| `npm test` | Unit tests (finance engine, marking, word count, evidence rules) |
| `npm run build` | Static build to `dist/` |
| `npm run test:browser` | Drives Chrome through the whole course (build first) |
| `npm run verify` | All of the above, in order. Must pass before every commit |

## Where things live

The full map of what to edit for each kind of change is in `README.md`, "Edit the
content". In short: lesson text in `src/content/lessons/L01–L20.md`, checks in
`src/content/assessments/`, lesson metadata in `solar-course-spec/curriculum.json`,
course copy in `src/data/course.json`, case figures in `src/data/case.json` (all
tables and charts are generated from it through `src/lib/finance.ts`, so they can
never disagree with the model).

## Working style

- One branch per change (`main` is the live site); small commits.
- Run `npm run verify` before each commit; fix every failure, never skip a check.
- When you add a lesson, check or figure, extend `scripts/check-content.mjs`,
  the unit tests or `tests/browser/smoke.mjs` so the new rule is enforced.
- Inspect visual changes in a browser at 1440px and 390px, plus keyboard and
  reduced motion for changed interactions.
- Keep the private progress file current: what changed, what is next, so a new
  session can pick up without this conversation.

## Brand

The course uses The Spotted Ape's brand, adapted for a long reading and practice
surface. The source of truth is the main site, a sibling folder:
`../the-spotted-ape/` (design direction in its `CLAUDE.md`; tokens in
`src/styles/tokens.css`; voice in `docs/brand-strategy/BRAND_STRATEGY.md`;
terms in `GLOSSARY.md`). If the main site's tokens change, mirror the values in
`src/styles/global.css` here.

- **Colour:** ink `#0D0B0A`, paper `#FFFFFF`, greys `#F3F3F3` / `#D9D9D9` /
  `#626262`. Yellow `#FFFF00` marks commitment and position only: a chosen
  answer, the current lesson, progress, a highlighted table row, a primary
  action's hover. Never text on white, never a panel or section background.
  Green, amber and red are for feedback states only.
- **Type:** Inter, self-hosted from `public/fonts/` (OFL), 600 for headings, 400
  for reading, 500 for UI and labels. No serifs. Labels in sentence case: no
  uppercase, no tracked-out eyebrows. Monospace only for Excel formulas and cell
  references.
- **Controls:** buttons are pills; the primary is ink and fills yellow on hover
  and focus, one per view. Answer choices are square with a 1px ink border and
  fill yellow when chosen. Panels use an 8px radius; no shadows, no gradients.
- **Logo:** the yellow ape (`public/brand/logo-192.png`, `public/logo.png`)
  with the wordmark THE SPOTTED APE. Use the artwork as supplied: never redraw,
  recolour, crop or rotate it.
- **Voice:** plain, specific, human, with some wit; no generic motivational
  lines. Headlines are short.

## Truthfulness rules (from the spec; do not weaken)

- Cape Manufacturing is fictional; tariffs, rates and supplier figures are
  teaching assumptions, never forecasts or advice.
- Anything written for the course rather than taken from a source is labelled
  illustrative.
- Completion is a self-assessed course completion record: never call it a
  qualification, certificate of competence, CPD or accredited.
- Do not advertise a course library, price, cohort or membership that does not
  exist. No outcome claims.
- Progress stays in the learner's browser; the "nothing is sent to a server"
  promise must stay true unless an owner decision changes it.

## Relationship to the main site

`thespottedape.com` (repository `spottedape/spottedape.github.io`) currently links
to the older Quarto version of this course at `/Courses/solar-investment/learn/`.
That archive must stay served. Pointing the main site's course links here is a
separate change in that repository, made only on instruction.
