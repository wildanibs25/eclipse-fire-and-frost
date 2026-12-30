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
        ? M.CreateSphere("", { segments: 10 }, s)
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
                  tessellation: 18,
                },
                s,
              );
    m.parent = p;
    m.position.set(x, y, z);
    m.scaling.set(w, type === "ring" ? w : h, d);
    if (!mats.has(color)) {
      const a = new B.StandardMaterial(color, s);
      a.specularColor = C(color === "#d59a54" ? "#ae8144" : "#262837");
      if (color.startsWith("+")) {
        a.emissiveColor = C(color.slice(1));
        a.disableLighting = true;
      } else a.diffuseColor = C(color);
      if (["#babac9", "#eee8df", "#d6d5dc", "#aaaaba"].includes(color)) {
        a.emissiveColor = C("#62647a");
        a.diffuseColor.scaleInPlace(0.65);
      }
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
  sun.intensity = 1.36;
  const amb = new B.HemisphericLight("ambient", new V(0, 1, 0), s);
  amb.diffuse = C("#c5d9ff");
  amb.intensity = 0.83;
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
    const gloves: B.TransformNode[] = [];
    for (const k of [-1, 1]) {
      const leg = node(body);
      leg.position.set(0.155 * k, 0.88, 0);
      limbs.push(leg);
      shape(leg, dark, 0, -0.22, 0, 0.265, 0.62, 0.29, "ball");
      shape(leg, steel, 0, -0.59, 0, 0.21, 0.42, 0.23, "cyl");
      shape(leg, gold, 0, -0.42, 0, 0.26, 0.045, 0.28, "cyl");
      shape(leg, dark, 0, -0.78, 0.05, 0.23, 0.22, 0.41, "ball");
      const arm = node(body);
      arm.position.set(k * 0.37, 1.48, 0);
      limbs.push(arm);
      if (enemy) shape(arm, dark, 0, -0.28, 0, 0.217, 0.68, 0.24, "cyl");
      shape(arm, steel, 0, -0.01, 0, 0.335, 0.295, 0.41, "ball");
      shape(arm, gold, 0, -0.09, 0, 0.335, 0.022, 0.39, "cyl");
      if (enemy) {
        shape(arm, steel, 0, -0.46, 0, 0.25, 0.27, 0.26, "cyl");
        shape(arm, gold, 0, -0.58, 0, 0.26, 0.06, 0.27, "cyl");
      }
      shape(
        body,
        enemy ? fire : k < 0 ? ice : fire,
        k * 0.083,
        1.79,
        0.169,
        0.105,
        0.032,
        0.036,
      ).rotation.z = k * 0.25;
      if (enemy)
        shape(body, gold, k * 0.21, 2, 0, 0.2, 0.56, 0.21, "cone").rotation.z =
          -k * 0.42;
    }
    shape(body, dark, 0, 1.19, 0, 0.532, 0.78, 0.38, "cyl");
    shape(body, steel, 0, 1.38, 0, 0.755, 0.59, 0.49, "ball");
    shape(body, gold, 0, 1.02, 0, 0.61, 0.044, 0.415, "cyl");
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
    shape(body, enemy ? dark : "#efb396", 0, 1.8, 0, 0.33, 0.419, 0.36, "ball");
    if (!enemy) {
      // Layered cuirass, plated belt and folded scarf.
      for (let j = 0; j < 4; j++) {
        shape(
          body,
          steel,
          0,
          1.08 + j * 0.079,
          0,
          0.59 + j * 0.043,
          0.14,
          0.43 + j * 0.026,
          "cyl",
        );
        shape(
          body,
          gold,
          0,
          1.028 + j * 0.079,
          0,
          0.598 + j * 0.043,
          0.012,
          0.44 + j * 0.026,
          "cyl",
        );
      }
      for (const k of [-1, 1]) {
        shape(
          body,
          "#512f2a",
          k * 0.13,
          1.361,
          -0.247,
          0.071,
          0.49,
          0.035,
        ).rotation.z = -k * 0.65;
        shape(
          body,
          gold,
          k * 0.226,
          1.47,
          -0.231,
          0.094,
          0.078,
          0.05,
        ).rotation.z = -k * 0.65;
        shape(
          body,
          steel,
          k * 0.257,
          0.84,
          0,
          0.17,
          0.38,
          0.41,
          "ball",
        ).rotation.z = k * 0.18;
      }
      shape(body, gold, 0, 1.29, -0.28, 0.136, 0.136, 0.036).rotation.z =
        Math.PI / 4;
      shape(body, fire, 0, 1.29, -0.303, 0.064, 0.064, 0.027).rotation.z =
        Math.PI / 4;
      for (let i = 0; i < 3; i++)
        shape(
          body,
          i === 1 ? red : "#721629",
          0,
          1.565 + i * 0.041,
          0,
          0.57 - i * 0.035,
          0.142,
          0.495 - i * 0.026,
          "ball",
        ).rotation.z = 0.12 * (i - 1);
      for (let j = 0; j < 2; j++) {
        const path = Array.from({ length: 19 }, (_, i) => {
          const t = i / 18;
          return new V(
            -0.16 - (0.37 + j * 0.21) * t + 0.042 * Math.sin(t * 7),
            1.59 - (1.08 - j * 0.32) * t,
            -0.211 - 0.32 * t - 0.08 * Math.sin(5 * t),
          );
        });
        const cloth = M.CreateRibbon(
          "scarf",
          {
            pathArray: [-1, 0, 1].map((k) =>
              path.map((v, i) =>
                v.add(
                  new V(
                    k * (0.102 - 0.003 * i),
                    k * 0.033,
                    k === 0 ? -0.032 : 0,
                  ),
                ),
              ),
            ),
            sideOrientation: B.Mesh.DOUBLESIDE,
          },
          s,
        );
        cloth.parent = body;
        cloth.material = mats.get(j ? "#721629" : red)!;
      }
      shape(body, "#aaaaba", 0, 1.904, -0.032, 0.383, 0.306, 0.425, "ball");
      for (let i = 0; i < 38; i++) {
        const a = i * 2.4,
          x = 0.165 * Math.sin(a),
          z = 0.17 * Math.cos(a);
        const lock = shape(
          body,
          ["#babac9", "#eee8df", "#d6d5dc"][i % 3],
          x,
          1.89 + 0.055 * Math.cos(i * 7),
          z - 0.045,
          0.097,
          0.325 + 0.045 * Math.sin(i),
          0.114,
          "ball",
        );
        lock.rotation.set(0.42 + z * 2, 0, -0.38 + x * 2);
      }
    }
    batch(body);
    if (!enemy)
      for (let j = 0; j < 2; j++) {
        const glove = node(body);
        gloves.push(glove);
        shape(glove, "#362325", 0, 0, 0, 0.159, 0.178, 0.18, "ball");
        for (let i = 0; i < 4; i++)
          shape(
            glove,
            dark,
            0,
            -0.057 + i * 0.038,
            0.046,
            0.164,
            0.048,
            0.118,
            "ball",
          );
        shape(glove, gold, 0, -0.092, 0, 0.162, 0.024, 0.17, "cyl");
        batch(glove);
        arms.push([
          shape(body, dark, 0, 0, 0, 0.159, 1, 0.159, "cyl"),
          shape(body, steel, 0, 0, 0, 0.167, 1, 0.167, "cyl"),
          shape(body, dark, 0, 0, 0, 0.177, 0.177, 0.177, "ball"),
        ]);
      }
    return { root, body, limbs, arms, gloves };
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
    for (let i = 0; i < 10; i++)
      shape(
        n,
        "#663734",
        0,
        -0.21 + i * 0.044,
        0,
        0.093,
        0.016,
        0.093,
        "cyl",
      ).rotation.z = 0.22;
    for (const sign of [-1, 1])
      shape(
        n,
        gold,
        0.087 * sign,
        0.34,
        0,
        0.062,
        0.28,
        0.076,
        "cone",
      ).rotation.z = -sign * 0.74;
    // Tapered ribbons meet at the two sockets without stepped edges.
    const rim = k > 0 ? light : "+#daffff";
    shape(n, rim, 0, -0.27, -0.084, 0.054, 0.054, 0.014).rotation.z = 0.785;
    const curve = (width: number, z: number) =>
      Array.from({ length: 49 }, (_, i) => {
        const t = i / 48,
          bow = Math.sin(Math.PI * t);
        return new V(
          k * (0.312 * bow + width * Math.pow(bow, 0.65)),
          0.32 + t * 1.33,
          z * bow,
        );
      });
    const sections = [
      curve(-0.102, 0),
      curve(-0.067, -0.036),
      curve(0.012, -0.052),
      curve(0.082, -0.018),
      curve(0.103, 0),
    ];
    [gold, steel, c, rim].forEach((color, i) => {
      const band = M.CreateRibbon(
        "edge",
        {
          pathArray: [sections[i], sections[i + 1]],
          sideOrientation: B.Mesh.DOUBLESIDE,
        },
        s,
      );
      band.parent = n;
      band.material = mats.get(color)!;
    });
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
