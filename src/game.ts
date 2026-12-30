import type { Input } from "./input.ts";
export type Point = { x: number; z: number };
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export const angle = (a: Point, b: Point) => Math.atan2(b.x - a.x, b.z - a.z);
function move(a: Point, r: number, d: number) {
  a.x += Math.sin(r) * d;
  a.z += Math.cos(r) * d;
  const f = Math.max(1, Math.hypot(a.x, a.z) / 13);
  a.x /= f;
  a.z /= f;
}
export class Game {
  x = 0;
  z = -8;
  yaw = 0;
  pitch = 0.15;
  face = 0;
  hp = 100;
  mana = 100;
  energy = 100;
  dual = false;
  split = 0;
  roll = 0;
  guard = 0;
  hurt = 0;
  combo = 0;
  chain = 0;
  walk = 0;
  paused = false;
  locked = false;
  attack = 0;
  duration = 1;
  hit = false;
  kind = "";
  target = 0;
  active = false;
  enemies = [
    [-2, 1],
    [3, 4],
    [0, 10],
  ].map(([x, z], i) => ({
    x,
    z,
    hp: i === 2 ? 170 : 85,
    max: i === 2 ? 170 : 85,
    wind: 0,
    cool: 0,
    flash: 0,
    freeze: 0,
    boss: i === 2,
  }));
  get alive() {
    return this.enemies.filter((e) => e.hp > 0);
  }
  get over() {
    return this.hp <= 0 || !this.alive.length;
  }
  step(i: ReturnType<Input["read"]>, dt: number) {
    if (this.over) {
      if (i.restart) Object.assign(this, new Game());
      return;
    }
    if (i.pause || i.blur) this.paused = i.blur || !this.paused;
    if (this.paused) return;
    const foes = this.alive.sort((a, b) => dist(this, a) - dist(this, b));
    if (i.lock) this.locked = !this.locked;
    if (!this.enemies[this.target].hp || i.lock)
      this.target = this.enemies.indexOf(foes[0]);
    this.yaw = this.locked
      ? angle(this, this.enemies[this.target])
      : this.yaw + i.yaw;
    this.pitch = Math.max(-0.08, Math.min(0.8, this.pitch + i.pitch));
    this.roll -= dt;
    this.chain -= dt;
    this.hurt -= dt;
    this.mana = Math.min(100, this.mana + 4 * dt);
    if (!this.guard && this.roll <= 0 && this.attack <= 0)
      this.energy = Math.min(100, this.energy + 24 * dt);
    if (i.swap && !this.attack) this.dual = !this.dual;
    this.split +=
      Math.sign(+this.dual - this.split) *
      Math.min(dt * 4, Math.abs(+this.dual - this.split));
    const speed = Math.min(1, Math.hypot(i.x, i.z)),
      dir = this.yaw + Math.atan2(i.x, i.z);
    if (speed || i.light || i.heavy || i.fire || i.ice || i.roll)
      this.active = true;
    if (i.roll && this.energy >= 22 && this.roll <= 0 && !this.attack) {
      this.roll = 0.34;
      this.energy -= 22;
      this.face = dir;
    }
    this.guard =
      i.guard && this.energy > 1 && this.roll <= 0 && !this.attack
        ? this.guard + dt
        : 0;
    if (this.roll > 0) move(this, this.face, 10 * dt);
    else if (!this.attack) {
      this.face = this.locked || this.guard || !speed ? this.yaw : dir;
      move(this, dir, speed * dt * (this.guard ? 2 : 5));
      this.walk += speed * dt * 11;
      const skill = i.fire || i.ice,
        cost = skill ? 0 : i.heavy ? 24 : 8;
      if (
        !this.guard &&
        (skill || i.light || i.heavy) &&
        this.energy >= cost &&
        (!skill || this.mana >= 35)
      ) {
        this.kind = i.fire
          ? "fire"
          : i.ice
            ? "ice"
            : i.heavy
              ? "heavy"
              : "light";
        this.energy -= cost;
        if (skill) this.mana -= 35;
        this.combo = this.chain > 0 ? (this.combo % 3) + 1 : 1;
        this.chain = 1.15;
        this.attack = this.duration =
          (i.heavy ? 0.79 : 0.49) * (this.dual ? 0.72 : 1);
        this.hit = false;
        if (dist(this, foes[0]) < 4) this.face = angle(this, foes[0]);
      }
    } else {
      this.attack = Math.max(0, this.attack - dt);
      if (!this.hit && this.attack < this.duration * 0.58) {
        this.hit = true;
        const skill = ["fire", "ice"].includes(this.kind);
        for (const e of foes)
          if (
            dist(this, e) < (skill ? 5 : this.dual ? 2.6 : 3.4) &&
            (skill || Math.cos(angle(this, e) - this.face) > -0.15)
          ) {
            e.hp -=
              ({ fire: 48, ice: 22, heavy: 44, light: 20 }[this.kind] ?? 0) +
              (this.combo === 3 ? 10 : 0);
            e.flash = 0.18;
            if (this.kind === "ice") e.freeze = 2;
            move(e, angle(this, e), 0.32);
          }
      }
    }
    for (const e of this.alive) {
      e.flash -= dt;
      e.freeze -= dt;
      if (!this.active || e.freeze > 0 || (e.boss && foes.length > 1)) continue;
      const d = dist(e, this);
      e.cool -= dt;
      if (e.wind > 0) {
        e.wind -= dt;
        if (e.wind <= 0) {
          e.cool = 1.35;
          if (d < 2.65 && this.roll <= 0) {
            if (this.guard && this.guard < 0.23) {
              e.freeze = 2;
              e.hp -= 24;
              e.flash = 0.2;
            } else if (this.guard) this.energy = Math.max(0, this.energy - 20);
            else {
              this.hp = Math.max(0, this.hp - (e.boss ? 25 : 14));
              this.hurt = 0.25;
            }
          }
        }
      } else if (d > 1.85) move(e, angle(e, this), dt * (e.boss ? 2.6 : 1.65));
      else if (e.cool <= 0) e.wind = e.boss ? 0.57 : 0.83;
      if (d < 1.18) move(e, angle(this, e), dt * 6);
      for (const b of foes)
        if (b !== e && dist(e, b) < 1.45) move(e, angle(b, e), dt * 2);
    }
  }
}
