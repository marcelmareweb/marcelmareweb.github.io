import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { assessmentSchema } from './lib/assessment-schema';

/**
 * The registers in solar-course-spec/ are the live data source (DECISIONS.md D-05).
 * They store lists as space-separated strings, so they are split here on load.
 */
const spaceList = z.string().transform((s) => s.split(/\s+/).filter(Boolean));
const sentenceList = z.string().transform((s) =>
  s
    .split(';')
    .map((part) => part.trim().replace(/\.$/, ''))
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1)),
);
const withId = (key: string) => (textContent: string) =>
  (JSON.parse(textContent) as Record<string, unknown>[]).map((row) => ({ id: String(row[key]), ...row }));
const fileId = ({ entry }: { entry: string }) => entry.replace(/\.[^.]+$/, '');

const lessons = defineCollection({
  loader: file('solar-course-spec/curriculum.json', { parser: withId('lesson_id') }),
  schema: z.object({
    lesson_id: z.string().regex(/^L\d{2}$/),
    module_id: z.string().regex(/^M\d{2}$/),
    title: z.string(),
    minutes: z.number().int().positive(),
    source_ids: spaceList,
    source_note: z.string().default(''),
    outcomes: spaceList,
    objectives: sentenceList,
    activity: z.string(),
    assessment: z.string(),
    feedback: z.string(),
    accessibility: z.string(),
    completion: z.string(),
    assets: spaceList,
  }),
});

const lessonBodies = defineCollection({
  loader: glob({ pattern: 'L*.md', base: './src/content/lessons', generateId: fileId }),
  schema: z.object({
    /** URL segment. Editable; progress is keyed by the lesson ID, not the slug. */
    slug: z.string().regex(/^[a-z0-9-]+$/),
    /** The business question that opens the lesson (older lesson layout). */
    question: z.string().optional(),
    /** One sentence for the course outline. */
    summary: z.string(),
    /** What the learner does next, shown under the evidence check (older lesson layout). */
    next: z.string().optional(),
    /** Lesson template: one sentence on why the lesson matters. */
    why: z.string().optional(),
    /** Lesson template: "You'll be able to", 2 or 3 verb-first points. */
    youll: z.array(z.string()).min(2).max(3).optional(),
  }),
});

const assessments = defineCollection({
  loader: glob({ pattern: 'L*.json', base: './src/content/assessments', generateId: fileId }),
  schema: assessmentSchema,
});

const modules = defineCollection({
  loader: file('src/data/modules.json'),
  schema: z.object({
    order: z.number().int(),
    title: z.string(),
    minutes: z.number().int().positive(),
    summary: z.string(),
  }),
});

const assets = defineCollection({
  loader: file('solar-course-spec/asset-register.json', { parser: withId('asset_id') }),
  schema: z.object({
    asset_id: z.string(),
    kind: z.string(),
    title: z.string(),
    lesson_ids: spaceList,
    status: z.string(),
    source_id: z.string(),
    source_url: z.string(),
    placeholder: z.string(),
    required_for_text_path: z.boolean(),
    proposed_owner: z.string(),
    rights_status: z.string(),
    brief: z.string(),
    acceptance: z.string(),
    related_asset_ids: spaceList,
    accessibility_requirements: z.string(),
  }),
});

const videos = defineCollection({
  loader: file('solar-course-spec/video-briefs.json', { parser: withId('video_id') }),
  schema: z.object({
    video_id: z.string(),
    title: z.string(),
    lessons: spaceList,
    duration: z.string(),
    purpose: z.string(),
    demonstration: z.string(),
    storyboard: z.string(),
    accessibility_and_checks: z.string(),
    status: z.string(),
  }),
});

const sources = defineCollection({
  loader: file('solar-course-spec/source-register.json', { parser: withId('source_id') }),
  schema: z.object({
    source_id: z.string(),
    title: z.string(),
    url: z.url(),
    accessed: z.string(),
    status: z.string(),
    inspection: z.string(),
  }),
});

export const collections = { lessons, lessonBodies, assessments, modules, assets, videos, sources };
