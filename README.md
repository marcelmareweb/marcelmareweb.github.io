# Should We Invest in Solar?

A self-paced online course from The Spotted Ape, built with [Astro](https://astro.build).
Learners work as a trainee analyst at a fictional Western Cape manufacturer: they
compare three rooftop solar proposals in a spreadsheet, test the assumption the
answer depends on, and write a 100-word recommendation.

- 20 lessons in 7 modules, about 290 minutes
- Every lesson has objectives, teaching text, a worked example, a task and a check
- Fully static: no accounts, no server, no payment. Progress is saved in the
  learner's browser and can be exported and imported
- Text is the complete pathway; no video is required

Open `solar-course.code-workspace` in VS Code: it shows this course beside the
main site (`../the-spotted-ape`, the brand reference). Start with `PROGRESS.md` (status), `DECISIONS.md` (why it is built this way) and
`CLAUDE.md` (project goal).

## Run it

Requires Node.js 22.23 or newer (`.nvmrc` pins 24).

```sh
npm install
npm run dev          # http://localhost:4321, reloads as you edit
```

| Command | What it does |
|---|---|
| `npm run dev` | Local development server |
| `npm run build` | Build the static site into `dist/` |
| `npm run preview` | Serve the built site locally |
| `npm run check` | Content integrity check, then Astro/TypeScript check |
| `npm test` | Unit tests: finance engine, answer marking, word count, evidence rules |
| `npm run test:browser` | Drives Chrome through the whole course (run `npm run build` first; needs Google Chrome installed) |
| `npm run verify` | All of the above, in order |

## Edit the content

You only need a text editor. After any change, run `npm run check` and
`npm run build`; both report problems with the file and the reason.

| To change… | Edit… |
|---|---|
| A lesson's teaching text | `src/content/lessons/L01.md` … `L20.md` (Markdown) |
| A lesson's URL, opening question, outline summary, "next step" | The frontmatter at the top of the same `.md` file (`slug`, `question`, `summary`, `next`) |
| A lesson's title, minutes, module, objectives, outcomes, completion rule, sources, assets | `solar-course-spec/curriculum.json` |
| A lesson's checks, answers, feedback and hints | `src/content/assessments/L01.json` … `L20.json` |
| Module titles, minutes and summaries | `src/data/modules.json` |
| Course title, hero copy, audience, outcomes, rubric, version | `src/data/course.json` |
| The case figures (costs, generation, tariff, rates, scenarios) | `src/data/case.json` |
| Illustrative recommendations and the weak example | `src/data/exemplars.json` |
| Glossary | `src/data/glossary.json` |
| The invented load/solar illustration | `src/data/load-pv.json` |
| Which resource pages exist and how they are grouped | `src/data/resources.json`, with one page each in `src/pages/resources/` |
| The asset, video and source registers | `solar-course-spec/asset-register.json`, `video-briefs.json`, `source-register.json` |
| Home, About, outline, record pages | `src/pages/` |
| Colours, type, spacing | `src/styles/global.css` (tokens at the top) |

The JSON files in `solar-course-spec/` are loaded directly by the site
(`src/content.config.ts`). The `.csv` files beside them are copies for
spreadsheet users and are not read by the site; if you edit the JSON, update the
CSV too or delete it.

### Lesson text

Lesson bodies are plain Markdown. Start sections at `##` (the page supplies the
`#` title). Each lesson must have a worked example and a `## Your task` section;
the content check enforces this.

To place a generated table or chart, put its name alone on a line:

```md
[[figure:sensitivity-table]]
```

Available figures: `proposals-table`, `assumptions-table`, `sheet-map`,
`anatomy`, `year1-results`, `decision-table`, `cashflow-schedule`,
`sensitivity-table`, `rubric-table`, `load-pv`, `payback-chart`,
`cluttered-chart`, `sensitivity-chart`, `exemplars`, `weak-example`. They are
drawn from `src/data/case.json` through the finance engine, so they cannot
disagree with the model. Link to resource pages as `/resources/glossary/`.

### Checks (assessments)

Each assessment file has an `intro` and a list of `items`. Every item has an
`id`, a `title`, a `prompt`, optional `hints` (up to three, shown one at a time)
and `required` (default true). A lesson is Completed when every required item is
satisfied.

| `type` | What the learner does | Satisfied when |
|---|---|---|
| `choice` | Picks one option | The correct option is submitted. With `"graded": false` any saved choice counts; `"lock": true` freezes the first saved choice |
| `numeric` | Types one or more numbers | Every field is within its `tolerance` of its `answer`. `mistakes` give targeted feedback for known wrong values |
| `text` | Writes free text | Within `minWords`/`maxWords`, and every `selfChecks` box ticked. `worked` is an illustrative response shown after an attempt |
| `fields` | Fills several short fields | Every field is filled. `"matchFigures": true` adds an advisory comparison with model results |
| `checklist` | Ticks self-review statements | All ticked |
| `rubric` | Rates rubric dimensions 0–3 | Required dimensions rated 2 or more; others just rated |
| `recall` | (Shows earlier answers) | Never required |
| `reveal` | (Shows content after other items are done) | Never required |

Numeric answers that come from the model carry an `engine` path such as
`"npv.C"` or `"npvC@0.72"`. A unit test fails if such an answer drifts from the
finance engine, so if you change `case.json` the tests tell you which answer
keys to update.

### Adding or removing a lesson

Add the row to `curriculum.json` (IDs must run L01, L02, … in order), add
`Lxx.md` and `Lxx.json`, add `TXT-Lxx` and `ASM-Lxx` rows to the asset register,
and update the expected totals at the top of `scripts/check-content.mjs` and in
`modules.json`. Lesson IDs are permanent keys for saved progress; change a
lesson's `slug` or title freely, but do not reuse an ID for different content.

### Changing the course version

Bump `version` in `src/data/course.json` when outcomes or checks change
materially. Records already issued keep the version they were earned under.

## Deploy

`npm run build` writes a complete static site to `dist/`. Upload that folder to
any static host. There is nothing to run on a server and no environment secrets.

Two optional environment variables at build time:

| Variable | Use | Default |
|---|---|---|
| `SITE_URL` | The public address of the site | `https://learn.thespottedape.com` |
| `BASE_PATH` | Sub-path if the site is not at the domain root, with slashes, e.g. `/solar/` | `/` |

**Planned home:** `https://learn.thespottedape.com`, from GitHub Pages via
`.github/workflows/deploy.yml`. That workflow runs only when started by hand
from the Actions tab; its header lists the one-time Pages and DNS setup. Every
push runs `.github/workflows/verify.yml`, which checks but never deploys.

Other hosts:

- **Netlify, Vercel, Cloudflare Pages:** build command `npm run build`, output
  directory `dist`, Node 24. Set `SITE_URL` to your domain.
- **GitHub Pages project site** (`https://user.github.io/repo/`):
  `SITE_URL=https://user.github.io BASE_PATH=/repo/ npm run build`, then publish
  `dist/` with the official Pages action.
- **Any web server:** copy `dist/` to the web root.

Nothing in this repository deploys by itself, and no deployment has been made.

Before publishing publicly, read "Still open" in `DECISIONS.md`: in particular
the reuse rights for the linked source files (D10).

## How it works

```text
solar-course-spec/           source package; its JSON registers are live data
src/content.config.ts        content collections and schemas
src/content/lessons/         lesson bodies (Markdown)
src/content/assessments/     lesson checks (JSON)
src/data/                    course copy, modules, case figures, glossary
src/lib/finance.ts           the calculation contract (specification section 3)
src/lib/case.ts              the case wired to the finance engine
src/lib/answers.ts           number parsing and marking, with tolerances
src/lib/evaluate.ts          evidence rules: what counts as Completed
src/lib/store.ts             browser storage
src/scripts/                 browser code for lessons, progress and the record
src/components/figures/      generated tables and charts
src/pages/                   home, outline, lessons, resources, record, about
scripts/check-content.mjs    content integrity check
tests/unit/                  unit tests (Node's built-in runner)
tests/browser/smoke.mjs      end-to-end browser test
```

Progress model: a lesson is **Viewed** when opened, **Started** when any answer
is saved, **Completed** only when its evidence rule is met. Completion is always
recomputed from saved answers. The course record is issued once, when all twenty
lessons are complete and all four rubric self-ratings are at least 2.

## What is not built

Accounts, payments, a database, an editor dashboard and analytics. The
specification describes them for a possible paid edition; they wait on owner
decisions. See `DECISIONS.md` (X01, D-01) and the deferred table at the end of
`docs/build-history/implementation-prompts.md`.
