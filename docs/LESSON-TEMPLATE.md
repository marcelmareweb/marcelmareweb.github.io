# Lesson template

Every lesson is written for a self-paced beginner and follows the same six parts.
The lesson page has no other layout. `npm run check` enforces the rules marked ✓.

| # | Part | Where it lives | Rule |
|---|---|---|---|
| 1 | **Why it matters** | frontmatter `why` | One sentence, at most 30 words ✓. Says what goes wrong later if you skip this lesson. A message from the case (the Financial Director, Production) can be the reason. |
| 2 | **You'll be able to** | `objectives` in `solar-course-spec/curriculum.json`, separated by `;` | 2 or 3 points ✓, each starting with a verb a beginner would use (tell apart, calculate, explain, write). No specification terms. |
| 3 | **The idea** | `## The idea` | Only the explanation this lesson needs, about 350 words at most ✓ (figures not counted). No recap of earlier lessons, no preview of later ones beyond a one-clause link. |
| 4 | **Worked example** | `## Worked example` | Exactly one, short, using the case. |
| 5 | **Your task** | `## Your task` | 3 to 6 numbered steps ✓. One action per step, starting with a verb and naming the sheet and cell. The last step begins "Answer the checks below" ✓, and may say what the checks hold ("Answer the checks below: save your text and rate it."). Optional extras go after the list under "If you want to go further", never inside it. |
| 6 | **The check** | `src/content/assessments/Lnn.json` | A one-sentence `intro`, then the check items. |

The three sections must appear in exactly that order, with no others ✓.

Lesson pages do not repeat course-wide rules. How checks work, that the case is
fictional and what the model leaves out are said once, in lesson 1 (and briefly on
the course home). The Next button names the next lesson.

When you change a lesson's objectives, update `curriculum.csv` to match.

```md
---
slug: read-the-proposals-and-units
why: "One sentence on why this lesson matters."
summary: "One sentence for the course outline."
---

## The idea

## Worked example

## Your task

1. …
2. …
3. Answer the checks below.
```
