import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";

import { email, github, linkedin } from "../components/contact-links";
import Icon from "../components/Icon";
import "../components/site-shell.css";

const ContactFox = lazy(() => import("../components/ContactFox"));

class FoxBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onUnavailable();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function IslandFox() {
  const stage = useRef(null);
  const [visible, setVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [available, setAvailable] = useState(true);
  const onReady = useCallback(() => setReady(true), []);
  const onUnavailable = useCallback(() => setAvailable(false), []);
  const animate = available && !reducedMotion;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => {
      setReducedMotion(media.matches);
      setReady(false);
    };
    media.addEventListener("change", onChange);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(stage.current);
    return () => {
      media.removeEventListener("change", onChange);
      observer.disconnect();
    };
  }, []);

  return (
    <figure className="contact-fox">
      <div className="contact-fox-stage" ref={stage} aria-hidden="true">
        <img className="contact-fox-still" hidden={animate && ready} src="/island-fox.webp" alt="" />
        {animate && (visible || ready) && (
          <FoxBoundary onUnavailable={onUnavailable}>
            <Suspense fallback={null}><ContactFox active={visible && !paused} onReady={onReady} onUnavailable={onUnavailable} /></Suspense>
          </FoxBoundary>
        )}
      </div>
      <figcaption>
        <span><a href="https://sketchfab.com/3d-models/fox-f372c04de44640fbb6a4f9e4e5845c78">Fox by victory_mirosya</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY</a></span>
        {animate && ready && (
          <button type="button" onClick={() => setPaused(!paused)}>
            {paused ? "Play animation" : "Pause animation"}
          </button>
        )}
      </figcaption>
    </figure>
  );
}

export default function Contact() {
  return (
    <section className="contact-page" aria-labelledby="contact-heading">
      <div className="contact-layout">
        <div className="contact-copy">
          <h1 id="contact-heading">Get in touch.</h1>
          <p className="contact-intro">Have a project in mind or a senior engineering role to discuss? Tell me about the team, the problem, and where I can help.</p>
          <a className="contact-email" href={`mailto:${email}`}>{email}<Icon name="arrowUpRight" size="0.92em" /></a>
          <div className="contact-channels">
            <a href="tel:+2348164993630">+234 816 499 3630</a>
            <a href={linkedin}>LinkedIn <Icon name="arrowUpRight" size={15} /></a>
            <a href={github}>GitHub <Icon name="arrowUpRight" size={15} /></a>
          </div>
        </div>
        <IslandFox />
      </div>
    </section>
  );
}
