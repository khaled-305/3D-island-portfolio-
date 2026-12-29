import { useLayoutEffect, useRef } from "react";
import CourtyardPlay from "../models/CourtyardPlay";

// Fit the actors to the slope by shearing the ground under their feet.
// The vertical axis stays upright as they move around the lawn.
export default function CourtyardActivity({ active }) {
  const lawn = useRef();
  useLayoutEffect(() => {
    const { matrix } = lawn.current;
    matrix.elements[1] = .226;
    matrix.elements[9] = .019;
    lawn.current.matrixWorldNeedsUpdate = true;
  }, []);

  return (
    <group position={[17, -0.49, -5]} rotation={[0, Math.PI / 2, 0]} scale={2.25}>
      <group ref={lawn} matrixAutoUpdate={false}>
        <CourtyardPlay active={active} />
      </group>
    </group>
  );
}
