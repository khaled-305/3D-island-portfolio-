import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import SelectedWork from "../components/SelectedWork";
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
  useEffect(() => () => {
    if (!player.current) return;
    player.current.pause();
    player.current.onplaying = null;
    player.current.onpause = null;
    player.current = null;
  }, []);

  async function toggle() {
    if (!player.current) {
      player.current = new Audio(soundUrl);
      player.current.volume = 0.28;
      player.current.loop = true;
      player.current.onplaying = () => setPlaying(true);
      player.current.onpause = () => setPlaying(false);
    }
    if (!player.current.paused) {
      player.current.pause();
      return;
    }
    try {
      await player.current.play();
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  return (
    <button type="button" className="scene-tool" onClick={toggle} aria-label="Ambient sound" aria-pressed={playing}>
      <span className={'sound-bars' + (playing ? ' is-playing' : '')} aria-hidden="true"><i /><i /><i /><i /></span>
      {failed ? "Retry sound" : playing ? "Sound on" : "Sound off"}
    </button>
  );
}

export default function Home() {
  const hero = useRef(null);
  const portrait = useRef(null);
  const stage = useRef(null);
  const exploreButton = useRef(null);
  const turnId = useRef(0);
  const start = useRef(null);
  const [reduced, setReduced] = useState(() => window.matchMedia(motionQuery).matches);
  const [onScreen, setOnScreen] = useState(true);
  const [tabVisible, setTabVisible] = useState(() => !document.hidden);
  const [posterLoaded, setPosterLoaded] = useState(false);
  const [canMount, setCanMount] = useState(false);
  const [paused, setPaused] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [exploring, setExploring] = useState(false);
  const [worldReady, setWorldReady] = useState(false);
  const [courtyardReady, setCourtyardReady] = useState(false);
  const [turnRequest, setTurnRequest] = useState(null);
  const motionAvailable = !reduced && !unavailable;
  const active = onScreen && tabVisible && !paused;

  const handleUnavailable = useCallback(() => {
    setUnavailable(true);
    setExploring(false);
    setWorldReady(false);
  }, []);
  const handleReady = useCallback(() => setWorldReady(true), []);
  const handleCourtyardReady = useCallback(() => setCourtyardReady(true), []);

  useEffect(() => {
    const preference = window.matchMedia(motionQuery);
    const update = () => {
      setReduced(preference.matches);
      if (preference.matches) {
        setExploring(false);
        setWorldReady(false);
        setCourtyardReady(false);
        setTurnRequest(null);
      }
    };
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
    if (!posterLoaded || !motionAvailable || !onScreen || canMount || paused) return;
    // Let the portrait and its links paint before loading the WebGL renderer.
    if ("requestIdleCallback" in window) {
      const request = window.requestIdleCallback(() => setCanMount(true), { timeout: 1200 });
      return () => window.cancelIdleCallback(request);
    }
    const timer = window.setTimeout(() => setCanMount(true), 150);
    return () => window.clearTimeout(timer);
  }, [posterLoaded, motionAvailable, onScreen, canMount, paused]);

  function explore() {
    if (!motionAvailable) return;
    setCanMount(true);
    setPaused(false);
    setExploring(true);
  }
  function scenicView() {
    setExploring(false);
    setTurnRequest(null);
    requestAnimationFrame(() => exploreButton.current?.focus({ preventScroll: true }));
  }
  function turn(step) {
    explore();
    setTurnRequest({ step, id: ++turnId.current });
  }
  function detectDrag(event) {
    if (!start.current || start.current.id !== event.pointerId || exploring) return;
    const dx = event.clientX - start.current.x;
    const dy = event.clientY - start.current.y;
    if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      start.current = null;
      explore();
    }
  }

  return (
    <>
      <section ref={hero} className={'island-hero' + (exploring ? ' island-hero--exploring' : '') + (worldReady && exploring ? ' island-hero--orbit' : '')} aria-labelledby="home-title">
        <div className="island-atmosphere" aria-hidden="true" />
        <picture className="island-portrait">
          <source media="(max-width: 760px), (max-width: 1100px) and (max-aspect-ratio: 6/5)" srcSet="/island-daylight-mobile.webp" />
          <img ref={portrait} src="/island-daylight.webp" width="1586" height="992" fetchpriority="high" alt="Two children play fetch with two dogs on the lawn of a sunlit floating village." onLoad={() => setPosterLoaded(true)} onError={() => setPosterLoaded(true)} />
        </picture>
        {(!motionAvailable || !courtyardReady) && (
          <picture className="island-portrait courtyard-still" aria-hidden="true">
            <source media="(max-width: 760px), (max-width: 1100px) and (max-aspect-ratio: 6/5)" srcSet="/courtyard-still-mobile.webp" />
            <img src="/courtyard-still.webp" width="1586" height="992" alt="" />
          </picture>
        )}

        <div className="island-intro">
          <h1 id="home-title"><span>Chikeziem</span> <span>Nwadinobi</span></h1>
          <p className="island-role">Senior Software Engineer &amp; Technical Lead</p>
          <p className="island-proof">Backend systems serving 10 million requests a day.</p>
          <div className="island-actions">
            <a href="#selected-work" className="island-primary">Selected work <span aria-hidden="true">↓</span></a>
            <Link className="island-secondary" to="/contact">Discuss a project</Link>
          </div>
        </div>

        <div className="island-stage" ref={stage}
          role={motionAvailable ? "group" : undefined} aria-label={motionAvailable ? "Interactive island. Use left and right arrow keys to turn." : undefined}
          tabIndex={motionAvailable ? 0 : undefined}
          onPointerDownCapture={event => {
            if (event.isPrimary && event.button === 0) start.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
          }}
          onPointerMoveCapture={detectDrag} onPointerUpCapture={() => { start.current = null; }} onPointerCancelCapture={() => { start.current = null; }}
          onKeyDown={event => {
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              turn(event.key === "ArrowLeft" ? -1 : 1);
            } else if (event.key === "Escape") scenicView();
          }}>
          {canMount && motionAvailable && (
            <SceneBoundary onUnavailable={handleUnavailable}>
              <Suspense fallback={null}>
                <IslandExplorer active={active} exploring={exploring} onReady={handleReady} onUnavailable={handleUnavailable} turnRequest={turnRequest} portrait={portrait} onCourtyardReady={handleCourtyardReady} />
              </Suspense>
            </SceneBoundary>
          )}
        </div>

        <div className="island-controls">
          <div className="island-tools">
            <SoundControl />
            {motionAvailable && <button type="button" className="scene-tool motion-toggle" aria-label="Pause animation" aria-pressed={paused} onClick={() => setPaused(value => !value)}>
              <span className={paused ? "play-symbol" : "pause-symbol"} aria-hidden="true" />
              <span>{paused ? "Resume" : "Pause"}</span>
            </button>}
          </div>
          {motionAvailable && (exploring ? (
            <div className="orbit-buttons" aria-label="Island views" role="group">
              <button type="button" className="orbit-step" aria-label="Previous island view" onClick={() => turn(-1)}>←</button>
              <button type="button" className="scene-tool" onClick={scenicView}>Scenic view</button>
              <button type="button" className="orbit-step" aria-label="Next island view" onClick={() => turn(1)}>→</button>
            </div>
          ) : (
            <button type="button" className="scene-explore" ref={exploreButton} onClick={() => { explore(); stage.current?.focus({ preventScroll: true }); }}>Explore the island <span aria-hidden="true">↔</span></button>
          ))}
        </div>
        <span className="sr-only" role="status">{unavailable ? "Scenic view." : exploring ? (worldReady ? "Interactive island ready." : "Loading interactive island.") : ""}</span>
      </section>
      <SelectedWork />
    </>
  );
}
