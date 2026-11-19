import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';

const root = process.cwd();
const shotDir = path.join(root, 'audit', 'screenshots', 'after-craft');
const videoDir = path.join(root, 'audit', 'recordings');
await fs.mkdir(shotDir, { recursive: true });
await fs.mkdir(videoDir, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHEAT_TEST_CHROMIUM ? { executablePath: process.env.CHEAT_TEST_CHROMIUM } : {}),
});
const clean = (name) => path.join(shotDir, `${name}.png`);
const waitReady = async (page) => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(450);
};
const submitAndWait = async (page) => {
  const submit = page.locator('button[type=submit]');
  await submit.waitFor({ state: 'visible' });
  await page.waitForFunction(() => {
    const button = document.querySelector('button[type="submit"]');
    return button instanceof HTMLButtonElement && !button.disabled;
  });
  await submit.click();
  await page.waitForFunction(() => {
    const button = document.querySelector('button[type="submit"]');
    return !button || (button instanceof HTMLButtonElement && !button.disabled);
  }, { timeout: 5000 }).catch(() => {});
};
const screenshot = async (page, name, fullPage = true) => {
  await page.mouse.move(0, 0);
  await page.screenshot({ path: clean(name), fullPage, animations: 'disabled' });
};

const completeAnswers = {
  name: 'Local craft review', library: 'men', ageYears: '26', heightCm: '175', weightKg: '75',
  experienceBand: '18plus', regularLast18Months: 'yes', dietConsistency: 'no', goal: 'hypertrophy',
  trainingSchedule: 'four-weekly', sessionTimeCap: '90', focusPair: 'chestBack', legPlacement: 'mixed',
  legAttitude: 'neutral', equipment: 'gym',
};
const draft = (answers, step = 0) => ({
  schema: 3, answers, step, planId: null, planVersion: null, packageId: null, book: null,
  snapshot: null, revision: Object.keys(answers).length, reference: 'CC-CRAFT01',
  timestamp: '2026-10-18T00:00:00.000Z',
});
const seed = (locale, value) => `sessionStorage.setItem('cc-locale', ${JSON.stringify(locale)}); sessionStorage.setItem('cc-draft', ${JSON.stringify(JSON.stringify(value))});`;

// Capture one observable motion sequence at desktop size.
const videoContext = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: videoDir, size: { width: 1440, height: 900 } },
});
const videoPage = await videoContext.newPage();
await videoPage.goto('http://127.0.0.1:5178/');
await waitReady(videoPage);
await videoPage.locator('.home-copy .pill').click();
await videoPage.locator('[name=name]').fill('Motion sample');
await submitAndWait(videoPage);
await videoPage.locator('input[value=men]').check({ force: true });
await submitAndWait(videoPage);
await videoPage.waitForTimeout(450);
await videoPage.goto('http://127.0.0.1:5178/faq');
await waitReady(videoPage);
await videoPage.locator('.faq-trigger').first().click();
await videoPage.waitForTimeout(350);
await videoPage.goto('http://127.0.0.1:5178/about');
await waitReady(videoPage);
await videoPage.evaluate(() => window.scrollTo({ top: innerHeight * 1.5, behavior: 'smooth' }));
await videoPage.waitForTimeout(1800);
await videoPage.evaluate(() => window.scrollTo({ top: innerHeight * 3.5, behavior: 'smooth' }));
await videoPage.waitForTimeout(1800);
await videoContext.close();

// Capture stable bilingual screens at phone and desktop widths.
for (const locale of ['en', 'ar']) {
  for (const viewport of [{ name: 'mobile', width: 390, height: 844 }, { name: 'desktop', width: 1440, height: 900 }]) {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
    await context.addInitScript(({ locale, draftValue }) => {
      sessionStorage.setItem('cc-locale', locale);
      sessionStorage.setItem('cc-draft', JSON.stringify(draftValue));
    }, { locale, draftValue: draft({}, 0) });
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:5178/');
    await waitReady(page);
    await screenshot(page, `home-${locale}-${viewport.name}`);
    await page.goto('http://127.0.0.1:5178/start');
    await waitReady(page);
    await screenshot(page, `questionnaire-${locale}-${viewport.name}`);
    await page.goto('http://127.0.0.1:5178/faq');
    await waitReady(page);
    await screenshot(page, `faq-${locale}-${viewport.name}`);
    await page.goto('http://127.0.0.1:5178/about');
    await waitReady(page);
    await screenshot(page, `about-${locale}-${viewport.name}`, false);
    const aboutTravel = await page.locator('.about-scroll').evaluate((section) => Math.max(0, section.scrollHeight - innerHeight));
    for (const [chapter, fraction] of [['chapter-1', 0.71], ['chapter-2', 0.83]]) {
      await page.evaluate(({ travel, fraction }) => window.scrollTo({ top: travel * fraction, behavior: 'instant' }), { travel: aboutTravel, fraction });
      await page.waitForFunction(() => Array.from(document.querySelectorAll('.about-reveal')).some((panel) => Number.parseFloat(getComputedStyle(panel).opacity) > 0.9));
      await screenshot(page, `about-${locale}-${viewport.name}-${chapter}`, false);
    }
    await context.close();

    const journeyContext = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
    await journeyContext.addInitScript(({ locale, draftValue }) => {
      sessionStorage.setItem('cc-locale', locale);
      sessionStorage.setItem('cc-draft', JSON.stringify(draftValue));
    }, { locale, draftValue: draft(completeAnswers, 16) });
    const journey = await journeyContext.newPage();
    await journey.goto('http://127.0.0.1:5178/results');
    await waitReady(journey);
    await screenshot(journey, `results-${locale}-${viewport.name}`);
    await journey.locator('.result-buy').first().click();
    await waitReady(journey);
    await screenshot(journey, `pricing-${locale}-${viewport.name}`);
    await journey.locator('.price-card').nth(1).locator('.pricing-action').click();
    await journey.locator('.pro-book-picker').waitFor({ state: 'visible' });
    await screenshot(journey, `handbook-picker-${locale}-${viewport.name}`);
    await journey.locator('.pro-book-picker .book-option').last().click();
    await journey.locator('.price-card').nth(1).locator('.pricing-action').click();
    await journey.waitForURL(/review/);
    await waitReady(journey);
    await screenshot(journey, `review-${locale}-${viewport.name}`);
    await journeyContext.close();
  }
}

await browser.close();
const videos = await fs.readdir(videoDir);
const generated = videos.filter((name) => name.endsWith('.webm')).sort();
if (generated.length) {
  const candidates = await Promise.all(generated
    .filter((name) => name !== 'frontend-craft-motion-pass.webm')
    .map(async (name) => ({ name, modified: (await fs.stat(path.join(videoDir, name))).mtimeMs })));
  const latest = candidates.sort((left, right) => left.modified - right.modified).at(-1)?.name;
  const target = path.join(videoDir, 'frontend-craft-motion-pass.webm');
  if (latest && latest !== 'frontend-craft-motion-pass.webm') await fs.copyFile(path.join(videoDir, latest), target);
}
console.log(`Saved bilingual craft screenshots to ${path.relative(root, shotDir)} and motion recording to ${path.relative(root, videoDir)}.`);
