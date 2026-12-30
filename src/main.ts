import { pose } from "./pose";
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
  const sceneArt = art(s),
    { foes, motes, pulse, sparks } = sceneArt,
    g = new Game(true),
    input = new Input(canvas);
  const labels = foes.map(() => {
    const el = document.createElement("div");
    el.className = "enemy";
    document.body.append(el);
    return el;
  });
  const hits = Array.from({ length: 16 }, () => {
    const el = document.createElement("div");
    el.className = "hit";
    document.body.append(el);
    return el;
  });
  const cache = new Map<HTMLElement, string>();
  function update(el: HTMLElement, value: string) {
    if (cache.get(el) !== value) {
      el.innerHTML = value;
      cache.set(el, value);
    }
  }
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
      g.x - Math.sin(a) * r + 1.19 * Math.cos(a),
      1.58 + 4.25 * Math.sin(g.pitch),
      g.z - Math.cos(a) * r - 1.19 * Math.sin(a),
    );
    cam.rotation.set(g.pitch, a, 0);
    pose(sceneArt, g, time);
    sparks.forEach((m, j) => {
      const e = g.enemies[Math.floor(j / 8)];
      const ice = j % 2;
      m.setEnabled(e.hp > 0 && (ice ? e.freeze > 0 : e.burn > 0));
      if (!m.isEnabled()) return;
      const a = j * 1.57 + time * (ice ? 0.4 : 2),
        t = (time * 1.7 + j * 0.23) % 1;
      m.position.set(
        e.x + 0.55 * Math.cos(a),
        ice ? 0.48 : t * 1.85,
        e.z + 0.55 * Math.sin(a),
      );
      m.scaling.set(
        ice ? 0.26 : 0.13,
        ice ? 1.4 : 0.57 * (1 - t),
        ice ? 0.26 : 0.13,
      );
      m.rotation.z = ice ? 0.4 * Math.cos(a) : 0.16;
    });
    pulse.forEach((m, j) => {
      m.setEnabled(g.attack > 0 && g.kind === (j ? "ice" : "fire"));
      m.position.set(g.x, 0.15, g.z);
      m.scaling.setAll(0.2 + 9.8 * (1 - g.attack / g.duration));
    });
    motes.forEach((m, j) => {
      m.position.y = (time * 0.48 + j * 1.37) % 6;
      m.rotation.z = time + j;
    });
    hits.forEach((el, j) => {
      const h = g.recent[g.recent.length - 1 - j];
      el.hidden = !h || g.clock - h.at > 0.84 || g.paused || g.over;
      if (el.hidden) return;
      const e = g.enemies[h.index],
        age = g.clock - h.at;
      const v = V.Project(
        new V(e.x, (e.boss ? 3.3 : 2.1) + age * 1.5, e.z),
        B.Matrix.Identity(),
        s.getTransformMatrix(),
        new B.Viewport(0, 0, innerWidth, innerHeight),
      );
      el.hidden = v.z < 0 || v.z > 1;
      el.style.left = v.x + 38 * ((j % 3) - 1) + "px";
      el.style.top = v.y + "px";
      el.style.color =
        h.element === "ice"
          ? "#85eaff"
          : ["fire", "burn"].includes(h.element)
            ? "#ff914e"
            : "#fff4cf";
      el.style.opacity = String(Math.min(1, (0.84 - age) * 4));
      update(el, String(h.value));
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
      update(
        el,
        (g.locked && g.target === j ? "◇ " : "") +
          (e.freeze > 0
            ? "❄ BEKU"
            : e.burn > 0
              ? "🔥 BAKAR"
              : e.slow > 0
                ? "LAMBAT"
                : e.wind > 0
                  ? "⚠ SERANGAN"
                  : e.boss
                    ? "RAJA ABU"
                    : "") +
          " " +
          e.hp +
          '<i><u style="width:' +
          (100 * e.hp) / e.max +
          '%"></u></i>',
      );
    });
    [g.hp, g.mana, g.energy].forEach((v, j) => (bars[j].style.width = v + "%"));
    update($("hp"), g.hp + " / 100");
    update($("area"), g.training ? "Arena Latihan" : "Reruntuhan Aruna");
    update($("title"), g.training ? "RONDE " + g.wave : "JEJAK GERHANA");
    update(
      $("score"),
      g.training
        ? g.kills + " monster tumbang"
        : "Kalahkan penjaga " + g.kills + " / 3",
    );
    update(
      $("next"),
      g.wait > 0 ? "Lawan berikutnya dalam " + Math.ceil(g.wait) + "…" : "",
    );
    update(
      $("build"),
      g.training ? "API " + g.focus + "　❄ ES " + g.frost : "PERTEMPURAN",
    );
    update($("dps"), g.dps.toFixed(1));
    update($("total"), String(g.total));
    const buttons = input.pad ? ["↑", "↓", "←"] : ["B", "N", "T"];
    update(
      $("options"),
      (g.training ? buttons[0] + " Fokus · " : "") +
        buttons[1] +
        " Ulang<br>" +
        buttons[2] +
        (g.training ? " Ke Aruna" : " Latihan"),
    );

    update(
      $("mode"),
      (g.dual ? "BILAH KEMBAR" : "SABIT GANDA") +
        (g.chain > 0 ? "  × " + g.combo : ""),
    );
    $("skills")
      .querySelectorAll("kbd")
      .forEach((k, j) => {
        update(k, (input.pad ? ["LT", "RT", "RB"] : ["Q", "E", "R"])[j]);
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
    update(
      $("msg"),
      g.over
        ? (g.hp ? "Aruna dibebaskan" : "Kau gugur") +
            "<b>ENTER / A · MAIN LAGI</b>"
        : g.paused
          ? "Jeda<b>ESC / START · LANJUTKAN</b>"
          : "",
    );
    canvas.style.filter = g.hurt > 0 ? "sepia(1) saturate(3)" : "";
    s.render();
  });
}
start().catch((e) => {
  $("msg").textContent = String(e);
  console.error(e);
});
