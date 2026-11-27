import Phaser from 'phaser';
import { C, hex } from '../palette';
import { pixelCam, painter, box, txt, wrap } from '../gfx';
import { press } from '../input';
import { SFX } from '../sfx';
import { G, run, need } from '../state';
import { ENEMIES, type EnemyDef } from '../data/enemies';
import type { Page } from '../data/types';
import type { WakeData } from './World';

export class Quiz extends Phaser.Scene {
  d!: EnemyDef;
  order: number[] = [];
  cur = 0;
  done = false;
  opts: Phaser.GameObjects.Text[][] = [];
  hl!: Phaser.GameObjects.Graphics;
  cursor!: Phaser.GameObjects.Text;
  constructor() { super('Quiz'); }

  init(data: { enemy: string; order: number[] }) {
    this.d = ENEMIES[data.enemy]; this.order = data.order; this.cur = 0; this.done = false;
  }

  create() {
    pixelCam(this).fadeIn(250, 0, 0, 0);
    const g = this.add.graphics(), r = painter(g);
    r(0, 0, 320, 240, C.k);
    box(r, 8, 8, 304, 224);
    this.hl = this.add.graphics();
    const title = txt(this, 'PERGUNTA DO ANALISTA', 160, 18, C.y, 'center').setScale(0);
    this.tweens.add({ targets: title, scale: 1, duration: 300, ease: 'Back.Out' });
    const qz = this.d.quiz;
    wrap(qz.q, 280).forEach((ln, i) => {
      const t = txt(this, ln, 20, 40 + i * 13).setAlpha(0);
      this.tweens.add({ targets: t, alpha: 1, duration: 250, delay: 150 + i * 80 });
    });
    this.opts = this.order.map((oi, i) => {
      const y = 84 + i * 40;
      return wrap(`${'ABC'[i]}) ${qz.opts[oi]}`, 262).map((ln, j) => {
        const t = txt(this, ln, 352, y + j * 13);
        this.tweens.add({ targets: t, x: 32, duration: 350, delay: 350 + i * 120, ease: 'Back.Out' });
        return t;
      });
    });
    this.cursor = txt(this, '>', 18, 84, C.y);
    this.tweens.add({ targets: this.cursor, x: 21, duration: 300, yoyo: true, repeat: -1 });
    txt(this, 'ENTER: responder', 160, 212, C.l, 'center');
    this.refresh();
  }

  refresh() {
    this.opts.forEach((lines, i) => lines.forEach(t => t.setColor(i === this.cur ? C.y : C.w)));
    this.cursor.y = 84 + this.cur * 40;
  }

  mark(i: number, color: string) {
    const y = 84 + i * 40 - 4, h = this.opts[i].length * 13 + 6, r = painter(this.hl);
    r(14, y, 292, h, color);
  }

  update() {
    if (this.done) return;
    const qz = this.d.quiz, n = qz.opts.length;
    if (press('up')) { this.cur = (this.cur + n - 1) % n; SFX.blip(); this.refresh(); }
    if (press('down')) { this.cur = (this.cur + 1) % n; SFX.blip(); this.refresh(); }
    if (!press('ok')) return;
    this.done = true;
    const right = this.order[this.cur] === qz.a, d = this.d;
    const rightIdx = this.order.indexOf(qz.a);
    this.cursor.setVisible(false);
    this.hl.setAlpha(0.35);
    if (right) {
      G.quizOk++; SFX.win();
      this.mark(this.cur, C.g);
      this.add.particles(160, 60, 'px', {
        speed: { min: 60, max: 160 }, angle: { min: 200, max: 340 }, gravityY: 180, lifespan: 1400, emitting: false,
        tint: [hex(C.y), hex(C.lg), hex(C.cy), hex(C.o), hex(C.w)], scale: { start: 1.6, end: 0.4 },
      }).explode(60);
      this.opts[this.cur].forEach(t => this.tweens.add({ targets: t, scale: 1.05, duration: 120, yoyo: true, repeat: 2 }));
    } else {
      SFX.bad();
      this.mark(this.cur, C.r); this.mark(rightIdx, C.g);
      this.cameras.main.shake(250, 0.01);
    }
    G.quality = Math.min(100, G.quality + 15);
    G.lessons.push({ title: d.name, text: qz.lesson });
    const pages: Page[] = [right ? `Correto! Qualidade dos dados: ${G.quality}%.` : `Quase! A resposta certa é: "${qz.opts[qz.a]}". Qualidade dos dados: ${G.quality}%.`,
                           ...qz.lesson.map(t => ({ who: 'Lição de MDM', text: t }))];
    if (!d.boss) {
      if (G.wins === need()) pages.push({ who: 'Rádio', text: run.ch.radio });
      else pages.push('Lição guardada no caderno (tecla C).');
    }
    this.time.delayedCall(1300, () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.stop();
        this.scene.wake('World', { kind: 'quiz', pages, boss: !!d.boss } satisfies WakeData);
      });
    });
  }
}
