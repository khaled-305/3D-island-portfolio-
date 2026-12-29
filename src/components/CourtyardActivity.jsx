import { useLayoutEffect, useRef } from "react";
import CourtyardPlay from "../models/CourtyardPlay";
import { islandWidth, lawn } from "../models/islandLayout";

// Apply the lawn's slope at the feet while keeping the vertical axis upright.
export default function CourtyardActivity({ active }) {
  const ground = useRef();
  useLayoutEffect(() => {
    ground.current.matrix.elements[1] = lawn.grade / islandWidth;
    ground.current.matrixWorldNeedsUpdate = true;
  }, []);

  return (
    <group position={[lawn.x, lawn.y, lawn.z * islandWidth]} rotation-y={Math.PI / 2} scale={3.35}>
      <group ref={ground} matrixAutoUpdate={false}>
        <CourtyardPlay active={active} />
      </group>
    </group>
  );
}
