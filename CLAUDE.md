# Project: Self-paced online solar course (Astro)

## The goal (top priority)
Build a complete, working, self-paced online course about solar energy on Astro.
Learners must be able to work through it alone, start to finish, with no instructor.

## Source material (read all of it before building)
1. `course-specification.docx` (or `course-specification.md` if present): WHAT the
   course must contain: audience, outcomes, modules, lessons, assessments.
   If only the .docx exists, convert it to course-specification.md first and use that.
2. `solar-course-spec/`: guiding files and JSON data (course structure, content,
   config). Use the JSON as the data source for the site wherever possible, e.g. load
   it through Astro content collections rather than retyping it into pages.
3. `implementation-prompts.md`: HOW to build it, as a sequence of steps.

If these sources conflict: the goal above wins, then the course specification,
then the spec folder, then the prompts.

## Your authority
- Make all decisions yourself. Do not stop to ask me for approval.
- implementation-prompts.md is guidance, not law. You may reorder, merge, rewrite,
  skip or add steps if that better serves the goal. Edit the file directly and
  record every change in PROMPTS-CHANGELOG.md.
- You may fix, extend or restructure the JSON files if they are incomplete or
  inconsistent. Log what you changed and why in DECISIONS.md.
- When something is ambiguous or missing, pick the option that best serves a
  self-paced learner, note it in DECISIONS.md, and keep going.

## Definition of done
- Everything required by the course specification is present on the site
- Astro site builds with no errors (`npm run build`)
- Course home, module/lesson navigation, next/previous links, progress indicator
- Every lesson has objectives, content, and a short quiz or knowledge check
- Works on mobile; accessible headings and alt text
- README.md explains how to run, edit content (which JSON/MD files) and deploy

## Working style
- Work through implementation-prompts.md step by step; git commit after each step
- Run the build after each step and fix errors before moving on
- Keep PROGRESS.md updated (current step, what's done, what's next) so a new
  session can pick up exactly where the last one stopped