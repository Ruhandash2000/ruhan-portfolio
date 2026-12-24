# Ruhan — Portfolio

A React 19 + Vite 6 monochrome editorial portfolio for Ruhan Dash Dibya (Backend Systems & UI/UX Design), featuring a custom adaptive monogram logo, an interactive lamp-switched Day/Night theme, responsive desktop/tablet/mobile layouts, and an animated Morph presentation demo for Neo Cash AI.

## Project structure

- `src/data/portfolio.js` — Single source of truth for links, navigation, skills, projects, and curriculum data.
- `src/hooks/` — `useTheme.js` (Day/Night persistence) and `useActiveSection.js` (scroll-spy navigation).
- `src/components/` — `SiteHeader.jsx`, `LampToggle.jsx`, `ProjectDemoVideo.jsx`, `PortfolioSpecimen.jsx`, `SectionHeading.jsx`, `SiteFooter.jsx`, and `Icons.jsx`.
- `src/styles.css` — Monochrome editorial grid, theme tokens, and responsive breakpoints.
- `public/documents/Ruhan_Dash_Dibya_Resume.pdf` — Downloadable PDF resume.
- `public/videos/neo-cash-ai-demo.mp4` — Seamless looping Neo Cash AI presentation walkthrough.
- `reference/portfolio-style-reference.webp` — Preserved design reference (not used as a public site asset).

## Run locally

1. Install dependencies: `npm install`
2. Start development server: `npm run dev`
3. Build for production: `npm run build`
