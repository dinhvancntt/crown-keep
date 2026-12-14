import { fmt } from './util';
import { HERO_TIERS } from './config';

const $ = (id: string) => document.getElementById(id)!;

/** DOM overlay: gold, wave, castle hp, toasts, the wave banner and the ad buttons. */
export class Hud {
  private money = $('money');
  private moneyPill = $('money-pill');
  private waveName = $('wave-name');
  private stars = $('hero-stars');
  private face = $('hero-face');
  private hp = $('castle-hp');
  private hpTxt = $('castle-hp-txt');
  private toastEl = $('toast');
  private hint = $('hint');
  private banner = $('rush');
  private boostBtn = $('btn-boost');
  private startBtn = $('btn-start');
  private shown = 0;
  private target = 0;
  private toastT = 0;
  private lastBanner = '';
  onBoost?: () => void;
  onStart?: () => void;

  constructor() {
    this.boostBtn.addEventListener('click', () => this.onBoost?.());
    this.startBtn.addEventListener('click', () => this.onStart?.());
  }

  setMoneyNow(v: number) { this.shown = this.target = v; this.money.textContent = fmt(v); }
  setMoney(v: number) { this.target = v; }
  bump() {
    this.moneyPill.classList.remove('bump');
    void this.moneyPill.offsetWidth;
    this.moneyPill.classList.add('bump');
    window.setTimeout(() => this.moneyPill.classList.remove('bump'), 90);
  }

  setWave(n: number) { this.waveName.textContent = `Wave ${n}`; }
  setHeroTier(t: number) {
    this.stars.textContent = '★'.repeat(t + 1);
    this.stars.title = HERO_TIERS[t].name;
    (this.face as HTMLImageElement).src = `./art/face-${t}.png`;
  }
  setCastle(hp: number, max: number) {
    const k = Math.max(0, hp / max);
    this.hp.style.width = `${k * 100}%`;
    this.hp.classList.toggle('low', k < 0.3);
    this.hpTxt.textContent = `${Math.ceil(Math.max(0, hp))} / ${max}`;
  }

  /** The banner under the HUD: countdown between waves, enemies left during a wave. */
  setBanner(text: string, kind: 'wait' | 'fight' | 'boss' | '') {
    const key = `${text}|${kind}`;
    if (key === this.lastBanner) return;
    this.lastBanner = key;
    this.banner.textContent = text;
    this.banner.className = text ? `show ${kind}` : '';
  }
  showStart(on: boolean, wave: number) {
    this.startBtn.classList.toggle('show', on);
    if (on) this.startBtn.textContent = `⚔️ Start wave ${wave}`;
  }

  /** Shows "x2 2:59" while the boost runs, otherwise an offer to watch an ad. */
  setBoost(seconds: number, busy: boolean) {
    const active = seconds > 0;
    this.boostBtn.classList.toggle('active', active);
    const s = Math.ceil(seconds);
    this.boostBtn.textContent = busy ? '⏳ …' : active ? `🪙 x2 ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '📺 x2 Gold';
  }

  toast(msg: string, ms = 2000) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('show');
    window.clearTimeout(this.toastT);
    this.toastT = window.setTimeout(() => this.toastEl.classList.remove('show'), ms);
  }
  hideHint() { this.hint.classList.add('hide'); }

  /** Castle fell: revive with an ad (once per wave) or retry the wave. */
  showFallen(wave: number, canRevive: boolean, answer: (revive: boolean) => void) {
    const box = $('fallen');
    $('fallen-sub').textContent = `The monsters broke through on wave ${wave}. Your towers and gold are safe.`;
    const rev = $('fallen-revive') as HTMLButtonElement;
    rev.hidden = !canRevive;
    const done = (r: boolean) => { box.classList.remove('show'); rev.onclick = null; $('fallen-retry').onclick = null; answer(r); };
    rev.onclick = () => done(true);
    $('fallen-retry').onclick = () => done(false);
    box.classList.add('show');
  }

  update(dt: number) {
    if (this.shown !== this.target) {
      const d = this.target - this.shown;
      this.shown = Math.abs(d) < 1 ? this.target : this.shown + d * Math.min(1, dt * 12);
      this.money.textContent = fmt(Math.round(this.shown));
    }
  }
}
