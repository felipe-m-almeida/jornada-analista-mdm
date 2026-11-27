// Investigação de um sintoma: o que se vê → qual a causa raiz → evidência para a reunião.
import Phaser from 'phaser';
import { C, hex } from '../palette';
import { pixelCam, painter, box, txt, tex, wrap } from '../gfx';
import { press } from '../input';
import { SFX } from '../sfx';
import { G } from '../state';
import { ENEMIES } from '../data/enemies';
import { SYMPTOMS, type Symptom } from '../data/fase1';
import { collect, A, ARG_NAME, answerOrder } from '../governanca';
import type { Ent, Page } from '../data/types';
import type { WakeData } from './World';
import { Layer, cursor, ARG_COLOR } from './academyUi';

const AREA_Y = 100;

export class Investigation extends Phaser.Scene {
  e!: Ent;
  s!: Symptom;
  phase: 'intro' | 'ask' | 'card' | 'out' = 'intro';
  order: number[] = [];
  cur = 0;
  layer!: Layer;
  arrow?: Phaser.GameObjects.Text;
  optY: number[] = [];
  opts: Phaser.GameObjects.Text[][] = [];
  constructor() { super('Investigation'); }

  init(data: { ent: Ent }) {
    this.e = data.ent; this.s = SYMPTOMS[data.ent.symptom!];
    this.phase = 'intro'; this.cur = 0;
    this.order = answerOrder(this.s);
  }

  create() {
    pixelCam(this).fadeIn(250, 0, 0, 0);
    const g = this.add.graphics(), r = painter(g);
    r(0, 0, 320, 240, '#101224');
    for (let x = 0; x < 320; x += 16) r(x, 0, 1, 96, '#1a1e38');
    for (let y = 0; y < 96; y += 16) r(0, y, 320, 1, '#1a1e38');
    // lupa de luz em volta do sintoma
    g.fillStyle(hex(C.cy), 0.08).fillCircle(160, 56, 42);
    g.lineStyle(2, hex(C.cy), 0.5).strokeCircle(160, 56, 42);
    txt(this, 'INVESTIGAÇÃO', 160, 6, C.cy, 'center');
    const d = ENEMIES[this.s.id];
    const spr = this.add.image(160, 84, tex(this, d.spr, d.pal)).setOrigin(0.5, 1).setScale(0);
    this.tweens.add({ targets: spr, scale: 3, duration: 400, ease: 'Back.Out', onComplete: () =>
      this.tweens.add({ targets: spr, y: 81, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.InOut' }) });
    txt(this, this.s.name, 160, 88, C.y, 'center');
    box(r, 6, AREA_Y, 308, 134);
    this.layer = new Layer(this);
    this.showIntro();
  }

  lines(text: string, y: number, color = C.w, delay = 0) {
    const ls = wrap(text, 290);
    ls.forEach((ln, i) => this.layer.slide(ln, 14, y + i * 11, color, delay + i * 60));
    return y + ls.length * 11;
  }

  showIntro() {
    this.layer.clear();
    let y = AREA_Y + 9;
    this.s.intro.forEach((p, i) => { y = this.lines(p, y, C.w, i * 200) + 6; });
    this.layer.text('ENTER: procurar a causa', 160, AREA_Y + 118, C.lg, 'center');
  }

  showAsk() {
    this.layer.clear();
    this.layer.text(this.s.question, 14, AREA_Y + 9, C.y);
    this.optY = []; this.opts = [];
    let y = AREA_Y + 28;
    this.order.forEach((ci, i) => {
      this.optY.push(y);
      const ls = wrap(`${'ABC'[i]}) ${this.s.causes[ci]}`, 284);
      this.opts.push(ls.map((ln, j) => this.layer.slide(ln, 18, y + j * 11, C.w, 100 + i * 120)));
      y += ls.length * 11 + 8;
    });
    this.arrow = this.layer.add(cursor(this, 6, this.optY[0]));
    this.refresh();
  }

  refresh() {
    this.arrow?.setY(this.optY[this.cur]);
    this.opts.forEach((ts, i) => ts.forEach(t => t.setColor(i === this.cur ? C.y : C.w)));
  }

  answer() {
    const right = this.order[this.cur] === this.s.right;
    const ev = collect(this.s, right);
    this.layer.clear();
    let y = AREA_Y + 9;
    if (right) {
      SFX.win();
      this.layer.text('CAUSA RAIZ ENCONTRADA!', 160, y, C.lg, 'center');
      this.add.particles(160, 60, 'px', {
        speed: { min: 50, max: 140 }, angle: { min: 200, max: 340 }, gravityY: 160, lifespan: 1200, emitting: false,
        tint: [hex(C.y), hex(C.lg), hex(C.cy)], scale: { start: 1.4, end: 0.3 },
      }).explode(40);
      y += 16;
    } else {
      SFX.bad(); this.cameras.main.shake(200, 0.008);
      this.layer.text('Você tratou o sintoma, não a causa.', 14, y, C.o);
      y = this.lines(`Causa raiz: ${this.s.causes[this.s.right]}.`, y + 13, C.l) + 6;
    }
    // a carta de evidência
    const g = this.layer.add(this.add.graphics().setDepth(19)), r = painter(g);
    const cardY = y, col = ARG_COLOR[ev.type];
    r(12, cardY, 296, AREA_Y + 112 - cardY, ev.strong ? '#1f2a58' : '#262b44');
    r(12, cardY, 3, AREA_Y + 112 - cardY, col);
    this.layer.text(`EVIDÊNCIA ${ev.strong ? 'FORTE' : 'FRACA'} · ${ARG_NAME[ev.type]}`, 20, cardY + 4, col);
    this.layer.text(ev.title, 20, cardY + 16, C.w);
    wrap(ev.text, 280).forEach((ln, i) => this.layer.slide(ln, 20, cardY + 29 + i * 11, ev.strong ? C.cy : C.l, 200 + i * 60));
    this.layer.text('ENTER: voltar à fábrica', 160, AREA_Y + 118, C.lg, 'center');
    this.phase = 'card';
  }

  leave() {
    this.phase = 'out';
    this.e.gone = true;
    G.lessons.push({ title: this.s.name, text: [this.s.lesson] });
    const n = A.evidences.length;
    const pages: Page[] = [{ who: 'Lição de MDM', text: this.s.lesson },
      n >= 3 ? `Evidências: ${n}/4. Já dá para pedir a reunião à Helena.` : `Evidências: ${n}/4. Lição guardada no caderno (tecla C).`];
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.stop();
      this.scene.wake('World', { kind: 'quiz', pages, boss: false } satisfies WakeData);
    });
  }

  update() {
    if (this.phase === 'out') return;
    if (this.phase === 'ask') {
      const n = this.order.length;
      if (press('up')) { this.cur = (this.cur + n - 1) % n; SFX.blip(); this.refresh(); }
      if (press('down')) { this.cur = (this.cur + 1) % n; SFX.blip(); this.refresh(); }
    }
    if (!press('ok')) return;
    SFX.ok();
    if (this.phase === 'intro') { this.phase = 'ask'; this.showAsk(); }
    else if (this.phase === 'ask') this.answer();
    else if (this.phase === 'card') this.leave();
  }
}
