import { Link } from "react-router-dom";
import { experiences } from "../constants";
import "../work.css";

export default function About() {
  return (
    <article className="work-page career-page">
      <div className="work-container">
        <header className="work-page-heading">
          <h1>About Chikeziem</h1>
          <p className="work-lead">I’m a senior software engineer and technical lead from Nigeria. I build backend platforms, improve the performance of existing systems, and help engineering teams spend less time on repetitive work.</p>
          <div className="career-links">
            <a className="work-action" href="/Chikeziem-Nwadinobi-CV.pdf" download>Download my CV <span aria-hidden="true">↓</span></a>
            <Link className="work-text-link" to="/contact">Get in touch <span aria-hidden="true">→</span></Link>
          </div>
        </header>
        <section className="career-section" aria-labelledby="experience-title">
          <h2 id="experience-title">Experience</h2>
          <ol className="career-history">
            {experiences.map((experience) => (
              <li key={experience.company}>
                <div className="career-date">{experience.date}</div>
                <div>
                  <h3>{experience.company}</h3>
                  <p className="career-role">{experience.title}</p>
                  <p className="work-summary">{experience.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section className="career-section" aria-labelledby="practice-title">
          <h2 id="practice-title">Engineering practice</h2>
          <dl className="career-practice">
            <div><dt>Backend &amp; platforms</dt><dd>Node.js, NestJS, TypeScript, Python, FastAPI, PostgreSQL, MongoDB, and Cloudflare infrastructure.</dd></div>
            <div><dt>Web &amp; mobile</dt><dd>React, Next.js, Vue.js, React Native, and Flutter for customer-facing web and mobile products.</dd></div>
            <div><dt>AI for engineering</dt><dd>LLM orchestration, retrieval-augmented generation, and workflow automation with the OpenAI API and LangChain.</dd></div>
            <div><dt>Mentorship</dt><dd>I’ve mentored engineers through the BuildForSDG Challenge and the Google Developer Scholarship Program.</dd></div>
          </dl>
        </section>
      </div>
    </article>
  );
}
