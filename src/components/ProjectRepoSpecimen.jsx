/* Editorial monochrome specimen preview for auto-synced Project 03 from GitHub */
export function ProjectRepoSpecimen({ project }) {
  const updatedLabel = project.updatedAt
    ? new Date(project.updatedAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }).toUpperCase()
    : 'SYNCED';

  return (
    <div className="project-art project-art--specimen">
      <span className="project-art__index" aria-hidden="true">{project.index}</span>
      <div className="specimen-frame" role="img" aria-label={`${project.title} GitHub repository preview`}>
        <div className="specimen-frame__bar">
          <span className="specimen-frame__num">{project.index}</span>
          <span className="specimen-frame__lang">GITHUB · {project.language?.toUpperCase()}</span>
          <span className="specimen-frame__date">{updatedLabel}</span>
        </div>
        <div className="specimen-frame__body">
          <div className="specimen-frame__main">
            <span className="specimen-frame__kicker">Auto-synced repository</span>
            <p className="specimen-frame__headline">
              {project.title}
            </p>
          </div>
          <div className="specimen-frame__meta">
            <span>{project.repoName}</span>
            <span>{project.stack?.[0] || project.language}</span>
            <span>PUBLIC REPO</span>
          </div>
        </div>
      </div>
      <span className="project-art__caption">GitHub Auto-Sync</span>
    </div>
  );
}
