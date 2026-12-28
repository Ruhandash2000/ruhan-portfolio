import { ASSET_SIZES } from './asset-sizes.js';

const HSTS_VALUE = 'max-age=31536000; includeSubDomains';
const MEDIA_CACHE_CONTROL = 'public, max-age=86400';
const MEDIA_CSP = "default-src 'none'; frame-ancestors 'none'";

const MIME_BY_EXT = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.m4a': 'audio/mp4',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
};

function inferContentType(pathname, assetHeaders) {
  const upstream = assetHeaders?.get('content-type');
  if (upstream && upstream !== 'application/octet-stream') return upstream;
  const dot = pathname.lastIndexOf('.');
  if (dot !== -1) {
    const ext = pathname.slice(dot).toLowerCase();
    if (MIME_BY_EXT[ext]) return MIME_BY_EXT[ext];
  }
  return upstream || 'application/octet-stream';
}

function applySecurityHeaders(headers, cacheControl = MEDIA_CACHE_CONTROL) {
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Strict-Transport-Security', HSTS_VALUE);
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Content-Security-Policy', MEDIA_CSP);
  headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  if (cacheControl) {
    headers.set('Cache-Control', cacheControl);
  }
  return headers;
}

/**
 * Wrap a sliced ReadableStream with Cloudflare's FixedLengthStream so 206 responses
 * emit an explicit Content-Length instead of chunked transfer encoding.
 * Falls back to returning the ReadableStream directly in Node.js test environments.
 */
function wrapWithFixedLength(readable, expectedLength) {
  if (!readable) return null;
  if (typeof globalThis.FixedLengthStream === 'function') {
    const fixed = new globalThis.FixedLengthStream(expectedLength);
    readable.pipeTo(fixed.writable).catch(() => {});
    return fixed.readable;
  }
  return readable;
}

export function isMediaPath(pathname) {
  return pathname.startsWith('/videos/') || pathname.startsWith('/Music/');
}

/**
 * Parse a single HTTP byte range (`bytes=a-b`, `bytes=a-`, `bytes=-n`).
 * Returns `{ start, end }`, `{ unsatisfiable: true }`, or `null` if no valid bytes= unit.
 */
export function parseSingleByteRange(rangeHeader, totalSize) {
  if (!rangeHeader) return null;
  const trimmed = rangeHeader.trim();
  if (!trimmed.toLowerCase().startsWith('bytes=')) return null;
  const spec = trimmed.slice(6).trim();
  if (!spec || spec.includes(',')) return { unsatisfiable: true };

  const match = /^(\d*)-(\d*)$/.exec(spec);
  if (!match) return { unsatisfiable: true };

  const [, startStr, endStr] = match;
  if (!startStr && !endStr) return { unsatisfiable: true };
  if (totalSize <= 0) return { unsatisfiable: true };

  if (!startStr) {
    // Suffix byte range: bytes=-n
    const suffixLength = Number(endStr);
    if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) {
      return { unsatisfiable: true };
    }
    const start = Math.max(0, totalSize - suffixLength);
    const end = totalSize - 1;
    return { start, end };
  }

  const start = Number(startStr);
  if (!Number.isSafeInteger(start) || start < 0 || start >= totalSize) {
    return { unsatisfiable: true };
  }

  if (!endStr) {
    // Open-ended byte range: bytes=a-
    return { start, end: totalSize - 1 };
  }

  const rawEnd = Number(endStr);
  if (!Number.isSafeInteger(rawEnd) || rawEnd < start) {
    return { unsatisfiable: true };
  }

  return { start, end: Math.min(rawEnd, totalSize - 1) };
}

export function matchesIfRange(ifRangeHeader, assetHeaders) {
  if (!ifRangeHeader) return true;
  const candidate = ifRangeHeader.trim();
  if (!candidate) return true;

  if (candidate.startsWith('"') || candidate.startsWith('W/"')) {
    const etag = assetHeaders.get('etag');
    if (!etag) return false;
    const norm = (val) => val.replace(/^W\//, '').trim();
    return norm(candidate) === norm(etag);
  }

  const lastModified = assetHeaders.get('last-modified');
  if (!lastModified) return false;
  const reqTime = Date.parse(candidate);
  const resTime = Date.parse(lastModified);
  return Number.isFinite(reqTime) && Number.isFinite(resTime) && reqTime === resTime;
}

/**
 * Stream only `[start, end]` inclusive from `sourceStream` without buffering the whole file.
 */
export function createByteRangeStream(sourceStream, start, end) {
  const reader = sourceStream.getReader();
  let offset = 0;

  return new ReadableStream({
    async pull(controller) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          controller.close();
          return;
        }

        const chunkLen = value.byteLength;
        const chunkStart = offset;
        const chunkEnd = offset + chunkLen - 1;
        offset += chunkLen;

        if (chunkEnd < start) {
          continue;
        }

        const sliceStart = Math.max(0, start - chunkStart);
        const sliceEnd = Math.min(chunkLen, end - chunkStart + 1);
        if (sliceEnd > sliceStart) {
          controller.enqueue(value.subarray(sliceStart, sliceEnd));
        }

        if (chunkEnd >= end) {
          await reader.cancel();
          controller.close();
          return;
        }
        return;
      }
    },
    async cancel(reason) {
      await reader.cancel(reason);
    },
  });
}

export function createMediaHandler(assetSizes = ASSET_SIZES) {
  return {
    async fetch(request, env) {
      const url = new URL(request.url);
      if (!isMediaPath(url.pathname)) {
        return env.ASSETS.fetch(request);
      }

      if (request.method !== 'GET' && request.method !== 'HEAD') {
        const headers = applySecurityHeaders(new Headers({ Allow: 'GET, HEAD' }), 'no-store');
        return new Response('Method Not Allowed', { status: 405, headers });
      }

      let decodedPath;
      try {
        decodedPath = decodeURIComponent(url.pathname);
      } catch {
        const headers = applySecurityHeaders(new Headers(), 'no-store');
        return new Response('Bad Request', { status: 400, headers });
      }

      const rangeHeader = request.headers.get('range');
      const assetRequestMethod = request.method === 'HEAD' && !rangeHeader ? 'HEAD' : 'GET';
      const assetUrl = new URL(url.toString());
      const assetResponse = await env.ASSETS.fetch(
        new Request(assetUrl.toString(), { method: assetRequestMethod }),
      );

      if (!assetResponse.ok && assetResponse.status !== 304) {
        const headers = applySecurityHeaders(new Headers(assetResponse.headers), 'no-store');
        return new Response(assetResponse.body, {
          status: assetResponse.status,
          statusText: assetResponse.statusText,
          headers,
        });
      }

      const manifestSize = assetSizes[decodedPath];
      const headerSize = Number(assetResponse.headers.get('content-length'));
      const totalSize = Number.isFinite(manifestSize)
        ? manifestSize
        : Number.isFinite(headerSize) && headerSize >= 0
          ? headerSize
          : null;

      const contentType = inferContentType(decodedPath, assetResponse.headers);
      const baseHeaders = new Headers();
      baseHeaders.set('Content-Type', contentType);
      baseHeaders.set('Accept-Ranges', 'bytes');
      const etag = assetResponse.headers.get('etag');
      if (etag) baseHeaders.set('ETag', etag);
      const lastModified = assetResponse.headers.get('last-modified');
      if (lastModified) baseHeaders.set('Last-Modified', lastModified);
      applySecurityHeaders(baseHeaders, MEDIA_CACHE_CONTROL);

      const ifRangeHeader = request.headers.get('if-range');
      const shouldApplyRange = Boolean(rangeHeader) && matchesIfRange(ifRangeHeader, assetResponse.headers);

      if (shouldApplyRange && totalSize !== null) {
        const parsed = parseSingleByteRange(rangeHeader, totalSize);
        if (parsed?.unsatisfiable) {
          if (assetResponse.body) await assetResponse.body.cancel();
          baseHeaders.set('Cache-Control', 'no-store');
          baseHeaders.set('Content-Range', `bytes */${totalSize}`);
          baseHeaders.set('Content-Length', '0');
          return new Response(null, { status: 416, headers: baseHeaders });
        }

        if (parsed) {
          const { start, end } = parsed;
          const sliceLength = end - start + 1;
          baseHeaders.set('Content-Range', `bytes ${start}-${end}/${totalSize}`);
          baseHeaders.set('Content-Length', String(sliceLength));

          if (request.method === 'HEAD') {
            if (assetResponse.body) await assetResponse.body.cancel();
            return new Response(null, { status: 206, headers: baseHeaders });
          }

          const slicedBody = assetResponse.body
            ? wrapWithFixedLength(createByteRangeStream(assetResponse.body, start, end), sliceLength)
            : null;
          return new Response(slicedBody, { status: 206, headers: baseHeaders });
        }
      }

      if (totalSize !== null) {
        baseHeaders.set('Content-Length', String(totalSize));
      }

      if (request.method === 'HEAD') {
        if (assetResponse.body) await assetResponse.body.cancel();
        return new Response(null, { status: 200, headers: baseHeaders });
      }

      return new Response(assetResponse.body, { status: 200, headers: baseHeaders });
    },
  };
}

export default createMediaHandler();
