import { describe, it, expect, beforeEach } from 'vitest';
import { isDone, complete, unlocked, resetProgress, govChapter } from '../src/progresso';
import { CHAPTERS } from '../src/data/chapters';
import { DEBRIEFS } from '../src/debriefs';

const ANALISE = CHAPTERS.map((_, i) => i);
const GOV = [-1, -2, -3];

beforeEach(() => resetProgress());

describe('liberação das fases', () => {
  it('no começo, só a primeira fase de cada módulo está liberada', () => {
    expect(ANALISE.map((_, i) => unlocked(ANALISE, i))).toEqual([true, false, false]);
    expect(GOV.map((_, i) => unlocked(GOV, i))).toEqual([true, false, false]);
  });
  it('concluir uma fase libera só a seguinte do mesmo módulo', () => {
    complete(0);
    expect(unlocked(ANALISE, 1)).toBe(true);
    expect(unlocked(ANALISE, 2)).toBe(false);
    expect(unlocked(GOV, 1)).toBe(false);
    complete(-1); complete(-2);
    expect(unlocked(GOV, 2)).toBe(true);
  });
  it('pular uma fase não libera a de depois', () => {
    complete(1);
    expect(unlocked(ANALISE, 1)).toBe(false);
    expect(unlocked(ANALISE, 2)).toBe(true);   // a 3 depende só da 2 ter sido concluída
  });
  it('a chave do debriefing aponta para a fase certa da Governança', () => {
    for (const key of Object.keys(DEBRIEFS)) expect(GOV).toContain(govChapter(key));
    expect(govChapter('fase2')).toBe(-2);
  });
  it('concluir é idempotente', () => {
    complete(-1); complete(-1);
    expect(isDone(-1)).toBe(true);
  });
});
