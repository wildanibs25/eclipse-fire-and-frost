import { PlayerStateMachine } from "./PlayerStateMachine.ts";
import { enemyStep } from "./EnemyAI.ts";
import type { InputManager as Input } from "./InputManager.ts";
export type Point = { x: number; z: number };
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export const angle = (a: Point, b: Point) => Math.atan2(b.x - a.x, b.z - a.z);
export function move(a: Point, r: number, d: number) {
  a.x += Math.sin(r) * d;
  a.z += Math.cos(r) * d;
  const f = Math.max(1, Math.hypot(a.x, a.z) / 13);
  a.x /= f;
  a.z /= f;
}
export class Game {
  player = new PlayerStateMachine();
  stop = 0;
  shake = 0;
  slowTime = 0;
  burst = { x: 0, z: 0, age: 1 };
  technique = "";
  path = "";
  dummy = false;
  frame = 0;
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
    armor: false,
    dummy: false,
    stagger: 0,
    push: 0,
    direction: 0,
    cool: 0,
    flash: 0,
    freeze: 0,
    burn: 0,
    slow: 0,
    boss: i === 2,
  }));
  training = false;
  wave = 1;
  wait = 0;
  total = 0;
  kills = 0;
  clock = 0;
  focus = 1;
  get frost() {
    return 2 - this.focus;
  }
  recent: { at: number; value: number; index: number; element: string }[] = [];
  queued = "";
  buffer = 0;
  stride = 0;
  travel = 0;
  constructor(training = false) {
    this.training = training;
    if (training) this.spawn();
  }
  spawn() {
    for (const e of this.enemies) e.hp = 0;
    const index = this.wave % 3 === 0 ? 2 : (this.wave - 1) % 2;
    const e = this.enemies[index];
    const distance =
      Math.hypot(this.x, this.z) > 6 ? angle(this, { x: 0, z: 0 }) : this.yaw;
    this.yaw = this.face = distance;
    const hp = this.dummy ? 9999 : e.boss ? 250 : 140;
    Object.assign(e, {
      x: this.x + Math.sin(distance) * (this.dummy ? 2.1 : 6),
      z: this.z + Math.cos(distance) * (this.dummy ? 2.1 : 6),
      hp,
      max: hp,
      wind: 0,
      armor: false,
      dummy: false,
      stagger: 0,
      push: 0,
      direction: 0,
      cool: 0,
      flash: 0,
      freeze: 0,
      burn: 0,
      slow: 0,
    });
    e.armor = !this.dummy && this.wave % 3 === 2;
    e.dummy = this.dummy;
    this.hp = this.energy = this.mana = 100;
    this.active = this.wave > 1;
    this.target = index;
  }
  damage(e: Game["enemies"][number], amount: number, element: string) {
    const value = Math.min(e.hp, amount);
    e.hp -= value;
    this.total += value;
    this.recent.push({
      at: this.clock,
      value,
      index: this.enemies.indexOf(e),
      element,
    });
    e.flash = 0.13;
    if (e.hp === 0) {
      this.kills++;
      if (this.training) this.wait = 3;
    }
  }
  get dps() {
    return this.recent.reduce((sum, h) => sum + h.value, 0) / 5;
  }
  get alive() {
    return this.enemies.filter((e) => e.hp > 0);
  }
  get over() {
    return this.hp <= 0 || (!this.training && !this.alive.length);
  }
  step(i: ReturnType<Input["read"]>, dt: number) {
    this.frame = 0;
    if (i.dummy && this.training && !this.paused && !this.over) {
      this.dummy = !this.dummy;
      this.wave = 1;
      this.wait = 0;
      this.spawn();
      return;
    }
    if (i.mode || i.reset || (this.over && i.restart)) {
      const focus = this.focus;
      Object.assign(this, new Game(i.mode ? !this.training : this.training));
      this.focus = focus;
      return;
    }
    if (this.over) return;
    if (i.focus && this.training) this.focus = (this.focus + 1) % 3;
    if (i.pause || i.blur) this.paused = i.blur || !this.paused;
    if (this.paused) return;
    this.player.buffer(this, i);
    this.shake = Math.max(0, this.shake - dt * 0.52);
    this.burst.age += dt;
    if (this.stop > 0) {
      const freeze = Math.min(dt, this.stop);
      dt -= freeze;
      this.stop -= freeze;
      if (dt <= 0) return;
    }
    if (this.slowTime > 0) {
      this.slowTime -= dt;
      dt *= 0.26;
    }
    this.frame = dt;
    this.clock += dt;
    while (this.recent.length && this.clock - this.recent[0].at >= 5)
      this.recent.shift();
    if (this.wait > 0) {
      this.wait = Math.max(0, this.wait - dt);
      if (!this.wait) {
        this.wave++;
        this.spawn();
      }
    }
    const foes = this.alive.sort((a, b) => dist(this, a) - dist(this, b));
    if (i.lock) this.locked = !this.locked;
    if (foes.length && (!this.enemies[this.target].hp || i.lock))
      this.target = this.enemies.indexOf(foes[0]);
    this.yaw =
      this.locked && foes.length
        ? angle(this, this.enemies[this.target])
        : this.yaw + i.yaw;
    this.pitch = Math.max(-0.08, Math.min(0.8, this.pitch + i.pitch));
    this.player.step(this, i, dt, foes);
    enemyStep(this, dt, foes);
  }
}
