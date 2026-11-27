// Peças de interface comuns às cenas da MDM Academy.
import Phaser from 'phaser';
import { C } from '../palette';
import { txt } from '../gfx';
import type { ArgType } from '../governanca';

export const ARG_COLOR: Record<ArgType, string> = { financeiro: C.y, operacional: C.lg, risco: C.o };
export const ARG_SHORT: Record<ArgType, string> = { financeiro: 'FIN', operacional: 'OPE', risco: 'RIS' };

/** grupo de objetos de uma etapa da cena: some de uma vez ao trocar de etapa */
export class Layer {
  items: Phaser.GameObjects.GameObject[] = [];
  constructor(public scene: Phaser.Scene) {}
  add<T extends Phaser.GameObjects.GameObject>(o: T): T { this.items.push(o); return o; }
  text(s: string, x: number, y: number, color = C.w, align: 'left' | 'center' | 'right' = 'left') {
    return this.add(txt(this.scene, s, x, y, color, align).setDepth(20));
  }
  /** texto que entra deslizando da direita */
  slide(s: string, x: number, y: number, color = C.w, delay = 0) {
    const t = this.text(s, x + 24, y, color).setAlpha(0);
    this.scene.tweens.add({ targets: t, x, alpha: 1, duration: 260, delay, ease: 'Quad.Out' });
    return t;
  }
  clear() { this.items.forEach(o => o.destroy()); this.items = []; }
}

/** cursor piscante de menu */
export function cursor(scene: Phaser.Scene, x: number, y: number) {
  const c = txt(scene, '>', x, y, C.y).setDepth(21);
  scene.tweens.add({ targets: c, x: x + 3, duration: 300, yoyo: true, repeat: -1 });
  return c;
}

/** cor de cada tom usado pelas regras (reunioes.ts) */
export function toneColor(t: string): string {
  const map: Record<string, string> = { ...ARG_COLOR, good: C.lg, mid: C.y, bad: C.o, info: C.cy, dim: C.l, gray: C.gr, w: C.w };
  return map[t] ?? C.w;
}
