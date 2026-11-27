// Decisão de uma fase da Academy (pela chave em DECISIONS). Não há resposta certa, só troca.
import Phaser from 'phaser';
import { C } from '../palette';
import { pixelCam, painter, box, bar, txt, wrap } from '../gfx';
import { press } from '../input';
import { SFX } from '../sfx';
import { A, AREA_NAME, type Area } from '../governanca';
import { DECISIONS, isLocked, type DecisionSpec } from '../decisoes';
import { Layer, cursor } from './academyUi';
import { skyline } from './Title';

const fmt = (v: number) => (v > 0 ? '+' : '') + v;

export class Decision extends Phaser.Scene {
  spec!: DecisionSpec;
  cur = 0;
  leaving = false;
  layer!: Layer;
  names: Phaser.GameObjects.Text[] = [];
  arrow!: Phaser.GameObjects.Text;
  res!: Phaser.GameObjects.Graphics;
  resT: Phaser.GameObjects.Text[] = [];
  constructor() { super('Decision'); }

  init(data: { key?: string }) {
    this.spec = DECISIONS[data.key ?? 'fase1-dominio']();
    this.cur = 0; this.leaving = false;
  }

  create() {
    pixelCam(this).fadeIn(400, 0, 0, 0);
    skyline(this);
    this.add.rectangle(160, 120, 320, 240, 0x14162a, 0.7);
    const g = this.add.graphics(), r = painter(g);
    box(r, 4, 4, 312, 26); box(r, 4, 34, 104, 62); box(r, 4, 100, 104, 136); box(r, 112, 34, 204, 202);
    txt(this, this.spec.title, 160, 13, C.y, 'center');
    this.names = this.spec.options.map((d, i) => txt(this, d.name, 22, 44 + i * 16, isLocked(d) ? C.gr : C.w));
    this.arrow = cursor(this, 10, 44);
    txt(this, 'RECURSOS', 56, 106, C.l, 'center');
    this.res = this.add.graphics();
    this.layer = new Layer(this);
    this.refresh();
  }

  /** recursos hoje e como ficam com a opção selecionada */
  drawResources() {
    const opt = this.spec.options[this.cur], d = isLocked(opt) ? {} : opt.effects;
    this.res.clear(); this.resT.forEach(t => t.destroy()); this.resT = [];
    const r = painter(this.res);
    const rows: [string, number, number][] = [
      ['Orçamento', A.orcamento, d.orcamento ?? 0], ['Capital', A.capital, d.capital ?? 0],
      ...(Object.keys(A.confianca) as Area[]).map(k => [AREA_NAME[k], A.confianca[k], d.confianca?.[k] ?? 0] as [string, number, number]),
    ];
    rows.forEach(([k, v, dv], i) => {
      const y = 116 + i * 14;   // 8 linhas (2 recursos + 6 áreas) cabem na caixa
      this.resT.push(txt(this, k, 10, y, C.w));
      if (dv) this.resT.push(txt(this, fmt(dv), 102, y + 8, dv > 0 ? C.lg : C.o, 'right'));   // na linha da barra
      bar(r, 10, y + 9, 56, Math.max(0, Math.min(100, v + dv)) / 100, dv > 0 ? C.lg : dv < 0 ? C.o : C.lb);
    });
  }

  refresh() {
    this.arrow.setY(44 + this.cur * 16);
    this.names.forEach((t, i) => t.setColor(i === this.cur ? C.y : isLocked(this.spec.options[i]) ? C.gr : C.w));
    const d = this.spec.options[this.cur];
    this.layer.clear();
    let y = 42;
    const block = (label: string, text: string, col: string) => {
      this.layer.text(label, 120, y, col); y += 11;
      wrap(text, 192).forEach(ln => { this.layer.slide(ln, 120, y); y += 10; });
      y += 7;
    };
    block('GANHA', d.gain, C.lg); block('CUSTA', d.cost, C.o); block('MAIS TARDE', d.later, C.cy);
    if (isLocked(d)) block('INDISPONÍVEL', d.lockedText ?? 'Sem orçamento.', C.r);
    else this.layer.text('ENTER: decidir', 214, 222, C.lg, 'center');
    this.drawResources();
  }

  update() {
    if (this.leaving) return;
    const n = this.spec.options.length;
    if (press('up')) { this.cur = (this.cur + n - 1) % n; SFX.blip(); this.refresh(); }
    if (press('down')) { this.cur = (this.cur + 1) % n; SFX.blip(); this.refresh(); }
    if (!press('ok')) return;
    const opt = this.spec.options[this.cur];
    if (isLocked(opt)) { SFX.bad(); this.cameras.main.shake(150, 0.006); return; }
    this.leaving = true; SFX.ok();
    this.spec.apply(opt);
    this.cameras.main.flash(200, 255, 255, 255);
    const { scene, data } = this.spec.next;
    this.time.delayedCall(250, () => {
      this.cameras.main.fadeOut(400, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(scene, data));
    });
  }
}
