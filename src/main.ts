import { CameraController } from "./CameraController";
import { effects } from "./effects";
import { names } from "./WeaponController";
import { pose } from "./pose";
import * as B from "babylonjs";
import { Game, angle } from "./game";
import { art } from "./art";
import { InputManager as Input } from "./InputManager";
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
  const camera = new CameraController(),
    fx = effects(s, sceneArt);
  const enemyMeshes = foes.map((f) => f.root.getChildMeshes());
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
  let inspecting = false,
    orbit = 0;
  engine.runRenderLoop(() => {
    const dt = Math.min(0.06, engine.getDeltaTime() / 1000);
    const controls = input.read(dt);
    if (controls.stats) document.body.classList.toggle("stats");
    document.body.classList.toggle("combat", g.active && !g.paused);

    if (controls.view && !g.over && !g.paused) {
      inspecting = !inspecting;
      orbit = g.face + Math.PI - 0.45;
      document.body.classList.toggle("inspect", inspecting);
    }
    if (inspecting) {
      if (controls.pause || controls.blur) {
        inspecting = false;
        document.body.classList.remove("inspect");
      }
      orbit += controls.x * dt * 1.8 + controls.yaw;
    } else g.step(controls, dt);
    const frame = inspecting ? dt : g.frame;
    time += frame;
    camera.update(cam, g, dt);
    if (inspecting) {
      cam.position.set(
        g.x - 2.15 * Math.sin(orbit),
        1.42,
        g.z - 2.15 * Math.cos(orbit),
      );
      cam.rotation.set(0.15, orbit, 0);
    }
    pose(sceneArt, g, time, frame);
    fx(g, frame);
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
      root.position.set(e.x, 0, e.z);
      const chasing =
        g.active &&
        !e.dummy &&
        e.wind <= 0 &&
        e.freeze <= 0 &&
        e.stagger <= 0 &&
        Math.hypot(e.x - g.x, e.z - g.z) > 1.85;
      const approach = 1 - Math.exp(-frame * 17);
      limbs[0].rotation.x +=
        ((chasing ? 0.45 * Math.sin(10 * time) : 0) - limbs[0].rotation.x) *
        approach;
      limbs[2].rotation.x = -limbs[0].rotation.x;
      enemyMeshes[j].forEach((m) => {
        m.renderOverlay = e.wind > 0 || e.flash > 0;
        m.overlayColor.set(1, e.flash > 0 ? 0.85 : 0.14, 0.04);
        m.overlayAlpha =
          e.flash > 0 ? 0.55 : 0.32 + 0.23 * Math.cos(20 * e.wind);
      });
      root.rotation.y = angle(e, g);
      body.rotation.x +=
        ((e.stagger > 0 ? 0.31 : e.flash > 0 ? -0.4 : e.wind > 0 ? -0.19 : 0) -
          body.rotation.x) *
        approach;
      limbs[1].rotation.x = limbs[3].rotation.x =
        limbs[1].rotation.x +
        ((e.wind > 0 ? -2.3 : e.cool > 1.1 ? -1.5 : -0.34) -
          limbs[1].rotation.x) *
          approach;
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
          (e.dummy
            ? "DUMMY"
            : e.stagger > 0
              ? "GOYAH"
              : e.armor
                ? "PERISAI"
                : e.freeze > 0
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
    update(
      $("title"),
      g.dummy
        ? "TARGET DIAM"
        : g.training
          ? "RONDE " + g.wave
          : "JEJAK GERHANA",
    );
    update(
      $("score"),
      g.training
        ? g.kills + " monster tumbang"
        : "Kalahkan penjaga " + g.kills + " / 3",
    );
    update(
      $("next"),
      g.slowTime > 0
        ? "PARRY"
        : g.wait > 0
          ? "Lawan berikutnya dalam " + Math.ceil(g.wait) + "…"
          : "",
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
      (g.dual ? "DUAL SWORDS" : "TWIN-BLADE") +
        (g.chain > 0 ? "  × " + g.combo + " · " + names[g.technique] : ""),
    );
    $("skills")
      .querySelectorAll("kbd")
      .forEach((k, j) => {
        update(k, (input.pad ? ["LT", "RT", "RB"] : ["1", "2", "Q"])[j]);
        k.parentElement!.style.opacity = j < 2 && g.mana < 35 ? ".4" : "1";
      });
    const keys = input.pad
      ? "LS Gerak RS Kamera X Ringan Y Berat|A Hindar LB Tangkis R3 Kunci Start Jeda"
      : "WASD Gerak X Sprint J Ringan K Berat|Shift Hindar E Tangkis F Kunci G Target V Detail H Statistik";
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
    canvas.style.filter =
      g.slowTime > 0.29
        ? "brightness(1.8)"
        : g.hurt > 0
          ? "sepia(1) saturate(3)"
          : "";
    s.render();
  });
}
start().catch((e) => {
  $("msg").textContent = String(e);
  console.error(e);
});
