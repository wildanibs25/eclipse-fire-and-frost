import { Game, move, dist, angle } from "./game.ts";
import { impact } from "./CombatSystem.ts";
export function enemyStep(g: Game, dt: number, foes: Game["enemies"]) {
  for (const e of g.alive) {
    if (e.burn > 0) {
      const before = Math.ceil(e.burn);
      e.burn = Math.max(0, e.burn - dt * 2);
      if (Math.ceil(e.burn) < before) g.damage(e, 4, "burn");
      if (!e.hp) continue;
    }
    e.flash -= dt;
    if (e.push > 0.05) {
      move(e, e.direction, e.push * dt);
      e.push *= Math.exp(-dt * 6);
    }
    e.stagger -= dt;
    if (e.stagger > 0) continue;
    e.freeze -= dt;
    if (e.dummy || !g.active || e.freeze > 0 || (e.boss && foes.length > 1))
      continue;
    e.slow = Math.max(0, e.slow - dt);
    const d = dist(e, g);
    e.cool -= dt;
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) {
        e.cool = 1.35;
        if (d < 2.65 && g.roll <= 0.055) {
          if (g.guard && g.guard < 0.23) {
            e.stagger = 1.65;
            g.slowTime = 0.42;
            impact(g, e, 0.065);
            g.damage(e, 24, "parry");
            e.flash = 0.2;
          } else if (g.guard) g.energy = Math.max(0, g.energy - 20);
          else {
            g.hp = Math.max(0, g.hp - (e.boss ? 25 : 14));
            g.hurt = 0.25;
          }
        }
      }
    } else if (d > 1.85)
      move(
        e,
        angle(e, g),
        dt *
          (e.slow > 0 ? 0.45 : 1) *
          (e.armor ? 1.75 : e.boss ? 2.6 : g.training ? 2.65 : 1.65),
      );
    else if (e.cool <= 0) e.wind = e.boss ? 0.57 : 0.83;
    if (d < 1.18) move(e, angle(g, e), dt * 6);
    for (const b of foes)
      if (b !== e && dist(e, b) < 1.45) move(e, angle(b, e), dt * 2);
  }
}
