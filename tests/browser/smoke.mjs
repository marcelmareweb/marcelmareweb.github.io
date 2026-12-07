#!/usr/bin/env node
/**
 * Browser smoke test. Builds nothing: run `npm run build` first.
 * Drives the locally installed Chrome through the whole learner journey and
 * checks layout and basic accessibility structure at phone and desktop widths.
 *
 *   npm run test:browser            (uses Chrome via playwright-core)
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const PORT = 4399;
const BASE = `http://localhost:${PORT}`;
const SHOTS = 'test-results';
mkdirSync(SHOTS, { recursive: true });

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok });
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
};

const server = spawn('npx', ['astro', 'preview', '--port', String(PORT)], { stdio: 'pipe' });
await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('preview server did not start')), 30000);
  server.stdout.on('data', (d) => {
    if (String(d).includes(String(PORT))) {
      clearTimeout(timer);
      resolve();
    }
  });
});

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`${page.url()}: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`${page.url()}: ${m.text()}`));
  page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));

  // --- Outline and lesson list
  await page.goto(`${BASE}/course/`);
  const lessons = await page.$$eval('.lesson-list a', (as) => as.map((a) => a.getAttribute('href')));
  check('outline lists twenty lessons', lessons.length === 20, `${lessons.length}`);

  // --- A visit completes nothing
  for (const path of lessons.slice(0, 3)) await page.goto(BASE + path);
  await page.goto(`${BASE}/course/`);
  const afterVisits = await page.$$eval('[data-lesson-state]', (els) => els.map((e) => e.textContent.trim()));
  check('visited lessons show Viewed, not Completed', afterVisits.slice(0, 3).every((s) => s === 'Viewed') && !afterVisits.includes('Completed'), afterVisits.slice(0, 4).join(', '));

  // --- Lesson 1 in detail: wrong answer, feedback, correct answer, persistence
  await page.goto(BASE + lessons[0]);
  await page.waitForSelector('html[data-checks-ready]');
  const purpose = page.locator('.check-item[data-item="purpose"]');
  await purpose.locator('button[type=submit]').click();
  check('submitting with no choice asks for one', (await purpose.locator('[data-role=feedback]').textContent()).includes('Choose one option'));
  await purpose.locator('input[value="largest"]').check();
  await purpose.locator('button[type=submit]').click();
  check('wrong choice gives targeted retry feedback', (await purpose.locator('[data-role=feedback]').textContent()).includes('Not yet'));
  check('wrong choice does not satisfy the item', (await purpose.getAttribute('data-satisfied')) === 'false');
  await purpose.locator('input[value="qualified"]').check();
  await purpose.locator('button[type=submit]').click();
  check('correct choice satisfies the item', (await purpose.getAttribute('data-satisfied')) === 'true');
  check('lesson not complete with one of three items', (await page.locator('[data-role=completion]').getAttribute('data-complete')) === 'false');
  await page.reload();
  await page.waitForSelector('html[data-checks-ready]');
  check('answer survives reload', (await page.locator('.check-item[data-item="purpose"]').getAttribute('data-satisfied')) === 'true');

  // --- Illustrative responses are offered only after an attempt
  await page.goto(BASE + lessons[2]);
  await page.waitForSelector('html[data-checks-ready]');
  const explain = page.locator('.check-item[data-item="explain"]');
  check('illustrative response is hidden before an attempt', !(await explain.locator('[data-role=worked-toggle]').isVisible()) && !(await explain.locator('[data-role=worked]').isVisible()));
  await explain.locator('textarea').fill('The seventy eight percent figure is an estimate from supplier C until metered half hourly data confirms it.');
  await explain.locator('button[type=submit]').click();
  check('illustrative response is offered after an attempt', await explain.locator('[data-role=worked-toggle]').isVisible());
  await page.goto(BASE + lessons[0]);
  await page.waitForSelector('html[data-checks-ready]');

  // --- Hints reveal one at a time
  const hintButton = page.locator('.check-item[data-item="purpose"] [data-role=hint-button]');
  await hintButton.click();
  check('first hint shows', (await page.locator('.check-item[data-item="purpose"] [data-role=hint-list] li:not([hidden])').count()) === 1);

  // --- Numeric feedback (lesson 4)
  await page.goto(BASE + lessons[3]);
  await page.waitForSelector('html[data-checks-ready]');
  const useful = page.locator('.check-item[data-item="useful-a"]');
  await useful.locator('input').fill('8,280,000');
  await useful.locator('button[type=submit]').click();
  check('known numeric mistake gets its own feedback', (await useful.locator('[data-role=field-msg]').textContent()).includes('92,000 × 90'));
  const share = page.locator('.check-item[data-item="share"]');
  await share.locator('input').fill('0.8');
  await share.locator('button[type=submit]').click();
  check('bare fraction in a percent field is rejected, not converted', (await share.locator('[data-role=field-msg]').textContent()).includes('percentage'));
  check('invalid field is marked aria-invalid', (await share.locator('input').getAttribute('aria-invalid')) === 'true');

  // --- Word limit (lesson 18)
  await page.goto(BASE + lessons[17]);
  await page.waitForSelector('html[data-checks-ready]');
  const briefing = page.locator('.check-item[data-item="briefing"]');
  await briefing.locator('textarea').fill(Array.from({ length: 101 }, () => 'word').join(' '));
  await briefing.locator('button[type=submit]').click();
  check('101 words is refused', (await briefing.getAttribute('data-satisfied')) === 'false' && (await briefing.locator('[data-role=feedback]').textContent()).includes('Cut 1 words'));
  await briefing.locator('textarea').fill(Array.from({ length: 100 }, () => 'word').join(' '));
  await briefing.locator('button[type=submit]').click();
  check('100 words is accepted', (await briefing.getAttribute('data-satisfied')) === 'true');

  // --- Complete every lesson through the real UI, using each page's own rules
  for (const path of lessons) {
    await page.goto(BASE + path);
    await page.waitForSelector('html[data-checks-ready]');
    const { assessment } = JSON.parse(await page.locator('#lesson-data').textContent());
    for (const item of assessment.items) {
      const root = page.locator(`.check-item[data-item="${item.id}"]`);
      if (item.type === 'choice') {
        if (await root.locator('input[type=radio]').first().isDisabled()) continue;
        const option = item.graded === false ? item.options[0] : item.options.find((o) => o.correct);
        await root.locator(`input[value="${option.id}"]`).check();
        await root.locator('button[type=submit]').click();
      } else if (item.type === 'numeric') {
        for (const f of item.fields) await root.locator(`input[name="${f.id}"]`).fill(String(f.answer));
        await root.locator('button[type=submit]').click();
      } else if (item.type === 'text') {
        const n = Math.min(Math.max(item.minWords ?? 5, 30), item.maxWords ?? 999);
        await root.locator('textarea').fill(Array.from({ length: n }, (_, i) => `word${i}`).join(' '));
        for (const box of await root.locator('input[data-check]').all()) await box.check();
        await root.locator('button[type=submit]').click();
      } else if (item.type === 'fields') {
        for (const f of item.fields) {
          const control = root.locator(`[name="${f.id}"]`);
          if (f.kind === 'select') await control.selectOption('System B');
          else if (f.kind === 'date') await control.fill('2027-01-15');
          else await control.fill(f.matchFigures ? 'NPV R2.662m' : 'A test answer');
        }
        await root.locator('button[type=submit]').click();
      } else if (item.type === 'checklist') {
        for (const box of await root.locator('input[data-check]').all()) await box.check();
      } else if (item.type === 'rubric') {
        for (const d of item.dimensions) await root.locator(`[data-dimension="${d.id}"] input[value="2"]`).check();
      }
    }
    const complete = await page.locator('[data-role=completion]').getAttribute('data-complete');
    if (complete !== 'true') check(`lesson ${assessment.lessonId} completes`, false, await page.locator('[data-role=outstanding]').textContent());
  }
  check('figure match note recognises a model result', (await page.goto(BASE + lessons[15]), await page.waitForSelector('html[data-checks-ready]'), (await page.locator('[data-role=figure-note]').first().textContent()).includes('agrees')));
  await page.goto(BASE + lessons[18]);
  await page.waitForSelector('html[data-checks-ready]');
  check('lesson 19 recalls the lesson 5 baseline', (await page.locator('.check-item[data-item="baseline"] [data-role=recall]').textContent()).includes('Installed cost'));
  check('reference link is revealed after the reflection', await page.locator('.check-item[data-item="reference"] [data-role=reveal-body]').isVisible());
  await page.goto(BASE + lessons[4]);
  await page.waitForSelector('html[data-checks-ready]');
  check('baseline is locked after saving', await page.locator('.check-item[data-item="metric"] input[type=radio]').first().isDisabled());

  await page.goto(`${BASE}/course/`);
  const states = await page.$$eval('[data-lesson-state]', (els) => els.map((e) => e.textContent.trim()));
  check('all twenty lessons show Completed', states.filter((s) => s === 'Completed').length === 20, `${states.filter((s) => s === 'Completed').length}`);
  check('continue link points to the record', (await page.locator('[data-continue]').first().getAttribute('href')).endsWith('/record/'));

  // --- Record, export, import, reset
  await page.goto(`${BASE}/record/`);
  await page.waitForSelector('[data-role=record]:not([hidden])');
  check('completion record is issued', (await page.locator('[data-role=record]').textContent()).includes('Self-assessed course completion record'));
  const recordId = await page.locator('[data-role=record-id]').textContent();
  await page.reload();
  await page.waitForSelector('[data-role=record]:not([hidden])');
  check('record is issued once (same reference after reload)', (await page.locator('[data-role=record-id]').textContent()) === recordId, recordId);
  await page.locator('#learner-name').fill('Test Learner');
  const [md] = await Promise.all([page.waitForEvent('download'), page.locator('[data-action=export-md]').click()]);
  const mdPath = `${SHOTS}/record.md`;
  await md.saveAs(mdPath);
  const [dataFile] = await Promise.all([page.waitForEvent('download'), page.locator('[data-action=export-json]').click()]);
  const jsonPath = `${SHOTS}/work.json`;
  await dataFile.saveAs(jsonPath);
  await page.screenshot({ path: `${SHOTS}/record-desktop.png`, fullPage: true });
  page.once('dialog', (d) => d.accept());
  await page.locator('[data-action=reset]').click();
  await page.goto(`${BASE}/course/`);
  check('reset clears progress', (await page.$$eval('[data-lesson-state]', (els) => els.every((e) => e.textContent.trim() === 'Not started'))));
  await page.goto(`${BASE}/record/`);
  page.once('dialog', (d) => d.accept());
  await page.locator('#import-file').setInputFiles(jsonPath);
  await page.waitForSelector('[data-role=record]:not([hidden])');
  check('import restores work and record', (await page.locator('[data-role=record-id]').textContent()) === recordId);

  // --- Removing evidence removes completion
  await page.goto(BASE + lessons[8]);
  await page.waitForSelector('html[data-checks-ready]');
  await page.locator('.check-item[data-item="trace"] textarea').fill('');
  await page.locator('.check-item[data-item="trace"] button[type=submit]').click();
  check('clearing a required answer removes lesson completion', (await page.locator('[data-role=completion]').getAttribute('data-complete')) === 'false');

  // --- Structure checks on every page
  const pages = ['/', '/course/', '/record/', '/about/', '/production/', '/resources/', ...lessons,
    ...['case-brief', 'workbook-guide', 'quick-reference', 'troubleshooting', 'cash-flow-explainer', 'evidence-log', 'rubric-and-exemplars', 'transfer-template', 'glossary', 'further-reading', 'assessment-guide'].map((s) => `/resources/${s}/`)];
  const problems = [];
  const internal = new Set();
  for (const path of pages) {
    await page.goto(BASE + path);
    const audit = await page.evaluate(() => {
      const out = [];
      const hs = [...document.querySelectorAll('main h1, main h2, main h3, main h4')].filter((h) => !h.closest('[hidden]'));
      if (hs.filter((h) => h.tagName === 'H1').length !== 1) out.push('needs exactly one h1');
      let last = 0;
      for (const h of hs) {
        const level = Number(h.tagName[1]);
        if (last && level > last + 1) out.push(`heading jumps h${last}→h${level}: ${h.textContent.trim().slice(0, 40)}`);
        last = level;
      }
      for (const el of document.querySelectorAll('input, textarea, select')) {
        const labelled = el.labels?.length || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby');
        if (!labelled) out.push(`unlabelled control ${el.name || el.id}`);
      }
      for (const img of document.querySelectorAll('img')) if (!img.hasAttribute('alt')) out.push('img without alt');
      for (const svg of document.querySelectorAll('main svg')) if (!svg.closest('.chart-legend') && (svg.getAttribute('role') !== 'img' || !svg.getAttribute('aria-labelledby'))) out.push('svg without accessible name');
      for (const t of document.querySelectorAll('main table')) if (!t.querySelector('th')) out.push('table without header cells');
      if (!document.documentElement.lang) out.push('no lang');
      if (!document.title) out.push('no title');
      const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
      const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
      if (dup.length) out.push(`duplicate ids: ${[...new Set(dup)].join(',')}`);
      const links = [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((h) => h.startsWith('/'));
      return { out, links };
    });
    audit.links.forEach((l) => internal.add(l.split('#')[0]));
    if (audit.out.length) problems.push(`${path}: ${audit.out.join('; ')}`);
  }
  check('heading order, labels, alt text, table headers on all pages', problems.length === 0, problems.join(' | '));
  const broken = [];
  for (const link of internal) {
    const response = await page.request.get(BASE + link);
    if (response.status() >= 400) broken.push(`${response.status()} ${link}`);
  }
  check(`all ${internal.size} internal links resolve`, broken.length === 0, broken.join(', '));

  // --- Keyboard: skip link is the first stop
  await page.goto(`${BASE}/`);
  await page.keyboard.press('Tab');
  check('first Tab stop is the skip link', (await page.evaluate(() => document.activeElement?.textContent?.trim())) === 'Skip to main content');

  // --- Reflow at phone widths
  for (const width of [320, 390]) {
    const mobile = await browser.newContext({ viewport: { width, height: 740 }, deviceScaleFactor: 2 });
    const mp = await mobile.newPage();
    const overflow = [];
    for (const path of pages) {
      await mp.goto(BASE + path);
      const w = await mp.evaluate(() => document.documentElement.scrollWidth);
      if (w > width) overflow.push(`${path} (${w}px)`);
    }
    check(`no horizontal page scroll at ${width}px on ${pages.length} pages`, overflow.length === 0, overflow.join(', '));
    if (width === 390) {
      await mp.goto(BASE + lessons[13]);
      await mp.screenshot({ path: `${SHOTS}/lesson14-mobile.png`, fullPage: true });
      await mp.goto(BASE + lessons[3]);
      await mp.screenshot({ path: `${SHOTS}/lesson04-mobile.png`, fullPage: true });
      await mp.goto(`${BASE}/`);
      await mp.screenshot({ path: `${SHOTS}/home-mobile.png`, fullPage: true });
    }
    await mobile.close();
  }
  for (const [i, lessonIndex] of [[0, 3], [1, 10], [2, 13]]) {
    await page.goto(BASE + lessons[lessonIndex]);
    const figures = await page.locator('figure.figure .chart').all();
    for (const [j, figure] of figures.entries()) await figure.screenshot({ path: `${SHOTS}/chart-${i}-${j}.png` });
  }
  for (const [name, path] of [['home', '/'], ['outline', '/course/'], ['lesson11', lessons[10]], ['lesson14', lessons[13]], ['lesson18', lessons[17]]]) {
    await page.goto(BASE + path);
    await page.screenshot({ path: `${SHOTS}/${name}-desktop.png`, fullPage: true });
  }

  // --- Lesson text is readable with JavaScript off
  const nojs = await browser.newContext({ javaScriptEnabled: false });
  const np = await nojs.newPage();
  await np.goto(BASE + lessons[11]);
  check('lesson text renders without JavaScript', (await np.locator('.prose').first().textContent()).includes('asks a different question from payback'));
  await nojs.close();

  check('no console errors or failed requests', errors.length === 0, errors.slice(0, 5).join(' | '));
} finally {
  await browser.close();
  server.kill();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} of ${results.length} browser checks passed.`);
process.exit(failed.length ? 1 : 0);
