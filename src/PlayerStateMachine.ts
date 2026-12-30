import type { InputManager } from "./InputManager.ts";
import { Game, dist, angle, move } from "./game.ts";
import { startAttack, transform } from "./WeaponController.ts";
import { strike } from "./CombatSystem.ts";
type Controls = ReturnType<InputManager["read"]>;
export class PlayerStateMachine {
  state:
    | "idle"
    | "walk"
    | "run"
    | "sprint"
    | "attack"
    | "recovery"
    | "dodge"
    | "guard" = "idle";
  vx = 0;
  vz = 0;
  buffer(g: Game, i: Controls) {
    const action = i.roll
      ? "dodge"
      : i.swap
        ? "swap"
        : i.fire
          ? "fire"
          : i.ice
            ? "ice"
            : i.heavy
              ? "heavy"
              : i.light
                ? "light"
                : "";
    if (action) {
      g.queued = action;
      g.buffer = action === "dodge" ? 0.28 : 0.24;
    }
  }
  step(g: Game, i: Controls, dt: number, foes: Game["enemies"]) {
    const speed = Math.min(1, Math.hypot(i.x, i.z)),
      dir = g.yaw + Math.atan2(i.x, i.z);
    if (speed || g.queued) g.active = true;
    g.roll = Math.max(0, g.roll - dt);
    g.chain -= dt;
    g.hurt -= dt;
    g.mana = Math.min(100, g.mana + dt * 4);
    if (!g.guard && !g.roll && !g.attack)
      g.energy = Math.min(100, g.energy + 24 * dt);
    if (g.attack) {
      const before = 1 - g.attack / g.duration;
      g.attack = Math.max(0, g.attack - dt);
      const p = 1 - g.attack / g.duration;
      const lunge = g.technique === "leap" ? 1.68 : g.dual ? 0.68 : 0.32;
      const reach = (x: number) =>
        0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, x / 0.48));
      if (!foes.length || dist(g, foes[0]) > 1.52)
        move(g, g.face, lunge * (reach(p) - reach(before)));
      if (!g.hit && p >= 0.36) {
        g.hit = true;
        strike(g, foes);
      }
    }
    const phase = 1 - g.attack / g.duration;
    if ((g.buffer -= dt) < 0) g.queued = "";
    if (g.queued === "dodge" && g.energy >= 22 && !g.roll && phase >= 0.46) {
      g.attack = 0;
      g.queued = "";
      g.roll = 0.34;
      g.face = dir;
      g.energy -= 22;
      this.vx = this.vz = 0;
    }
    if (g.queued === "swap" && !g.roll && (!g.attack || (g.hit && !g.stop))) {
      transform(g);
      g.queued = "";
      if (i.heavy || i.light) g.queued = i.heavy ? "heavy" : "light";
    }
    g.split +=
      Math.sign(+g.dual - g.split) *
      Math.min(dt * 5.6, Math.abs(+g.dual - g.split));
    g.guard =
      i.guard && g.energy > 1 && !g.roll && !g.attack ? g.guard + dt : 0;
    if (
      g.queued &&
      g.queued !== "swap" &&
      g.queued !== "dodge" &&
      !g.guard &&
      !g.roll &&
      (!g.attack || (g.hit && phase >= 0.69)) &&
      startAttack(g, g.queued)
    ) {
      g.queued = "";
      const target = g.locked ? g.enemies[g.target] : foes[0];
      g.face =
        target && target.hp > 0 && dist(g, target) < 4.6
          ? angle(g, target)
          : g.yaw;
    }
    const top = g.guard ? 2 : i.walk ? 2.2 : i.sprint ? 7.25 : 4.8;
    const velocity = g.roll || g.attack ? 0 : speed * top;
    const blend = 1 - Math.exp(-dt * (velocity ? 14 : 23));
    this.vx += (Math.sin(dir) * velocity - this.vx) * blend;
    this.vz += (Math.cos(dir) * velocity - this.vz) * blend;
    const v = Math.hypot(this.vx, this.vz);
    g.stride = Math.min(1, v / 4.8);
    if (g.roll) {
      this.state = "dodge";
      const p = 1 - g.roll / 0.34;
      move(g, g.face, dt * (4 + 10 * Math.sin(p * Math.PI)));
    } else {
      this.state = g.attack
        ? 1 - g.attack / g.duration >= 0.46
          ? "recovery"
          : "attack"
        : g.guard
          ? "guard"
          : v < 0.05
            ? "idle"
            : v < 3
              ? "walk"
              : v > 5
                ? "sprint"
                : "run";
      if (!g.attack) g.face = g.locked || g.guard || !speed ? g.yaw : dir;
      if (v > 0.02) {
        const heading = Math.atan2(this.vx, this.vz);
        move(g, heading, v * dt);
        g.travel = Math.atan2(
          Math.sin(heading - g.face),
          Math.cos(heading - g.face),
        );
        g.walk += dt * v * 2.36;
      }
    }
  }
}
