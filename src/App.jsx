import { lazy, Suspense, useEffect, useRef } from "react";
import { BrowserRouter, Link, Route, Routes, useLocation, useNavigationType } from "react-router-dom";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import { caseStudies } from "./constants";

const About = lazy(() => import("./pages/About"));
const Projects = lazy(() => import("./pages/Projects"));
const Contact = lazy(() => import("./pages/Contact"));
const titles = {
  "/": "Chikeziem Nwadinobi — Senior Software Engineer & Technical Lead",
  "/projects": "Selected work",
  "/about": "About",
  "/contact": "Get in touch",
};

function Portfolio() {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  const previousPath = useRef(pathname);
  const main = useRef(null);

  useEffect(() => {
    const path = pathname.replace(/\/$/, "") || "/";
    const heading = titles[path] ?? caseStudies.find(study => path === "/projects/" + study.slug)?.title ?? "Page not found";
    document.title = path === "/" ? heading : heading + " — Chikeziem Nwadinobi";
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    if (previousPath.current !== pathname) {
      if (!hash && navigationType !== "POP") window.scrollTo({ top: 0, behavior: "instant" });
      main.current?.focus({ preventScroll: true });
    }
    previousPath.current = pathname;
  }, [pathname, hash, navigationType]);

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Navbar />
      <main id="main-content" ref={main} tabIndex={-1}>
        <Suspense fallback={<p className="route-loading" role="status">Loading page…</p>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:slug" element={<Projects />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="*" element={<section className="missing-page"><h1>Page not found</h1><Link to="/">Return to the island</Link></section>} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </>
  );
}

export default function App() {
  return <BrowserRouter><Portfolio /></BrowserRouter>;
}
