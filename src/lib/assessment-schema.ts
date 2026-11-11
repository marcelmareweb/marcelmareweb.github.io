import { z } from 'astro/zod';

/**
 * Schema for src/content/assessments/L01.json … L20.json.
 * One file per lesson. Every item with `required` true must be satisfied before
 * the lesson counts as Completed. See README.md for the item types.
 */

const base = {
  id: z.string().regex(/^[a-z][a-z0-9-]*$/),
  /** Short heading for the item. */
  title: z.string(),
  prompt: z.string(),
  help: z.string().optional(),
  required: z.boolean().default(true),
  /** Up to three graduated hints: concept cue, where to look, worked explanation. */
  hints: z.array(z.string()).max(3).default([]),
};

const choice = z.object({
  ...base,
  type: z.literal('choice'),
  /** graded false = baseline response: any saved choice satisfies the item. */
  graded: z.boolean().default(true),
  /** lock true = the first saved choice cannot be changed afterwards. */
  lock: z.boolean().default(false),
  options: z
    .array(
      z.object({
        id: z.string(),
        label: z.string(),
        correct: z.boolean().default(false),
        feedback: z.string(),
      }),
    )
    .min(2),
});

const numeric = z.object({
  ...base,
  type: z.literal('numeric'),
  format: z.enum(['number', 'currency', 'percent', 'years']).default('number'),
  unit: z.string().default(''),
  example: z.string().optional(),
  correctFeedback: z.string(),
  wrongFeedback: z.string(),
  fields: z
    .array(
      z.object({
        id: z.string(),
        label: z.string(),
        answer: z.number(),
        tolerance: z.number().nonnegative(),
        /** Path into the finance engine results; verified by a unit test. */
        engine: z.string().optional(),
        mistakes: z
          .array(z.object({ value: z.number(), tolerance: z.number().optional(), feedback: z.string() }))
          .default([]),
      }),
    )
    .min(1),
});

const text = z.object({
  ...base,
  type: z.literal('text'),
  rows: z.number().int().positive().default(4),
  minWords: z.number().int().nonnegative().default(5),
  maxWords: z.number().int().positive().optional(),
  placeholder: z.string().optional(),
  /** Self-review statements the learner must confirm about their own text. */
  selfChecks: z.array(z.object({ id: z.string(), label: z.string() })).default([]),
  /** Shown once the text has been saved. */
  savedFeedback: z.string().optional(),
  /** An illustrative response the learner can reveal after saving. */
  worked: z.string().optional(),
});

const fields = z.object({
  ...base,
  type: z.literal('fields'),
  savedFeedback: z.string().optional(),
  fields: z
    .array(
      z.object({
        id: z.string(),
        label: z.string(),
        help: z.string().optional(),
        kind: z.enum(['text', 'longtext', 'date', 'select']).default('text'),
        options: z.array(z.string()).optional(),
        /** Compare numbers in the answer with model results; advisory only. */
        matchFigures: z.boolean().default(false),
      }),
    )
    .min(1),
});

const checklist = z.object({
  ...base,
  type: z.literal('checklist'),
  checks: z.array(z.object({ id: z.string(), label: z.string() })).min(1),
  doneFeedback: z.string().optional(),
});

const rubric = z.object({
  ...base,
  type: z.literal('rubric'),
  dimensions: z.array(z.object({ id: z.string(), required: z.boolean().default(true) })).min(1),
});

const recall = z.object({
  ...base,
  type: z.literal('recall'),
  required: z.literal(false).default(false),
  emptyText: z.string(),
  sources: z.array(z.object({ lesson: z.string(), item: z.string(), field: z.string().optional(), label: z.string() })),
});

const reveal = z.object({
  ...base,
  type: z.literal('reveal'),
  required: z.literal(false).default(false),
  /** Item IDs in this lesson that must be satisfied before the content shows. */
  requires: z.array(z.string()),
  lockedText: z.string(),
  body: z.string(),
  links: z.array(z.object({ label: z.string(), url: z.string(), note: z.string().optional() })).default([]),
});

export const itemSchema = z.discriminatedUnion('type', [choice, numeric, text, fields, checklist, rubric, recall, reveal]);

export const assessmentSchema = z.object({
  lessonId: z.string().regex(/^L\d{2}$/),
  assessmentId: z.string().regex(/^ASM-L\d{2}$/),
  intro: z.string(),
  items: z.array(itemSchema).min(1),
});

export type Item = z.infer<typeof itemSchema>;
export type ChoiceItem = z.infer<typeof choice>;
export type NumericItem = z.infer<typeof numeric>;
export type TextItem = z.infer<typeof text>;
export type FieldsItem = z.infer<typeof fields>;
export type ChecklistItem = z.infer<typeof checklist>;
export type RubricItem = z.infer<typeof rubric>;
export type RecallItem = z.infer<typeof recall>;
export type RevealItem = z.infer<typeof reveal>;
export type Assessment = z.infer<typeof assessmentSchema>;
