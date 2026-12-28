import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  fetchOptionalFileText,
  limitDescription,
  runSync,
  safeOwnerRepoUrl,
} from './sync-github.mjs';

test('safeOwnerRepoUrl allows only https://github.com/Ruhandash2000/<repo>', () => {
  assert.equal(
    safeOwnerRepoUrl('https://github.com/Ruhandash2000/signature-verification'),
    'https://github.com/Ruhandash2000/signature-verification',
  );
  assert.equal(safeOwnerRepoUrl('https://github.com/otheruser/repo'), null);
  assert.equal(safeOwnerRepoUrl('http://github.com/Ruhandash2000/repo'), null);
  assert.equal(safeOwnerRepoUrl('https://evil.com/Ruhandash2000/repo'), null);
  assert.equal(safeOwnerRepoUrl('https://github.com/Ruhandash2000/repo/extra'), null);
  assert.equal(safeOwnerRepoUrl('https://github.com/Ruhandash2000/..'), null);
  assert.equal(safeOwnerRepoUrl('javascript:alert(1)'), null);
});

test('limitDescription strips control chars, normalizes whitespace, and caps length', () => {
  assert.equal(limitDescription('  Hello\n\tworld\u0000!  '), 'Hello world !');
  const longText = 'A'.repeat(260);
  const limited = limitDescription(longText, 200);
  assert.equal(limited.length, 200);
  assert.ok(limited.endsWith('…'));
  assert.equal(limitDescription(null), '');
});

test('fetchOptionalFileText returns null on 404 and throws on 500/403', async () => {
  const res404 = await fetchOptionalFileText(
    'Ruhandash2000',
    'demo',
    'package.json',
    {},
    async () => new Response('Not Found', { status: 404 }),
  );
  assert.equal(res404, null);

  await assert.rejects(
    () =>
      fetchOptionalFileText(
        'Ruhandash2000',
        'demo',
        'package.json',
        {},
        async () => new Response('Server Error', { status: 500 }),
      ),
    /GitHub API 500/,
  );

  await assert.rejects(
    () =>
      fetchOptionalFileText(
        'Ruhandash2000',
        'demo',
        'requirements.txt',
        {},
        async () => new Response('Forbidden', { status: 403 }),
      ),
    /GitHub API 403/,
  );
});

test('runSync keeps previous JSON intact when API fails on non-404 status', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gh-sync-test-'));
  const outPath = path.join(tmpDir, 'github-sync.json');
  const previousContent = '{"syncedAt":"2026-01-01T00:00:00.000Z","projects":[]}\n';
  fs.writeFileSync(outPath, previousContent);

  const mockFetch = async (url) => {
    if (url.includes('/repos?')) {
      return new Response(
        JSON.stringify([
          {
            name: 'demo-app',
            fork: false,
            archived: false,
            topics: [],
            language: 'JavaScript',
            languages_url: 'https://api.github.com/repos/Ruhandash2000/demo-app/languages',
            html_url: 'https://github.com/Ruhandash2000/demo-app',
            homepage: 'https://example.com',
            description: 'Demo',
            pushed_at: '2026-12-01T00:00:00Z',
          },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (url.endsWith('/languages')) {
      return new Response(JSON.stringify({ JavaScript: 100 }), { status: 200 });
    }
    if (url.includes('contents/package.json')) {
      return new Response('Rate limited', { status: 403 });
    }
    return new Response('Not Found', { status: 404 });
  };

  try {
    await assert.rejects(() => runSync({ fetchImpl: mockFetch, outPath }), /GitHub API 403/);
    assert.equal(fs.readFileSync(outPath, 'utf8'), previousContent);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('runSync allows 404 missing manifests and sanitizes href & description', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gh-sync-ok-'));
  const outPath = path.join(tmpDir, 'github-sync.json');

  const mockFetch = async (url) => {
    if (url.includes('/repos?')) {
      return new Response(
        JSON.stringify([
          {
            name: 'safe-app',
            fork: false,
            archived: false,
            topics: [],
            language: 'Python',
            languages_url: 'https://api.github.com/repos/Ruhandash2000/safe-app/languages',
            html_url: 'https://github.com/attacker/safe-app',
            homepage: 'http://insecure.example.com',
            description: 'X'.repeat(250),
            pushed_at: '2026-12-01T00:00:00Z',
          },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (url.endsWith('/languages')) {
      return new Response(JSON.stringify({ Python: 100 }), { status: 200 });
    }
    return new Response('Not Found', { status: 404 });
  };

  try {
    await runSync({ fetchImpl: mockFetch, outPath });
    const saved = JSON.parse(fs.readFileSync(outPath, 'utf8'));
    assert.equal(saved.projects.length, 1);
    assert.equal(saved.projects[0].href, null);
    assert.equal(saved.projects[0].liveUrl, null);
    assert.equal(saved.projects[0].description.length, 200);
    assert.ok(saved.projects[0].description.endsWith('…'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
