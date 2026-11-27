import { describe, it, expect, beforeEach } from 'vitest';
import { A, newAcademy, collect, hear, Meeting, outcomeOf, decide, answerOrder, PROMISE_ID, STALL_ID, THRESHOLD } from '../src/governanca';
import { wrap } from '../src/gfx';
import { SYMPTOMS, OBJECTIONS, DOMAINS } from '../src/data/fase1';
import { FASE1, NEED_EVIDENCE } from '../src/data/fase1Mapa';
import { ENEMIES } from '../src/data/enemies';
import { CHARS } from '../src/characters';
import { SOLID } from '../src/tiles';

const all = (right: boolean) => Object.values(SYMPTOMS).forEach(s => collect(s, right));
/** joga a reunião escolhendo, em cada rodada, a evidência do tipo pedido (forte primeiro) */
function bestPlay(m: Meeting) {
  while (!m.done) {
    const want = m.objection.wants;
    const opts = m.options().filter(o => o.ev?.type === want).sort((a, b) => +b.ev!.strong - +a.ev!.strong);
    m.play(opts[0]?.id ?? STALL_ID);
  }
  return m.close();
}

beforeEach(() => newAcademy());

describe('conteúdo da fase 1', () => {
  it('cada sintoma tem sprite, causa certa válida e evidência dos dois jeitos', () => {
    for (const s of Object.values(SYMPTOMS)) {
      expect(ENEMIES[s.id], s.id).toBeDefined();
      expect(s.right).toBeGreaterThanOrEqual(0);
      expect(s.right).toBeLessThan(s.causes.length);
      expect(s.evidence.strong.length).toBeGreaterThan(s.evidence.weak.length);
    }
  });
  it('as evidências cobrem todos os tipos que as objeções pedem', () => {
    const types = Object.values(SYMPTOMS).map(s => s.evidence.type);
    for (const o of OBJECTIONS) expect(types, o.text).toContain(o.wants);
    for (const o of OBJECTIONS) expect(CHARS[o.char], o.who).toBeDefined();
  });
  it('quem dá cada dica está no mapa', () => {
    const npcs = FASE1.ents.map(e => e.pal);
    for (const o of OBJECTIONS) expect(npcs, o.hintFrom).toContain(o.hintFrom);
  });
  it('sintomas e NPCs ficam em casas livres e alcançáveis', () => {
    const map = FASE1.map.map(r => r.split(''));
    map[FASE1.door.y][FASE1.door.x] = '.';
    const seen = new Set<string>(), todo = [[FASE1.start.x, FASE1.start.y]];
    const ents = new Set(FASE1.ents.map(e => `${e.x},${e.y}`));
    while (todo.length) {
      const [x, y] = todo.pop()!, k = `${x},${y}`;
      if (seen.has(k) || SOLID.includes(map[y][x]) || ents.has(k)) continue;
      seen.add(k);
      todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    for (const e of FASE1.ents) {
      expect(SOLID.includes(map[e.y][e.x]), `${e.pal ?? e.symptom} em casa sólida`).toBe(false);
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has(`${e.x + dx},${e.y + dy}`));
      expect(near, `${e.pal ?? e.symptom} inalcançável`).toBe(true);
    }
  });
});

describe('investigação e escuta', () => {
  it('a resposta certa muda de letra: nunca a mesma em dois sintomas seguidos, e as 3 letras aparecem', () => {
    for (let run = 0; run < 200; run++) {
      newAcademy();
      const pos = Object.values(SYMPTOMS).map(s => { const o = answerOrder(s); expect(o.slice().sort()).toEqual([0, 1, 2]); return o.indexOf(s.right); });
      for (let i = 1; i < pos.length; i++) expect(pos[i]).not.toBe(pos[i - 1]);
      expect(new Set(pos.slice(0, 3)).size).toBe(3);
    }
  });
  it('o mesmo sintoma mantém a posição na mesma partida', () => {
    const s = SYMPTOMS.campo;
    expect(answerOrder(s).indexOf(s.right)).toBe(answerOrder(s).indexOf(s.right));
  });
  it('as alternativas erradas não são muito mais curtas que a certa (não dá para chutar pelo tamanho)', () => {
    for (const s of Object.values(SYMPTOMS)) for (const c of s.causes)
      expect(Math.abs(c.length - s.causes[s.right].length), c).toBeLessThanOrEqual(12);
  });
  it('a evidência forte cabe no painel da reunião (3 linhas)', () => {
    for (const s of Object.values(SYMPTOMS)) expect(wrap(s.evidence.strong, 296).length, s.id).toBeLessThanOrEqual(3);
  });
  it('acertar a causa dá evidência forte; errar dá fraca; repetir substitui', () => {
    expect(collect(SYMPTOMS.desc, true).strong).toBe(true);
    expect(collect(SYMPTOMS.desc, false).strong).toBe(false);
    expect(A.evidences).toHaveLength(1);
  });
  it('ouvir uma área sobe a confiança só na primeira vez', () => {
    expect(hear('jorge', 'operacao')).toBe(true);
    expect(hear('jorge', 'operacao')).toBe(false);
    expect(A.confianca.operacao).toBe(55);
  });
  it(`a Helena exige ${NEED_EVIDENCE} evidências antes de abrir a diretoria`, () => {
    expect(NEED_EVIDENCE).toBeLessThanOrEqual(Object.keys(SYMPTOMS).length);
  });
});

describe('reunião com a diretoria', () => {
  it('4 evidências fortes no tipo certo aprovam o programa inteiro', () => {
    all(true);
    const m = new Meeting(OBJECTIONS, A.evidences);
    const out = bestPlay(m);
    expect(m.score).toBe(100);
    expect(out.id).toBe('total');
    expect(A.orcamento).toBe(100);
    expect(A.capital).toBe(70);
  });
  it('evidências fracas no tipo certo ficam no piloto', () => {
    all(false);
    const out = bestPlay(new Meeting(OBJECTIONS, A.evidences));
    expect(out.id).toBe('piloto');
    expect(A.orcamento).toBe(60);
  });
  it('argumento fora do que foi pedido quase não convence e gasta capital', () => {
    all(true);
    const m = new Meeting(OBJECTIONS, A.evidences);
    const wrong = m.options().find(o => o.ev && o.ev.type !== m.objection.wants)!;
    const r = m.play(wrong.id);
    expect(r.kind).toBe('fora');
    expect(m.score).toBe(5);
    expect(A.capital).toBe(45);
  });
  it('a promessa convence um pouco, só pode ser feita uma vez e fica registrada', () => {
    all(true);
    const m = new Meeting(OBJECTIONS, A.evidences);
    expect(m.play(PROMISE_ID).delta).toBe(10);
    expect(A.promessa).toBe(true);
    expect(m.options().some(o => o.id === PROMISE_ID)).toBe(false);
    expect(() => m.play(PROMISE_ID)).toThrow();
  });
  it('cada evidência só pode ser usada uma vez', () => {
    all(true);
    const m = new Meeting(OBJECTIONS, A.evidences);
    m.play('gemeos');
    expect(() => m.play('gemeos')).toThrow();
  });
  it('só com 3 evidências fortes ainda dá para aprovar, desde que no tipo certo', () => {
    ['gemeos', 'planilha', 'campo'].forEach(id => collect(SYMPTOMS[id], true));
    const out = bestPlay(new Meeting(OBJECTIONS, A.evidences));
    expect(out.id).toBe('total');   // 25 + 0 (sem operacional) + 25 + 25
  });
  it('a dica só aparece para quem ouviu a pessoa certa', () => {
    const m = new Meeting(OBJECTIONS, []);
    expect(m.hintKnown()).toBe(false);
    hear(OBJECTIONS[0].hintFrom);
    expect(m.hintKnown()).toBe(true);
  });
  it('faixas de resultado', () => {
    expect(outcomeOf(THRESHOLD.total).id).toBe('total');
    expect(outcomeOf(THRESHOLD.total - 1).id).toBe('piloto');
    expect(outcomeOf(THRESHOLD.piloto).id).toBe('piloto');
    expect(outcomeOf(THRESHOLD.piloto - 1).id).toBe('minimo');
  });
});

describe('decisão do primeiro domínio', () => {
  it('cada domínio troca um ganho por um custo, sem opção dominante', () => {
    const results = DOMAINS.map(d => {
      newAcademy(); A.orcamento = 60; decide(d);
      return { id: d.id, capital: A.capital, orcamento: A.orcamento, ...A.confianca };
    });
    // nenhuma opção é melhor ou igual às outras em tudo
    for (const a of results) {
      const keys = Object.keys(a).filter(k => k !== 'id') as (keyof typeof a)[];
      const dominates = results.filter(b => b !== a).every(b => keys.every(k => (a[k] as number) >= (b[k] as number)));
      expect(dominates, a.id).toBe(false);
    }
  });
  it('recursos ficam entre 0 e 100', () => {
    A.orcamento = 10; decide(DOMAINS.find(d => d.id === 'material')!);
    expect(A.orcamento).toBe(0);
    expect(A.domain).toBe('material');
  });
});
