import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useEffect } from "react";

import { Fox } from "../models/Fox";

function AnimatedFox({ onReady, onUnavailable }) {
  const canvas = useThree((state) => state.gl.domElement);

  useEffect(() => {
    canvas.addEventListener("webglcontextlost", onUnavailable);
    onReady();
    return () => canvas.removeEventListener("webglcontextlost", onUnavailable);
  }, [canvas, onReady, onUnavailable]);

  return (
    <Fox currentAnimation="idle" position={[0, 0.05, 0]} rotation={[0.065, -0.68, 0]} scale={0.56} />
  );
}

export default function ContactFox({ onReady, onUnavailable }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 5], fov: 60 }}
      gl={{ alpha: true, antialias: true }}
    >
      <hemisphereLight args={["#fff5df", "#907965", 1.7]} />
      <directionalLight position={[-3, 5, 5]} color="#ffe8bd" intensity={2} />
      <Suspense fallback={null}>
        <AnimatedFox onReady={onReady} onUnavailable={onUnavailable} />
      </Suspense>
    </Canvas>
  );
}
