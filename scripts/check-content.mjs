#!/usr/bin/env node
/**
 * Content integrity check. Run with `npm run check`.
 * Schemas (shape of each file) are enforced by src/content.config.ts at build
 * time; this script checks the relationships between files.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const json = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const errors = [];
const fail = (message) => errors.push(message);
const duplicates = (values) => [...new Set(values.filter((v, i) => values.indexOf(v) !== i))];
const words = (text) => (text.trim() === '' ? 0 : text.trim().split(/\s+/u).length);

const EXPECT = { lessons: 20, minutes: 290, assets: 135, videos: 11, sources: 36 };
const FIGURES = [
  'proposals-table', 'assumptions-table', 'sheet-map', 'anatomy', 'year1-results', 'decision-table',
  'cashflow-schedule', 'sensitivity-table', 'rubric-table', 'load-pv', 'payback-chart', 'cluttered-chart',
  'sensitivity-chart', 'exemplars', 'weak-example',
];

const curriculum = json('solar-course-spec/curriculum.json');
const assets = json('solar-course-spec/asset-register.json');
const videos = json('solar-course-spec/video-briefs.json');
const sources = json('solar-course-spec/source-register.json');
const course = json('src/data/course.json');
const modules = json('src/data/modules.json');
const resources = json('src/data/resources.json');
const exemplars = json('src/data/exemplars.json');

const assetIds = new Set(assets.map((a) => a.asset_id));
const sourceIds = new Set(sources.map((s) => s.source_id));
const outcomeIds = new Set(course.outcomes.map((o) => o.id));
const moduleIds = new Set(modules.map((m) => m.id));
const rubricIds = new Set(course.rubric.dimensions.map((d) => d.id));

// Register sizes and uniqueness
if (curriculum.length !== EXPECT.lessons) fail(`Expected ${EXPECT.lessons} lessons, found ${curriculum.length}`);
if (assets.length !== EXPECT.assets) fail(`Expected ${EXPECT.assets} assets, found ${assets.length}`);
if (videos.length !== EXPECT.videos) fail(`Expected ${EXPECT.videos} video briefs, found ${videos.length}`);
if (sources.length !== EXPECT.sources) fail(`Expected ${EXPECT.sources} sources, found ${sources.length}`);
for (const [name, ids] of [
  ['lesson', curriculum.map((l) => l.lesson_id)],
  ['asset', assets.map((a) => a.asset_id)],
  ['video', videos.map((v) => v.video_id)],
  ['source', sources.map((s) => s.source_id)],
  ['module', modules.map((m) => m.id)],
  ['resource slug', resources.map((r) => r.slug)],
]) {
  for (const id of duplicates(ids)) fail(`Duplicate ${name} ID: ${id}`);
}

// Lesson IDs are L01…L20 in order; each lesson's prerequisite is the one before
// it, so the prerequisite chain cannot contain a cycle.
curriculum.forEach((lesson, i) => {
  const expected = `L${String(i + 1).padStart(2, '0')}`;
  if (lesson.lesson_id !== expected) fail(`Lesson ${i + 1} should have ID ${expected}, found ${lesson.lesson_id}`);
});

// Minutes
const total = curriculum.reduce((sum, l) => sum + l.minutes, 0);
if (total !== EXPECT.minutes) fail(`Lesson minutes total ${total}, expected ${EXPECT.minutes}`);
if (course.estimatedMinutes !== total) fail(`course.json estimatedMinutes (${course.estimatedMinutes}) does not match lessons (${total})`);
for (const module of modules) {
  const sum = curriculum.filter((l) => l.module_id === module.id).reduce((s, l) => s + l.minutes, 0);
  if (sum !== module.minutes) fail(`Module ${module.id} minutes: modules.json says ${module.minutes}, lessons add up to ${sum}`);
}

// Per-lesson references, body and assessment
const slugs = [];
const assessments = {};
for (const lesson of curriculum) {
  const id = lesson.lesson_id;
  if (!moduleIds.has(lesson.module_id)) fail(`${id}: unknown module ${lesson.module_id}`);
  for (const a of lesson.assets.split(/\s+/).filter(Boolean)) {
    if (!assetIds.has(a)) fail(`${id}: asset ${a} is not in asset-register.json`);
    else if (!assets.find((x) => x.asset_id === a).lesson_ids.split(/\s+/).includes(id)) fail(`${id}: asset ${a} does not list ${id} in asset-register.json`);
  }
  for (const s of lesson.source_ids.split(/\s+/).filter(Boolean)) if (!sourceIds.has(s)) fail(`${id}: source "${s}" is not in source-register.json`);
  for (const o of lesson.outcomes.split(/\s+/).filter(Boolean)) if (!outcomeIds.has(o)) fail(`${id}: outcome ${o} is not in src/data/course.json`);
  if (!lesson.objectives.trim()) fail(`${id}: no objectives`);
  for (const kind of ['TXT', 'ASM']) if (!assetIds.has(`${kind}-${id}`)) fail(`${id}: register has no ${kind}-${id} record`);

  const bodyPath = `src/content/lessons/${id}.md`;
  if (!existsSync(join(root, bodyPath))) {
    fail(`${id}: missing lesson body ${bodyPath}`);
  } else {
    const text = readFileSync(join(root, bodyPath), 'utf8');
    const front = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!front) fail(`${id}: ${bodyPath} has no frontmatter`);
    else {
      const slug = front[1].match(/^slug:\s*(.+)$/m)?.[1]?.trim();
      if (!slug) fail(`${id}: no slug in frontmatter`);
      else slugs.push(slug);
      const body = front[2];
      if (words(body) < 250) fail(`${id}: lesson body is only ${words(body)} words; it needs real teaching content`);
      if (!/^## /m.test(body)) fail(`${id}: lesson body has no section headings`);
      if (/^# /m.test(body)) fail(`${id}: lesson body must not contain a level-1 heading (the page supplies it)`);
      if (!/worked example/i.test(body)) fail(`${id}: lesson body has no worked example`);
      if (!/^## Your task/m.test(body)) fail(`${id}: lesson body has no "Your task" section`);
      checkLayout(id, front[1], body, lesson.objectives);
      for (const match of body.matchAll(/\[\[([^\]]*)\]\]/g)) {
        const [kind, name] = match[1].split(':');
        if (kind !== 'figure' || !FIGURES.includes(name)) fail(`${id}: unresolved placeholder [[${match[1]}]]`);
      }
      for (const match of body.matchAll(/\]\((\/resources\/([a-z-]+)\/)\)/g)) {
        if (!resources.some((r) => r.slug === match[2])) fail(`${id}: link to unknown resource ${match[1]}`);
      }
    }
  }

  const asmPath = `src/content/assessments/${id}.json`;
  if (!existsSync(join(root, asmPath))) {
    fail(`${id}: missing assessment ${asmPath}`);
    continue;
  }
  const asm = json(asmPath);
  assessments[id] = asm;
  if (asm.lessonId !== id) fail(`${asmPath}: lessonId is ${asm.lessonId}`);
  if (asm.assessmentId !== `ASM-${id}`) fail(`${asmPath}: assessmentId should be ASM-${id}`);
  for (const dup of duplicates(asm.items.map((i) => i.id))) fail(`${asmPath}: duplicate item ID ${dup}`);
  if (!asm.items.some((i) => i.required !== false && !['recall', 'reveal'].includes(i.type))) fail(`${asmPath}: no required item, so the lesson could complete on a visit`);
  for (const item of asm.items) {
    if (item.type === 'choice' && item.graded !== false && item.options.filter((o) => o.correct).length !== 1) fail(`${asmPath} ${item.id}: a graded choice needs exactly one correct option`);
    if (item.type === 'rubric') for (const d of item.dimensions) if (!rubricIds.has(d.id)) fail(`${asmPath} ${item.id}: unknown rubric dimension ${d.id}`);
    if (item.type === 'reveal') for (const r of item.requires) if (!asm.items.some((i) => i.id === r)) fail(`${asmPath} ${item.id}: requires unknown item ${r}`);
  }
}
for (const dup of duplicates(slugs)) fail(`Duplicate lesson slug: ${dup}`);

// Recall items must point at something that exists in an earlier lesson.
for (const [id, asm] of Object.entries(assessments)) {
  for (const item of asm.items.filter((i) => i.type === 'recall')) {
    for (const source of item.sources) {
      const origin = assessments[source.lesson]?.items.find((i) => i.id === source.item);
      if (!origin) fail(`${id} ${item.id}: recalls ${source.lesson}.${source.item}, which does not exist`);
      else if (source.field && !(origin.fields ?? []).some((f) => f.id === source.field)) fail(`${id} ${item.id}: recalls unknown field ${source.field}`);
      if (source.lesson >= id) fail(`${id} ${item.id}: recalls a lesson that is not earlier (${source.lesson})`);
    }
  }
}

// The four rubric dimensions must each be required somewhere.
for (const dimension of rubricIds) {
  const required = Object.values(assessments).some((asm) => asm.items.some((i) => i.type === 'rubric' && i.dimensions.some((d) => d.id === dimension && d.required !== false)));
  if (!required) fail(`Rubric dimension ${dimension} is never required by a lesson`);
}

// Videos and resources resolve to the register.
for (const v of videos) if (!assetIds.has(v.video_id)) fail(`Video brief ${v.video_id} is not in the asset register`);
for (const r of resources) {
  if (/^DL-/.test(r.id) && !assetIds.has(r.id)) fail(`Resource ${r.id} is not in the asset register`);
  if (!existsSync(join(root, `src/pages/resources/${r.slug}.astro`))) fail(`Resource page missing: src/pages/resources/${r.slug}.astro`);
}

// Illustrative recommendations obey the limit they teach.
for (const r of exemplars.recommendations) if (words(r.text) > 100) fail(`Exemplar ${r.proposal} is ${words(r.text)} words (limit 100)`);

const extra = readdirSync(join(root, 'src/content/lessons')).filter((f) => f.endsWith('.md') && !curriculum.some((l) => `${l.lesson_id}.md` === f));
for (const f of extra) fail(`src/content/lessons/${f} has no matching lesson in curriculum.json`);

if (errors.length > 0) {
  console.error(`Content check failed with ${errors.length} problem${errors.length === 1 ? '' : 's'}:\n`);
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}
console.log(`Content check passed: ${curriculum.length} lessons, ${total} minutes, ${modules.length} modules, ${assets.length} assets, ${videos.length} video briefs, ${sources.length} sources.`);

/**
 * A lesson either follows the lesson template (docs/LESSON-TEMPLATE.md), marked by
 * `why` in its frontmatter, or keeps the older layout (`question`, `next`). A template
 * lesson's "You'll be able to" points are its objectives in curriculum.json.
 */
function checkLayout(id, frontmatter, body, objectives) {
  const field = (name) => frontmatter.match(new RegExp(`^${name}:\\s*"?(.*?)"?\\s*$`, 'm'))?.[1];
  const why = field('why');
  if (!why) {
    if (!field('question')) fail(`${id}: no question in frontmatter (or use the lesson template: why)`);
    if (!field('next')) fail(`${id}: no next in frontmatter (or use the lesson template: why)`);
    return;
  }
  if (words(why) > 30) fail(`${id}: "why" is ${words(why)} words; the template allows one sentence of at most 30`);
  const points = objectives.split(';').map((p) => p.trim()).filter(Boolean);
  if (points.length < 2 || points.length > 3) fail(`${id}: curriculum.json objectives need 2 or 3 points (separated by ;) for the lesson template, has ${points.length}`);
  if (/^youll:/m.test(frontmatter)) fail(`${id}: "youll" is no longer used; put the 2 or 3 points in curriculum.json objectives`);
  const headings = [...body.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
  const expected = ['The idea', 'Worked example', 'Your task'];
  if (headings.join('|') !== expected.join('|')) fail(`${id}: sections must be exactly ${expected.join(', ')} in that order; found ${headings.join(', ')}`);
  const idea = body.split(/^## Worked example/m)[0].replace(/^\[\[figure:[a-z0-9-]+\]\]$/gm, '');
  if (words(idea) > 350) fail(`${id}: "The idea" is ${words(idea)} words; the template allows about 350`);
  const task = body.split(/^## Your task/m)[1] ?? '';
  const steps = task.split('\n').filter((l) => /^\d+\. /.test(l));
  if (steps.length < 3 || steps.length > 6) fail(`${id}: "Your task" needs 3 to 6 numbered steps, has ${steps.length}`);
  if (!/^\d+\. Answer the checks below\.$/.test(steps.at(-1) ?? '')) fail(`${id}: the last task step must be "Answer the checks below."`);
}
