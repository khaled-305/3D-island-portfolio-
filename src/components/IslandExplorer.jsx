import { Component, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { MathUtils, PCFSoftShadowMap } from "three";
import { Bird } from "../models/Bird";
import { Island } from "../models/Island";
import { Plane } from "../models/Plane";
import CourtyardActivity from "./CourtyardActivity";

const HOME_ANGLE = -Math.PI / 2;
const LANDMARK_ARC = Math.PI / 2;
const ELEVATION = Math.atan2(26, 86);

class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onUnavailable?.(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function Miniature({ motion, exploring, active, onReady, onUnavailable, portrait, onCourtyardReady }) {
  const { size, camera, gl } = useThree();
  const orbit = useRef();
  const [visited, setVisited] = useState(exploring);
  const [loaded, setLoaded] = useState(false);
  const loadedModel = useCallback(() => setLoaded(true), []);
  const reveal = useRef({ value: 0 });
  const dissolve = useRef(0);
  const returning = useRef(false);
  useLayoutEffect(() => {
    if (exploring) setVisited(true);
    returning.current = !exploring && visited;
    if (loaded && exploring) onReady();
  }, [exploring, loaded, onReady, visited]);
  const frame = useMemo(() => {
    // The authored island is 55 × 36 × 59 units. Allow room for its garden
    // across a complete revolution, including portrait and tablet layouts.
    const zoom = Math.min(size.width / 73, size.height / 55);
    const height = size.height / zoom;
    return {
      width: size.width / zoom,
      height,
      zoom,
      screenY: (fraction, depth) => 8 + (fraction * height + depth * Math.sin(ELEVATION)) / Math.cos(ELEVATION),
    };
  }, [size.width, size.height]);

  useLayoutEffect(() => {
    camera.position.set(0, 34, 86);
    camera.lookAt(0, 8, 0);
    camera.zoom = frame.zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }, [camera, frame]);

  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", onUnavailable);
    return () => canvas.removeEventListener("webglcontextlost", onUnavailable);
  }, [gl, onUnavailable]);

  useFrame((_, elapsed) => {
    const delta = Math.min(0.06, elapsed);
    const state = motion.current;
    const target = exploring && loaded ? 1 : 0;
    const previous = dissolve.current;
    dissolve.current = active
      ? MathUtils.clamp(previous + Math.sign(target - previous) * elapsed / 0.55, 0, 1)
      : target;
    reveal.current.value = MathUtils.smoothstep(dissolve.current, 0, 1);
    orbit.current.visible = exploring || dissolve.current > 0;
    if (returning.current && dissolve.current === 0) {
      state.angle = state.target = state.velocity = 0;
      returning.current = false;
    }
    const angle = MathUtils.damp(state.angle, state.target, state.dragging ? 22 : 5.8, delta);
    if (orbit.current.visible && (previous !== dissolve.current || Math.abs(angle - state.angle) > 0.00001)) {
      gl.shadowMap.needsUpdate = true;
    }
    state.velocity = delta > 0 ? (angle - state.angle) / delta : 0;
    state.angle = angle;
    orbit.current.rotation.y = HOME_ANGLE + angle;
  }, -1);

  return (
    <>
      <hemisphereLight args={["#e6f1fa", "#a58b66", 1.18]} />
      <directionalLight position={[-32, 46, 29]} intensity={2.5} color="#ffe3b4"
        castShadow={visited} shadow-mapSize-width={1024} shadow-mapSize-height={1024}
        shadow-camera-left={-44} shadow-camera-right={44} shadow-camera-top={42}
        shadow-camera-bottom={-40} shadow-camera-far={150} shadow-normalBias={0.055}
        shadow-bias={-0.0002} />
      <directionalLight position={[12, 18, -32]} intensity={0.52} color="#cadfeb" />
      <directionalLight position={[5, -14, 27]} intensity={0.52} color="#ddd1b9" />
      <group ref={orbit} rotation={[0, HOME_ANGLE, 0]}>
        {(visited || exploring) && <Suspense fallback={null}><Island reveal={reveal.current} onReady={loadedModel} /></Suspense>}
      </group>
      <CourtyardActivity portrait={portrait} frame={frame} orbit={orbit} reveal={reveal} active={active} onReady={onCourtyardReady} />
      <SceneBoundary><Suspense fallback={null}><Plane motion={motion} frame={frame} /></Suspense></SceneBoundary>
      <SceneBoundary><Suspense fallback={null}><Bird frame={frame} /></Suspense></SceneBoundary>
    </>
  );
}

export default function IslandExplorer({ exploring = true, active = true, turnRequest, onReady, onUnavailable, portrait, onCourtyardReady }) {
  const motion = useRef({ angle: 0, target: 0, velocity: 0, dragging: false });
  const pointer = useRef(null);
  const callbacks = useRef({ onReady, onUnavailable });
  callbacks.current = { onReady, onUnavailable };
  const ready = useCallback(() => callbacks.current.onReady?.(), []);
  const unavailable = useCallback(() => callbacks.current.onUnavailable?.(), []);
  const lastTurn = useRef(null);

  useEffect(() => {
    if (exploring) return;
    pointer.current = null;
    motion.current.dragging = false;
  }, [exploring]);

  useEffect(() => {
    if (!turnRequest || lastTurn.current === turnRequest.id) return;
    lastTurn.current = turnRequest.id;
    const state = motion.current;
    state.target = (Math.round(state.target / LANDMARK_ARC) + turnRequest.step) * LANDMARK_ARC;
  }, [turnRequest]);

  const start = (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, angle: motion.current.angle };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const move = (event) => {
    const drag = pointer.current;
    if (drag?.id !== event.pointerId) return;
    const distance = event.clientX - drag.x;
    const state = motion.current;
    if (!state.dragging && (Math.abs(distance) < 8 || Math.abs(distance) < Math.abs(event.clientY - drag.y) * 1.2)) return;
    state.dragging = true;
    state.target = drag.angle + (distance / event.currentTarget.clientWidth) * Math.PI * 2;
  };

  const finish = (event) => {
    if (pointer.current?.id !== event.pointerId) return;
    pointer.current = null;
    const state = motion.current;
    if (state.dragging) {
      const travel = state.target + MathUtils.clamp(state.velocity * 0.085, -0.35, 0.35);
      state.target = Math.round(travel / LANDMARK_ARC) * LANDMARK_ARC;
      state.dragging = false;
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  return (
    <div aria-hidden="true" style={{ width: "100%", height: "100%", touchAction: "pan-y" }}
      onPointerDown={start} onPointerMove={move} onPointerUp={finish}
      onPointerCancel={finish} onLostPointerCapture={finish}>
      <SceneBoundary onUnavailable={unavailable}>
        <Canvas orthographic camera={{ near: 1, far: 220 }}
          frameloop={active ? "always" : "demand"} dpr={[1, 1.5]}
          gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
          shadows={{ type: PCFSoftShadowMap }}>
          <Miniature motion={motion} exploring={exploring} active={active} onReady={ready} onUnavailable={unavailable} portrait={portrait} onCourtyardReady={onCourtyardReady} />
        </Canvas>
      </SceneBoundary>
    </div>
  );
}
