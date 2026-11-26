import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import birdUrl from "../assets/3d/bird.glb";

export function Bird({ frame }) {
  const { scene, animations } = useGLTF(birdUrl, false, false);
  const bird = useMemo(() => clone(scene), [scene]);
  const { actions } = useAnimations(animations, bird);
  const flyer = useRef();
  const elapsed = useRef(0);

  useEffect(() => {
    const wings = actions["Take 001"];
    wings.setEffectiveTimeScale(0.85).play();
    return () => wings.stop();
  }, [actions]);

  useFrame((_, delta) => {
    elapsed.current += Math.min(delta, 0.06);
    const t = elapsed.current * 0.16;
    const radius = frame.width * 0.27;
    const x = -frame.width * 0.065 + Math.sin(t) * radius;
    const z = -13 + Math.cos(t) * 11;
    const height = frame.screenY(0.27 + 0.035 * Math.sin(t * 2), z);
    flyer.current.position.set(x, height, z);
    flyer.current.rotation.y = Math.atan2(Math.sin(t) * 11, Math.cos(t) * radius);
    flyer.current.rotation.z = 0.055 * Math.cos(t * 2);
  });

  return <group ref={flyer} scale={Math.min(frame.width * 0.00009, 0.008)}><primitive object={bird} /></group>;
}
