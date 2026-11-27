// MDM Academy · Fase 2: a mesma fábrica. O almoxarifado virou o Financeiro, e cada sala guarda a pasta
// de um grupo de campos do fornecedor. As áreas contam o que sabem; a Helena abre a diretoria para a mediação.
import { C } from '../palette';
import { say, openDoor, go } from '../api';
import { A, hear, AREA_NAME, type Area } from '../governanca';
import { NEED_FIELDS } from '../investigacoes';
import type { Chapter, Page } from './types';

const HELENA = 'Helena (Gerente)';
const mappedCount = () => Object.keys(A.owners).length;

/** primeira conversa: o que a área sabe e +5 de confiança; depois, só o resumo */
const listen = (npc: string, area: Area, who: string, first: string[], again: string) => () => {
  if (!hear(npc, area)) return say([{ who, text: again }]);
  const pages: Page[] = first.map(text => ({ who, text }));
  pages.push(`Você ouviu a área. Confiança de ${AREA_NAME[area]}: ${A.confianca[area]}.`);
  say(pages);
};

/** abertura: o que mudou desde a fase 1 (promessa cobrada, orçamento) e a missão */
export function fase2Intro(events: { who: string; text: string }[]): Page[] {
  return [
    'MDM Academy. Fase 2: Montando o time de governança.',
    ...events.map(e => (e.who ? { who: e.who, text: e.text } : e.text)),
    { who: HELENA, text: 'O programa saiu. Agora ninguém sabe quem decide: Compras e Fiscal disputam o cadastro de fornecedor.' },
    { who: HELENA, text: 'O fornecedor tem quatro grupos de campos: são as pastas com ponto de interrogação. Descubra quem responde por cada um.' },
    { who: HELENA, text: `Converse com as áreas. Com ${NEED_FIELDS} grupos mapeados, eu abro a diretoria para a mediação.` },
    'Setas/WASD: andar. ENTER/Espaço: falar e investigar. C: caderno.',
  ];
}

export const FASE2: Chapter = {
  title: 'Time de governança',
  academy: true,
  map: [
    '####################',
    '#.D..D.#D..D.#.....#',
    '#......#.....#.....#',
    '#.D..D.#D..D.#.D.D.#',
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
    { name: 'Financeiro',        x0: 1,  y0: 1,  x1: 6,  y1: 4,  floor: ['#8aa3b6', C.l] },
    { name: 'Compras',           x0: 8,  y0: 1,  x1: 12, y1: 4,  floor: ['#8aa3b6', C.l] },
    { name: 'Sala da Diretoria', x0: 14, y0: 1,  x1: 18, y1: 4,  floor: ['#5d275d', '#7a3a6a'] },
    { name: 'Fiscal',            x0: 14, y0: 11, x1: 18, y1: 13, floor: ['#8aa3b6', C.l] },
    { name: 'Chão de Fábrica',   x0: 1,  y0: 6,  x1: 18, y1: 13, floor: [C.gr], line: '#4d6079' },
  ],
  base: { floor: [C.gr], line: '#4d6079' },
  belts: [{ row: 7, from: 3, to: 12 }, { row: 11, from: 3, to: 12 }],
  levelHeal: 0,
  intro: [],   // montada na entrada da fase (fase2Intro)
  radio: '',
  flavor: {
    D: 'Na tela, o cadastro de um fornecedor: cada aba foi editada por uma área diferente.',
    M: 'A máquina está parada esperando o código certo do material.',
    X: 'Sala da Diretoria. A Helena precisa marcar a mediação antes.',
  },
  end: ['', ''],
  ents: [
    { x: 10, y: 4, pal: 'ana', mark: () => !A.heard.includes('ana'), talk: listen('ana', 'compras', 'Ana (Compras)', [
        'Eu cadastro fornecedor há oito anos. Quem conhece o fornecedor é Compras: a gente negocia, cobra e resolve.',
        'Agora o Fiscal quer aprovar tudo. Vai virar fila, e o comprador volta para a planilha.',
      ], 'Fornecedor é com Compras. Pelo menos o que a gente negocia.') },
    { x: 18, y: 12, pal: 'marta', mark: () => !A.heard.includes('marta'), talk: listen('marta', 'fiscal', 'Marta (Fiscal)', [
        'Semana passada a inscrição estadual de um fornecedor estava errada. Nota rejeitada, e a multa no nosso nome.',
        'Não quero cadastrar fornecedor. Quero que nada fiscal mude sem a gente ver.',
      ], 'O que é fiscal é com o Fiscal. O resto, sinceramente, não é comigo.') },
    { x: 2, y: 4, pal: 'sergio', mark: () => !A.heard.includes('sergio'), talk: listen('sergio', 'financeiro', 'Sérgio (Financeiro)', [
        'Duas vezes este ano pagamos em conta errada. Nas duas, o "fornecedor" mandou um e-mail pedindo troca de conta.',
        'Conta bancária devia ser nossa, com alguém conferindo cada troca. Quem paga é quem responde.',
      ], 'Quem paga é quem responde pela conta.') },
    { x: 4, y: 12, pal: 'rosa', mark: () => !A.heard.includes('rosa'), talk: listen('rosa', 'operacao', 'Dona Rosa (Recebimento)', [
        'Aqui na doca eu confiro o CNPJ da nota com o cadastro. Quando não bate, o caminhão espera.',
        'Engraçado: Compras cuida de um pedaço do fornecedor, o Fiscal de outro, o Financeiro de outro. Do todo, ninguém.',
      ], 'Cada área cuida de um pedaço. Do todo, ninguém.') },
    { x: 16, y: 6, pal: 'helena',
      mark: () => !A.heard.includes('helena') || (mappedCount() >= NEED_FIELDS && !A.heard.includes('porta')),
      talk() {
        const who = HELENA;
        if (!A.heard.includes('helena')) {
          hear('helena');
          return say([{ who, text: 'Parabéns pelo programa. Agora vem a parte difícil: decidir quem decide.' },
                      { who, text: 'Sobre a Marta: ela não quer travar Compras. Quer a palavra final no que é fiscal.' },
                      { who, text: `Grupos mapeados até agora: ${mappedCount()}/${NEED_FIELDS}.` }]);
        }
        if (A.heard.includes('porta')) return say([{ who, text: 'A Rita está na diretoria com a Ana e a Marta. Proponha quem responde pelo quê.' }]);
        if (mappedCount() < NEED_FIELDS)
          return say([{ who, text: `Sem saber quem usa cada dado, a mediação vira briga. Grupos mapeados: ${mappedCount()}/${NEED_FIELDS}.` }]);
        A.heard.push('porta');
        say([{ who, text: 'Ótimo, agora dá para conversar. Chamei a Ana e a Marta, e a Rita vai participar.' },
             { who, text: 'Lembre: a Ana pode ser dona do fornecedor sem ser dona de cada campo dele.' }],
            () => { openDoor(); say(['A porta da Sala da Diretoria foi aberta!']); });
      } },
    { x: 16, y: 2, pal: 'cfo', talk() {
        say([{ who: 'Rita (CFO)', text: 'Ana e Marta estão aqui. Quero sair desta sala sabendo quem decide o quê no fornecedor.' }],
            () => go('Meeting', { key: 'fase2' }));
      } },
    { x: 9,  y: 10, field: 'gerais' },
    { x: 10, y: 2,  field: 'comerciais' },
    { x: 4,  y: 2,  field: 'bancarios' },
    { x: 16, y: 11, field: 'fiscais' },
  ],
};
