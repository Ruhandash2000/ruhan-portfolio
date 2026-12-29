/* Post-build verification: ensures every file in dist/videos and dist/Music is in worker/asset-sizes.js with exact byte size */
import fs from 'node:fs';
import path from 'node:path';
import { ASSET_SIZES } from '../worker/asset-sizes.js';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const MAX_ASSET_BYTES = 20 * 1024 * 1024;
const MEDIA_DIRS = ['videos', 'Music'];

function fail(message) {
  throw new Error(`[verify-dist-media] ${message}`);
}

function collectFiles(dirPath, urlPrefix, out) {
  if (!fs.existsSync(dirPath)) return;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    const urlPath = `${urlPrefix}/${entry.name}`;
    if (entry.isDirectory()) {
      collectFiles(full, urlPath, out);
    } else if (entry.isFile()) {
      out.push({ full, urlPath, size: fs.statSync(full).size });
    }
  }
}

const files = [];
for (const dir of MEDIA_DIRS) {
  collectFiles(path.join(DIST_DIR, dir), `/${dir}`, files);
}

for (const file of files) {
  if (file.size > MAX_ASSET_BYTES) {
    fail(`dist asset exceeds 20 MiB: ${file.urlPath} (${file.size} bytes)`);
  }
  const manifestSize = ASSET_SIZES[file.urlPath];
  if (manifestSize === undefined) {
    fail(`Missing from worker/asset-sizes.js: ${file.urlPath}`);
  }
  if (manifestSize !== file.size) {
    fail(`Byte size mismatch for ${file.urlPath}: manifest=${manifestSize}, dist=${file.size}`);
  }
}

console.log(`[verify-dist-media] Verified ${files.length} dist media files match worker/asset-sizes.js`);
