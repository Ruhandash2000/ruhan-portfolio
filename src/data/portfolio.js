/*
 * Portfolio content & links — edit this single file to update text,
 * add new projects, swap your resume PDF, or adjust skills and studies.
 */

/* 1. External links & downloadable files */
export const SITE_LINKS = {
  email: 'mailto:Ruhandashdibya.ed@gmail.com',
  githubProfile: 'https://github.com/Ruhandash2000',
  neoCashRepo: 'https://github.com/Ruhandash2000/neo-cash-clone',
  portfolioRepo: 'https://github.com/Ruhandash2000/ruhan-portfolio',
  resumePdf: '/documents/Ruhan_Dash_Dibya_Resume.pdf',
  resumeDownloadName: 'Ruhan_Dash_Dibya_Resume.pdf',
};

/* 2. Header & footer section links (href must match section id in App.jsx) */
export const navigation = [
  { label: 'About', href: '#about', id: 'about' },
  { label: 'Stack', href: '#toolkit', id: 'toolkit' },
  { label: 'Work', href: '#work', id: 'work' },
  { label: 'Studies', href: '#studies', id: 'studies' },
  { label: 'Contact', href: '#contact', id: 'contact' },
];

export const profileFacts = [
  { label: 'Focus', value: 'Backend · UI/UX' },
  { label: 'Degree', value: 'B.Sc. Computer Science & Engineering' },
  { label: 'Location', value: 'Dhaka, Bangladesh' },
];

export const toolGroups = [
  {
    index: '01',
    title: 'Languages & data',
    detail: 'Core languages and relational databases',
    tools: ['JavaScript', 'TypeScript', 'Python', 'Java', 'C', 'C++', 'SQL', 'PostgreSQL', 'MySQL', 'SQLite'],
  },
  {
    index: '02',
    title: 'Web & backend',
    detail: 'App architecture, auth, storage, and interfaces',
    tools: ['React 19', 'TanStack Start/Router', 'React Query', 'Vite', 'Supabase', 'HTML5', 'CSS3', 'Tailwind CSS', 'Radix UI'],
  },
  {
    index: '03',
    title: 'Tooling & design',
    detail: 'Containers, version control, and visual craft',
    tools: ['Docker Desktop', 'Git', 'GitHub', 'Figma', 'Canva', 'Adobe Lightroom', 'Adobe Premiere Pro'],
  },
];

export const foundations = [
  'Data structures',
  'Algorithms',
  'Databases',
  'Operating systems',
  'Computer networking',
  'Artificial intelligence',
  'Digital Image Processing',
];

export const studyAreas = [
  {
    year: '01',
    title: 'Programming foundations',
    topics: 'C · Digital systems · Discrete mathematics · Calculus · Linear algebra',
  },
  {
    year: '02',
    title: 'Data & software design',
    topics: 'Data structures · Algorithms · OOP · Databases · Computer architecture',
  },
  {
    year: '03',
    title: 'Systems & networks',
    topics: 'Operating systems · Networking · Software engineering · Embedded systems',
  },
  {
    year: '04',
    title: 'Intelligence & visual computing',
    topics: 'AI · Compilers · Graphics · Security · Digital Image Processing elective',
  },
];

export const projects = [
  {
    index: '01',
    type: 'SOLO PROJECT · SEP 2025 – PRESENT',
    title: 'Neo Cash AI',
    description:
      'A cashless campus finance app built solo — handling student admission checks, admin approvals, role-based access, wallets, fee workflows, and partial-payment tracking.',
    note: 'The in-app AI help chat is currently a prototype; live model integration is next.',
    stack: ['React 19', 'TypeScript', 'TanStack Start/Router', 'Supabase', 'React Query', 'Figma'],
    href: SITE_LINKS.neoCashRepo,
    video: {
      isDefault: true,
    },
  },
  {
    index: '02',
    type: 'PERSONAL BUILD',
    title: 'Personal Portfolio',
    description:
      'This site — designed and coded from scratch in React 19 and custom CSS with a monochrome editorial grid, lamp-switched day/night themes, and responsive layouts.',
    stack: ['React 19', 'JavaScript', 'Vite 6', 'HTML5', 'CSS3'],
    href: SITE_LINKS.portfolioRepo,
    video: {
      src: '/videos/portfolio-demo.mp4',
      poster: '/images/portfolio-demo-poster.png',
      posterWidth: 1440,
      posterHeight: 900,
      ariaLabel: 'Personal Portfolio day and night mode animated walkthrough',
      playLabel: 'Play demo ▶',
      pauseLabel: 'Pause demo ❚❚',
      playAriaLabel: 'Play Personal Portfolio walkthrough video',
      pauseAriaLabel: 'Pause Personal Portfolio walkthrough video',
    },
  },
];

export const kernelValues = [
  { v: '0', active: false },
  { v: '-1', active: false },
  { v: '0', active: false },
  { v: '-1', active: false },
  { v: '+4', active: true },
  { v: '-1', active: false },
  { v: '0', active: false },
  { v: '-1', active: false },
  { v: '0', active: false },
];

/* Brand accent colors shown when hovering tool tags (monochrome at rest) */
export const TOOL_BRANDS = {
  JavaScript: { bg: '#f7df1e', fg: '#171816' },
  TypeScript: { bg: '#3178c6', fg: '#ffffff' },
  Python: { bg: '#3776ab', fg: '#ffffff' },
  Java: { bg: '#d11f20', fg: '#ffffff' },
  C: { bg: '#4f5db5', fg: '#ffffff' },
  'C++': { bg: '#00599c', fg: '#ffffff' },
  SQL: { bg: '#e38c00', fg: '#171816' },
  PostgreSQL: { bg: '#336791', fg: '#ffffff' },
  MySQL: { bg: '#00758f', fg: '#ffffff' },
  SQLite: { bg: '#0b6fb5', fg: '#ffffff' },
  'React 19': { bg: '#087ea4', fg: '#ffffff' },
  'TanStack Start/Router': { bg: '#dc2626', fg: '#ffffff' },
  'React Query': { bg: '#d61f33', fg: '#ffffff' },
  Vite: { bg: '#535bf2', fg: '#ffffff' },
  'Vite 6': { bg: '#535bf2', fg: '#ffffff' },
  Supabase: { bg: '#3ecf8e', fg: '#111210' },
  HTML5: { bg: '#c93e18', fg: '#ffffff' },
  CSS3: { bg: '#1572b6', fg: '#ffffff' },
  'Tailwind CSS': { bg: '#06b6d4', fg: '#111210' },
  'Radix UI': { bg: '#161618', fg: '#ffffff' },
  'Docker Desktop': { bg: '#0b6fb8', fg: '#ffffff' },
  Git: { bg: '#cf371b', fg: '#ffffff' },
  GitHub: { bg: '#24292e', fg: '#ffffff' },
  Figma: { bg: '#7c3aed', fg: '#ffffff' },
  Canva: { bg: '#00c4cc', fg: '#111210' },
  'Adobe Lightroom': { bg: '#31a8ff', fg: '#111210' },
  'Adobe Premiere Pro': { bg: '#9999ff', fg: '#111210' },
};
