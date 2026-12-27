/* Unified tool registry — single source of truth for Loader, ToolkitSection, ToolTag, and scripts/sync-github.mjs */

export const BLOCKED_TOOL_NAMES = [
  'google cloud',
  'google cloud platform',
  'gcp',
  'cloudflare',
  'cloudflare workers',
  'cloudflare pages',
  'wrangler',
  'workers',
];

const BLOCKED_SET = new Set(BLOCKED_TOOL_NAMES);

export function isBlockedTool(raw) {
  if (!raw) return false;
  const key = String(raw).trim().toLowerCase();
  if (BLOCKED_SET.has(key)) return true;
  if (key.startsWith('@cloudflare/')) return true;
  if (key.includes('cloudflare') || key.includes('google-cloud') || key.includes('google cloud')) return true;
  if (key === 'wrangler' || key.startsWith('wrangler')) return true;
  return false;
}

const PENTATONIC = [
  261.63, 293.66, 329.63, 392.0, 440.0,
  523.25, 587.33, 659.25, 783.99, 880.0, 1046.5,
];

function entry(name, aliases, group, brandLight, fgLight, brandDark, fgDark, priority) {
  const noteHz = PENTATONIC[priority % PENTATONIC.length];
  return {
    name,
    aliases: aliases.map((a) => a.toLowerCase()),
    group,
    brandLight,
    fgLight,
    brandDark,
    fgDark,
    noteHz,
    priority,
  };
}

export const TOOL_REGISTRY = [
  // Core 26 curated tools (priority 1..26)
  entry('React 19', ['react', 'react-dom', 'react 19', 'reactjs'], '02', '#087ea4', '#ffffff', '#38bdf8', '#111210', 1),
  entry('TypeScript', ['typescript', 'ts'], '01', '#3178c6', '#ffffff', '#60a5fa', '#111210', 2),
  entry('JavaScript', ['javascript', 'js', 'ecmascript'], '01', '#a68c00', '#ffffff', '#f7df1e', '#171816', 3),
  entry('Python', ['python', 'py', 'python3'], '01', '#3776ab', '#ffffff', '#60a5fa', '#111210', 4),
  entry('Java', ['java'], '01', '#d11f20', '#ffffff', '#f87171', '#111210', 5),
  entry('C', ['c'], '01', '#4f5db5', '#ffffff', '#818cf8', '#111210', 6),
  entry('C++', ['c++', 'cpp'], '01', '#00599c', '#ffffff', '#60a5fa', '#111210', 7),
  entry('SQL', ['sql'], '01', '#a86700', '#ffffff', '#f59e0b', '#171816', 8),
  entry('PostgreSQL', ['postgresql', 'postgres', 'pg'], '01', '#336791', '#ffffff', '#60a5fa', '#111210', 9),
  entry('MySQL', ['mysql'], '01', '#00758f', '#ffffff', '#38bdf8', '#111210', 10),
  entry('SQLite', ['sqlite', 'sqlite3', 'better-sqlite3'], '01', '#0b6fb5', '#ffffff', '#38bdf8', '#111210', 11),
  entry('TanStack Start/Router', ['tanstack', '@tanstack/react-router', '@tanstack/react-start', 'tanstack start/router'], '02', '#dc2626', '#ffffff', '#f87171', '#111210', 12),
  entry('React Query', ['@tanstack/react-query', 'react-query', 'react query'], '02', '#d61f33', '#ffffff', '#fb7185', '#111210', 13),
  entry('Vite', ['vite', 'vite 6', '@vitejs/plugin-react'], '02', '#535bf2', '#ffffff', '#818cf8', '#111210', 14),
  entry('Supabase', ['supabase', '@supabase/supabase-js'], '02', '#177a52', '#ffffff', '#3ecf8e', '#111210', 15),
  entry('HTML5', ['html', 'html5'], '02', '#c93e18', '#ffffff', '#fb923c', '#111210', 16),
  entry('CSS3', ['css', 'css3'], '02', '#1572b6', '#ffffff', '#60a5fa', '#111210', 17),
  entry('Tailwind CSS', ['tailwindcss', 'tailwind', 'tailwind css'], '02', '#0e7490', '#ffffff', '#22d3ee', '#111210', 18),
  entry('Radix UI', ['radix', 'radix-ui', '@radix-ui/react-dialog', 'radix ui'], '02', '#161618', '#ffffff', '#d8dad2', '#111210', 19),
  entry('Docker Desktop', ['docker', 'dockerfile', 'docker desktop'], '03', '#0b6fb8', '#ffffff', '#38bdf8', '#111210', 20),
  entry('Git', ['git'], '03', '#cf371b', '#ffffff', '#f87171', '#111210', 21),
  entry('GitHub', ['github'], '03', '#24292e', '#ffffff', '#d8dad2', '#111210', 22),
  entry('Figma', ['figma'], '03', '#7c3aed', '#ffffff', '#a78bfa', '#111210', 23),
  entry('Canva', ['canva'], '03', '#0e7490', '#ffffff', '#22d3ee', '#111210', 24),
  entry('Adobe Lightroom', ['lightroom', 'adobe lightroom'], '03', '#0369a1', '#ffffff', '#38bdf8', '#111210', 25),
  entry('Adobe Premiere Pro', ['premiere', 'premiere pro', 'adobe premiere pro'], '03', '#5b21b6', '#ffffff', '#a78bfa', '#111210', 26),

  // Prefilled common frameworks & tools (priority 30+)
  entry('Next.js', ['next', 'next.js', 'nextjs'], '02', '#171816', '#ffffff', '#e4e4dc', '#111210', 31),
  entry('Node.js', ['node', 'nodejs', 'node.js'], '02', '#2f6b2f', '#ffffff', '#68a063', '#111210', 32),
  entry('Express', ['express', 'expressjs'], '02', '#171816', '#ffffff', '#d8dad2', '#111210', 33),
  entry('FastAPI', ['fastapi'], '02', '#057a6f', '#ffffff', '#2dd4bf', '#111210', 34),
  entry('Django', ['django'], '02', '#0c4b33', '#ffffff', '#4ade80', '#111210', 35),
  entry('Flask', ['flask'], '02', '#171816', '#ffffff', '#d8dad2', '#111210', 36),
  entry('Spring Boot', ['spring', 'spring-boot', 'spring boot'], '02', '#3f7322', '#ffffff', '#6db33f', '#111210', 37),
  entry('Go', ['go', 'golang'], '01', '#007d9c', '#ffffff', '#22d3ee', '#111210', 38),
  entry('Rust', ['rust', 'cargo'], '01', '#9a3412', '#ffffff', '#fb923c', '#111210', 39),
  entry('Redis', ['redis', 'ioredis'], '01', '#b91c1c', '#ffffff', '#f87171', '#111210', 40),
  entry('MongoDB', ['mongodb', 'mongoose', 'mongo'], '01', '#15803d', '#ffffff', '#4ade80', '#111210', 41),
  entry('GraphQL', ['graphql', '@apollo/client'], '02', '#a21caf', '#ffffff', '#e879f9', '#111210', 42),
  entry('Prisma', ['prisma', '@prisma/client'], '01', '#1e293b', '#ffffff', '#cbd5e1', '#111210', 43),
  entry('Vue', ['vue', 'vuejs', 'vue.js'], '02', '#15803d', '#ffffff', '#42b883', '#111210', 44),
  entry('Svelte', ['svelte', '@sveltejs/kit'], '02', '#c2410c', '#ffffff', '#fb923c', '#111210', 45),
  entry('Astro', ['astro'], '02', '#be123c', '#ffffff', '#fb7185', '#111210', 46),
  entry('PyTorch', ['torch', 'pytorch'], '01', '#c2410c', '#ffffff', '#fb923c', '#111210', 47),
  entry('TensorFlow', ['tensorflow', 'keras'], '01', '#c2410c', '#ffffff', '#fb923c', '#111210', 48),
  entry('OpenCV', ['opencv', 'opencv-python', 'cv2'], '01', '#1d4ed8', '#ffffff', '#60a5fa', '#111210', 49),
  entry('NumPy', ['numpy'], '01', '#1d4ed8', '#ffffff', '#60a5fa', '#111210', 50),
  entry('Pandas', ['pandas'], '01', '#1e1b4b', '#ffffff', '#818cf8', '#111210', 51),
  entry('Linux', ['linux', 'shell', 'bash'], '03', '#171816', '#ffffff', '#d8dad2', '#111210', 52),
  entry('Nginx', ['nginx'], '03', '#15803d', '#ffffff', '#4ade80', '#111210', 53),
  entry('Playwright', ['playwright', '@playwright/test'], '03', '#166534', '#ffffff', '#4ade80', '#111210', 54),
  entry('Vitest', ['vitest'], '03', '#4d7c0f', '#ffffff', '#a3e635', '#111210', 55),
  entry('Jest', ['jest'], '03', '#9f1239', '#ffffff', '#fb7185', '#111210', 56),
];

const BY_NAME = new Map(TOOL_REGISTRY.map((t) => [t.name.toLowerCase(), t]));
const BY_ALIAS = new Map();
for (const t of TOOL_REGISTRY) {
  BY_ALIAS.set(t.name.toLowerCase(), t);
  for (const alias of t.aliases) {
    BY_ALIAS.set(alias.toLowerCase(), t);
  }
}

export function getToolEntry(name) {
  if (!name || isBlockedTool(name)) return null;
  const key = String(name).trim().toLowerCase();
  return BY_NAME.get(key) || BY_ALIAS.get(key) || null;
}

export function resolveRegistryTool(raw) {
  if (!raw || isBlockedTool(raw)) return null;
  const key = String(raw).trim().toLowerCase();
  return BY_ALIAS.get(key) || null;
}
