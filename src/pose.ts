import B from "babylonjs";
import type { Game } from "./game";
import type { art } from "./art";
const V = B.Vector3,
  Q = B.Quaternion;
function segment(mesh: B.TransformNode, a: B.Vector3, b: B.Vector3) {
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
// Equal links with a bend direction for each knee or elbow.
function chain(
  upper: B.TransformNode,
  lower: B.TransformNode,
  a: B.Vector3,
  b: B.Vector3,
  pole: B.Vector3,
  length: number,
) {
  const axis = b.subtract(a);
  const bend = Math.sqrt(Math.max(0, length ** 2 - axis.lengthSquared() / 4));
  axis.normalize();
  const joint = V.Lerp(a, b, 0.5).add(
    pole
      .subtract(axis.scale(V.Dot(axis, pole)))
      .normalize()
      .scale(bend),
  );
  segment(upper, a, joint);
  segment(lower, joint, b);
}
const ease = (t: number) => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};
export function pose(
  { hero, blades, embers }: ReturnType<typeof art>,
  g: Game,
  time: number,
  dt: number,
) {
  const phase = 1 - g.attack / g.duration,
    heavy = g.kind === "heavy",
    side = g.combo % 2 ? 1 : -1;
  const prep = ease(phase / 0.22),
    cut = ease((phase - 0.2) / 0.35),
    recover = ease((phase - 0.55) / 0.45);
  const weight = 1 - Math.exp(-dt * 42);
  const wind = prep - cut,
    strike = Math.sin(Math.PI * ease((phase - 0.12) / 0.57)),
    swingTarget = (cut - recover - 0.6 * wind) * side;
  hero.swing += (swingTarget - hero.swing) * weight;
  const sweep = hero.swing;
  const split = ease(g.split),
    step = g.stride * Math.sin(g.walk),
    roll = g.roll > 0 ? 2 * Math.PI * ease(1 - g.roll / 0.34) : 0;
  const easeTurn = 1 - Math.exp(-dt * (g.attack ? 28 : 16)),
    delta = g.face - hero.turn;
  hero.turn += Math.atan2(Math.sin(delta), Math.cos(delta)) * easeTurn;
  hero.guard += (+!!g.guard - hero.guard) * easeTurn;
  const guard = hero.guard;
  hero.root.position.set(g.x, 0, g.z);

  const leap = g.technique === "leap" ? 0.62 * strike : 0;
  const spin =
    g.technique === "vortex" ||
    g.technique === "spin" ||
    g.technique === "switch"
      ? Math.PI * 2 * ease((phase - 0.05) / 0.63)
      : 0;
  hero.root.rotation.set(roll, hero.turn + spin, 0);
  const bob = 0.035 * Math.abs(step) - 0.065 * strike - 0.042 * guard;
  hero.root.position.y = 0.93 * (1 - Math.cos(roll)) + bob + leap;
  hero.root.position.x -= 0.93 * Math.sin(roll) * Math.sin(hero.turn);
  hero.root.position.z -= 0.93 * Math.sin(roll) * Math.cos(hero.turn);
  const lean = 0.055 + 0.14 * g.stride + 0.23 * strike - 0.09 * wind;
  const twist =
    -0.2 * (1 - split) + sweep * (heavy ? 1.38 : 1.08) + 0.13 * step;
  hero.body.rotation.set(lean, twist, -0.05 * step - 0.095 * sweep);
  const pivot = new V(0, 0.94, 0);
  hero.body.position.copyFrom(
    pivot.subtract(
      pivot.applyRotationQuaternion(
        Q.FromEulerAngles(lean, twist, hero.body.rotation.z),
      ),
    ),
  );
  hero.body.position.y += 0.011 * Math.sin(time * 2.9);
  hero.head.rotation.set(-lean * 0.78, -twist * 0.56, 0.025 * step);
  const target = 0.13 + 0.84 * g.stride + 0.42 * strike;
  hero.clothVelocity +=
    ((target - hero.clothAngle) * 85 - hero.clothVelocity * 13) * dt;
  hero.clothAngle += hero.clothVelocity * dt;
  hero.scarves.forEach((m, i) =>
    m.rotation.set(
      hero.clothAngle + 0.075 * Math.sin(time * 4 + i),
      -0.25 * sweep,
      0.11 * Math.sin(time * 3 + i) + 0.23 * sweep,
    ),
  );
  const grip = new V(
    0.52 + 0.064 * wind - 0.18 * strike,
    0.948 +
      0.345 * guard +
      0.257 * strike +
      (heavy ? 0.59 : 0.19) * wind +
      0.045 * step,
    0.16 + 0.474 * strike + 0.21 * guard,
  );
  const base = Q.RotationYawPitchRoll(
    0.87 * sweep,
    0.22 + 0.81 * strike + (heavy ? 0.48 : 0) * strike - 0.34 * wind,
    -0.81 +
      0.48 * guard +
      0.04 * Math.sin(time * 2) -
      0.58 * sweep +
      0.55 * wind,
  );
  const socket = grip.add(
    new V(0, 1.97 * 0.92, 0).applyRotationQuaternion(base),
  );
  blades.forEach((blade, j) => {
    const k = j ? -1 : 1;
    const { shoulder, upper, lower, glove, thigh, shin, boot } =
      hero.joints[1 - j];
    const gait = g.walk + Math.PI * j;
    const advance =
      0.415 * g.stride * Math.sin(gait) + k * (0.07 + 0.16 * strike);
    boot.position.set(
      k * (0.158 + 0.035 * guard) + Math.sin(g.travel) * advance * g.stride,
      0.092 - bob + 0.155 * g.stride * Math.max(0, Math.cos(gait)),
      advance * Math.cos(g.travel * g.stride),
    );
    boot.rotation.set(
      0.29 * g.stride * Math.max(0, Math.cos(gait)),
      0.13 * k,
      0,
    );
    chain(
      thigh,
      shin,
      new V(0.122 * k, 0.939, 0),
      boot.position,
      new V(k * 0.16, 0, 1),
      0.447,
    );
    const active = k === side ? 1 : 0.46;
    const dual = new V(
      k * (0.47 + 0.12 * wind),
      0.952 + 0.33 * strike * active + 0.35 * guard + 0.09 * step * k,
      0.22 + 0.44 * strike * active,
    );
    const cross = g.technique === "cross" ? strike : 0;
    const thrust = g.technique === "thrust" && j ? strike : 0;
    dual.x -= k * 0.48 * cross;
    dual.z += thrust * 0.17;
    V.LerpToRef(j ? socket : grip, dual, split, blade.position);
    if (j) blade.position.z += 0.49 * Math.sin(split * Math.PI);
    blade.scaling.setAll(0.92 + 0.08 * split);
    blade.rotationQuaternion = Q.Slerp(
      j ? base.multiply(Q.RotationAxis(V.Right(), Math.PI)) : base,
      Q.RotationYawPitchRoll(
        0.8 * sweep,
        0.37 + 1.22 * strike * active + 0.59 * thrust,
        -k * 0.68 - 0.61 * sweep + k * 1.64 * cross,
      ),
      split,
    );
    if (j)
      V.LerpToRef(
        new V(
          -0.406 - 0.134 * strike,
          0.842 + 0.31 * guard + 0.19 * strike,
          0.054 + 0.29 * step + 0.33 * guard,
        ),
        dual,
        split,
        glove.position,
      );
    else glove.position.copyFrom(blade.position);
    glove.rotationQuaternion = j
      ? Q.Slerp(Q.Identity(), blade.rotationQuaternion, split)
      : blade.rotationQuaternion;
    chain(
      upper,
      lower,
      shoulder.position,
      glove.position,
      new V(k * 0.24, -0.48, -1),
      0.353,
    );
    shoulder.rotation.z = k * (strike * 0.43 + 0.15 * guard);
    embers[j].forEach((m, i) => {
      const t = (time * (0.86 + 0.037 * i) + i * 0.618) % 1,
        bow = Math.sin(t * Math.PI);
      m.position.set(
        k * (0.36 + 0.058 * Math.sin(i * 7 + time * 8)) * bow,
        0.32 + t * 1.33,
        -0.039 * bow,
      );
      m.scaling.set(0.019 * bow, (0.09 + strike * 0.16) * bow, 0.019 * bow);
      m.rotation.z = -k * (0.8 * Math.cos(t * Math.PI) + 0.38);
    });
  });
}
