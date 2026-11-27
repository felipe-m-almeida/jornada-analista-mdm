import Phaser from 'phaser';
import { C, hex } from '../palette';
import { W, H, T, pixelCam, painter, box, bar, txt, tex, charTex, wrap, approach, vignetteTex } from '../gfx';
import { drawStatic } from '../tiles';
import { press } from '../input';
import { SFX } from '../sfx';
import { G, run, shuffle } from '../state';
import { SKILLS } from '../data/skills';
import { PAL } from '../sprites';
import type { Ent } from '../data/types';
import { Battle, MENU, type Hooks, type Msg } from '../battle';
import { avatar } from '../avatar';
import type { WakeData } from './World';

export class BattleScene extends Phaser.Scene {
  B!: Battle;
  menu: 'main' | 'skills' = 'main';
  cur = 0; scur = 0;
  chars = 0;
  current?: Msg & { lines?: string[]; started?: boolean };
  leaving = false;
  frame = 0;
  shownEnemy = 0; shownPlayer = 0;

  bg!: Phaser.GameObjects.Graphics;
  ui!: Phaser.GameObjects.Graphics;
  bars!: Phaser.GameObjects.Graphics;
  fxG!: Phaser.GameObjects.Graphics;
  enemy!: Phaser.GameObjects.Image;
  enemyShadow!: Phaser.GameObjects.Ellipse;
  hero!: Phaser.GameObjects.Image;
  shieldFx?: Phaser.GameObjects.Ellipse;
  msg!: Phaser.GameObjects.Text;
  status!: Phaser.GameObjects.Text;
  playerTag!: Phaser.GameObjects.Text;
  playerHp!: Phaser.GameObjects.Text;
  menuTexts: Phaser.GameObjects.Text[] = [];
  skillTexts: Phaser.GameObjects.Text[] = [];
  skillDesc!: Phaser.GameObjects.Text;
  arrows: Phaser.GameObjects.Text[] = [];
  cursor!: Phaser.GameObjects.Text;
  hubT = 0;   // 0 = espaguete, 1 = hub

  constructor() { super('Battle'); }

  init(data: { ent: Ent }) {
    this.B = new Battle(data.ent, this.hooks());
    this.menu = 'main'; this.cur = 0; this.scur = 0; this.chars = 0; this.current = undefined;
    this.leaving = false; this.frame = 0; this.hubT = 0;
    this.shownEnemy = this.B.max; this.shownPlayer = G.shownHp;
  }

  create() {
    pixelCam(this).fadeIn(250, 0, 0, 0);
    const d = this.B.d, sc = d.boss ? 5 : 4;
    this.backdrop();
    this.bg = this.add.graphics();
    this.fxG = this.add.graphics().setDepth(4);
    const floorY = d.boss ? 118 : 108;
    this.enemyShadow = this.add.ellipse(160, floorY + 3, 16 * sc - 8, 8, 0x14162a).setDepth(1);
    const bottom = (d.boss ? 38 : 44) + 16 * sc;
    this.enemy = this.add.image(W + 80, bottom, tex(this, d.spr, d.pal)).setOrigin(0.5, 1).setScale(sc).setDepth(5);
    this.tweens.add({ targets: this.enemy, x: 160, duration: 450, ease: 'Back.Out', onComplete: () => {
      this.tweens.add({ targets: this.enemy, y: bottom - 3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    } });
    if (this.B.shield) {
      this.shieldFx = this.add.ellipse(160, bottom - 8 * sc, 16 * sc + 26, 16 * sc + 18).setStrokeStyle(2, hex(C.y)).setDepth(6);
      this.shieldFx.setFillStyle(hex(C.y), 0.12);
      this.tweens.add({ targets: this.shieldFx, alpha: 0.45, scaleX: 1.04, scaleY: 1.04, duration: 500, yoyo: true, repeat: -1 });
    }
    const a = avatar();
    this.hero = this.add.image(-60, 156, charTex(this, a.char, 'up')).setOrigin(0, 1).setScale(3).setDepth(5);
    this.tweens.add({ targets: this.hero, x: 26, duration: 450, ease: 'Back.Out' });
    this.tweens.add({ targets: this.hero, y: 154, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: 500 });

    this.ui = this.add.graphics().setDepth(10);
    const r = painter(this.ui);
    box(r, 6, 6, 200, 30); box(r, 190, 122, 126, 34); box(r, 4, 160, 312, 76);
    this.bars = this.add.graphics().setDepth(10);
    txt(this, d.name, 12, 11).setDepth(11);
    this.status = txt(this, '', 10, 42, C.y).setLineSpacing(4).setDepth(11);
    this.playerTag = txt(this, `${a.tag} Nv${G.lvl}`, 196, 128).setDepth(11);
    this.playerHp = txt(this, '', 262, 140).setDepth(11);
    this.msg = txt(this, '', 12, 168).setLineSpacing(5).setDepth(11);
    this.menuTexts = MENU.map((_, i) => txt(this, '', i % 2 ? 248 : 150, i < 2 ? 178 : 204).setDepth(11));
    this.menuTexts.push(txt(this, 'O que fazer?', 12, 168, C.l).setDepth(11));
    this.skillTexts = [0, 1, 2, 3, 4].map(j => txt(this, '', 22, 168 + j * 13).setDepth(11));
    this.skillDesc = txt(this, '', 160, 168, C.l).setLineSpacing(5).setDepth(11);
    this.arrows = [txt(this, '^', 140, 166, C.l).setDepth(11), txt(this, 'v', 140, 222, C.l).setDepth(11)];
    this.cursor = txt(this, '>', 0, 0, C.y).setDepth(11);
    this.tweens.add({ targets: this.cursor, alpha: 0.3, duration: 300, yoyo: true, repeat: -1 });
    SFX.ok();
  }

  /** o fundo é o próprio lugar da luta: o mapa ampliado em volta do inimigo, escurecido */
  backdrop() {
    const e = this.B.e, g = this.add.graphics();
    drawStatic(painter(g), run.ch, run.map);
    const z = 2, cx = (e.x * T + 8) * z, cy = (e.y * T + 8) * z;
    this.add.container(160 - cx, 64 - cy, [g]).setScale(z);
    const r = painter(this.add.graphics());
    r(0, 0, W, H, 'rgba(20,22,42,.55)');
    for (let i = 0; i < 8; i++) r(0, 100 + i * 8, W, 8, `rgba(20,22,42,${0.1 + i * 0.1})`);
    // plataformas de luz sob o inimigo e o analista
    const plat = this.add.graphics();
    plat.fillStyle(0xa7b8d0, 0.18).fillEllipse(160, this.B.d.boss ? 122 : 112, 120, 22);
    plat.fillStyle(0xa7b8d0, 0.16).fillEllipse(50, 152, 80, 14);
    this.add.image(0, 0, vignetteTex(this)).setOrigin(0, 0).setDepth(9);
    this.add.particles(0, 0, 'px', {
      x: { min: 0, max: W }, y: { min: 0, max: 150 }, lifespan: 5000, frequency: 200,
      speedY: { min: -6, max: -2 }, scale: 0.5, tint: 0xfff0c0,
      alpha: { onEmit: () => 0, onUpdate: (_p: unknown, _k: string, t: number) => Math.sin(t * Math.PI) * 0.4 },
    }).setDepth(3);
  }

  // ---------------------------------------------------------------- efeitos
  float(text: string, x: number, y: number, color: string, size = 8) {
    const t = txt(this, text, x, y, color, 'center', size).setDepth(20).setScale(0.5);
    this.tweens.add({ targets: t, scale: 1, duration: 150, ease: 'Back.Out' });
    this.tweens.add({ targets: t, y: y - 22, alpha: 0, duration: 900, delay: 300, ease: 'Quad.In', onComplete: () => t.destroy() });
  }
  burst(x: number, y: number, colors: string[], n: number, speed = 90, life = 600) {
    this.add.particles(x, y, 'px', {
      speed: { min: speed * 0.3, max: speed }, lifespan: life, emitting: false, gravityY: 60,
      tint: colors.map(hex), scale: { start: 1.5, end: 0 },
    }).setDepth(15).explode(n);
  }
  flashEnemy(times = 3) {
    let k = 0;
    this.time.addEvent({ repeat: times * 2 - 1, delay: 60, callback: () => {
      if (k++ % 2 === 0) this.enemy.setTintFill(0xffffff); else this.enemy.clearTint();
    } });
  }
  enemyCenter() { return { x: this.enemy.x, y: this.enemy.y - this.enemy.displayHeight / 2 }; }

  hooks(): Hooks {
    return {
      enemyHit: (big, dmg) => {
        const c = this.enemyCenter();
        this.flashEnemy();
        this.tweens.add({ targets: this.enemy, x: 166, duration: 50, yoyo: true, repeat: 2 });
        this.float(`-${dmg}`, c.x + 30, c.y - 10, big ? C.y : C.w, big ? 16 : 8);
        if (big) { SFX.super(); this.cameras.main.shake(180, 0.006); this.burst(c.x, c.y, [C.y, C.w, C.lg], 26, 120); }
        else { SFX.hit(); this.burst(c.x, c.y, [C.w, C.l], 8, 60, 350); }
      },
      enemyHeal: (n) => {
        const c = this.enemyCenter();
        SFX.bad(); this.enemy.setTint(hex(C.lg));
        this.time.delayedCall(250, () => this.enemy.clearTint());
        this.float(`+${n}`, c.x + 30, c.y - 10, C.lg);
      },
      backfire: (n) => {
        const c = this.enemyCenter();
        SFX.bad();
        this.tweens.add({ targets: this.enemy, scaleX: this.enemy.scaleX * 1.15, scaleY: this.enemy.scaleY * 1.15, duration: 160, yoyo: true });
        this.enemy.setTint(hex(C.r)); this.time.delayedCall(300, () => this.enemy.clearTint());
        this.float(`+${n}`, c.x + 30, c.y - 10, C.r, 16);
      },
      playerHurt: (dmg) => {
        // o inimigo avança contra o analista antes do golpe
        if (!this.B.over || G.hp <= 0) this.tweens.add({ targets: this.enemy, x: 130, scaleX: this.enemy.scaleX * 1.08, duration: 90, yoyo: true, ease: 'Quad.In' });
        SFX.hurt();
        this.cameras.main.shake(220, 0.01);
        this.cameras.main.flash(160, 177, 62, 83);
        this.tweens.add({ targets: this.hero, alpha: 0.2, duration: 60, yoyo: true, repeat: 3 });
        this.float(`-${dmg}`, 300, 112, C.r);
      },
      playerHeal: (n) => {
        SFX.learn();
        this.float(`+${n}`, 300, 112, C.lg);
        this.burst(50, 130, [C.lg, C.g, C.w], 14, 50, 700);
      },
      shieldDown: () => {
        if (!this.shieldFx) return;
        const s = this.shieldFx; this.shieldFx = undefined;
        this.burst(s.x, s.y, [C.y, C.o, C.w], 40, 150, 800);
        this.tweens.add({ targets: s, scaleX: 1.6, scaleY: 1.6, alpha: 0, duration: 300, onComplete: () => s.destroy() });
      },
      linksCut: () => { this.tweens.add({ targets: this, hubT: 1, duration: 700, ease: 'Quad.Out' }); },
      diagnosed: () => {
        SFX.learn();
        const c = this.enemyCenter();
        this.burst(c.x, c.y, [C.lg, C.cy], 20, 70, 800);
        this.enemy.setTint(hex(C.cy)); this.time.delayedCall(300, () => this.enemy.clearTint());
      },
      enemyDefeated: () => {
        SFX.win();
        const c = this.enemyCenter(), colors = Object.values(PAL[this.B.d.pal]).filter(x => x !== C.k);
        this.tweens.killTweensOf(this.enemy);
        this.flashEnemy(4);
        this.time.delayedCall(480, () => {
          this.burst(c.x, c.y, colors, 70, 140, 1000);
          this.tweens.add({ targets: this.enemy, alpha: 0, scaleX: this.enemy.scaleX * 1.3, scaleY: 0.2, duration: 350 });
          this.tweens.add({ targets: this.enemyShadow, alpha: 0, duration: 350 });
        });
      },
      levelUp: () => {
        SFX.learn();
        this.playerTag.setText(`${avatar().tag} Nv${G.lvl}`);
        this.float(`NÍVEL ${G.lvl}!`, 160, 100, C.y, 16);
        this.add.particles(50, 150, 'px', {
          x: { min: -20, max: 20 }, speedY: { min: -70, max: -30 }, lifespan: 900, quantity: 2, frequency: 30, duration: 600,
          tint: [hex(C.y), hex(C.o), hex(C.w)], scale: { start: 1.3, end: 0 },
        }).setDepth(15);
      },
      toQuiz: () => this.leave(() => this.scene.start('Quiz', { enemy: this.B.e.enemy, order: shuffle(this.B.d.quiz.opts.map((_, i) => i)) })),
      toDefeat: () => this.leave(() => { this.scene.stop(); this.scene.wake('World', { kind: 'defeat' } satisfies WakeData); }, 700),
      retreat: () => this.leave(() => { this.scene.stop(); this.scene.wake('World', { kind: 'retreat' } satisfies WakeData); }),
    };
  }

  leave(go: () => void, ms = 300) {
    this.leaving = true;
    this.cameras.main.fadeOut(ms, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', go);
  }

  // ---------------------------------------------------------------- quadro a quadro
  update() {
    this.frame++;
    this.drawBg();
    this.drawStatus();
    this.shownEnemy = approach(this.shownEnemy, this.B.shown, 0.6);
    this.shownPlayer = approach(this.shownPlayer, G.shownHp, 0.6);
    this.drawBars();
    if (this.leaving) return;

    const B = this.B;
    if (!this.current && B.queue.length) {
      this.current = B.queue.shift();
      this.chars = 0;
      const m = this.current!;
      m.lines = m.text ? wrap(m.text, 292) : undefined;
      if (m.fx) m.fx();
      if (this.leaving) return;
      if (!m.text) { this.current = undefined; return; }
    }
    const m = this.current;
    if (m && m.lines) {
      const total = m.lines.join('').length;
      if (this.chars < total) { this.chars = Math.min(total, this.chars + 2); if (this.chars % 6 === 0) SFX.type(); }
      let left = this.chars;
      this.msg.setText(m.lines.map(ln => { const s = ln.slice(0, Math.max(0, left)); left -= ln.length; return s; }).join('\n'));
      this.showMenu(false);
      if (press('ok') || press('back')) {
        if (this.chars < total) this.chars = total;
        else { this.current = undefined; this.msg.setText(''); SFX.blip(); }
      }
      return;
    }
    if (B.over) return;
    this.showMenu(true);
    if (this.menu === 'main') {
      if (press('up') || press('down')) { this.cur ^= 2; SFX.blip(); }
      if (press('left') || press('right')) { this.cur ^= 1; SFX.blip(); }
      if (press('ok')) {
        SFX.ok();
        if (this.cur === 0) { this.menu = 'skills'; this.scur = Math.min(this.scur, G.skills.length - 1); }
        else B.menuAction(this.cur);
      }
    } else {
      const n = G.skills.length;
      if (press('up')) { this.scur = (this.scur + n - 1) % n; SFX.blip(); }
      if (press('down')) { this.scur = (this.scur + 1) % n; SFX.blip(); }
      if (press('back')) { this.menu = 'main'; SFX.blip(); }
      if (press('ok')) { this.menu = 'main'; SFX.ok(); this.heroLunge(); B.useSkill(G.skills[this.scur]); }
    }
    this.showMenu(!this.current && !B.queue.length);
  }

  heroLunge() {
    this.tweens.add({ targets: this.hero, x: 60, duration: 120, yoyo: true, ease: 'Quad.Out' });
  }

  showMenu(on: boolean) {
    const main = on && this.menu === 'main', skills = on && this.menu === 'skills';
    this.menuTexts.forEach(t => t.setVisible(main));
    this.skillTexts.forEach(t => t.setVisible(skills));
    this.skillDesc.setVisible(skills);
    this.cursor.setVisible(on);
    this.arrows.forEach(a => a.setVisible(false));
    if (main) {
      MENU.forEach((label, i) => {
        const sel = this.cur === i;
        this.menuTexts[i].setText(i === 1 ? `CAFÉ x${G.coffee}` : label).setColor(sel ? C.y : C.w);
      });
      this.cursor.setPosition((this.cur % 2 ? 248 : 150) - 10, this.cur < 2 ? 178 : 204);
    }
    if (skills) {
      // lista com rolagem: mostra 5 habilidades por vez
      const n = G.skills.length, off = Math.max(0, Math.min(this.scur - 2, n - 5));
      this.skillTexts.forEach((t, j) => {
        const id = G.skills[off + j];
        t.setText(id ? SKILLS[id].name.toUpperCase() : '').setColor(off + j === this.scur ? C.y : C.w);
      });
      this.cursor.setPosition(12, 168 + (this.scur - off) * 13);
      this.arrows[0].setVisible(off > 0); this.arrows[1].setVisible(off + 5 < n);
      this.skillDesc.setText(wrap(SKILLS[G.skills[this.scur]].desc, 150).join('\n'));
    }
  }

  drawBg() {
    const g = this.bg, r = painter(g), off = (this.frame / 4) % 16;
    g.clear();
    for (let x = -16; x < W; x += 16) r(x + off, 0, 1, 160, 'rgba(120,140,200,.05)');
    for (let y = 0; y < 160; y += 16) r(0, y + off, W, 1, 'rgba(120,140,200,.05)');
    // espaguete: interfaces ponto a ponto entre 4 sistemas; com o hub, todas passam pelo centro
    const d = this.B.d;
    this.fxG.clear();
    if (d.links) {
      const fr = painter(this.fxG), c = this.enemyCenter();
      const nodes = [[106, 46], [214, 46], [100, 112], [220, 112]];
      const cols = [C.b, C.g, C.o, C.lg];
      const t = this.hubT;
      if (t < 1) {
        this.fxG.lineStyle(1, hex(C.r), 1 - t);
        for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
          const wob = Math.sin(this.frame / 10 + i + j) * 6;
          const [x1, y1] = nodes[i], [x2, y2] = nodes[j];
          this.fxG.beginPath(); this.fxG.moveTo(x1, y1);
          this.fxG.lineTo((x1 + x2) / 2 + wob, (y1 + y2) / 2 - wob); this.fxG.lineTo(x2, y2); this.fxG.strokePath();
        }
      }
      if (t > 0) {
        this.fxG.lineStyle(1, hex(C.lg), t);
        nodes.forEach(([x, y]) => { this.fxG.beginPath(); this.fxG.moveTo(x, y); this.fxG.lineTo(c.x, c.y); this.fxG.strokePath(); });
        // pulso de dados indo do hub para os sistemas
        nodes.forEach(([x, y], i) => {
          const k = ((this.frame / 40) + i / 4) % 1;
          fr(c.x + (x - c.x) * k - 1, c.y + (y - c.y) * k - 1, 3, 3, C.lg);
        });
      }
      nodes.forEach(([x, y], i) => { fr(x - 5, y - 4, 10, 8, C.k); fr(x - 4, y - 3, 8, 6, cols[i]); });
    }
  }

  drawStatus() {
    const B = this.B, d = B.d, blink = (this.frame >> 4) % 2 === 1;
    let s = '', col = C.y;
    if (B.shieldShown) s = blink ? d.shieldLabel ?? 'ESCUDO:\nSEM DONO' : '';
    else if (d.ages) { if (B.merged) { s = 'REVISADO:\nEM DIA'; col = C.lg; } else s = `SEM REVISÃO:\n${B.age} MESES`; }
    else if (d.revive) s = B.revived ? (blink ? 'LEVANTOU\nDE NOVO!' : '') : 'CADASTRO:\nATIVO';
    else if (d.backfireOn) s = 'VISÍVEL\nA TODOS';
    else if (d.links) { if (B.linksShown > 0) s = `INTERFACES\nDIRETAS: ${B.linksShown}`; else { s = 'HUB DE MDM\nATIVO'; col = C.lg; } }
    else if (d.needsDiagnosis) { if (!B.diagShown) s = blink ? 'CAUSA:\n???' : ''; else { s = 'CAUSA:\nCORRIGIDA'; col = C.lg; } }
    this.status.setText(s).setColor(col);
  }

  drawBars() {
    this.bars.clear();
    const r = painter(this.bars);
    bar(r, 12, 24, 188, this.shownEnemy / this.B.max, C.r);
    const f = this.shownPlayer / G.maxHp;
    bar(r, 196, 141, 60, f, f < 0.34 ? C.r : C.g);
    this.playerHp.setText(`${Math.round(this.shownPlayer)}/${G.maxHp}`);
  }
}
