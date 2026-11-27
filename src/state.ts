// Estado da partida. Sem Phaser: pode ser usado nos testes.
import type { Chapter } from './data/types';
import { ENEMIES } from './data/enemies';
import { SFX } from './sfx';

export interface GameState {
  hp: number; shownHp: number; maxHp: number; lvl: number; coffee: number;
  skills: string[]; flags: Record<string, boolean>;
  wins: number; quality: number; quizOk: number; turns: number;
  lessons: { title: string; text: string[] }[];
  p: { x: number; y: number; dir: Dir };
}
export type Dir = 'up' | 'down' | 'left' | 'right';

export const G = {} as GameState;
/** capítulo em jogo e mapa com as portas já abertas */
export const run = { ch: null as unknown as Chapter, chi: 0, map: [] as string[][] };

export function newGame() {
  Object.assign(G, {
    hp:30, shownHp:30, maxHp:30, lvl:1, coffee:3, skills:['padronizar', 'validar'], flags:{},
    wins:0, quality:40, quizOk:0, turns:0, lessons:[], p:{ x:9, y:13, dir:'up' },
  });
}

export function beginChapter(ch: Chapter, i: number, carry: boolean) {
  run.ch = ch; run.chi = i;
  run.map = ch.map.map(r => r.split(''));
  ch.ents.forEach(e => { e.gone = false; });
  if (!carry && i === 1) { G.lvl = 5; G.maxHp = 50; G.skills = ['padronizar', 'validar', 'mesclar', 'workflow', 'governanca']; }
  Object.assign(G, { hp:G.maxHp, shownHp:G.maxHp, coffee:3, flags:{}, wins:0, quality:40, quizOk:0, turns:0 });
  G.p = { x:ch.start.x, y:ch.start.y, dir:'up' };
}

export const has = (id: string) => G.skills.includes(id);
export function learn(id: string) { if (!has(id)) G.skills.push(id); SFX.learn(); }
/** quantos problemas (sem o chefe) a Helena exige antes de abrir a porta */
export const need = () => run.ch.ents.filter(e => e.enemy && !ENEMIES[e.enemy].boss).length;
export const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
export function shuffle<T>(list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) { const j = rnd(0, i); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}
