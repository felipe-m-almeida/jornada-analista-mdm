import Phaser from 'phaser';
import { C, hex } from '../palette';
import { W, pixelCam, painter, box, txt, charWalk, charTex, pixelTex } from '../gfx';
import { press, type Action } from '../input';
import { SFX } from '../sfx';
import { CHAPTERS } from '../data/chapters';
import { FASE1 } from '../data/fase1Mapa';
import { FASE2 } from '../data/fase2Mapa';
import { FASE3 } from '../data/fase3Mapa';
import { isDone, unlocked } from '../progresso';

/** módulos da tela inicial e as fases de cada um (chapter < 0 = fase da Governança) */
interface Module { name: [string, string]; desc: string; color: string; items: { label: string; chapter: number }[] }
export const MODULES: Module[] = [
  { name: ['ANÁLISE DE', 'CADASTRO'], desc: 'Corrigir os dados na prática', color: C.y,
    items: CHAPTERS.map((ch, i) => ({ label: `Fase ${i + 1}: ${ch.title}`, chapter: i })) },
  { name: ['GOVERNANÇA DE', 'CADASTRO'], desc: 'Decidir e convencer a diretoria', color: C.cy,
    items: [{ label: `Fase 1: ${FASE1.title}`, chapter: -1 }, { label: `Fase 2: ${FASE2.title}`, chapter: -2 },
            { label: `Fase 3: ${FASE3.title}`, chapter: -3 }] },
];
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
  mod = -1;          // -1: escolhendo o módulo; senão, índice do módulo aberto
  cur = 0;
  leaving = false;
  menu!: Phaser.GameObjects.Container;
  help!: Phaser.GameObjects.Text;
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

    this.menu = this.add.container(0, 60).setAlpha(0);
    this.tweens.add({ targets: this.menu, y: 0, alpha: 1, duration: 500, delay: 700, ease: 'Back.Out' });
    this.help = txt(this, '', 160, 206, C.lg, 'center');
    this.tweens.add({ targets: this.help, alpha: 0.15, duration: 500, yoyo: true, repeat: -1 });
    this.mod = -1; this.cur = 0;
    this.build();
    txt(this, 'Um RPG sobre gestão de dados mestres', 160, 224, C.l, 'center');
  }

  /** desenha os dois botões de módulo, ou a lista de fases do módulo aberto */
  build() {
    this.menu.removeAll(true);
    const g = this.add.graphics(), r = painter(g);
    this.menu.add(g);
    if (this.mod < 0) {
      MODULES.forEach((m, i) => {
        const x = 8 + i * 156, on = i === this.cur;
        if (on) r(x - 2, 90, 152, 56, m.color);
        box(r, x, 92, 148, 52);
        const ts = m.name.map((n, j) => txt(this, n, x + 74, 104 + j * 14, on ? m.color : C.w, 'center'));
        this.menu.add(ts);
        if (on) this.tweens.add({ targets: ts, y: '-=2', duration: 300, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      });
      r(8, 148, 304, 16, 'rgba(20,22,42,.85)');
      this.menu.add(txt(this, MODULES[this.cur].desc, 160, 152, MODULES[this.cur].color, 'center'));
      this.help.setText('ENTER para escolher');
      return;
    }
    const m = MODULES[this.mod];
    box(r, 8, 92, 304, 30 + m.items.length * 18);
    this.menu.add(txt(this, m.name.join(' '), 160, 100, m.color, 'center'));
    m.items.forEach((it, i) => {
      const y = 118 + i * 18, open = this.isOpen(i);
      this.menu.add(txt(this, it.label, 28, y, !open ? C.gr : i === this.cur ? C.y : isDone(it.chapter) ? C.lg : C.w));
      if (!open) {   // cadeado
        r(299, y + 4, 7, 5, C.gr); r(300, y + 1, 1, 3, C.gr); r(304, y + 1, 1, 3, C.gr); r(300, y, 5, 1, C.gr);
        r(302, y + 6, 1, 2, C.dg);
      }
    });
    const cursor = txt(this, '>', 16, 118 + this.cur * 18, C.y);
    this.tweens.add({ targets: cursor, x: 19, duration: 350, yoyo: true, repeat: -1 });
    this.menu.add(cursor);
    this.help.setText(this.isOpen(this.cur) ? 'ENTER começar   X voltar' : 'Conclua a fase anterior para liberar');
  }

  /** a fase i do módulo aberto está liberada? */
  isOpen(i: number) { return unlocked(MODULES[this.mod].items.map(it => it.chapter), i); }

  update() {
    if (this.leaving) return;
    const n = this.mod < 0 ? MODULES.length : MODULES[this.mod].items.length;
    const prev: Action[] = this.mod < 0 ? ['up', 'left'] : ['up'], next: Action[] = this.mod < 0 ? ['down', 'right'] : ['down'];
    if (prev.some(press)) { this.cur = (this.cur + n - 1) % n; SFX.blip(); this.build(); }
    if (next.some(press)) { this.cur = (this.cur + 1) % n; SFX.blip(); this.build(); }
    if (press('back') && this.mod >= 0) { this.cur = this.mod; this.mod = -1; SFX.blip(); return this.build(); }
    if (!press('ok')) return;
    if (this.mod < 0) { this.mod = this.cur; this.cur = 0; SFX.ok(); return this.build(); }
    if (!this.isOpen(this.cur)) { SFX.bad(); this.cameras.main.shake(150, 0.006); return; }
    const chapter = MODULES[this.mod].items[this.cur].chapter;
    SFX.ok(); this.leaving = true;
    this.cameras.main.fadeOut(250, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('AvatarSelect', { chapter }));
  }
}
