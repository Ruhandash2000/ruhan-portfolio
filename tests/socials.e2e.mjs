/* Playwright E2E verification for real-screenshot Socials mini iPhone <dialog> modal */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require("c:/Users/ruhan/.gemini/antigravity-ide/scratch/Ruhan's Porfolio/node_modules/playwright");

const PORT = 8791;
const BASE_URL = `http://127.0.0.1:${PORT}/`;
const OUT_DIR = process.env.SOCIALS_SCREENSHOT_DIR || path.resolve(process.cwd(), 'scratch-socials-e2e');
fs.mkdirSync(OUT_DIR, { recursive: true });

const EXPECTED_PLATFORMS = [
  { id: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/ruhandibyadash' },
  { id: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/RuhanDibyaDash' },
  { id: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/@ruhandashdibya2163' },
];

const CASES = [
  { name: '390x844-day', w: 390, h: 844, mobile: true, theme: 'light' },
  { name: '390x844-night', w: 390, h: 844, mobile: true, theme: 'dark' },
  { name: '1440x900-day', w: 1440, h: 900, mobile: false, theme: 'light' },
  { name: '1440x900-night', w: 1440, h: 900, mobile: false, theme: 'dark' },
];

async function waitWorkerReady(url) {
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch(url, { method: 'HEAD' });
      if (res.ok || res.status === 404) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

async function runCase(browser, cfg) {
  const ctx = await browser.newContext({
    viewport: { width: cfg.w, height: cfg.h },
    hasTouch: cfg.mobile,
    isMobile: cfg.mobile,
    deviceScaleFactor: 2,
  });
  const page = await ctx.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  const cspEvents = [];
  const externalImgReqs = [];

  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => pageErrors.push(e.message));
  page.on('request', (r) => {
    const u = r.url();
    if (r.resourceType() === 'image' && !u.startsWith(BASE_URL) && !u.startsWith('data:')) {
      externalImgReqs.push(u);
    }
  });

  await page.addInitScript((opposite) => {
    localStorage.setItem('ruhan-last-theme', opposite);
    document.addEventListener('securitypolicyviolation', (e) => {
      window.__cspEvents = window.__cspEvents || [];
      window.__cspEvents.push(`${e.violatedDirective} blocked ${e.blockedURI}`);
    });
  }, cfg.theme === 'light' ? 'dark' : 'light');

  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForSelector('.preloader', { state: 'detached', timeout: 7000 }).catch(() => {});
  await page.waitForTimeout(300);

  const actualTheme = await page.evaluate(() => document.documentElement.dataset.theme);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);

  await page.locator('#contact').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);

  const platformChecks = [];
  let lastBeforeOpenY = 0;

  for (const p of EXPECTED_PLATFORMS) {
    const trigger = page.locator(`.socials-entry__btn[aria-label="Open ${p.label} profile preview"]`);
    await trigger.scrollIntoViewIfNeeded();
    lastBeforeOpenY = await page.evaluate(() => Math.round(window.scrollY));
    await trigger.click();
    await page.waitForSelector('dialog.socials-dialog[open]', { timeout: 5000 });
    await page.waitForFunction(() => {
      const img = Array.from(document.querySelectorAll('.socials-screenshot')).find((el) => getComputedStyle(el).display !== 'none');
      return img && img.complete && img.naturalWidth > 0;
    }, { timeout: 5000 });
    await page.waitForTimeout(260);

    const check = await page.evaluate((expected) => {
      const link = document.querySelector('.socials-visit-btn');
      const closeBtn = document.querySelector('.socials-dialog__close');
      const dock = document.querySelector('.socials-phone__dock');
      const phone = document.querySelector('.socials-phone');
      const screen = document.querySelector('.socials-phone__screen');
      const vp = document.querySelector('.socials-phone__viewport');
      const img = Array.from(document.querySelectorAll('.socials-screenshot')).find((el) => getComputedStyle(el).display !== 'none');
      const pr = phone?.getBoundingClientRect();
      const sr = screen?.getBoundingClientRect();
      const ir = img?.getBoundingClientRect();
      const vpr = vp?.getBoundingClientRect();
      const dr = dock?.getBoundingClientRect();
      const cr = closeBtn?.getBoundingClientRect();
      const lr = link?.getBoundingClientRect();
      const ratio = pr && sr ? Number(((sr.width * sr.height) / (pr.width * pr.height)).toFixed(3)) : 0;
      const filter = img ? getComputedStyle(img).filter : '';
      const fullWidth = img && vp ? Math.abs(ir.width - vp.clientWidth) <= 2 : false;
      const topAligned = ir && vpr ? Math.abs(ir.top - vpr.top) <= 2 : false;
      const maxScroll = vp ? Math.max(0, vp.scrollHeight - vp.clientHeight) : 0;
      if (vp && maxScroll > 0) vp.scrollTop = Math.min(200, maxScroll);
      const scrolledTo = vp ? Math.round(vp.scrollTop) : 0;
      if (vp) vp.scrollTop = 0;

      return {
        href: link?.getAttribute('href'),
        hrefMatches: link?.getAttribute('href') === expected.url,
        target: link?.getAttribute('target'),
        rel: link?.getAttribute('rel'),
        visitLabel: link?.textContent?.trim() || '',
        imgComplete: Boolean(img?.complete && img?.naturalWidth > 0),
        naturalSize: img ? `${img.naturalWidth}x${img.naturalHeight}` : null,
        currentSrc: img?.currentSrc ? new URL(img.currentSrc).pathname : null,
        alt: img?.getAttribute('alt') || '',
        filter,
        grayscaleOk: filter.includes('grayscale(1)'),
        fullWidth,
        topAligned,
        canScroll: maxScroll > 0,
        scrolledTo,
        phoneW: pr ? Math.round(pr.width) : 0,
        phoneH: pr ? Math.round(pr.height) : 0,
        screenToBodyRatio: ratio,
        phoneFits: pr ? pr.top >= -1 && pr.bottom <= window.innerHeight + 1 : false,
        visitVisible: lr ? lr.top >= 0 && lr.bottom <= window.innerHeight + 1 && lr.height >= 44 : false,
        dockReachable: dr ? dr.bottom <= window.innerHeight + 1 : false,
        closeReachable: cr ? cr.top >= -1 && cr.right <= window.innerWidth + 1 && cr.width >= 44 && cr.height >= 44 : false,
      };
    }, p);

    await page.screenshot({ path: path.join(OUT_DIR, `socials-real-${cfg.name}-${p.id}.png`) });

    if (p.id === 'instagram') {
      await page.locator('.socials-dock-btn[aria-label="View Facebook preview"]').click();
      await page.waitForTimeout(150);
      const titleAfterDock = await page.locator('.socials-phone__title').textContent();
      await page.locator('.socials-phone__back').click();
      await page.waitForTimeout(150);
      const titleAfterBack1 = await page.locator('.socials-phone__title').textContent();
      await page.locator('.socials-phone__back').click();
      await page.waitForTimeout(150);
      const closedByBack = (await page.locator('dialog.socials-dialog[open]').count()) === 0;
      check.dockAndBack = { titleAfterDock, titleAfterBack1, closedByBack };
    } else if (p.id === 'facebook') {
      await page.locator('.socials-dialog__close').click();
      await page.waitForTimeout(150);
      check.closedByX = (await page.locator('dialog.socials-dialog[open]').count()) === 0;
    } else if (p.id === 'youtube') {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(150);
      check.closedByEscape = (await page.locator('dialog.socials-dialog[open]').count()) === 0;
    }

    platformChecks.push({ id: p.id, ...check });
  }

  await page.waitForTimeout(150);
  const restored = await page.evaluate((beforeY) => ({
    scrollDelta: Math.abs(Math.round(window.scrollY) - beforeY),
    focusLabel: document.activeElement?.getAttribute('aria-label') || null,
  }), lastBeforeOpenY);

  const domCsp = await page.evaluate(() => window.__cspEvents || []);
  cspEvents.push(...domCsp);
  await ctx.close();

  return {
    name: cfg.name,
    actualTheme,
    overflow,
    platformChecks,
    restored,
    externalImgReqs: externalImgReqs.length,
    consoleErrors,
    pageErrors,
    cspEvents,
  };
}

let workerProc = null;
let browser = null;

try {
  const alreadyUp = await waitWorkerReady(BASE_URL);
  if (!alreadyUp) {
    workerProc = spawn(
      'npx.cmd',
      ['--no-install', 'wrangler', 'dev', '--port', String(PORT), '--local', '--show-interactive-dev-session=false'],
      { stdio: 'ignore', shell: true },
    );
    const ready = await waitWorkerReady(BASE_URL);
    if (!ready) throw new Error('dev:worker did not start on port ' + PORT);
  }

  browser = await chromium.launch({
    headless: true,
    args: ['--autoplay-policy=user-gesture-required'],
  });

  const results = [];
  for (const cfg of CASES) {
    results.push(await runCase(browser, cfg));
  }
  console.log(JSON.stringify(results, null, 2));
} finally {
  if (browser) await browser.close();
  if (workerProc?.pid) {
    spawn('taskkill', ['/PID', String(workerProc.pid), '/T', '/F'], { shell: true, stdio: 'ignore' });
  }
  setTimeout(() => process.exit(0), 250);
}
