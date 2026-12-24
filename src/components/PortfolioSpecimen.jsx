import { BrandMark } from './Icons.jsx';

export function PortfolioSpecimen() {
  return (
    <div className="project-art project-art--specimen" aria-hidden="true">
      <span className="project-art__index">02</span>
      <div className="specimen-sheet">
        <div className="specimen-sheet__top">
          <BrandMark className="brand-mark--specimen" />
          <span className="specimen-mode">LIGHT · DARK</span>
        </div>
        <div className="specimen-sheet__grid">
          <div className="specimen-cell specimen-cell--type">
            <span>EDITORIAL SYSTEM</span>
            <strong>Monochrome<br /><em>Craft.</em></strong>
          </div>
          <div className="specimen-cell specimen-cell--meta">
            <span>REACT 19</span>
            <span>VITE 6</span>
            <span>DAY / NIGHT</span>
          </div>
        </div>
      </div>
      <span className="project-art__label">Design system</span>
    </div>
  );
}
