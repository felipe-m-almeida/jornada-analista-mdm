// Caixa de diálogo com texto digitado, nome de quem fala e retrato do personagem.
import Phaser from 'phaser';
import { C } from './palette';
import { painter, box, txt, wrap, charTex } from './gfx';
import { press } from './input';
import { SFX } from './sfx';
import type { Page } from './data/types';

// quem fala -> paleta do retrato (pelo começo do nome)
const PORTRAIT: [string, string][] = [
  ['Helena', 'helena'], ['Seu Jorge', 'jorge'], ['Ana', 'ana'], ['Carlos', 'carlos'],
  ['Dona Rosa', 'rosa'], ['Marta', 'marta'], ['Bruno', 'bruno'], ['Rita', 'cfo'], ['Sérgio', 'sergio'],
  ['Otávio', 'otavio'], ['Paula', 'paula'], ['Igor', 'igor'],
];
const portraitOf = (who?: string) => who ? PORTRAIT.find(([n]) => who.startsWith(n))?.[1] : undefined;

interface Shown { who?: string; lines: string[] }

export class DialogBox {
  pages: Shown[] = [];
  i = 0;
  chars = 0;
  done?: () => void;
  active = false;
  root: Phaser.GameObjects.Container;
  body: Phaser.GameObjects.Text;
  tagBox: Phaser.GameObjects.Graphics;
  tag: Phaser.GameObjects.Text;
  face: Phaser.GameObjects.Image;
  arrow: Phaser.GameObjects.Triangle;

  constructor(public scene: Phaser.Scene) {
    const g = scene.add.graphics(); box(painter(g), 6, 166, 308, 70);
    this.tagBox = scene.add.graphics();
    this.tag = txt(scene, '', 17, 157, C.y);
    this.body = txt(scene, '', 14, 176).setLineSpacing(5);
    this.face = scene.add.image(300, 168, charTex(scene, 'helena', 'down')).setOrigin(1, 1).setScale(3).setVisible(false);
    this.arrow = scene.add.triangle(303, 228, 0, 0, 6, 0, 3, 4, Phaser.Display.Color.HexStringToColor(C.y).color).setOrigin(0.5);
    scene.tweens.add({ targets: this.arrow, y: 231, duration: 300, yoyo: true, repeat: -1 });
    this.root = scene.add.container(0, 0, [this.face, g, this.tagBox, this.tag, this.body, this.arrow])
      .setDepth(2000).setScrollFactor(0).setVisible(false);
  }

  open(list: Page[], done?: () => void) {
    this.pages = [];
    list.forEach(it => {
      const o = typeof it === 'string' ? { text: it } : it;
      const lines = wrap(o.text, 290);
      for (let i = 0; i < lines.length; i += 4) this.pages.push({ who: o.who, lines: lines.slice(i, i + 4) });
    });
    this.i = 0; this.chars = 0; this.done = done; this.active = true;
    if (!this.root.visible) {
      this.root.setVisible(true).setY(80);
      this.scene.tweens.add({ targets: this.root, y: 0, duration: 160, ease: 'Quad.Out' });
    }
    this.showPage();
  }

  showPage() {
    const pg = this.pages[this.i];
    this.tagBox.clear();
    if (pg.who) { box(painter(this.tagBox), 10, 152, pg.who.length * 8 + 14, 16); this.tag.setText(pg.who); } else this.tag.setText('');
    const pal = portraitOf(pg.who);
    const was = this.face.visible && this.face.getData('pal');
    if (pal) {
      this.face.setTexture(charTex(this.scene, pal, 'down')).setVisible(true).setData('pal', pal);
      if (was !== pal) { this.face.y = 200; this.scene.tweens.add({ targets: this.face, y: 168, duration: 180, ease: 'Back.Out' }); }
    } else this.face.setVisible(false);
    this.body.setText('');
  }

  /** devolve true enquanto o diálogo estiver aberto */
  update(): boolean {
    if (!this.active) return false;
    const pg = this.pages[this.i], total = pg.lines.join('').length;
    if (this.chars < total) {
      this.chars = Math.min(total, this.chars + 2);
      if (this.chars % 6 === 0) SFX.type();
      let left = this.chars;
      this.body.setText(pg.lines.map(ln => { const s = ln.slice(0, Math.max(0, left)); left -= ln.length; return s; }).join('\n'));
    }
    this.arrow.setVisible(this.chars >= total);
    if (press('ok') || press('back')) {
      if (this.chars < total) { this.chars = total; this.body.setText(pg.lines.join('\n')); return true; }
      SFX.blip(); this.i++; this.chars = 0;
      if (this.i >= this.pages.length) {
        const done = this.done;
        this.active = false; this.done = undefined;
        this.root.setVisible(false);
        if (done) done();   // pode abrir outro diálogo
        return this.active;
      }
      this.showPage();
    }
    return true;
  }
}
