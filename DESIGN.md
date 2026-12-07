---
name: Should We Invest in Solar?
description: A self-paced course from The Spotted Ape, set out as a calm working surface beside the learner's spreadsheet.
colors:
  ink: "#0D0B0A"
  paper: "#FFFFFF"
  signal: "#FFFF00"
  surface: "#F3F3F3"
  line: "#D9D9D9"
  line-soft: "#EBEBEB"
  muted: "#626262"
  ok: "#0D5F36"
  ok-tint: "#E5F3EA"
  warn: "#7A4300"
  warn-tint: "#FFF3D9"
  err: "#9C1F1B"
  err-tint: "#FDECEA"
typography:
  display:
    fontFamily: "Inter, 'Inter Fallback', Arial, sans-serif"
    fontSize: "clamp(2.6rem, 1.4rem + 5vw, 4.75rem)"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.035em"
    fontFeature: "'ss03', 'cv05'"
  headline:
    fontFamily: "Inter, 'Inter Fallback', Arial, sans-serif"
    fontSize: "clamp(1.8rem, 1.3rem + 2.4vw, 2.6rem)"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.03em"
    fontFeature: "'ss03', 'cv05'"
  title:
    fontFamily: "Inter, 'Inter Fallback', Arial, sans-serif"
    fontSize: "clamp(1.35rem, 1.2rem + 0.8vw, 1.6rem)"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.03em"
    fontFeature: "'ss03', 'cv05'"
  subtitle:
    fontFamily: "Inter, 'Inter Fallback', Arial, sans-serif"
    fontSize: "1.15rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.03em"
    fontFeature: "'ss03', 'cv05'"
  lede:
    fontFamily: "Inter, 'Inter Fallback', Arial, sans-serif"
    fontSize: "1.2rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "-0.011em"
    fontFeature: "'ss03', 'cv05'"
  body:
    fontFamily: "Inter, 'Inter Fallback', Arial, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "-0.011em"
    fontFeature: "'ss03', 'cv05'"
  ui:
    fontFamily: "Inter, 'Inter Fallback', Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.011em"
    fontFeature: "'ss03', 'cv05'"
  label:
    fontFamily: "Inter, 'Inter Fallback', Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4
    fontFeature: "'ss03', 'cv05'"
  label-small:
    fontFamily: "Inter, 'Inter Fallback', Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
    fontFeature: "'ss03', 'cv05'"
  formula:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace"
    fontSize: "0.92em"
    fontWeight: 400
rounded:
  none: "0"
  field: "4px"
  panel: "8px"
  card: "16px"
  pill: "999px"
spacing:
  gutter: "1rem"
  container: "72rem"
  measure: "68ch"
  sidebar: "17rem"
  grid-gap: "1rem"
  section: "2.25rem"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.ui}"
    rounded: "{rounded.pill}"
    padding: "0.45rem 1.25rem"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.ink}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.ui}"
    rounded: "{rounded.pill}"
    padding: "0.45rem 1.25rem"
    height: "44px"
  choice:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "0.55rem 0.7rem"
    height: "44px"
  choice-selected:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.ink}"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.field}"
    padding: "0.5rem 0.65rem"
    height: "44px"
  check-panel:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.panel}"
    padding: "1rem 1.1rem 1.1rem"
  objectives-panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
    padding: "1rem 1.2rem"
  resource-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "1.25rem 1.35rem 1.4rem"
  pager-next:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.panel}"
    padding: "0.8rem 1.25rem"
  pager-next-hover:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.ink}"
  label-pill:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label-small}"
    rounded: "{rounded.pill}"
    padding: "0.1rem 0.5rem"
---

# Design System: Should We Invest in Solar?

## Overview

**Creative North Star: "The Analyst's Workbook"**

The course is the page a trainee analyst keeps open beside their spreadsheet for about five hours: a calm, patient, practical working surface. It belongs to The Spotted Ape and uses that brand's materials (ink on white paper, one family of type, yellow only where something is chosen or current), but it is a quieter instrument than the main site. Where the main site persuades with oversized headlines and wide space, the course earns trust through precision: every figure traceable, every instruction naming its sheet and cell, nothing on the page competing with the task in hand.

Density follows the learner's job. Lessons read at a comfortable measure (68ch) with a modest type scale, because the reader stays for hours, not seconds. Practice is contained: the objectives, each check and each callout sit in a quiet panel with an 8px corner, so the learner always knows which part is reading and which part is doing. Feedback is the only place colour appears beyond ink, grey and yellow, and it always means a status: right, not yet, or a problem.

The brand source of truth is The Spotted Ape's own design system (`../the-spotted-ape/DESIGN.md`). The course repeats its colour and type values exactly and adapts its rules for long reading and practice. Rejected, as on the main site: the retired terracotta, ochre, sand and stone palette, serif display faces, condensed faces and uppercase tracked labels. The yellow Spotted Ape logo is used as supplied and never redrawn, recoloured, outlined, rotated or cropped.

**Key Characteristics:**
- Ink on white paper across nearly every page; yellow only for a chosen answer, the current place, progress and a primary action's hover.
- Inter only, with monospace reserved for Excel formulas and cell references.
- A modest reading scale (17px body, 68ch measure) and headings at weight 600 with tight, size-matched tracking.
- Quiet panels for practice: 8px corners, hairline borders, no shadows.
- Pill buttons, square answer choices, nearly square fields.
- Green, amber and red only as feedback states.
- Motion is limited to short colour transitions (300ms) and turns off under reduced motion.

## Colors

The main site's ink, paper and signal yellow, a quiet grey ramp for structure, and three feedback colours that only ever describe a status.

### Primary
- **Ink**: all text, headings, rules, primary buttons, answer-choice borders and the focus ring. A slightly warm near-black, never a tinted charcoal.

### Secondary
- **Signal**: the commitment colour. It fills a chosen answer, the progress bar, a highlighted table row and a primary button or the Next lesson button on hover and keyboard focus. It draws the current-page bar in the header and the current-lesson bar in the course navigation. Text on Signal is always Ink.

### Neutral
- **Paper**: the page background and the fill of check panels, fields and secondary buttons.
- **Surface**: the worksheet grey. Fills the objectives panel, callouts, hints, resource cards, the footer and inline code.
- **Line**: panel and card borders, table rules and the header's bottom edge.
- **Line Soft**: the lighter rule between rows in tables and lesson lists.
- **Muted**: secondary text in pencil grey: ledes, labels, captions, hints, the module line above headings and lesson status.

### Feedback
- **Ledger Green** (ok, with **Ledger Green Tint**): a correct answer, a completed check's border and status, a completed lesson.
- **Try-again Amber** (warn, with **Try-again Amber Tint**): "not yet" feedback and a started lesson's status.
- **Correction Red** (err, with **Correction Red Tint**): a missing or invalid entry, an over-length briefing, a save that failed.

### Named Rules
**The Commitment Rule.** Yellow marks a choice, the current place, progress or an action about to be taken. It is never a panel or section background, and never text on white.

**The Status-Only Rule.** Green, amber and red describe the state of the learner's work and nothing else. Amber means "try again". It is never used to flag illustrative content, decorate a callout or draw attention.

## Typography

**Display, body and labels:** Inter, self-hosted variable (with a metric-matched Arial fallback)
**Formulas:** the system monospace stack

**Character:** one family doing every job, set with Inter's optical sizing so headings get the display cut and reading text the text cut. Round quotes and commas (`ss03`) and the tailed l (`cv05`) are on everywhere.

### Hierarchy
- **Display** (600, clamp 2.6–4.75rem, line-height 1, −0.035em): the course title on the home page only, kept to about 14 characters a line.
- **Headline** (600, clamp 1.8–2.6rem, 1.15, −0.03em): one per page: the lesson or page title.
- **Title** (600, clamp 1.35–1.6rem, 1.15, −0.03em): section headings: The idea, Worked example, Your task, Check your evidence, module names.
- **Subtitle** (600, 1.15rem): check titles and smaller headings inside panels.
- **Lede** (400, 1.2rem, 1.6, Muted): the "Why it matters" sentence and page introductions.
- **Body** (400, 1.0625rem, 1.6, −0.011em): all lesson text, at a 68ch measure.
- **UI** (600, 1rem): buttons and pager titles. Navigation links use the same size at 500.
- **Label** (500, 0.875rem, sentence case, no tracking): field labels, evidence types, table column heads, the module line, figure captions and the "Previous lesson" and "Next lesson" lines.
- **Label Small** (500, 0.75rem): pill labels such as "Illustrative".
- **Formula** (monospace, 0.92em, Surface background): Excel formulas, cell references and keyboard keys.

### Named Rules
**The One Family Rule.** Inter for everything a learner reads. Monospace appears only where the learner will type the same characters into a spreadsheet: formulas and cell references. Never as a style for "technical" text.

**The Sentence Case Rule.** Labels are sentence case at weight 500, never uppercase and never letter-spaced.

**The Figures-Line-Up Rule.** Tabular figures only where numbers align or change in place: number columns in tables, progress text and word counts. Never on body text, where Inter's tabular set widens every hyphen.

## Layout

A single centred container (72rem wide, with a 1rem gutter on each side). Reading text and panels hold to a 68ch measure, so lines stay comfortable whatever the window width.

Lesson pages use two columns from 62rem: the course navigation (17rem, sticky) on the left and the lesson on the right. Below 62rem the navigation becomes a collapsed "Course outline and your progress" disclosure above the lesson. Grids of cards fill automatically at a minimum of 17rem per card with a 1rem gap, and become a single column on phones.

Vertical rhythm: sections inside a lesson are separated by 2.25rem; a heading has much more space above it (2em) than below it (0.5em); paragraphs and lists are separated by 1.1em. Every lesson page follows the same order: position line, title, meta line, why it matters, objectives panel, The idea, Worked example, Your task, the checks, resources, an "About this lesson" disclosure, and the pager.

On phones (below 30rem) the header's course label is hidden and the four header links sit in one row that scrolls sideways if it must, with a fade at the right edge only while links are hidden, and the current page's link kept in view. Nothing on any page scrolls sideways at 320px except wide tables and charts, which scroll inside their own frames.

### Named Rules
**The Reading Measure Rule.** Text that is meant to be read never runs wider than 68ch, even on a wide screen.

**The Same Order Rule.** Every lesson has the same parts in the same order (`docs/LESSON-TEMPLATE.md`), so a learner always knows where the task and the checks are.

## Elevation & Depth

The course is flat. There are no shadows and no gradients anywhere. Depth is tonal and structural: Surface grey panels sit on Paper, hairline borders separate a contained task from the reading around it, and the one strong edge is the 1px ink rule that opens each module on the outline. Focus is shown with a 3px ink outline, offset 2px, never with a glow.

### Named Rules
**The Flat-By-Default Rule.** Nothing is lifted. If something needs to stand out, give it a border, a Surface fill or more space, not a shadow.

## Shapes

A short radius ladder, chosen by role: fields nearly square (4px), panels softly rounded (8px), resource cards rounded like the main site's colour blocks (16px), buttons and small labels as full pills. Answer choices keep square corners and a 1px ink border, so the commitment control can never be mistaken for a card or a button. The progress bar is a pill with a 2px ink outline.

### Named Rules
**The Square Commitment Rule.** Answer choices have square corners and a 1px ink border, and fill Signal when chosen.

**The No Side Stripe Rule.** Status and emphasis never appear as a bar down one side of a box: use a full border, a tint or a label. The one exception is the 3px Signal bar on the current lesson in the course navigation, the brand's current-place marker.

## Components

### Buttons
Confident but never loud.
- **Shape:** full pill, 44px minimum height (48px for the primary).
- **Primary:** Ink fill with a Paper label at weight 600; one per check or per view, naming its action ("Check my numbers", "Save response", "Start lesson 1").
- **Hover and focus:** the fill turns Signal and the label Ink, over 300ms with the standard ease (`cubic-bezier(0, 0, 0.2, 1)`); keyboard focus also shows the 3px ink outline.
- **Secondary:** Paper fill, 1px Ink border, Ink label; hover tints to Surface. Used for "Show a hint", "See the course outline" and record actions.
- **Quiet and danger:** quiet buttons use a Line border at weight 500; the one destructive action (delete all course data) uses a Correction Red border and label.

### Answer choices
- **Style:** a full-width row with a radio or checkbox, square corners, 1px Ink border, 44px minimum height.
- **State:** chosen fills Signal; hover tints Surface; disabled keeps the border and drops the pointer.

### Inputs and fields
- **Style:** Paper fill, 1px Ink border, 4px corners, 44px minimum height, the body face. Each field has a label above it and a format hint in Muted beneath the label.
- **Format hints:** use neutral example numbers (R123 456, 4.75 years) that are not the answer to any check in the course.
- **Error:** Correction Red border and `aria-invalid`, with the message directly under the field.
- **Word count:** shown under long text boxes, turning Correction Red and bold when over the limit.

### Check panels
The signature component: one contained piece of practice.
- **Container:** Paper fill, 1px Line border, 8px corners.
- **Head row:** the evidence type (Label, Muted) on the left and the status on the right: "Not yet done", "Optional" or "✓" with the done label.
- **Completed:** the whole border turns Ledger Green and the status turns green.
- **Feedback box:** under the action, 8px corners with a matching tint and border: Ledger Green for correct, Try-again Amber for not yet, Correction Red for a problem. A field's specific mistake appears only under that field; the box gives the count and general advice.
- **Hints:** revealed one at a time in Surface panels, each headed with a Label.
- **Field marks:** "✓ Correct" in Muted under a right answer; "Not yet." with the specific feedback in Correction Red under a wrong one.

### Cards and panels
- **Objectives panel:** Surface fill, 1px Line border, 8px corners, holding "You'll be able to" and two or three points.
- **Callouts:** Surface fill, 1px Line border, 8px corners. A note callout swaps to a Paper fill with an Ink border. Illustrative content uses the neutral callout with an outlined "Illustrative" pill label, never amber.
- **Resource cards:** Surface blocks with 16px corners and no border. The title is the only link, stretched over the whole card; it underlines on hover (fine pointers) and on keyboard focus, which also outlines the card.
- **Lesson evidence box:** a 2px Ink border on Surface, turning Ledger Green with its tint when the lesson is complete.

### Navigation
- **Header:** the ape logo (30px) and the wordmark THE SPOTTED APE (weight 600, +0.06em tracking, trailing tracking trimmed), then "Courses" in Muted after a hairline divider. Links at 1rem weight 500 with a 3px bottom bar: Line on hover, Signal on the current section with the label at weight 600.
- **Course navigation:** each lesson as a row with its status on the right; the current lesson has a 3px Signal bar on its left edge, a Surface fill and weight 600.
- **Pager:** Previous and Next as two 8px-cornered blocks with a Label line above the lesson title. Previous is Paper with an Ink border; Next is Ink with a Paper label and turns Signal on hover and focus.
- **Breadcrumbs:** Label size, "/" separators kept with the crumb before them so a wrapped line never starts with a slash.

### Position line and status marks
- **Position line:** a Label line in Muted above the lesson title ("Module 4 of 7: Build · Lesson 9 of 20") and above each module name on the outline ("Module 1 · about 20 minutes"). It tells the learner where they are in a long course.
- **Lesson status:** a small circle plus a word: an outlined circle for Not started, half-filled for Viewed, Signal with an amber ring for Started, and Ledger Green for Completed.
- **Check marks:** the ✓ character marks a correct field and a completed check, always next to a word ("✓ Correct"), never alone.

### Figures and tables
- **Tables:** a 1px Ink rule under the column heads (Label style), Line Soft between rows, number columns right-aligned with tabular figures; a highlighted row fills Signal. Wide tables scroll inside a bordered frame.
- **Charts:** inline SVG with Inter labels in Ink and Muted, and a value axis that starts at zero for bars. Every chart has a caption that says what it shows in words, plus a data table in a disclosure unless the same figures are already in a table on that page. Charts scroll sideways inside their frame rather than shrinking their labels.

## Do's and Don'ts

### Do:
- **Do** take every colour and type value from the main site's system; if `../the-spotted-ape` changes a token, change it here too.
- **Do** keep reading text at the 68ch measure and the 1.0625rem body size.
- **Do** name the sheet and cell in every instruction, and set formulas and cell references in the formula style.
- **Do** use Signal only for a chosen answer, the current place, progress, a highlighted table row and a primary action's hover or focus.
- **Do** contain each piece of practice in its own panel, with its single action as the one primary button in that panel.
- **Do** show every state of a check: not yet done, not yet, correct, completed, error, and the disabled and no-JavaScript states.
- **Do** keep touch targets at 44px or more, the 3px ink focus outline on everything interactive, and every effect off under reduced motion.
- **Do** use neutral example numbers in format hints.

### Don't:
- **Don't** use amber, green or red for anything but the state of the learner's work.
- **Don't** put a coloured bar down one side of a panel or card, except the current-lesson bar in the course navigation.
- **Don't** add shadows or gradients.
- **Don't** use monospace for anything a learner will not type into a spreadsheet.
- **Don't** turn on tabular figures for body text.
- **Don't** fill a panel, card or section with Signal, or set text in Signal on white.
- **Don't** round the answer choices, or square off the buttons.
- **Don't** use the retired terracotta, ochre, sand or stone palette, serif display faces, condensed faces or uppercase tracked labels.
- **Don't** redraw, recolour, outline, rotate or crop the yellow ape logo.
