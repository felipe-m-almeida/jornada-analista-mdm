// Investigação de uma fase da Academy: o que se vê → uma pergunta → resultado que vale para a reunião.
import Phaser from 'phaser';
import { C, hex } from '../palette';
import { pixelCam, painter, box, txt, tex, wrap } from '../gfx';
import { press } from '../input';
import { SFX } from '../sfx';
import { G } from '../state';
import { inquiryFor, type Inquiry } from '../investigacoes';
import type { Ent, Page } from '../data/types';
import type { WakeData } from './World';
import { Layer, cursor, toneColor } from './academyUi';

const AREA_Y = 100;

export class Investigation extends Phaser.Scene {
  e!: Ent;
  q!: Inquiry;
  phase: 'intro' | 'ask' | 'card' | 'out' = 'intro';
  cur = 0;
  layer!: Layer;
  arrow?: Phaser.GameObjects.Text;
  optY: number[] = [];
  opts: Phaser.GameObjects.Text[][] = [];
  constructor() { super('Investigation'); }

  init(data: { ent: Ent }) {
    this.e = data.ent; this.q = inquiryFor(data.ent);
    this.phase = 'intro'; this.cur = 0;
  }

  create() {
    pixelCam(this).fadeIn(250, 0, 0, 0);
    const g = this.add.graphics(), r = painter(g);
    r(0, 0, 320, 240, '#101224');
    for (let x = 0; x < 320; x += 16) r(x, 0, 1, 96, '#1a1e38');
    for (let y = 0; y < 96; y += 16) r(0, y, 320, 1, '#1a1e38');
    // lupa de luz em volta do que se investiga
    g.fillStyle(hex(C.cy), 0.08).fillCircle(160, 56, 42);
    g.lineStyle(2, hex(C.cy), 0.5).strokeCircle(160, 56, 42);
    txt(this, this.q.title, 160, 6, C.cy, 'center');
    const spr = this.add.image(160, 84, tex(this, this.q.spr, this.q.pal)).setOrigin(0.5, 1).setScale(0);
    this.tweens.add({ targets: spr, scale: 3, duration: 400, ease: 'Back.Out', onComplete: () =>
      this.tweens.add({ targets: spr, y: 81, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.InOut' }) });
    txt(this, this.q.name, 160, 88, C.y, 'center');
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
    this.q.intro.forEach((p, i) => { y = this.lines(p, y, C.w, i * 200) + 6; });
    this.layer.text('ENTER: responder', 160, AREA_Y + 118, C.lg, 'center');
  }

  showAsk() {
    this.layer.clear();
    this.layer.text(this.q.question, 14, AREA_Y + 9, C.y);
    this.optY = []; this.opts = [];
    let y = AREA_Y + 28;
    this.q.options.forEach((label, i) => {
      this.optY.push(y);
      const ls = wrap(`${'ABC'[i]}) ${label}`, 284);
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
    const res = this.q.answer(this.cur);
    this.layer.clear();
    let y = AREA_Y + 9;
    if (res.right) {
      SFX.win();
      this.layer.text(res.header, 160, y, toneColor(res.headerTone), 'center');
      this.add.particles(160, 60, 'px', {
        speed: { min: 50, max: 140 }, angle: { min: 200, max: 340 }, gravityY: 160, lifespan: 1200, emitting: false,
        tint: [hex(C.y), hex(C.lg), hex(C.cy)], scale: { start: 1.4, end: 0.3 },
      }).explode(40);
      y += 16;
    } else {
      SFX.bad(); this.cameras.main.shake(200, 0.008);
      y = this.lines(res.header, y, toneColor(res.headerTone));
      if (res.note) y = this.lines(res.note, y + 2, C.l);
      y += 6;
    }
    // a carta do resultado
    const card = res.card, g = this.layer.add(this.add.graphics().setDepth(19)), r = painter(g), col = toneColor(card.headTone);
    r(12, y, 296, AREA_Y + 112 - y, res.right ? '#1f2a58' : '#262b44');
    r(12, y, 3, AREA_Y + 112 - y, col);
    this.layer.text(card.head, 20, y + 4, col);
    this.layer.text(card.title, 20, y + 16, C.w);
    wrap(card.text, 280).forEach((ln, i) => this.layer.slide(ln, 20, y + 29 + i * 11, toneColor(card.textTone), 200 + i * 60));
    this.layer.text('ENTER: voltar à fábrica', 160, AREA_Y + 118, C.lg, 'center');
    this.phase = 'card';
  }

  leave() {
    this.phase = 'out';
    this.e.gone = true;
    G.lessons.push({ title: this.q.name, text: [this.q.lesson] });
    const pages: Page[] = [{ who: 'Lição de MDM', text: this.q.lesson }, this.q.progress()];
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.stop();
      this.scene.wake('World', { kind: 'quiz', pages, boss: false } satisfies WakeData);
    });
  }

  update() {
    if (this.phase === 'out') return;
    if (this.phase === 'ask') {
      const n = this.q.options.length;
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
