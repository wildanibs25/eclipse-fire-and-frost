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
    1.1 * (1 - g.split) * (1 - 0.65 * g.stride) * (1 - strike) +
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
  // Both sockets lie on one axis, 1.97 model units apart.
  const tilt =
    -0.82 +
    0.23 * Math.sin(time * 2) * 0.2 +
    strike * (g.kind === "heavy" ? 0.94 : 0.38) * side;
  const base = Q.RotationAxis(V.Forward(), tilt).multiply(
    Q.RotationAxis(V.Up(), -0.88),
  );
  const offset = new V(0, 0.985 * 0.76, 0).applyRotationQuaternion(base);
  const centre = new V(
    0,
    1.33 + (g.guard ? 0.22 : 0) + strike * 0.1,
    0.62 + strike * 0.08,
  );
  blades.forEach((blade, j) => {
    const k = j ? 1 : -1;
    const joint = centre.add(offset.scale(k));
    const split = new V(
      k * (0.54 + 0.17 * strike),
      0.97 + 0.35 * strike + (g.guard ? 0.36 : 0) + step * k * 0.08,
      0.25 + 0.44 * strike,
    );
    V.LerpToRef(joint, split, g.split, blade.position);
    blade.scaling.setAll(0.76 + 0.24 * g.split);
    const connected = j
      ? base.multiply(Q.RotationAxis(V.Right(), Math.PI))
      : base;
    blade.rotationQuaternion = Q.Slerp(
      connected,
      Q.RotationYawPitchRoll(
        0,
        0.4 + strike * (1 + side * k * 0.45),
        -k * 0.56,
      ),
      g.split,
    );
    const shoulder = hero.limbs[j * 2 + 1].position,
      hand = blade.position;
    const [upper, lower, elbow] = hero.arms[j];
    const axis = hand.subtract(shoulder);
    const bend = Math.sqrt(Math.max(0, 0.43 ** 2 - axis.lengthSquared() / 4));
    axis.normalize();
    const pole = new V(k * 0.7, -1, -0.65);
    const normal = pole.subtract(axis.scale(V.Dot(axis, pole))).normalize();
    elbow.position.copyFrom(
      V.Lerp(shoulder, hand, 0.5).add(normal.scale(bend)),
    );
    segment(upper, shoulder, elbow.position);
    segment(lower, elbow.position, hand);
  });
}
