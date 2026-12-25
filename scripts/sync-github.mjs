/* Scheduled & on-demand GitHub repository + stack scanner (Option B) */
import fs from 'node:fs';
import path from 'node:path';

const USERNAME = 'Ruhandash2000';
const EXCLUDED_REPOS = new Set(['neo-cash-clone', 'ruhan-portfolio', 'ruhandash2000']);
const BLOCKED_TOOLS = new Set([
  'google cloud',
  'gcp',
  'cloudflare',
  'cloudflare workers',
  'wrangler',
]);

const TOOL_NORMALIZATION = {
  javascript: { name: 'JavaScript', group: '01' },
  typescript: { name: 'TypeScript', group: '01' },
  python: { name: 'Python', group: '01' },
  java: { name: 'Java', group: '01' },
  c: { name: 'C', group: '01' },
  'c++': { name: 'C++', group: '01' },
  sql: { name: 'SQL', group: '01' },
  postgresql: { name: 'PostgreSQL', group: '01' },
  mysql: { name: 'MySQL', group: '01' },
  sqlite: { name: 'SQLite', group: '01' },
  react: { name: 'React 19', group: '02' },
  'next.js': { name: 'Next.js', group: '02' },
  nextjs: { name: 'Next.js', group: '02' },
  vite: { name: 'Vite', group: '02' },
  supabase: { name: 'Supabase', group: '02' },
  html: { name: 'HTML5', group: '02' },
  html5: { name: 'HTML5', group: '02' },
  css: { name: 'CSS3', group: '02' },
  css3: { name: 'CSS3', group: '02' },
  tailwindcss: { name: 'Tailwind CSS', group: '02' },
  'tailwind css': { name: 'Tailwind CSS', group: '02' },
  nodejs: { name: 'Node.js', group: '02' },
  express: { name: 'Express', group: '02' },
  docker: { name: 'Docker Desktop', group: '03' },
  figma: { name: 'Figma', group: '03' },
};

function normalizeTool(raw) {
  if (!raw) return null;
  const key = String(raw).trim().toLowerCase();
  if (BLOCKED_TOOLS.has(key)) return null;
  if (TOOL_NORMALIZATION[key]) return TOOL_NORMALIZATION[key];
  return null;
}

function formatRepoTitle(name) {
  return String(name)
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

async function fetchJson(url, headers) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${url}`);
  return res.json();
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
    `https://api.github.com/users/${USERNAME}/repos?sort=updated&per_page=12&type=owner`,
    headers,
  );

  const candidates = repos.filter(
    (r) => !r.fork && !r.archived && !EXCLUDED_REPOS.has(r.name.toLowerCase()),
  );

  const discoveredTools = { '01': [], '02': [], '03': [] };
  const addTool = (raw) => {
    const mapped = normalizeTool(raw);
    if (!mapped) return;
    if (!discoveredTools[mapped.group].includes(mapped.name)) {
      discoveredTools[mapped.group].push(mapped.name);
    }
  };

  for (const repo of candidates.slice(0, 6)) {
    if (repo.language) addTool(repo.language);
    if (Array.isArray(repo.topics)) {
      repo.topics.forEach(addTool);
    }
    try {
      const langs = await fetchJson(repo.languages_url, headers);
      Object.keys(langs).forEach(addTool);
    } catch {}
  }

  let latestProject = null;
  const topRepo = candidates[0];
  if (topRepo) {
    const stack = [];
    const pushStack = (raw) => {
      const mapped = normalizeTool(raw);
      if (mapped && !stack.includes(mapped.name)) stack.push(mapped.name);
    };
    if (topRepo.language) pushStack(topRepo.language);
    if (Array.isArray(topRepo.topics)) topRepo.topics.forEach(pushStack);
    try {
      const langs = await fetchJson(topRepo.languages_url, headers);
      Object.keys(langs).forEach(pushStack);
    } catch {}

    latestProject = {
      index: '03',
      type: 'LATEST GITHUB BUILD',
      title: formatRepoTitle(topRepo.name),
      repoName: topRepo.name,
      language: topRepo.language || 'Code',
      updatedAt: topRepo.pushed_at || topRepo.updated_at,
      description:
        topRepo.description ||
        'Recently pushed repository on GitHub — automatically synced into Selected Projects.',
      stack: stack.slice(0, 6),
      href: topRepo.html_url,
    };
  }

  const outPath = path.resolve(process.cwd(), 'public', 'data', 'github-sync.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const payload = {
    syncedAt: new Date().toISOString(),
    latestProject,
    discoveredTools,
  };
  fs.writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`);
  console.log('Synced GitHub portfolio data ->', outPath);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
