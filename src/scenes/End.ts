import Phaser from 'phaser';
import { C, hex } from '../palette';
import { pixelCam, txt } from '../gfx';
import { press } from '../input';
import { SFX } from '../sfx';
import { G, run, newGame } from '../state';
import { CHAPTERS } from '../data/chapters';
import { skyline } from './Title';
import { complete } from '../progresso';

export class End extends Phaser.Scene {
  ready = false;
  constructor() { super('End'); }

  create() {
    pixelCam(this).fadeIn(500, 0, 0, 0);
    this.ready = false;
    skyline(this);
    this.add.rectangle(160, 120, 320, 240, 0x14162a, 0.6).setDepth(1);
    const ch = run.ch, chi = run.chi, next = CHAPTERS[chi + 1];
    complete(chi);
    const total = ch.ents.filter(e => e.enemy).length;
    const lines: [string, string][] = [[`FIM DA FASE ${chi + 1}`, C.y], ['', ''], [ch.end[0], C.w], [ch.end[1], C.w], ['', ''],
      [`Qualidade dos dados: ${G.quality}%`, C.lg], [`Acertos no quiz: ${G.quizOk}/${total}`, C.lg], [`Ações em batalha: ${G.turns}`, C.lg], ['', ''],
      next ? [`A seguir: ${next.title}`, C.l] : ['Próxima fase', C.l], next ? ['', ''] : ['(em construção)', C.l]];
    lines.forEach(([s, c], i) => {
      if (!s) return;
      const t = txt(this, s, 160, 30 + i * 14, c, 'center').setDepth(3).setAlpha(0).setScale(i === 0 ? 2 : 1);
      this.tweens.add({ targets: t, alpha: 1, scale: 1, duration: 400, delay: 300 + i * 220, ease: 'Back.Out',
                        onStart: () => SFX.blip() });
    });
    const go = txt(this, next ? 'ENTER para continuar' : 'ENTER para voltar ao início', 160, 214, C.w, 'center').setDepth(3).setAlpha(0);
    this.time.delayedCall(300 + lines.length * 220, () => {
      this.ready = true;
      this.tweens.add({ targets: go, alpha: { from: 1, to: 0.15 }, duration: 500, yoyo: true, repeat: -1 });
    });
    // fogos de artifício
    const colors = [C.y, C.o, C.lg, C.cy, C.r, C.w].map(hex);
    this.time.addEvent({ loop: true, delay: 700, callback: () => {
      const x = Phaser.Math.Between(40, 280), y = Phaser.Math.Between(30, 110);
      this.add.particles(x, y, 'px', {
        speed: { min: 30, max: 80 }, lifespan: 1100, gravityY: 40, emitting: false,
        tint: Phaser.Utils.Array.GetRandom(colors), scale: { start: 1.4, end: 0 }, alpha: { start: 1, end: 0 },
      }).setDepth(2).explode(36);
    } });
  }

  update() {
    if (!this.ready || !press('ok')) return;
    this.ready = false; SFX.ok();
    const next = CHAPTERS[run.chi + 1];
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      if (next) this.scene.start('World', { chapter: run.chi + 1, carry: true });
      else { newGame(); this.scene.start('Title'); }
    });
  }
}
