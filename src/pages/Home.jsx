import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import SelectedWork from "../components/SelectedWork";
import HomeInfo from "../components/HomeInfo";
import Icon from "../components/Icon";
import { email, github, linkedin } from "../components/contact-links";
import githubLogo from "../assets/icons/github.svg";
import linkedinLogo from "../assets/icons/linkedin.svg";
import soundUrl from "../assets/sakura.mp3";
import "./home.css";

const IslandExplorer = lazy(() => import("../components/IslandExplorer"));
const motionQuery = "(prefers-reduced-motion: reduce)";

class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onUnavailable(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function SoundControl() {
  const player = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  async function toggle() {
    if (!player.current.paused) {
      player.current.pause();
      return;
    }
    player.current.volume = 0.28;
    try {
      await player.current.play();
      setFailed(false);
    } catch (error) {
      if (error.name !== "AbortError") setFailed(true);
    }
  }

  return (
    <>
      <audio ref={player} preload="none" loop src={soundUrl} onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <button type="button" className="sound-control" onClick={toggle} aria-pressed={playing}>
        <span className={'sound-bars' + (playing ? ' is-playing' : '')} aria-hidden="true"><i /><i /><i /><i /><i /></span>
        {failed ? "Retry sound" : playing ? "Sound on" : "Sound off"}
      </button>
    </>
  );
}

function SocialLinks() {
  return (
    <nav className="island-socials" aria-label="Connect with Chikeziem">
      <a href={github} aria-label="GitHub" target="_blank" rel="noreferrer"><img src={githubLogo} alt="" width="24" height="24" /></a>
      <a href={linkedin} aria-label="LinkedIn" target="_blank" rel="noreferrer"><img src={linkedinLogo} alt="" width="24" height="24" /></a>
      <a href={`mailto:${email}`} aria-label="Email Chikeziem"><Icon name="mail" size={24} /></a>
    </nav>
  );
}

const quarterTurn = Math.PI / 2;

export default function Home() {
  const hero = useRef(null);
  const stage = useRef(null);
  const exploreButton = useRef(null);
  const pointer = useRef(null);
  const orbit = useRef({ angle: 0, tilt: 0, dragging: false });
  const [paused, setPaused] = useState(() => window.matchMedia(motionQuery).matches || !!navigator.connection?.saveData);
  const [onScreen, setOnScreen] = useState(true);
  const [tabVisible, setTabVisible] = useState(() => !document.hidden);
  const [canMount, setCanMount] = useState(!paused && tabVisible);
  const [unavailable, setUnavailable] = useState(false);
  const [exploring, setExploring] = useState(false);
  const [worldReady, setWorldReady] = useState(false);
  const active = onScreen && tabVisible && !paused;
  const showModel = worldReady && !unavailable;

  const handleUnavailable = useCallback(() => {
    setUnavailable(true);
    setExploring(false);
  }, []);
  const handleReady = useCallback(() => setWorldReady(true), []);

  useEffect(() => {
    const preference = window.matchMedia(motionQuery);
    const update = () => setPaused(preference.matches);
    const changeVisibility = () => setTabVisible(!document.hidden);
    preference.addEventListener("change", update);
    document.addEventListener("visibilitychange", changeVisibility);
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(hero.current);
    return () => {
      preference.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", changeVisibility);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (active) setCanMount(true);
  }, [active]);

  function explore() {
    if (unavailable) return;
    setExploring(true);
    setCanMount(true);
  }

  function scenicView() {
    setExploring(false);
    // Take the short way back even after several complete turns.
    orbit.current.angle = Math.round(orbit.current.angle / (2 * Math.PI)) * 2 * Math.PI;
    orbit.current.invalidate?.();
    orbit.current.tilt = 0;
    requestAnimationFrame(() => exploreButton.current?.focus({ preventScroll: true }));
  }

  function turn(step) {
    explore();
    orbit.current.angle = (Math.round(orbit.current.angle / quarterTurn) + step) * quarterTurn;
    orbit.current.invalidate?.();
  }

  function startDrag(event) {
    if (!event.isPrimary || event.button !== 0 || unavailable || event.target.closest('a')) return;
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, start: orbit.current.angle };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function drag(event) {
    const start = pointer.current;
    if (start?.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    if (!orbit.current.dragging) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(event.clientY - start.y) * 1.2) return;
      orbit.current.dragging = true;
      explore();
    }
    orbit.current.angle = start.start + dx / event.currentTarget.clientWidth * Math.PI * 2;
    orbit.current.tilt = Math.max(-.12, Math.min(.16, (event.clientY - start.y) / event.currentTarget.clientHeight * .55));
    orbit.current.invalidate?.();
  }

  function finishDrag(event) {
    if (pointer.current?.id !== event.pointerId) return;
    if (!orbit.current.dragging && event.type === "pointerup" && !exploring) explore();
    orbit.current.dragging = false;
    orbit.current.tilt = 0;
    orbit.current.invalidate?.();
    pointer.current = null;
  }

  return (
    <>
      <section ref={hero} className={`island-hero${showModel ? ' island-hero--orbit' : ''}${active ? '' : ' is-still'}`}
        aria-labelledby="home-title" onKeyDown={event => {
          if (event.key === "Escape" && exploring) scenicView();
        }}>
        <div className="cloudscape" aria-hidden="true" />
        <HomeInfo />
        <div className="scene">
          <div className="island-stage" ref={stage}
            role={unavailable ? undefined : "group"} aria-label={unavailable ? undefined : "Island project map. Enter opens the map. Drag or use the arrow keys to turn. Escape closes the map."}
            tabIndex={unavailable ? undefined : 0}
            onPointerDown={startDrag} onPointerMove={drag} onPointerUp={finishDrag}
            onPointerCancel={finishDrag} onLostPointerCapture={finishDrag}
            onKeyDown={event => {
              if (event.target !== event.currentTarget) return;
              if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                event.preventDefault();
                turn(event.key === "ArrowLeft" ? -1 : 1);
              } else if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                if (exploring) scenicView();
                else explore();
              }
            }}>
            <picture className="island-portrait">
              <source media="(max-width: 720px)" srcSet="/island-pocket.webp" />
              <img src="/island-poster.webp" width="1320" height="1050"
                alt="A red biplane flies over a floating village with a windmill, a waterfall and children playing fetch." draggable="false" fetchpriority="high" />
            </picture>
            {canMount && !unavailable && (
              <div className="orbit-canvas">
                <SceneBoundary onUnavailable={handleUnavailable}>
                  <Suspense fallback={null}>
                    <IslandExplorer active={active && worldReady} exploring={exploring} orbit={orbit} onReady={handleReady} onUnavailable={handleUnavailable} />
                  </Suspense>
                </SceneBoundary>
              </div>
            )}
          </div>
        </div>
        <div className="island-controls">
          <SocialLinks />
          <div className="island-tools">
            <SoundControl />
            {!unavailable && <button type="button" className="motion-toggle" aria-label={paused ? "Resume animation" : "Pause animation"} onClick={() => setPaused(value => !value)}>
              <Icon name={paused ? "play" : "pause"} stroke={3} size={19} />
            </button>}
          </div>
          {!unavailable && (exploring ? (
            <div className="orbit-buttons" aria-label="Island views" role="group">
              <button type="button" className="orbit-step" aria-label="Previous island view" onClick={() => turn(-1)}><Icon name="previous" size={16} /></button>
              <button type="button" className="exit-orbit" onClick={scenicView}>{worldReady ? "Close map" : "Cancel"}</button>
              <button type="button" className="orbit-step" aria-label="Next island view" onClick={() => turn(1)}><Icon name="next" size={16} /></button>
            </div>
          ) : (
            <button type="button" className="scene-explore" ref={exploreButton} onClick={() => { explore(); stage.current?.focus({ preventScroll: true }); }}>
              <Icon name="map" size={19} stroke={1.8} />Project map
            </button>
          ))}
        </div>
        <span className={exploring && !worldReady ? "scene-loading" : "sr-only"} role="status">
          {unavailable ? "3D unavailable. Showing the scenic view." : exploring ? (worldReady ? "Interactive island ready." : "Loading island…") : ""}
        </span>
      </section>
      <SelectedWork />
    </>
  );
}
