import type { Game } from "./game.ts";
const branches: Record<string, string>[] = [
  { L: "arc", LL: "reverse", LLL: "spin", LLLH: "vortex", H: "cleave" },
  { L: "slash", LL: "thrust", LLH: "cross", H: "cleave", HH: "leap" },
];
export const names: Record<string, string> = {
  arc: "Busur",
  reverse: "Balik",
  spin: "Putaran",
  vortex: "Pusaran",
  slash: "Sabet",
  thrust: "Tusuk",
  cross: "Silang",
  cleave: "Belah",
  leap: "Terjang",
  switch: "Transisi",
  fire: "Api",
  ice: "Es",
};
export function startAttack(g: Game, kind: string) {
  const skill = kind === "fire" || kind === "ice",
    heavy = kind === "heavy";
  const cost = skill || kind === "switch" ? 0 : heavy ? 24 : 8;
  if (g.energy < cost || (skill && g.mana < 35)) return false;
  const graph = branches[+g.dual],
    key = heavy ? "H" : "L";
  const branch = (g.chain > 0 ? g.path : "") + key;
  g.path = skill || kind === "switch" ? "" : graph[branch] ? branch : key;
  g.technique = graph[g.path] ?? kind;
  g.energy -= cost;
  if (skill) g.mana -= 35;
  g.kind = kind;
  g.combo = g.chain > 0 ? g.combo + 1 : 1;
  g.chain = 1.17;
  g.duration = g.attack =
    (
      {
        vortex: 0.81,
        cross: 0.52,
        leap: 0.78,
        switch: 0.39,
        spin: 0.47,
        thrust: 0.315,
      } as Record<string, number>
    )[g.technique] ?? (heavy ? 0.68 : skill ? 0.43 : g.dual ? 0.33 : 0.395);
  g.hit = false;
  return true;
}
export function transform(g: Game) {
  const transition = g.chain > 0 && (g.attack > 0 || g.chain > 0.28);
  g.dual = !g.dual;
  g.path = "";
  if (transition) startAttack(g, "switch");
}
