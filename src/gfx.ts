// Utilitários de desenho sobre o Phaser: câmera de pixel, texturas dos sprites, texto, caixa e barra.
import Phaser from 'phaser';
import { C, hex } from './palette';
import { SPR, PAL } from './sprites';
import { CHARS, charRows, type Facing } from './characters';

export const W = 320, H = 240, T = 16, ZOOM = 3;

/** cada cena trabalha em 320x240; a câmera amplia 3x */
export function pixelCam(scene: Phaser.Scene) {
  scene.cameras.main.setOrigin(0, 0).setZoom(ZOOM);
  return scene.cameras.main;
}

// ---------- cores: '#rrggbb' ou 'rgba(r,g,b,a)'
function parse(c: string): [number, number] {
  if (c.startsWith('#')) return [hex(c), 1];
  const m = c.match(/rgba?\(([^)]+)\)/)!;
  const [r, g, b, a = '1'] = m[1].split(',').map(s => s.trim());
  return [(+r << 16) | (+g << 8) | +b, +a];
}
/** pincel com a mesma assinatura do canvas antigo: rect(x, y, w, h, cor) */
export function painter(g: Phaser.GameObjects.Graphics) {
  return (x: number, y: number, w: number, h: number, c: string) => {
    const [col, a] = parse(c); g.fillStyle(col, a); g.fillRect(x, y, w, h);
  };
}
export type Rect = ReturnType<typeof painter>;

// ---------- sprites a partir das strings de pixels
const mix = (c: string, k: number) => {
  // k > 0 clareia, k < 0 escurece
  const n = parseInt(c.slice(1), 16), ch = [16, 8, 0].map(s => (n >> s) & 255);
  const out = ch.map(v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)));
  return '#' + out.map(v => v.toString(16).padStart(2, '0')).join('');
};
/**
 * pinta as linhas; com shade, cada cor ganha luz em cima/à esquerda e sombra embaixo/à direita,
 * olhando para os vizinhos (o contorno 'k' não muda)
 */
function paintRows(rows: string[], colors: Record<string, string>, shade = false) {
  const c = document.createElement('canvas');
  c.width = Math.max(...rows.map(r => r.length)); c.height = rows.length;
  const x = c.getContext('2d')!;
  const at = (i: number, j: number) => rows[j]?.[i] ?? '.';
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    let col = colors[ch]; if (!col) return;
    if (shade && ch !== 'k' && col.startsWith('#')) {
      const edge = (cc: string) => cc === '.' || cc === 'k' || !colors[cc];
      if (edge(at(i, j - 1)) || edge(at(i - 1, j))) col = mix(col, 0.28);
      else if (edge(at(i, j + 1)) || edge(at(i + 1, j))) col = mix(col, -0.3);
    }
    x.fillStyle = col; x.fillRect(i, j, 1, 1);
  }));
  return c;
}

// ---------- personagens 16x24 (characters.ts)
const SKINISH = 'sdbe';
/** pinta o personagem com acabamento:
 *  - contorno colorido: cada pixel de contorno é a cor vizinha bem escurecida (fica menos "carimbado" que o preto)
 *  - cabelo ganha sombra na borda de baixo; roupa ganha brilho no ombro */
function paintChar(rows: string[], pal: Record<string, string>) {
  const c = document.createElement('canvas');
  c.width = 16; c.height = rows.length;
  const x = c.getContext('2d')!;
  const at = (i: number, j: number) => rows[j]?.[i] ?? '.';
  const base = (ch: string) => (ch !== '.' && ch !== 'o' ? (ch === 'T' ? pal.t : pal[ch]) : undefined);
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    let col = ch === 'T' ? (pal.t && mix(pal.t, 0.3)) : pal[ch]; if (!col) return;
    if (ch === 'o') {
      // vizinho de dentro: prefere roupa/cabelo ao de pele, para o rosto não ficar com borda vermelha
      const around = [at(i, j + 1), at(i, j - 1), at(i + 1, j), at(i - 1, j)].filter(n => base(n));
      const pick = around.find(n => !SKINISH.includes(n)) ?? around[0];
      col = pick ? mix(base(pick)!, pick === 's' || pick === 'd' ? -0.62 : -0.68) : pal.o;
    } else if (ch === 'h') {
      const below = at(i, j + 1);
      if (SKINISH.includes(below) || below === '.') col = mix(col, -0.28);
    } else if (ch === 't') {
      if (at(i, j - 1) === 'o' || at(i, j - 1) === '.') col = mix(col, 0.2);
    }
    x.fillStyle = col; x.fillRect(i, j, 1, 1);
  }));
  return c;
}

/** frame: 0 parado, 1 passo esquerdo, 2 passo direito, 3 piscando */
export function charTex(scene: Phaser.Scene, id: string, facing: Facing, frame: 0 | 1 | 2 | 3 = 0) {
  const key = `char:${id}:${facing}:${frame}`;
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, paintChar(charRows(id, facing, frame), CHARS[id].pal));
  return key;
}
export function charWalk(scene: Phaser.Scene, id: string, facing: Facing) {
  const key = `walk:${id}:${facing}`;
  if (!scene.anims.exists(key)) {
    scene.anims.create({ key, frameRate: 8, repeat: -1,
      frames: [0, 1, 0, 2].map(i => ({ key: charTex(scene, id, facing, i as 0 | 1 | 2) })) });
  }
  return key;
}
/** parado, com uma piscada de vez em quando */
export function charIdle(scene: Phaser.Scene, id: string, facing: Facing) {
  const key = `idle:${id}:${facing}`;
  if (!scene.anims.exists(key)) {
    const still = { key: charTex(scene, id, facing, 0) };
    const frames = facing === 'up' ? [still] : [{ ...still, duration: 2600 }, { key: charTex(scene, id, facing, 3), duration: 120 }];
    scene.anims.create({ key, frames, repeat: -1 });
  }
  return key;
}
/** passo da caminhada: o pé de um lado sobe um pixel (linhas 14 e 15) */
function stepRows(rows: string[], side: 'L' | 'R') {
  const out = rows.slice();
  const half = (r: string) => side === 'L' ? [r.slice(0, 8), r.slice(8)] : [r.slice(8), r.slice(0, 8)];
  const join = (moved: string, keep: string) => side === 'L' ? moved + keep : keep + moved;
  const [f15, k15] = half(rows[15]), [, k14] = half(rows[14]);
  out[14] = join(f15, k14);
  out[15] = join('.'.repeat(8), k15);
  return out;
}
/** textura do sprite com a paleta; frames: 0 parado, 1 passo esquerdo, 2 passo direito */
export function tex(scene: Phaser.Scene, spr: string, pal: string, frame: 0 | 1 | 2 = 0) {
  const key = `${spr}|${pal}|${frame}`;
  if (!scene.textures.exists(key)) {
    const rows = frame === 0 ? SPR[spr] : stepRows(SPR[spr], frame === 1 ? 'L' : 'R');
    scene.textures.addCanvas(key, paintRows(rows, PAL[pal], true));
  }
  return key;
}
/** animação de andar (parado, passo E, parado, passo D) */
export function walkAnim(scene: Phaser.Scene, spr: string, pal: string) {
  const key = `walk:${spr}|${pal}`;
  if (!scene.anims.exists(key)) {
    const f = [0, 1, 0, 2].map(i => ({ key: tex(scene, spr, pal, i as 0 | 1 | 2) }));
    scene.anims.create({ key, frames: f, frameRate: 8, repeat: -1 });
  }
  return key;
}
/** brilho redondo (branco no centro, some na borda) e vinheta escura nas bordas da tela */
export function glowTex(scene: Phaser.Scene) {
  if (!scene.textures.exists('glow')) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    scene.textures.addCanvas('glow', c);
  }
  return 'glow';
}
export function vignetteTex(scene: Phaser.Scene) {
  if (!scene.textures.exists('vignette')) {
    const c = document.createElement('canvas'); c.width = 320; c.height = 240;
    const x = c.getContext('2d')!, g = x.createRadialGradient(160, 120, 70, 160, 120, 210);
    g.addColorStop(0, 'rgba(10,10,20,0)'); g.addColorStop(1, 'rgba(10,10,20,.55)');
    x.fillStyle = g; x.fillRect(0, 0, 320, 240);
    scene.textures.addCanvas('vignette', c);
  }
  return 'vignette';
}
/** textura de 1 px branco para partículas */
export function pixelTex(scene: Phaser.Scene) {
  if (!scene.textures.exists('px')) {
    const c = document.createElement('canvas'); c.width = c.height = 2;
    const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, 2, 2);
    scene.textures.addCanvas('px', c);
  }
  return 'px';
}

// ---------- texto (Press Start 2P é monoespaçada: 8 px por caractere no tamanho 8)
export const FONT = '"Press Start 2P", monospace';
export function txt(scene: Phaser.Scene, s: string, x: number, y: number, color = C.w,
                    align: 'left' | 'center' | 'right' = 'left', size = 8) {
  const t = scene.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, color, resolution: ZOOM });
  t.setShadow(1, 1, C.k, 0, false, true);
  t.setOrigin(align === 'left' ? 0 : align === 'center' ? 0.5 : 1, 0);
  return t;
}
export function wrap(text: string, maxW: number, size = 8) {
  const max = Math.floor(maxW / size), lines: string[] = [];
  let cur = '';
  for (const word of text.split(' ')) {
    const test = cur ? cur + ' ' + word : word;
    if (test.length > max && cur) { lines.push(cur); cur = word; } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}
/** caixa com cantos arredondados, sombra, borda clara e fundo com degradê */
export function box(rect: Rect, x: number, y: number, w: number, h: number) {
  rect(x + 2, y + 2, w, h, 'rgba(0,0,0,.35)');
  rect(x + 1, y, w - 2, h, C.k); rect(x, y + 1, w, h - 2, C.k);
  rect(x + 2, y + 1, w - 4, h - 2, '#c8d4e8'); rect(x + 1, y + 2, w - 2, h - 4, '#c8d4e8');
  rect(x + 2, y + 2, w - 4, h - 4, C.db);
  // degradê suave de cima para baixo, em faixas
  const bands = ['#33449a', '#304090', '#2d3b86', '#2b387c'], bh = Math.max(1, Math.floor((h - 4) * 0.6 / bands.length));
  bands.forEach((c, i) => rect(x + 2, y + 2 + i * bh, w - 4, bh, c));
  rect(x + 3, y + 3, w - 6, 1, '#4a5fb0');
}
export function bar(rect: Rect, x: number, y: number, w: number, frac: number, col: string) {
  rect(x, y, w, 6, C.k);
  rect(x + 1, y + 1, w - 2, 4, '#14162a');
  const fw = Math.round((w - 2) * Math.max(0, Math.min(1, frac)));
  if (fw <= 0) return;
  rect(x + 1, y + 1, fw, 4, col);
  rect(x + 1, y + 1, fw, 1, mix(col, 0.45));
  rect(x + 1, y + 4, fw, 1, mix(col, -0.3));
}
/** aproxima um valor exibido do valor real, para as barras deslizarem */
export const approach = (shown: number, target: number, speed: number) =>
  Math.abs(target - shown) <= speed ? target : shown + Math.sign(target - shown) * speed;
