import { memo } from 'react';
import { m } from 'motion/react';
import { TOOL_BRANDS } from '../data/portfolio.js';
import { getToolIcon } from '../data/toolIcons.jsx';

const EASE = [0.22, 1, 0.36, 1];

export const ToolTag = memo(function ToolTag({ tool, delay, amount }) {
  const brand = TOOL_BRANDS[tool];
  const icon = getToolIcon(tool);
  return (
    <m.span
      className={tool === 'React 19' ? 'tag tag--interactive tag--react' : 'tag tag--interactive'}
      style={brand ? { '--tag-bg': brand.bg, '--tag-fg': brand.fg } : undefined}
      initial={{ opacity: 0, x: -8, y: 8 }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, amount }}
      transition={{ duration: 0.38, delay, ease: EASE }}
    >
      <span className="tag__sheen" aria-hidden="true" />
      {icon && <span className="tag__icon" aria-hidden="true">{icon}</span>}
      <span className="tag__label">{tool}</span>
    </m.span>
  );
});
