/* Scheduled & on-demand GitHub repository + unified registry stack scanner */
import fs from 'node:fs';
import path from 'node:path';
import { isBlockedTool, resolveRegistryTool } from '../src/data/toolRegistry.js';

const USERNAME = 'Ruhandash2000';
const EXCLUDED_REPOS = new Set(['neo-cash-clone', 'ruhan-portfolio', 'ruhandash2000']);
const MAX_SYNC_PROJECTS = 4;

function formatRepoTitle(name) {
  return String(name)
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function safeHttpsUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  return trimmed.startsWith('https://') ? trimmed : null;
}

async function fetchJson(url, headers) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${url}`);
  return res.json();
}

async function fetchFileText(owner, repo, filePath, headers) {
  try {
    const data = await fetchJson(
      `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`,
      headers,
    );
    if (data && data.encoding === 'base64' && typeof data.content === 'string') {
      return Buffer.from(data.content, 'base64').toString('utf8');
    }
  } catch {}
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

async function main() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'ruhan-portfolio-sync',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const repos = await fetchJson(
    `https://api.github.com/users/${USERNAME}/repos?sort=pushed&direction=desc&per_page=20&type=owner`,
    headers,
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

    try {
      const langs = await fetchJson(repo.languages_url, headers);
      Object.keys(langs).forEach((l) => recordTool(l, addToRepo, unmatched));
    } catch {}

    const pkgText = await fetchFileText(USERNAME, repo.name, 'package.json', headers);
    extractPackageJsonDeps(pkgText).forEach((d) => recordTool(d, addToRepo, unmatched));

    const reqText = await fetchFileText(USERNAME, repo.name, 'requirements.txt', headers);
    extractRequirementsDeps(reqText).forEach((d) => recordTool(d, addToRepo, unmatched));

    if (projects.length < MAX_SYNC_PROJECTS) {
      projects.push({
        index: String(projects.length + 1).padStart(2, '0'),
        type: 'GITHUB BUILD',
        title: formatRepoTitle(repo.name),
        repoName: repo.name,
        language: repo.language || 'Code',
        updatedAt: repo.pushed_at || repo.updated_at,
        description: repo.description || '',
        stack: repoStack.slice(0, 6),
        href: safeHttpsUrl(repo.html_url),
        liveUrl: safeHttpsUrl(repo.homepage),
      });
    }
  }

  writeUnmatchedSummary(unmatched);

  const outPath = path.resolve(process.cwd(), 'src', 'data', 'github-sync.json');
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
    return;
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const payload = {
    syncedAt: new Date().toISOString(),
    ...nextData,
  };
  fs.writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`);
  console.log('Synced GitHub portfolio data ->', outPath);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
