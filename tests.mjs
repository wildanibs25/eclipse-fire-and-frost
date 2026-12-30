import test from "node:test";
import assert from "node:assert/strict";
import { Game } from "./src/game.ts";
const tick = (g, data = {}, n = 1) => {
  while (n--) g.step({ x: 0, z: 0, pitch: 0, yaw: 0, ...data }, 1 / 60);
};
test("arena bounds and pause", () => {
  const g = new Game();
  tick(g, { z: -1 }, 100);
  assert.ok(Math.abs(g.z + 13) < 1e-8);
  const before = g.x;
  tick(g, { pause: true });
  tick(g, { x: 1 });
  assert.equal(g.x, before);
});
test("transformation and range", () => {
  const g = new Game();
  g.enemies[0].x = 0;
  g.enemies[0].z = -4.5;
  g.enemies[0].dummy = true;
  tick(g, { swap: true });
  tick(g, {}, 20);
  assert.equal(g.split, 1);
  tick(g, { light: true });
  tick(g, {}, 10);
  assert.equal(g.enemies[0].hp, 85);
  tick(g, {}, 20);
  tick(g, {}, 55);
  tick(g, { swap: true, heavy: true });
  tick(g, {}, 24);
  assert.equal(g.enemies[0].hp, 41);
});
test("parry block dodge and damage", () => {
  for (const [key, hp] of [
    ["guard", 100],
    ["roll", 100],
    ["none", 86],
    ["block", 100],
  ]) {
    const g = new Game();
    g.active = true;
    const e = g.enemies[0];
    Object.assign(e, { x: 0, z: -6, wind: 0.01 });
    if (key === "block") g.guard = 0.5;
    tick(g, { [key]: true, guard: key === "guard" || key === "block" });
    assert.equal(g.hp, hp);
    assert.equal(e.hp, key === "guard" ? 61 : 85);
  }
});
test("defeat and restart", () => {
  const g = new Game();
  tick(g, { z: 1 });
  tick(g, {}, 1800);
  assert.equal(g.hp, 0);
  tick(g, { restart: true });
  assert.equal(g.hp, 100);
});
test("win using lock, pursuit and ice combos", () => {
  const g = new Game();
  tick(g, { lock: true });
  for (let j = 0; j < 2400 && !g.over; j++)
    tick(g, {
      z:
        Math.min(...g.alive.map((e) => Math.hypot(g.x - e.x, g.z - e.z))) > 2
          ? 1
          : 0,
      light: j % 31 === 0,
      ice: j % 124 === 0,
    });
  assert.equal(g.alive.length, 0);
});
import { InputManager as Input } from "./src/InputManager.ts";
test("standard pad deadzone, edge, switch and disconnect", (t) => {
  t.after(() => {
    delete globalThis.window;
    delete navigator.getGamepads;
  });
  globalThis.window = {};
  const input = new Input({ addEventListener() {} });
  let pads = [
    {
      axes: [0.1, -0.8, 0.4, 0],
      buttons: Array.from({ length: 12 }, (_, i) => ({ pressed: i === 5 })),
    },
  ];
  Object.defineProperty(navigator, "getGamepads", {
    configurable: true,
    value: () => pads,
  });
  const state = input.read(0.01);
  assert.equal(state.x, 0);
  assert.equal(state.z, 0.8);
  assert.ok(state.yaw > 0 && state.swap && input.pad);
  assert.equal(input.read(0.01).swap, false);
  pads = [];
  input.press("KeyJ");
  assert.ok(input.read(0.01).light && !input.pad);
});
test("training counts effective damage, pauses intermission and spawns boss", () => {
  const g = new Game(true);
  for (let j = 1; j < 3; j++) {
    const e = g.alive[0];
    g.damage(e, 1000, "heavy");
    assert.equal(g.kills, j);
    assert.equal(g.total, 140 * j);
    assert.equal(g.over, false);
    tick(g, { pause: true });
    tick(g, {}, 240);
    assert.equal(g.wait, 3);
    tick(g, { pause: true });
    tick(g, {}, 181);
    assert.equal(g.wave, j + 1);
    assert.equal(g.alive.length, 1);
  }
  assert.equal(g.alive[0].boss, true);
  tick(g, {}, 310);
  assert.equal(g.dps, 0);
  tick(g, { reset: true });
  assert.equal(g.wave, 1);
  assert.equal(g.total, 0);
  tick(g, { mode: true });
  assert.equal(g.training, false);
  assert.equal(g.alive.length, 3);
});
test("buffer accepts late followup and dodge cancels recovery", () => {
  const g = new Game(true);
  tick(g, { light: true });
  tick(g, {}, 17);
  tick(g, { heavy: true });
  tick(g, {}, 10);
  assert.equal(g.kind, "heavy");
  assert.equal(g.combo, 2);
  tick(g, {}, 17);
  tick(g, { roll: true });
  assert.ok(g.roll > 0);
  assert.equal(g.attack, 0);
});
test("element presets change burn damage and freeze duration", () => {
  for (let focus = 0; focus <= 2; focus++) {
    const g = new Game(true);
    g.focus = focus;
    const e = g.alive[0];
    e.z = g.z + 3;
    tick(g, { fire: true });
    tick(g, {}, 200);
    assert.equal(g.total, 48 + (2 + focus * 2) * 4);
    tick(g, { ice: true });
    tick(g, {}, 10);
    assert.ok(Math.abs(e.freeze - (1.5 + 0.5 * (2 - focus))) < 0.05);
    assert.equal(e.slow, 2 - focus);
  }
});

import B from "babylonjs";
import { pose } from "./src/pose.ts";
import { warrior } from "./src/warrior.ts";
test("one-hand grip, split grips and aligned crescent through light and heavy arcs", () => {
  const engine = new B.NullEngine();
  try {
    const scene = new B.Scene(engine),
      hero = warrior(scene);
    const blades = [0, 1].map(() => new B.TransformNode("blade", scene));
    const rig = { hero, blades, embers: [[], []] };
    const g = new Game(true);
    const V = B.Vector3;
    const tip = (m, y) =>
      new V(0, m.scaling.y * y, 0)
        .applyRotationQuaternion(m.rotationQuaternion)
        .add(m.position);
    for (const kind of ["light", "heavy"])
      for (const split of [0, 0.5, 1])
        for (let n = 0; n <= 60; n++) {
          Object.assign(g, {
            kind,
            split,
            attack: 1 - n / 60,
            combo: 1 + Number(kind === "heavy"),
          });
          pose(rig, g, n / 60, 1 / 60);
          assert.ok(
            V.Distance(hero.joints[1].glove.position, blades[0].position) <
              1e-5,
          );
          if (split === 0) {
            assert.ok(
              V.Distance(tip(blades[0], 1.65), tip(blades[1], 0.32)) < 1e-5,
            );
            assert.ok(
              V.Distance(hero.joints[0].glove.position, blades[1].position) >
                0.5,
            );
          }
          if (split === 1)
            assert.ok(
              V.Distance(hero.joints[0].glove.position, blades[1].position) <
                1e-5,
            );
          for (const j of hero.joints) {
            assert.ok(V.Distance(tip(j.lower, 0.5), j.glove.position) < 1e-5);
            assert.ok(V.Distance(tip(j.shin, 0.5), j.boot.position) < 1e-5);
          }
        }
  } finally {
    engine.dispose();
  }
});

function dummyGame(dual = false) {
  const g = new Game(true);
  tick(g, { dummy: true });
  g.dual = dual;
  g.split = +dual;
  g.alive[0].z = g.z + 1.7;
  return g;
}
test("combo graph branches and finishers land on target", () => {
  for (const [dual, path, technique, total] of [
    [false, "LLLH", "vortex", 152],
    [true, "LLH", "cross", 115],
    [true, "HH", "leap", 120],
  ]) {
    const g = dummyGame(dual);
    for (const key of path) {
      tick(g, { [key === "L" ? "light" : "heavy"]: true });
      for (let i = 0; i < 80 && g.attack; i++) tick(g);
    }
    assert.equal(g.technique, technique);
    assert.equal(g.total, total);
  }
});
test("hitstop retains switch, buffered dodge cancels at recovery", () => {
  const g = dummyGame();
  tick(g, { light: true });
  for (let n = 0; n < 30 && !g.stop; n++) tick(g);
  assert.ok(g.stop >= 0.04 && g.stop <= 0.08);
  const value = g.attack;
  tick(g, { swap: true });
  assert.equal(g.attack, value);
  tick(g, {}, 4);
  assert.equal(g.technique, "switch");
  assert.ok(g.dual);
  tick(g, {}, 6);
  tick(g, { roll: true });
  tick(g, {}, 10);
  assert.ok(g.roll > 0);
});
test("guard armor rejects light, breaks against heavy or switch", () => {
  for (const action of ["heavy", "swap"]) {
    const g = new Game(true);
    g.wave = 2;
    g.spawn();
    const e = g.alive[0];
    e.z = g.z + 2;
    tick(g, { light: true });
    tick(g, {}, 14);
    assert.equal(e.hp, e.max);
    assert.ok(e.armor);
    tick(g, { [action]: true });
    tick(g, {}, 24);
    assert.ok(!e.armor && e.stagger > 0 && e.hp < e.max);
  }
});
test("parry slows simulation and staggers, acceleration and braking are gradual", () => {
  const g = new Game(true);
  g.active = true;
  const e = g.alive[0];
  e.z = g.z + 2;
  e.wind = 0.01;
  tick(g, { guard: true });
  assert.ok(g.slowTime > 0 && e.stagger > 0);
  tick(g, {}, 6);
  assert.ok(g.frame < 1 / 60);
  const run = dummyGame();
  tick(run, { z: 1, sprint: true });
  assert.ok(run.player.vz > 0 && run.player.vz < 7);
  tick(run, { z: 1, sprint: true }, 18);
  assert.equal(run.player.state, "sprint");
  tick(run);
  assert.ok(run.player.vz > 0 && run.player.vz < 7);
});
test("combined hits behind, dual isolates one, vortex pushes away", () => {
  for (const dual of [false, true]) {
    const g = new Game();
    g.dual = dual;
    Object.assign(g.enemies[0], { x: 0, z: -6, dummy: true });
    Object.assign(g.enemies[1], { x: 0, z: -10, dummy: true });
    tick(g, { light: true });
    tick(g, {}, 15);
    assert.equal(g.enemies[1].hp, dual ? 85 : 65);
  }
  const g = new Game(true);
  const e = g.alive[0];
  e.z = -6;
  g.path = "LLL";
  g.chain = 0.8;
  tick(g, { heavy: true });
  tick(g, {}, 34);
  assert.ok(e.z > -4.5);
});
import { clearance, CameraController } from "./src/CameraController.ts";
test("camera shortens at arena column, leaves gateway clear and widens on sprint", () => {
  const a = Math.PI / 8;
  assert.ok(
    clearance(
      13 * Math.sin(a),
      13 * Math.cos(a),
      4 * Math.sin(a),
      4 * Math.cos(a),
    ) < 0.5,
  );
  assert.equal(clearance(0, 13, 0, 4), 1);
  const cam = {
    position: new B.Vector3(),
    rotation: new B.Vector3(),
    fov: 0.91,
  };
  const c = new CameraController(),
    g = new Game(true);
  tick(g, { sprint: true, z: 1 }, 12);
  c.update(cam, g, 0.05);
  assert.ok(cam.fov > 0.91);
  tick(g, { heavy: true });
  c.update(cam, g, 0.05);
  assert.ok(cam.fov < 0.91);
});
test("combat bindings route keyboard and mouse to actions", (t) => {
  globalThis.window = {};
  t.after(() => {
    delete globalThis.window;
  });
  const input = new Input({ addEventListener() {} });
  for (const [code, action] of Object.entries({
    M0: "light",
    M2: "heavy",
    KeyQ: "swap",
    KeyF: "lock",
    ShiftLeft: "roll",
    Space: "guard",
    KeyE: "guard",
    KeyX: "sprint",
    KeyG: "dummy",
  })) {
    input.press(code);
    assert.equal(input.read(0.016)[action], true);
    input.keys.clear();
  }
});
