// Personagens 16x24 montados por partes: corpo base + cabelo + acessórios, em três direções.
// Cada letra é uma cor da paleta do personagem; '.' é transparente.
//   o contorno · s pele · d sombra da pele · e olho · b bochecha
//   t roupa · u sombra da roupa · p calça · q sombra da calça · f sapato
//   h cabelo · j brilho do cabelo (ou da careca) · as demais são de acessórios
import { C, SKIN } from './palette';

export type Facing = 'down' | 'up' | 'side';
const W16 = (s: string) => s.padEnd(16, '.').slice(0, 16);
const L = (indent: number, s: string) => W16('.'.repeat(indent) + s);

// corpo: ombro com brilho (T), braços separados do tronco por uma dobra (u), mãos, cinto, pernas e sapatos
const BODY = [
  '...ottTTTTtto...',
  '..otttttttttto..',
  '..otuttttttuto..',
  '..otutttttuuto..',
  '..ouuutttuuuuo..',
  '..osouuuuuuoso..',
  '...ooppppppoo...',
  '....oppppqpo....',
  '....oppooqpo....',
  '....oqpooqpo....',
  '...offfoofffo...',
  '...oooo..oooo...',
];
// de lado: um braço só, na frente do tronco
const BODY_SIDE = [
  '....ottTTTto....',
  '...otttttttto...',
  '...ottuttutto...',
  '...ottuttutto...',
  '...ouuuttuuuo...',
  '...oppossoppo...',
  '...opppoopppo...',
  ...BODY.slice(7),
];
const HEAD_DOWN = [
  L(0, ''), L(0, ''),
  L(4, 'oooooooo'),
  L(3, 'osssssssso'),
  L(3, 'osssssssso'),
  L(3, 'osssssssso'),
  L(3, 'osesssseso'),
  L(3, 'osesssseso'),
  L(3, 'osbssssbso'),
  L(3, 'osssddssso'),
  L(4, 'osssssso'),   // queixo em pele: a sombra fica só no pescoço (senão vira barba)
  L(5, 'oddddo'),
];
const HEAD_UP = HEAD_DOWN.map((r, i) => (i >= 6 && i <= 9 ? L(3, 'osssssssso') : r));
const HEAD_SIDE = [
  L(0, ''), L(0, ''),
  L(5, 'oooooo'),
  L(4, 'osssssso'),
  L(4, 'ossssssso'),
  L(4, 'ossssssso'),
  L(4, 'osssssseso'),
  L(4, 'osssssssso'),
  L(4, 'ossssssdo'),
  L(5, 'ossssso'),
  L(5, 'oddddo'),
  L(6, 'oddo'),
];
const BASE: Record<Facing, string[]> = {
  down: [...HEAD_DOWN, ...BODY],
  up: [...HEAD_UP, ...BODY],
  side: [...HEAD_SIDE, ...BODY_SIDE],
};

type Overlay = Partial<Record<Facing, Record<number, string>>>;
const rows = (o: Record<number, string>) => o;
const range = (a: number, b: number, s: string) => Object.fromEntries(Array.from({ length: b - a + 1 }, (_, i) => [a + i, s]));

export const HAIR: Record<string, Overlay> = {
  curto: {
    down: rows({ 1: L(4, 'oooooooo'), 2: L(3, 'ohhhhhhhho'), 3: L(3, 'ohjjhhhhho'), 4: L(3, 'ohhhhhhhho'), 5: '...oh......ho...' }),
    up: { 1: L(4, 'oooooooo'), 2: L(3, 'ohhhhhhhho'), 3: L(3, 'ohjjhhhhho'), ...range(4, 9, L(3, 'ohhhhhhhho')) },
    side: rows({ 1: L(5, 'oooooo'), 2: L(4, 'ohhhhhho'), 3: L(4, 'ohjjhhhho'), 4: L(4, 'ohhhhhhho'), 5: L(4, 'ohhhh'), 6: L(4, 'ohhh'), 7: L(4, 'ohh') }),
  },
  longo: {
    down: { 1: L(4, 'oooooooo'), 2: L(3, 'ohhhhhhhho'), 3: L(3, 'ohjjhhhhho'), 4: L(3, 'ohhhhhhhho'),
            5: '..ohh......hho..', ...range(6, 13, '..oh........ho..') },
    up: { 1: L(4, 'oooooooo'), 2: L(3, 'ohhhhhhhho'), 3: L(3, 'ohjjhhhhho'), 4: L(3, 'ohhhhhhhho'), ...range(5, 13, L(2, 'ohhhhhhhhhho')) },
    side: { 1: L(5, 'oooooo'), 2: L(4, 'ohhhhhho'), 3: L(4, 'ohjjhhhho'), 4: L(4, 'ohhhhhhho'), ...range(5, 13, L(3, 'ohhhhh')) },
  },
  espetado: {
    down: { 0: L(4, 'o.o.oo.o'), 1: L(3, 'ohohhhhoho'), 2: L(3, 'ohhhhhhhho'), 3: L(3, 'ohjjhhhhho'), 4: L(3, 'ohhhhhhhho'), 5: '...oh......ho...' },
    up: { 0: L(4, 'o.o.oo.o'), 1: L(3, 'ohohhhhoho'), 2: L(3, 'ohhhhhhhho'), 3: L(3, 'ohjjhhhhho'), ...range(4, 9, L(3, 'ohhhhhhhho')) },
    side: { 0: L(5, 'o.o.o.o'), 1: L(4, 'ohohohoho'), 2: L(4, 'ohhhhhho'), 3: L(4, 'ohjjhhhho'), 4: L(4, 'ohhhhhhho'), 5: L(4, 'ohhhh'), 6: L(4, 'ohhh') },
  },
  careca: {
    down: { 3: L(5, 'jj'), ...range(5, 8, '...og......go...') },
    up: { 3: L(5, 'jj'), ...range(7, 9, L(3, 'oggggggggo')) },
    side: { 3: L(6, 'jj'), ...range(5, 8, L(4, 'oggg')) },
  },
  capacete: {
    down: { 0: L(4, 'oooooooo'), 1: L(3, 'oyyyyyyyyo'), 2: L(3, 'oyjjyyyyyo'), 3: L(2, 'oooooooooooo'), 4: '...oh......ho...' },
    up: { 0: L(4, 'oooooooo'), 1: L(3, 'oyyyyyyyyo'), 2: L(3, 'oyjjyyyyyo'), 3: L(2, 'oooooooooooo'), ...range(4, 9, L(3, 'ohhhhhhhho')) },
    side: { 0: L(5, 'oooooo'), 1: L(4, 'oyyyyyyo'), 2: L(4, 'oyjjyyyyo'), 3: L(3, 'ooooooooooo'), 4: L(4, 'ohhhh'), 5: L(4, 'ohhh') },
  },
  coque: {
    down: { 0: L(6, 'oooo'), 1: L(4, 'oohhhhoo') },
    up: { 0: L(6, 'oooo'), 1: L(4, 'oohhhhoo') },
    side: { 0: L(4, 'ooo'), 1: L(3, 'ohhho') },
  },
};

export const ACC: Record<string, Overlay> = {
  oculos: {
    // armação fina em volta de cada olho, com ponte no meio: o rosto continua aparecendo
    down: { 5: L(5, 'g....g'), 6: L(4, 'g.gggg.g'), 7: L(4, 'g.g..g.g'), 8: L(5, 'g....g') },
    side: { 5: L(9, 'ggg'), 6: L(5, 'ggggg.g'), 7: L(9, 'g.g'), 8: L(9, 'ggg') },
  },
  fone: {
    down: { 1: L(4, 'aaaaaaaa'), ...range(5, 8, '..rr........rr..') },
    up: { 1: L(4, 'aaaaaaaa'), ...range(5, 8, '..rr........rr..') },
    side: { 1: L(5, 'aaaaaa'), 2: L(6, 'a'), 3: L(6, 'a'), 4: L(6, 'a'), ...range(5, 8, L(5, 'rrr')) },
  },
  bigode: { down: { 9: L(6, 'mmmm'), 10: L(5, 'm....m') }, side: { 8: L(9, 'mm') } },
  gravata: {
    down: { 12: L(5, 'wwxxww'), 13: L(7, 'xx'), 14: L(7, 'xx'), 15: L(7, 'xx'), 16: L(7, 'xx') },
    side: { 12: L(8, 'ww'), 13: L(9, 'x'), 14: L(9, 'x') },
  },
  cracha: { down: { 12: L(5, 'x....x'), 13: L(6, 'x..x'), 14: L(7, 'nn'), 15: L(7, 'nn') } },
  prancheta: {
    down: { 13: L(13, 'ii'), 14: L(12, 'owwo'), 15: L(12, 'owwo'), 16: L(12, 'owwo'), 17: L(12, 'occo'), 18: L(12, 'oooo') },
    side: { 13: L(12, 'ii'), 14: L(11, 'owwo'), 15: L(11, 'owwo'), 16: L(11, 'owwo'), 17: L(11, 'oooo') },
  },
  caneca: {
    down: { 13: L(13, 'v'), 14: L(14, 'v'), 15: L(12, 'ommo'), 16: L(12, 'ommm'), 17: L(12, 'ommo'), 18: L(13, 'oo') },
    side: { 13: L(12, 'v'), 14: L(13, 'v'), 15: L(11, 'ommo'), 16: L(11, 'ommm'), 17: L(11, 'ommo'), 18: L(12, 'oo') },
  },
  maleta: {
    down: { 17: L(12, 'o.o'), 18: L(11, 'ooooo'), 19: L(11, 'occco'), 20: L(11, 'oiiio'), 21: L(11, 'ooooo') },
    side: { 17: L(10, 'o.o'), 18: L(9, 'ooooo'), 19: L(9, 'occco'), 20: L(9, 'oiiio'), 21: L(9, 'ooooo') },
  },
  colete: {
    down: { 13: L(3, 'cc......cc'), 14: L(3, 'cyc....cyc'), 15: L(3, 'cc......cc') },
    up: { 13: L(3, 'cccccccccc'), 14: L(3, 'yyyyyyyyyy'), 15: L(3, 'cccccccccc') },
    side: { 13: L(3, 'cccccccc'), 14: L(3, 'yyyyyyyy'), 15: L(3, 'cccccccc') },
  },
};

export interface CharDef { hair: string; acc: string[]; pal: Record<string, string> }

const skin = (s: string, d: string) => ({ s, d, b: '#e8957f' });
const TAN = skin('#d9a066', '#b07a4a'), LIGHT = skin(SKIN, '#d9a066'), BROWN = skin('#c98b5e', '#8f5b3a');
const base = { o: C.k, e: C.k, f: '#3a2a3a' };
/** roupa: t cor, u sombra, p calça, q sombra da calça; T (brilho do ombro) sai da própria cor */
const cloth = (t: string, u: string, p: string, q: string) => ({ t, u, p, q });

export const CHARS: Record<string, CharDef> = {
  // avatares
  avCadastro: { hair: 'curto+coque', acc: ['oculos', 'cracha', 'prancheta'],
    pal: { ...base, ...LIGHT, ...cloth(C.g, C.t, C.db, '#1f2a58'), h: '#7a4a2a', j: '#a0693d', g: C.r,
           x: C.r, n: C.y, w: C.w, c: '#8a5a2b', i: C.l } },
  avTi: { hair: 'espetado', acc: ['fone', 'caneca'],
    pal: { ...base, ...TAN, ...cloth(C.dg, '#262b44', C.b, '#2c4596'), h: '#2b2233', j: '#4a3b5c',
           a: C.gr, r: C.r, m: C.w, v: C.l } },
  avDiretor: { hair: 'careca', acc: ['bigode', 'gravata', 'maleta'],
    pal: { ...base, ...LIGHT, ...cloth('#2a3050', '#1c2038', '#2a3050', '#1c2038'), j: '#fde2c8', g: C.l, m: '#8a8a9a',
           w: C.w, x: C.r, c: '#8a5a2b', i: '#5f3c1c' } },
  // NPCs
  jorge:  { hair: 'curto', acc: ['bigode'], pal: { ...base, ...TAN, ...cloth(C.t, '#1b5a60', C.dg, '#262b44'), h: C.l, j: C.w, m: C.l } },
  ana:    { hair: 'longo', acc: [], pal: { ...base, ...LIGHT, ...cloth(C.r, '#8e3044', C.db, '#1f2a58'), h: C.pu, j: '#8e4a8e' } },
  carlos: { hair: 'capacete', acc: ['colete'], pal: { ...base, ...BROWN, ...cloth(C.gr, '#465670', C.db, '#1f2a58'), h: C.k, j: C.w, y: C.y, c: C.o } },
  helena: { hair: 'longo', acc: [], pal: { ...base, ...LIGHT, ...cloth(C.l, '#6f8aa0', C.dg, '#262b44'), h: '#3a2a3a', j: '#5c4560' } },
  rosa:   { hair: 'curto', acc: ['colete'], pal: { ...base, ...BROWN, ...cloth(C.g, '#257a4a', C.db, '#1f2a58'), h: C.k, j: C.dg, y: C.y, c: C.o } },
  marta:  { hair: 'longo', acc: ['oculos'], pal: { ...base, ...LIGHT, ...cloth(C.pu, '#3f1a3f', C.db, '#1f2a58'), h: '#2b2233', j: '#4a3b5c', g: '#c8c8e0' } },
  cfo:    { hair: 'longo', acc: ['oculos'], pal: { ...base, ...LIGHT, ...cloth('#7a2448', '#4a1530', C.k, '#0e0f18'), h: '#b0602e', j: '#e0a060', g: C.y } },
  sergio: { hair: 'curto', acc: ['oculos', 'gravata'], pal: { ...base, ...BROWN, ...cloth(C.w, '#c0c8d8', C.dg, '#262b44'), h: '#3a3a4a', j: '#6a6a7a', g: C.k, w: C.w, x: C.b } },
  igor:   { hair: 'espetado', acc: ['oculos'], pal: { ...base, ...LIGHT, ...cloth(C.w, '#c0c8d8', '#5a4a3a', '#3a2e24'), h: '#8a5a2b', j: '#b07a4a', g: C.k } },
  otavio: { hair: 'curto', acc: ['oculos', 'cracha'], pal: { ...base, ...TAN, ...cloth('#3a5f8a', '#24405e', C.dg, '#262b44'), h: '#2b2233', j: '#4a3b5c', g: C.k, n: C.y, w: C.w, x: C.r } },
  paula:  { hair: 'curto+coque', acc: ['prancheta'], pal: { ...base, ...BROWN, ...cloth(C.o, '#b0522c', C.db, '#1f2a58'), h: '#1c1420', j: '#3a2a3a', c: '#8a5a2b', i: C.l, w: C.w } },
  bruno:  { hair: 'curto', acc: ['fone'], pal: { ...base, ...LIGHT, ...cloth(C.dg, '#262b44', C.k, '#0e0f18'), h: C.o, j: C.y, a: C.gr, r: C.lb } },
};

function overlay(rows: string[], o: Record<number, string> | undefined) {
  if (!o) return;
  for (const [k, s] of Object.entries(o)) {
    const i = +k, cur = [...rows[i]];
    [...s].forEach((ch, x) => { if (ch !== '.' && x < 16) cur[x] = ch; });
    rows[i] = cur.join('');
  }
}

/** frame: 0 parado, 1 passo esquerdo, 2 passo direito, 3 piscando */
export function charRows(id: string, facing: Facing, frame: 0 | 1 | 2 | 3 = 0): string[] {
  const def = CHARS[id], r = BASE[facing].slice();
  for (const h of def.hair.split('+')) overlay(r, HAIR[h][facing]);
  for (const a of def.acc) overlay(r, ACC[a][facing]);
  if (frame === 3) {   // piscada: olhos viram linha de pele
    r[6] = r[6].replace(/e/g, 'd'); r[7] = r[7].replace(/e/g, 'd');
    return r;
  }
  if (frame === 1 || frame === 2) {
    // um pé sobe 1 px (ocupa a linha da canela); o outro fica no chão
    const left = frame === 1, mix = (a: string, b: string) => left ? a.slice(0, 8) + b.slice(8) : b.slice(0, 8) + a.slice(8);
    r[21] = mix(r[22], r[21]);
    r[22] = mix(r[23], r[22]);
    r[23] = mix('.'.repeat(16), r[23]);
  }
  return r;
}
