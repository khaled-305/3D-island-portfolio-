import { Link } from "react-router-dom";

import "./site-shell.css";

export default function CTA() {
  return (
    <aside className="site-contact-invite">
      <p>Have a project in mind?</p>
      <Link to="/contact" className="site-inline-link">Discuss a project <span aria-hidden="true">↗</span></Link>
    </aside>
  );
}
