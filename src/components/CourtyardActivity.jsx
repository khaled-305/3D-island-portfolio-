import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, Vector3 } from "three";

import CourtyardPlay from "../models/CourtyardPlay";

// The same patch of lawn in the original 1586 × 992 painting and in the island GLB.
const paintedLawn = { x: 1131, y: 673, figureHeight: 45 };
const modelLawn = new Vector3(17, -0.49, -5);
const vertical = new Vector3(0, 1, 0);
const modelScale = 2.25;

function paintedPlacement(image, canvas, frame) {
  if (!image?.naturalWidth) return null;
  const compact = image.currentSrc.endsWith("/island-daylight-mobile.webp");
  // The mobile file is a resized crop of the painting, starting at (159, 60).
  const crop = compact ? { x: 159, y: 60, width: 1411, height: 892 } : { x: 0, y: 0, width: 1586, height: 992 };
  const rect = image.getBoundingClientRect();
  const stage = canvas.getBoundingClientRect();
  if (!stage.width || !stage.height) return null;
  const fit = Math.max(rect.width / image.naturalWidth, rect.height / image.naturalHeight);
  const width = image.naturalWidth * fit;
  const height = image.naturalHeight * fit;
  const [alignX, alignY] = getComputedStyle(image).objectPosition.split(" ").map(value => parseFloat(value) / 100);
  const x = rect.left - stage.left + (rect.width - width) * alignX + width * (paintedLawn.x - crop.x) / crop.width;
  const y = rect.top - stage.top + (rect.height - height) * alignY + height * (paintedLawn.y - crop.y) / crop.height;
  const z = 14;
  return {
    position: new Vector3((x / stage.width - 0.5) * frame.width, frame.screenY(0.5 - y / stage.height, z), z),
    scale: paintedLawn.figureHeight * height / crop.height / frame.zoom,
  };
}

export default function CourtyardActivity({ portrait, frame, orbit, reveal, active, onReady }) {
  const group = useRef(null);
  const lawn = useRef(null);
  const painted = useRef(null);
  const announced = useRef(false);
  const destination = useMemo(() => new Vector3(), []);
  const { gl, invalidate } = useThree();

  useLayoutEffect(() => {
    const image = portrait.current;
    if (!image) return;
    const update = () => {
      painted.current = paintedPlacement(image, gl.domElement, frame);
      invalidate();
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(image);
    observer.observe(gl.domElement);
    image.addEventListener("load", update);
    return () => {
      observer.disconnect();
      image.removeEventListener("load", update);
    };
  }, [portrait, frame, gl, invalidate]);

  useFrame(() => {
    const still = painted.current;
    const blend = reveal.current.value;
    group.current.visible = Boolean(still) || blend === 1;
    if (!group.current.visible) return;

    const angle = orbit.current.rotation.y;
    destination.copy(modelLawn).applyAxisAngle(vertical, angle);
    group.current.position.lerpVectors(still?.position ?? destination, destination, blend);
    group.current.scale.setScalar(MathUtils.lerp(still?.scale ?? modelScale, modelScale, blend));
    const modelHeading = angle + Math.PI / 2;
    const scenicHeading = 0.12;
    group.current.rotation.y = scenicHeading + blend * Math.atan2(Math.sin(modelHeading - scenicHeading), Math.cos(modelHeading - scenicHeading));
    // Shear the soles onto the sloping lawn while keeping the figures upright.
    lawn.current.matrix.elements[1] = MathUtils.lerp(0.04, 0.226, blend);
    lawn.current.matrix.elements[9] = 0.019 * blend;
    lawn.current.matrixWorldNeedsUpdate = true;
    if (!announced.current) {
      announced.current = true;
      onReady();
    }
  }, -0.5);

  return (
    <group name="Courtyard fetch" ref={group} visible={false}>
      <group ref={lawn} matrixAutoUpdate={false}>
        <CourtyardPlay active={active} />
      </group>
    </group>
  );
}
