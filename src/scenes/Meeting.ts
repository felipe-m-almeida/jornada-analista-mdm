// Reunião com a diretoria: cada objeção pede um tipo de argumento; o jogador escolhe a evidência.
import Phaser from 'phaser';
import { C, hex } from '../palette';
import { pixelCam, painter, box, bar, txt, wrap, charTex, approach } from '../gfx';
import { press } from '../input';
import { SFX } from '../sfx';
import { OBJECTIONS, PROMISE } from '../data/fase1';
import { A, Meeting as Rules, PROMISE_ID, SCORE, THRESHOLD, ARG_NAME, type PlayResult } from '../governanca';
import { Layer, cursor, ARG_COLOR, ARG_SHORT } from './academyUi';

const OBJ_Y = 66, OPT_Y = 124, ROW = 10;
const DETAIL_Y = OPT_Y + 72;
const REACTION: Record<PlayResult['kind'], string> = {
  forte: 'É esse o argumento que eu queria ouvir.',
  fraco: 'Faz sentido... mas cadê o número?',
  fora: 'Não foi isso que eu perguntei.',
  promessa: 'Três meses. Anotado. Vou cobrar.',
  tempo: 'Então volte quando tiver o dado.',
};
const STALL = { title: 'Pedir tempo para trazer o dado', text: 'Não convence nada nesta pergunta, mas também não gasta capital político.' };

export class Meeting extends Phaser.Scene {
  M!: Rules;
  phase: 'intro' | 'ask' | 'react' | 'end' | 'out' = 'intro';
  cur = 0;
  shown = 0;
  layer!: Layer;
  barG!: Phaser.GameObjects.Graphics;
  scoreT!: Phaser.GameObjects.Text;
  people: Record<string, Phaser.GameObjects.Image> = {};
  opts: { id: string; t: Phaser.GameObjects.Text }[] = [];
  arrow?: Phaser.GameObjects.Text;
  detail: Phaser.GameObjects.Text[] = [];
  constructor() { super('Meeting'); }

  init() {
    this.M = new Rules(OBJECTIONS, A.evidences.slice());
    this.phase = 'intro'; this.cur = 0; this.shown = 0;
  }

  create() {
    pixelCam(this).fadeIn(300, 0, 0, 0);
    this.room();
    const g = this.add.graphics().setDepth(10), r = painter(g);
    box(r, 4, 2, 146, 30);
    txt(this, 'CONVENCIMENTO', 10, 7, C.l).setDepth(11);
    this.barG = this.add.graphics().setDepth(11);
    this.scoreT = txt(this, '0', 144, 7, C.w, 'right').setDepth(11);
    box(r, 4, OBJ_Y, 312, 56); box(r, 4, OPT_Y, 312, 114);
    this.layer = new Layer(this);
    this.intro();
  }

  /** sala da diretoria: parede, janela com a cidade, Rita e Helena atrás da mesa */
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
    this.people.cfo = this.add.image(190, 62, charTex(this, 'cfo', 'down')).setOrigin(0.5, 1).setScale(2).setDepth(2);
    this.people.helena = this.add.image(288, 62, charTex(this, 'helena', 'down')).setOrigin(0.5, 1).setScale(2).setDepth(2);
    Object.values(this.people).forEach((p, i) =>
      this.tweens.add({ targets: p, y: 61, duration: 900 + i * 200, yoyo: true, repeat: -1, ease: 'Sine.InOut' }));
    const t = this.add.graphics().setDepth(3), tr = painter(t);
    tr(150, 48, 170, 4, '#8a5a2b'); tr(150, 52, 170, 12, '#5f3c1c'); tr(150, 48, 170, 1, '#b07a4a');
    [[176, 45], [276, 45]].forEach(([x, y]) => { tr(x, y, 10, 3, C.w); tr(x + 1, y + 1, 8, 1, C.l); });
  }

  speaker() { return this.people[this.M.objection.char] ?? this.people.cfo; }

  /** antes da primeira pergunta: a regra da reunião em uma tela */
  intro() {
    this.layer.clear();
    this.layer.text('COMO FUNCIONA A REUNIÃO', 160, OBJ_Y + 7, C.y, 'center');
    wrap(`A Rita e a Helena fazem ${this.M.objections.length} perguntas. Em cada uma, você responde com UMA das suas evidências.`, 296)
      .forEach((ln, i) => this.layer.slide(ln, 12, OBJ_Y + 21 + i * 10, C.w, i * 60));
    const rules: [string, string][] = [
      ['Cada pergunta pede um tipo:', C.w],
      ['custo, dinheiro ...... FINANCEIRO', ARG_COLOR.financeiro],
      ['fábrica, operação .... OPERACIONAL', ARG_COLOR.operacional],
      ['multa, prazo ......... RISCO', ARG_COLOR.risco],
      [`Tipo certo, com número: +${SCORE.forte}`, C.lg],
      [`Tipo certo, sem número: +${SCORE.fraco}`, C.lg],
      ['Tipo errado: quase nada, -capital', C.o],
      [`${THRESHOLD.total} aprova o programa; ${THRESHOLD.piloto}, piloto`, C.cy],
    ];
    rules.forEach(([s, c], i) => this.layer.slide(s, 12, OPT_Y + 8 + i * 11, c, 200 + i * 70));
    this.layer.text('ENTER: começar', 160, OPT_Y + 100, C.lg, 'center');
  }

  ask() {
    this.phase = 'ask'; this.cur = 0;
    this.layer.clear();
    const o = this.M.objection;
    this.layer.text(`${o.who}  pergunta ${this.M.round + 1}/${this.M.objections.length}`, 12, OBJ_Y + 6, C.y);
    let y = OBJ_Y + 17;
    wrap(o.text, 296).forEach(ln => { this.layer.slide(ln, 12, y); y += 9; });
    y += 2;
    if (this.M.hintKnown()) wrap('Dica: ' + o.hint, 296).slice(0, 2).forEach(ln => { this.layer.slide(ln, 12, y, C.cy, 200); y += 9; });
    this.tweens.add({ targets: this.speaker(), y: '-=4', duration: 120, yoyo: true });
    SFX.blip();
    // cartas na mão: nome, e o tipo à direita (forte em cor, fraca em cinza)
    this.opts = this.M.options().map((op, i) => {
      const oy = OPT_Y + 7 + i * ROW;
      if (op.ev) this.layer.text(ARG_SHORT[op.ev.type], 308, oy, op.ev.strong ? ARG_COLOR[op.ev.type] : C.gr, 'right');
      const label = op.ev ? op.ev.title : op.id === PROMISE_ID ? PROMISE.title : STALL.title;
      return { id: op.id, t: this.layer.slide(label, 22, oy, C.w, i * 50) };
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
    const id = this.opts[this.cur].id, ev = this.M.evidences.find(e => e.id === id);
    let head: string, col: string, body: string;
    if (ev) {
      head = `${ARG_NAME[ev.type]} · ${ev.strong ? 'FORTE (tem número)' : 'FRACA (sem número)'}`;
      col = ev.strong ? ARG_COLOR[ev.type] : C.l; body = ev.text;
    } else if (id === PROMISE_ID) { head = `PROMESSA · +${SCORE.promessa}, só uma vez`; col = C.o; body = PROMISE.note; }
    else { head = 'SEM ARGUMENTO · +0'; col = C.l; body = STALL.text; }
    this.detail.push(this.layer.text(head, 12, DETAIL_Y, col));
    wrap(body, 296).slice(0, 3).forEach((ln, i) => this.detail.push(this.layer.text(ln, 12, DETAIL_Y + 11 + i * 10, C.w)));
  }

  play() {
    const o = this.M.objection, id = this.opts[this.cur].id;
    const r = this.M.play(id);
    this.layer.clear(); this.detail = [];
    this.phase = 'react';
    const good = r.kind === 'forte' || r.kind === 'fraco';
    (good ? SFX.ok : r.kind === 'fora' ? SFX.bad : SFX.blip)();
    const sp = this.people[o.char] ?? this.people.cfo;
    if (r.kind === 'fora') { this.cameras.main.shake(180, 0.006); sp.setTint(0xff9090); this.time.delayedCall(250, () => sp.clearTint()); }
    else this.tweens.add({ targets: sp, y: '-=6', duration: 140, yoyo: true, repeat: good ? 1 : 0 });
    if (r.kind === 'forte') this.add.particles(sp.x, 20, 'px', {
      speed: { min: 30, max: 90 }, lifespan: 800, emitting: false, tint: [hex(C.y), hex(C.lg)], scale: { start: 1.3, end: 0 },
    }).setDepth(5).explode(20);
    this.layer.text(o.who, 12, OBJ_Y + 7, C.y);
    wrap(`"${REACTION[r.kind]}"`, 296).forEach((ln, i) => this.layer.slide(ln, 12, OBJ_Y + 19 + i * 10));
    const parts = [`Convencimento ${r.delta >= 0 ? '+' : ''}${r.delta}`];
    if (r.capital) parts.push(`Capital político ${r.capital}`);
    this.layer.text(parts.join('   '), 12, OBJ_Y + 42, r.delta >= 15 ? C.lg : r.capital ? C.o : C.l);
    // por que deu esse resultado
    const played = this.M.evidences.find(e => e.id === id);
    const why = r.kind === 'forte' ? `A pergunta pedia ${ARG_NAME[o.wants]} e você trouxe ${ARG_NAME[o.wants]} com número.`
      : r.kind === 'fraco' ? `Tipo certo (${ARG_NAME[o.wants]}), mas a evidência é fraca: sem número.`
      : r.kind === 'fora' ? `A pergunta pedia ${ARG_NAME[o.wants]}; você trouxe ${ARG_NAME[played!.type]}.`
      : r.kind === 'promessa' ? PROMISE.note : STALL.text;
    let y = OPT_Y + 8;
    wrap(why, 296).forEach(ln => { this.layer.slide(ln, 12, y, r.kind === 'fora' || r.kind === 'promessa' ? C.o : C.w, 100); y += 11; });
    if (played) {
      y += 6;
      this.layer.text(played.title, 12, y, ARG_COLOR[played.type]); y += 12;
      wrap(played.text, 296).forEach(ln => { this.layer.slide(ln, 12, y, played.strong ? C.cy : C.l, 200); y += 10; });
    }
    this.layer.text('ENTER: continuar', 160, OPT_Y + 100, C.lg, 'center');
  }

  finish() {
    const out = this.M.close();
    this.phase = 'end';
    this.layer.clear();
    const col = out.id === 'total' ? C.lg : out.id === 'piloto' ? C.y : C.o;
    (out.id === 'minimo' ? SFX.bad : SFX.win)();
    const t = this.layer.text(out.title.toUpperCase(), 160, OBJ_Y + 8, col, 'center').setScale(0);
    this.tweens.add({ targets: t, scale: 1, duration: 300, ease: 'Back.Out' });
    wrap(out.text, 296).forEach((ln, i) => this.layer.slide(ln, 12, OBJ_Y + 22 + i * 10, C.w, 150));
    const rows: [string, string][] = [
      ['Convencimento', `${this.M.score}/100`], ['Orçamento aprovado', `${A.orcamento}%`],
      ['Capital político', `${A.capital}`], ['Promessa feita', A.promessa ? 'sim' : 'não']];
    rows.forEach(([k, v], i) => { this.layer.slide(k, 14, OPT_Y + 12 + i * 14, C.l, 300 + i * 120); this.layer.slide(v, 250, OPT_Y + 12 + i * 14, C.y, 300 + i * 120); });
    this.layer.text('ENTER: escolher o primeiro domínio', 160, OPT_Y + 100, C.lg, 'center');
  }

  drawBar() {
    this.shown = approach(this.shown, this.M.score, 1);
    const g = this.barG; g.clear();
    const r = painter(g), x = 10, w = 134, s = this.shown;
    bar(r, x, 20, w, s / 100, s >= THRESHOLD.total ? C.lg : s >= THRESHOLD.piloto ? C.y : C.o);
    [THRESHOLD.piloto, THRESHOLD.total].forEach(m => r(x + Math.round(w * m / 100), 18, 1, 10, C.w));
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
      this.cameras.main.fadeOut(400, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => { this.scene.stop('World'); this.scene.start('Decision'); });
    }
  }
}
