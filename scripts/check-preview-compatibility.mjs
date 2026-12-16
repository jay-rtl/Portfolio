import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { portfolioData } from './project.mjs';

// Read-only checks. Never strip response headers or alter the client sites.
const base = process.env.PREVIEW_URL || 'http://localhost:4321';
mkdirSync('.preview', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = [];
const queue = [...portfolioData().projects];
async function inspect(project) {
  const result = { slug: project.slug, title: project.title, url: project.url, checkedAt: new Date().toISOString(), viewports: [] };
  if (!project.url) return { ...result, compatible: false, reason: 'No public URL' };
  try {
    const response = await fetch(project.url, { signal: AbortSignal.timeout(20000) });
    const html = await response.text();
    result.httpStatus = response.status;
    result.finalUrl = response.url;
    result.xFrameOptions = response.headers.get('x-frame-options');
    result.csp = response.headers.get('content-security-policy');
    if (!response.ok) return { ...result, compatible: false, reason: 'HTTP ' + response.status };
    const ancestors = result.csp?.match(/(?:^|;)\s*frame-ancestors\s+([^;]+)/i)?.[1];
    if (ancestors || result.xFrameOptions) return { ...result, compatible: false, reason: 'Embedding policy requires review: ' + (ancestors || result.xFrameOptions) };
    if (/cf-chl-|Just a moment|Verify you are human/i.test(html)) return { ...result, compatible: false, reason: 'Browser challenge' };
    for (const width of [1440, 390]) {
      const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
      const page = await context.newPage();
      const policyErrors = [];
      page.on('console', message => { if (/refused to (frame|display)|frame-ancestors|x-frame-options/i.test(message.text())) policyErrors.push(message.text()); });
      try {
        await page.goto(base, { waitUntil: 'domcontentloaded' });
        await page.evaluate(({ url, width }) => {
          document.body.replaceChildren();
          const frame = document.createElement('iframe');
          frame.title = 'Compatibility check';
          frame.width = width;
          frame.height = width === 390 ? 844 : 900;
          frame.style.border = '0';
          frame.sandbox = 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox';
          frame.referrerPolicy = 'no-referrer';
          frame.src = url;
          document.body.append(frame);
        }, { url: project.url, width });
        const frame = await (await page.locator('iframe').elementHandle()).contentFrame();
        await frame.waitForFunction(() => document.body?.innerText.trim().length > 100 && !/Just a moment|Verify you are human|Checking your browser/i.test(document.title), null, { timeout: 25000 });
        await frame.evaluate(() => document.fonts.ready);
        const state = await frame.evaluate(() => {
          window.scrollTo({ top: 250, behavior: 'instant' });
          return { title: document.title, viewport: innerWidth, scrollHeight: document.documentElement.scrollHeight, scrollY, links: document.querySelectorAll('a[href]').length, textLength: document.body.innerText.length };
        });
        await page.screenshot({ path: `.preview/embed-${project.slug}-${width}.png` });
        result.viewports.push({ width, ...state, policyErrors, passed: state.viewport === width && state.links > 0 && policyErrors.length === 0 });
      } catch (error) {
        result.viewports.push({ width, passed: false, error: error.message, policyErrors });
      } finally { await context.close(); }
    }
    result.compatible = result.viewports.every(viewport => viewport.passed);
    result.reason = result.compatible ? 'Public content rendered in sandboxed desktop and mobile iframes' : 'Browser compatibility check failed';
  } catch (error) { result.compatible = false; result.reason = error.message; }
  return result;
}
try {
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (queue.length) {
      const result = await inspect(queue.shift());
      results.push(result);
      console.log((result.compatible ? 'COMPATIBLE' : 'STATIC') + ': ' + result.title + ' — ' + result.reason);
    }
  }));
} finally {
  writeFileSync('.preview/preview-compatibility.json', JSON.stringify(results, null, 2));
  await browser.close();
}
