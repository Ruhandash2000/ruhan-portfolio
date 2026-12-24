# Ruhan — Portfolio

A React 19 + Vite 6 monochrome editorial portfolio for Ruhan Dash Dibya (Backend Systems & UI/UX Design), featuring a custom adaptive monogram logo, an alternating Day/Night theme with a lamp-switch View Transition, Lenis smooth scrolling, and an animated Neo Cash AI presentation demo.

## Codebase Map (Where to Edit Anything)

```text
src/
├── main.jsx                    # App entry point & CSS cascade order
├── App.jsx                     # Main page layout (00 Hero -> 05 Contact)
├── data/
│   ├── portfolio.js            # All text, links, resume path, stack, projects & studies
│   └── toolIcons.jsx           # 26 monochrome SVG icons for the preloader orbit
├── hooks/
│   ├── useTheme.js             # Alternating Day/Night theme + circular lamp transition
│   ├── useSmoothScroll.js      # Lenis momentum smooth scroll + anchor jumps
│   ├── useActiveSection.js     # Scroll-spy active link highlighting
│   ├── useWaterRipple.js       # Water-ripple feedback on buttons & pills
│   └── useMobileWave.js        # Touch-device sequential wave & glide-pop
├── components/
│   ├── LoadingScreen.jsx       # Preloader animation, timing constants & 01%-100% bar
│   ├── SiteHeader.jsx          # Sticky navbar, mobile drawer & Escape/scroll-lock
│   ├── LampToggle.jsx          # Day/Night lamp switch button
│   ├── ProjectDemoVideo.jsx    # Viewport-aware looping Neo Cash AI video + Pause/Play
│   ├── PortfolioSpecimen.jsx   # Project 02 design-system card
│   ├── SectionHeading.jsx      # Numbered editorial section title block
│   ├── Reveal.jsx              # Scroll-reveal wrapper (Motion)
│   ├── SiteFooter.jsx          # 3-column footer + copyright mark
│   └── Icons.jsx               # Reusable ArrowIcon & adaptive BrandMark monogram
└── styles/
    ├── tokens.css              # Color palettes (Day & Night), fonts & base reset
    ├── preloader.css           # Preloader layout, orbital rings & progress bar
    ├── sections.css            # Desktop layout for Header, Hero, About..Footer
    └── responsive.css          # Desktop (>=1200), Tablet (601-1100) & Mobile (<=600)
```

## Run Locally

1. Install dependencies: `npm install`
2. Start development server: `npm run dev`
3. Build for production: `npm run build`
