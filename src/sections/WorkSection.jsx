import { memo } from 'react';
import { m } from 'motion/react';
import { ArrowIcon } from '../components/Icons.jsx';
import { ProjectDemoVideo } from '../components/ProjectDemoVideo.jsx';
import { ProjectRepoSpecimen } from '../components/ProjectRepoSpecimen.jsx';
import { Reveal } from '../components/Reveal.jsx';
import { SectionHeading } from '../components/SectionHeading.jsx';
import { ToolTag } from '../components/ToolTag.jsx';

const EASE = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: true, amount: 0.14 };

function formatBuildCount(count) {
  if (count === 1) return 'One build';
  if (count === 2) return 'Two builds';
  if (count === 3) return 'Three builds';
  if (count === 4) return 'Four builds';
  return `${count} builds`;
}

export const WorkSection = memo(function WorkSection({ visibleProjects }) {
  const count = visibleProjects.length;
  const countLabel = formatBuildCount(count);
  const totalPadded = String(count).padStart(2, '0');
  const gridClass =
    count === 3
      ? 'project-grid project-grid--three'
      : count === 4
        ? 'project-grid project-grid--four'
        : count === 1
          ? 'project-grid project-grid--one'
          : 'project-grid';

  return (
    <section className="work-section frame-section" id="work">
      <Reveal>
        <SectionHeading
          number="03"
          eyebrow="Work"
          title="Selected"
          accent="projects."
          summary={`${countLabel} I’ve designed, engineered, and shipped from scratch.`}
        />
      </Reveal>
      <div className={gridClass}>
        {visibleProjects.map((project, idx) => (
          <m.article
            className="project-card"
            key={project.href || project.title || project.index}
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT}
            transition={{ duration: 0.62, delay: idx * 0.08, ease: EASE }}
          >
            {project.video ? (
              project.video.isDefault ? (
                <ProjectDemoVideo />
              ) : (
                <ProjectDemoVideo
                  index={project.index}
                  src={project.video.src}
                  poster={project.video.poster}
                  posterWidth={project.video.posterWidth}
                  posterHeight={project.video.posterHeight}
                  ariaLabel={project.video.ariaLabel}
                  playLabel={project.video.playLabel}
                  pauseLabel={project.video.pauseLabel}
                  playAriaLabel={project.video.playAriaLabel}
                  pauseAriaLabel={project.video.pauseAriaLabel}
                />
              )
            ) : (
              <ProjectRepoSpecimen project={project} />
            )}
            <div className="project-info">
              <div className="project-info__meta">
                <span>{project.type}</span>
                <span>{project.index} / {totalPadded}</span>
              </div>
              <h3>{project.title}</h3>
              {project.description && <p>{project.description}</p>}
              {project.note && <p className="project-note">{project.note}</p>}
              <div className="project-stack" aria-label={project.title + ' technologies'}>
                {project.stack.map((tool, toolIdx) => (
                  <ToolTag key={tool} tool={tool} delay={0.06 + toolIdx * 0.04} amount={0.2} />
                ))}
              </div>
              <div className="project-links">
                {project.href && (
                  <a className="project-link" href={project.href} target="_blank" rel="noreferrer">
                    View GitHub repository <ArrowIcon diagonal />
                  </a>
                )}
                {project.liveUrl && (
                  <a className="project-link" href={project.liveUrl} target="_blank" rel="noreferrer">
                    Live demo <ArrowIcon diagonal />
                  </a>
                )}
              </div>
            </div>
          </m.article>
        ))}
      </div>
    </section>
  );
});
