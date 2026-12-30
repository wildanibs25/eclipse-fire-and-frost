export class InputManager {
  keys = new Set<string>();
  edges = new Set<string>();
  pad = false;
  dx = 0;
  dy = 0;
  previous = new Set<string>();
  constructor(c: HTMLCanvasElement) {
    window.onkeydown = (e) => {
      if (!e.repeat) this.press(e.code);
    };
    window.onkeyup = (e) => this.keys.delete(e.code);
    window.onblur = () => {
      this.keys.clear();
      this.edges.clear();
      this.edges.add("Blur");
    };
    c.oncontextmenu = (e) => e.preventDefault();
    c.addEventListener(
      "pointerdown",
      (e) => {
        this.press("M" + e.button);
        c.requestPointerLock()?.catch(() => {});
      },
      { capture: true },
    );
    window.onpointerup = (e) => this.keys.delete("M" + e.button);
    c.onpointermove = (e) => {
      if (document.pointerLockElement || e.buttons) {
        this.dx += e.movementX;
        this.dy += e.movementY;
        this.pad = false;
      }
    };
  }
  press(k: string) {
    this.keys.add(k);
    this.edges.add(k);
    this.pad = false;
  }
  read(dt: number) {
    const p = Array.from(navigator.getGamepads?.() ?? []).find(
      (g) =>
        g?.buttons.some((b) => b.pressed) ||
        g?.axes.some((a) => Math.abs(a) > 0.2),
    );
    const held = new Set<string>();
    [
      "ShiftLeft",
      "ShiftLeft",
      "KeyJ",
      "KeyK",
      "Space",
      "KeyQ",
      "Digit1",
      "Digit2",
      "KeyV",
      "Escape",
      "KeyX",
      "KeyF",
      "KeyB",
      "KeyN",
      "KeyT",
      "KeyG",
      "KeyH",
    ].forEach((k, i) => {
      if (p?.buttons[i]?.pressed) {
        held.add(k);
        if (!this.previous.has(k)) this.edges.add(k);
      }
    });
    this.previous = held;
    if (p) this.pad = true;
    const axis = (i: number) => {
      const a = p?.axes[i] || 0;
      return Math.abs(a) < 0.18 ? 0 : a;
    };
    const down = (k: string) => this.keys.has(k) || held.has(k);
    const tap = (k: string) => this.edges.has(k);
    const state = {
      x: +down("KeyD") - +down("KeyA") + axis(0),
      z: +down("KeyW") - +down("KeyS") - axis(1),
      yaw: this.dx * 0.003 + axis(2) * dt * 3,
      pitch: this.dy * 0.003 + axis(3) * dt * 2,
      focus: tap("KeyB"),
      mode: tap("KeyT"),
      reset: tap("KeyN"),
      view: tap("KeyV"),
      pause: tap("Escape"),
      blur: tap("Blur"),
      restart: tap("Enter") || tap("ShiftLeft"),
      swap: tap("KeyQ") || tap("KeyR"),
      lock: tap("KeyF") || tap("KeyL") || tap("M1"),
      guard: down("Space") || down("KeyE") || tap("Space") || tap("KeyE"),
      roll: tap("ShiftRight") || tap("ShiftLeft"),
      light: tap("KeyJ") || tap("M0"),
      heavy: tap("KeyK") || tap("M2"),
      stats: tap("KeyH"),
      dummy: tap("KeyG"),
      sprint: down("KeyX"),
      walk: down("KeyC"),
      fire: tap("Digit1"),
      ice: tap("Digit2"),
    };
    this.dx = this.dy = 0;
    this.edges.clear();
    return state;
  }
}
