/* Validates content/projects.json, enforces media guards, generates AVIF/WebP via sharp, and writes src/data/generatedProjects.js */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const PROJECTS_JSON_PATH = path.join(ROOT, 'content', 'projects.json');
const MEDIA_ROOT = path.join(ROOT, 'content', 'media');
const PUBLIC_VIDEOS_ROOT = path.join(ROOT, 'public', 'videos');
const PUBLIC_MUSIC_ROOT = path.join(ROOT, 'public', 'Music');
const OUT_IMAGES_ROOT = path.join(ROOT, 'public', 'images', 'projects');
const OUT_MODULE_PATH = path.join(ROOT, 'src', 'data', 'generatedProjects.js');

const MAX_ASSET_BYTES = 20 * 1024 * 1024; // 20 MiB guard (Cloudflare Workers asset limit is 25 MiB)
const SLUG_RE = /^[a-z0-9-]+$/;
const ALLOWED_FIELDS = new Set([
  'slug',
  'order',
  'type',
  'title',
  'description',
  'note',
  'stack',
  'repo',
  'liveUrl',
  'video',
  'alt',
]);

function fail(message) {
  throw new Error(`[build-content] ${message}`);
}

function assertHttpsUrl(value, field, slug) {
  if (typeof value !== 'string' || !value.trim()) {
    fail(`Project "${slug}" has invalid ${field}: must be a non-empty https:// URL.`);
  }
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    fail(`Project "${slug}" has malformed ${field}: ${value}`);
  }
  if (parsed.protocol !== 'https:') {
    fail(`Project "${slug}" ${field} must use https:// (got ${parsed.protocol}).`);
  }
}

function checkMaxFileSize(dirPath) {
  if (!fs.existsSync(dirPath)) return;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      checkMaxFileSize(full);
    } else if (entry.isFile()) {
      const size = fs.statSync(full).size;
      if (size > MAX_ASSET_BYTES) {
        const mib = (size / (1024 * 1024)).toFixed(2);
        fail(`File exceeds 20 MiB limit (${mib} MiB): ${path.relative(ROOT, full)}`);
      }
    }
  }
}

/**
 * Parse top-level and track MP4 boxes to enforce:
 * - moov before mdat (faststart)
 * - H.264 (avc1) video codec
 * - yuv420p (4:2:0) pixel format when SPS chroma_format_idc is present (default 1 in Baseline/Main/High)
 * - no audio track (soun handler / mp4a absent)
 */
function inspectMp4(filePath) {
  const buf = fs.readFileSync(filePath);
  const len = buf.length;
  let offset = 0;
  let moovOffset = -1;
  let mdatOffset = -1;
  let moovEnd = -1;

  while (offset + 8 <= len) {
    let size = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    let headerSize = 8;
    if (size === 1 && offset + 16 <= len) {
      size = Number(buf.readBigUInt64BE(offset + 8));
      headerSize = 16;
    } else if (size === 0) {
      size = len - offset;
    }
    if (size < headerSize || offset + size > len) break;
    if (type === 'moov') {
      moovOffset = offset;
      moovEnd = offset + size;
    } else if (type === 'mdat' && mdatOffset === -1) {
      mdatOffset = offset;
    }
    offset += size;
  }

  if (moovOffset === -1) fail(`Invalid MP4 (missing moov box): ${path.relative(ROOT, filePath)}`);
  if (mdatOffset === -1) fail(`Invalid MP4 (missing mdat box): ${path.relative(ROOT, filePath)}`);
  if (moovOffset > mdatOffset) {
    fail(`MP4 is not faststart (moov appears after mdat): ${path.relative(ROOT, filePath)}`);
  }

  const moovSlice = buf.subarray(moovOffset, moovEnd);
  if (!moovSlice.includes(Buffer.from('avc1', 'ascii'))) {
    fail(`MP4 must use H.264 (avc1) video codec: ${path.relative(ROOT, filePath)}`);
  }
  if (moovSlice.includes(Buffer.from('soun', 'ascii')) || moovSlice.includes(Buffer.from('mp4a', 'ascii'))) {
    fail(`MP4 must not contain an audio track (-an): ${path.relative(ROOT, filePath)}`);
  }

  // Check avcC box for High/High10/High422/High444 profiles that encode chroma_format_idc explicitly
  const avccIdx = moovSlice.indexOf(Buffer.from('avcC', 'ascii'));
  if (avccIdx !== -1 && avccIdx + 12 < moovSlice.length) {
    const profileIdc = moovSlice[avccIdx + 5];
    const highProfiles = new Set([100, 110, 122, 244, 44, 83, 86, 118, 128, 138, 139, 134]);
    if (highProfiles.has(profileIdc)) {
      const spsCount = moovSlice[avccIdx + 9] & 0x1f;
      if (spsCount > 0 && avccIdx + 12 < moovSlice.length) {
        const spsLen = moovSlice.readUInt16BE(avccIdx + 10);
        const spsStart = avccIdx + 12;
        if (spsStart + spsLen <= moovSlice.length && spsLen >= 4) {
          // Minimal Exp-Golomb reader for seq_parameter_set_rbsp chroma_format_idc
          const rbsp = [];
          for (let i = spsStart + 1; i < spsStart + spsLen; i += 1) {
            if (i >= spsStart + 3 && moovSlice[i - 2] === 0 && moovSlice[i - 1] === 0 && moovSlice[i] === 3) {
              continue;
            }
            rbsp.push(moovSlice[i]);
          }
          let bitPos = 24; // skip profile_idc(8), constraint_set_flags(8), level_idc(8)
          const readBit = () => {
            const byteIdx = bitPos >> 3;
            if (byteIdx >= rbsp.length) return 0;
            const bit = (rbsp[byteIdx] >> (7 - (bitPos & 7))) & 1;
            bitPos += 1;
            return bit;
          };
          const readUE = () => {
            let zeros = 0;
            while (readBit() === 0 && zeros < 32) zeros += 1;
            let val = 0;
            for (let i = 0; i < zeros; i += 1) val = (val << 1) | readBit();
            return (1 << zeros) - 1 + val;
          };
          readUE(); // seq_parameter_set_id
          const chromaFormatIdc = readUE();
          if (chromaFormatIdc !== 1) {
            fail(
              `MP4 pixel format must be yuv420p (chroma_format_idc=1, got ${chromaFormatIdc}): ${path.relative(ROOT, filePath)}`,
            );
          }
        }
      }
    }
  }
}

async function processImage(srcPath, outDir, baseName) {
  fs.mkdirSync(outDir, { recursive: true });
  const image = sharp(srcPath);
  const meta = await image.metadata();
  if (!meta.width || !meta.height) {
    fail(`Could not read dimensions for image: ${path.relative(ROOT, srcPath)}`);
  }

  const ext = path.extname(srcPath).toLowerCase() === '.png' ? '.png' : '.jpg';
  const fallbackPath = path.join(outDir, `${baseName}${ext}`);
  const avifPath = path.join(outDir, `${baseName}.avif`);
  const webpPath = path.join(outDir, `${baseName}.webp`);

  await sharp(srcPath).avif({ quality: 62 }).toFile(avifPath);
  await sharp(srcPath).webp({ quality: 82 }).toFile(webpPath);
  fs.copyFileSync(srcPath, fallbackPath);

  const relUrl = (p) => `/${path.relative(path.join(ROOT, 'public'), p).replace(/\\/g, '/')}`;
  return {
    avif: relUrl(avifPath),
    webp: relUrl(webpPath),
    fallback: relUrl(fallbackPath),
    width: meta.width,
    height: meta.height,
  };
}

function findMediaFile(dir, prefix) {
  if (!fs.existsSync(dir)) return null;
  const exts = ['.jpg', '.jpeg', '.png', '.webp'];
  for (const ext of exts) {
    const candidate = path.join(dir, `${prefix}${ext}`);
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function validateSchema(raw) {
  if (!Array.isArray(raw)) {
    fail('content/projects.json must be a JSON array.');
  }

  const seenSlugs = new Set();
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      fail(`Entry at index ${i} must be an object.`);
    }

    for (const key of Object.keys(item)) {
      if (!ALLOWED_FIELDS.has(key)) {
        fail(`Unknown field "${key}" in project entry ${i}.`);
      }
    }

    const { slug, order, type, title, description, note, stack, repo, liveUrl, video, alt } = item;
    if (typeof slug !== 'string' || !SLUG_RE.test(slug)) {
      fail(`Invalid slug "${slug}" at index ${i}: must match ^[a-z0-9-]+$.`);
    }
    if (seenSlugs.has(slug)) {
      fail(`Duplicate slug "${slug}" in content/projects.json.`);
    }
    seenSlugs.add(slug);

    if (typeof order !== 'number' || !Number.isInteger(order) || order < 1) {
      fail(`Project "${slug}" must have a positive integer "order".`);
    }
    if (typeof type !== 'string' || !type.trim()) fail(`Project "${slug}" requires a non-empty "type".`);
    if (typeof title !== 'string' || !title.trim()) fail(`Project "${slug}" requires a non-empty "title".`);
    if (typeof description !== 'string' || !description.trim()) {
      fail(`Project "${slug}" requires a non-empty "description".`);
    }
    if (note !== undefined && typeof note !== 'string') {
      fail(`Project "${slug}" "note" must be a string when provided.`);
    }
    if (!Array.isArray(stack) || stack.length === 0 || stack.some((s) => typeof s !== 'string' || !s.trim())) {
      fail(`Project "${slug}" "stack" must be a non-empty array of strings.`);
    }
    if (repo !== undefined) assertHttpsUrl(repo, 'repo', slug);
    if (liveUrl !== undefined) assertHttpsUrl(liveUrl, 'liveUrl', slug);
    if (typeof video !== 'boolean') {
      fail(`Project "${slug}" "video" must be a boolean.`);
    }
    if (typeof alt !== 'string' || !alt.trim()) {
      fail(`Project "${slug}" requires a non-empty "alt".`);
    }
  }

  return [...raw].sort((a, b) => a.order - b.order);
}

async function main() {
  if (!fs.existsSync(PROJECTS_JSON_PATH)) {
    fail('Missing content/projects.json.');
  }

  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(PROJECTS_JSON_PATH, 'utf8'));
  } catch (err) {
    fail(`Invalid JSON in content/projects.json: ${err.message}`);
  }

  const projects = validateSchema(parsed);

  // Enforce 20 MiB limit across media directories
  checkMaxFileSize(PUBLIC_VIDEOS_ROOT);
  checkMaxFileSize(PUBLIC_MUSIC_ROOT);
  checkMaxFileSize(MEDIA_ROOT);

  // Clean generated project images directory so removed projects don't leave stale files
  fs.rmSync(OUT_IMAGES_ROOT, { recursive: true, force: true });

  const generated = [];
  for (const project of projects) {
    const mediaDir = path.join(MEDIA_ROOT, project.slug);
    const outDir = path.join(OUT_IMAGES_ROOT, project.slug);

    let videoSrc = null;
    let poster = null;

    if (project.video) {
      const mp4Path = path.join(PUBLIC_VIDEOS_ROOT, project.slug, 'demo.mp4');
      if (!fs.existsSync(mp4Path)) {
        fail(`Project "${project.slug}" has video: true, but missing ${path.relative(ROOT, mp4Path)}`);
      }
      inspectMp4(mp4Path);
      videoSrc = `/videos/${project.slug}/demo.mp4`;

      const posterSrc = path.join(mediaDir, 'poster.jpg');
      if (!fs.existsSync(posterSrc)) {
        fail(`Project "${project.slug}" has video: true, but missing ${path.relative(ROOT, posterSrc)}`);
      }
      poster = await processImage(posterSrc, outDir, 'poster');
    }

    const coverSrc = findMediaFile(mediaDir, 'cover');
    const cover = coverSrc ? await processImage(coverSrc, outDir, 'cover') : null;

    const screenshots = [];
    if (fs.existsSync(mediaDir)) {
      const files = fs
        .readdirSync(mediaDir)
        .filter((f) => /^screenshot-\d+\.(jpe?g|png|webp)$/i.test(f))
        .sort();
      for (const file of files) {
        const base = path.basename(file, path.extname(file));
        const processed = await processImage(path.join(mediaDir, file), outDir, base);
        screenshots.push({
          ...processed,
          alt: `${project.title} screenshot (${base.replace('screenshot-', '#')})`,
        });
      }
    }

    if (!project.video && !cover && screenshots.length === 0) {
      fail(`Project "${project.slug}" has video: false and no cover or screenshot images in content/media/${project.slug}/`);
    }

    generated.push({
      slug: project.slug,
      order: project.order,
      type: project.type,
      title: project.title,
      description: project.description,
      ...(project.note ? { note: project.note } : {}),
      stack: project.stack,
      ...(project.repo ? { repo: project.repo } : {}),
      ...(project.liveUrl ? { liveUrl: project.liveUrl } : {}),
      video: project.video,
      ...(videoSrc ? { videoSrc } : {}),
      ...(poster ? { poster } : {}),
      ...(cover ? { cover } : {}),
      screenshots,
      alt: project.alt,
    });
  }

  const outContent = `/* Auto-generated by scripts/build-content.mjs — do not edit manually */\nexport const GENERATED_PROJECTS = ${JSON.stringify(generated, null, 2)};\n`;
  fs.mkdirSync(path.dirname(OUT_MODULE_PATH), { recursive: true });
  fs.writeFileSync(OUT_MODULE_PATH, outContent, 'utf8');
  console.log(`[build-content] Built ${generated.length} projects -> src/data/generatedProjects.js`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
