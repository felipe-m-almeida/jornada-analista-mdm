// Debriefing de uma fase da Academy (pela chave em DEBRIEFS): páginas com o que o jogador fez, recursos,
// consequências, conceito e o que vem depois.
import Phaser from 'phaser';
import { C } from '../palette';
import { pixelCam, painter, box, bar, txt, wrap } from '../gfx';
import { press } from '../input';
import { SFX } from '../sfx';
import { newGame } from '../state';
import { DEBRIEFS, type DebriefSpec } from '../debriefs';
import { Layer } from './academyUi';
import { skyline } from './Title';
import { complete, govChapter } from '../progresso';

export class Debrief extends Phaser.Scene {
  spec!: DebriefSpec;
  i = 0;
  ready = false;
  layer!: Layer;
  bars!: Phaser.GameObjects.Graphics;
  head!: Phaser.GameObjects.Text;
  foot!: Phaser.GameObjects.Text;
  constructor() { super('Debrief'); }

  key = 'fase1';
  init(data: { key?: string }) { this.key = data.key ?? 'fase1'; this.spec = DEBRIEFS[this.key](); this.i = 0;
    complete(govChapter(this.key));   // chegar ao debriefing conclui a fase da Governança
  }

  create() {
    pixelCam(this).fadeIn(400, 0, 0, 0);
    skyline(this);
    this.add.rectangle(160, 120, 320, 240, 0x14162a, 0.72);
    const g = this.add.graphics(), r = painter(g);
    box(r, 6, 6, 308, 24); box(r, 6, 34, 308, 200);
    txt(this, this.spec.title, 160, 14, C.y, 'center');
    this.bars = this.add.graphics().setDepth(19);
    this.head = txt(this, '', 160, 42, C.lg, 'center').setDepth(20);
    this.foot = txt(this, '', 160, 220, C.w, 'center').setDepth(20);
    this.tweens.add({ targets: this.foot, alpha: 0.3, duration: 500, yoyo: true, repeat: -1 });
    this.layer = new Layer(this);
    this.show();
  }

  show() {
    const pg = this.spec.pages[this.i], last = this.i === this.spec.pages.length - 1;
    this.layer.clear(); this.bars.clear();
    this.head.setText(pg.title);
    this.ready = false;
    let y = 58, k = 0;
    const r = painter(this.bars);
    for (const ln of pg.lines) {
      if (ln.bar !== undefined) {   // recurso: texto e barra na mesma linha
        this.layer.slide(ln.text, 16, y, ln.color ?? C.w, k++ * 70);
        bar(r, 200, y + 1, 104, ln.bar / 100, ln.bar >= 60 ? C.lg : ln.bar >= 40 ? C.y : C.o);
        y += 19; continue;
      }
      if (ln.cells) {   // linha de tabela: grupo e uma coluna por letra; a coluna A em destaque
        const xs = [16, 136, 180, 224, 268];
        ln.cells.forEach((c, j) => this.layer.slide(c, xs[j], y, j === 1 && ln.color === C.w ? C.y : ln.color ?? C.w, k * 70));
        k++; y += 13; continue;
      }
      for (const s of wrap(ln.text, 288)) { this.layer.slide(s, 16, y, ln.color ?? C.w, k++ * 70); y += 11; }
      y += 4;
    }
    this.foot.setText(last ? this.spec.nextLabel : `ENTER (${this.i + 1}/${this.spec.pages.length})`);
    this.time.delayedCall(200 + k * 70, () => { this.ready = true; });
  }

  update() {
    if (!press('ok') || !this.ready) return;
    SFX.blip();
    if (++this.i < this.spec.pages.length) return this.show();
    this.ready = false;
    const { scene, data } = this.spec.next;
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      if (scene === 'Title') newGame();
      this.scene.start(scene, data);
    });
  }
}
