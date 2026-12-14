import * as THREE from 'three';
import { fmt } from './util';

export const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const TEXT_FONT = '"Trebuchet MS","Arial Rounded MT Bold",system-ui,sans-serif';

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { canvas: c, ctx: c.getContext('2d')! };
}

function canvasTexture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A flat rounded outline drawn on the ground (the "drop here / pick up here" squares). */
const outlineCache = new Map<string, THREE.Texture>();
export function zoneOutline(w: number, d: number): THREE.Mesh {
  const key = `${w}x${d}`;
  let tex = outlineCache.get(key);
  if (!tex) {
    const ppu = 64;
    const { canvas, ctx } = makeCanvas(Math.round(w * ppu), Math.round(d * ppu));
    roundRect(ctx, 6, 6, canvas.width - 12, canvas.height - 12, 22);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.stroke();
    tex = canvasTexture(canvas);
    outlineCache.set(key, tex);
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 1;
  return m;
}

const artCache = new Map<string, HTMLImageElement>();
/** Painted PNG from public/art (e.g. 'tower-archer', 'face-2'), loaded once and shared. */
export function artImage(name: string): HTMLImageElement {
  let img = artCache.get(name);
  if (!img) {
    img = new Image();
    img.src = `./art/${name}.png`;
    artCache.set(name, img);
  }
  return img;
}

/** Ground pad that shows what will be unlocked and how much money is still needed. */
export class PadVisual {
  readonly mesh: THREE.Mesh;
  private ctx: CanvasRenderingContext2D;
  private tex: THREE.CanvasTexture;
  constructor(size: number, private fill = 'rgba(70,45,20,0.5)') {
    const { canvas, ctx } = makeCanvas(256, 256);
    this.ctx = ctx;
    this.tex = canvasTexture(canvas);
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false }),
    );
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.renderOrder = 2;
  }
  draw(icon: string, title: string, remaining: number, total: number) {
    const c = this.ctx;
    c.clearRect(0, 0, 256, 256);
    roundRect(c, 10, 10, 236, 236, 34);
    c.fillStyle = this.fill;
    c.fill();
    const p = total > 0 ? 1 - remaining / total : 0;
    if (p > 0) {
      c.save();
      roundRect(c, 10, 10, 236, 236, 34);
      c.clip();
      c.fillStyle = 'rgba(46,204,113,0.6)';
      c.fillRect(10, 246 - 236 * p, 236, 236 * p);
      c.restore();
    }
    c.setLineDash([22, 14]);
    c.lineWidth = 8;
    c.strokeStyle = 'rgba(255,255,255,0.95)';
    roundRect(c, 10, 10, 236, 236, 34);
    c.stroke();
    c.setLineDash([]);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#fff';
    const img = icon.startsWith('art:') ? artImage(icon.slice(4)) : null;
    if (img) {
      if (img.complete && img.naturalWidth) {
        // painted icon, fitted into a 118px box centred where the emoji used to sit
        const k = 118 / Math.max(img.naturalWidth, img.naturalHeight);
        const w = img.naturalWidth * k, h = img.naturalHeight * k;
        c.drawImage(img, 128 - w / 2, 88 - h / 2 - 8, w, h);
      } else {
        img.addEventListener('load', () => this.draw(icon, title, remaining, total), { once: true });
      }
    } else {
      c.font = `76px ${EMOJI_FONT}`;
      c.fillText(icon, 128, 86);
    }
    const txt = '$' + fmt(remaining);
    c.font = `bold 56px ${TEXT_FONT}`;
    c.lineWidth = 8;
    c.strokeStyle = 'rgba(0,0,0,0.35)';
    c.strokeText(txt, 128, 166);
    c.fillText(txt, 128, 166);
    c.font = `bold 24px ${TEXT_FONT}`;
    c.lineWidth = 5;
    c.strokeText(title, 128, 220);
    c.fillText(title, 128, 220);
    this.tex.needsUpdate = true;
  }
  dispose() {
    this.tex.dispose();
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}

/** Camera-facing text label (signs, floating "+$10" text). */
export function makeTextSprite(text: string, opts: { color?: string; bg?: string; size?: number; height?: number } = {}) {
  const size = opts.size ?? 52;
  const probe = makeCanvas(8, 8).ctx;
  probe.font = `bold ${size}px ${TEXT_FONT}`;
  const w = Math.ceil(probe.measureText(text).width + size * 1.1);
  const h = Math.ceil(size * 1.5);
  const { canvas, ctx } = makeCanvas(w, h);
  if (opts.bg) {
    roundRect(ctx, 3, 3, w - 6, h - 6, h * 0.35);
    ctx.fillStyle = opts.bg;
    ctx.fill();
  }
  ctx.font = `bold ${size}px ${TEXT_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = size * 0.16;
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  if (!opts.bg) ctx.strokeText(text, w / 2, h / 2);
  ctx.fillStyle = opts.color ?? '#ffffff';
  ctx.fillText(text, w / 2, h / 2);
  const tex = canvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  const worldH = opts.height ?? 0.6;
  sprite.scale.set((worldH * w) / h, worldH, 1);
  sprite.renderOrder = 10;
  return sprite;
}

export function disposeSprite(s: THREE.Sprite) {
  s.material.map?.dispose();
  s.material.dispose();
}

/** Speech bubble above customers ("🥩 2"). */
export class Bubble {
  readonly sprite: THREE.Sprite;
  private ctx: CanvasRenderingContext2D;
  private tex: THREE.CanvasTexture;
  private last = '';
  constructor() {
    const { canvas, ctx } = makeCanvas(160, 100);
    this.ctx = ctx;
    this.tex = canvasTexture(canvas);
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, depthTest: false, transparent: true }));
    this.sprite.scale.set(1.25, 0.78, 1);
    this.sprite.renderOrder = 9;
  }
  /**
   * `patience` (0..1) draws a timer bar under the text (green → red); omit it to hide the bar.
   * `vip` gives the bubble a gold look.
   */
  set(text: string, patience?: number, vip = false) {
    // Quantise the bar so the canvas is redrawn at most ~20 times over a customer's wait.
    const p = patience === undefined ? -1 : Math.max(0, Math.min(1, Math.ceil(patience * 20) / 20));
    const key = `${text}|${p}|${vip}`;
    if (key === this.last) return;
    this.last = key;
    const c = this.ctx;
    c.clearRect(0, 0, 160, 100);
    roundRect(c, 6, 6, 148, 70, 26);
    c.fillStyle = vip ? '#ffe066' : '#ffffff';
    c.fill();
    if (vip) {
      c.lineWidth = 5;
      c.strokeStyle = '#e8a200';
      c.stroke();
    }
    c.beginPath();
    c.moveTo(68, 74);
    c.lineTo(80, 94);
    c.lineTo(92, 74);
    c.fillStyle = vip ? '#ffe066' : '#ffffff';
    c.fill();
    c.font = `bold ${p >= 0 ? 36 : 42}px ${EMOJI_FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#3b2a14';
    c.fillText(text, 80, p >= 0 ? 36 : 43);
    if (p >= 0) {
      roundRect(c, 26, 58, 108, 10, 5);
      c.fillStyle = 'rgba(0,0,0,0.15)';
      c.fill();
      if (p > 0) {
        roundRect(c, 26, 58, Math.max(10, 108 * p), 10, 5);
        c.fillStyle = p > 0.5 ? '#2fb344' : p > 0.25 ? '#f59f00' : '#e03131';
        c.fill();
      }
    }
    this.tex.needsUpdate = true;
  }
  dispose() {
    this.tex.dispose();
    this.sprite.material.dispose();
  }
}

export function sandTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#d8b07c';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, r = Math.random() * 2.2 + 0.4;
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(150,105,60,0.18)' : 'rgba(255,235,200,0.25)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = canvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
