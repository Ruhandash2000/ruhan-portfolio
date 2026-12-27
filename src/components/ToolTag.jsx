import { memo } from 'react';
import { m } from 'motion/react';
import { getToolIcon } from '../data/toolIcons.jsx';
import { getToolEntry } from '../data/toolRegistry.js';

const EASE = [0.22, 1, 0.36, 1];

export const ToolTag = memo(function ToolTag({ tool, delay, amount }) {
  const entry = getToolEntry(tool);
  const icon = getToolIcon(tool);
  const style = entry
    ? {
        '--tag-bg': entry.brandLight,
        '--tag-fg': entry.fgLight,
        '--tag-bg-dark': entry.brandDark,
        '--tag-fg-dark': entry.fgDark,
      }
    : undefined;

  return (
    <m.span
      data-tool-name={tool}
      className={tool === 'React 19' ? 'tag tag--interactive tag--react' : 'tag tag--interactive'}
      style={style}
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
