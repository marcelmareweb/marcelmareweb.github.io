# Lesson template

Every lesson is written for a self-paced beginner and follows the same six parts.
A lesson uses the template when its frontmatter has `why` and `youll`; the page
then shows the parts below. `npm run check` enforces the rules marked ✓.

| # | Part | Where it lives | Rule |
|---|---|---|---|
| 1 | **Why it matters** | frontmatter `why` | One sentence, at most 30 words ✓. Says what goes wrong later if you skip this lesson. A message from the case (the Financial Director, Production) can be the reason. |
| 2 | **You'll be able to** | frontmatter `youll` | 2 or 3 points ✓, each starting with a verb a beginner would use (tell apart, calculate, explain, write). No specification terms. |
| 3 | **The idea** | `## The idea` | Only the explanation this lesson needs, about 350 words at most ✓ (figures not counted). No recap of earlier lessons, no preview of later ones beyond a one-clause link. |
| 4 | **Worked example** | `## Worked example` | Exactly one, short, using the case. |
| 5 | **Your task** | `## Your task` | 3 to 6 numbered steps ✓. One action per step, starting with a verb and naming the sheet and cell. The last step is "Answer the checks below." ✓ Optional extras go after the list under "If you want to go further", never inside it. |
| 6 | **The check** | `src/content/assessments/Lnn.json` | A one-sentence `intro`, then the check items. |

The three sections must appear in exactly that order, with no others ✓.

On a template lesson the page leaves out the "Outcomes" line, the "attempts are
unlimited" note and the "Next step" sentence: these are said once, in lesson 1 and
on the course home, and the Next button names the next lesson.

The objectives in `solar-course-spec/curriculum.json` stay as the specification's
record; the page shows the plain-language `youll` points instead.

```md
---
slug: read-the-proposals-and-units
why: "One sentence on why this lesson matters."
youll:
  - "tell … apart"
  - "say whether …"
summary: "One sentence for the course outline."
---

## The idea

## Worked example

## Your task

1. …
2. …
3. Answer the checks below.
```
