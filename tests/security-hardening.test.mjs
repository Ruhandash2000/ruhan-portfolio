import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { safeHttpsUrl, safeOwnerRepoUrl } from '../scripts/sync-github.mjs';

const ROOT = process.cwd();

function walkFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

function parseHeadersFile(text) {
  const blocks = {};
  let currentPath = null;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    if (!/^\s/.test(rawLine) && line.startsWith('/')) {
      currentPath = line;
      blocks[currentPath] = {};
      continue;
    }
    if (currentPath && line.includes(':')) {
      const idx = line.indexOf(':');
      const name = line.slice(0, idx).trim().toLowerCase();
      const value = line.slice(idx + 1).trim();
      blocks[currentPath][name] = value;
    }
  }
  return blocks;
}

test('1. Production dist/ has no source maps, local paths, test hooks, or secrets', () => {
  const distDir = path.join(ROOT, 'dist');
  assert.ok(fs.existsSync(distDir), 'dist/ must exist (run npm run build first)');

  const files = walkFiles(distDir);
  assert.ok(files.length > 0, 'dist/ must contain built files');

  const mapFiles = files.filter((f) => f.endsWith('.map'));
  assert.deepEqual(mapFiles, [], `Unexpected source maps: ${mapFiles.join(', ')}`);

  const textExts = new Set(['.js', '.css', '.html', '.json', '.xml', '.txt', '.svg', '.mjs']);
  const forbiddenPatterns = [
    { name: 'sourceMappingURL', re: /sourceMappingURL=/i },
    { name: 'Windows user path', re: /[A-Za-z]:\\Users\\/i },
    { name: 'Windows forward user path', re: /[A-Za-z]:\/Users\//i },
    { name: 'macOS user path', re: /\/Users\/[a-z0-9._-]+\//i },
    { name: 'file URI', re: /file:\/\/\//i },
    { name: 'fixture hook', re: /__GITHUB_SYNC_FIXTURE__/ },
    { name: 'audio probe hook', re: /__audioProbe/ },
    { name: 'GitHub token', re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/ },
    { name: 'GitHub fine-grained token', re: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
    { name: 'AWS access key', re: /\bAKIA[0-9A-Z]{16}\b/ },
    { name: 'private key block', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  ];

  const findings = [];
  for (const file of files) {
    if (!textExts.has(path.extname(file).toLowerCase())) continue;
    const content = fs.readFileSync(file, 'utf8');
    for (const rule of forbiddenPatterns) {
      if (rule.re.test(content)) {
        findings.push(`${rule.name} in ${path.relative(ROOT, file)}`);
      }
    }
  }
  assert.deepEqual(findings, [], `Forbidden build artifacts found:\n${findings.join('\n')}`);
});

test('2. theme-init.js handles corrupt, oversized, wrong-type, and throwing localStorage safely', () => {
  const scriptPath = path.join(ROOT, 'public', 'theme-init.js');
  const source = fs.readFileSync(scriptPath, 'utf8');

  const cases = [
    { name: 'corrupt JSON', getItem: () => '{bad json' },
    { name: 'oversized value', getItem: () => 'x'.repeat(100_000) },
    { name: 'wrong type number', getItem: () => 12345 },
    { name: 'wrong type object', getItem: () => ({ theme: 'dark' }) },
    { name: 'throwing getItem', getItem: () => { throw new Error('SecurityError'); } },
    { name: 'valid light', getItem: () => 'light', expected: 'light' },
    { name: 'valid dark', getItem: () => 'dark', expected: 'dark' },
  ];

  for (const tc of cases) {
    const dataset = {};
    const sandbox = {
      localStorage: {
        getItem: tc.getItem,
        setItem: () => {
          if (tc.name === 'throwing getItem') throw new Error('QuotaExceeded');
        },
      },
      document: {
        documentElement: { dataset },
        querySelector: () => null,
        createElement: () => ({ setAttribute() {} }),
        head: { appendChild() {} },
      },
    };
    assert.doesNotThrow(() => vm.runInNewContext(source, sandbox), `Failed on ${tc.name}`);
    if (tc.expected === 'light') {
      assert.equal(dataset.theme, 'dark');
    } else {
      assert.ok(dataset.theme === 'light' || dataset.theme === 'dark', `Invalid theme for ${tc.name}: ${dataset.theme}`);
    }
  }
});

test('3. Synced URL helpers reject unsafe schemes, credentials, and foreign repos', () => {
  assert.equal(safeHttpsUrl('https://example.com/demo'), 'https://example.com/demo');
  assert.equal(safeHttpsUrl('http://example.com/demo'), null);
  assert.equal(safeHttpsUrl('javascript:alert(1)'), null);
  assert.equal(safeHttpsUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(safeHttpsUrl('https://user:pass@example.com/'), null);

  assert.equal(
    safeOwnerRepoUrl('https://github.com/Ruhandash2000/signature-verification'),
    'https://github.com/Ruhandash2000/signature-verification',
  );
  assert.equal(safeOwnerRepoUrl('https://github.com/other/repo'), null);
  assert.equal(safeOwnerRepoUrl('https://github.com/Ruhandash2000/..'), null);
  assert.equal(safeOwnerRepoUrl('https://github.com/Ruhandash2000/repo/sub'), null);
  assert.equal(safeOwnerRepoUrl('https://evil.com/Ruhandash2000/repo'), null);
  assert.equal(safeOwnerRepoUrl('https://github.com/Ruhandash2000/repo?tab=readme'), null);

  // Also confirm src/data/githubSync.js enforces strict URL parsing (no startsWith shortcut)
  const clientSyncSrc = fs.readFileSync(path.join(ROOT, 'src', 'data', 'githubSync.js'), 'utf8');
  assert.match(clientSyncSrc, /new URL\(trimmed\)/);
  assert.match(clientSyncSrc, /parsed\.username \|\| parsed\.password/);
  assert.match(clientSyncSrc, /href:\s*safeOwnerRepoUrl\(raw\.href\)/);
  assert.match(clientSyncSrc, /liveUrl:\s*safeHttpsUrl\(raw\.liveUrl\)/);
});

test('4. public/.well-known/security.txt has valid Contact, Canonical, and Expires < 1 year', () => {
  const filePath = path.join(ROOT, 'public', '.well-known', 'security.txt');
  assert.ok(fs.existsSync(filePath), 'public/.well-known/security.txt must exist');
  const text = fs.readFileSync(filePath, 'utf8');

  assert.match(
    text,
    /^Contact:\s+https:\/\/github\.com\/Ruhandash2000\/ruhan-portfolio\/security\/advisories\/new\s*$/m,
  );
  assert.match(
    text,
    /^Canonical:\s+https:\/\/ruhan-portfolio\.sp2khb\.workers\.dev\/\.well-known\/security\.txt\s*$/m,
  );

  const expiresMatch = /^Expires:\s+(\S+)\s*$/m.exec(text);
  assert.ok(expiresMatch, 'security.txt must include Expires');
  const expiresMs = Date.parse(expiresMatch[1]);
  assert.ok(Number.isFinite(expiresMs), 'Expires must be a valid ISO timestamp');

  const nowMs = Date.now();
  const oneYearMs = 365 * 24 * 60 * 60 * 1000;
  assert.ok(expiresMs > nowMs, 'Expires must be in the future');
  assert.ok(expiresMs - nowMs <= oneYearMs, 'Expires must be less than one year ahead');
});

test('5. public/_headers defines all required security and cache headers without unsafe CSP', () => {
  const headersPath = path.join(ROOT, 'public', '_headers');
  assert.ok(fs.existsSync(headersPath), 'public/_headers must exist');
  const parsed = parseHeadersFile(fs.readFileSync(headersPath, 'utf8'));

  const rootHeaders = parsed['/*'];
  assert.ok(rootHeaders, '/* block missing in public/_headers');

  const csp = rootHeaders['content-security-policy'];
  assert.ok(csp, 'Content-Security-Policy missing');
  assert.ok(!csp.includes("'unsafe-inline'"), "CSP must not contain 'unsafe-inline'");
  assert.ok(!csp.includes("'unsafe-eval'"), "CSP must not contain 'unsafe-eval'");
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /script-src 'self'/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /upgrade-insecure-requests/);

  assert.equal(rootHeaders['strict-transport-security'], 'max-age=31536000; includeSubDomains');
  assert.equal(rootHeaders['x-content-type-options'], 'nosniff');
  assert.equal(rootHeaders['x-frame-options'], 'DENY');
  assert.equal(rootHeaders['referrer-policy'], 'strict-origin-when-cross-origin');
  assert.ok(rootHeaders['permissions-policy'], 'Permissions-Policy missing');
  assert.equal(rootHeaders['cross-origin-opener-policy'], 'same-origin');

  const assetsHeaders = parsed['/assets/*'];
  assert.ok(assetsHeaders, '/assets/* block missing in public/_headers');
  assert.equal(assetsHeaders['cache-control'], 'public, max-age=31536000, immutable');
});
