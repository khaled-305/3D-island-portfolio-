import { Suspense, useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { MathUtils, PCFSoftShadowMap, Vector3 } from "three";
import { Bird } from "../models/Bird";
import Flight from "./Flight";
import { Island } from "../models/Island";
import CourtyardActivity from "./CourtyardActivity";
import SceneLoop from "./SceneLoop";
import Icon from "./Icon";

const HOME_ANGLE = -Math.PI / 2;
// The three smaller outcrops each act as a waypoint into one case study.
const stops = [
  { position: [18, 4, 26], title: "Bulkflare", slug: "scaling-bulkflare" },
  { position: [-23, 5, 13.5], title: "AI code review", slug: "engineering-review-tools" },
  { position: [-18.6, 4, -21.7], title: "Hospital APIs", slug: "hospital-management-backend" },
];

function Miniature({ orbit, active, exploring, onReady, markers }) {
  const { size, camera, gl, invalidate } = useThree();
  const model = useRef();
  const clock = useRef(0);
  const bearing = useRef(0);
  const updateMarkers = useRef(true);

  useLayoutEffect(() => {
    // A fixed 88 × 70 artboard keeps the live scene and its poster registered.
    camera.fov = 2 * MathUtils.radToDeg(Math.atan(35 / Math.hypot(51, 132)));
    camera.updateProjectionMatrix();
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    updateMarkers.current = true;
    invalidate();
  }, [camera, gl, size.width, size.height, invalidate]);

  useLayoutEffect(() => {
    const control = orbit.current;
    control.invalidate = invalidate;
    return () => { control.invalidate = null; };
  }, [orbit, invalidate]);

  useLayoutEffect(() => {
    updateMarkers.current = true;
    invalidate();
  }, [exploring, invalidate]);

  useFrame((_, elapsed) => {
    // Dolly past the near shore. Moving the camera keeps the island's
    // shadow map cached until visitors actually turn the island.
    if (active && !exploring) clock.current += Math.min(elapsed, .08);
    const t = clock.current;
    bearing.current = .26 * Math.sin(t * .42 - .6);
    const distance = 131 + 4 * Math.cos(t * .48);
    camera.position.set(Math.sin(bearing.current) * distance,
      50 + 6 * Math.sin(t * .37), Math.cos(bearing.current) * distance);
    camera.lookAt(0, 4, 0);
    camera.updateMatrixWorld();

    const { angle, tilt, dragging } = orbit.current;
    const rotation = model.current.rotation;
    const target = HOME_ANGLE + angle;
    if (target === rotation.y && tilt === rotation.x) return;
    const ease = (value, goal) => !active || Math.abs(value - goal) < .0001
      ? goal
      : MathUtils.damp(value, goal, dragging ? 24 : 7, Math.min(elapsed, .08));
    rotation.y = ease(rotation.y, target);
    rotation.x = ease(rotation.x, tilt);
    gl.shadowMap.needsUpdate = true;
    updateMarkers.current = true;
    if (rotation.y !== target || rotation.x !== tilt) invalidate();
  }, -1);

  // Reproject only when the camera or island moves. Hide links on the far
  // side so they don't float through the buildings or catch keyboard focus.
  const point = useRef(new Vector3());
  useFrame(() => {
    if (!exploring || !markers.current || !updateMarkers.current) return;
    updateMarkers.current = false;
    stops.forEach(({ position }, index) => {
      const el = markers.current.children[index];
      const world = model.current.localToWorld(point.current.fromArray(position));
      el.hidden = world.z * Math.cos(bearing.current) + world.x * Math.sin(bearing.current) < -3;
      if (el.hidden) return;
      const { x, y } = world.project(camera);
      el.style.left = `${(1 + x) * 50}%`;
      el.style.top = `${(1 - y) * 50}%`;
      el.style.setProperty("--align", `${MathUtils.clamp(50 + x * 48, 8, 92)}%`);
    });
  });

  return (
    <>
      <fog attach="fog" args={["#ffce89", 149, 239]} />
      <hemisphereLight args={["#cee7ff", "#94776a", 1.14]} />
      <directionalLight position={[-47, 40, 17]} intensity={2.95} color="#ffda9c"
        castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024}
        shadow-camera-left={-44} shadow-camera-right={44} shadow-camera-top={42}
        shadow-camera-bottom={-40} shadow-camera-far={150} shadow-normalBias={0.055}
        shadow-bias={-0.0002} />
      <directionalLight position={[10, 12, -34]} intensity={1.6} color="#ffb663" />
      <directionalLight position={[5, -12, 27]} intensity={0.55} color="#abd7ff" />
      <Flight active={active} />
      <Bird active={active} />
      <group ref={model} rotation={[0, HOME_ANGLE, 0]}>
        <Island active={active} onReady={onReady} />
        <CourtyardActivity active={active} />
      </group>
    </>
  );
}

export default function IslandExplorer({ orbit, active, exploring, onReady, onUnavailable }) {
  const markers = useRef();
  return (
    <>
      <Canvas camera={{ near: 1, far: 220 }}
        frameloop="demand" dpr={[1.25, 1.5]} aria-hidden="true"
        gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
        shadows={{ type: PCFSoftShadowMap }}>
        <SceneLoop maxFps={60} active={active} onUnavailable={onUnavailable} />
        <Suspense fallback={null}>
          <Miniature exploring={exploring} orbit={orbit} active={active} onReady={onReady} markers={markers} />
        </Suspense>
      </Canvas>
      <nav hidden={!exploring} className="island-waypoints" aria-label="Island case studies" ref={markers}>
        {stops.map(stop => (
          <Link key={stop.slug} hidden to={`/projects/${stop.slug}`}>
            <span>{stop.title} <Icon name="arrowUpRight" size={15} /></span>
          </Link>
        ))}
      </nav>
    </>
  );
}
