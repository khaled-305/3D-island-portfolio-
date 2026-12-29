import { useId } from "react";
import { Link } from "react-router-dom";
import Icon from "./Icon";
import { caseStudies } from "../constants";
import "../work.css";

const visuals = {
  "scaling-bulkflare": { art: ServerStack, number: "10M", caption: "requests per day", theme: "sky" },
  "engineering-review-tools": { art: CodeReview, number: "30%", caption: "less manual review time", theme: "peach" },
  "hospital-management-backend": { art: Hospital, number: "APIs", caption: "REST & GraphQL", theme: "mint" },
};

// The server racks and all three miniature bases use the same isometric projection.
function Platform({ paint, depth = 14 }) {
  return (
    <>
      <path fill={paint.edge} d={`M-113 0v${depth}q0 3 6 6l95 48q12 6 24 0l95-48q6-3 6-6V0Z`} />
      <path fill={paint.top} stroke="white" strokeWidth="1.5" d="M-107-6-12-54Q0-60 12-54L107-6Q119 0 107 6L12 54Q0 60-12 54L-107 6Q-119 0-107-6Z" />
    </>
  );
}

function ServerStack({ paint }) {
  return (
    <>
      {[151, 112, 73].map(y => (
        <g key={y} transform={`translate(150 ${y}) scale(.8)`}>
          <Platform paint={paint} depth={35} />
          <g transform="matrix(1 .5 0 1 -96 26)">
            <path d="M0 0h23m15 0h2m13 0h2m13 0h2" stroke="var(--deep)" strokeWidth="7" strokeLinecap="round" />
            <path d="M0-1h23m15 0h2" stroke="#8dffed" strokeWidth="4" strokeLinecap="round" />
          </g>
          <path transform="matrix(1 -.5 0 1 22 53)" d="M0 0h70M0 8h70" fill="none" stroke="var(--deep)" strokeWidth="3" opacity=".55" />
        </g>
      ))}
      <g transform="matrix(.85 .42 -.68 .55 150 72)">
        <path fill={paint.screen} d="M-29 24a17 17 0 0 1-2-34 27 27 0 0 1 52-4 19 19 0 1 1 4 38Z" />
        <path d="M0 13v-28m-11 11L0-15 11-4" fill="none" stroke="white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </>
  );
}

function CodeReview({ paint }) {
  return (
    <>
      <g transform="matrix(1 -.48 0 1 76 91)">
        <rect x="-12" y="-13" width="148" height="124" rx="10" fill="var(--tone)" />
        <rect width="148" height="124" rx="10" fill={paint.screen} stroke="white" strokeWidth="3" />
        <path d="M1 24h145" stroke="white" opacity=".25" />
        <g strokeLinecap="round" fill="none" strokeWidth="6">
          <path d="M15 13h.1m11 0h.1m11 0h.1" stroke="var(--tone)" />
          <path d="M19 41h31m10 0h25M33 69h29m11 0h18M19 98h40" stroke="#ff9a64" />
          <path d="M33 55h29m11 0h39M33 83h33m11 0h28" stroke="#bceaff" />
        </g>
      </g>
      <g transform="matrix(1 -.48 0 1 219 152)">
        <circle cx="-8" cy="-7" r="37" fill="var(--deep)" />
        <circle r="37" fill={paint.top} stroke="white" strokeWidth="3" />
        <path d="M-16-1-4 11 18-12" fill="none" stroke="var(--deep)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </>
  );
}

function Hospital({ paint }) {
  return (
    <>
      <g transform="translate(150 64) scale(.64)">
        <Platform paint={paint} depth={182} />
        <g transform="matrix(1 .5 0 1 -95 27)">
          <path d="M30 0h25v28h27v25H55v27H30V53H3V28h27Z" fill="var(--accent)" />
          <path d="M0 172V99h79v73" fill={paint.screen} />
          <path d="M-7 99h93M40 99v73" stroke="white" strokeWidth="6" />
        </g>
        <g transform="matrix(1 -.5 0 1 20 64)">
          <path d="M0 0h78M0 34h78M0 68h78M0 102h78M0 136h78" stroke="var(--deep)" strokeWidth="18" strokeDasharray="19 9" />
        </g>
      </g>
      <path d="M116 61l32-16 34 16-34 17Z" fill={paint.edge} />
      <path d="M116 55l32-16 34 16-34 17Z" fill="white" />
    </>
  );
}

export function CaseVisual({ slug }) {
  const id = useId();
  if (!visuals[slug]) return null;
  const { art: Illustration, number, caption, theme } = visuals[slug];
  const paint = {
    top: `url(#${id}-top)`, edge: `url(#${id}-edge)`, screen: `url(#${id}-screen)`,
  };
  return (
    <figure className={`case-figure case-figure--${theme}`}>
      <figcaption><b>{number}</b>{caption}</figcaption>
      <svg viewBox="0 0 300 270" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-top`} x2=".9" y2="1">
            <stop stopColor="white" /><stop offset="1" stopColor="var(--tint)" />
          </linearGradient>
          <linearGradient id={`${id}-edge`}>
            <stop stopColor="var(--tone)" /><stop offset=".48" stopColor="var(--tint)" />
            <stop offset=".56" stopColor="var(--deep)" /><stop offset="1" stopColor="var(--tone)" />
          </linearGradient>
          <linearGradient id={`${id}-screen`} x2=".55" y2="1">
            <stop stopColor="#325684" /><stop offset="1" stopColor="#122345" />
          </linearGradient>
          <radialGradient id={`${id}-shadow`}>
            <stop stopColor="var(--deep)" stopOpacity=".6" /><stop offset="1" stopColor="var(--deep)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g transform="translate(150 183)">
          <ellipse cy="24" rx="142" ry="64" fill={`url(#${id}-shadow)`} />
          <Platform paint={paint} />
          <ellipse rx="108" ry="40" fill={`url(#${id}-shadow)`} />
        </g>
        <g className="case-model"><Illustration paint={paint} /></g>
      </svg>
    </figure>
  );
}

export function CaseCards({ studies, heading: Heading = "h3" }) {
  return (
    <div className="work-grid">
      {studies.map((study) => (
        <article className="work-card" key={study.slug}>
          <Link to={`/projects/${study.slug}`}>
            <CaseVisual slug={study.slug} />
            <p className="work-category">{study.discipline}</p>
            <Heading className="work-card-title">{study.title}</Heading>
            <p className="work-summary">{study.summary}</p>
            <span className="case-read">Read case study <Icon name="next" size={16} /></span>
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
          <Link className="work-text-link" to="/projects">All projects <Icon name="next" size={17} /></Link>
        </div>
        <CaseCards studies={caseStudies.slice(0, 2)} />
      </div>
    </section>
  );
}
