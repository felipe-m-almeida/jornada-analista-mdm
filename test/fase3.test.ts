import { describe, it, expect, beforeEach } from 'vitest';
import { A, newAcademy, startFase3, sampleOrder, collectSample, sampled, Workshop, workshopOutcome, choose, hear, WS_THRESHOLD } from '../src/governanca';
import { SAMPLES, WORKSHOP, RIGOR, DEBRIEF3 } from '../src/data/fase3';
import { FASE3 } from '../src/data/fase3Mapa';
import { DECISIONS, isLocked } from '../src/decisoes';
import { MEETINGS } from '../src/reunioes';
import { DEBRIEFS } from '../src/debriefs';
import { inquiryFor } from '../src/investigacoes';
import { CHARS } from '../src/characters';
import { SOLID } from '../src/tiles';
import { wrap } from '../src/gfx';

const collectAll = (right: boolean) => Object.values(SAMPLES).forEach(s => collectSample(s, right ? s.right : (s.right + 1) % 3));
/** joga a oficina escolhendo, em cada rodada, a regra que sobe mais o equilíbrio */
function bestWorkshop() {
  const w = new Workshop(WORKSHOP);
  while (!w.done) {
    const r = w.current, gain = (o: typeof r.options[number]) => Math.min(w.eng + o.eng, w.com + o.com);
    w.play([...r.options].sort((a, b) => gain(b) - gain(a))[0].id);
  }
  return w;
}

beforeEach(() => { newAcademy(); startFase3(false); });

describe('conteúdo da fase 3', () => {
  it('cada amostra tem 3 saídas, a certa válida e as erradas sem entregar pelo tamanho', () => {
    for (const s of Object.values(SAMPLES)) {
      expect(s.options).toHaveLength(3);
      expect(s.right).toBeLessThan(3);
      for (const o of s.options) expect(Math.abs(o.length - s.options[s.right].length), o).toBeLessThanOrEqual(12);
      expect(wrap(s.finding, 280).length, s.id).toBeLessThanOrEqual(3);
    }
  });
  it('toda regra que depende de amostra aponta para uma que existe, e cada amostra sustenta uma regra', () => {
    const needs = WORKSHOP.flatMap(r => r.options.map(o => o.needs).filter(Boolean));
    for (const n of needs) expect(SAMPLES[n!], n).toBeDefined();
    expect(new Set(needs).size).toBe(Object.keys(SAMPLES).length);
  });
  it('quem fala na oficina e quem dá dica existe no mapa', () => {
    const npcs = FASE3.ents.map(e => e.pal);
    for (const r of WORKSHOP) {
      expect(CHARS[r.char], r.who).toBeDefined();
      expect(npcs, r.hintFrom).toContain(r.hintFrom);
    }
    expect(CHARS.igor).toBeDefined();
  });
  it('as regras cabem na lista da reunião, o detalhe no painel, e fala + dica na caixa', () => {
    for (const r of WORKSHOP) {
      expect(wrap(r.text, 296).length + Math.min(2, wrap('Dica: ' + r.hint, 296).length), r.text).toBeLessThanOrEqual(4);
      for (const o of r.options) {
        expect(o.label.length, o.label).toBeLessThanOrEqual(34);
        expect(wrap(o.detail, 296).length, o.id).toBeLessThanOrEqual(3);
      }
    }
  });
  it('amostras e NPCs ficam em casas livres e alcançáveis, com a porta aberta', () => {
    const map = FASE3.map.map(r => r.split(''));
    map[FASE3.door.y][FASE3.door.x] = '.';
    const ents = new Set(FASE3.ents.map(e => `${e.x},${e.y}`));
    const seen = new Set<string>(), todo = [[FASE3.start.x, FASE3.start.y]];
    while (todo.length) {
      const [x, y] = todo.pop()!, k = `${x},${y}`;
      if (seen.has(k) || SOLID.includes(map[y][x]) || ents.has(k)) continue;
      seen.add(k); todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    for (const e of FASE3.ents) {
      const name = e.pal ?? e.sample;
      expect(SOLID.includes(map[e.y][e.x]), `${name} em casa sólida`).toBe(false);
      expect([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has(`${e.x + dx},${e.y + dy}`)), `${name} inalcançável`).toBe(true);
    }
  });
  it('cada sala tem no máximo uma amostra', () => {
    for (const z of FASE3.zones.filter(z => z.name !== 'Chão de Fábrica')) {
      const inside = FASE3.ents.filter(e => e.sample && e.x >= z.x0 && e.x <= z.x1 && e.y >= z.y0 && e.y <= z.y1);
      expect(inside.length, z.name).toBeLessThanOrEqual(1);
    }
  });
  it('a tela de regras de toda reunião cabe na caixa', () => {
    collectAll(true);
    for (const [k, make] of Object.entries(MEETINGS)) {
      const it = make().intro;
      expect(wrap(it.text, 296).length, k).toBeLessThanOrEqual(3);
      expect(it.rules.length, k).toBeLessThanOrEqual(8);
      for (const [r] of it.rules) expect(r.length, `${k}: ${r}`).toBeLessThanOrEqual(34);
    }
  });
  it('os textos do debriefing cabem na página', () => {
    for (const t of DEBRIEF3.concept) expect(wrap(t, 288).length, t).toBeLessThanOrEqual(6);
  });
});

describe('começo da fase 3: as escolhas de antes voltam', () => {
  it('sem as fases anteriores, começa com posse por grupo e a Helena como sponsor', () => {
    expect(A.model).toBe('grupos');
    expect(A.sponsor).toBe('helena');
    expect(A.orcamento).toBe(45);
  });
  it('começar por material põe a Engenharia mais perto; o CFO como sponsor ajuda os dois', () => {
    const base = new Workshop(WORKSHOP);
    newAcademy(); A.domain = 'material'; A.sponsor = 'cfo'; startFase3(true);
    const w = new Workshop(WORKSHOP);
    expect(w.eng).toBe(base.eng + 15);
    expect(w.com).toBe(base.com + 5);
  });
  it('o impasse da fase 2 deixa Compras desconfiada', () => {
    newAcademy(); A.acordo = { id: 'minimo', title: '', text: '', orcamento: 0, capital: 0 }; startFase3(true);
    expect(new Workshop(WORKSHOP).com).toBe(30);
  });
  it('as dicas da fase 2 não valem na fase 3', () => {
    newAcademy(); hear('helena'); startFase3(true);
    expect(A.heard).toHaveLength(0);
  });
});

describe('amostras', () => {
  it('a resposta certa muda de posição e o resultado fica registrado', () => {
    for (let run = 0; run < 100; run++) {
      newAcademy();
      const pos = Object.values(SAMPLES).map(s => sampleOrder(s).indexOf(s.right));
      for (let i = 1; i < pos.length; i++) expect(pos[i]).not.toBe(pos[i - 1]);
    }
    collectSample(SAMPLES.tempo, SAMPLES.tempo.right);
    expect(sampled('tempo')).toBe(true);
    collectSample(SAMPLES.duplicado, (SAMPLES.duplicado.right + 1) % 3);
    expect(sampled('duplicado')).toBe(false);
  });
  it('a investigação mostra o tipo de regra quando acerta', () => {
    const q = inquiryFor({ x: 0, y: 0, sample: 'tempo' });
    const res = q.answer(q.options.indexOf(SAMPLES.tempo.options[SAMPLES.tempo.right]));
    expect(res.right).toBe(true);
    expect(res.card.head).toBe('TIPO: PROCEDIMENTO');
  });
});

describe('oficina da política', () => {
  it('com as 4 amostras e a regra dosada pelo risco, a política é assinada', () => {
    collectAll(true);
    const w = bestWorkshop();
    expect(w.eng).toBe(85); expect(w.com).toBe(85);
    expect(w.close().id).toBe('total');
    expect(A.regras).toHaveLength(4);
  });
  it('sem as amostras, as mesmas regras valem metade e a política sai com ressalvas', () => {
    collectAll(false);
    const w = new Workshop(WORKSHOP);
    ['padrao', 'critico', 'sla', 'busca'].forEach(id => w.play(id));
    expect(w.score).toBeGreaterThanOrEqual(WS_THRESHOLD.piloto);
    expect(w.score).toBeLessThan(WS_THRESHOLD.total);
  });
  it('agradar só a Engenharia afunda o equilíbrio', () => {
    collectAll(true);
    const w = new Workshop(WORKSHOP);
    ['completa', 'todos', 'semprazo', 'aprova'].forEach(id => w.play(id));
    expect(w.eng).toBeGreaterThan(90);
    expect(w.close().id).toBe('minimo');
  });
  it('alternar entre agradar um e outro também não assina', () => {
    collectAll(true);
    const w = new Workshop(WORKSHOP);
    ['completa', 'nenhum', 'direto', 'aprova'].forEach(id => w.play(id));
    expect(w.close().id).toBe('minimo');
  });
  it('faixas do resultado', () => {
    expect(workshopOutcome(WS_THRESHOLD.total).id).toBe('total');
    expect(workshopOutcome(WS_THRESHOLD.total - 1).id).toBe('piloto');
    expect(workshopOutcome(WS_THRESHOLD.piloto - 1).id).toBe('minimo');
  });
  it('a cena recebe as regras embaralhadas e explica o resultado', () => {
    collectAll(true);
    const mt = MEETINGS.fase3();
    expect(mt.options().map(o => o.id).sort()).toEqual(WORKSHOP[0].options.map(o => o.id).sort());
    const r = mt.play('padrao');
    expect(r.mood).toBe('good');
    expect(r.why).toContain('amostra');
    expect(mt.score).toBe(50);
  });
});

describe('decisão e debriefing', () => {
  it('o nome de cada opção cabe na caixa da decisão', () => {
    for (const o of [...RIGOR]) expect(o.name.length, o.name).toBeLessThanOrEqual(11);
  });
  it('rigor por criticidade fica travado sem orçamento para classificar', () => {
    const crit = RIGOR.find(r => r.id === 'criticidade')!;
    A.orcamento = 10; expect(isLocked(crit)).toBe(true);
    A.orcamento = 15; expect(isLocked(crit)).toBe(false);
  });
  it('a oficina leva à decisão, e a decisão ao debriefing', () => {
    expect(MEETINGS.fase3().close().next).toEqual({ scene: 'Decision', data: { key: 'fase3-rigor' } });
    expect(DECISIONS['fase3-rigor']().next).toEqual({ scene: 'Debrief', data: { key: 'fase3' } });
  });
  it('o debriefing mostra a política escrita, regra a regra', () => {
    collectAll(true);
    const w = bestWorkshop(); w.close();
    choose('rigor', 'criticidade', RIGOR[2].effects);
    const d = DEBRIEFS.fase3();
    const pol = d.pages.find(p => p.title === 'A POLÍTICA DE MATERIAL')!;
    expect(pol.lines.filter(l => l.text.startsWith('+'))).toHaveLength(4);
    expect(d.next.scene).toBe('Title');
  });
});
