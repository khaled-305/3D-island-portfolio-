import { useEffect, useLayoutEffect, useMemo } from "react";
import { SRGBColorSpace, TextureLoader } from "three";
import { useLoader } from "@react-three/fiber";
import { useCompressedGLTF } from "./useCompressedGLTF";
import islandUrl from "../assets/3d/island.glb";
import { detailIsland } from "./islandSurface";

// "Fox's islands" by nimzu. Keep the GLB hierarchy and its instanced tree placements intact.
export function Island({ reveal, onReady }) {
  const { scene } = useCompressedGLTF(islandUrl);
  const atlas = useLoader(TextureLoader, "/island-surfaces.webp");
  const { island, dispose } = useMemo(() => {
    atlas.colorSpace = SRGBColorSpace;
    atlas.anisotropy = 4;
    return detailIsland(scene, atlas, reveal);
  }, [scene, atlas, reveal]);

  useEffect(() => dispose, [dispose]);
  useLayoutEffect(() => {
    // Let the renderer present the model before cross-fading the scenic illustration.
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(onReady); });
    return () => cancelAnimationFrame(frame);
  }, [onReady]);

  return <primitive object={island} dispose={null} />;
}
