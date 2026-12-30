import B from "babylonjs";
const V = B.Vector3,
  M = B.MeshBuilder,
  C = B.Color3.FromHexString;
type Ring = [number, number, number, number?, number?];
export function warrior(scene: B.Scene) {
  const materials = new Map<string, B.StandardMaterial>();
  const iron = "#394054",
    black = "#191926",
    leather = "#452832",
    brass = "#bc8046",
    edge = "#f0c078",
    cloth = "#811628",
    wine = "#470e20",
    skin = "#d3987c";
  const node = (parent?: B.TransformNode) => {
    const n = new B.TransformNode("joint", scene);
    n.parent = parent ?? null;
    return n;
  };
  const root = node(),
    body = node(root),
    head = node(body);
  function paint(m: B.Mesh, parent: B.TransformNode, color: string) {
    let a = materials.get(color);
    if (!a) {
      a = new B.StandardMaterial(color, scene);
      const metal = [iron, brass, edge].includes(color);
      a.diffuseColor = C(color.replace("+", ""));
      a.specularColor = metal ? C("#bcb1a0") : C("#212031");
      a.specularPower = metal ? 38 : 16;
      if (color.startsWith("+")) {
        a.emissiveColor = a.diffuseColor;
        a.disableLighting = true;
      } else if (color == skin) a.emissiveColor = C("#41241d");
      materials.set(color, a);
    }
    m.parent = parent;
    m.material = a;
    return m;
  }
  function oval(
    p: B.TransformNode,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const m = paint(M.CreateSphere("detail", { segments: 10 }, scene), p, c);
    m.scaling.set(w, h, d);
    m.position.set(x, y, z);
    return m;
  }
  // Horizontal sections. Each ring can dip into a chevron at the breast and spine.
  function loft(p: B.TransformNode, c: string, rings: Ring[]) {
    const paths = rings.map(([y, w, d, dip = 0, z = 0]) =>
      Array.from({ length: 32 }, (_, i) => {
        const a = (i * Math.PI) / 16;
        return new V(
          w * Math.sin(a),
          y + dip * Math.abs(Math.sin(a)),
          z + d * Math.cos(a),
        );
      }),
    );
    return paint(
      M.CreateRibbon(
        "profile",
        {
          pathArray: paths,
          closePath: true,
          sideOrientation: B.Mesh.DOUBLESIDE,
        },
        scene,
      ),
      p,
      c,
    );
  }
  function cord(
    p: B.TransformNode,
    c: string,
    points: number[][],
    r: number,
    taper = false,
  ) {
    return paint(
      M.CreateTube(
        "trim",
        {
          path: points.map((a) => V.FromArray(a)),
          radiusFunction: (i) =>
            r * (taper ? Math.sin(0.15 + (2.98 * i) / (points.length - 1)) : 1),
          tessellation: 7,
          cap: B.Mesh.CAP_ALL,
        },
        scene,
      ),
      p,
      c,
    );
  }
  function batch(p: B.TransformNode) {
    const meshes = p.getChildMeshes(true) as B.Mesh[];
    for (const mat of new Set(meshes.map((m) => m.material))) {
      const group = meshes.filter((m) => m.material === mat);
      if (group.length > 1) B.Mesh.MergeMeshes(group, true, true)!.parent = p;
    }
  }
  const shadow = oval(root, "#110f1b", 0, 0.017, 0, 1.03, 0.009, 0.59);
  shadow.material!.alpha = 0.55;
  loft(body, black, [
    [0.82, 0.186, 0.13],
    [0.96, 0.216, 0.156],
    [1.12, 0.153, 0.12],
    [1.34, 0.215, 0.14],
    [1.51, 0.255, 0.147],
    [1.57, 0.16, 0.11],
    [1.61, 0.09, 0.08],
  ]);
  for (let j = 0; j < 4; j++) {
    const y = 1.047 + j * 0.066,
      w = 0.177 + j * 0.013,
      d = 0.145 + j * 0.007;
    loft(body, j % 2 ? black : iron, [
      [y, w, d, 0.073],
      [y + 0.025, w + 0.01, d + 0.007, 0.066],
      [y + 0.103, w + 0.004, d, 0.038],
    ]);
    loft(body, brass, [
      [y, w + 0.003, d + 0.003, 0.073],
      [y + 0.008, w + 0.008, d + 0.006, 0.071],
    ]);
  }
  loft(body, iron, [
    [1.258, 0.21, 0.165, 0.094],
    [1.39, 0.25, 0.192, 0.042],
    [1.487, 0.275, 0.17],
    [1.55, 0.238, 0.144],
    [1.595, 0.104, 0.105],
  ]);
  loft(body, brass, [
    [1.259, 0.216, 0.169, 0.094],
    [1.27, 0.22, 0.174, 0.087],
  ]);
  for (const k of [-1, 1]) {
    // Cross-belts and engraved piping.
    for (const z of [-1, 1]) {
      const path = [
        [k * 0.213, 1.55, z * 0.091],
        [k * 0.145, 1.47, z * 0.153],
        [k * 0.075, 1.395, z * 0.188],
        [0, 1.327, z * 0.19],
        [-k * 0.151, 1.16, z * 0.11],
      ];
      cord(body, leather, path, 0.027);
      cord(
        body,
        brass,
        path.map(([x, y, d]) => [x + 0.014 * k, y, d + z * 0.023]),
        0.004,
      );
    }
    for (let j = 0; j < 4; j++) {
      const x = 0.125 + j * 0.031;
      oval(
        body,
        edge,
        k * x,
        1.45 + 0.029 * j,
        -0.174 + 0.017 * j,
        0.016,
        0.016,
        0.015,
      );
    }
    for (let j = 0; j < 3; j++) {
      const panel = oval(
        body,
        j === 1 ? iron : black,
        k * (0.179 + j * 0.01),
        0.805 + 0.066 * j,
        0,
        0.133,
        0.278,
        0.32,
      );
      panel.rotation.z = k * 0.22;
      oval(
        body,
        brass,
        k * (0.237 + j * 0.009),
        0.77 + j * 0.064,
        -0.065,
        0.019,
        0.019,
        0.019,
      );
    }
  }
  for (const z of [-1, 1]) {
    for (const [size, col] of [
      [0.096, brass],
      [0.074, black],
      [0.036, z < 0 ? "+#ff6929" : "+#73dcff"],
    ] as const) {
      const gem = paint(M.CreateBox("sigil", { size: 1 }, scene), body, col);
      gem.position.set(0, 1.343, z * (0.24 - size * 0.22));
      gem.scaling.set(size, size, 0.017);
      gem.rotation.z = 0.785;
    }
  }
  loft(body, leather, [
    [0.945, 0.217, 0.161, 0.017],
    [1.033, 0.202, 0.16, 0.012],
  ]);
  for (const y of [0.948, 1.022])
    loft(body, brass, [
      [y, 0.22, 0.165, 0.018],
      [y + 0.009, 0.22, 0.166, 0.018],
    ]);
  for (let j = 0; j < 18; j++)
    oval(
      body,
      edge,
      0.218 * Math.sin(j * 0.349),
      0.997,
      0.166 * Math.cos(j * 0.349),
      0.017,
      0.017,
      0.017,
    );
  for (let j = 0; j < 4; j++)
    oval(
      body,
      j % 2 ? wine : cloth,
      0,
      1.566 + j * 0.024,
      0,
      0.467 - j * 0.03,
      0.116,
      0.398 - j * 0.018,
    ).rotation.z = (j % 2 ? 1 : -1) * 0.12;
  // Tapered jaw, brow, cheekbones, nose and two distinct irises.
  loft(head, skin, [
    [-0.154, 0.031, 0.05, 0, 0.065],
    [-0.131, 0.08, 0.082, 0, 0.042],
    [-0.075, 0.117, 0.113, 0, 0.016],
    [-0.027, 0.131, 0.135],
    [0.016, 0.132, 0.132],
    [0.065, 0.134, 0.142],
    [0.124, 0.106, 0.112],
    [0.161, 0.016, 0.025],
  ]);
  loft(head, skin, [
    [-0.069, 0.021, 0.014, 0, 0.136],
    [-0.058, 0.019, 0.02, 0, 0.143],
    [0.023, 0.009, 0.008, 0, 0.126],
  ]);
  cord(
    head,
    "#793c3c",
    [
      [-0.034, -0.094, 0.127],
      [0, -0.093, 0.135],
      [0.034, -0.094, 0.127],
    ],
    0.004,
    true,
  );
  for (const k of [-1, 1]) {
    oval(head, skin, 0.13 * k, -0.038, -0.016, 0.035, 0.086, 0.047);
    oval(
      head,
      "#391e29",
      0.054 * k,
      -0.012,
      0.123,
      0.077,
      0.026,
      0.019,
    ).rotation.z = k * 0.134;
    oval(
      head,
      k > 0 ? "+#fa4325" : "+#3fcfff",
      0.051 * k,
      -0.012,
      0.135,
      0.022,
      0.018,
      0.009,
    );
    oval(head, black, 0.051 * k, -0.012, 0.14, 0.008, 0.013, 0.006);
    cord(
      head,
      "#513e43",
      [
        [k * 0.017, 0.006, 0.14],
        [k * 0.068, 0.022, 0.125],
        [k * 0.101, 0.021, 0.099],
      ],
      0.008,
      true,
    );
  }
  const silver = ["#a1a5bc", "#d3d6e5", "#eaedf5", "#9198b1"];
  oval(head, silver[0], 0, 0.064, -0.021, 0.302, 0.242, 0.327);
  // Curved, overlapping locks sweep away from the crown.
  for (let j = 0; j < 84; j++) {
    const a = j * 2.39996,
      side = Math.sin(a),
      front = Math.cos(a),
      layer = (j % 4) / 4;
    const path = Array.from({ length: 10 }, (_, i) => {
      const t = i / 9,
        arc = Math.sin(t * 1.75);
      return new V(
        0.037 * (1 - t) +
          side * (0.159 + 0.022 * layer) * arc -
          (0.061 + 0.04 * Math.sin(j * 5)) * t * t,
        0.161 +
          (0.044 + 0.02 * Math.sin(j)) * Math.sin(t * 4) -
          t *
            t *
            (0.186 - 0.065 * front + 0.07 * layer - 0.05 * Math.sin(13 * j)),
        -0.011 +
          front * 0.164 * arc -
          (0.046 + 0.041 * Math.sin(j * 17)) * t * t * (1 - front),
      );
    });
    const hair = paint(
      M.CreateTube(
        "lock",
        {
          path,
          tessellation: 6,
          radiusFunction: (i) =>
            0.001 +
            0.038 * Math.sin(0.35 + i * 0.31) * Math.pow(1 - i / 9, 0.58),
        },
        scene,
      ),
      head,
      silver[j % 4],
    );
    (hair.material as B.StandardMaterial).emissiveColor = C("#494959");
  }
  batch(head);
  head.position.y = 1.793;
  batch(body);
  const scarves = [0, 1].map((j) => {
    const paths = Array.from({ length: 6 }, (_, r) =>
      Array.from({ length: 23 }, (_, i) => {
        const t = i / 22,
          u = r / 5 - 0.5;
        return new V(
          -t * (0.41 + j * 0.15) + u * (0.125 - j * 0.037) * (1 - 0.43 * t),
          -t * (0.91 - j * 0.245) + u * 0.056 * Math.pow(t, 6),
          -0.31 * t + 0.021 * Math.sin(r * 2 + t * 9),
        );
      }),
    );
    const m = paint(
      M.CreateRibbon(
        "silk",
        { pathArray: paths, sideOrientation: B.Mesh.DOUBLESIDE },
        scene,
      ),
      body,
      j ? wine : cloth,
    );
    m.position.set(-0.111, 1.61, -0.18);
    return m;
  });
  const joints = [-1, 1].map((k) => {
    const shoulder = node(body),
      upper = node(body),
      lower = node(body),
      glove = node(body),
      thigh = node(root),
      shin = node(root),
      boot = node(root);
    for (let j = 0; j < 3; j++) {
      const r = 0.134 - j * 0.009,
        h = 0.059 - j * 0.055;
      loft(shoulder, iron, [
        [h - 0.037, r, 0.163],
        [h + 0.022, r * 0.94, 0.147],
        [h + 0.071, 0.073, 0.096],
        [h + 0.085, 0.002, 0.002],
      ]);
      loft(shoulder, j === 0 ? edge : brass, [
        [h - 0.039, r + 0.002, 0.165],
        [h - 0.028, r + 0.002, 0.165],
      ]);
    }
    for (let i = -1; i <= 1; i++)
      oval(
        shoulder,
        edge,
        i * 0.062,
        0.032,
        -0.16 + 0.018 * Math.abs(i),
        0.019,
        0.019,
        0.019,
      );
    // Limbs use local +Y from proximal to distal, scaled at runtime.
    loft(upper, skin, [
      [-0.51, 0.058, 0.064],
      [-0.29, 0.079, 0.08],
      [0.05, 0.085, 0.073],
      [0.36, 0.058, 0.061],
      [0.52, 0.058, 0.054],
    ]);
    loft(upper, leather, [
      [-0.18, 0.086, 0.084],
      [-0.09, 0.088, 0.084],
    ]);
    loft(upper, brass, [
      [-0.16, 0.087, 0.085],
      [-0.14, 0.089, 0.086],
    ]);
    loft(lower, black, [
      [-0.56, 0.049, 0.058],
      [-0.34, 0.075, 0.072],
      [0.45, 0.048, 0.049],
      [0.55, 0.045, 0.044],
    ]);
    for (let i = 0; i < 3; i++) {
      const y = -0.36 + i * 0.23,
        r = 0.078 - 0.008 * i;
      loft(lower, iron, [
        [y, r, r],
        [y + 0.22, r - 0.004, r - 0.004],
      ]);
      loft(lower, brass, [
        [y, r + 0.002, r + 0.002],
        [y + 0.026, r + 0.002, r + 0.002],
      ]);
    }
    oval(glove, leather, 0, 0, 0, 0.132, 0.145, 0.143);
    for (let i = 0; i < 4; i++)
      oval(glove, black, 0, i * 0.031 - 0.047, 0.043, 0.136, 0.037, 0.076);
    loft(thigh, black, [
      [-0.55, 0.089, 0.105],
      [-0.24, 0.11, 0.111],
      [0.02, 0.1, 0.099],
      [0.44, 0.074, 0.075],
      [0.55, 0.064, 0.063],
    ]);
    loft(thigh, leather, [
      [0.07, 0.102, 0.1],
      [0.155, 0.1, 0.098],
    ]);
    loft(shin, iron, [
      [-0.51, 0.077, 0.088],
      [-0.29, 0.09, 0.092],
      [0.08, 0.076, 0.073],
      [0.34, 0.059, 0.062],
      [0.53, 0.065, 0.074],
    ]);
    for (const h of [-0.4, 0.29])
      loft(shin, brass, [
        [h, h < 0 ? 0.09 : 0.065, h < 0 ? 0.093 : 0.07],
        [h + 0.024, h < 0 ? 0.09 : 0.065, h < 0 ? 0.093 : 0.07],
      ]);
    oval(boot, black, 0, 0, 0.047, 0.161, 0.18, 0.298);
    oval(boot, leather, 0, -0.06, 0.046, 0.172, 0.063, 0.31);
    for (const p of [shoulder, upper, lower, glove, thigh, shin, boot])
      batch(p);
    shoulder.position.set(0.277 * k, 1.49, 0);
    return { shoulder, upper, lower, glove, thigh, shin, boot };
  });
  return {
    swing: 0,
    clothAngle: 0,
    clothVelocity: 0,
    root,
    body,
    head,
    scarves,
    joints,
    turn: 0,
    guard: 0,
  };
}
