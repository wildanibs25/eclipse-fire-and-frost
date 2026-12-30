import * as B from "babylonjs";
import { Game, angle } from "./game";
import { art } from "./art";
import { Input } from "./input";
const canvas = document.querySelector("canvas")!,
  $ = (id: string) => document.getElementById(id)!;
async function start() {
  let engine: B.AbstractEngine;
  try {
    if (!(await B.WebGPUEngine.IsSupportedAsync)) throw Error();
    const gpu = new B.WebGPUEngine(canvas);
    await gpu.initAsync();
    engine = gpu;
  } catch {
    engine = new B.Engine(canvas, true);
  }
  const s = new B.Scene(engine),
    V = B.Vector3,
    cam = new B.FreeCamera("view", V.Zero(), s);
  cam.minZ = 0.08;
  cam.fov = 0.91;
  const { hero, foes, blades, motes, pulse } = art(s),
    g = new Game(),
    input = new Input(canvas);
  const labels = foes.map(() => {
    const el = document.createElement("div");
    el.className = "enemy";
    document.body.append(el);
    return el;
  });
  const bars = document.querySelectorAll<HTMLElement>("header u");
  window.onresize = () => engine.resize();
  let time = 0,
    last = "";
  engine.runRenderLoop(() => {
    const dt = Math.min(0.06, engine.getDeltaTime() / 1000);
    g.step(input.read(dt), dt);
    if (!g.paused && !g.over) time += dt;
    const a = g.yaw,
      r = 4.25 * Math.cos(g.pitch);
    cam.position.set(
      g.x - Math.sin(a) * r + 0.78 * Math.cos(a),
      1.58 + 4.25 * Math.sin(g.pitch),
      g.z - Math.cos(a) * r - 0.78 * Math.sin(a),
    );
    cam.rotation.set(g.pitch, a, 0);
    const swing = g.attack ? Math.sin((Math.PI * g.attack) / g.duration) : 0;
    hero.root.position.set(g.x, 0, g.z);
    hero.root.rotation.y = g.face;
    hero.body.rotation.set(
      g.roll > 0 ? (g.roll / 0.34) * Math.PI * 2 : 0,
      swing * (g.combo % 2 ? 1 : -1) * 1.24,
      0,
    );
    hero.body.position.y =
      g.roll > 0 ? 0.9 * (1 - Math.cos(hero.body.rotation.x)) : 0;
    hero.limbs.forEach(
      (l, j) =>
        (l.rotation.x =
          j % 2
            ? -0.23 - swing * 1.36 - (g.guard ? 1 : 0)
            : Math.sin(g.walk) * (j ? -0.54 : 0.54)),
    );
    blades.forEach((m, j) => {
      const k = j ? -1 : 1;
      m.position.set(
        j ? 0.48 - g.split * 0.96 : 0.48,
        0.92 + 0.44 * swing + 0.34 * +!!g.guard,
        0.19 + 0.48 * swing,
      );
      m.rotation.set(
        0.38 + swing * 1.08 + g.split * 0.36,
        0,
        -0.69 * (j ? 1 - 2 * g.split : 1) - swing * k * 0.85,
      );
      if (j) {
        m.position.y +=
          1.97 *
          (1 - g.split) *
          Math.cos(m.rotation.z) *
          Math.cos(m.rotation.x);
        m.position.x -= 1.97 * (1 - g.split) * Math.sin(m.rotation.z);
        m.position.z +=
          1.97 *
          (1 - g.split) *
          Math.cos(m.rotation.z) *
          Math.sin(m.rotation.x);
        m.scaling.x = -1 + 2 * g.split || 0.001;
        m.rotation.z += Math.PI * (1 - g.split);
      }
    });
    pulse.forEach((m, j) => {
      m.setEnabled(g.attack > 0 && g.kind === (j ? "ice" : "fire"));
      m.position.set(g.x, 0.15, g.z);
      m.scaling.setAll(0.2 + 9.8 * (1 - g.attack / g.duration));
    });
    motes.forEach((m, j) => {
      m.position.y = (m.position.y + dt * 0.48) % 6;
      m.rotation.z = time + j;
    });
    foes.forEach(({ root, limbs, body }, j) => {
      const e = g.enemies[j],
        el = labels[j];
      root.setEnabled(e.hp > 0);
      root.position.set(e.x, e.flash > 0 ? 0.13 : 0, e.z);
      root.rotation.y = angle(e, g);
      body.rotation.x = e.flash > 0 ? -0.4 : e.wind > 0 ? -0.19 : 0;
      limbs[1].rotation.x = limbs[3].rotation.x =
        e.wind > 0 ? -2.3 : e.cool > 1.1 ? -1.5 : -0.34;
      const v = V.Project(
        new V(e.x, e.boss ? 3.9 : 2.65, e.z),
        B.Matrix.Identity(),
        s.getTransformMatrix(),
        new B.Viewport(0, 0, innerWidth, innerHeight),
      );
      el.hidden = e.hp <= 0 || v.z < 0 || v.z > 1 || g.over || g.paused;
      el.style.left = v.x + "px";
      el.style.top = v.y + "px";
      el.innerHTML =
        (g.locked && g.target === j ? "◇ " : "") +
        (e.freeze > 0
          ? "❄"
          : e.wind > 0
            ? "⚠ SERANGAN"
            : e.boss
              ? "RAJA ABU"
              : "") +
        '<i><u style="width:' +
        (100 * e.hp) / e.max +
        '%"></u></i>';
    });
    [g.hp, g.mana, g.energy].forEach((v, j) => (bars[j].style.width = v + "%"));
    $("hp").textContent = g.hp + " / 100";
    $("score").textContent = String(3 - g.alive.length);
    $("mode").textContent =
      (g.dual ? "BILAH KEMBAR" : "SABIT GANDA") +
      (g.chain > 0 ? "  × " + g.combo : "");
    $("skills")
      .querySelectorAll("kbd")
      .forEach((k, j) => {
        k.textContent = (input.pad ? ["LT", "RT", "RB"] : ["Q", "E", "R"])[j];
        k.parentElement!.style.opacity = j < 2 && g.mana < 35 ? ".4" : "1";
      });
    const keys = input.pad
      ? "LS Gerak RS Kamera X Ringan Y Berat|A Hindar LB Tangkis R3 Kunci Start Jeda"
      : "WASD Gerak Mouse Kamera J Ringan K Berat|Spasi Hindar F Tangkis L Kunci Esc Jeda";
    if (last !== keys) {
      last = keys;
      $("keys").innerHTML = keys
        .split("|")
        .map((row) => row.replace(/(\S+) (\S+)/g, "<kbd>$1</kbd>$2　"))
        .join("<br>");
    }
    $("msg").innerHTML = g.over
      ? (g.hp ? "Aruna dibebaskan" : "Kau gugur") +
        "<b>ENTER / A · MAIN LAGI</b>"
      : g.paused
        ? "Jeda<b>ESC / START · LANJUTKAN</b>"
        : "";
    canvas.style.filter = g.hurt > 0 ? "sepia(1) saturate(3)" : "";
    s.render();
  });
}
start().catch((e) => {
  $("msg").textContent = String(e);
  console.error(e);
});
