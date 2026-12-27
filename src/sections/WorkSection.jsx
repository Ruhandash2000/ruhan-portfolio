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
  return `${count} builds`;
}

export const WorkSection = memo(function WorkSection({ visibleProjects }) {
  const countLabel = formatBuildCount(visibleProjects.length);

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
      <div className={visibleProjects.length === 3 ? 'project-grid project-grid--three' : 'project-grid'}>
        {visibleProjects.map((project, idx) => (
          <m.article
            className="project-card"
            key={project.index}
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT}
            transition={{ duration: 0.62, delay: idx * 0.1, ease: EASE }}
          >
            {project.index === '01' ? (
              <ProjectDemoVideo />
            ) : project.index === '02' ? (
              <ProjectDemoVideo
                index="02"
                src="/videos/portfolio-demo.mp4"
                poster="/images/portfolio-demo-poster.png"
                posterWidth={1440}
                posterHeight={900}
                ariaLabel="Personal Portfolio day and night mode animated walkthrough"
                playLabel="Play demo ▶"
                pauseLabel="Pause demo ❚❚"
                playAriaLabel="Play Personal Portfolio walkthrough video"
                pauseAriaLabel="Pause Personal Portfolio walkthrough video"
              />
            ) : (
              <ProjectRepoSpecimen project={project} />
            )}
            <div className="project-info">
              <div className="project-info__meta">
                <span>{project.type}</span>
                <span>{project.index} / 0{visibleProjects.length}</span>
              </div>
              <h3>{project.title}</h3>
              <p>{project.description}</p>
              {project.note && <p className="project-note">{project.note}</p>}
              <div className="project-stack" aria-label={project.title + ' technologies'}>
                {project.stack.map((tool, toolIdx) => (
                  <ToolTag key={tool} tool={tool} delay={0.06 + toolIdx * 0.05} amount={0.2} />
                ))}
              </div>
              {project.href && (
                <a className="project-link" href={project.href} target="_blank" rel="noreferrer">
                  View GitHub repository <ArrowIcon diagonal />
                </a>
              )}
            </div>
          </m.article>
        ))}
      </div>
    </section>
  );
});
