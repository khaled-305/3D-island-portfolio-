import { useEffect, useLayoutEffect, useMemo } from "react";
import { SRGBColorSpace, TextureLoader } from "three";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { useCompressedGLTF } from "./useCompressedGLTF";
import islandUrl from "../assets/3d/island.glb";
import { detailIsland } from "./islandSurface";

// Fetch the atlas alongside the compressed village instead of waiting for Draco.
const atlasUrl = window.matchMedia("(max-width: 720px)").matches
  ? "/island-surfaces-mobile.webp"
  : "/island-surfaces.webp";
useLoader.preload(TextureLoader, atlasUrl);

// "Fox's islands" by nimzu. Keep the GLB hierarchy and its instanced tree placements intact.
export function Island({ onReady, active }) {
  const { scene } = useCompressedGLTF(islandUrl);
  const atlas = useLoader(TextureLoader, atlasUrl);
  const compact = useThree(state => state.size.width < 640);
  const { island, breeze, setDetail, dispose } = useMemo(() => {
    atlas.colorSpace = SRGBColorSpace;
    atlas.anisotropy = 4;
    return detailIsland(scene, atlas);
  }, [scene, atlas]);

  useFrame((_, delta) => {
    if (active) breeze.value += Math.min(delta, 0.06);
  });

  useLayoutEffect(() => setDetail(compact), [setDetail, compact]);
  useEffect(() => dispose, [dispose]);
  useLayoutEffect(() => {
    // Keep the poster visible until the first WebGL frame has reached the screen.
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(onReady); });
    return () => cancelAnimationFrame(frame);
  }, [onReady]);

  return <primitive object={island} dispose={null} />;
}
