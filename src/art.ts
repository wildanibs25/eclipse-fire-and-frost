import * as B from "babylonjs";
const V = B.Vector3,
  M = B.MeshBuilder,
  C = B.Color3.FromHexString;
let seed = 42;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export function art(s: B.Scene) {
  const mats = new Map<string, B.StandardMaterial>();
  function shape(
    p: B.TransformNode | null,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    type = "box",
  ) {
    const m =
      type === "ball"
        ? M.CreateSphere("", { segments: 5 }, s)
        : type === "ring"
          ? M.CreateTorus(
              "",
              { diameter: 1, thickness: h / w, tessellation: 96 },
              s,
            )
          : type === "box"
            ? M.CreateBox("", {}, s)
            : M.CreateCylinder(
                "",
                {
                  height: 1,
                  diameterTop: type === "cone" ? 0 : 1,
                  tessellation: 10,
                },
                s,
              );
    m.parent = p;
    m.position.set(x, y, z);
    m.scaling.set(w, type === "ring" ? w : h, d);
    if (!mats.has(color)) {
      const a = new B.StandardMaterial(color, s);
      a.specularColor = C("#19202b");
      if (color.startsWith("+")) {
        a.emissiveColor = C(color.slice(1));
        a.disableLighting = true;
      } else a.diffuseColor = C(color);
      mats.set(color, a);
    }
    m.material = mats.get(color)!;
    return m;
  }
  const node = (parent: B.TransformNode | null = null) => {
    const n = new B.TransformNode("", s);
    n.parent = parent;
    return n;
  };
  const dark = "#151522",
    steel = "#384154",
    gold = "#d59a54",
    red = "#ae2232",
    fire = "+#ff5420",
    ice = "+#49cdff",
    light = "+#ffda8d";
  const sky = M.CreateSphere(
    "",
    { diameter: 240, segments: 48, sideOrientation: B.Mesh.BACKSIDE },
    s,
  );
  const mat = new B.StandardMaterial("sky", s),
    tex = new B.DynamicTexture("sky", { width: 4096, height: 2048 }, s, false);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  const grad = ctx.createLinearGradient(0, 620, 0, 1050);
  ["#080f24", "#213452", "#795466", "#f99662", "#ffda96"].forEach((c, i) =>
    grad.addColorStop(i / 4, c),
  );
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4096, 2048);
  for (let j = 0; j < 3000; j++) {
    ctx.fillStyle = "#ffedd3aa";
    ctx.fillRect(rand() * 4096, rand() * 940, rand() * 2, 1);
  }
  for (let x of [1024, 3072]) {
    const g = ctx.createRadialGradient(x, 902, 46, x, 902, 175);
    g.addColorStop(0, "#fffad1");
    g.addColorStop(0.035, "#ffb13a");
    g.addColorStop(0.18, "#ff5c1e95");
    g.addColorStop(1, "#ff7d2200");
    ctx.fillStyle = g;
    ctx.fillRect(x - 180, 722, 360, 360);
    ctx.fillStyle = "#241928";
    ctx.beginPath();
    ctx.arc(x, 902, 45, 0, 7);
    ctx.fill();
  }
  tex.update(false);
  mat.emissiveTexture = tex;
  mat.disableLighting = true;
  sky.material = mat;
  sky.applyFog = false;
  sky.infiniteDistance = true;
  s.fogMode = B.Scene.FOGMODE_EXP2;
  s.fogDensity = 0.029;
  s.fogColor = C("#a0787d");
  const sun = new B.DirectionalLight("sun", new V(-0.7, -0.6, -0.45), s);
  sun.diffuse = C("#ffb47d");
  sun.intensity = 1.65;
  const amb = new B.HemisphericLight("ambient", new V(0, 1, 0), s);
  amb.diffuse = C("#c5d9ff");
  amb.intensity = 1.05;
  shape(null, "#282236", 0, -1, 0, 130, 1.6, 130, "cyl");
  shape(null, steel, 0, -0.37, 0, 38, 0.6, 38, "cyl");
  for (let x = -7; x <= 7; x++)
    for (let z = -7; z <= 7; z++)
      if (Math.hypot(x, z) < 8)
        shape(
          null,
          ["#464351", "#514c57", "#595461"][Math.floor(rand() * 3)],
          x * 2,
          -0.11,
          z * 2,
          1.984,
          0.22,
          1.984,
        );
  for (let r of [4, 4.3, 10, 12.7, 13])
    shape(null, gold, 0, 0.008, 0, r * 2, 0.045, r * 2, "ring");
  for (let j = 0; j < 80; j++) {
    const a = (j * Math.PI) / 40,
      x = Math.sin(a),
      z = Math.cos(a);
    shape(
      null,
      gold,
      x * 12.85,
      0.01,
      z * 12.85,
      0.055,
      0.02,
      0.28,
    ).rotation.y = a;
    const r = 39 + rand() * 24;
    shape(
      null,
      "#25283c",
      x * r,
      -4,
      z * r,
      10 + rand() * 17,
      12 + rand() * 10,
      15,
      "cone",
    ).rotation.z = rand() - 0.5;
    const tree = node();
    tree.position.set(x * 21, -0.3, z * 21);
    const h = 4 + rand() * 5;
    shape(tree, dark, 0, h / 2, 0, 0.42, h, 0.42, "cyl");
    for (let k = 0; k < 3; k++)
      shape(
        tree,
        "#192738",
        0,
        h * (0.55 + k * 0.2),
        0,
        4 - k,
        h * 0.65,
        4 - k,
        "cone",
      );
  }
  for (let j = 0; j < 16; j++) {
    const a = (Math.PI * j) / 8,
      x = Math.sin(a) * 16,
      z = Math.cos(a) * 16;
    if (j % 4 === 0) continue;
    const h = j % 2 ? 6.3 : 3.3;
    for (const [y, w, t] of [
      [h / 2, 1.28, h],
      [0.5, 2, 1],
      [1.2, 1.65, 0.24],
      [h, 1.8, 0.45],
      [h - 0.6, 1.5, 0.14],
    ])
      shape(null, steel, x, y, z, w, t, w).rotation.y = a;
    shape(null, light, x, h + 0.68, z, 0.42, 1, 0.42, "cone");
    if (j % 2) {
      const n = node();
      n.position.set(x, 0, z);
      n.rotation.y = a;
      shape(n, red, 0, 4.55, -0.72, 0.92, 3, 0.05);
      shape(n, gold, 0, 4.8, -0.76, 0.48, 0.48, 0.05).rotation.z = 0.785;
      shape(n, dark, 0, 4.8, -0.79, 0.33, 0.33, 0.05).rotation.z = 0.785;
    } else
      for (let t = 0; t < 19; t++)
        shape(
          null,
          ["#a52e20", "#d64a22", "#7c1723"][t % 3],
          x + rand() * 6 - 3,
          4 + rand() * 3,
          z + rand() * 6 - 3,
          4,
          2,
          4,
          "ball",
        );
  }
  for (let i = 0; i < 380; i++) {
    const x = rand() * 28 - 14,
      z = rand() * 28 - 14;
    shape(null, i % 3 ? red : gold, x, 0.024, z, 0.08, 0.025, 0.21).rotation.y =
      i;
  }
  for (const m of mats.values()) {
    const parts = s.meshes.filter((o) => o.material === m) as B.Mesh[];
    if (parts.length > 1) B.Mesh.MergeMeshes(parts, true, true);
  }
  // Batch only rigid children while their parent is still at the origin.
  function batch(parent: B.TransformNode) {
    const parts = parent.getChildMeshes(true) as B.Mesh[];
    for (const mat of new Set(parts.map((m) => m.material))) {
      const group = parts.filter((m) => m.material === mat);
      if (group.length > 1)
        B.Mesh.MergeMeshes(group, true, true)!.parent = parent;
    }
  }
  function actor(enemy = false) {
    const root = node(),
      body = node(root);
    const shadow = shape(root, "#151323", 0, 0.02, 0, 1.2, 0.012, 0.83, "cyl");
    shadow.material = shadow.material!.clone("shadow");
    shadow.material!.alpha = 0.63;
    const limbs = [];
    const arms: B.Mesh[][] = [];
    for (const k of [-1, 1]) {
      const leg = node(body);
      leg.position.set(0.155 * k, 0.88, 0);
      limbs.push(leg);
      shape(leg, dark, 0, -0.22, 0, 0.273, 0.56, 0.29, "cyl");
      shape(leg, steel, 0, -0.59, 0, 0.245, 0.42, 0.26, "cyl");
      shape(leg, gold, 0, -0.42, 0, 0.26, 0.045, 0.28, "cyl");
      shape(leg, dark, 0, -0.78, 0.05, 0.26, 0.19, 0.42);
      const arm = node(body);
      arm.position.set(k * 0.37, 1.48, 0);
      limbs.push(arm);
      if (enemy) shape(arm, dark, 0, -0.28, 0, 0.217, 0.68, 0.24, "cyl");
      shape(arm, steel, 0, -0.01, 0, 0.4, 0.35, 0.5, "ball");
      shape(arm, gold, 0, -0.09, 0, 0.4, 0.042, 0.46, "cyl");
      if (enemy) {
        shape(arm, steel, 0, -0.46, 0, 0.25, 0.27, 0.26, "cyl");
        shape(arm, gold, 0, -0.58, 0, 0.26, 0.06, 0.27, "cyl");
      }
      shape(
        body,
        enemy ? fire : k < 0 ? ice : fire,
        k * 0.083,
        1.79,
        0.205,
        0.105,
        0.032,
        0.036,
      ).rotation.z = k * 0.25;
      if (enemy)
        shape(body, gold, k * 0.21, 2, 0, 0.2, 0.56, 0.21, "cone").rotation.z =
          -k * 0.42;
    }
    shape(body, dark, 0, 1.19, 0, 0.64, 0.92, 0.45, "cyl");
    shape(body, steel, 0, 1.38, 0, 0.82, 0.51, 0.55, "ball");
    shape(body, gold, 0, 1.02, 0, 0.69, 0.08, 0.5, "cyl");
    shape(
      body,
      enemy ? fire : gold,
      0,
      1.39,
      0.277,
      0.16,
      0.16,
      0.04,
    ).rotation.z = 0.785;
    shape(body, enemy ? dark : "#efb396", 0, 1.8, 0, 0.44, 0.5, 0.44, "ball");
    if (!enemy) {
      shape(body, red, 0, 1.62, 0, 0.66, 0.23, 0.6, "cyl");
      for (let j = 0; j < 2; j++) {
        const scarf = shape(
          body,
          red,
          -0.24 - j * 0.12,
          1.16,
          -0.37 - j * 0.06,
          0.19,
          1.12 + j * 0.25,
          0.06,
        );
        scarf.rotation.z = -0.29 - j * 0.19;
        scarf.rotation.x = 0.24;
      }
      shape(body, "#f1ecff", 0, 1.94, -0.04, 0.53, 0.4, 0.53, "ball");
      for (let j = 0; j < 20; j++)
        shape(
          body,
          j % 2 ? "#cbcbe1" : "#fffaff",
          Math.sin(j) * 0.2,
          1.92 + rand() * 0.15,
          -0.13 + rand() * 0.17,
          0.19,
          0.52,
          0.18,
          "cone",
        ).rotation.set(-1.9 + rand() * 1.6, 0, 0.54);
    }
    batch(body);
    if (!enemy)
      for (let j = 0; j < 2; j++) {
        arms.push([
          shape(body, dark, 0, 0, 0, 0.21, 1, 0.21, "cyl"),
          shape(body, steel, 0, 0, 0, 0.23, 1, 0.23, "cyl"),
          shape(body, gold, 0, 0, 0, 0.24, 0.24, 0.24, "ball"),
        ]);
      }
    return { root, body, limbs, arms };
  }
  const hero = actor(),
    foes = [actor(true), actor(true), actor(true)];
  foes[2].root.scaling.setAll(1.55);
  function blade(k: number) {
    const n = node(hero.body),
      c = k > 0 ? fire : ice;
    shape(n, dark, 0, 0, 0, 0.085, 0.56, 0.085, "cyl");
    for (const y of [-0.27, 0.24, 0.32])
      shape(n, gold, 0, y, 0, 0.16, 0.085, 0.16, "cyl");
    shape(n, c, 0, 0.27, -0.065, 0.1, 0.1, 0.06).rotation.z = 0.785;
    for (let j = 0; j < 24; j++) {
      const t = (j + 0.5) / 24,
        a = t * Math.PI;
      for (const [off, w, col] of [
        [0, 0.105, gold],
        [0.06, 0.09, c],
        [0.115, 0.024, k > 0 ? light : "+#daffff"],
      ] as const) {
        const m = shape(
          n,
          col,
          k * (0.31 + off) * Math.sin(a),
          0.32 + t * 1.33,
          0,
          w * Math.sin(a) + 0.012,
          0.09,
          0.059 + off * 0.12,
        );
        m.rotation.z = -k * Math.atan(0.75 * Math.cos(a));
      }
    }
    shape(n, dark, 0, 0, 0, 0.255, 0.245, 0.28, "ball");
    shape(n, gold, 0, -0.115, 0, 0.22, 0.04, 0.22, "cyl");
    batch(n);
    const torch = new B.PointLight("", new V(0, 1, 0), s);
    torch.parent = n;
    torch.diffuse = C(c.slice(1));
    torch.range = 2;
    torch.intensity = 1.6;
    return n;
  }
  const blades = [blade(1), blade(-1)];
  const motes = Array.from({ length: 28 }, (_, i) =>
    shape(
      null,
      i % 3 ? fire : ice,
      rand() * 26 - 13,
      rand() * 6,
      rand() * 26 - 13,
      0.026,
      0.055,
      0.025,
    ),
  );
  const pulse = [fire, ice].map((c) =>
    shape(null, c, 0, 0.1, 0, 1, 0.012, 1, "ring"),
  );
  const sparks = Array.from({ length: 24 }, (_, i) =>
    shape(null, i % 2 ? ice : fire, 0, 0, 0, 0.06, 0.25, 0.06, "cone"),
  );
  s.skipPointerMovePicking = true;
  for (const mesh of s.meshes)
    if (
      !mesh.parent &&
      !motes.includes(mesh as B.Mesh) &&
      !pulse.includes(mesh as B.Mesh) &&
      !sparks.includes(mesh as B.Mesh) &&
      mesh !== sky
    )
      mesh.freezeWorldMatrix();
  return { hero, foes, blades, motes, pulse, sparks };
}
