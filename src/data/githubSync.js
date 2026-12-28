/* Build-time GitHub portfolio sync snapshot & unified registry helpers */
import githubSyncSnapshot from './github-sync.json';
import { getToolIcon } from './toolIcons.jsx';
import { getToolEntry, isBlockedTool, resolveRegistryTool } from './toolRegistry.js';

export const MAX_LOADER_ICONS = 30;
export const MAX_PROJECTS = 4;

function normalizeRepoKey(urlOrSlug) {
  if (!urlOrSlug) return '';
  const str = String(urlOrSlug).trim().toLowerCase().replace(/\/+$/, '');
  const parts = str.split('/');
  return parts[parts.length - 1] || str;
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

export function safeOwnerRepoUrl(url, owner = 'Ruhandash2000') {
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

export function getGithubPortfolioSync() {
  if (
    import.meta.env.VITE_ENABLE_SYNC_FIXTURE === 'true' &&
    typeof window !== 'undefined' &&
    window.__GITHUB_SYNC_FIXTURE__
  ) {
    return window.__GITHUB_SYNC_FIXTURE__;
  }
  return githubSyncSnapshot;
}

export function mergeToolGroups(baseGroups, syncData = {}) {
  const discovered = syncData?.discoveredTools || syncData || {};
  return baseGroups.map((group) => {
    const existingLower = new Set(group.tools.map((t) => t.toLowerCase()));
    const extras = [];
    for (const raw of discovered[group.index] || []) {
      if (isBlockedTool(raw)) continue;
      const entry = resolveRegistryTool(raw);
      if (!entry) continue;
      if (!existingLower.has(entry.name.toLowerCase())) {
        existingLower.add(entry.name.toLowerCase());
        extras.push(entry.name);
      }
    }
    return extras.length > 0 ? { ...group, tools: [...group.tools, ...extras] } : group;
  });
}

export function mergeProjects(curatedProjects, syncData = {}) {
  const curated = Array.isArray(curatedProjects) ? curatedProjects : [];
  const seenRepos = new Set(
    curated.map((p) => normalizeRepoKey(p.repo || p.href)).filter(Boolean),
  );

  const syncedList = Array.isArray(syncData?.projects)
    ? syncData.projects
    : syncData?.latestProject
      ? [syncData.latestProject]
      : [];

  const merged = curated.map((p) => ({ ...p }));

  for (const raw of syncedList) {
    if (merged.length >= MAX_PROJECTS) break;
    const repoKey = normalizeRepoKey(raw.repoName || raw.repo || raw.href);
    if (repoKey && seenRepos.has(repoKey)) continue;
    if (repoKey) seenRepos.add(repoKey);

    const cleanStack = [];
    const stackSeen = new Set();
    for (const s of Array.isArray(raw.stack) ? raw.stack : []) {
      if (isBlockedTool(s)) continue;
      const entry = resolveRegistryTool(s);
      if (entry && !stackSeen.has(entry.name)) {
        stackSeen.add(entry.name);
        cleanStack.push(entry.name);
      }
    }

    merged.push({
      index: String(merged.length + 1).padStart(2, '0'),
      type: raw.type || 'GITHUB BUILD',
      title: raw.title || raw.repoName || 'Repository',
      repoName: raw.repoName || repoKey,
      language: raw.language || 'Code',
      updatedAt: raw.updatedAt || null,
      description: raw.description || '',
      stack: cleanStack.slice(0, 6),
      href: safeOwnerRepoUrl(raw.href),
      liveUrl: safeHttpsUrl(raw.liveUrl),
    });
  }

  return merged.slice(0, MAX_PROJECTS).map((item, idx) => ({
    ...item,
    index: String(idx + 1).padStart(2, '0'),
  }));
}

export function getLoaderTools(baseGroups, syncData = {}) {
  const merged = mergeToolGroups(baseGroups, syncData);
  const seen = new Set();
  const entries = [];

  for (const group of merged) {
    for (const rawName of group.tools) {
      if (isBlockedTool(rawName)) continue;
      const entry = getToolEntry(rawName);
      if (!entry) continue;
      if (seen.has(entry.name)) continue;
      seen.add(entry.name);
      entries.push(entry);
    }
  }

  entries.sort((a, b) => a.priority - b.priority);

  return entries.slice(0, MAX_LOADER_ICONS).map((entry) => ({
    name: entry.name,
    brandLight: entry.brandLight,
    brandDark: entry.brandDark,
    noteHz: entry.noteHz,
    svg: getToolIcon(entry.name),
  }));
}
