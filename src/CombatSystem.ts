import { Game, angle, dist } from "./game.ts";
type Enemy = Game["enemies"][number];
export function impact(g: Game, e: Enemy, force: number) {
  g.stop = Math.max(g.stop, force);
  g.shake = force * 1.2;
  g.burst = { x: e.x, z: e.z, age: 0 };
}
export function strike(g: Game, foes: Enemy[]) {
  const skill = g.kind === "fire" || g.kind === "ice",
    heavy = g.kind === "heavy",
    swap = g.kind === "switch";
  const single = g.dual && !skill && !swap;
  const range = skill ? 5 : single ? 2.55 : 3.4;
  for (const e of foes) {
    if (dist(g, e) > range || (single && Math.cos(angle(g, e) - g.face) < 0.22))
      continue;
    impact(g, e, heavy ? 0.078 : swap ? 0.06 : 0.045);
    if (e.armor && !heavy && !swap) {
      e.flash = 0.11;
      continue;
    }
    if (e.armor) {
      e.armor = false;
      e.stagger = 1.25;
      e.wind = 0;
    }
    const damage =
      (
        {
          vortex: 82,
          cross: 69,
          leap: 76,
          thrust: 26,
          spin: 30,
          switch: 34,
          fire: 48,
          ice: 22,
        } as Record<string, number>
      )[g.technique] ?? (heavy ? 44 : 20);
    g.damage(e, damage, g.kind);
    if (g.kind === "ice") {
      e.freeze = 1.5 + 0.5 * g.frost;
      e.slow = g.frost;
    }
    if (g.kind === "fire") e.burn = 2 + g.focus * 2;
    if (!e.dummy) {
      e.push = g.technique === "vortex" ? 20 : heavy ? 4 : 1.3;
      e.direction = angle(g, e);
      if (heavy || swap) {
        e.wind = 0;
        e.stagger = Math.max(e.stagger, 0.42);
      }
    }
    if (single) break;
  }
}
