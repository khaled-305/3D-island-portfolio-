import { NavLink, useLocation } from "react-router-dom";

import "./site-shell.css";

export default function Navbar() {
  const { pathname } = useLocation();

  return (
    <header className={`site-header${pathname === "/" ? " site-header--over-hero" : ""}`}>
      <div className="site-header-inner">
        <NavLink to="/" end className="site-monogram" aria-label="Chikeziem Nwadinobi, home">
          CN
        </NavLink>
        <nav className="site-navigation" aria-label="Main navigation">
          <NavLink to="/projects">Work</NavLink>
          <NavLink to="/about">About</NavLink>
          <NavLink to="/contact">Contact</NavLink>
          <a href="/Chikeziem-Nwadinobi-CV.pdf" download aria-label="Download CV (PDF)">CV <span aria-hidden="true">↓</span></a>
        </nav>
      </div>
    </header>
  );
}
