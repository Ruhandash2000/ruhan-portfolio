import test from 'node:test';
import assert from 'node:assert/strict';
import { createMediaHandler } from './index.js';

function makeMockEnv(files, { omitContentLength = true } = {}) {
  return {
    ASSETS: {
      async fetch(request) {
        const url = new URL(request.url);
        const decoded = decodeURIComponent(url.pathname);
        const entry = files[decoded];
        if (!entry) {
          return new Response('Not Found', { status: 404 });
        }

        const headers = new Headers({
          'Content-Type': entry.contentType,
          ETag: entry.etag,
          'Last-Modified': entry.lastModified,
        });
        if (!omitContentLength) {
          headers.set('Content-Length', String(entry.data.byteLength));
        }

        if (request.method === 'HEAD') {
          return new Response(null, { status: 200, headers });
        }

        const stream = new ReadableStream({
          start(controller) {
            // Emit in small 3-byte chunks to verify streaming slice logic
            for (let i = 0; i < entry.data.byteLength; i += 3) {
              controller.enqueue(entry.data.subarray(i, i + 3));
            }
            controller.close();
          },
        });
        return new Response(stream, { status: 200, headers });
      },
    },
  };
}

const SAMPLE_BYTES = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
const TEST_FILES = {
  '/videos/demo.mp4': {
    data: SAMPLE_BYTES,
    contentType: 'video/mp4',
    etag: '"vid-1"',
    lastModified: 'Sun, 27 Dec 2026 10:00:00 GMT',
  },
  '/Music/Louie Zong - Ghost Duet.m4a': {
    data: SAMPLE_BYTES,
    contentType: 'audio/mp4',
    etag: '"aud-1"',
    lastModified: 'Sun, 27 Dec 2026 10:00:00 GMT',
  },
};

const SIZES = {
  '/videos/demo.mp4': SAMPLE_BYTES.byteLength,
  '/Music/Louie Zong - Ghost Duet.m4a': SAMPLE_BYTES.byteLength,
};

const worker = createMediaHandler(SIZES);

function assertSecurityHeaders(res, expectedCacheControl) {
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('strict-transport-security'), 'max-age=31536000; includeSubDomains');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal(res.headers.get('content-security-policy'), "default-src 'none'; frame-ancestors 'none'");
  assert.equal(res.headers.get('cross-origin-resource-policy'), 'same-origin');
  assert.equal(res.headers.get('cache-control'), expectedCacheControl);
}

test('GET full video returns 200 with security headers and Accept-Ranges', async () => {
  const env = makeMockEnv(TEST_FILES);
  const res = await worker.fetch(new Request('https://example.com/videos/demo.mp4'), env);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('accept-ranges'), 'bytes');
  assert.equal(res.headers.get('content-length'), '10');
  assertSecurityHeaders(res, 'public, max-age=86400');
  assert.deepEqual(new Uint8Array(await res.arrayBuffer()), SAMPLE_BYTES);
});

test('GET bytes=0-1 returns 206 with exact 2 bytes and Content-Range', async () => {
  const env = makeMockEnv(TEST_FILES);
  const res = await worker.fetch(
    new Request('https://example.com/videos/demo.mp4', { headers: { Range: 'bytes=0-1' } }),
    env,
  );
  assert.equal(res.status, 206);
  assert.equal(res.headers.get('content-range'), 'bytes 0-1/10');
  assert.equal(res.headers.get('content-length'), '2');
  assert.equal(res.headers.get('accept-ranges'), 'bytes');
  assertSecurityHeaders(res, 'public, max-age=86400');
  assert.deepEqual(new Uint8Array(await res.arrayBuffer()), new Uint8Array([0, 1]));
});

test('GET open-ended range bytes=6- on URL-encoded filename returns 206', async () => {
  const env = makeMockEnv(TEST_FILES);
  const res = await worker.fetch(
    new Request('https://example.com/Music/Louie%20Zong%20-%20Ghost%20Duet.m4a', {
      headers: { Range: 'bytes=6-' },
    }),
    env,
  );
  assert.equal(res.status, 206);
  assert.equal(res.headers.get('content-range'), 'bytes 6-9/10');
  assert.equal(res.headers.get('content-length'), '4');
  assert.deepEqual(new Uint8Array(await res.arrayBuffer()), new Uint8Array([6, 7, 8, 9]));
});

test('GET suffix range bytes=-3 returns last 3 bytes', async () => {
  const env = makeMockEnv(TEST_FILES);
  const res = await worker.fetch(
    new Request('https://example.com/videos/demo.mp4', { headers: { Range: 'bytes=-3' } }),
    env,
  );
  assert.equal(res.status, 206);
  assert.equal(res.headers.get('content-range'), 'bytes 7-9/10');
  assert.equal(res.headers.get('content-length'), '3');
  assert.deepEqual(new Uint8Array(await res.arrayBuffer()), new Uint8Array([7, 8, 9]));
});

test('HEAD with Range returns 206 and empty body', async () => {
  const env = makeMockEnv(TEST_FILES);
  const res = await worker.fetch(
    new Request('https://example.com/videos/demo.mp4', {
      method: 'HEAD',
      headers: { Range: 'bytes=2-5' },
    }),
    env,
  );
  assert.equal(res.status, 206);
  assert.equal(res.headers.get('content-range'), 'bytes 2-5/10');
  assert.equal(res.headers.get('content-length'), '4');
  assert.equal((await res.arrayBuffer()).byteLength, 0);
});

test('Unsatisfiable ranges return 416 with Content-Range bytes */N and no-store', async () => {
  const env = makeMockEnv(TEST_FILES);
  for (const range of ['bytes=10-12', 'bytes=5-2', 'bytes=-0', 'bytes=0-1,2-3']) {
    const res = await worker.fetch(
      new Request('https://example.com/videos/demo.mp4', { headers: { Range: range } }),
      env,
    );
    assert.equal(res.status, 416, `Expected 416 for ${range}`);
    assert.equal(res.headers.get('content-range'), 'bytes */10');
    assertSecurityHeaders(res, 'no-store');
  }
});

test('If-Range matching ETag returns 206; mismatching ETag returns 200 full body', async () => {
  const env = makeMockEnv(TEST_FILES);
  const matchRes = await worker.fetch(
    new Request('https://example.com/videos/demo.mp4', {
      headers: { Range: 'bytes=0-1', 'If-Range': '"vid-1"' },
    }),
    env,
  );
  assert.equal(matchRes.status, 206);
  assert.equal(matchRes.headers.get('content-length'), '2');

  const mismatchRes = await worker.fetch(
    new Request('https://example.com/videos/demo.mp4', {
      headers: { Range: 'bytes=0-1', 'If-Range': '"other"' },
    }),
    env,
  );
  assert.equal(mismatchRes.status, 200);
  assert.equal(mismatchRes.headers.get('content-length'), '10');
  assert.deepEqual(new Uint8Array(await mismatchRes.arrayBuffer()), SAMPLE_BYTES);
});

test('Unsupported HTTP methods return 405 with Allow: GET, HEAD and no-store', async () => {
  const env = makeMockEnv(TEST_FILES);
  const res = await worker.fetch(
    new Request('https://example.com/videos/demo.mp4', { method: 'POST' }),
    env,
  );
  assert.equal(res.status, 405);
  assert.equal(res.headers.get('allow'), 'GET, HEAD');
  assertSecurityHeaders(res, 'no-store');
});

test('404 and 400 error responses include security headers and Cache-Control: no-store', async () => {
  const env = makeMockEnv(TEST_FILES);
  const notFoundRes = await worker.fetch(new Request('https://example.com/videos/missing.mp4'), env);
  assert.equal(notFoundRes.status, 404);
  assertSecurityHeaders(notFoundRes, 'no-store');

  const badReqRes = await worker.fetch(new Request('https://example.com/videos/%E0%A4%A'), env);
  assert.equal(badReqRes.status, 400);
  assertSecurityHeaders(badReqRes, 'no-store');
});

test('206 uses FixedLengthStream when available on globalThis', async () => {
  const original = globalThis.FixedLengthStream;
  const seenLengths = [];
  globalThis.FixedLengthStream = class MockFixedLengthStream extends TransformStream {
    constructor(len) {
      super();
      seenLengths.push(len);
    }
  };
  try {
    const env = makeMockEnv(TEST_FILES);
    const res = await worker.fetch(
      new Request('https://example.com/videos/demo.mp4', { headers: { Range: 'bytes=2-5' } }),
      env,
    );
    assert.equal(res.status, 206);
    assert.equal(res.headers.get('content-length'), '4');
    assert.deepEqual(seenLengths, [4]);
    assert.deepEqual(new Uint8Array(await res.arrayBuffer()), new Uint8Array([2, 3, 4, 5]));
  } finally {
    if (original === undefined) {
      delete globalThis.FixedLengthStream;
    } else {
      globalThis.FixedLengthStream = original;
    }
  }
});
