/* Build-time GitHub portfolio sync snapshot — updated by GitHub Actions into src/data/github-sync.json */
import githubSyncSnapshot from './github-sync.json';

const BLOCKED_TOOLS = new Set([
  'google cloud',
  'gcp',
  'cloudflare',
  'cloudflare workers',
  'wrangler',
]);

export function mergeToolGroups(baseGroups, discoveredTools = {}) {
  return baseGroups.map((group) => {
    const extras = (discoveredTools[group.index] || []).filter(
      (tool) => !group.tools.includes(tool) && !BLOCKED_TOOLS.has(tool.toLowerCase()),
    );
    return extras.length > 0 ? { ...group, tools: [...group.tools, ...extras] } : group;
  });
}

export function getGithubPortfolioSync() {
  return githubSyncSnapshot;
}
