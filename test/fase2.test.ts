import { describe, it, expect, beforeEach } from 'vitest';
import { A, newAcademy, startFase2, mapField, ownerOrder, mapped, Mediation, mediationOutcome, choose, hear, MED_THRESHOLD } from '../src/governanca';
import { FIELDS, MEDIATION, MODELS, SPONSORS } from '../src/data/fase2';
import { OBJECTIONS } from '../src/data/fase1';
import { FASE2 } from '../src/data/fase2Mapa';
import { DECISIONS, isLocked } from '../src/decisoes';
import { MEETINGS } from '../src/reunioes';
import { raci, DEBRIEFS } from '../src/debriefs';
import { CHARS } from '../src/characters';
import { SPR, PAL } from '../src/sprites';
import { SOLID } from '../src/tiles';
import { wrap } from '../src/gfx';

const mapAll = (right: boolean) => Object.values(FIELDS).forEach(f => mapField(f, right ? f.right : (f.right + 1) % 3));
/** joga a mediação escolhendo, em cada rodada, a proposta de maior acordo */
function bestMediation() {
  const m = new Mediation(MEDIATION);
  while (!m.done) m.play([...m.current.options].sort((a, b) => b.acordo - a.acordo)[0].id);
  return m;
}

beforeEach(() => { newAcademy(); startFase2(true); });

describe('conteúdo da fase 2', () => {
  it('cada grupo de campos tem 3 áreas e um dono válido', () => {
    for (const f of Object.values(FIELDS)) {
      expect(f.options).toHaveLength(3);
      expect(f.right).toBeGreaterThanOrEqual(0);
      expect(f.right).toBeLessThan(3);
    }
  });
  it('toda proposta que depende de mapeamento aponta para um grupo que existe', () => {
    for (const r of MEDIATION) for (const o of r.options) for (const n of o.needs ?? []) expect(FIELDS[n], n).toBeDefined();
  });
  it('quem fala na mediação e quem dá dica existe', () => {
    const npcs = FASE2.ents.map(e => e.pal);
    for (const r of MEDIATION) {
      expect(CHARS[r.char], r.who).toBeDefined();
      expect(npcs, r.hintFrom).toContain(r.hintFrom);
    }
    expect(SPR.pasta).toBeDefined(); expect(PAL.pasta).toBeDefined(); expect(CHARS.sergio).toBeDefined();
  });
  it('as propostas cabem na lista da reunião e o detalhe cabe no painel', () => {
    for (const r of MEDIATION) for (const o of r.options) {
      expect(o.label.length, o.label).toBeLessThanOrEqual(34);
      expect(wrap(o.detail, 296).length, o.id).toBeLessThanOrEqual(3);
    }
  });
  it('fala e dica de cada rodada cabem juntas na caixa (4 linhas), nas duas fases', () => {
    const rounds = [...MEDIATION.map(r => [r.text, r.hint]), ...OBJECTIONS.map(o => [o.text, o.hint])];
    for (const [text, hint] of rounds) expect(wrap(text, 296).length + Math.min(2, wrap('Dica: ' + hint, 296).length), text).toBeLessThanOrEqual(4);
  });
  it('pastas e NPCs ficam em casas livres e alcançáveis, com a porta aberta', () => {
    const map = FASE2.map.map(r => r.split(''));
    map[FASE2.door.y][FASE2.door.x] = '.';
    const ents = new Set(FASE2.ents.map(e => `${e.x},${e.y}`));
    const seen = new Set<string>(), todo = [[FASE2.start.x, FASE2.start.y]];
    while (todo.length) {
      const [x, y] = todo.pop()!, k = `${x},${y}`;
      if (seen.has(k) || SOLID.includes(map[y][x]) || ents.has(k)) continue;
      seen.add(k); todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    for (const e of FASE2.ents) {
      const name = e.pal ?? e.field;
      expect(SOLID.includes(map[e.y][e.x]), `${name} em casa sólida`).toBe(false);
      expect([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has(`${e.x + dx},${e.y + dy}`)), `${name} inalcançável`).toBe(true);
    }
  });
  it('cada sala tem no máximo uma pasta', () => {
    const rooms = FASE2.zones.filter(z => z.name !== 'Chão de Fábrica');
    for (const z of rooms) {
      const inside = FASE2.ents.filter(e => e.field && e.x >= z.x0 && e.x <= z.x1 && e.y >= z.y0 && e.y <= z.y1);
      expect(inside.length, z.name).toBeLessThanOrEqual(1);
    }
  });
});

describe('começo da fase 2: as escolhas da fase 1 voltam', () => {
  it('sem a fase 1, começa com um piloto aprovado', () => {
    startFase2(false);
    expect(A.orcamento).toBe(60);
    expect(A.outcome?.id).toBe('piloto');
  });
  it('a promessa da fase 1 é cobrada uma vez e custa capital', () => {
    newAcademy(); A.promessa = true; A.capital = 50;
    const ev = startFase2(true);
    expect(ev.some(e => e.who.startsWith('Rita'))).toBe(true);
    expect(A.capital).toBe(40);
    startFase2(true);
    expect(A.capital).toBe(40);
  });
  it('quem começou por fornecedor chega com a Marta aberta ao acordo', () => {
    newAcademy(); A.domain = 'fornecedor'; startFase2(true);
    expect(new Mediation(MEDIATION).score).toBe(10);
  });
  it('as dicas da fase 1 não valem na fase 2', () => {
    newAcademy(); hear('helena'); startFase2(true);
    expect(A.heard).toHaveLength(0);
  });
});

describe('mapeamento', () => {
  it('a área certa muda de posição e o resultado fica registrado', () => {
    for (let run = 0; run < 100; run++) {
      newAcademy();
      const pos = Object.values(FIELDS).map(f => ownerOrder(f).indexOf(f.right));
      for (let i = 1; i < pos.length; i++) expect(pos[i]).not.toBe(pos[i - 1]);
    }
    mapField(FIELDS.fiscais, FIELDS.fiscais.right);
    expect(mapped('fiscais')).toBe(true);
    mapField(FIELDS.bancarios, 0);
    expect(mapped('bancarios')).toBe(false);
  });
});

describe('mediação', () => {
  it('com tudo mapeado e a posse separada por grupo de campos, o acordo é firmado', () => {
    mapAll(true);
    const m = bestMediation();
    expect(m.score).toBe(90);
    expect(m.close().id).toBe('total');
  });
  it('sem o mapeamento, a mesma proposta vale metade e o acordo fica parcial', () => {
    mapAll(false);
    const m = bestMediation();
    expect(m.score).toBe(45);
    expect(m.close().id).toBe('piloto');
  });
  it('dar tudo a uma área não firma acordo', () => {
    mapAll(true);
    const m = new Mediation(MEDIATION);
    m.play('tudo'); m.play('gargalo'); m.play('compras');
    expect(m.close().id).toBe('minimo');
  });
  it('faixas do resultado', () => {
    expect(mediationOutcome(MED_THRESHOLD.total).id).toBe('total');
    expect(mediationOutcome(MED_THRESHOLD.total - 1).id).toBe('piloto');
    expect(mediationOutcome(MED_THRESHOLD.piloto - 1).id).toBe('minimo');
  });
  it('a cena recebe as propostas embaralhadas e uma explicação do resultado', () => {
    mapAll(true);
    const mt = MEETINGS.fase2();
    expect(mt.options().map(o => o.id).sort()).toEqual(MEDIATION[0].options.map(o => o.id).sort());
    const r = mt.play('registro');
    expect(r.mood).toBe('good');
    expect(r.why).toContain('grupo de campos');
  });
});

describe('decisões e RACI', () => {
  it('posse por grupo fica travada sem orçamento para o steward', () => {
    const grupos = MODELS.find(m => m.id === 'grupos')!;
    A.orcamento = 10; expect(isLocked(grupos)).toBe(true);
    A.orcamento = 20; expect(isLocked(grupos)).toBe(false);
  });
  it('a decisão do modelo leva à do sponsor, e a do sponsor ao debriefing', () => {
    expect(DECISIONS['fase2-modelo']().next.data).toEqual({ key: 'fase2-sponsor' });
    expect(DECISIONS['fase2-sponsor']().next).toEqual({ scene: 'Debrief', data: { key: 'fase2' } });
    expect(SPONSORS).toHaveLength(2);
  });
  it('na posse por grupo, a RACI usa o dono que o jogador mapeou e marca o errado', () => {
    mapAll(true); mapField(FIELDS.bancarios, 0);
    choose('model', 'grupos', {});
    const rows = raci();
    expect(rows.find(r => r.group === 'Dados fiscais')!.a).toBe('Fiscal');
    const banc = rows.find(r => r.group === 'Dados bancários')!;
    expect(banc.a).toBe('Compras');
    expect(banc.wrong).toBe(true);
    expect(rows.every(r => r.r === 'Steward')).toBe(true);
  });
  it('com uma área dona de tudo, ela aprova todos os grupos', () => {
    choose('model', 'fiscal', {});
    expect(raci().every(r => r.a === 'Fiscal')).toBe(true);
  });
  it('o debriefing da fase 1 leva à fase 2, e o da fase 2 à fase 3', () => {
    expect(DEBRIEFS.fase1().next).toEqual({ scene: 'World', data: { chapter: -2, carry: true } });
    expect(DEBRIEFS.fase2().next).toEqual({ scene: 'World', data: { chapter: -3, carry: true } });
  });
});
