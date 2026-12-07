import { getCollection, type CollectionEntry } from 'astro:content';
import type { Assessment } from './assessment-schema';
import { href } from './paths';

export interface CourseLesson {
  id: string;
  number: number;
  title: string;
  minutes: number;
  moduleId: string;
  slug: string;
  path: string;
  question?: string;
  summary: string;
  next?: string;
  /** Set for lessons that follow the lesson template (docs/LESSON-TEMPLATE.md). */
  why?: string;
  youll?: string[];
  data: CollectionEntry<'lessons'>['data'];
  body: CollectionEntry<'lessonBodies'>;
  assessment: Assessment;
}

export interface CourseModule {
  id: string;
  title: string;
  minutes: number;
  summary: string;
  order: number;
  lessons: CourseLesson[];
}

/** All lessons in order, joined to their Markdown body, assessment and module. */
export async function getCourse(): Promise<{ lessons: CourseLesson[]; modules: CourseModule[] }> {
  const [lessonEntries, bodies, assessments, moduleEntries] = await Promise.all([
    getCollection('lessons'),
    getCollection('lessonBodies'),
    getCollection('assessments'),
    getCollection('modules'),
  ]);

  const lessons = lessonEntries
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((entry, index): CourseLesson => {
      const body = bodies.find((b) => b.id === entry.id);
      if (!body) throw new Error(`Lesson ${entry.id} has no body: add src/content/lessons/${entry.id}.md`);
      const assessment = assessments.find((a) => a.id === entry.id);
      if (!assessment) throw new Error(`Lesson ${entry.id} has no assessment: add src/content/assessments/${entry.id}.json`);
      return {
        id: entry.id,
        number: index + 1,
        title: entry.data.title,
        minutes: entry.data.minutes,
        moduleId: entry.data.module_id,
        slug: body.data.slug,
        path: href(`/course/${body.data.slug}/`),
        question: body.data.question,
        summary: body.data.summary,
        next: body.data.next,
        why: body.data.why,
        youll: body.data.youll,
        data: entry.data,
        body,
        assessment: assessment.data,
      };
    });

  const modules = moduleEntries
    .sort((a, b) => a.data.order - b.data.order)
    .map((entry): CourseModule => ({ id: entry.id, ...entry.data, lessons: lessons.filter((l) => l.moduleId === entry.id) }));

  return { lessons, modules };
}

/** Safe JSON for embedding in a <script type="application/json"> element. */
export function embedJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
