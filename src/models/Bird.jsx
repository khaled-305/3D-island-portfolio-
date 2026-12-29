import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BufferGeometry, CatmullRomCurve3, Color, ConeGeometry, DynamicDrawUsage,
  Float32BufferAttribute, Group, InstancedMesh, MathUtils, Matrix4,
  MeshPhongMaterial, Object3D, SphereGeometry, Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const circuit = points => new CatmullRomCurve3(points.map(p => new Vector3(...p)), true);
const ridge = circuit([
  [14, 21, -14], [3, 18, -25], [-10, 21, -23], [-23, 19, -15],
  [-31, 14, -5], [-30, 18, 11], [-18, 26, 19], [-4, 30, 25],
  [11, 28, 23], [25, 22, 15], [31, 18, -2], [26, 17, -10],
]);
const dive = circuit([
  [24, 16, -25], [6, 8, -34], [-11, 7, -34], [-29, 12, -17],
  [-34, 17, 4], [-23, 20, 28], [-6, 17, 44], [11, 11, 45],
  [25, 11, 32], [33, 15, 11], [35, 18, -7],
]);

// Seconds per lap, time behind leader, lateral and vertical separation, size.
const birds = [
  [ridge, 14, 0, 0, 0, 3.15],
  [ridge, 14, .52, -3, 1.9, 2.47],
  [ridge, 14, .79, 3, -.7, 2.76],
  [ridge, 14, 1.24, -2, 3.65, 2.3],
  [dive, 12.5, -1.1, 0, -1.5, 3.12],
  [dive, 12.5, -.38, 2, -2.2, 2.38],
];

function plumage() {
  const parts = [];
  function add(shape, paint) {
    const rgb = new Color(paint);
    const colors = new Float32Array(shape.attributes.position.array.length);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    shape.setAttribute("color", new Float32BufferAttribute(colors, 3));
    parts.push(shape);
  }
  const oval = (color, origin, scale) => add(new SphereGeometry(1, 9, 6).scale(...scale).translate(...origin), color);
  oval("#fff9e9", [0, 0, -.04], [.103, .09, .255]);
  oval("#455671", [0, .045, -.05], [.098, .058, .199]);
  oval("#fffaf2", [0, .04, .198], [.074, .077, .109]);
  oval("#eee9db", [0, .006, -.258], [.096, .026, .139]);
  for (const side of [-1, 1]) oval("#241f1e", [side * .063, .058, .229], [.014, .016, .016]);
  add(new ConeGeometry(.032, .135, 7).rotateX(Math.PI / 2).translate(0, .038, .339), "#ed9f27");
  return mergeGeometries(parts);
}

// Wing sections sweep back from the wrist to a dark, pointed primary feather.
// Mirror the winding as well as the span for the opposite wing.
const elbow = .43;
function wing(side, outer) {
  const spans = outer
    ? [[0, .095, .115], [.18, .056, .111], [.27, .015, .092], [.43, -.076, .05], [.55, -.18, .003]]
    : [[0, -.03, .135], [.23, .032, .133], [elbow, .095, .115]];
  const vertices = [], colors = [], faces = [];
  const color = new Color();
  spans.forEach(([span, center, radius], i) => {
    for (let j = 0; j < 8; j++) {
      const angle = side * j * Math.PI / 4;
      const y = Math.sin(angle);
      vertices.push(span * side, y * radius * .228, center + Math.cos(angle) * radius);
      color.set(outer && i >= 2 ? "#162538" : y < -.1 ? "#fffcee" : "#617088");
      colors.push(color.r, color.g, color.b);
      if (!i) continue;
      const a = (i - 1) * 8 + j, b = (i - 1) * 8 + (j + 1) % 8;
      faces.push(a, a + 8, b, b, a + 8, b + 8);
    }
  });
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  shape.setAttribute("color", new Float32BufferAttribute(colors, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

function flock() {
  const group = new Group();
  const material = new MeshPhongMaterial({ vertexColors: true, shininess: 4, specular: "#151515" });
  function batch(geometry) {
    const mesh = new InstancedMesh(geometry, material, birds.length);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  }
  const bodies = batch(plumage());
  const wings = [-1, 1].map(side => ({ side, arm: batch(wing(side, false)), hand: batch(wing(side, true)) }));
  const body = new Object3D(), ahead = new Vector3(), direction = new Vector3(), tangent = new Vector3();
  const shoulder = new Matrix4(), wrist = new Matrix4();

  function fly(t) {
    birds.forEach(([path, period, delay, offset, height, size], index) => {
      const u = MathUtils.euclideanModulo((t - delay) / period, 1);
      path.getPointAt(u, body.position);
      path.getPointAt((u + .005) % 1, ahead);
      direction.subVectors(ahead, body.position).normalize();
      path.getPointAt((u + .045) % 1, tangent).sub(ahead).normalize();
      const bank = MathUtils.clamp(direction.x * tangent.z - direction.z * tangent.x, -.75, .75);
      body.lookAt(ahead);
      body.translateX(offset);
      body.rotateZ(bank + .095 * Math.sin(t * 2.3 + index));
      body.scale.setScalar(size);

      // Alternate flapping bursts with long glides, flexing the wrist a
      // fraction of a beat behind the shoulder on each recovery stroke.
      const power = MathUtils.smoothstep(Math.cos(t * 1.73 + index), -.25, .6);
      const phase = t * (13.8 + index * .31) + index * 2;
      const flap = Math.sin(phase) * power;
      body.position.y += height + .54 * Math.sin(t * 1.6 + index) - flap * .16;
      body.updateMatrix();
      bodies.setMatrixAt(index, body.matrix);
      for (const { side, arm, hand } of wings) {
        const sweep = .26 + .64 * flap;
        const bend = -.41 + .34 * power * Math.sin(phase - 1.5);
        shoulder.makeRotationZ(side * sweep).setPosition(side * .063, .03, 0).premultiply(body.matrix);
        wrist.makeRotationZ(side * bend).setPosition(side * elbow, 0, 0).premultiply(shoulder);
        arm.setMatrixAt(index, shoulder);
        hand.setMatrixAt(index, wrist);
      }
    });
    for (const part of group.children) part.instanceMatrix.needsUpdate = true;
  }

  function dispose() {
    for (const part of group.children) {
      part.geometry.dispose();
      part.dispose();
    }
    material.dispose();
  }
  fly(0);
  return { group, fly, dispose };
}

export function Bird({ active }) {
  const { group, fly, dispose } = useMemo(flock, []);
  const elapsed = useRef(0);
  useEffect(() => dispose, [dispose]);
  useFrame((_, delta) => {
    if (!active) return;
    elapsed.current += Math.min(delta, .08);
    fly(elapsed.current);
  });
  return <primitive object={group} />;
}
