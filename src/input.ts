/** Floating virtual joystick (touch / mouse) + WASD / arrow keys. */
export class Input {
  private keys = new Set<string>();
  private pid: number | null = null;
  private ox = 0;
  private oy = 0;
  private jx = 0;
  private jy = 0;
  private readonly radius = 60;
  onFirstInput?: () => void;

  constructor(el: HTMLElement, private base: HTMLElement, private knob: HTMLElement) {
    el.addEventListener('pointerdown', (e) => {
      if (this.pid !== null) return;
      this.pid = e.pointerId;
      this.ox = e.clientX;
      this.oy = e.clientY;
      this.jx = this.jy = 0;
      this.base.style.left = `${e.clientX}px`;
      this.base.style.top = `${e.clientY}px`;
      this.base.style.display = 'block';
      this.knob.style.transform = 'translate(0px, 0px)';
      el.setPointerCapture(e.pointerId);
      this.first();
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.pid) return;
      let dx = e.clientX - this.ox, dy = e.clientY - this.oy;
      const d = Math.hypot(dx, dy);
      if (d > this.radius) { dx *= this.radius / d; dy *= this.radius / d; }
      this.jx = dx / this.radius;
      this.jy = dy / this.radius;
      this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
    });
    const end = (e: PointerEvent) => {
      if (e.pointerId !== this.pid) return;
      this.pid = null;
      this.jx = this.jy = 0;
      this.base.style.display = 'none';
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    window.addEventListener('keydown', (e) => { this.keys.add(e.key.toLowerCase()); this.first(); });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());
  }

  private first() {
    this.onFirstInput?.();
    this.onFirstInput = undefined;
  }

  /** x = right, y = down on screen (= +z in world). Length 0..1. */
  read() {
    let x = this.jx, y = this.jy;
    if (Math.hypot(x, y) < 0.12) x = y = 0;
    const k = this.keys;
    if (k.has('a') || k.has('arrowleft')) x -= 1;
    if (k.has('d') || k.has('arrowright')) x += 1;
    if (k.has('w') || k.has('arrowup')) y -= 1;
    if (k.has('s') || k.has('arrowdown')) y += 1;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  }
}
