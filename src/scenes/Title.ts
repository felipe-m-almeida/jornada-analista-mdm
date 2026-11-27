import Phaser from 'phaser';
import { C, hex } from '../palette';
import { W, pixelCam, painter, box, txt, charWalk, charTex, pixelTex } from '../gfx';
import { press } from '../input';
import { SFX } from '../sfx';
import { CHAPTERS } from '../data/chapters';
import { AVATARS } from '../data/avatars';

/** cidade industrial ao fundo, com chaminés soltando fumaça (título, escolha de avatar e fim) */
export function skyline(scene: Phaser.Scene) {
  const g = scene.add.graphics(), rect = painter(g);
  // céu em faixas, do azul-noite ao roxo do horizonte
  const sky = ['#0b0d1c', '#0f1226', '#141830', '#1a1c3a', '#211f42', '#2a2448', '#35294f'];
  sky.forEach((c, i) => rect(0, i * 25, W, 25, c));
  rect(0, 175, W, 65, '#35294f');
  // lua
  g.fillStyle(0xfff0c0, 0.12).fillCircle(268, 38, 22);
  g.fillStyle(0xfff0c0, 1).fillCircle(268, 38, 11);
  g.fillStyle(0xe8d8a8, 1).fillCircle(264, 35, 3).fillCircle(271, 42, 2);
  // estrelas
  for (let i = 0; i < 40; i++) rect((i * 97) % W, (i * 53) % 110, 1, 1, i % 3 ? C.gr : C.l);
  rect(0, 170, W, 70, C.dg);
  const blocks = [[20, 120, 50, 50], [80, 140, 70, 30], [160, 110, 40, 60], [210, 135, 90, 35]];
  blocks.forEach(([x, y, w, h]) => rect(x, y, w, h + 50, C.k));
  const chimneys = [[34, 92], [178, 82], [250, 108]];
  chimneys.forEach(([x, y]) => rect(x, y, 10, 60, C.k));
  // janelas que acendem e apagam
  const wins = scene.add.graphics(), wr = painter(wins);
  const spots: [number, number][] = [];
  blocks.forEach(([x, y, w]) => { for (let i = x + 6; i < x + w - 6; i += 10) for (let j = y + 8; j < 168; j += 12) spots.push([i, j]); });
  scene.time.addEvent({ loop: true, delay: 400, callback: () => {
    wins.clear();
    spots.forEach(([x, y], i) => { if ((i * 7 + Math.floor(scene.time.now / 1600) * 3) % 5 < 2) wr(x, y, 4, 5, i % 4 ? C.y : C.o); });
  } });
  // fumaça
  pixelTex(scene);
  chimneys.forEach(([x, y]) => scene.add.particles(x + 5, y - 2, 'px', {
    speedX: { min: 4, max: 12 }, speedY: { min: -18, max: -10 }, lifespan: 2600, frequency: 220,
    scale: { start: 2, end: 6 }, alpha: { start: 0.55, end: 0 }, tint: hex(C.gr),
  }));
  return g;
}

export class Title extends Phaser.Scene {
  cur = 0;
  leaving = false;
  items: Phaser.GameObjects.Text[] = [];
  cursor!: Phaser.GameObjects.Text;
  constructor() { super('Title'); }

  create() {
    this.leaving = false;
    pixelCam(this).fadeIn(400, 0, 0, 0);
    skyline(this);
    // avatares desfilando na calçada
    AVATARS.forEach((a, i) => {
      const s = this.add.sprite(-30 - i * 60, 187, charTex(this, a.char, 'side')).setOrigin(0.5, 1);
      s.play(charWalk(this, a.char, 'side'));
      this.tweens.add({ targets: s, x: W + 30, duration: 9000, delay: i * 1400, repeat: -1, repeatDelay: 1200 });
    });
    const lights = this.add.graphics(), lr = painter(lights);
    this.time.addEvent({ loop: true, delay: 530, callback: () => {
      lights.clear(); const f = Math.floor(this.time.now / 530);
      for (let i = 0; i < 18; i++) lr(30 + i * 16, 190, 6, 3, (i + f) % 3 ? C.y : C.o);
    } });

    const t1 = txt(this, 'JORNADA DO', 160, 26, C.l, 'center').setAlpha(0);
    const t2 = txt(this, 'ANALISTA', 160, -40, C.y, 'center', 16);
    const t3 = txt(this, 'DE MDM', 160, -20, C.y, 'center', 16);
    this.tweens.add({ targets: t1, alpha: 1, duration: 500 });
    this.tweens.add({ targets: t2, y: 42, duration: 700, delay: 150, ease: 'Bounce.Out' });
    this.tweens.add({ targets: t3, y: 64, duration: 700, delay: 350, ease: 'Bounce.Out' });
    this.tweens.add({ targets: [t2, t3], scaleY: 1.08, duration: 900, yoyo: true, repeat: -1, delay: 1200, ease: 'Sine.InOut' });

    const menu = this.add.container(0, 60).setAlpha(0);
    const g = this.add.graphics(); box(painter(g), 8, 92, 304, 52); menu.add(g);
    this.items = CHAPTERS.map((ch, i) => txt(this, `Cap. ${i + 1}: ${ch.title}`, 28, 102 + i * 18));
    this.cursor = txt(this, '>', 16, 102, C.y);
    menu.add([...this.items, this.cursor]);
    this.tweens.add({ targets: menu, y: 0, alpha: 1, duration: 500, delay: 700, ease: 'Back.Out' });
    this.tweens.add({ targets: this.cursor, x: 19, duration: 350, yoyo: true, repeat: -1 });

    const go = txt(this, 'ENTER para começar', 160, 206, C.lg, 'center');
    this.tweens.add({ targets: go, alpha: 0.15, duration: 500, yoyo: true, repeat: -1 });
    txt(this, 'Um RPG sobre gestão de dados mestres', 160, 224, C.l, 'center');
    this.refresh();
  }

  refresh() {
    this.items.forEach((t, i) => t.setColor(i === this.cur ? C.y : C.w));
    this.cursor.y = 102 + this.cur * 18;
  }

  update() {
    if (this.leaving) return;
    const n = CHAPTERS.length;
    if (press('up')) { this.cur = (this.cur + n - 1) % n; SFX.blip(); this.refresh(); }
    if (press('down')) { this.cur = (this.cur + 1) % n; SFX.blip(); this.refresh(); }
    if (press('ok')) {
      SFX.ok(); this.leaving = true;
      this.cameras.main.fadeOut(250, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('AvatarSelect', { chapter: this.cur }));
    }
  }
}
