import * as B from "babylonjs";
import type { Game } from "./game";
import type { art } from "./art";
const V = B.Vector3,
  M = B.MeshBuilder;
export function effects(
  scene: B.Scene,
  { blades, foes }: ReturnType<typeof art>,
) {
  const colors = ["#ff5515", "#49cfff", "#ffebbf"].map((c) => {
    const a = new B.StandardMaterial(c, scene);
    a.disableLighting = true;
    a.emissiveColor = B.Color3.FromHexString(c);
    return a;
  });
  const trails = blades.map((blade, j) => {
    const paths = [0, 1].map(() => Array.from({ length: 9 }, () => V.Zero()));
    const mesh = M.CreateRibbon(
      "trail",
      { pathArray: paths, updatable: true, sideOrientation: B.Mesh.DOUBLESIDE },
      scene,
    );
    mesh.alwaysSelectAsActiveMesh = true;
    const mat = colors[j].clone("fade");
    mat.alphaMode = B.Engine.ALPHA_ADD;
    mat.alpha = 0.42;
    mesh.material = mat;
    return { mesh, paths, blade };
  });
  const sparks = Array.from({ length: 32 }, (_, j) => {
    const m = M.CreateCylinder(
      "spark",
      { diameterTop: 0, diameterBottom: 0.045, height: 0.21, tessellation: 5 },
      scene,
    );
    m.material = colors[j % 3];
    return m;
  });
  const shields = foes.map(({ body }) => {
    const m = M.CreateCylinder(
      "shield",
      { diameter: 1.14, height: 0.15, tessellation: 8 },
      scene,
    );
    m.rotation.x = Math.PI / 2;
    m.parent = body;
    m.position.set(0.15, 1.15, 0.46);
    const a = new B.StandardMaterial("bronze", scene);
    a.diffuseColor = B.Color3.FromHexString("#96512e");
    m.material = a;
    const ring = M.CreateTorus(
      "rim",
      { diameter: 0.99, thickness: 0.048 },
      scene,
    );
    ring.parent = m;
    ring.position.y = 0.09;
    ring.material = colors[2];
    return m;
  });
  return (g: Game, dt: number) => {
    shields.forEach((m, j) => m.setEnabled(g.enemies[j].armor));
    trails.forEach(({ blade, paths, mesh }, j) => {
      const p = 1 - g.attack / g.duration;
      const visible = g.attack > 0 && p > 0.11 && p < 0.91;
      if (!visible) {
        mesh.setEnabled(false);
        return;
      }
      if (dt <= 0) return;
      const world = blade.computeWorldMatrix(true);
      paths.forEach((path, i) => {
        const point = V.TransformCoordinates(
          new V((j ? -1 : 1) * 0.24, i ? 1.44 : 0.69, 0),
          world,
        );
        if (!mesh.isEnabled()) path.forEach((v) => v.copyFrom(point));
        for (let n = path.length - 1; n > 0; n--) path[n].copyFrom(path[n - 1]);
        path[0].copyFrom(point);
      });
      mesh.setEnabled(true);
      mesh.material!.alpha = 0.48 * Math.sin(Math.PI * p);
      M.CreateRibbon("trail", { instance: mesh, pathArray: paths }, scene);
    });
    sparks.forEach((m, j) => {
      const dash = j >= 20;
      m.setEnabled(dash ? g.roll > 0 : g.burst.age < 0.32);
      if (!m.isEnabled()) return;
      const a = j * 2.4,
        t = dash ? 1 - g.roll / 0.34 : g.burst.age / 0.32;
      const r = t * (0.62 + (j % 4) * 0.26);
      m.material = colors[dash ? +g.dual : j % 3];
      if (dash) {
        const d = Math.min(t * 3.4, (j - 19) * 0.19);
        m.position.set(
          g.x - Math.sin(g.face) * d + 0.19 * Math.sin(a),
          0.12 + 0.48 * (1 - t) * Math.abs(Math.cos(a)),
          g.z - Math.cos(g.face) * d + 0.17 * Math.cos(a),
        );
      } else
        m.position.set(
          g.burst.x + Math.sin(a) * r,
          1.18 + t * (1.4 * Math.cos(a) + 0.55) - t * t * 0.58,
          g.burst.z + Math.cos(a) * r,
        );
      m.scaling.setAll(1 - t);
      m.rotation.set(a, 0, a + t);
    });
  };
}
