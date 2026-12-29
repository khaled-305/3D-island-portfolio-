import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect } from "react";

import { Fox } from "../models/Fox";
import SceneLoop from "./SceneLoop";

function AnimatedFox({ onReady }) {
  useEffect(() => {
    const frame = requestAnimationFrame(onReady);
    return () => cancelAnimationFrame(frame);
  }, [onReady]);

  return (
    <Fox currentAnimation="idle" position={[0, 0.05, 0]} rotation={[0.065, -0.68, 0]} scale={0.56} />
  );
}

export default function ContactFox({ active, onReady, onUnavailable }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop="demand"
      camera={{ position: [0, 0, 5], fov: 60 }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
    >
      <SceneLoop active={active} onUnavailable={onUnavailable} />
      <hemisphereLight args={["#fff5df", "#907965", 1.7]} />
      <directionalLight position={[-3, 5, 5]} color="#ffe8bd" intensity={2} />
      <Suspense fallback={null}>
        <AnimatedFox onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
