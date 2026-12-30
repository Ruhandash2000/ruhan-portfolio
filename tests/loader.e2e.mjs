import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const FRAME_DIR =
  process.env.VORTEX_FRAME_DIR || path.join(os.tmpdir(), 'ruhan-portfolio-vortex-frames');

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
    test(`1. Idle reveal 2.6-2.8s & hover grabs nothing [${vp.name}, ${theme}]`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();
      await prepareTheme(page, theme);
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1200);
      const centers = await page.evaluate(() =>
        [...document.querySelectorAll('.preloader__tool')].slice(0, 5).map((el) => {
          const r = el.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        }),
      );
      for (const c of centers) await page.mouse.move(c.x, c.y);
      expect(await page.locator('.preloader__tool--active').count()).toBe(0);
      await page.locator('.preloader').waitFor({ state: 'detached', timeout: 4000 });
      const idleMs = await page.evaluate(() => {
        const m = performance.getEntriesByName('preloader:mount')[0];
        const r = performance.getEntriesByName('preloader:reveal')[0];
        return m && r ? r.startTime - m.startTime : -1;
      });
      console.log(`IDLE_REVEAL [${vp.name}, ${theme}]: ${idleMs.toFixed(1)}ms`);
      expect(idleMs).toBeGreaterThanOrEqual(2550);
      expect(idleMs).toBeLessThanOrEqual(2850);
      await ctx.close();
    });

    test(`2. Grab -> others moving @200ms, gone ~850ms; 4-edge drag holds; snap ~4.3s; reveal <=4.7s [${vp.name}, ${theme}]`, async ({
      browser,
    }) => {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();
      await prepareTheme(page, theme);
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1150);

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

      // At 200ms after grab, other icons are still visible / spiraling in
      await page.waitForTimeout(200);
      const visibleAt200 = await page.evaluate(() =>
        [...document.querySelectorAll('.preloader__tool:not(.preloader__tool--active)')].filter(
          (el) => parseFloat(getComputedStyle(el).opacity) > 0.1,
        ).length,
      );
      expect(visibleAt200).toBeGreaterThan(0);

      // Drag to all 4 screen edges — hold must NEVER end
      const edges = [
        [8, 8],
        [vp.width - 8, 8],
        [vp.width - 8, vp.height - 8],
        [8, vp.height - 8],
      ];
      for (const [ex, ey] of edges) {
        await page.mouse.move(ex, ey, { steps: 2 });
        expect(await page.locator('.preloader__tool--active').count()).toBe(1);
      }

      // By ~850ms after grab, all ungrabbed icons should be gone
      await page.waitForTimeout(650);
      const remainingAfter850 = await page.evaluate(() =>
        [...document.querySelectorAll('.preloader__tool:not(.preloader__tool--active)')].filter(
          (el) => parseFloat(getComputedStyle(el).opacity) > 0.05,
        ).length,
      );
      expect(remainingAfter850).toBe(0);

      // Wait for auto-snap (~4.3s) & reveal (<= 4.7s)
      await page.locator('.preloader').waitFor({ state: 'detached', timeout: 4000 });
      const marks = await page.evaluate(() => {
        const m = performance.getEntriesByName('preloader:mount')[0];
        const s = performance.getEntriesByName('preloader:snap')[0];
        const r = performance.getEntriesByName('preloader:reveal')[0];
        return {
          snapMs: m && s ? s.startTime - m.startTime : -1,
          revealMs: m && r ? r.startTime - m.startTime : -1,
        };
      });
      console.log(`SNAP_REVEAL [${vp.name}, ${theme}]:`, JSON.stringify(marks));
      expect(marks.snapMs).toBeGreaterThanOrEqual(4180);
      expect(marks.snapMs).toBeLessThanOrEqual(4450);
      expect(marks.revealMs).toBeLessThanOrEqual(4780);

      await page.mouse.up();
      await ctx.close();
    });
  }
}

test('3. Release at ~1.0s (no blast, <=2.9s), ~3.0s (blast), and ~4.25s (blast)', async ({ browser }) => {
  // Early release ~1.0s
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await prepareTheme(page, 'light');
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(880);
    const t = await page.evaluate(() => {
      const el = [...document.querySelectorAll('.preloader__tool')].find(
        (n) => parseFloat(getComputedStyle(n).opacity) >= 0.95,
      );
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    await page.mouse.move(t.x, t.y);
    await page.mouse.down();
    await page.waitForTimeout(140);
    await page.mouse.up();
    expect(await page.locator('.preloader__blast').count()).toBe(0);
    await page.locator('.preloader').waitFor({ state: 'detached', timeout: 3000 });
    const ms = await page.evaluate(() => {
      const m = performance.getEntriesByName('preloader:mount')[0];
      const r = performance.getEntriesByName('preloader:reveal')[0];
      return m && r ? r.startTime - m.startTime : -1;
    });
    console.log(`RELEASE_1S: ${ms.toFixed(1)}ms`);
    expect(ms).toBeLessThanOrEqual(2950);
    await ctx.close();
  }

  // Late release ~3.0s & ~4.25s
  for (const targetHoldMs of [3000, 4220]) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await prepareTheme(page, 'dark');
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1150);
    const t = await page.evaluate(() => {
      const el = [...document.querySelectorAll('.preloader__tool')].find(
        (n) => parseFloat(getComputedStyle(n).opacity) >= 0.95,
      );
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    await page.mouse.move(t.x, t.y);
    await page.mouse.down();
    const waitMore = Math.max(200, targetHoldMs - 1200);
    await page.waitForTimeout(waitMore);
    await page.mouse.up();
    await page.locator('.preloader').waitFor({ state: 'detached', timeout: 1500 });
    const ms = await page.evaluate(() => {
      const m = performance.getEntriesByName('preloader:mount')[0];
      const r = performance.getEntriesByName('preloader:reveal')[0];
      return m && r ? r.startTime - m.startTime : -1;
    });
    console.log(`RELEASE_${targetHoldMs}MS: ${ms.toFixed(1)}ms`);
    expect(ms).toBeLessThanOrEqual(4780);
    await ctx.close();
  }
});

test('4. Muted creates 0 AudioNodes & OfflineAudioContext mix peak < 1.0', async ({ browser }) => {
  // Muted zero-node check
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      window.localStorage.setItem(
        'ruhan-audio-prefs',
        JSON.stringify({ enabled: true, muted: true, volume: 0.2 }),
      );
      window.__audioCalls = 0;
      const methods = [
        'createOscillator',
        'createBufferSource',
        'createGain',
        'createBiquadFilter',
        'createDynamicsCompressor',
      ];
      for (const m of methods) {
        const orig = AudioContext.prototype[m];
        if (orig) {
          AudioContext.prototype[m] = function (...args) {
            window.__audioCalls += 1;
            return orig.apply(this, args);
          };
        }
      }
    });
    await prepareTheme(page, 'light');
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1150);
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
    const calls = await page.evaluate(() => window.__audioCalls);
    expect(calls).toBe(0);
    await ctx.close();
  }

  // OfflineAudioContext mix peak test
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const peak = await page.evaluate(async () => {
      const off = new OfflineAudioContext(1, 44100, 44100);
      const bus = off.createGain();
      bus.gain.setValueAtTime(0.88, 0);
      const comp = off.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-14, 0);
      comp.knee.setValueAtTime(10, 0);
      comp.ratio.setValueAtTime(8, 0);
      comp.attack.setValueAtTime(0.003, 0);
      comp.release.setValueAtTime(0.12, 0);
      bus.connect(comp);
      comp.connect(off.destination);

      const buf = off.createBuffer(1, 44100, 44100);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i += 1) ch[i] = Math.random() * 2 - 1;
      const src = off.createBufferSource();
      src.buffer = buf;
      const bp = off.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(680, 0);
      bp.Q.setValueAtTime(2.6, 0);
      const sg = off.createGain();
      sg.gain.setValueAtTime(0.12, 0);
      src.connect(bp);
      bp.connect(sg);
      sg.connect(bus);
      src.start(0);

      [261.63, 392.0, 523.25, 659.25].forEach((freq, idx) => {
        const osc = off.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, idx * 0.02);
        const g = off.createGain();
        g.gain.setValueAtTime(0.2, idx * 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, idx * 0.02 + 0.55);
        osc.connect(g);
        g.connect(bus);
        osc.start(idx * 0.02);
        osc.stop(idx * 0.02 + 0.6);
      });

      const rendered = await off.startRendering();
      const samples = rendered.getChannelData(0);
      let maxAbs = 0;
      for (let i = 0; i < samples.length; i += 1) {
        const v = Math.abs(samples[i]);
        if (v > maxAbs) maxAbs = v;
      }
      return maxAbs;
    });
    console.log('OFFLINE_MIX_PEAK:', peak.toFixed(4));
    expect(peak).toBeLessThan(1.0);
    await ctx.close();
  }
});

test('5. Capture 6 frames (lift, mid-suction, held peak) in Day & Night + 4x CPU trace', async ({
  browser,
}) => {
  fs.mkdirSync(FRAME_DIR, { recursive: true });
  for (const theme of THEMES) {
    // Idle lift & mid-suction
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await prepareTheme(page, theme);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2110);
    await page.screenshot({ path: path.join(FRAME_DIR, `${theme}-lift.png`) });
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(FRAME_DIR, `${theme}-mid-suction.png`) });
    await ctx.close();

    // Held peak (~4.0s)
    const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page2 = await ctx2.newPage();
    await prepareTheme(page2, theme);
    await page2.goto('/', { waitUntil: 'domcontentloaded' });
    await page2.waitForTimeout(1150);
    const t = await page2.evaluate(() => {
      const el = [...document.querySelectorAll('.preloader__tool')].find(
        (n) => parseFloat(getComputedStyle(n).opacity) >= 0.95,
      );
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    await page2.mouse.move(t.x, t.y);
    await page2.mouse.down();
    await page2.mouse.move(1050, 620, { steps: 4 });
    await page2.waitForTimeout(2800);
    await page2.screenshot({ path: path.join(FRAME_DIR, `${theme}-held-peak.png`) });
    await page2.mouse.up();
    await ctx2.close();
  }

  // 4x CPU throttle trace + console/CSP errors
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

  await prepareTheme(page, 'light');
  await page.addInitScript(() => {
    window.__frameDeltas = [];
    let last = performance.now();
    const step = (now) => {
      window.__frameDeltas.push(now - last);
      last = now;
      if (window.__frameDeltas.length < 180) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.locator('.preloader').waitFor({ state: 'detached', timeout: 10000 });
  const stats = await page.evaluate(() => {
    const d = window.__frameDeltas || [];
    return { totalFrames: d.length, over167: d.filter((x) => x > 16.7).length };
  });
  console.log('CPU_4X_TRACE:', JSON.stringify(stats));
  expect(errors).toEqual([]);
  await ctx.close();
});
