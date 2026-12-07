/**
 * Lesson evidence checks. Enhances the server-rendered forms in CheckItem.astro:
 * restores saved work, marks answers, gives targeted feedback, saves drafts and
 * re-evaluates the lesson's evidence rule after every change.
 */
import type {
  Assessment,
  ChecklistItem,
  ChoiceItem,
  FieldsItem,
  Item,
  NumericItem,
  RecallItem,
  RevealItem,
  RubricItem,
  TextItem,
} from '../lib/assessment-schema.ts';
import { extractNumbers, markNumber, matchesKnownFigure } from '../lib/answers.ts';
import { RUBRIC_MINIMUM, hasContent, itemSatisfied, lessonSatisfied, outstandingItems, type CourseState, type ItemState } from '../lib/evaluate.ts';
import { ensureLesson, formatDateTime, loadState, saveState, storageMode } from '../lib/store.ts';
import { countWords } from '../lib/wordcount.ts';
import { refreshProgressUI } from './progress-ui.ts';

interface LessonData {
  lessonId: string;
  assessment: Assessment;
  knownFigures: number[];
  rubricTitles: Record<string, string>;
  lessonTitles: Record<string, string>;
}

type Tone = 'ok' | 'retry' | 'error' | 'info';

const dataEl = document.getElementById('lesson-data');
if (dataEl?.textContent) init(JSON.parse(dataEl.textContent) as LessonData);

function init(data: LessonData): void {
  const { lessonId, assessment } = data;
  let state: CourseState = loadState();
  const renderers: (() => void)[] = [];

  const lesson = () => ensureLesson(state, lessonId);
  const itemState = (id: string): ItemState => {
    const l = lesson();
    if (!l.items[id]) l.items[id] = {};
    return l.items[id];
  };

  const globalSave = document.querySelector<HTMLElement>('[data-role="global-save"]');

  /** Write to storage, refresh derived state and report the save honestly. */
  function persist(): boolean {
    const now = new Date().toISOString();
    const l = lesson();
    if (!l.startedAt && (Object.values(l.items).some(hasContent) || usesRubric())) l.startedAt = now;
    const complete = lessonSatisfied(assessment, state);
    l.complete = complete;
    if (complete && !l.completedAt) l.completedAt = now;
    if (!complete) delete l.completedAt;
    const saved = saveState(state);
    if (globalSave) {
      if (saved) {
        globalSave.dataset.tone = 'ok';
        globalSave.textContent = `Saved in this browser at ${formatDateTime(state.updatedAt)}.`;
      } else {
        globalSave.dataset.tone = 'error';
        globalSave.textContent =
          'Not saved: this browser is blocking storage. Your answers will be lost when you leave this page, so copy anything you want to keep.';
      }
    }
    renderAll();
    return saved;
  }

  function usesRubric(): boolean {
    return assessment.items.some((item) => item.type === 'rubric' && item.dimensions.some((d) => typeof state.rubric[d.id] === 'number'));
  }

  function renderAll(): void {
    for (const render of renderers) render();
    renderCompletion();
    refreshProgressUI(state);
  }

  function setFeedback(root: HTMLElement, tone: Tone, heading: string, lines: string[] = []): void {
    const box = root.querySelector<HTMLElement>('[data-role="feedback"]');
    if (!box) return;
    box.replaceChildren();
    box.dataset.tone = tone;
    const strong = document.createElement('strong');
    strong.textContent = heading;
    box.append(strong);
    for (const line of lines) {
      const p = document.createElement('span');
      p.style.display = 'block';
      p.textContent = line;
      box.append(p);
    }
  }

  function setStatus(root: HTMLElement, item: Item, done: boolean, doneLabel: string): void {
    root.dataset.satisfied = String(done);
    const status = root.querySelector<HTMLElement>('[data-role="status"]');
    if (status) status.textContent = done ? `✓ ${doneLabel}` : item.required ? 'Not yet done' : 'Optional';
  }

  function setupHints(root: HTMLElement, item: Item): void {
    const button = root.querySelector<HTMLButtonElement>('[data-role="hint-button"]');
    const hints = Array.from(root.querySelectorAll<HTMLElement>('[data-role="hint-list"] > li'));
    if (!button || hints.length === 0) return;
    const show = (count: number) => {
      hints.forEach((li, i) => (li.hidden = i >= count));
      if (count >= hints.length) {
        button.hidden = true;
      } else {
        button.textContent = count === 0 ? 'Show a hint' : `Show the next hint (${count + 1} of ${hints.length})`;
      }
    };
    show(itemState(item.id).hints ?? 0);
    button.addEventListener('click', () => {
      const st = itemState(item.id);
      st.hints = Math.min((st.hints ?? 0) + 1, hints.length);
      show(st.hints);
      saveState(state);
    });
  }

  function debounce(fn: () => void, ms = 500): () => void {
    let timer: number | undefined;
    return () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(fn, ms);
    };
  }

  // ---- choice -------------------------------------------------------------
  function setupChoice(root: HTMLElement, item: ChoiceItem): void {
    const form = root.querySelector<HTMLFormElement>('form')!;
    const radios = Array.from(form.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
    const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    const st = itemState(item.id);
    if (st.choice) radios.forEach((r) => (r.checked = r.value === st.choice));

    const showSaved = () => {
      const current = itemState(item.id);
      const option = item.options.find((o) => o.id === current.choice);
      if (!current.submitted || !option) return;
      if (!item.graded) {
        setFeedback(root, 'ok', `Saved ${formatDateTime(current.savedAt)}. There is no right or wrong answer here.`, [option.feedback]);
      } else if (option.correct) {
        setFeedback(root, 'ok', 'Yes.', [option.feedback]);
      } else {
        setFeedback(root, 'retry', 'Not yet. Think again and choose another option.', [option.feedback]);
      }
    };
    showSaved();

    radios.forEach((radio) =>
      radio.addEventListener('change', () => {
        const current = itemState(item.id);
        if (item.lock && current.submitted) return;
        // A changed selection has not been checked yet.
        if (current.submitted && radio.value !== current.choice) {
          current.submitted = false;
          persist();
        }
      }),
    );

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const current = itemState(item.id);
      if (item.lock && current.submitted) return;
      const chosen = radios.find((r) => r.checked);
      if (!chosen) {
        setFeedback(root, 'error', 'Choose one option first.');
        radios[0]?.focus();
        return;
      }
      current.choice = chosen.value;
      current.submitted = true;
      current.attempts = (current.attempts ?? 0) + 1;
      current.savedAt = new Date().toISOString();
      persist();
      showSaved();
    });

    renderers.push(() => {
      const current = itemState(item.id);
      const done = itemSatisfied(item, current, state);
      setStatus(root, item, done, item.graded ? 'Correct' : 'Saved');
      if (item.lock && current.submitted) {
        radios.forEach((r) => (r.disabled = true));
        button.disabled = true;
        button.textContent = 'Baseline saved';
      }
    });
  }

  // ---- numeric ------------------------------------------------------------
  function setupNumeric(root: HTMLElement, item: NumericItem): void {
    const form = root.querySelector<HTMLFormElement>('form')!;
    const inputs = new Map<string, HTMLInputElement>();
    const messages = new Map<string, HTMLElement>();
    for (const field of item.fields) {
      inputs.set(field.id, form.querySelector<HTMLInputElement>(`input[name="${field.id}"]`)!);
      messages.set(field.id, form.querySelector<HTMLElement>(`[data-role="field-msg"][data-field="${field.id}"]`)!);
    }
    const st = itemState(item.id);
    for (const [id, input] of inputs) input.value = st.values?.[id] ?? '';

    const mark = (announce: boolean): void => {
      const current = itemState(item.id);
      let correct = 0;
      let firstProblem: HTMLInputElement | undefined;
      let specificFeedback = false;
      for (const field of item.fields) {
        const input = inputs.get(field.id)!;
        const message = messages.get(field.id)!;
        const result = markNumber(current.values?.[field.id] ?? '', field, item.format);
        input.removeAttribute('aria-invalid');
        delete message.dataset.tone;
        if (result.status === 'correct') {
          correct += 1;
          message.textContent = '✓ Correct';
        } else if (result.status === 'empty') {
          message.textContent = 'Enter a value.';
          message.dataset.tone = 'error';
          input.setAttribute('aria-invalid', 'true');
          firstProblem ??= input;
        } else if (result.status === 'invalid') {
          message.textContent = result.feedback;
          message.dataset.tone = 'error';
          input.setAttribute('aria-invalid', 'true');
          firstProblem ??= input;
        } else {
          message.textContent = `Not yet. ${result.feedback ?? ''}`.trim();
          message.dataset.tone = 'error';
          if (result.feedback) specificFeedback = true;
          firstProblem ??= input;
        }
      }
      if (correct === item.fields.length) {
        setFeedback(root, 'ok', item.fields.length > 1 ? 'All correct.' : 'Correct.', [item.correctFeedback]);
      } else {
        setFeedback(
          root,
          'retry',
          item.fields.length > 1 ? `${correct} of ${item.fields.length} correct. Check the values marked below each box.` : 'Not yet.',
          // Specific mistakes are already shown under their own box; repeat only the general advice.
          specificFeedback ? [] : [item.wrongFeedback],
        );
        if (announce) firstProblem?.focus();
      }
    };

    if (st.submitted) mark(false);

    for (const [id, input] of inputs) {
      input.addEventListener('input', () => {
        const current = itemState(item.id);
        current.values = { ...(current.values ?? {}), [id]: input.value };
        current.submitted = false;
        const message = messages.get(id)!;
        message.textContent = '';
        input.removeAttribute('aria-invalid');
        saveDraft();
      });
    }
    const saveDraft = debounce(() => persist());

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const current = itemState(item.id);
      current.values = Object.fromEntries(Array.from(inputs, ([id, input]) => [id, input.value]));
      current.submitted = true;
      current.attempts = (current.attempts ?? 0) + 1;
      current.savedAt = new Date().toISOString();
      persist();
      mark(true);
    });

    renderers.push(() => setStatus(root, item, itemSatisfied(item, itemState(item.id), state), 'Correct'));
  }

  // ---- text ---------------------------------------------------------------
  function setupText(root: HTMLElement, item: TextItem): void {
    const form = root.querySelector<HTMLFormElement>('form')!;
    const area = form.querySelector<HTMLTextAreaElement>('textarea')!;
    const count = form.querySelector<HTMLElement>('[data-role="count"]')!;
    const save = form.querySelector<HTMLElement>('[data-role="save"]')!;
    const checks = Array.from(form.querySelectorAll<HTMLInputElement>('input[data-check]'));
    const workedToggle = form.querySelector<HTMLButtonElement>('[data-role="worked-toggle"]');
    const worked = form.querySelector<HTMLElement>('[data-role="worked"]');
    const st = itemState(item.id);
    area.value = st.text ?? '';
    checks.forEach((c) => (c.checked = st.checks?.[c.dataset.check ?? ''] === true));

    const updateCount = () => {
      const words = countWords(area.value);
      const over = item.maxWords !== undefined && words > item.maxWords;
      count.dataset.over = String(over);
      count.textContent =
        `${words} ${words === 1 ? 'word' : 'words'}` +
        (item.maxWords ? `. Limit: ${item.maxWords} words${over ? `, so remove at least ${words - item.maxWords}` : ''}.` : '.');
      if (over) area.setAttribute('aria-invalid', 'true');
      else area.removeAttribute('aria-invalid');
    };
    updateCount();

    const store = (): boolean => {
      const current = itemState(item.id);
      current.text = area.value;
      current.checks = Object.fromEntries(checks.map((c) => [c.dataset.check ?? '', c.checked]));
      current.savedAt = new Date().toISOString();
      const saved = persist();
      save.dataset.tone = saved ? 'ok' : 'error';
      save.textContent = saved ? `Draft saved ${formatDateTime(current.savedAt)}.` : 'Draft not saved in this browser. Copy your text to keep it.';
      return saved;
    };
    const autosave = debounce(store, 600);

    area.addEventListener('input', () => {
      updateCount();
      save.textContent = 'Saving…';
      delete save.dataset.tone;
      autosave();
    });
    area.addEventListener('blur', () => {
      if ((itemState(item.id).text ?? '') !== area.value) store();
    });
    checks.forEach((c) => c.addEventListener('change', store));

    const explain = (): void => {
      const words = countWords(area.value);
      const missing: string[] = [];
      const minimum = Math.max(item.minWords, 1);
      if (words < minimum) missing.push(words === 0 ? 'Write your response first.' : `Write a little more: at least ${minimum} words (you have ${words}).`);
      if (item.maxWords !== undefined && words > item.maxWords) missing.push(`Cut ${words - item.maxWords} words to reach the ${item.maxWords}-word limit (you have ${words}).`);
      const unticked = checks.filter((c) => !c.checked).length;
      if (unticked > 0) missing.push(`Review your answer against the ${unticked === 1 ? 'statement' : `${unticked} statements`} you have not ticked. Revise if needed, then tick.`);
      if (missing.length > 0) {
        setFeedback(root, 'retry', `Saved as a draft (${words} words). Still needed:`, missing);
      } else {
        setFeedback(root, 'ok', `Saved (${words} words).`, item.savedFeedback ? [item.savedFeedback] : []);
      }
    };

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      store();
      explain();
      if (countWords(area.value) === 0) area.focus();
    });

    if (workedToggle && worked) {
      workedToggle.addEventListener('click', () => {
        worked.hidden = !worked.hidden;
        workedToggle.setAttribute('aria-expanded', String(!worked.hidden));
        workedToggle.textContent = worked.hidden ? 'Compare with an illustrative response' : 'Hide the illustrative response';
      });
    }

    renderers.push(() => {
      const current = itemState(item.id);
      setStatus(root, item, itemSatisfied(item, current, state), 'Saved');
      // The illustrative response is offered only after an attempt.
      if (workedToggle) workedToggle.hidden = countWords(current.text ?? '') < Math.max(item.minWords, 1);
    });
  }

  // ---- fields -------------------------------------------------------------
  function setupFields(root: HTMLElement, item: FieldsItem): void {
    const form = root.querySelector<HTMLFormElement>('form')!;
    const save = form.querySelector<HTMLElement>('[data-role="save"]')!;
    const controls = new Map<string, HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>();
    for (const field of item.fields) {
      controls.set(field.id, form.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(`[name="${field.id}"]`)!);
    }
    const st = itemState(item.id);
    for (const [id, control] of controls) control.value = st.values?.[id] ?? '';

    const figureNotes = (): void => {
      for (const field of item.fields) {
        if (!field.matchFigures) continue;
        const note = form.querySelector<HTMLElement>(`[data-role="figure-note"][data-field="${field.id}"]`);
        if (!note) continue;
        const value = controls.get(field.id)!.value;
        const numbers = extractNumbers(value);
        if (value.trim() === '') note.textContent = '';
        else if (numbers.length === 0) note.textContent = 'No number found. Quote a figure from your workbook.';
        else if (numbers.some((n) => matchesKnownFigure(n, data.knownFigures))) note.textContent = '✓ This figure agrees with a result in the reference model.';
        else note.textContent = 'This figure does not match a reference model result. Check it against your workbook before relying on it. (Advisory: it does not block saving.)';
      }
    };
    figureNotes();

    const store = (): boolean => {
      const current = itemState(item.id);
      current.values = Object.fromEntries(Array.from(controls, ([id, control]) => [id, control.value]));
      current.savedAt = new Date().toISOString();
      const saved = persist();
      save.dataset.tone = saved ? 'ok' : 'error';
      save.textContent = saved ? `Draft saved ${formatDateTime(current.savedAt)}.` : 'Draft not saved in this browser. Copy your answers to keep them.';
      figureNotes();
      return saved;
    };
    const autosave = debounce(store, 600);
    for (const control of controls.values()) {
      control.addEventListener('input', () => {
        save.textContent = 'Saving…';
        delete save.dataset.tone;
        autosave();
      });
      control.addEventListener('change', store);
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      store();
      const empty = item.fields.filter((f) => controls.get(f.id)!.value.trim() === '');
      for (const control of controls.values()) control.removeAttribute('aria-invalid');
      if (empty.length > 0) {
        empty.forEach((f) => controls.get(f.id)!.setAttribute('aria-invalid', 'true'));
        setFeedback(root, 'retry', 'Saved as a draft. Still to complete:', empty.map((f) => f.label));
        controls.get(empty[0].id)!.focus();
      } else {
        setFeedback(root, 'ok', 'Saved.', item.savedFeedback ? [item.savedFeedback] : []);
      }
    });

    renderers.push(() => setStatus(root, item, itemSatisfied(item, itemState(item.id), state), 'Saved'));
  }

  // ---- checklist ----------------------------------------------------------
  function setupChecklist(root: HTMLElement, item: ChecklistItem): void {
    const boxes = Array.from(root.querySelectorAll<HTMLInputElement>('input[data-check]'));
    const st = itemState(item.id);
    boxes.forEach((b) => (b.checked = st.checks?.[b.dataset.check ?? ''] === true));
    const report = (): void => {
      const remaining = boxes.filter((b) => !b.checked).length;
      if (remaining === 0) setFeedback(root, 'ok', 'Confirmed by you.', item.doneFeedback ? [item.doneFeedback] : []);
      else if (remaining < boxes.length) setFeedback(root, 'info', `${remaining} still to confirm.`);
    };
    if (hasContent(st)) report();
    boxes.forEach((box) =>
      box.addEventListener('change', () => {
        const current = itemState(item.id);
        current.checks = Object.fromEntries(boxes.map((b) => [b.dataset.check ?? '', b.checked]));
        current.savedAt = new Date().toISOString();
        persist();
        report();
      }),
    );
    renderers.push(() => setStatus(root, item, itemSatisfied(item, itemState(item.id), state), 'Confirmed'));
  }

  // ---- rubric -------------------------------------------------------------
  function setupRubric(root: HTMLElement, item: RubricItem): void {
    const groups = Array.from(root.querySelectorAll<HTMLElement>('[data-dimension]'));
    const report = (): void => {
      const unrated = item.dimensions.filter((d) => typeof state.rubric[d.id] !== 'number');
      const low = item.dimensions.filter((d) => d.required && typeof state.rubric[d.id] === 'number' && state.rubric[d.id] < RUBRIC_MINIMUM);
      if (unrated.length === item.dimensions.length) return;
      const lines: string[] = [];
      if (unrated.length > 0) lines.push(`Still to rate: ${unrated.map((d) => data.rubricTitles[d.id]).join(', ')}.`);
      if (low.length > 0) {
        lines.push(
          `Below competent: ${low.map((d) => data.rubricTitles[d.id]).join(', ')}. Go back to the work, improve it until the competent description is true, then change the rating. A rating is only useful if it is honest.`,
        );
      }
      if (lines.length > 0) setFeedback(root, 'retry', 'Self-ratings saved.', lines);
      else setFeedback(root, 'ok', 'Self-ratings saved.', ['This is your own assessment against the descriptions. Nobody else has marked this work.']);
    };
    for (const group of groups) {
      const id = group.dataset.dimension ?? '';
      const radios = Array.from(group.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
      const saved = state.rubric[id];
      radios.forEach((r) => (r.checked = typeof saved === 'number' && Number(r.value) === saved));
      radios.forEach((radio) =>
        radio.addEventListener('change', () => {
          state.rubric[id] = Number(radio.value);
          persist();
          report();
        }),
      );
    }
    report();
    renderers.push(() => setStatus(root, item, itemSatisfied(item, undefined, state), 'Rated'));
  }

  // ---- recall -------------------------------------------------------------
  function setupRecall(root: HTMLElement, item: RecallItem): void {
    const box = root.querySelector<HTMLElement>('[data-role="recall"]')!;
    const emptyText = box.textContent ?? '';
    renderers.push(() => {
      const rows: [string, string][] = [];
      for (const source of item.sources) {
        const saved = state.lessons[source.lesson]?.items[source.item];
        if (!saved) continue;
        let value = '';
        if (source.field) value = saved.values?.[source.field] ?? '';
        else if (saved.text) value = saved.text;
        else if (saved.choice) value = saved.submitted ? (choiceLabels[`${source.lesson}.${source.item}.${saved.choice}`] ?? saved.choice) : '';
        if (value.trim() !== '') rows.push([source.label, value]);
      }
      box.replaceChildren();
      if (rows.length === 0) {
        const p = document.createElement('p');
        p.style.margin = '0';
        p.textContent = emptyText.trim();
        box.append(p);
        return;
      }
      const dl = document.createElement('dl');
      for (const [label, value] of rows) {
        const dt = document.createElement('dt');
        dt.textContent = label;
        const dd = document.createElement('dd');
        dd.textContent = value;
        dl.append(dt, dd);
      }
      box.append(dl);
    });
  }

  // ---- reveal -------------------------------------------------------------
  function setupReveal(root: HTMLElement, item: RevealItem): void {
    const locked = root.querySelector<HTMLElement>('[data-role="reveal-locked"]')!;
    const body = root.querySelector<HTMLElement>('[data-role="reveal-body"]')!;
    renderers.push(() => {
      const open = item.requires.every((id) => {
        const required = assessment.items.find((i) => i.id === id);
        return required ? itemSatisfied(required, lesson().items[id], state) : true;
      });
      locked.hidden = open;
      body.hidden = !open;
    });
  }

  // ---- lesson completion --------------------------------------------------
  function renderCompletion(): void {
    const banner = document.querySelector<HTMLElement>('[data-role="completion"]');
    if (!banner) return;
    const text = banner.querySelector<HTMLElement>('[data-role="completion-text"]')!;
    const list = banner.querySelector<HTMLElement>('[data-role="outstanding"]')!;
    const remaining = outstandingItems(assessment, state);
    const complete = remaining.length === 0;
    const was = banner.dataset.complete;
    banner.dataset.complete = String(complete);
    list.replaceChildren();
    if (complete) {
      const when = formatDateTime(lesson().completedAt);
      const message = `Lesson completed${when ? ` on ${when}` : ''}. Your evidence for this lesson is saved in this browser.`;
      if (was !== 'true' || text.textContent !== message) text.textContent = message;
    } else {
      const message = `${remaining.length} ${remaining.length === 1 ? 'item' : 'items'} still needed to complete this lesson:`;
      if (text.textContent !== message) text.textContent = message;
      for (const item of remaining) {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = `#${lessonId}-${item.id}-title`;
        a.textContent = item.title;
        li.append(a);
        list.append(li);
      }
    }
  }

  // Labels for recalled choices come from the page, so no extra data is shipped.
  const choiceLabels: Record<string, string> = (JSON.parse(document.getElementById('recall-labels')?.textContent ?? '{}') as Record<string, string>) ?? {};

  for (const item of assessment.items) {
    const root = document.querySelector<HTMLElement>(`.check-item[data-item="${item.id}"]`);
    if (!root) continue;
    switch (item.type) {
      case 'choice':
        setupChoice(root, item);
        break;
      case 'numeric':
        setupNumeric(root, item);
        break;
      case 'text':
        setupText(root, item);
        break;
      case 'fields':
        setupFields(root, item);
        break;
      case 'checklist':
        setupChecklist(root, item);
        break;
      case 'rubric':
        setupRubric(root, item);
        break;
      case 'recall':
        setupRecall(root, item);
        break;
      case 'reveal':
        setupReveal(root, item);
        break;
    }
    setupHints(root, item);
  }

  // Opening the page records "viewed" and nothing more.
  const l = lesson();
  if (!l.viewedAt) {
    l.viewedAt = new Date().toISOString();
    saveState(state);
  }
  if (storageMode() === 'memory' && globalSave) {
    globalSave.dataset.tone = 'error';
    globalSave.textContent = 'This browser is blocking storage, so answers cannot be kept after you leave this page. Copy anything you want to keep.';
  } else if (storageMode() === 'session' && globalSave) {
    globalSave.textContent = 'Answers are kept only until you close this tab (this browser is blocking permanent storage).';
  }
  document.documentElement.dataset.checksReady = 'true';
  renderAll();

  // Another tab may have changed the saved work.
  window.addEventListener('storage', () => {
    state = loadState();
    renderAll();
  });
}
