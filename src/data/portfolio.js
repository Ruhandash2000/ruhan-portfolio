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
  },
  {
    index: '02',
    type: 'PERSONAL BUILD',
    title: 'Personal Portfolio',
    description:
      'This site — designed and coded from scratch in React 19 and custom CSS with a monochrome editorial grid, lamp-switched day/night themes, and responsive layouts.',
    stack: ['React 19', 'JavaScript', 'Vite 6', 'HTML5', 'CSS3'],
    href: SITE_LINKS.portfolioRepo,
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
