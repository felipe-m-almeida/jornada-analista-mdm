// Debriefing da fase: o que o jogador fez, como ficaram os recursos, o que vem depois e o conceito.
import Phaser from 'phaser';
import { C } from '../palette';
import { pixelCam, painter, box, bar, txt, wrap } from '../gfx';
import { press } from '../input';
import { SFX } from '../sfx';
import { newGame } from '../state';
import { DEBRIEF, DOMAINS, PROMISE, SYMPTOMS } from '../data/fase1';
import { A, AREA_NAME, ARG_NAME, type Area } from '../governanca';
import { Layer } from './academyUi';
import { skyline } from './Title';

type Line = { text: string; color?: string; bar?: number };
interface Page { title: string; lines: Line[] }

export function debriefPages(): Page[] {
  const dom = DOMAINS.find(d => d.id === A.domain);
  const strong = A.evidences.filter(e => e.strong).length;
  const heard = A.heard.filter(h => !['porta'].includes(h)).length;
  const conseq: Line[] = [];
  if (dom) conseq.push({ text: `Começar por ${dom.name}: ${dom.later}`, color: C.cy });
  if (A.promessa) conseq.push({ text: `Promessa de resultado rápido. ${PROMISE.note}`, color: C.o });
  if (A.outcome?.id === 'minimo') conseq.push({ text: 'Com piloto mínimo, a fase 2 começa com pouca margem de erro.', color: C.o });
  if (A.outcome?.id === 'total') conseq.push({ text: 'Com o programa aprovado, a diretoria vai querer indicador de resultado.', color: C.lg });
  const missed = Object.values(SYMPTOMS).filter(s => !A.evidences.some(e => e.id === s.id));
  if (missed.length) conseq.push({ text: `Sintoma não investigado: ${missed.map(s => s.name).join(', ')}.`, color: C.l });
  return [
    { title: 'O QUE VOCÊ FEZ', lines: [
      { text: `Evidências: ${A.evidences.length}/4, ${strong} forte(s)`, color: C.y },
      ...A.evidences.map(e => ({ text: `${e.strong ? '+' : '-'} ${e.title} (${ARG_NAME[e.type].toLowerCase()})`, color: e.strong ? C.lg : C.l })),
      { text: `Pessoas ouvidas antes da reunião: ${heard}`, color: C.y },
      { text: `Reunião: ${A.outcome?.title ?? '-'}`, color: C.y },
      { text: `Primeiro domínio: ${dom?.name ?? '-'}`, color: C.y },
    ] },
    { title: 'RECURSOS', lines: [
      { text: `Orçamento aprovado: ${A.orcamento}%`, bar: A.orcamento },
      { text: `Capital político: ${A.capital}`, bar: A.capital },
      ...(Object.keys(A.confianca) as Area[]).map(k => ({ text: `Confiança de ${AREA_NAME[k]}: ${A.confianca[k]}`, bar: A.confianca[k] })),
    ] },
    { title: 'O QUE ISSO MUDA DEPOIS', lines: conseq },
    { title: 'CONCEITO DA FASE', lines: DEBRIEF.concept.slice(0, 2).map(text => ({ text })) },
    { title: 'E AGORA', lines: [{ text: DEBRIEF.concept[2] }, { text: DEBRIEF.next, color: C.cy }, { text: '(em construção)', color: C.l }] },
  ];
}

export class Debrief extends Phaser.Scene {
  pages: Page[] = [];
  i = 0;
  ready = false;
  layer!: Layer;
  bars!: Phaser.GameObjects.Graphics;
  head!: Phaser.GameObjects.Text;
  foot!: Phaser.GameObjects.Text;
  constructor() { super('Debrief'); }

  create() {
    this.pages = debriefPages(); this.i = 0;
    pixelCam(this).fadeIn(400, 0, 0, 0);
    skyline(this);
    this.add.rectangle(160, 120, 320, 240, 0x14162a, 0.72);
    const g = this.add.graphics(), r = painter(g);
    box(r, 6, 6, 308, 24); box(r, 6, 34, 308, 200);
    txt(this, 'DEBRIEFING - FASE 1', 160, 14, C.y, 'center');
    this.bars = this.add.graphics().setDepth(19);
    this.head = txt(this, '', 160, 42, C.lg, 'center').setDepth(20);
    this.foot = txt(this, '', 160, 220, C.w, 'center').setDepth(20);
    this.tweens.add({ targets: this.foot, alpha: 0.3, duration: 500, yoyo: true, repeat: -1 });
    this.layer = new Layer(this);
    this.show();
  }

  show() {
    const pg = this.pages[this.i];
    this.layer.clear(); this.bars.clear();
    this.head.setText(pg.title);
    this.ready = false;
    let y = 58, k = 0;
    const r = painter(this.bars);
    for (const ln of pg.lines) {
      for (const s of wrap(ln.text, 288)) { this.layer.slide(s, 16, y, ln.color ?? C.w, k++ * 70); y += 11; }
      if (ln.bar !== undefined) { bar(r, 16, y, 200, ln.bar / 100, ln.bar >= 60 ? C.lg : ln.bar >= 40 ? C.y : C.o); y += 10; }
      y += 4;
    }
    this.foot.setText(this.i < this.pages.length - 1 ? `ENTER (${this.i + 1}/${this.pages.length})` : 'ENTER para voltar ao início');
    this.time.delayedCall(200 + k * 70, () => { this.ready = true; });
  }

  update() {
    if (!press('ok')) return;
    if (!this.ready) return;
    SFX.blip();
    if (++this.i < this.pages.length) return this.show();
    this.ready = false;
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => { newGame(); this.scene.start('Title'); });
  }
}
