/* Hybrid GitHub auto-sync (Option A: 12h live API cache + Option B: scheduled github-sync.json fallback) */

const GITHUB_USERNAME = 'Ruhandash2000';
const CACHE_KEY = 'ruhan-github-sync-v1';
const CACHE_TTL_MS = 12 * 60 * 60 * 1000;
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
  return TOOL_NORMALIZATION[key] || null;
}

function formatRepoTitle(name) {
  return String(name)
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function mergeToolGroups(baseGroups, discoveredTools = {}) {
  return baseGroups.map((group) => {
    const extras = (discoveredTools[group.index] || []).filter(
      (tool) => !group.tools.includes(tool) && !BLOCKED_TOOLS.has(tool.toLowerCase()),
    );
    return extras.length > 0 ? { ...group, tools: [...group.tools, ...extras] } : group;
  });
}

export async function loadGithubPortfolioSync() {
  /* 1. Check 12-hour fresh browser cache first */
  try {
    const cachedRaw = window.localStorage.getItem(CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS && cached.data) {
        return cached.data;
      }
    }
  } catch {}

  /* 2. Load scheduled GitHub Action snapshot (Option B) as fast baseline */
  let snapshot = null;
  try {
    const res = await fetch('/data/github-sync.json', { cache: 'no-cache' });
    if (res.ok) snapshot = await res.json();
  } catch {}

  /* 3. Live GitHub API check (Option A) for instant updates after new repo pushes */
  try {
    const res = await fetch(
      `https://api.github.com/users/${GITHUB_USERNAME}/repos?sort=updated&per_page=8&type=owner`,
      { headers: { Accept: 'application/vnd.github+json' } },
    );
    if (res.ok) {
      const repos = await res.json();
      const candidates = Array.isArray(repos)
        ? repos.filter((r) => !r.fork && !r.archived && !EXCLUDED_REPOS.has(r.name.toLowerCase()))
        : [];

      const discoveredTools = { '01': [], '02': [], '03': [] };
      const addTool = (raw) => {
        const mapped = normalizeTool(raw);
        if (!mapped) return;
        if (!discoveredTools[mapped.group].includes(mapped.name)) {
          discoveredTools[mapped.group].push(mapped.name);
        }
      };

      candidates.slice(0, 5).forEach((repo) => {
        if (repo.language) addTool(repo.language);
        if (Array.isArray(repo.topics)) repo.topics.forEach(addTool);
      });

      const topRepo = candidates[0];
      const latestProject = topRepo
        ? {
            index: '03',
            type: 'LATEST GITHUB BUILD',
            title: formatRepoTitle(topRepo.name),
            repoName: topRepo.name,
            language: topRepo.language || 'Code',
            updatedAt: topRepo.pushed_at || topRepo.updated_at,
            description:
              topRepo.description ||
              'Recently pushed repository on GitHub — automatically synced into Selected Projects.',
            stack: [topRepo.language, ...(topRepo.topics || [])]
              .map((t) => normalizeTool(t)?.name)
              .filter(Boolean)
              .filter((v, i, a) => a.indexOf(v) === i)
              .slice(0, 6),
            href: topRepo.html_url,
          }
        : snapshot?.latestProject || null;

      const liveData = {
        syncedAt: new Date().toISOString(),
        latestProject,
        discoveredTools,
      };

      try {
        window.localStorage.setItem(CACHE_KEY, JSON.stringify({ fetchedAt: Date.now(), data: liveData }));
      } catch {}
      return liveData;
    }
  } catch {}

  return snapshot;
}
