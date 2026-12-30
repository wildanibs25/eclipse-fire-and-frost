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
