/* Weekly YouTube RSS sync script — fetches public Atom feed and caches local thumbnails */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CHANNEL_HANDLE = '@ruhandashdibya2163';
const CHANNEL_URL = `https://www.youtube.com/${CHANNEL_HANDLE}`;
const MAX_VIDEOS = 6;
const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const CHANNEL_ID_RE = /^UC[A-Za-z0-9_-]{20,}$/;

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT_JSON = path.join(ROOT_DIR, 'src', 'data', 'youtube-sync.json');
const THUMB_DIR = path.join(ROOT_DIR, 'public', 'images', 'socials');

function decodeXmlEntities(text) {
  return String(text ?? '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(Number(num)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)));
}

export function safeYouTubeVideoUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password) return null;
  if (parsed.hostname !== 'www.youtube.com' && parsed.hostname !== 'youtube.com') return null;
  if (parsed.pathname !== '/watch') return null;
  const v = parsed.searchParams.get('v');
  if (!v || !VIDEO_ID_RE.test(v)) return null;
  return `https://www.youtube.com/watch?v=${v}`;
}

export function extractChannelId(html) {
  if (typeof html !== 'string' || !html) return null;
  const patterns = [
    /"externalId"\s*:\s*"(UC[A-Za-z0-9_-]{20,})"/,
    /"channelId"\s*:\s*"(UC[A-Za-z0-9_-]{20,})"/,
    /channel_id=(UC[A-Za-z0-9_-]{20,})/,
    /\/channel\/(UC[A-Za-z0-9_-]{20,})/,
  ];
  for (const re of patterns) {
    const match = html.match(re);
    if (match && CHANNEL_ID_RE.test(match[1])) {
      return match[1];
    }
  }
  return null;
}

export function parseYouTubeAtomFeed(xml, maxItems = MAX_VIDEOS) {
  if (typeof xml !== 'string' || !xml) return [];
  const entries = [];
  const entryRe = /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi;
  let match;
  while ((match = entryRe.exec(xml)) !== null && entries.length < maxItems) {
    const block = match[1];
    const idMatch = block.match(/<yt:videoId>\s*([^<\s]+)\s*<\/yt:videoId>/i);
    const id = idMatch ? idMatch[1].trim() : '';
    if (!VIDEO_ID_RE.test(id)) continue;

    const titleMatch = block.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
    const rawTitle = titleMatch ? decodeXmlEntities(titleMatch[1].trim()) : '';
    const title = rawTitle.replace(/\s+/g, ' ').slice(0, 140);
    if (!title) continue;

    const pubMatch = block.match(/<published>\s*([^<\s]+)\s*<\/published>/i);
    const rawPublished = pubMatch ? pubMatch[1].trim() : '';
    const parsedDate = rawPublished ? Date.parse(rawPublished) : NaN;
    const published = Number.isFinite(parsedDate) ? new Date(parsedDate).toISOString() : null;

    const linkMatch = block.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*>/i);
    const candidateUrl = linkMatch ? decodeXmlEntities(linkMatch[1]) : `https://www.youtube.com/watch?v=${id}`;
    const url = safeYouTubeVideoUrl(candidateUrl) || `https://www.youtube.com/watch?v=${id}`;

    entries.push({
      id,
      title,
      published,
      url,
      thumbnail: null,
    });
  }
  return entries;
}

async function fetchText(url, label) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; ruhan-portfolio-sync/1.0)',
      'Accept-Language': 'en-US,en;q=0.9',
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${label}: HTTP ${res.status}`);
  }
  return res.text();
}

async function downloadThumbnail(videoId) {
  if (!VIDEO_ID_RE.test(videoId)) return null;
  const thumbUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  try {
    const res = await fetch(thumbUrl, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length === 0) return null;
    await fs.mkdir(THUMB_DIR, { recursive: true });
    const filePath = path.join(THUMB_DIR, `yt-${videoId}.jpg`);
    await fs.writeFile(filePath, buf);
    return `/images/socials/yt-${videoId}.jpg`;
  } catch {
    return null;
  }
}

async function writeJsonAtomic(targetPath, data) {
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  const tmpPath = `${targetPath}.tmp`;
  await fs.writeFile(tmpPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  await fs.rename(tmpPath, targetPath);
}

async function main() {
  let channelId = process.env.YOUTUBE_CHANNEL_ID?.trim() || '';
  if (channelId && !CHANNEL_ID_RE.test(channelId)) {
    throw new Error('YOUTUBE_CHANNEL_ID is not a valid UC... channel ID.');
  }

  if (!channelId) {
    const html = await fetchText(CHANNEL_URL, 'YouTube channel page');
    channelId = extractChannelId(html) || '';
    if (!channelId) {
      throw new Error(`Could not extract channelId from ${CHANNEL_URL}`);
    }
  }

  const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
  const xml = await fetchText(feedUrl, 'YouTube Atom feed');
  const parsedVideos = parseYouTubeAtomFeed(xml, MAX_VIDEOS);

  const videos = [];
  for (const video of parsedVideos) {
    const thumbnail = await downloadThumbnail(video.id);
    videos.push({ ...video, thumbnail });
  }

  const payload = {
    channelHandle: CHANNEL_HANDLE,
    channelUrl: CHANNEL_URL,
    channelId,
    syncedAt: new Date().toISOString(),
    videos,
  };

  await writeJsonAtomic(OUTPUT_JSON, payload);
  console.log(`Synced ${videos.length} YouTube video(s) for ${CHANNEL_HANDLE} (${channelId}).`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(`YouTube sync failed: ${err.message}`);
    process.exit(1);
  });
}
