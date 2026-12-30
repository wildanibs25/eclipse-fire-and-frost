import test from "node:test";
import assert from "node:assert/strict";
import { Game } from "./src/game.ts";
const tick = (g, data = {}, n = 1) => {
  while (n--) g.step({ x: 0, z: 0, pitch: 0, yaw: 0, ...data }, 1 / 60);
};
test("arena bounds and pause", () => {
  const g = new Game();
  tick(g, { z: -1 }, 100);
  assert.equal(g.z, -13);
  const before = g.x;
  tick(g, { pause: true });
  tick(g, { x: 1 });
  assert.equal(g.x, before);
});
test("transformation and range", () => {
  const g = new Game();
  g.enemies[0].x = 0;
  g.enemies[0].z = -5;
  tick(g, { swap: true });
  tick(g, {}, 20);
  assert.equal(g.split, 1);
  tick(g, { light: true });
  tick(g, {}, 10);
  assert.equal(g.enemies[0].hp, 85);
  tick(g, {}, 20);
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
import { Input } from "./src/input.ts";
test("standard pad deadzone, edge, switch and disconnect", () => {
  globalThis.window = {};
  const input = new Input({});
  let pads = [
    {
      axes: [0.1, -0.8, 0.4, 0],
      buttons: Array.from({ length: 12 }, (_, i) => ({ pressed: i === 5 })),
    },
  ];
  Object.defineProperty(navigator, "getGamepads", { value: () => pads });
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
