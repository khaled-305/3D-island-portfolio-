import { Link, useParams } from "react-router-dom";
import Icon from "../components/Icon";
import { CaseCards, CaseVisual } from "../components/SelectedWork";
import { caseStudies, projects } from "../constants";
import "../work.css";

function CaseStudy({ study }) {
  return (
    <article className="work-page case-page">
      <div className="work-container">
        <Link className="work-back" to="/projects"><Icon name="previous" size={17} /> All projects</Link>
        <header className="case-overview">
          <div>
            <p className="work-category">{study.client} · {study.discipline}</p>
            <h1>{study.title}</h1>
            <p className="work-lead">{study.summary}</p>
          </div>
          <CaseVisual slug={study.slug} />
        </header>
        <dl className="case-facts">
          <div><dt>Role</dt><dd>{study.role}</dd></div>
          <div><dt>Period</dt><dd>{study.period}</dd></div>
          <div><dt>Tools &amp; methods</dt><dd>{study.technology.join(" · ")}</dd></div>
        </dl>
        <div className="case-story">
          {study.sections.map((section) => (
            <section key={section.title}>
              <h2>{section.title}</h2>
              <p>{section.text}</p>
            </section>
          ))}
          <Link to="/contact" className="work-action">{study.inquiry} <Icon name="arrowUpRight" size={18} /></Link>
        </div>
      </div>
    </article>
  );
}

export default function Projects() {
  const { slug } = useParams();

  if (slug) {
    const study = caseStudies.find((item) => item.slug === slug);
    if (study) return <CaseStudy study={study} />;
    return (
      <section className="work-page">
        <div className="work-container">
          <h1>Case study unavailable</h1>
          <Link to="/projects" className="work-text-link">Browse projects <span aria-hidden="true">→</span></Link>
        </div>
      </section>
    );
  }

  return (
    <section className="work-page projects-index">
      <div className="work-container">
        <header className="work-page-heading">
          <h1>Selected work</h1>
          <p className="work-lead">I build backend systems and tools for engineering teams. Here’s how I’ve improved database performance, code review, and API design.</p>
        </header>
        <CaseCards studies={caseStudies} heading="h2" />
        <section className="work-lab" aria-labelledby="lab-title">
          <div>
            <h2 id="lab-title">Side projects</h2>
            <p className="work-intro">Live demos and source code for my web, mobile, and 3D projects.</p>
          </div>
          <ul>
            {projects.map((project) => (
              <li key={project.name}>
                <div><h3>{project.name}</h3><p>{project.description}</p></div>
                <a href={project.link} target="_blank" rel="noreferrer" aria-label={`${project.action}: ${project.name} (opens in a new tab)`}>
                  {project.action} <Icon name="arrowUpRight" size={16} />
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </section>
  );
}
