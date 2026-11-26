import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import { MathUtils, Mesh, PropertyBinding } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import planeUrl from "../assets/3d/plane.glb";

// Most of the original biplane is made of individual static pieces. Batch its opaque
// airframe while leaving the propeller and articulated meshes with the animation rig.
function batchAirframe(source, clip) {
  const plane = source.clone(true);
  plane.updateMatrixWorld(true);
  const animated = new Set(clip.tracks.map((track) => PropertyBinding.parseTrackName(track.name).nodeName));
  const airframe = [];
  plane.traverse((mesh) => {
    if (!mesh.isMesh || !mesh.material.map || mesh.material.transparent) return;
    for (let parent = mesh; parent; parent = parent.parent) {
      if (animated.has(parent.name)) return;
    }
    airframe.push(mesh);
  });
  const parts = airframe.map((mesh) => mesh.geometry.clone().applyMatrix4(mesh.matrixWorld));
  const merged = parts.length ? mergeGeometries(parts) : null;
  parts.forEach((geometry) => geometry.dispose());
  if (merged) {
    plane.add(new Mesh(merged, airframe[0].material));
    airframe.forEach((mesh) => mesh.removeFromParent());
  }
  return { plane, merged };
}

export function Plane({ motion, frame }) {
  const { scene, animations } = useGLTF(planeUrl, false, false);
  const { plane, merged } = useMemo(() => batchAirframe(scene, animations[0]), [scene, animations]);
  const rig = useRef();
  const elapsed = useRef(0);
  const { actions } = useAnimations(animations, plane);
  useEffect(() => {
    const propeller = actions["Take 001"];
    propeller.play();
    return () => { propeller.stop(); merged?.dispose(); };
  }, [actions, merged]);

  useFrame((_, delta) => {
    elapsed.current += Math.min(delta, 0.06);
    const t = elapsed.current;
    const group = rig.current;
    const yawSpeed = motion.current.velocity;
    group.rotation.z = MathUtils.damp(group.rotation.z, MathUtils.clamp(-yawSpeed * 0.065, -0.16, 0.16), 5, delta);
    group.rotation.x = 0.04 + Math.sin(t * 0.45) * 0.017;
    const z = 20;
    group.position.set(
      frame.width * (0.28 + Math.sin(t * 0.23) * 0.018),
      frame.screenY(-0.335 + Math.cos(t * 0.37) * 0.012, z),
      z,
    );
    actions["Take 001"].timeScale = 0.78 + Math.min(Math.abs(yawSpeed), 2) * 0.26;
  });

  return (
    <group ref={rig} rotation={[0.04, 1.22, 0]} scale={Math.min(frame.width * 0.174, frame.height * 0.285)}>
      <primitive object={plane} dispose={null} />
    </group>
  );
}
