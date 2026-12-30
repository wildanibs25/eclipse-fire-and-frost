import type * as B from "babylonjs";
import type { Game } from "./game";

// Shorten the shoulder boom at the first arena column intersection.
export function clearance(x: number, z: number, dx: number, dz: number) {
  const len = Math.hypot(dx, dz);
  if (!len) return 1;
  let safe = len;
  for (let j = 1; j < 16; j++) {
    if (j % 4 === 0) continue;
    const a = (j * Math.PI) / 8,
      u = 16 * Math.sin(a) - x,
      v = 16 * Math.cos(a) - z;
    const d = (u * dx + v * dz) / len,
      side = (u * dz - v * dx) / len;
    if (d > 0 && Math.abs(side) < 1.56)
      safe = Math.min(safe, d - Math.sqrt(1.56 ** 2 - side ** 2));
  }
  return Math.max(0.18, safe / len);
}
export class CameraController {
  yaw = 0;
  pitch = 0.15;
  boom = 1;
  noise = 0;
  update(cam: B.FreeCamera, g: Game, dt: number) {
    const w = 1 - Math.exp(-dt * 16),
      d = g.yaw - this.yaw;
    this.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * w;
    this.pitch += (g.pitch - this.pitch) * w;
    const a = this.yaw,
      r = 4.25 * Math.cos(this.pitch),
      x = -Math.sin(a) * r + 1.19 * Math.cos(a),
      z = -Math.cos(a) * r - 1.19 * Math.sin(a);
    const safe = clearance(g.x, g.z, x, z);
    this.boom = Math.min(safe, this.boom + (safe - this.boom) * w);
    this.noise += dt * 143;
    const q = g.shake;
    cam.position.set(
      g.x + x * this.boom + Math.sin(this.noise) * q,
      1.58 +
        4.25 * this.boom * Math.sin(this.pitch) +
        Math.cos(this.noise * 1.37) * q * 0.53,
      g.z + z * this.boom,
    );
    cam.rotation.set(this.pitch, a, 0);
    const fov =
      g.player.state === "sprint"
        ? 1.045
        : g.attack && g.kind === "heavy"
          ? 0.82
          : 0.91;
    cam.fov += (fov - cam.fov) * w;
  }
}
