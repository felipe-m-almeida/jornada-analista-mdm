import { describe, it, expect, beforeEach } from 'vitest';
import { G, run, newGame, beginChapter, need } from '../src/state';
import { CHAPTERS } from '../src/data/chapters';
import { ENEMIES } from '../src/data/enemies';
import { SPR, PAL } from '../src/sprites';
import { AVATARS } from '../src/data/avatars';
import { CHARS, charRows } from '../src/characters';
import { SOLID } from '../src/tiles';
import { Battle, noHooks } from '../src/battle';

const ALL = ['padronizar', 'validar', 'mesclar', 'workflow', 'governanca', 'mapear', 'consultar', 'reprocessar', 'centralizar',
             'bloquear', 'minimizar', 'perfilar', 'monitorar'];
const drain = (b: Battle) => { while (b.queue.length) b.queue.shift()!.fx?.(); };

/** joga uma luta; erros = quantas habilidades erradas usar antes de acertar, em cada luta */
function fight(key: string, errors: number) {
  let lost = false;
  const b = new Battle({ x: 0, y: 0, enemy: key }, { ...noHooks, toDefeat: () => { lost = true; } });
  drain(b);
  let wrongLeft = errors, guard = 0;
  while (!b.over && guard++ < 200) {
    const d = b.d, shieldSkill = d.shieldSkill ?? 'governanca';
    if (G.hp <= 12 && G.coffee > 0) b.coffee();
    else if (wrongLeft > 0) { wrongLeft--; b.useSkill(ALL.find(s => s !== d.weak && s !== shieldSkill && !d.backfireOn?.includes(s) && G.skills.includes(s))!); }
    else if (b.shield) b.useSkill(shieldSkill);
    else if (d.needsDiagnosis && !b.diagnosed) b.analyze();
    else b.useSkill(d.weak);
    drain(b);
  }
  return !lost;
}
/** capítulo inteiro sem voltar à copa; devolve true se não perdeu nenhuma luta */
function playChapter(i: number, errors: number) {
  newGame(); beginChapter(CHAPTERS[i], i, false);
  G.skills = ALL.slice();
  return CHAPTERS[i].ents.filter(e => e.enemy).every(e => fight(e.enemy!, errors));
}

describe('dados', () => {
  it('todo sprite tem 16 px de largura e cor em toda letra usada', () => {
    for (const [name, rows] of Object.entries(SPR)) for (const r of rows) expect(r.length, name).toBe(16);
    for (const a of AVATARS) for (const s of [a.spr, a.spr + 'Back'])
      for (const ch of SPR[s].join('').replace(/\./g, '')) expect(PAL[a.pal][ch], `${s} '${ch}'`).toBeDefined();
  });
  it('personagens 16x24: toda direção e quadro com 24 linhas de 16 px e cor em toda letra', () => {
    for (const id of Object.keys(CHARS)) for (const f of ['down', 'up', 'side'] as const) for (const fr of [0, 1, 2, 3] as const) {
      const rows = charRows(id, f, fr);
      expect(rows.length, `${id} ${f} ${fr}`).toBe(24);
      for (const r of rows) expect(r.length, `${id} ${f} ${fr}`).toBe(16);
      // T (brilho do ombro) sai da cor da roupa (t)
      for (const ch of rows.join('').replace(/[.T]/g, '')) expect(CHARS[id].pal[ch], `${id} ${f} '${ch}'`).toBeDefined();
      expect(CHARS[id].pal.t, id).toBeDefined();
    }
  });
  it('todo NPC e avatar tem personagem', () => {
    for (const a of AVATARS) expect(CHARS[a.char]).toBeDefined();
    for (const ch of CHAPTERS) for (const e of ch.ents) if (e.pal) expect(CHARS[e.pal], e.pal).toBeDefined();
  });
  it('toda resposta certa existe nas alternativas', () => {
    for (const d of Object.values(ENEMIES)) expect(d.quiz.opts[d.quiz.a]).toBeDefined();
  });
});

describe('mapa', () => {
  for (const [i, ch] of CHAPTERS.entries()) it(`capítulo ${i + 1}: tudo alcançável a pé (porta aberta)`, () => {
    const map = ch.map.map(r => r.split('')); map[ch.door.y][ch.door.x] = '.';
    const occupied = new Set(ch.ents.map(e => `${e.x},${e.y}`));
    const seen = new Set([`${ch.start.x},${ch.start.y}`]), q = [[ch.start.x, ch.start.y]];
    while (q.length) {
      const [x, y] = q.shift()!;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
        if (seen.has(k) || SOLID.includes(map[ny]?.[nx] ?? '#') || occupied.has(k)) continue;
        seen.add(k); q.push([nx, ny]);
      }
    }
    const near = (x: number, y: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has(`${x + dx},${y + dy}`));
    for (const e of ch.ents) expect(near(e.x, e.y), `${e.enemy ?? e.pal} em ${e.x},${e.y}`).toBe(true);
    map.forEach((row, y) => row.forEach((c, x) => { if (c === 'C') expect(near(x, y), 'café').toBe(true); }));
  });
});

describe('batalha', () => {
  beforeEach(() => { newGame(); beginChapter(CHAPTERS[0], 0, false); G.skills = ALL.slice(); });

  it('a habilidade certa é super eficaz e a errada não resolve', () => {
    const b = new Battle({ x: 0, y: 0, enemy: 'desc' }); drain(b);
    b.useSkill('validar'); expect(b.queue.some(m => m.text?.includes('não resolve a causa'))).toBe(true); drain(b);
    b.useSkill('padronizar'); expect(b.queue.some(m => m.text?.includes('SUPER EFICAZ'))).toBe(true);
  });
  it('Planilhão: sem Governança, o dano é 1', () => {
    const b = new Battle({ x: 0, y: 0, enemy: 'planilha' }); drain(b);
    b.useSkill('workflow'); drain(b); expect(b.hp).toBe(49);
    b.useSkill('governanca'); drain(b); expect(b.shield).toBe(false);
  });
  it('Mensagem Travada: reprocessar antes de analisar cura o inimigo', () => {
    beginChapter(CHAPTERS[1], 1, false); G.skills = ALL.slice();
    const b = new Battle({ x: 0, y: 0, enemy: 'fila' }); drain(b);
    b.useSkill('validar'); drain(b); const hp = b.hp;
    b.useSkill('reprocessar'); drain(b); expect(b.hp).toBe(Math.min(b.max, hp + 6));
    b.analyze(); drain(b); expect(b.diagShown).toBe(true);
    b.useSkill('reprocessar'); expect(b.queue.some(m => m.text?.includes('SUPER EFICAZ'))).toBe(true);
  });
  it('Espaguete: Centralizar zera as interfaces e a recuperação', () => {
    beginChapter(CHAPTERS[1], 1, false); G.skills = ALL.slice(); G.lvl = 9;
    const b = new Battle({ x: 0, y: 0, enemy: 'espaguete' }); drain(b);
    b.useSkill('centralizar'); drain(b);
    expect(b.links).toBe(0); expect(b.linksShown).toBe(0);
  });
  it('Indicador Mentiroso: só PERFILAR derruba o disfarce, e Governança não serve', () => {
    beginChapter(CHAPTERS[2], 2, false); G.skills = ALL.slice();
    const b = new Battle({ x: 0, y: 0, enemy: 'indicador' }); drain(b);
    b.useSkill('governanca'); drain(b); expect(b.shield).toBe(true);
    b.useSkill('perfilar'); drain(b); expect(b.shield).toBe(false);
  });
  it('CPF Exposto: replicar o cadastro cura o inimigo', () => {
    beginChapter(CHAPTERS[2], 2, false); G.skills = ALL.slice();
    const b = new Battle({ x: 0, y: 0, enemy: 'cpf' }); drain(b);
    b.useSkill('validar'); drain(b); const hp = b.hp;
    b.useSkill('centralizar'); drain(b); expect(b.hp).toBe(Math.min(b.max, hp + 6));
  });
  it('Fornecedor Zumbi: derrotado sem BLOQUEAR, levanta uma vez com metade da vida', () => {
    beginChapter(CHAPTERS[2], 2, false); G.skills = ALL.slice(); G.lvl = 30; G.maxHp = G.hp = 999;
    const b = new Battle({ x: 0, y: 0, enemy: 'zumbi' }); drain(b);
    let guard = 0;
    while (!b.revived && guard++ < 50) { b.useSkill('validar'); drain(b); }
    expect(b.revived).toBe(true); expect(b.over).toBe(false);
    expect(b.hp).toBe(Math.ceil(b.max / 2));
  });
  it('Endereço Envelhecido: o ataque cresce com o tempo até CONSULTAR', () => {
    beginChapter(CHAPTERS[2], 2, false); G.skills = ALL.slice(); G.maxHp = G.hp = 999;
    const b = new Battle({ x: 0, y: 0, enemy: 'endereco' }); drain(b);
    b.useSkill('validar'); drain(b); b.useSkill('validar'); drain(b);
    expect(b.age).toBe(2);
    b.useSkill('consultar'); drain(b); const age = b.age;
    if (!b.over) { b.useSkill('validar'); drain(b); expect(b.age).toBe(age); }
  });
  it('vitória conta para a Helena só fora do chefe', () => {
    expect(need()).toBe(3);
    fight('desc', 0); expect(G.wins).toBe(1);
    run.ch = CHAPTERS[1]; expect(need()).toBe(4);
  });
});

describe('dificuldade (60 partidas simuladas, sem voltar à copa)', () => {
  const rate = (i: number, errors: number) => {
    let lost = 0; for (let k = 0; k < 60; k++) if (!playChapter(i, errors)) lost++;
    return lost / 60;
  };
  it('capítulo 1 sem erro: nunca perde', () => expect(rate(0, 0)).toBe(0));
  it('capítulo 2 sem erro: nunca perde', () => expect(rate(1, 0)).toBe(0));
  it('capítulo 2 com 1 erro por luta: perde às vezes', () => { const r = rate(1, 1); expect(r).toBeGreaterThan(0.05); expect(r).toBeLessThan(0.75); });
  it('capítulo 2 com 2 erros por luta: perde quase sempre', () => expect(rate(1, 2)).toBeGreaterThan(0.7));
  it('capítulo 3 sem erro: nunca perde', () => expect(rate(2, 0)).toBe(0));
  it('capítulo 3 com 1 erro por luta: perde às vezes', () => { const r = rate(2, 1); expect(r).toBeGreaterThan(0.05); expect(r).toBeLessThan(0.75); });
  it('capítulo 3 com 2 erros por luta: perde quase sempre', () => expect(rate(2, 2)).toBeGreaterThan(0.7));
});
