// MDM Academy · Fase 3: a mesma fábrica. O Financeiro virou a Engenharia, a sala do Fiscal virou o
// Almoxarifado, e cada sala guarda uma amostra do problema da descrição de material.
import { C } from '../palette';
import { say, openDoor, go } from '../api';
import { A, hear, AREA_NAME, type Area } from '../governanca';
import { NEED_SAMPLES } from '../investigacoes';
import type { Chapter, Page } from './types';

const HELENA = 'Helena (Gerente)';
const sampleCount = () => Object.keys(A.samples).length;

/** primeira conversa: o que a área sabe e +5 de confiança; depois, só o resumo */
const listen = (npc: string, area: Area, who: string, first: string[], again: string) => () => {
  if (!hear(npc, area)) return say([{ who, text: again }]);
  const pages: Page[] = first.map(text => ({ who, text }));
  pages.push(`Você ouviu a área. Confiança de ${AREA_NAME[area]}: ${A.confianca[area]}.`);
  say(pages);
};

/** abertura: o que veio das fases anteriores e a missão */
export function fase3Intro(events: { who: string; text: string }[]): Page[] {
  return [
    'MDM Academy. Fase 3: Políticas e padrões.',
    ...events.map(e => (e.who ? { who: e.who, text: e.text } : e.text)),
    { who: HELENA, text: 'Já sabemos quem decide. Agora falta decidir COMO: a Engenharia quer descrição técnica e completa; Compras quer cadastrar rápido.' },
    { who: HELENA, text: 'Sem padrão, as duplicidades voltam. As pastas com ponto de interrogação são amostras do problema: descubra que regra resolve cada uma.' },
    { who: HELENA, text: `Com ${NEED_SAMPLES} amostras, eu chamo o Igor e a Ana para escrever a política.` },
    'Setas/WASD: andar. ENTER/Espaço: falar e investigar. C: caderno.',
  ];
}

export const FASE3: Chapter = {
  title: 'Políticas e padrões',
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
    '#..............S.S.#',
    '#............#.....#',
    '####################',
  ],
  start: { x: 9, y: 13 },
  door: { x: 15, y: 5 },
  zones: [
    { name: 'Engenharia',       x0: 1,  y0: 1,  x1: 6,  y1: 4,  floor: ['#b3a48c', '#a8987f'] },
    { name: 'Compras',          x0: 8,  y0: 1,  x1: 12, y1: 4,  floor: ['#8aa3b6', C.l] },
    { name: 'Sala de Reunião',  x0: 14, y0: 1,  x1: 18, y1: 4,  floor: ['#5d275d', '#7a3a6a'] },
    { name: 'Almoxarifado',     x0: 14, y0: 11, x1: 18, y1: 13, floor: ['#7d7a6a'], line: '#6b6858' },
    { name: 'Chão de Fábrica',  x0: 1,  y0: 6,  x1: 18, y1: 13, floor: [C.gr], line: '#4d6079' },
  ],
  base: { floor: [C.gr], line: '#4d6079' },
  belts: [{ row: 7, from: 3, to: 12 }, { row: 11, from: 3, to: 12 }],
  levelHeal: 0,
  intro: [],   // montada na entrada da fase (fase3Intro)
  radio: '',
  flavor: {
    D: 'Na tela, a busca por "parafuso" devolve 37 itens. Ninguém sabe qual usar.',
    M: 'A máquina está parada esperando a peça de reposição certa.',
    S: 'Prateleira com etiquetas escritas à mão: "PARAF. M8", "parafuso 8", "PRF M8X30".',
    X: 'Sala de Reunião. A Helena precisa chamar a oficina antes.',
  },
  end: ['', ''],
  ents: [
    { x: 2, y: 4, pal: 'igor', mark: () => !A.heard.includes('igor'), talk: listen('igor', 'engenharia', 'Igor (Engenharia)', [
        'Semana passada chegou o rolamento errado na linha 3. A descrição dizia só "ROLAMENTO".',
        'Não quero texto bonito. Quero a peça certa: medida, material e norma. Pelo menos onde isso faz diferença.',
      ], 'O que eu quero é a peça certa, não um texto longo.') },
    { x: 10, y: 4, pal: 'ana', mark: () => !A.heard.includes('ana'), talk: listen('ana', 'compras', 'Ana (Compras)', [
        'Agora a Engenharia quer oito campos para cadastrar um parafuso. Meu pedido fica três dias parado.',
        'Eu topo regra. O que eu não aguento é não saber quando o item vai estar liberado.',
      ], 'Eu topo regra, desde que saiba o prazo.') },
    { x: 4, y: 12, pal: 'carlos', mark: () => !A.heard.includes('carlos'), talk: listen('carlos', 'operacao', 'Carlos (Operador)', [
        'A linha ficou 6 horas parada por um rolamento cadastrado errado. Isso custa caro.',
        'Agora, parafuso comum? Se vier um parecido, eu uso e pronto. Não para nada.',
      ], 'Peça crítica errada para a linha. Parafuso comum, não.') },
    { x: 18, y: 13, pal: 'jorge', mark: () => !A.heard.includes('jorge'), talk: listen('jorge', 'operacao', 'Seu Jorge (Almoxarife)', [
        'Tenho 180 itens duplicados aqui. Quase todos nasceram porque alguém criou sem procurar antes.',
        'Se o sistema mostrasse os parecidos na hora de criar, metade disso não existia.',
      ], 'Procurar antes de criar. Sempre.') },
    { x: 16, y: 6, pal: 'helena',
      mark: () => !A.heard.includes('helena') || (sampleCount() >= NEED_SAMPLES && !A.heard.includes('porta')),
      talk() {
        const who = HELENA;
        if (!A.heard.includes('helena')) {
          hear('helena');
          return say([{ who, text: 'Engenharia contra Compras de novo. Os dois têm razão, e é isso que complica.' },
                      { who, text: 'Sobre a Ana: ela aceita regra, desde que saiba quanto tempo o cadastro leva.' },
                      { who, text: `Amostras até agora: ${sampleCount()}/${NEED_SAMPLES}.` }]);
        }
        if (A.heard.includes('porta')) return say([{ who, text: 'O Igor e a Ana estão na Sala de Reunião. Escreva uma política que os dois assinem.' }]);
        if (sampleCount() < NEED_SAMPLES)
          return say([{ who, text: `Sem exemplo concreto, vira opinião contra opinião. Amostras: ${sampleCount()}/${NEED_SAMPLES}.` }]);
        A.heard.push('porta');
        say([{ who, text: 'Agora temos o que mostrar. Chamei o Igor e a Ana, e a Rita vai acompanhar.' },
             { who, text: 'Lembre: o rigor não precisa ser igual para todo item.' }],
            () => { openDoor(); say(['A porta da Sala de Reunião foi aberta!']); });
      } },
    { x: 16, y: 2, pal: 'cfo', talk() {
        say([{ who: 'Rita (CFO)', text: 'Igor e Ana estão aqui. Quero uma política de material que os dois assinem, hoje.' }],
            () => go('Meeting', { key: 'fase3' }));
      } },
    { x: 4,  y: 2,  sample: 'dicionario' },
    { x: 10, y: 2,  sample: 'tempo' },
    { x: 9,  y: 10, sample: 'criticidade' },
    { x: 16, y: 11, sample: 'duplicado' },
  ],
};
