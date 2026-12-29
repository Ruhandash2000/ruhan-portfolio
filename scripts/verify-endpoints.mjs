/* Verifies security headers on / and media, CSP rules, and 206/416 byte-range responses for every dist media file */
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = (process.argv[2] || 'http://127.0.0.1:8787').replace(/\/$/, '');
const DIST_DIR = path.join(process.cwd(), 'dist');

function assert(cond, msg) {
  if (!cond) throw new Error(`[verify-endpoints] ${msg}`);
}

function collectMediaUrls(dirPath, urlPrefix, out) {
  if (!fs.existsSync(dirPath)) return;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    const urlPath = `${urlPrefix}/${entry.name}`;
    if (entry.isDirectory()) {
      collectMediaUrls(full, urlPath, out);
    } else if (entry.isFile()) {
      out.push({
        encodedPath: urlPath.split('/').map((seg) => (seg ? encodeURIComponent(seg) : '')).join('/'),
        size: fs.statSync(full).size,
      });
    }
  }
}

async function main() {
  // 1. Verify / security headers & CSP
  const rootRes = await fetch(`${BASE_URL}/`);
  assert(rootRes.status === 200, `Expected 200 on /, got ${rootRes.status}`);

  const csp = rootRes.headers.get('content-security-policy') || '';
  assert(csp.length > 0, 'Missing Content-Security-Policy on /');
  assert(!csp.includes('unsafe-inline') && !csp.includes('unsafe-eval'), `Forbidden CSP keyword found: ${csp}`);
  assert(rootRes.headers.get('strict-transport-security')?.includes('max-age=31536000'), 'Missing HSTS on /');
  assert(rootRes.headers.get('x-content-type-options') === 'nosniff', 'Missing nosniff on /');
  assert(rootRes.headers.get('x-frame-options') === 'DENY', 'Missing X-Frame-Options: DENY on /');
  assert(Boolean(rootRes.headers.get('referrer-policy')), 'Missing Referrer-Policy on /');
  assert(Boolean(rootRes.headers.get('permissions-policy')), 'Missing Permissions-Policy on /');
  assert(rootRes.headers.get('cross-origin-opener-policy') === 'same-origin', 'Missing COOP on /');

  // 2. Verify every MP4 and audio file in dist/videos & dist/Music
  const mediaFiles = [];
  collectMediaUrls(path.join(DIST_DIR, 'videos'), '/videos', mediaFiles);
  collectMediaUrls(path.join(DIST_DIR, 'Music'), '/Music', mediaFiles);
  assert(mediaFiles.length > 0, 'No media files found in dist/videos or dist/Music');

  for (const item of mediaFiles) {
    const url = `${BASE_URL}${item.encodedPath}`;

    // Range bytes=0-1 -> 206 with exact 2 bytes + Worker security headers
    const r206 = await fetch(url, { headers: { Range: 'bytes=0-1' } });
    assert(r206.status === 206, `Expected 206 for ${item.encodedPath}, got ${r206.status}`);
    assert(r206.headers.get('x-content-type-options') === 'nosniff', `Missing nosniff on ${item.encodedPath}`);
    assert(r206.headers.get('strict-transport-security')?.includes('max-age=31536000'), `Missing HSTS on ${item.encodedPath}`);
    assert(Boolean(r206.headers.get('cache-control')), `Missing Cache-Control on ${item.encodedPath}`);
    assert(r206.headers.get('accept-ranges') === 'bytes', `Missing Accept-Ranges: bytes on ${item.encodedPath}`);
    assert(
      r206.headers.get('content-range') === `bytes 0-1/${item.size}`,
      `Bad Content-Range for ${item.encodedPath}: ${r206.headers.get('content-range')}`,
    );
    const bytes = new Uint8Array(await r206.arrayBuffer());
    assert(bytes.byteLength === 2, `Expected 2 bytes for ${item.encodedPath}, got ${bytes.byteLength}`);

    // Out-of-range -> 416
    const r416 = await fetch(url, { headers: { Range: `bytes=${item.size + 100}-` } });
    assert(r416.status === 416, `Expected 416 for ${item.encodedPath}, got ${r416.status}`);
    assert(
      r416.headers.get('content-range') === `bytes */${item.size}`,
      `Bad 416 Content-Range for ${item.encodedPath}`,
    );
  }

  console.log(`[verify-endpoints] Verified / headers + 206/416 ranges for ${mediaFiles.length} media files at ${BASE_URL}`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
