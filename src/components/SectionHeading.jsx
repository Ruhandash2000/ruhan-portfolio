export function SectionHeading({ number, eyebrow, title, accent, summary }) {
  return (
    <div className="section-heading">
      <div className="section-heading__meta">
        <span>{number}</span>
        <span className="meta-sep" aria-hidden="true">/</span>
        <span>{eyebrow}</span>
      </div>
      <div className="section-heading__main">
        <h2>
          {title}
          {accent && <> <em className="editorial-italic">{accent}</em></>}
        </h2>
        {summary && <p>{summary}</p>}
      </div>
    </div>
  );
}
