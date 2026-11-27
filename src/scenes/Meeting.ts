// Reunião de uma fase da Academy (pela chave em MEETINGS): regras primeiro, depois uma fala por rodada,
// as opções com a descrição da selecionada, o porquê do resultado e o desfecho.
import Phaser from 'phaser';
import { C, hex } from '../palette';
import { pixelCam, painter, box, bar, txt, wrap, charTex, approach } from '../gfx';
import { press } from '../input';
import { SFX } from '../sfx';
import { MEETINGS, type MeetingLike, type MOutcome } from '../reunioes';
import { Layer, cursor, toneColor } from './academyUi';

const OBJ_Y = 66, OPT_Y = 124, ROW = 10;
const DETAIL_Y = OPT_Y + 72;

export class Meeting extends Phaser.Scene {
  M!: MeetingLike;
  phase: 'intro' | 'ask' | 'react' | 'end' | 'out' = 'intro';
  cur = 0;
  shown = 0;
  out?: MOutcome;
  layer!: Layer;
  barG!: Phaser.GameObjects.Graphics;
  scoreT!: Phaser.GameObjects.Text;
  people: Record<string, Phaser.GameObjects.Image> = {};
  opts: { id: string; t: Phaser.GameObjects.Text }[] = [];
  arrow?: Phaser.GameObjects.Text;
  detail: Phaser.GameObjects.Text[] = [];
  constructor() { super('Meeting'); }

  init(data: { key?: string }) {
    this.M = MEETINGS[data.key ?? 'fase1']();
    this.phase = 'intro'; this.cur = 0; this.shown = 0; this.out = undefined;
  }

  create() {
    pixelCam(this).fadeIn(300, 0, 0, 0);
    this.room();
    const g = this.add.graphics().setDepth(10), r = painter(g);
    box(r, 4, 2, 146, 30);
    txt(this, this.M.barLabel, 10, 7, C.l).setDepth(11);
    this.barG = this.add.graphics().setDepth(11);
    this.scoreT = txt(this, '0', 144, 7, C.w, 'right').setDepth(11);
    box(r, 4, OBJ_Y, 312, 56); box(r, 4, OPT_Y, 312, 114);
    this.layer = new Layer(this);
    this.intro();
  }

  /** sala de reunião: parede, janela com a cidade, quem participa atrás da mesa */
  room() {
    const g = this.add.graphics(), r = painter(g);
    r(0, 0, 320, 64, '#2a2140'); r(0, 44, 320, 20, '#3d2a4a');
    for (let x = 0; x < 320; x += 40) r(x, 34, 1, 10, '#35294f');
    r(206, 6, 72, 32, C.k); r(208, 8, 68, 28, '#29366f'); r(208, 26, 68, 10, '#1f2a58');
    [[212, 20, 8, 16], [224, 16, 10, 20], [238, 22, 8, 14], [250, 14, 9, 22], [264, 24, 8, 12]].forEach(([x, y, w, h]) => r(x, y, w, h, C.k));
    r(241, 8, 1, 28, C.k); r(208, 22, 68, 1, C.k);
    // quadro com um gráfico caindo
    r(30, 36, 40, 24, C.w); r(32, 38, 36, 20, '#e8ecf4');
    [[34, 42], [42, 46], [50, 50], [58, 54]].forEach(([x, y]) => r(x, y, 6, 58 - y, C.r));
    this.people = {};
    this.M.people.forEach((p, i) => {
      const img = this.add.image(p.x, 62, charTex(this, p.char, 'down')).setOrigin(0.5, 1).setScale(2).setDepth(2);
      this.people[p.char] = img;
      this.tweens.add({ targets: img, y: 61, duration: 900 + i * 200, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    });
    const t = this.add.graphics().setDepth(3), tr = painter(t);
    tr(150, 48, 170, 4, '#8a5a2b'); tr(150, 52, 170, 12, '#5f3c1c'); tr(150, 48, 170, 1, '#b07a4a');
    this.M.people.forEach(p => { tr(p.x - 14, 45, 10, 3, C.w); tr(p.x - 13, 46, 8, 1, C.l); });
  }

  speaker(char: string) { return this.people[char] ?? Object.values(this.people)[0]; }

  /** antes da primeira rodada: a regra em uma tela */
  intro() {
    const it = this.M.intro;
    this.layer.clear();
    this.layer.text(it.title, 160, OBJ_Y + 7, C.y, 'center');
    wrap(it.text, 296).forEach((ln, i) => this.layer.slide(ln, 12, OBJ_Y + 21 + i * 10, C.w, i * 60));
    it.rules.forEach(([s, tone], i) => this.layer.slide(s, 12, OPT_Y + 8 + i * 11, toneColor(tone), 200 + i * 70));
    this.layer.text('ENTER: começar', 160, OPT_Y + 100, C.lg, 'center');
  }

  ask() {
    this.phase = 'ask'; this.cur = 0;
    this.layer.clear();
    const rd = this.M.round();
    this.layer.text(`${rd.who}  ${rd.n}/${rd.total}`, 12, OBJ_Y + 6, C.y);
    let y = OBJ_Y + 17;
    wrap(rd.text, 296).forEach(ln => { this.layer.slide(ln, 12, y); y += 9; });
    y += 2;
    if (rd.hint) wrap('Dica: ' + rd.hint, 296).slice(0, 2).forEach(ln => { this.layer.slide(ln, 12, y, C.cy, 200); y += 9; });
    this.tweens.add({ targets: this.speaker(rd.char), y: '-=4', duration: 120, yoyo: true });
    SFX.blip();
    this.opts = this.M.options().map((op, i) => {
      const oy = OPT_Y + 7 + i * ROW;
      if (op.tag) this.layer.text(op.tag, 308, oy, toneColor(op.tagTone ?? 'w'), 'right');
      return { id: op.id, t: this.layer.slide(op.label, 22, oy, C.w, i * 50) };
    });
    const sep = this.layer.add(this.add.graphics().setDepth(19));
    painter(sep)(12, DETAIL_Y - 5, 296, 1, '#4a5fb0');
    this.arrow = this.layer.add(cursor(this, 10, OPT_Y + 7));
    this.refresh();
  }

  /** descrição da opção selecionada, embaixo da lista */
  refresh() {
    this.arrow?.setY(OPT_Y + 7 + this.cur * ROW);
    this.opts.forEach((o, i) => o.t.setColor(i === this.cur ? C.y : C.w));
    this.detail.forEach(t => t.destroy()); this.detail = [];
    const op = this.M.options()[this.cur];
    this.detail.push(this.layer.text(op.head, 12, DETAIL_Y, toneColor(op.headTone)));
    wrap(op.body, 296).slice(0, 3).forEach((ln, i) => this.detail.push(this.layer.text(ln, 12, DETAIL_Y + 11 + i * 10, C.w)));
  }

  play() {
    const rd = this.M.round(), res = this.M.play(this.opts[this.cur].id);
    this.layer.clear(); this.detail = [];
    this.phase = 'react';
    (res.mood === 'good' || res.mood === 'ok' ? SFX.ok : res.mood === 'bad' ? SFX.bad : SFX.blip)();
    const sp = this.speaker(rd.char);
    if (res.mood === 'bad') { this.cameras.main.shake(180, 0.006); sp.setTint(0xff9090); this.time.delayedCall(250, () => sp.clearTint()); }
    else this.tweens.add({ targets: sp, y: '-=6', duration: 140, yoyo: true, repeat: res.mood === 'good' ? 1 : 0 });
    if (res.mood === 'good') this.add.particles(sp.x, 20, 'px', {
      speed: { min: 30, max: 90 }, lifespan: 800, emitting: false, tint: [hex(C.y), hex(C.lg)], scale: { start: 1.3, end: 0 },
    }).setDepth(5).explode(20);
    this.layer.text(res.who, 12, OBJ_Y + 7, C.y);
    const said = wrap(`"${res.reaction}"`, 296);
    said.forEach((ln, i) => this.layer.slide(ln, 12, OBJ_Y + 18 + i * 9));
    const sy = OBJ_Y + 18 + said.length * 9 + 2;   // a pontuação desce se a reação ocupar duas linhas
    this.layer.text(res.scoreLine, 12, sy, toneColor(res.scoreTone));
    if (res.notes) this.layer.text(res.notes, 12, sy + 9, C.l);
    let y = OPT_Y + 8;
    wrap(res.why, 296).forEach(ln => { this.layer.slide(ln, 12, y, toneColor(res.whyTone), 100); y += 11; });
    if (res.card) {
      y += 6;
      this.layer.text(res.card.title, 12, y, toneColor(res.card.titleTone)); y += 12;
      wrap(res.card.text, 296).forEach(ln => { this.layer.slide(ln, 12, y, toneColor(res.card!.textTone), 200); y += 10; });
    }
    this.layer.text('ENTER: continuar', 160, OPT_Y + 100, C.lg, 'center');
  }

  finish() {
    const out = this.out = this.M.close();
    this.phase = 'end';
    this.layer.clear();
    (out.tone === 'bad' ? SFX.bad : SFX.win)();
    const t = this.layer.text(out.title.toUpperCase(), 160, OBJ_Y + 8, toneColor(out.tone), 'center').setScale(0);
    this.tweens.add({ targets: t, scale: 1, duration: 300, ease: 'Back.Out' });
    wrap(out.text, 296).forEach((ln, i) => this.layer.slide(ln, 12, OBJ_Y + 22 + i * 10, C.w, 150));
    out.rows.forEach(([k, v], i) => {
      this.layer.slide(k, 14, OPT_Y + 12 + i * 14, C.l, 300 + i * 120);
      this.layer.slide(v, 250, OPT_Y + 12 + i * 14, C.y, 300 + i * 120);
    });
    this.layer.text(out.nextLabel, 160, OPT_Y + 100, C.lg, 'center');
  }

  drawBar() {
    this.shown = approach(this.shown, this.M.score, 1);
    const g = this.barG; g.clear();
    const r = painter(g), x = 10, w = 134, s = this.shown, [mid, top] = this.M.thresholds;
    bar(r, x, 20, w, s / 100, s >= top ? C.lg : s >= mid ? C.y : C.o);
    [mid, top].forEach(m => r(x + Math.round(w * m / 100), 18, 1, 10, C.w));
    this.scoreT.setText(String(Math.round(s)));
  }

  update() {
    this.drawBar();
    if (this.phase === 'out') return;
    if (this.phase === 'ask') {
      const n = this.opts.length;
      if (press('up')) { this.cur = (this.cur + n - 1) % n; SFX.blip(); this.refresh(); }
      if (press('down')) { this.cur = (this.cur + 1) % n; SFX.blip(); this.refresh(); }
    }
    if (!press('ok')) return;
    if (this.phase === 'intro') { SFX.ok(); return this.ask(); }
    if (this.phase === 'ask') return this.play();
    if (this.phase === 'react') { SFX.blip(); return this.M.done ? this.finish() : this.ask(); }
    if (this.phase === 'end') {
      SFX.ok(); this.phase = 'out';
      const { scene, data } = this.out!.next;
      this.cameras.main.fadeOut(400, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => { this.scene.stop('World'); this.scene.start(scene, data); });
    }
  }
}
