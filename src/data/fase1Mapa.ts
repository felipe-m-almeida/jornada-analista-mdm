// MDM Academy · Fase 1: a mesma fábrica do capítulo 1; a sala trancada agora é a da diretoria.
// Os NPCs não ensinam habilidade: dão a dica do que cada pessoa da diretoria quer ouvir.
import { C } from '../palette';
import { say, openDoor, go } from '../api';
import { A, hear, AREA_NAME, type Area } from '../governanca';
import type { Chapter, Page } from './types';

export const NEED_EVIDENCE = 3;
const HELENA = 'Helena (Gerente)';

/** primeira conversa: a dica e +5 de confiança da área; depois, só o resumo */
const listen = (npc: string, area: Area, who: string, first: string[], again: string) => () => {
  if (!hear(npc, area)) return say([{ who, text: again }]);
  const pages: Page[] = first.map(text => ({ who, text }));
  pages.push(`Você ouviu a área. Confiança de ${AREA_NAME[area]}: ${A.confianca[area]}.`);
  say(pages);
};

export const FASE1: Chapter = {
  title: 'O caso de negócio',
  academy: true,
  map: [
    '####################',
    '#S.S.S.#D..D.#.....#',
    '#S.S.S.#.....#.....#',
    '#......#D..D.#.D.D.#',
    '#......#.....#.....#',
    '###.#####.#####X####',
    '#.................C#',
    '#..==========......#',
    '#..................#',
    '#MM....MM....MM....#',
    '#............#######',
    '#..==========#.....#',
    '#..............D.D.#',
    '#............#.....#',
    '####################',
  ],
  start: { x: 9, y: 13 },
  door: { x: 15, y: 5 },
  zones: [
    { name: 'Almoxarifado',      x0: 1,  y0: 1, x1: 6,  y1: 4,  floor: ['#8aa3b6', C.l] },
    { name: 'Compras',           x0: 8,  y0: 1, x1: 12, y1: 4,  floor: ['#8aa3b6', C.l] },
    { name: 'Sala da Diretoria', x0: 14, y0: 1, x1: 18, y1: 4,  floor: ['#5d275d', '#7a3a6a'] },
    { name: 'Fiscal',            x0: 14, y0: 11, x1: 18, y1: 13, floor: ['#8aa3b6', C.l] },
    { name: 'Chão de Fábrica',   x0: 1,  y0: 6, x1: 18, y1: 13, floor: [C.gr], line: '#4d6079' },
  ],
  base: { floor: [C.gr], line: '#4d6079' },
  belts: [{ row: 7, from: 3, to: 12 }, { row: 11, from: 3, to: 12 }],
  levelHeal: 0,
  intro: [
    'MDM Academy. Fase 1: O caso de negócio.',
    'Indústria Aurora. Você vai liderar o programa de MDM, só que o programa ainda não existe.',
    { who: HELENA, text: 'Hoje você não vai consertar cadastro. Vai descobrir quanto a bagunça custa e convencer a diretoria a investir.' },
    { who: HELENA, text: 'Os problemas aparecem como sintomas pela fábrica: são os pontos de interrogação. Investigue e ache a causa raiz.' },
    { who: HELENA, text: 'Converse também com as áreas. Cada uma sabe o que a diretoria quer ouvir.' },
    { who: HELENA, text: `Com pelo menos ${NEED_EVIDENCE} evidências, eu abro a Sala da Diretoria e você apresenta o caso para a Rita, a CFO.` },
    'Setas/WASD: andar. ENTER/Espaço: falar e investigar. C: caderno.',
  ],
  radio: '',
  flavor: {
    S: 'Prateleira lotada. Três caixas com o mesmo parafuso, cada uma com uma etiqueta diferente.',
    D: 'Na tela, um relatório de clientes ativos. Na tela ao lado, outro relatório com outro número.',
    M: 'A máquina está parada esperando o código certo do material.',
    X: 'Sala da Diretoria. A Helena precisa marcar a reunião antes.',
  },
  end: ['', ''],
  ents: [
    { x: 2, y: 4, pal: 'jorge', mark: () => !A.heard.includes('jorge'), talk: listen('jorge', 'operacao', 'Seu Jorge (Almoxarife)', [
        'Tenho o mesmo parafuso com três descrições. O pessoal procura, não acha, e a linha para esperando peça.',
        'A Helena anota cada parada de linha. Se for falar com ela, leve número de parada, não opinião.',
      ], 'A Helena acompanha as paradas de linha de perto. Fale a língua dela.') },
    { x: 10, y: 4, pal: 'ana', mark: () => !A.heard.includes('ana'), talk: listen('ana', 'compras', 'Ana (Compras)', [
        'Já levei um número de clientes ativos para a Rita. O Comercial levou outro, o Financeiro um terceiro.',
        'A Rita desconfia de qualquer número que ninguém sabe explicar de onde veio. Mostre a origem.',
      ], 'Para a Rita, número sem origem não vale nada.') },
    { x: 18, y: 12, pal: 'marta', mark: () => !A.heard.includes('marta'), talk: listen('marta', 'fiscal', 'Marta (Fiscal)', [
        'Nota rejeitada toda semana por campo fiscal vazio no cadastro. Caminhão parado na doca.',
        'Quer convencer a diretoria? Fale de multa e de auditoria. Risco fiscal assusta mais que qualquer custo.',
      ], 'Para a diretoria, risco fiscal pesa mais que qualquer custo.') },
    { x: 16, y: 8, pal: 'carlos', mark: () => !A.heard.includes('carlos'), talk: listen('carlos', 'operacao', 'Carlos (Operador)', [
        'Projeto de dados? Aqui ninguém quer parar a linha por causa de projeto de TI.',
        'Agora, se for para acabar com máquina parada esperando código de material, aí eu ajudo.',
      ], 'Se o projeto tirar a máquina parada, conta comigo.') },
    { x: 16, y: 6, pal: 'helena',
      mark: () => !A.heard.includes('helena') || (A.evidences.length >= NEED_EVIDENCE && !A.heard.includes('porta')),
      talk() {
        const who = HELENA;
        if (!A.heard.includes('helena')) {
          hear('helena');
          return say([{ who, text: 'Uma dica sobre a Rita: ela só se mexe com número em reais. Opinião não entra naquela sala.' },
                      { who, text: `Evidências até agora: ${A.evidences.length}/${NEED_EVIDENCE}.` }]);
        }
        if (A.heard.includes('porta')) return say([{ who, text: 'A Rita está te esperando. Responda cada objeção com o argumento que ela pede.' }]);
        if (A.evidences.length < NEED_EVIDENCE)
          return say([{ who, text: `Ainda é pouco para a diretoria. Evidências: ${A.evidences.length}/${NEED_EVIDENCE}.` }]);
        A.heard.push('porta');
        say([{ who, text: 'Isso já é um caso. Marquei a reunião: a Rita e eu vamos ouvir você.' },
             { who, text: 'Cada objeção pede um tipo de argumento: financeiro, operacional ou risco. Escolha a evidência certa.' }],
            () => { openDoor(); say(['A porta da Sala da Diretoria foi aberta!']); });
      } },
    { x: 16, y: 2, pal: 'cfo', talk() {
        say([{ who: 'Rita (CFO)', text: 'Tenho dez minutos. Me diga por que eu deveria pagar por um programa de dados mestres.' }],
            () => go('Meeting'));
      } },
    { x: 9,  y: 10, symptom: 'desc' },
    { x: 16, y: 11, symptom: 'campo' },
    { x: 4,  y: 2,  symptom: 'gemeos' },
    { x: 9,  y: 1,  symptom: 'planilha' },
  ],
};
