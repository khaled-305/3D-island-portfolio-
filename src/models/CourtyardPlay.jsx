import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Color, DataTexture, DynamicDrawUsage, Group, InstancedMesh, LatheGeometry,
  LinearFilter, MathUtils, MeshBasicMaterial, MeshStandardMaterial, Object3D,
  PlaneGeometry, SphereGeometry, Vector2, Vector3,
} from "three";

const TAU = Math.PI * 2;
const LOOP = 10;
const progress = (time, from, to) => MathUtils.clamp((time - from) / (to - from), 0, 1);
const ease = (time, from, to) => MathUtils.smoothstep(time, from, to);
const pulse = (time, a, b, c, d) => ease(time, a, b) * (1 - ease(time, c, d));

function joint(parent, x = 0, y = 0, z = 0) {
  const node = new Object3D();
  parent.add(node);
  node.position.set(x, y, z);
  return node;
}

function shadowTexture() {
  const size = 32;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const distance = Math.hypot((2 * x + 1) / size - 1, (2 * y + 1) / size - 1);
      const opacity = Math.max(0, 1 - distance * distance);
      pixels.set([255, 255, 255, Math.round(195 * opacity * opacity)], 4 * (y * size + x));
    }
  }
  const texture = new DataTexture(pixels, size, size);
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function makeChild(root, shape, x, z, facing, outfit) {
  const feet = joint(root, x, 0, z);
  feet.rotation.y = facing;
  const hips = joint(feet, 0, 0.415, 0);
  const chest = joint(hips);
  const blob = (parent, color, at, scale) => shape("round", parent, color, at, scale);
  // The shirt profile flares at its hem, narrows at the waist and rounds over the shoulders.
  shape("shirt", chest, outfit.shirt, [0, 0.055, 0], [0.136, 0.26, 0.103]);
  blob(chest, outfit.shorts, [0, 0.04, -0.008], [0.119, 0.087, 0.084]);
  blob(chest, outfit.skin, [0, 0.332, 0], [0.047, 0.062, 0.047]);
  blob(chest, outfit.trim, [0, 0.315, 0.006], [0.069, 0.018, 0.055]);
  const head = joint(chest, 0, 0.356, 0.008);
  blob(head, outfit.skin, [0, 0.086, 0], [0.108, 0.125, 0.103]);
  blob(head, outfit.skin, [0, 0.062, 0.093], [0.027, 0.026, 0.028]);
  for (const side of [-1, 1]) {
    blob(head, outfit.skin, [side * 0.101, 0.075, 0], [0.020, 0.033, 0.019]);
    blob(head, "#32241f", [side * 0.043, 0.093, 0.092], [0.011, 0.012, 0.009]);
  }
  blob(head, outfit.hair, [0, 0.144, -0.013], [0.114, 0.091, 0.110]);
  for (let i = 0; i < 7; i++) {
    const a = TAU * i / 7;
    blob(head, outfit.hair, [0.081 * Math.sin(a), 0.145, 0.073 * Math.cos(a) - 0.01], [0.045, 0.046, 0.047]);
  }
  if (outfit.puffs) {
    for (const side of [-1, 1]) {
      blob(head, outfit.trim, [side * 0.086, 0.185, -0.028], [0.044, 0.038, 0.034]);
      blob(head, outfit.hair, [side * 0.125, 0.202, -0.040], [0.063, 0.069, 0.059]);
    }
  }
  const arms = [-1, 1].map(side => {
    const shoulder = joint(chest, side * 0.109, 0.278, 0);
    shoulder.rotation.z = side * 0.19;
    blob(shoulder, outfit.shirt, [0, -0.047, 0], [0.054, 0.073, 0.054]);
    blob(shoulder, outfit.skin, [0, -0.103, 0], [0.039, 0.064, 0.039]);
    const elbow = joint(shoulder, 0, -0.134, 0);
    blob(elbow, outfit.skin, [0, -0.057, 0], [0.034, 0.075, 0.033]);
    const hand = joint(elbow, 0, -0.13, 0);
    blob(hand, outfit.skin, [0, 0, 0], [0.039, 0.045, 0.033]);
    return { shoulder, elbow, hand };
  });
  const legs = [-1, 1].map(side => {
    const leg = joint(hips, side * 0.062, 0.012, side * 0.035);
    blob(leg, outfit.shorts, [0, -0.061, 0], [0.060, 0.102, 0.064]);
    blob(leg, outfit.skin, [0, -0.151, 0], [0.042, 0.068, 0.043]);
    const knee = joint(leg, 0, -0.191, 0);
    blob(knee, outfit.skin, [0, -0.082, 0], [0.036, 0.098, 0.039]);
    blob(knee, outfit.sock, [0, -0.160, 0], [0.037, 0.047, 0.037]);
    const shoe = joint(knee, 0, -0.201, 0);
    blob(shoe, outfit.shoe, [0, 0.005, 0.025], [0.050, 0.030, 0.084]);
    blob(shoe, "#b59c78", [0, -0.014, 0.029], [0.050, 0.017, 0.084]);
    return { leg, knee, shoe };
  });
  return { hips, chest, head, arms, legs, hand: arms[1].hand };
}

function makeDog(root, shape, { fur, patch, white, collar, terrier = false }) {
  const feet = joint(root);
  const trunk = joint(feet, 0, 0.235, 0);
  const nose = "#352a24";
  const blob = (parent, color, at, scale) => shape("round", parent, color, at, scale);
  blob(trunk, fur, [0, 0, 0], [0.10, 0.112, 0.19]);
  blob(trunk, white, [0, 0.014, 0.112], [0.096, 0.126, 0.104]);
  blob(trunk, patch, [0.008, 0.067, -0.080], [0.095, 0.065, 0.124]);
  const neck = joint(trunk, 0, 0.091, 0.127);
  blob(neck, collar, [0, 0.018, 0.021], [0.083, 0.035, 0.081]);
  blob(neck, fur, [0, 0.085, 0.052], [0.091, 0.098, 0.096]);
  if (terrier) blob(neck, patch, [-0.051, 0.106, 0.101], [0.038, 0.043, 0.030]);
  blob(neck, white, [0, 0.066, 0.128], [0.062, 0.048, 0.083]);
  blob(neck, nose, [0, 0.083, 0.197], [0.034, 0.023, 0.025]);
  const mouth = joint(neck, 0, 0.044, 0.213);
  const ears = [-1, 1].map(side => {
    blob(neck, nose, [side * 0.056, 0.108, 0.121], [0.015, 0.017, 0.013]);
    const ear = joint(neck, side * 0.073, 0.128, 0.035);
    if (terrier) {
      const fold = blob(ear, patch, [side * 0.005, 0.026, -0.005], [0.034, 0.061, 0.026]);
      fold.rotation.z = -side * 0.29;
    } else {
      blob(ear, patch, [side * 0.015, -0.050, -0.013], [0.036, 0.085, 0.045]);
    }
    return ear;
  });
  const tail = joint(trunk, 0, 0.034, -0.143);
  const plume = blob(tail, fur, [0, 0.047, -0.084], [0.034, 0.041, 0.107]);
  plume.rotation.x = 0.55;
  const tip = blob(tail, white, [0, 0.100, -0.161], [0.030, 0.034, 0.064]);
  tip.rotation.x = 0.69;
  const legs = [];
  for (const z of [-0.12, 0.105]) {
    for (const side of [-1, 1]) {
      const hip = joint(trunk, side * 0.064, -0.011, z);
      blob(hip, fur, [0, -0.073, 0], [0.036, 0.094, 0.042]);
      blob(hip, white, [0, -0.161, 0], [0.028, 0.067, 0.030]);
      blob(hip, white, [0, -0.192, 0.017], [0.035, 0.032, 0.047]);
      legs.push(hip);
    }
  }
  return { feet, trunk, neck, mouth, ears, tail, legs };
}

// Invisible joint hierarchies drive two opaque instance batches. Each costume piece
// carries its own vertex tint, while animation updates only the instance matrices.
function makeGame() {
  const skeleton = new Group();
  const artwork = new Group();
  const batches = { round: [], shirt: [], shade: [] };
  function shape(kind, parent, color, position, scale) {
    const node = joint(parent, ...position);
    node.scale.set(...scale);
    batches[kind].push({ node, color });
    return node;
  }
  const thrower = makeChild(skeleton, shape, -1.58, -0.10, 0.92, {
    skin: "#955e42", hair: "#32221c", shirt: "#e8a146", trim: "#f3d18b",
    shorts: "#31495a", sock: "#ebd6ab", shoe: "#82503b",
  });
  const friend = makeChild(skeleton, shape, 1.49, -0.20, -0.96, {
    skin: "#825139", hair: "#2c211f", shirt: "#397b79", trim: "#edb562",
    shorts: "#ae6249", sock: "#f2dfbe", shoe: "#5c493b", puffs: true,
  });
  const dog = makeDog(skeleton, shape, { fur: "#b97040", patch: "#70422f", white: "#f0dab2", collar: "#396966" });
  const puppy = makeDog(skeleton, shape, { fur: "#f3e4cb", patch: "#312f2b", white: "#fff3da", collar: "#b34932", terrier: true });
  puppy.feet.scale.setScalar(0.83);
  const ball = shape("round", skeleton, "#e7573c", [0, 0, 0], [0.067, 0.067, 0.067]);
  const ballStripe = shape("round", skeleton, "#fff0c4", [0, 0, 0], [0.069, 0.023, 0.069]);
  const shadows = [[-1.58,-0.1,0.25,0.17], [1.49,-0.2,0.24,0.16], [0,0,0.19,0.27], [0,0,0.15,0.22]].map(([x,z,w,h]) => {
    const shadow = shape("shade", skeleton, "#423925", [x,0.008,z], [w,h,1]);
    shadow.rotation.x = -Math.PI / 2;
    return shadow;
  });
  const sphere = new SphereGeometry(1, 10, 7);
  const shirt = new LatheGeometry([[0,0],[0.90,0.02],[0.93,0.15],[0.81,0.53],[1.01,0.80],[0.84,0.92],[0.43,1.0],[0,1.0]].map(([x,y]) => new Vector2(x,y)), 12);
  const ground = new PlaneGeometry(2, 2);
  const material = new MeshStandardMaterial({ roughness: 0.84 });
  const mask = shadowTexture();
  const shade = new MeshBasicMaterial({ map: mask, transparent: true, opacity: 0.47, depthWrite: false });
  const geometry = { round: sphere, shirt, shade: ground };
  const meshes = Object.entries(batches).map(([kind, pieces]) => {
    const mesh = new InstancedMesh(geometry[kind], kind === "shade" ? shade : material, pieces.length);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.receiveShadow = kind !== "shade";
    pieces.forEach(({ color }, index) => mesh.setColorAt(index, new Color(color)));
    artwork.add(mesh);
    return { mesh, pieces };
  });
  const hand = new Vector3(), muzzle = new Vector3();
  const landing = new Vector3(1.20, 0.067, 0.23);

  function pose(time) {
    const t = time % LOOP;
    const windup = pulse(t, 0.14, 0.80, 0.82, 1.24);
    const throwSwing = pulse(t, 0.84, 1.32, 1.48, 2.30);
    const reach = pulse(t, 6.02, 6.87, 7.64, 8.58);
    const cheer = pulse(t, 1.12, 1.92, 2.64, 3.18);
    const follow = pulse(t, 2.65, 3.48, 4.25, 5.15);
    thrower.chest.rotation.y = -0.33 * windup + 0.32 * throwSwing;
    thrower.chest.rotation.x = 0.08 + 0.63 * reach - 0.07 * windup;
    thrower.head.rotation.y = 0.27 + Math.sin(t * TAU / LOOP) * 0.13;
    thrower.head.rotation.x = 0.10 + 0.17 * reach - 0.15 * throwSwing;
    thrower.arms[1].shoulder.rotation.x = -0.32 + 1.02 * windup - 1.54 * throwSwing - 0.66 * reach;
    thrower.arms[1].elbow.rotation.x = -0.38 - 1.48 * windup + 0.26 * throwSwing;
    thrower.arms[0].shoulder.rotation.x = -0.17 - 0.39 * windup + 0.22 * throwSwing;
    thrower.arms[0].elbow.rotation.x = -0.34;
    friend.chest.rotation.x = 0.04 + 0.36 * follow;
    friend.head.rotation.y = -0.16 + 0.22 * Math.cos(t * TAU / LOOP);
    friend.head.rotation.x = 0.10 - 0.21 * cheer + 0.21 * follow;
    friend.arms.forEach(({shoulder,elbow}, i) => {
      shoulder.rotation.x = -0.23 - (i ? 1.8 : 1.47) * cheer - 0.65 * follow;
      shoulder.rotation.z = (i ? 1 : -1) * (0.16 + 0.38 * cheer);
      elbow.rotation.x = -0.29 - 0.48 * cheer;
    });
    // Keep the shoes planted while knees fold when a child bends toward the dog.
    for (const [child, dip] of [[thrower, reach * 0.55], [friend, follow * 0.38]]) {
      child.hips.position.y = 0.415 - 0.392 * (1 - Math.cos(dip));
      for (const {leg, knee, shoe} of child.legs) {
        leg.rotation.x = -dip;
        knee.rotation.x = 2 * dip;
        shoe.rotation.x = -dip;
      }
    }

    const outbound = ease(t, 1.37, 3.34);
    const inbound = ease(t, 4.27, 6.69);
    const pickup = pulse(t, 3.00, 3.43, 3.69, 4.16);
    const running = pulse(t, 1.36, 1.62, 3.00, 3.36) + pulse(t, 4.24, 4.56, 6.43, 6.80);
    const stride = Math.sin(t * 11.3);
    dog.feet.position.set(-1.06 + 1.92 * (outbound - inbound), 0,
      0.20 + 0.06 * Math.sin(outbound * Math.PI) + 0.18 * Math.sin(inbound * Math.PI));
    dog.feet.rotation.y = Math.PI * (0.5 - ease(t, 3.89, 4.59) + ease(t, 7.70, 8.50));
    dog.trunk.position.y = 0.235 + 0.019 * Math.abs(stride) * running - 0.026 * pickup;
    dog.trunk.rotation.x = 0.06 * stride * running + 0.32 * pickup;
    dog.neck.rotation.x = 0.05 + 0.91 * pickup - 0.14 * reach;
    dog.tail.rotation.y = 0.61 * Math.sin(t * TAU * 17 / LOOP);
    dog.ears.forEach((ear,i) => { ear.rotation.z = (i ? 1 : -1) * (0.11 + 0.29 * (1 + stride) * running); });
    dog.legs.forEach((leg,i) => { leg.rotation.x = (i === 0 || i === 3 ? 1 : -1) * 0.63 * stride * running; });
    // The smaller dog runs along the far edge of the game, bows toward the
    // approaching retriever, then follows a few steps as it carries the ball away.
    const dash = ease(t, 1.65, 3.12);
    const chase = ease(t, 4.52, 6.02);
    const bow = pulse(t, 2.72, 3.25, 3.83, 4.36);
    const trotting = pulse(t, 1.62, 1.85, 2.91, 3.14) + pulse(t, 4.49, 4.73, 5.80, 6.04);
    const step = Math.sin(t * 15.5);
    const track = dash - chase;
    puppy.feet.position.set(0.65 + 1.17 * track, 0, -0.29 + 0.3 * track + 0.42 * Math.sin(Math.PI * track));
    puppy.feet.rotation.y = -1.12 + 2.43 * (ease(t, 1.02, 1.73) - ease(t, 2.89, 3.32));
    puppy.trunk.rotation.x = 0.43 * bow + 0.035 * step * trotting;
    puppy.trunk.position.y = 0.235 - 0.026 * bow + 0.015 * Math.abs(step) * trotting;
    puppy.neck.rotation.x = -0.12 - 0.19 * bow + 0.05 * Math.sin(TAU * t / LOOP);
    puppy.tail.rotation.y = (0.54 + 0.29 * bow) * Math.sin(21 * TAU * t / LOOP);
    puppy.tail.rotation.x = 0.59 + 0.12 * bow;
    puppy.legs.forEach((leg, i) => {
      const foreleg = i >= 2;
      leg.rotation.x = (i === 0 || i === 3 ? 1 : -1) * 0.61 * step * trotting - (foreleg ? 1.17 : 0.40) * bow;
      leg.scale.y = 1 + (foreleg ? 0.03 : 0.12) * bow;
    });
    for (const [animal, shadow] of [[dog, shadows[2]], [puppy, shadows[3]]]) {
      shadow.position.x = animal.feet.position.x;
      shadow.position.z = animal.feet.position.z;
      shadow.rotation.z = animal.feet.rotation.y;
    }

    thrower.hand.getWorldPosition(hand);
    dog.mouth.getWorldPosition(muzzle);
    if (t < 1.29) ball.position.copy(hand);
    else if (t < 3.05) {
      const flight = progress(t, 1.29, 2.44);
      const bounce = progress(t, 2.44, 3.05);
      ball.position.lerpVectors(hand, landing, flight);
      ball.position.x -= 0.22 * flight * (1 - bounce);
      ball.position.y += 0.79 * Math.sin(Math.PI * flight) + 0.15 * Math.sin(Math.PI * bounce);
    } else if (t < 3.66) ball.position.lerpVectors(landing, muzzle, ease(t, 3.37, 3.66));
    else ball.position.lerpVectors(muzzle, hand, ease(t, 7.02, 7.64));
    ballStripe.position.copy(ball.position);
    ballStripe.rotation.z = 0.42 + progress(t, 1.29, 3.05) * TAU * 2;

    skeleton.updateMatrixWorld(true);
    for (const {mesh,pieces} of meshes) {
      pieces.forEach(({node}, index) => mesh.setMatrixAt(index, node.matrixWorld));
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  pose(1.87);
  return {
    artwork, pose,
    dispose() {
      meshes.forEach(({mesh}) => mesh.dispose());
      [sphere, shirt, ground, mask, material, shade].forEach(resource => resource.dispose());
    },
  };
}

export default function CourtyardPlay({ active = true }) {
  const game = useMemo(makeGame, []);
  const time = useRef(1.87);
  useFrame((_, delta) => {
    if (!active) return;
    time.current = (time.current + Math.min(delta, 0.10)) % LOOP;
    game.pose(time.current);
  });
  useEffect(() => () => game.dispose(), [game]);
  return <primitive object={game.artwork} dispose={null} />;
}
