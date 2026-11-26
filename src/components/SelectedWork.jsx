import { Link } from "react-router-dom";
import { caseStudies } from "../constants";
import "../work.css";

export function CaseVisual({ slug }) {
  if (slug === "scaling-bulkflare") {
    return (
      <figure className="case-figure case-figure--latency" aria-label="Database query response time fell from 300 milliseconds to under 100 milliseconds.">
        <figcaption>Database query response</figcaption>
        <div className="latency-measure">
          <div><span>Before</span><b>300 ms</b></div>
          <i className="latency-before" />
        </div>
        <div className="latency-measure">
          <div><span>After</span><b>&lt;100 ms</b></div>
          <i className="latency-after" />
        </div>
      </figure>
    );
  }

  if (slug === "engineering-review-tools") {
    return (
      <figure className="case-figure case-figure--review" aria-label="Manual code review time reduced by 30 percent.">
        <figcaption>Engineering workflow</figcaption>
        <div className="review-measure">
          <span className="review-ring" aria-hidden="true" />
          <div><b>30<span>%</span></b><span>less manual review time</span></div>
        </div>
      </figure>
    );
  }

  return (
    <figure className="case-figure case-figure--api" aria-label="REST and GraphQL APIs for a hospital management system with authentication, data schemas, and integrations.">
      <figcaption>Hospital management system</figcaption>
      <div className="api-diagram" aria-hidden="true">
        <b>REST <span>/</span> GraphQL</b>
        <div className="api-parts"><span>Authentication</span><span>Data schemas</span><span>Integrations</span></div>
      </div>
    </figure>
  );
}

export function CaseCards({ studies, heading: Heading = "h3" }) {
  return (
    <div className="work-grid">
      {studies.map((study) => (
        <article className="work-card" key={study.slug}>
          <Link to={`/projects/${study.slug}`} aria-label={`Read case study: ${study.title}`}>
            <CaseVisual slug={study.slug} />
            <div className="work-card-description">
              <p className="work-category">{study.discipline}</p>
              <Heading className="work-card-title">{study.title}</Heading>
              <p className="work-summary">{study.summary}</p>
              <span className="case-read">Read case study <span aria-hidden="true">→</span></span>
            </div>
          </Link>
        </article>
      ))}
    </div>
  );
}

export default function SelectedWork() {
  return (
    <section id="selected-work" className="work-home" aria-labelledby="selected-work-title">
      <div className="work-container">
        <div className="work-section-heading">
          <h2 id="selected-work-title">Selected work</h2>
          <Link className="work-text-link" to="/projects">All projects <span aria-hidden="true">→</span></Link>
        </div>
        <CaseCards studies={caseStudies.slice(0, 2)} />
      </div>
    </section>
  );
}
