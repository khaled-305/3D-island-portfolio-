import { useEffect } from "react";
import { useThree } from "@react-three/fiber";

// Only schedule frames for a visible scene. Smaller canvases run at 30 fps,
// while pointer input can still invalidate on every event.
export default function SceneLoop({ active, onUnavailable, maxFps = 30 }) {
  const { gl, invalidate, size } = useThree();
  const fps = size.width < 640 ? 30 : maxFps;
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", onUnavailable);
    return () => canvas.removeEventListener("webglcontextlost", onUnavailable);
  }, [gl, onUnavailable]);

  useEffect(() => {
    if (!active) return;
    const interval = 1000 / fps;
    let next = 0, request;
    function tick(now) {
      if (now + 1 >= next) {
        invalidate();
        next = now - next >= interval ? now + interval : next + interval;
      }
      request = requestAnimationFrame(tick);
    }
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [active, fps, invalidate]);
  return null;
}
