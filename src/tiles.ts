// Blocos do mapa em visão 3/4: parede com topo e frente, sombra no chão, móveis com luz e sombra.
// A camada estática é desenhada uma vez; a animada (telas, máquinas, esteiras, servidores)
// é redesenhada a cada quadro. lightsOf() diz onde ficam os brilhos.
import { C } from './palette';
import { T, type Rect } from './gfx';
import type { Chapter } from './data/types';

export const SOLID = '#SDMC=XKRQ';
const WALL = '#';
const PROP = 'SDMC=XKRQ';

export const zoneOf = (ch: Chapter, x: number, y: number) =>
  ch.zones.find(z => x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1) || null;

/** número pseudoaleatório fixo por casa (o mapa sai sempre igual) */
const hash = (x: number, y: number, k = 0) => {
  let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const at = (map: string[][], x: number, y: number) => map[y]?.[x] ?? WALL;
const isWall = (map: string[][], x: number, y: number) => at(map, x, y) === WALL;

function drawFloor(rect: Rect, ch: Chapter, map: string[][], tx: number, ty: number) {
  const x = tx * T, y = ty * T, z = zoneOf(ch, tx, ty) || ch.base;
  rect(x, y, T, T, z.floor[(tx + ty) % z.floor.length]);
  if (z.line) {
    rect(x, y, T, 1, z.line); rect(x, y, 1, T, z.line);
    if (hash(tx, ty) < 0.1) rect(x + 5, y + 9, 3, 1, z.line);
  }
  // pequenas marcas no piso
  for (let i = 0; i < 3; i++) {
    const r = hash(tx, ty, i + 1);
    if (r < 0.55) rect(x + 2 + Math.floor(r * 23) % 12, y + 2 + Math.floor(r * 71) % 12, 1, 1, r < 0.3 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.12)');
  }
  // sombra que a parede projeta no chão
  if (isWall(map, tx, ty - 1) || at(map, tx, ty - 1) === 'X') { rect(x, y, T, 3, 'rgba(0,0,0,.32)'); rect(x, y + 3, T, 2, 'rgba(0,0,0,.14)'); }
  if (isWall(map, tx - 1, ty)) rect(x, y, 2, T, 'rgba(0,0,0,.18)');
  if (isWall(map, tx + 1, ty)) rect(x + 14, y, 2, T, 'rgba(0,0,0,.1)');
}

/** frente da parede: tijolo, rodapé e, às vezes, quadro, janela, relógio ou extintor */
function wallFront(rect: Rect, map: string[][], tx: number, ty: number) {
  const x = tx * T, y = ty * T;
  rect(x, y, T, T, '#3b4566');
  rect(x, y, T, 2, '#59658a'); rect(x, y + 2, T, 1, '#2c3352');
  for (const my of [6, 10]) rect(x, y + my, T, 1, '#333b5a');
  const off = ty % 2 ? 3 : 10;
  rect(x + off, y + 3, 1, 3, '#333b5a'); rect(x + (off + 8) % 16, y + 7, 1, 3, '#333b5a'); rect(x + off, y + 11, 1, 2, '#333b5a');
  rect(x, y + 13, T, 3, '#262b44'); rect(x, y + 13, T, 1, '#4a5578');
  // decoração (não ao lado de porta)
  const near = (dx: number) => at(map, tx + dx, ty) === 'X';
  if (near(-1) || near(1) || ty === 0 && (tx === 0 || tx === map[0].length - 1)) return;
  const r = hash(tx, ty, 9);
  if (r < 0.1) {          // janela
    rect(x + 3, y + 3, 10, 9, C.k); rect(x + 4, y + 4, 8, 7, '#5fa8d8'); rect(x + 4, y + 4, 8, 2, '#9fd6f2');
    rect(x + 7, y + 4, 1, 7, C.k); rect(x + 4, y + 7, 8, 1, C.k); rect(x + 5, y + 5, 1, 1, C.w);
  } else if (r < 0.2) {   // quadro de avisos
    rect(x + 2, y + 4, 12, 8, '#7a4a36'); rect(x + 3, y + 5, 10, 6, '#c0a070');
    rect(x + 4, y + 6, 3, 2, C.y); rect(x + 8, y + 6, 3, 3, C.lb); rect(x + 5, y + 9, 3, 1, C.r);
  } else if (r < 0.26) {  // relógio
    rect(x + 5, y + 4, 6, 6, C.k); rect(x + 6, y + 5, 4, 4, C.w); rect(x + 8, y + 6, 1, 2, C.k); rect(x + 8, y + 7, 1, 1, C.r);
  } else if (r < 0.32) {  // extintor
    rect(x + 6, y + 5, 4, 8, C.k); rect(x + 7, y + 6, 2, 6, C.r); rect(x + 7, y + 6, 1, 3, '#e0707f'); rect(x + 7, y + 4, 2, 1, C.k);
  } else if (r < 0.4) {   // cartaz
    rect(x + 4, y + 3, 8, 10, C.k); rect(x + 5, y + 4, 6, 8, r < 0.36 ? C.o : C.t);
    rect(x + 6, y + 5, 4, 1, C.w); rect(x + 6, y + 7, 3, 1, C.w); rect(x + 6, y + 9, 4, 2, 'rgba(255,255,255,.4)');
  }
}

function wallTop(rect: Rect, map: string[][], tx: number, ty: number) {
  const x = tx * T, y = ty * T;
  rect(x, y, T, T, '#232842');
  rect(x + 1, y + 1, T - 2, T - 2, '#272d49');
  // borda clara onde o topo encontra o chão (dá a espessura da parede)
  if (!isWall(map, tx - 1, ty) && at(map, tx - 1, ty) !== 'X') rect(x, y, 1, T, '#4d5a78');
  if (!isWall(map, tx + 1, ty) && at(map, tx + 1, ty) !== 'X') rect(x + 15, y, 1, T, '#4d5a78');
  if (!isWall(map, tx, ty - 1)) rect(x, y, T, 1, '#4d5a78');
}

const propShadow = (rect: Rect, x: number, y: number) => { rect(x + 2, y + 13, 13, 3, 'rgba(0,0,0,.28)'); rect(x + 14, y + 4, 2, 10, 'rgba(0,0,0,.16)'); };

export function drawStatic(rect: Rect, ch: Chapter, map: string[][]) {
  for (let ty = 0; ty < map.length; ty++) for (let tx = 0; tx < map[ty].length; tx++) {
    const c = map[ty][tx], x = tx * T, y = ty * T;
    if (c === WALL) {
      if (isWall(map, tx, ty + 1)) wallTop(rect, map, tx, ty); else wallFront(rect, map, tx, ty);
      continue;
    }
    drawFloor(rect, ch, map, tx, ty);
    if (PROP.includes(c)) propShadow(rect, x, y);
    switch (c) {
      case 'S':   // estante com caixas
        rect(x + 1, y, 14, 15, C.k); rect(x + 2, y + 1, 12, 13, '#7a4a36');
        rect(x + 2, y + 1, 12, 1, '#a0693d'); rect(x + 2, y + 7, 12, 1, '#4a2a1e'); rect(x + 2, y + 8, 12, 1, '#a0693d');
        rect(x + 3, y + 3, 4, 4, C.o); rect(x + 3, y + 3, 4, 1, '#f5a585'); rect(x + 4, y + 5, 2, 1, '#8a4a2a');
        rect(x + 8, y + 4, 5, 3, C.y); rect(x + 8, y + 4, 5, 1, '#fff0c0');
        rect(x + 3, y + 9, 5, 5, C.y); rect(x + 3, y + 9, 5, 1, '#fff0c0'); rect(x + 5, y + 11, 1, 2, '#c09040');
        rect(x + 9, y + 10, 4, 4, C.o); rect(x + 9, y + 10, 4, 1, '#f5a585');
        break;
      case 'X':   // porta trancada
        rect(x, y, T, T, C.k); rect(x + 1, y, 14, 16, '#8e3044'); rect(x + 2, y + 1, 12, 14, C.r);
        rect(x + 2, y + 1, 12, 1, '#d0607a');
        for (let i = 4; i < 16; i += 4) rect(x + 2, y + i, 12, 1, '#8e3044');
        rect(x + 6, y + 6, 4, 5, C.k); rect(x + 7, y + 7, 2, 3, C.y); rect(x + 7, y + 7, 1, 1, C.w);
        break;
      case 'K':   // pallet com caixas
        rect(x + 1, y + 12, 14, 3, '#7a4a36'); rect(x + 1, y + 12, 14, 1, '#a0693d'); rect(x + 1, y + 14, 14, 1, C.k);
        rect(x + 3, y + 14, 2, 1, '#5a3424'); rect(x + 11, y + 14, 2, 1, '#5a3424');
        rect(x + 2, y + 3, 6, 9, C.k); rect(x + 3, y + 4, 4, 7, C.o); rect(x + 3, y + 4, 4, 1, '#f5a585'); rect(x + 3, y + 7, 4, 1, C.y);
        rect(x + 8, y + 5, 6, 7, C.k); rect(x + 9, y + 6, 4, 5, C.y); rect(x + 9, y + 6, 4, 1, '#fff0c0'); rect(x + 9, y + 8, 4, 1, C.o);
        rect(x + 6, y + 4, 1, 7, 'rgba(0,0,0,.25)');
        break;
    }
  }
}

export function drawAnimated(rect: Rect, ch: Chapter, map: string[][], frame: number) {
  for (let ty = 0; ty < map.length; ty++) for (let tx = 0; tx < map[ty].length; tx++) {
    const c = map[ty][tx], x = tx * T, y = ty * T;
    switch (c) {
      case 'D': { // mesa com computador
        rect(x + 1, y + 8, 14, 6, C.k); rect(x + 2, y + 8, 12, 3, '#c0805a'); rect(x + 2, y + 8, 12, 1, '#e0a070');
        rect(x + 2, y + 11, 2, 3, '#7a4a36'); rect(x + 12, y + 11, 2, 3, '#7a4a36');
        rect(x + 4, y + 1, 8, 7, C.k); rect(x + 7, y + 7, 2, 1, C.k);
        const on = ((frame >> 5) + tx) % 2;
        rect(x + 5, y + 2, 6, 4, on ? C.lb : C.cy);
        // linhas de texto rolando na tela
        for (let i = 0; i < 2; i++) rect(x + 6, y + 3 + ((i * 2 + (frame >> 4)) % 3), 2 + ((tx + i + (frame >> 5)) % 3), 1, '#1f4f86');
        rect(x + 5, y + 9, 5, 1, '#8a5a3a');   // teclado
        break;
      }
      case 'M':   // máquina do chão de fábrica
        rect(x, y + 1, T, 15, C.k); rect(x + 1, y + 2, 14, 13, C.l); rect(x + 1, y + 2, 14, 1, '#c8d8e4');
        rect(x + 3, y + 4, 10, 5, C.k);
        rect(x + 4, y + 5, 2, 2, ((frame >> 4) + tx) % 2 ? C.lg : C.g);
        rect(x + 7, y + 5, 2, 2, ((frame >> 5) + tx) % 3 ? C.r : C.o);
        rect(x + 10, y + 5, 2, 2, C.y); rect(x + 3, y + 11, 10, 2, C.gr);
        rect(x + 3 + ((frame >> 2) % 10), y + 11, 1, 2, C.w);   // pistão
        break;
      case '=':   // esteira
        rect(x, y + 2, T, 12, C.k); rect(x, y + 3, T, 10, '#262b44');
        for (let i = 0; i < 4; i++) rect(x + (i * 4 + ((frame >> 2) % 4)) % 16, y + 4, 2, 8, C.dg);
        rect(x, y + 2, T, 1, C.l); rect(x, y + 13, T, 1, '#6b7a99');
        rect(x + 2, y + 14, 2, 2, C.k); rect(x + 12, y + 14, 2, 2, C.k);
        break;
      case 'C':   // máquina de café
        rect(x + 2, y, 12, 16, C.k); rect(x + 3, y + 1, 10, 14, C.r); rect(x + 3, y + 1, 10, 1, '#e0707f');
        rect(x + 5, y + 3, 6, 3, C.k); rect(x + 6, y + 4, 2, 1, (frame >> 5) % 2 ? C.lg : C.g);
        rect(x + 5, y + 8, 6, 6, '#20233a'); rect(x + 6, y + 11, 4, 3, C.w); rect(x + 6, y + 11, 4, 1, '#7a4a36');
        rect(x + 12, y + 2, 1, 12, '#8e3044');
        break;
      case 'R':   // rack de servidor
        rect(x + 1, y, 14, 16, C.k); rect(x + 2, y + 1, 12, 14, C.dg); rect(x + 2, y + 1, 12, 1, '#4d5a78');
        for (let i = 0; i < 4; i++) {
          rect(x + 3, y + 2 + i * 3, 10, 2, '#20233a');
          rect(x + 11, y + 2 + i * 3, 1, 1, ((frame >> 3) + i + tx) % 5 ? C.lg : C.r);
          rect(x + 9, y + 2 + i * 3, 1, 1, ((frame >> 4) + i) % 2 ? C.cy : C.dg);
          rect(x + 4, y + 3 + i * 3, 4, 1, '#2a3050');
        }
        break;
      case 'Q': { // painel da fila de integração
        rect(x, y + 1, T, 12, C.k); rect(x + 1, y + 2, 14, 10, '#14162a');
        for (let i = 0; i < 4; i++) {
          const h = 2 + ((frame >> 4) + i * 3 + tx) % 6;
          rect(x + 2 + i * 3, y + 11 - h, 2, h, i % 2 ? C.r : C.y);
          rect(x + 2 + i * 3, y + 11 - h, 2, 1, C.w);
        }
        rect(x + 7, y + 13, 2, 3, C.k);
        break;
      }
    }
  }
  // caixas andando nas esteiras
  ch.belts.forEach(({ row, from, to }, r) => {
    const span = (to - from + 1) * T - 8, boxes = span > 100 ? 3 : 2;
    for (let i = 0; i < boxes; i++) {
      const px = Math.floor(from * T + ((frame * 0.5 + i * (span / boxes) + r * 27) % span));
      rect(px, row * T + 3, 8, 8, C.k); rect(px + 1, row * T + 4, 6, 6, C.o); rect(px + 1, row * T + 4, 6, 1, '#f5a585');
      rect(px + 1, row * T + 7, 6, 1, C.y); rect(px + 7, row * T + 5, 1, 5, 'rgba(0,0,0,.3)');
    }
  });
}

export interface Light { x: number; y: number; color: number; r: number; a: number; flicker?: boolean }

/** pontos de luz do mapa: telas, servidores, café, máquinas e janelas */
export function lightsOf(map: string[][]): Light[] {
  const out: Light[] = [];
  map.forEach((row, ty) => row.forEach((c, tx) => {
    const x = tx * T, y = ty * T;
    if (c === 'D') out.push({ x: x + 8, y: y + 4, color: 0x73eff7, r: 22, a: 0.32, flicker: true });
    if (c === 'Q') out.push({ x: x + 8, y: y + 7, color: 0xff7d57, r: 26, a: 0.35, flicker: true });
    if (c === 'R') out.push({ x: x + 10, y: y + 8, color: 0xa7f070, r: 16, a: 0.25, flicker: true });
    if (c === 'C') out.push({ x: x + 8, y: y + 6, color: 0xffcd75, r: 24, a: 0.32 });
    if (c === 'M') out.push({ x: x + 8, y: y + 6, color: 0xa7f070, r: 18, a: 0.22, flicker: true });
    if (c === WALL && !isWall(map, tx, ty + 1) && hash(tx, ty, 9) < 0.1 && at(map, tx - 1, ty) !== 'X' && at(map, tx + 1, ty) !== 'X')
      out.push({ x: x + 8, y: y + 14, color: 0x9fd6f2, r: 30, a: 0.22 });
  }));
  return out;
}
