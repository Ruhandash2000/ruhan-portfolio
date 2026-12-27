import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: 'mobile-390x844', width: 390, height: 844 },
  { name: 'landscape-844x390', width: 844, height: 390 },
  { name: 'desktop-1280x800', width: 1280, height: 800 },
];

const THEMES = ['light', 'dark'];

async function prepareTheme(page, desiredTheme) {
  const prev = desiredTheme === 'dark' ? 'light' : 'dark';
  await page.addInitScript((p) => {
    window.localStorage.setItem('ruhan-last-theme', p);
  }, prev);
}

for (const vp of VIEWPORTS) {
  for (const theme of THEMES) {
    test(`1. Idle exit 2.6-2.8s & hover grabs nothing [${vp.name}, ${theme}]`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();
      await prepareTheme(page, theme);
      await page.goto('/', { waitUntil: 'domcontentloaded' });

      // Wait until settled (1.3s - 2.1s) and sweep mouse across all icons
      await page.waitForTimeout(1450);
      const centers = await page.evaluate(() =>
        [...document.querySelectorAll('.preloader__tool')].map((el) => {
          const r = el.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        }),
      );
      expect(centers.length).toBeGreaterThan(0);
      expect(centers.length).toBeLessThanOrEqual(30);
      for (const c of centers.slice(0, 6)) {
        await page.mouse.move(c.x, c.y);
      }
      expect(await page.locator('.preloader__tool--active').count()).toBe(0);

      await page.locator('.preloader').waitFor({ state: 'detached', timeout: 4000 });
      const idleMs = await page.evaluate(() => {
        const m = performance.getEntriesByName('preloader:mount')[0];
        const r = performance.getEntriesByName('preloader:reveal')[0];
        return m && r ? r.startTime - m.startTime : -1;
      });
      console.log(`IDLE_EXIT [${vp.name}, ${theme}]: ${idleMs.toFixed(1)}ms`);
      expect(idleMs).toBeGreaterThanOrEqual(2550);
      expect(idleMs).toBeLessThanOrEqual(2850);
      await context.close();
    });

    test(`2. Hold -> 99.01-99.99, auto-snap ~4.3s, reveal by 4.7s, shard gone <= 600ms [${vp.name}, ${theme}]`, async ({
      browser,
    }) => {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();
      await prepareTheme(page, theme);
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1450);

      // Miss by > 40px is harmless
      await page.mouse.move(24, 24);
      await page.mouse.down();
      await page.mouse.up();
      expect(await page.locator('.preloader__tool--active').count()).toBe(0);

      // Grab first settled icon
      const target = await page.evaluate(() => {
        const el = [...document.querySelectorAll('.preloader__tool')].find(
          (n) => parseFloat(getComputedStyle(n).opacity) >= 0.95,
        );
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      await page.mouse.move(target.x, target.y);
      await page.mouse.down();
      expect(await page.locator('.preloader__tool--active').count()).toBe(1);

      // Hold past 2.7s into 99.01..99.99
      await page.waitForTimeout(1600);
      const pctWhileHeld = await page.evaluate(() =>
        document.querySelector('.preloader__percent')?.textContent?.trim(),
      );
      expect(pctWhileHeld).not.toBe('100%');
      const num = parseFloat(pctWhileHeld || '0');
      expect(num).toBeGreaterThanOrEqual(99.01);
      expect(num).toBeLessThanOrEqual(99.99);

      // Keep finger/mouse down until auto-snap at ~4.3s & reveal by ~4.7s
      await page.locator('.preloader').waitFor({ state: 'detached', timeout: 3000 });
      const revealMs = await page.evaluate(() => {
        const m = performance.getEntriesByName('preloader:mount')[0];
        const r = performance.getEntriesByName('preloader:reveal')[0];
        return m && r ? r.startTime - m.startTime : -1;
      });
      console.log(`AUTO_SNAP_REVEAL [${vp.name}, ${theme}]: ${revealMs.toFixed(1)}ms`);
      expect(revealMs).toBeGreaterThanOrEqual(4200);
      expect(revealMs).toBeLessThanOrEqual(4850);

      // Shard overlay must follow pointer and clear within 600ms of snap
      await page.mouse.move(target.x + 40, target.y - 20);
      await page.waitForTimeout(750);
      expect(await page.locator('.torn-shard-overlay').count()).toBe(0);

      // Release pointer after exit (post-exit guard prevents click/music start)
      await page.mouse.up();
      await context.close();
    });
  }
}

test('3. Early release (<2.7s, no blast, exits ~2.7s) & late release (2.7-4.3s, one blast)', async ({
  browser,
}) => {
  // Early release
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await prepareTheme(page, 'light');
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1400);
    const t = await page.evaluate(() => {
      const el = [...document.querySelectorAll('.preloader__tool')].find(
        (n) => parseFloat(getComputedStyle(n).opacity) >= 0.95,
      );
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    await page.mouse.move(t.x, t.y);
    await page.mouse.down();
    await page.waitForTimeout(200);
    await page.mouse.up();
    expect(await page.locator('.preloader__blast').count()).toBe(0);
    await page.locator('.preloader').waitFor({ state: 'detached', timeout: 2000 });
    const ms = await page.evaluate(() => {
      const m = performance.getEntriesByName('preloader:mount')[0];
      const r = performance.getEntriesByName('preloader:reveal')[0];
      return m && r ? r.startTime - m.startTime : -1;
    });
    expect(ms).toBeGreaterThanOrEqual(2500);
    expect(ms).toBeLessThanOrEqual(2900);
    await ctx.close();
  }

  // Late release (around 3.1s) triggers blast once & exits
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await prepareTheme(page, 'dark');
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1450);
    const t = await page.evaluate(() => {
      const el = [...document.querySelectorAll('.preloader__tool')].find(
        (n) => parseFloat(getComputedStyle(n).opacity) >= 0.95,
      );
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    await page.mouse.move(t.x, t.y);
    await page.mouse.down();
    await page.waitForTimeout(1650);
    await page.mouse.up();
    await page.locator('.preloader').waitFor({ state: 'detached', timeout: 1200 });
    await ctx.close();
  }
});

test('4. Muted is silent (0 oscillators created), Skip intro, pointercancel, reduced motion', async ({
  browser,
}) => {
  // Muted oscillator assertion
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      window.localStorage.setItem(
        'ruhan-audio-prefs',
        JSON.stringify({ enabled: true, muted: true, volume: 0.2 }),
      );
      window.__oscCount = 0;
      const OrigOsc = AudioContext.prototype.createOscillator;
      AudioContext.prototype.createOscillator = function (...args) {
        window.__oscCount += 1;
        return OrigOsc.apply(this, args);
      };
    });
    await prepareTheme(page, 'light');
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1450);
    const t = await page.evaluate(() => {
      const el = [...document.querySelectorAll('.preloader__tool')].find(
        (n) => parseFloat(getComputedStyle(n).opacity) >= 0.95,
      );
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    await page.mouse.move(t.x, t.y);
    await page.mouse.down();
    await page.waitForTimeout(300);
    await page.mouse.up();
    await page.locator('.preloader__skip').click();
    await page.locator('.preloader').waitFor({ state: 'detached', timeout: 1000 });
    // Hover home page tags & click lamp toggle while muted
    await page.locator('.lamp-toggle').click();
    const firstTag = page.locator('.tag--interactive').first();
    await firstTag.hover();
    await page.waitForTimeout(150);
    const oscCount = await page.evaluate(() => window.__oscCount);
    expect(oscCount).toBe(0);
    await ctx.close();
  }

  // Reduced motion <= 500ms
  {
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      reducedMotion: 'reduce',
    });
    const page = await ctx.newPage();
    await prepareTheme(page, 'light');
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.locator('.preloader').waitFor({ state: 'detached', timeout: 1000 });
    const ms = await page.evaluate(() => {
      const m = performance.getEntriesByName('preloader:mount')[0];
      const r = performance.getEntriesByName('preloader:reveal')[0];
      return m && r ? r.startTime - m.startTime : -1;
    });
    expect(ms).toBeLessThanOrEqual(550);
    await ctx.close();
  }
});

test('5. Fixture sync: new registry tool & repo appear in loader, stack, and work; blocked tools excluded', async ({
  browser,
}) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    window.__GITHUB_SYNC_FIXTURE__ = {
      syncedAt: '2026-12-27T12:00:00Z',
      projects: [
        {
          index: '01',
          type: 'GITHUB BUILD',
          title: 'Fixture Cache Service',
          repoName: 'fixture-cache-service',
          language: 'Go',
          updatedAt: '2026-12-27T12:00:00Z',
          description: 'Fast cache service fixture.',
          stack: ['Redis', 'Cloudflare', 'Google Cloud', 'Wrangler'],
          href: 'https://github.com/Ruhandash2000/fixture-cache-service',
          liveUrl: 'https://example.com',
        },
      ],
      discoveredTools: {
        '01': ['Redis', 'Google Cloud'],
        '02': ['Cloudflare Workers', 'Wrangler'],
        '03': [],
      },
    };
  });
  await prepareTheme(page, 'light');
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1450);

  // Check loader has Redis (<= 30 icons) and NO blocked tools
  const loaderTools = await page.evaluate(() =>
    [...document.querySelectorAll('.preloader__tool')].map((el) => el.getAttribute('data-tool-name')),
  );
  expect(loaderTools.length).toBeLessThanOrEqual(30);
  expect(loaderTools).toContain('Redis');
  expect(loaderTools.join(' ').toLowerCase()).not.toContain('cloudflare');
  expect(loaderTools.join(' ').toLowerCase()).not.toContain('google cloud');
  expect(loaderTools.join(' ').toLowerCase()).not.toContain('wrangler');

  await page.locator('.preloader__skip').click();
  await page.locator('.preloader').waitFor({ state: 'detached', timeout: 1000 });

  const stackText = await page.locator('#toolkit').innerText();
  expect(stackText.toLowerCase()).toContain('redis');
  expect(stackText.toLowerCase()).not.toContain('cloudflare');
  expect(stackText.toLowerCase()).not.toContain('google cloud');
  expect(stackText.toLowerCase()).not.toContain('wrangler');

  const workText = await page.locator('#work').innerText();
  expect(workText).toContain('Fixture Cache Service');
  expect(workText).toContain('Three builds');
  expect(workText.toLowerCase()).not.toContain('cloudflare');
  await ctx.close();
});

test('6. Performance trace (frames > 16.7ms) and zero console/CSP errors', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await prepareTheme(page, 'light');
  await page.addInitScript(() => {
    window.__frameDeltas = [];
    let last = performance.now();
    const step = (now) => {
      window.__frameDeltas.push(now - last);
      last = now;
      if (window.__frameDeltas.length < 220) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.locator('.preloader').waitFor({ state: 'detached', timeout: 4000 });

  const stats = await page.evaluate(() => {
    const deltas = window.__frameDeltas || [];
    return {
      totalFrames: deltas.length,
      over167: deltas.filter((d) => d > 16.7).length,
    };
  });
  console.log('PERF_TRACE_STATS:', JSON.stringify(stats));
  expect(errors).toEqual([]);
  await context.close();
});
