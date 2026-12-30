# Ruhan — Portfolio

A React 19 + Vite 6 monochrome editorial portfolio for Ruhan Dash Dibya (Backend Systems & UI/UX Design), hosted on Cloudflare Workers (`worker/index.js` + static assets), featuring self-hosted WOFF2 fonts (`Instrument Serif` + `Inter`), AVIF/WebP `<picture>` media, an alternating Day/Night theme with a lamp-switch View Transition, Lenis smooth scrolling with deep-link hash support, and a synchronized Web Audio experience.

## Codebase Map

```text
├── wrangler.jsonc                   # Cloudflare Workers + Assets config (404-page, run_worker_first)
├── worker/
│   ├── index.js                     # Streaming byte-range Worker for /videos/* & /Music/* + security headers
│   ├── index.test.js                # Node built-in test suite for Range, 416, If-Range, 405 & headers
│   └── asset-sizes.js               # Auto-generated build-time byte size manifest
├── scripts/
│   ├── generate-asset-sizes.mjs     # Generates worker/asset-sizes.js before vite build
│   └── sync-github.mjs              # Updates src/data/github-sync.json via GitHub API (CI)
├── public/
│   ├── _headers                     # Strict CSP (self-only), HSTS, nosniff, DENY & immutable /assets/* cache
│   ├── 404.html / 404.css           # Custom monochrome 404 page
│   ├── theme-init.js                # Blocking theme initializer + active-theme AVIF portrait preload
│   ├── fonts/                       # Self-hosted WOFF2 fonts (Instrument Serif, Inter)
│   ├── images/                      # AVIF, WebP, and PNG portraits & project posters
│   ├── videos/                      # H.264 faststart silent project demo MP4s
│   └── Music/                       # 9 AAC (.m4a) tracks for gesture-gated playback
└── src/
    ├── main.jsx                     # App entry point & CSS cascade order
    ├── App.jsx                      # LazyMotion shell, Header, memoized PortfolioMain, Footer & AudioControl
    ├── sections/
    │   ├── HeroSection.jsx          # 00 / Hero — masked display type, portrait & pointer parallax
    │   ├── AboutSection.jsx         # 01 / About — bio & quick facts rail
    │   ├── ToolkitSection.jsx       # 02 / Stack — 3-column tools grid & CSE foundations
    │   ├── WorkSection.jsx          # 03 / Work — dynamic project count, videos & GitHub auto-sync card
    │   ├── StudiesSection.jsx       # 04 / Studies — 4-year CSE overview & DIP kernel feature
    │   └── ContactSection.jsx       # 05 / Contact — email, resume download, GitHub & availability dot
    ├── components/
    │   ├── LoadingScreen.jsx        # Preloader orchestrating canvas, progress & icon-interaction hooks
    │   ├── preloader/               # preloaderConstants.js, usePreloaderCanvas, usePreloaderProgress, usePreloaderIconInteraction
    │   ├── ToolTag.jsx              # Memoized interactive brand-colored tool pill
    │   ├── SiteHeader.jsx           # Sticky header, Lenis/ResizeObserver scroll bar & mobile drawer
    │   ├── LampToggle.jsx           # Day/Night lamp switch button
    │   ├── AudioControl.jsx         # Floating Liquid Glass audio dock
    │   ├── ProjectDemoVideo.jsx     # Viewport-gated preload="none" video + AVIF/WebP poster
    │   ├── ProjectRepoSpecimen.jsx  # Editorial specimen card for synced GitHub project
    │   ├── SectionHeading.jsx       # Numbered editorial section title block
    │   ├── Reveal.jsx               # Scroll-reveal wrapper (LazyMotion m)
    │   ├── SiteFooter.jsx           # 3-column footer + audio attributions
    │   └── Icons.jsx                # ArrowIcon & adaptive BrandMark monogram
    ├── data/
    │   ├── portfolio.js             # Text, links, resume path, stack, projects & studies
    │   ├── githubSync.js            # Build-time GitHub snapshot reader & tool-group merger
    │   ├── github-sync.json         # Synced latest GitHub repo & discovered tools
    │   └── toolIcons.jsx            # 26 monochrome SVG icons
    ├── hooks/
    │   ├── useTheme.js              # Alternating Day/Night theme + circular lamp transition
    │   ├── useSmoothScroll.js       # Single autoRaf Lenis instance + deep-link hash scroll (66px offset)
    │   ├── useActiveSection.js      # IntersectionObserver scroll-spy
    │   ├── useWaterRipple.js        # Water-ripple feedback on buttons & pills
    │   ├── useMobileWave.js         # Scroll-wave & MutationObserver for dynamic elements
    │   └── usePianoHover.js         # Felt-piano hover/scroll keystroke trigger
    ├── utils/
    │   ├── audioManager.js          # Sequential 9-track AudioManager (user-gesture gated)
    │   ├── sharedAudioContext.js    # Shared Web Audio API context for lamp & piano SFX
    │   ├── lampAudio.js             # Tactile light switch ON/OFF synthesizer
    │   ├── pianoHoverAudio.js       # C-Major Pentatonic felt-piano synthesizer
    │   └── preloaderAudio.js        # Preloader catch/tension/blast synthesizer
    └── styles/
        ├── fonts.css                # Self-hosted WOFF2 @font-face + metric-matched fallbacks
        ├── tokens.css               # Color palettes (Day & Night), phone surface tokens, 1.25 type scale & reset
        ├── preloader.css            # Preloader layout, orbital rings & progress bar
        ├── sections.css             # Ordered @import index for sections/01..06
        ├── sections/                # 01-header, 02-hero, 03-about-stack, 04-work, 05-studies-dip, 06-contact-footer-audio
        ├── responsive.css           # Ordered @import index for responsive/01..04
        └── responsive/              # 01-desktop-tablet, 02-phone, 03-landscape-phone, 04-coarse-reduced-motion
```

## Run & Test Locally

1. Install dependencies: `npm ci`
2. Start Vite dev server: `npm run dev`
3. Build for production (generates `worker/asset-sizes.js` + `dist/`): `npm run build`
4. Run unit & security tests (Worker, GitHub sync, security): `npm test`
5. Run Playwright loader E2E tests: `npm run test:e2e`
6. Preview with Cloudflare Workers locally: `npm run dev:worker`

## How to edit later

| To change... | Edit file | Notes |
| :--- | :--- | :--- |
| Text, bio, studies, links | `src/data/portfolio.js` | Also update `index.html` `<noscript>` if bio or email changes. |
| Projects | `src/data/portfolio.js` | Add entries to `projects`; auto-synced repos come from `src/data/github-sync.json`. |
| Stack tools, brand colors, icons | `src/data/toolRegistry.js`, `src/data/toolIcons.jsx` | Do not add Google Cloud or Cloudflare to public skills. |
| Socials & screenshots | `src/data/socials.js`, `public/images/socials/` | Use clean visitor-view captures only (no owner banners or notifications). |
| Hero photos | `public/images/hero-portrait.{png,avif,webp}` | Dark theme uses `hero-portrait-dark.{png,avif,webp}`. |
| Demo videos & posters | `public/videos/*.mp4`, `public/images/*-poster.*` | Run `npm run build` afterwards so `worker/asset-sizes.js` stays in sync. |
| Résumé PDF | `public/documents/Ruhan_Dash_Dibya_Resume.pdf` | Keep filename identical or update `SITE_LINKS.resumePdf` in `src/data/portfolio.js`. |
| Music tracks & credits | `public/Music/*.m4a`, `src/utils/audioManager.js` | Run `npm run build` to refresh `worker/asset-sizes.js`. |
| Theme colors & tokens | `src/styles/tokens.css` | `:root` for Day, `:root[data-theme='dark']` for Night. |
| Desktop layout styles | `src/styles/sections/01..06-*.css` | One file per section; keep imports ordered in `sections.css`. |
| Tablet & phone styles | `src/styles/responsive/01..04-*.css` | Phone-only edits go in `02-phone.css` (`@media (max-width: 600px)`). |

### CSS import order (why it matters)
`src/main.jsx` loads stylesheets in strict cascade order: `tokens.css` -> `preloader.css` -> `sections.css` -> `responsive.css`. Inside `sections.css` (`01`–`06`) and `responsive.css` (`01`–`04`), later files intentionally override earlier ones—do not reorder `@import` lines unless you intend to change the cascade.

### Preview, test, commit, deploy & roll back
1. **Preview:** `npm run dev` (or `npm run build` then `npm run dev:worker` for Worker headers & byte ranges).
2. **Test:** `npm test` (worker, sync, security) and `npm run test:e2e` (Playwright loader suite).
3. **Commit:** `git add <files>` then `git commit -m "your message"`.
4. **Deploy (manual only):** `npx --no-install wrangler deploy` (or push to `main` and trigger `workflow_dispatch` on GitHub if secrets are set).
5. **Roll back:** `npx --no-install wrangler rollback`.

### Never commit
- API tokens, `.env` / `.env.*` secrets, or private keys.
- Private or owner-view screenshots (`capture-raw/`).
- Test/audit artifacts (`test-results/`, `scratch-socials-e2e/`, `docs/review-screenshots/`).
