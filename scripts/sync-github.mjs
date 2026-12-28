/* Scheduled & on-demand GitHub repository + unified registry stack scanner */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isBlockedTool, resolveRegistryTool } from '../src/data/toolRegistry.js';

const USERNAME = 'Ruhandash2000';
const EXCLUDED_REPOS = new Set(['neo-cash-clone', 'ruhan-portfolio', 'ruhandash2000']);
const MAX_SYNC_PROJECTS = 4;
const MAX_DESCRIPTION_LEN = 200;

function formatRepoTitle(name) {
  return String(name)
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function safeHttpsUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || !parsed.hostname) return null;
    if (parsed.username || parsed.password) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function safeOwnerRepoUrl(url, owner = USERNAME) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  if (parsed.hostname.toLowerCase() !== 'github.com') return null;
  if (parsed.username || parsed.password || parsed.search || parsed.hash) return null;
  const segments = parsed.pathname.split('/').filter(Boolean);
  if (segments.length !== 2) return null;
  if (segments[0].toLowerCase() !== owner.toLowerCase()) return null;
  if (segments[1] === '.' || segments[1] === '..' || !/^[a-z0-9._-]+$/i.test(segments[1])) {
    return null;
  }
  return `https://github.com/${segments[0]}/${segments[1]}`;
}

export function limitDescription(desc, maxLen = MAX_DESCRIPTION_LEN) {
  if (!desc || typeof desc !== 'string') return '';
  const cleaned = desc
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, Math.max(0, maxLen - 1)).trimEnd()}…`;
}

async function fetchJson(url, headers, fetchImpl = fetch) {
  const res = await fetchImpl(url, { headers });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${url}`);
  return res.json();
}

export async function fetchOptionalFileText(owner, repo, filePath, headers, fetchImpl = fetch) {
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`;
  const res = await fetchImpl(url, { headers });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status} for ${url}`);
  }
  const data = await res.json();
  if (data && data.encoding === 'base64' && typeof data.content === 'string') {
    return Buffer.from(data.content, 'base64').toString('utf8');
  }
  return null;
}

function extractPackageJsonDeps(rawText) {
  if (!rawText) return [];
  try {
    const pkg = JSON.parse(rawText);
    return [
      ...Object.keys(pkg.dependencies || {}),
      ...Object.keys(pkg.devDependencies || {}),
    ];
  } catch {
    return [];
  }
}

function extractRequirementsDeps(rawText) {
  if (!rawText) return [];
  return rawText
    .split(/\r?\n/)
    .map((line) => line.replace(/#.*$/, '').trim())
    .filter(Boolean)
    .map((line) => line.split(/[<>=!~;\[\s]/)[0])
    .filter(Boolean);
}

function recordTool(raw, addMatched, unmatchedSet) {
  if (!raw) return;
  const cleaned = String(raw).trim();
  if (!cleaned || isBlockedTool(cleaned)) return;
  const entry = resolveRegistryTool(cleaned);
  if (entry) {
    addMatched(entry);
  } else {
    unmatchedSet.add(cleaned);
  }
}

function writeUnmatchedSummary(unmatched) {
  const list = Array.from(unmatched).sort((a, b) => a.localeCompare(b));
  const summaryLines = [
    '### GitHub Sync — Unmatched tool names (not published)',
    list.length === 0 ? 'None.' : list.map((name) => `- \`${name}\``).join('\n'),
  ];
  const text = `${summaryLines.join('\n')}\n`;
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) {
    try {
      fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n${text}`);
    } catch {}
  }
}

export async function runSync({
  fetchImpl = fetch,
  outPath = path.resolve(process.cwd(), 'src', 'data', 'github-sync.json'),
  headers: customHeaders = null,
} = {}) {
  const headers = customHeaders || {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'ruhan-portfolio-sync',
  };
  if (!customHeaders && process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const repos = await fetchJson(
    `https://api.github.com/users/${USERNAME}/repos?sort=pushed&direction=desc&per_page=20&type=owner`,
    headers,
    fetchImpl,
  );

  const candidates = repos.filter((r) => {
    if (r.fork || r.archived) return false;
    if (EXCLUDED_REPOS.has(r.name.toLowerCase())) return false;
    if (Array.isArray(r.topics) && r.topics.map((t) => t.toLowerCase()).includes('no-portfolio')) {
      return false;
    }
    return true;
  });

  const discoveredTools = { '01': [], '02': [], '03': [] };
  const unmatched = new Set();

  const addDiscovered = (entry) => {
    const bucket = discoveredTools[entry.group];
    if (bucket && !bucket.includes(entry.name)) {
      bucket.push(entry.name);
    }
  };

  const projects = [];

  for (const repo of candidates.slice(0, 6)) {
    const repoStack = [];
    const addToRepo = (entry) => {
      addDiscovered(entry);
      if (!repoStack.includes(entry.name)) repoStack.push(entry.name);
    };

    if (repo.language) recordTool(repo.language, addToRepo, unmatched);
    if (Array.isArray(repo.topics)) {
      repo.topics.forEach((t) => recordTool(t, addToRepo, unmatched));
    }

    const langs = await fetchJson(repo.languages_url, headers, fetchImpl);
    Object.keys(langs).forEach((l) => recordTool(l, addToRepo, unmatched));

    const pkgText = await fetchOptionalFileText(USERNAME, repo.name, 'package.json', headers, fetchImpl);
    extractPackageJsonDeps(pkgText).forEach((d) => recordTool(d, addToRepo, unmatched));

    const reqText = await fetchOptionalFileText(USERNAME, repo.name, 'requirements.txt', headers, fetchImpl);
    extractRequirementsDeps(reqText).forEach((d) => recordTool(d, addToRepo, unmatched));

    if (projects.length < MAX_SYNC_PROJECTS) {
      projects.push({
        index: String(projects.length + 1).padStart(2, '0'),
        type: 'GITHUB BUILD',
        title: formatRepoTitle(repo.name),
        repoName: repo.name,
        language: repo.language || 'Code',
        updatedAt: repo.pushed_at || repo.updated_at,
        description: limitDescription(repo.description),
        stack: repoStack.slice(0, 6),
        href: safeOwnerRepoUrl(repo.html_url, USERNAME),
        liveUrl: safeHttpsUrl(repo.homepage),
      });
    }
  }

  writeUnmatchedSummary(unmatched);

  const nextData = {
    projects,
    latestProject: projects[0] || null,
    discoveredTools,
  };

  let prevData = null;
  if (fs.existsSync(outPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(outPath, 'utf8'));
      prevData = {
        projects: parsed.projects || (parsed.latestProject ? [parsed.latestProject] : []),
        latestProject: parsed.latestProject || null,
        discoveredTools: parsed.discoveredTools || { '01': [], '02': [], '03': [] },
      };
    } catch {}
  }

  if (prevData && JSON.stringify(prevData) === JSON.stringify(nextData)) {
    console.log('No semantic changes in GitHub sync data; keeping existing snapshot.');
    return { written: false, data: prevData };
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const payload = {
    syncedAt: new Date().toISOString(),
    ...nextData,
  };
  fs.writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`);
  console.log('Synced GitHub portfolio data ->', outPath);
  return { written: true, data: nextData };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  runSync().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
