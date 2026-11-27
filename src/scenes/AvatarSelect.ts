import Phaser from 'phaser';
import { C, hex } from '../palette';
import { pixelCam, painter, box, txt, charTex, charWalk } from '../gfx';
import { press } from '../input';
import { SFX } from '../sfx';
import { AVATARS } from '../data/avatars';
import { avatarIndex, setAvatar } from '../avatar';
import { skyline } from './Title';

export class AvatarSelect extends Phaser.Scene {
  chapter = 0;
  cur = 0;
  leaving = false;
  sprites: Phaser.GameObjects.Sprite[] = [];
  tags: Phaser.GameObjects.Text[] = [];
  frame!: Phaser.GameObjects.Rectangle;
  name!: Phaser.GameObjects.Text;
  desc: Phaser.GameObjects.Text[] = [];
  constructor() { super('AvatarSelect'); }

  init(data: { chapter: number }) { this.chapter = data.chapter ?? 0; this.cur = avatarIndex(); this.leaving = false; }

  create() {
    pixelCam(this).fadeIn(250, 0, 0, 0);
    skyline(this);
    const title = txt(this, 'ESCOLHA SEU AVATAR', 160, 14, C.y, 'center');
    this.tweens.add({ targets: title, scale: 1.06, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const g = this.add.graphics(), rect = painter(g);
    this.sprites = []; this.tags = [];
    AVATARS.forEach((a, i) => {
      const cx = 60 + i * 100;
      box(rect, cx - 42, 26, 84, 100);
      rect(cx - 22, 101, 44, 3, '#20243a');   // sombra no chão do cartão
      const s = this.add.sprite(cx, 103, charTex(this, a.char, 'down')).setOrigin(0.5, 1).setScale(3);
      this.sprites.push(s);
      this.tags.push(txt(this, a.tag, cx, 110, C.w, 'center'));
    });
    this.frame = this.add.rectangle(0, 76, 84, 100).setStrokeStyle(2, hex(C.y)).setOrigin(0.5);
    this.tweens.add({ targets: this.frame, alpha: 0.45, duration: 450, yoyo: true, repeat: -1 });
    box(rect, 8, 136, 304, 58);
    this.name = txt(this, '', 160, 146, C.y, 'center');
    this.desc = [txt(this, '', 160, 162, C.w, 'center'), txt(this, '', 160, 174, C.w, 'center')];
    const hint = txt(this, 'ENTER escolhe   X volta', 160, 206, C.lg, 'center');
    this.tweens.add({ targets: hint, alpha: 0.15, duration: 500, yoyo: true, repeat: -1 });
    this.select(this.cur, false);
  }

  select(i: number, hop = true) {
    this.cur = i;
    AVATARS.forEach((a, j) => {
      const s = this.sprites[j];
      if (j === i) s.play(charWalk(this, a.char, 'down')); else s.stop().setTexture(charTex(this, a.char, 'down'));
      s.setAlpha(j === i ? 1 : 0.55);
      this.tags[j].setColor(j === i ? C.y : C.w);
    });
    this.frame.x = 60 + i * 100;
    const a = AVATARS[i];
    this.name.setText(a.name); this.desc.forEach((t, k) => t.setText(a.desc[k] ?? ''));
    if (hop) this.tweens.add({ targets: this.sprites[i], y: 96, duration: 110, yoyo: true, ease: 'Quad.Out' });
  }

  update() {
    if (this.leaving) return;
    const n = AVATARS.length;
    if (press('left') || press('up')) { SFX.blip(); this.select((this.cur + n - 1) % n); }
    if (press('right') || press('down')) { SFX.blip(); this.select((this.cur + 1) % n); }
    if (press('back')) { SFX.blip(); this.leaving = true; this.scene.start('Title'); return; }
    if (press('ok')) {
      this.leaving = true; setAvatar(this.cur); SFX.ok();
      const s = this.sprites[this.cur];
      this.tweens.add({ targets: s, y: 80, duration: 180, yoyo: true, ease: 'Quad.Out' });
      this.add.particles(s.x, 60, 'px', {
        speed: { min: 30, max: 80 }, lifespan: 500, quantity: 18, emitting: false,
        tint: [hex(C.y), hex(C.lg), hex(C.w)], scale: { start: 1.5, end: 0 },
      }).explode(18);
      this.time.delayedCall(420, () => {
        this.cameras.main.fadeOut(300, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('World', { chapter: this.chapter, carry: false }));
      });
    }
  }
}
