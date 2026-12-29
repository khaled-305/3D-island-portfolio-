import { NavLink, useLocation } from "react-router-dom";
import Icon from "./Icon";
import "./site-shell.css";

export default function Navbar() {
  const { pathname } = useLocation();
  return (
    <header className={pathname === "/" ? "site-header site-header--over-hero" : "site-header"}>
      <div className="site-header-inner">
        <NavLink to="/" end className="site-monogram" aria-label="CN, Chikeziem Nwadinobi home">
          CN<span />
        </NavLink>
        <nav className="site-navigation" aria-label="Main navigation">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/projects">Work</NavLink>
          <NavLink to="/about">About</NavLink>
          <NavLink to="/contact" className="nav-contact">
            <span className="contact-label">Get in touch</span>
            <span className="contact-short">Contact</span>
            <Icon name="arrowUpRight" size={17} stroke={2.2} />
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
