import * as B from "babylonjs";
import type { Game } from "./game";
import type { art } from "./art";
const V = B.Vector3,
  Q = B.Quaternion;
function segment(mesh: B.Mesh, a: B.Vector3, b: B.Vector3) {
  const axis = b.subtract(a);
  mesh.scaling.y = axis.length();
  V.LerpToRef(a, b, 0.5, mesh.position);
  mesh.rotationQuaternion ??= Q.Identity();
  Q.FromUnitVectorsToRef(
    V.UpReadOnly,
    axis.normalize(),
    mesh.rotationQuaternion,
  );
}
export function pose(
  { hero, blades }: ReturnType<typeof art>,
  g: Game,
  time: number,
) {
  const phase = 1 - g.attack / g.duration;
  const strike = g.attack ? Math.sin(Math.PI * phase) : 0;
  const side = g.combo % 2 ? 1 : -1;
  const sweep = strike * Math.sin((phase - 0.32) * Math.PI * 1.8) * side;
  const breath = 0.018 * Math.sin(time * 3);
  const step = g.stride * Math.sin(g.walk);
  hero.root.position.set(g.x, 0, g.z);
  hero.root.rotation.y = g.face;
  const roll = g.roll > 0 ? 2 * Math.PI * (1 - g.roll / 0.34) : 0;
  hero.body.rotation.set(
    roll + 0.12 * strike,
    -0.16 * (1 - g.split) * (1 - 0.65 * g.stride) * (1 - strike) +
      sweep * 1.33 +
      step * 0.09,
    -0.09 * step,
  );
  hero.body.position.set(
    0,
    0.9 * (1 - Math.cos(roll)) + breath + 0.04 * Math.abs(step),
    -0.9 * Math.sin(roll),
  );
  hero.limbs[0].rotation.x = step * 0.58;
  hero.limbs[2].rotation.x = -step * 0.58;
  // Grip at the right palm. Only the ice blade leaves the outer socket.
  const guard = +!!g.guard;
  const grip = new V(
    0.66 + 0.025 * strike,
    0.93 + 0.36 * guard + 0.22 * strike + 0.04 * step,
    0.16 + 0.46 * strike + 0.2 * guard,
  );
  const base = Q.RotationYawPitchRoll(
    sweep * 0.92,
    0.19 + strike * (g.kind === "heavy" ? 1.45 : 1.05),
    -0.75 + 0.53 * guard + 0.045 * Math.sin(time * 2) - 0.62 * sweep,
  );
  const socket = grip.add(
    new V(0, 1.97 * 0.92, 0).applyRotationQuaternion(base),
  );
  const leftPalm = new V(
    -0.5 - 0.09 * strike,
    0.84 + 0.25 * guard + 0.13 * strike,
    0.06 + 0.28 * step + 0.32 * guard,
  );
  blades.forEach((blade, j) => {
    const k = j ? -1 : 1;
    const split = new V(
      k * (0.5 + 0.18 * strike),
      0.94 + 0.32 * strike + 0.32 * guard + 0.06 * step * k,
      0.23 + 0.4 * strike,
    );
    V.LerpToRef(j ? socket : grip, split, g.split, blade.position);
    blade.scaling.setAll(0.92 + 0.08 * g.split);
    blade.rotationQuaternion = Q.Slerp(
      j ? base.multiply(Q.RotationAxis(V.Right(), Math.PI)) : base,
      Q.RotationYawPitchRoll(
        0,
        0.42 + strike * (1 + side * k * 0.45),
        -k * 0.58,
      ),
      g.split,
    );
    const armIndex = 1 - j;
    const shoulder = hero.limbs[armIndex * 2 + 1].position;
    const hand = j ? V.Lerp(leftPalm, split, g.split) : blade.position;
    const glove = hero.gloves[armIndex];
    glove.position.copyFrom(hand);
    glove.rotationQuaternion = j
      ? Q.Slerp(Q.Identity(), blade.rotationQuaternion, g.split)
      : blade.rotationQuaternion;
    const [upper, lower, elbow] = hero.arms[armIndex];
    const axis = hand.subtract(shoulder);
    const bend = Math.sqrt(Math.max(0, 0.377 ** 2 - axis.lengthSquared() / 4));
    axis.normalize();
    const pole = new V(k * 0.12, -0.42, -1);
    const normal = pole.subtract(axis.scale(V.Dot(axis, pole))).normalize();
    elbow.position.copyFrom(
      V.Lerp(shoulder, hand, 0.5).add(normal.scale(bend)),
    );
    segment(upper, shoulder, elbow.position);
    segment(lower, elbow.position, hand);
  });
}
