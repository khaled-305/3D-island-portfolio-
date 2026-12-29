import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BufferGeometry, CatmullRomCurve3, DoubleSide, Float32BufferAttribute, Matrix4, Object3D, Vector3,
} from "three";
import { Plane } from "../models/Plane";

// The first pass dives past the near cliff. On the return the plane
// climbs above the rooftops, then turns back towards the viewer.
const course = new CatmullRomCurve3([
  [-24, 27, 16], [-11, 22, 32], [0, 13, 41], [11, 7, 40],
  [21, 6, 29], [25, 13, 11], [25.5, 16.5, -12], [19, 14, -31],
  [3, 10, -39], [-15, 10, -36], [-29, 15, -24], [-33, 25, -4],
].map(p => new Vector3(...p)), true);
const scale = 2.24;
const up = new Vector3(0, 1, 0);
const heading = new Vector3(), wing = new Vector3(), lift = new Vector3();
const ahead = new Vector3(), behind = new Vector3(), matrix = new Matrix4();

function fly(plane, t) {
  course.getPointAt(t, plane.position);
  course.getTangentAt(t, heading);
  wing.crossVectors(heading, up).normalize();
  lift.crossVectors(wing, heading);
  plane.quaternion.setFromRotationMatrix(matrix.makeBasis(heading, lift, wing));

  // Bank into turns using the change of heading over a short arc.
  course.getTangentAt((t + .035) % 1, ahead);
  course.getTangentAt((t + .965) % 1, behind);
  plane.rotateX(Math.atan(ahead.sub(behind).dot(wing) * 1.25) + .09 * Math.sin(10 * Math.PI * t));
}

// Trace both wingtips once. A moving window on these ribbons reveals
// the last second of condensation without spawning particles per frame.
function wake() {
  const geometry = new BufferGeometry();
  const plane = new Object3D(), tip = new Vector3();
  const path = [], directions = [], uvs = [], indices = [];
  for (let i = 0; i <= 360; i++) {
    fly(plane, i / 360);
    for (const side of [-1, 1]) {
      tip.set(.52, 1.11, side * 2.96).multiplyScalar(scale)
        .applyQuaternion(plane.quaternion).add(plane.position);
      const j = path.length / 3;
      path.push(...tip, ...tip);
      directions.push(...heading, ...heading);
      uvs.push(i / 360, -1, i / 360, 1);
      if (i) indices.push(j - 4, j - 3, j, j, j - 3, j + 1);
    }
  }
  geometry.setAttribute("position", new Float32BufferAttribute(path, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(directions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

export default function Flight({ active }) {
  const aircraft = useRef();
  const trails = useMemo(wake, []);
  const uniforms = useMemo(() => ({ progress: { value: 0 } }), []);

  useEffect(() => () => trails.dispose(), [trails]);
  useFrame((_, delta) => {
    const progress = uniforms.progress;
    if (active) progress.value = (progress.value + Math.min(delta, .08) / 15) % 1;
    fly(aircraft.current, progress.value);
  });

  return (
    <>
      <group ref={aircraft} scale={scale}><Plane active={active} /></group>
      <mesh geometry={trails}>
        <shaderMaterial uniforms={uniforms} side={DoubleSide} transparent depthWrite={false} forceSinglePass
          vertexShader={`
            uniform float progress;
            varying vec2 trail;
            void main(){
              vec4 view = modelViewMatrix * vec4(position, 1.);
              vec2 axis = (normalMatrix * normal).xy;
              float age = fract(progress - uv.x);
              view.xy += normalize(vec2(-axis.y, axis.x)) * uv.y * (.11 + min(age, .1) * 5.);
              trail = vec2(uv.x, uv.y);
              gl_Position = projectionMatrix * view;
            }`}
          fragmentShader={`
            uniform float progress;
            varying vec2 trail;
            void main(){
              float age = fract(progress - trail.x);
              float opacity = (1. - smoothstep(0., .074, age)) * (1. - smoothstep(0., 1., abs(trail.y)));
              gl_FragColor = vec4(1., .95, .85, opacity * .38);
            }`} />
      </mesh>
    </>
  );
}
