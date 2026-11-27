// MDM Academy · Fase 3 — Políticas e padrões.
// A Engenharia quer descrição de material técnica e completa; Compras quer cadastrar rápido. Sem padrão,
// as duplicidades voltam. Conteúdo em dados: a Academy pode revisar falas, opções e efeitos sem mexer nas cenas.
import type { DecisionOption } from '../decisoes';

/** que tipo de regra resolve o problema: o conceito da aula é separar os três níveis e a validação */
export type RuleKind = 'politica' | 'padrao' | 'procedimento' | 'validacao';
export const KIND_NAME: Record<RuleKind, string> = {
  politica: 'POLÍTICA', padrao: 'PADRÃO', procedimento: 'PROCEDIMENTO', validacao: 'REGRA DE VALIDAÇÃO',
};

/** amostra que o jogador coleta: o que se vê, a pergunta e o tipo de regra que a resolve */
export interface Sample {
  id: string; name: string;
  intro: string[];
  question: string;
  options: string[]; right: number;
  kind: RuleKind;
  finding: string;          // o dado que a amostra rende para a oficina
  lesson: string;
}

export const SAMPLES: Record<string, Sample> = {
  dicionario: {
    id: 'dicionario', name: 'Três parafusos iguais',
    intro: ['"PARAF SEXT M8X30 INOX", "Parafuso inox 8mm" e "PARAFUSO M8 X 30 SEXTAVADO A2". O mesmo item, três códigos.',
            'Cada um foi cadastrado por uma pessoa diferente, e a busca não acha um a partir do outro.'],
    question: 'O que evita isso?',
    options: ['Treinar o pessoal para escrever melhor', 'Padrão de descrição por classe de material', 'Limitar a descrição a 40 caracteres'], right: 1,
    kind: 'padrao',
    finding: 'O mesmo item escrito de 3 jeitos: sem padrão, a busca falha e o duplicado nasce.',
    lesson: 'Padrão de descrição: para cada classe de material, o substantivo e a ordem dos atributos (ex.: PARAFUSO, tipo, rosca, comprimento, material). O dicionário de dados guarda isso.',
  },
  tempo: {
    id: 'tempo', name: 'Fila de cadastro',
    intro: ['Tempo médio para cadastrar um material: 3 dias. 40% dos pedidos de compra estão parados esperando cadastro.',
            'Ninguém sabe quanto tempo deveria levar, e o comprador cobra o cadastro por mensagem.'],
    question: 'O que falta na política?',
    options: ['Menos campos obrigatórios para todos', 'O comprador cadastrar sozinho', 'Prazo de atendimento definido (SLA)'], right: 2,
    kind: 'procedimento',
    finding: 'Cadastro leva 3 dias, sem prazo combinado: Compras não sabe quando vai ter o item.',
    lesson: 'Procedimento: quem faz o quê, em que ordem e em quanto tempo. Um prazo (SLA) por tipo de item dá previsibilidade a Compras sem afrouxar o padrão.',
  },
  criticidade: {
    id: 'criticidade', name: 'Peça que parou a linha',
    intro: ['Uma peça de reposição crítica estava cadastrada como "ROLAMENTO". O almoxarife entregou o modelo errado e a linha parou 6 horas.',
            'No mesmo mês, um parafuso comum com descrição ruim não parou nada.'],
    question: 'Como dosar o rigor do cadastro?',
    options: ['Rigor máximo em todos os itens', 'Classificar os itens por criticidade', 'O mesmo rigor mínimo em todos'], right: 1,
    kind: 'politica',
    finding: 'Item crítico mal descrito parou a linha 6 h; item comum mal descrito não parou nada.',
    lesson: 'Política: a regra geral e o porquê. Uma boa política de material diz que o rigor depende da criticidade: muito controle onde o erro custa caro, pouco no resto.',
  },
  duplicado: {
    id: 'duplicado', name: 'Prateleira em dobro',
    intro: ['O almoxarifado tem 1.240 materiais ativos. 180 são duplicados, quase todos criados sem ninguém procurar antes.',
            'Dois deles têm saldo em estoque e são comprados de novo todo mês.'],
    question: 'Que regra barra o duplicado na entrada?',
    options: ['Buscar similares antes de criar', 'Um mutirão de limpeza por ano', 'Só a Engenharia pode criar item'], right: 0,
    kind: 'validacao',
    finding: '180 de 1.240 materiais são duplicados, quase todos criados sem busca prévia.',
    lesson: 'Regra de validação: o sistema confere antes de gravar. Buscar itens parecidos na criação barra o duplicado na entrada, em vez de limpar depois.',
  },
};

// ---------------------------------------------------------------- oficina da política: Engenharia × Compras
export interface RuleOption {
  id: string; label: string; detail: string;
  eng: number; com: number;          // quanto aproxima (ou afasta) Engenharia e Compras
  needs?: string;                    // amostra que sustenta o argumento
  rule: string;                      // como a regra fica escrita na política
}
export interface RuleRound { topic: string; who: string; char: string; text: string; hint: string; hintFrom: string; options: RuleOption[] }

export const WORKSHOP: RuleRound[] = [
  { topic: 'Descrição', who: 'Igor (Engenharia)', char: 'igor', text: 'Descrição técnica e completa, ou a peça errada chega na linha.',
    hint: 'O Igor contou: ele quer a peça certa, não um texto longo.', hintFrom: 'igor',
    options: [
      { id: 'padrao', label: 'Padrão por classe de material', eng: 20, com: 10, needs: 'dicionario',
        rule: 'Descrição pelo padrão da classe', detail: 'Cada classe tem o seu modelo: substantivo e atributos em ordem fixa. Técnico e fácil de preencher.' },
      { id: 'livre', label: 'Cada área escreve do seu jeito', eng: -15, com: 10,
        rule: 'Descrição livre', detail: 'Rápido para Compras, mas é exatamente como os três parafusos nasceram.' },
      { id: 'completa', label: 'Descrição técnica de 120 letras', eng: 20, com: -15,
        rule: 'Descrição técnica longa', detail: 'Agrada a Engenharia; o comprador leva meia hora para escrever cada item.' },
    ] },
  { topic: 'Campos técnicos', who: 'Ana (Compras)', char: 'ana', text: 'Se tudo for obrigatório, eu não consigo comprar nem um parafuso hoje.',
    hint: 'O Carlos contou: a peça crítica parou a linha; o parafuso, não.', hintFrom: 'carlos',
    options: [
      { id: 'critico', label: 'Obrigatórios só no item crítico', eng: 10, com: 10, needs: 'criticidade',
        rule: 'Campos técnicos nos itens críticos', detail: 'Norma, material e medida exigidos onde o erro para a fábrica. No item comum, o básico.' },
      { id: 'todos', label: 'Obrigatórios em todo item', eng: 20, com: -20,
        rule: 'Campos técnicos em todo item', detail: 'Controle máximo, e um parafuso comum passa a pedir oito campos.' },
      { id: 'nenhum', label: 'Todos os campos opcionais', eng: -15, com: 15,
        rule: 'Campos técnicos opcionais', detail: 'Ninguém preenche o que é opcional, nem na peça crítica.' },
    ] },
  { topic: 'Prazo', who: 'Ana (Compras)', char: 'ana', text: 'E quanto tempo eu espero? Hoje são três dias, sem previsão.',
    hint: 'A Helena avisou: a Ana aceita regra, desde que saiba o prazo.', hintFrom: 'helena',
    options: [
      { id: 'sla', label: 'Prazo de 1 dia no item comum', eng: 5, com: 20, needs: 'tempo',
        rule: 'Prazo: 1 dia (comum), 3 dias (crítico)', detail: 'Um prazo por tipo de item, com a fila acompanhada pelo steward. A Ana sabe quando terá o item.' },
      { id: 'direto', label: 'Comprador cria; Engenharia revisa', eng: -15, com: 20,
        rule: 'Comprador cria, revisão depois', detail: 'Rápido para Compras, mas a revisão nunca alcança o que já foi usado.' },
      { id: 'semprazo', label: 'Sem prazo: cadastra quando der', eng: 0, com: -15,
        rule: 'Sem prazo de atendimento', detail: 'Ninguém se compromete com nada, e a fila continua igual.' },
    ] },
  { topic: 'Duplicidade', who: 'Rita (CFO)', char: 'cfo', text: 'E os duplicados? Comprei o mesmo item com dois códigos.',
    hint: 'O Seu Jorge contou: os duplicados nascem sem busca.', hintFrom: 'jorge',
    options: [
      { id: 'busca', label: 'Busca de similares antes de criar', eng: 10, com: 5, needs: 'duplicado',
        rule: 'Busca de similares na criação', detail: 'O sistema mostra itens parecidos antes de gravar. Barra o duplicado na entrada, sem fila.' },
      { id: 'aprova', label: 'Engenharia aprova todo item novo', eng: 15, com: -20,
        rule: 'Engenharia aprova todo item', detail: 'Ninguém duplica, mas todo cadastro passa pela mesa do Igor.' },
      { id: 'mutirao', label: 'Mutirão de limpeza uma vez por ano', eng: -5, com: -5,
        rule: 'Limpeza anual de duplicados', detail: 'Limpa em dezembro; em março, os duplicados já voltaram.' },
    ] },
];

// ---------------------------------------------------------------- decisão: rigidez da política
export const RIGOR: DecisionOption[] = [
  { id: 'rigida', name: 'Rígida', gain: 'Duplicidade quase zero, e a Engenharia confia em você.',
    cost: 'Dicionário completo e tudo obrigatório: cadastro lento, e Compras se afasta.',
    later: 'Fase 8: a planilha paralela volta por causa da lentidão.',
    effects: { confianca: { engenharia: 15, compras: -15 } } },
  { id: 'flexivel', name: 'Flexível', gain: 'Só nome e unidade obrigatórios: cadastro rápido, Compras satisfeita.',
    cost: 'As duplicidades voltam, e a Engenharia desconfia.',
    later: 'Fase 4: o indicador de duplicidade piora.',
    effects: { confianca: { compras: 15, engenharia: -15 } } },
  { id: 'criticidade', name: 'Por risco', gain: 'Rigor nos itens críticos, leve no resto: as duas áreas aceitam.',
    cost: 'Classificar os itens dá trabalho: 15 de orçamento.',
    later: 'Fase 6: a consolidação da fusão fica mais fácil.',
    effects: { orcamento: -15, confianca: { engenharia: 5, compras: 5, operacao: 5 } }, minOrcamento: 15,
    lockedText: 'Sem orçamento para classificar os itens.' },
];

export const DEBRIEF3 = {
  concept: [
    'Política diz o quê e por quê (o rigor depende da criticidade). Padrão diz como (a descrição da classe). Procedimento diz quem faz e em quanto tempo (o SLA).',
    'Regra de validação é o padrão aplicado pelo sistema, na hora de gravar: busca de similares, domínio, formato. O dicionário de dados guarda padrões e regras.',
    'Controle × agilidade: regra demais empurra a área para a planilha; regra de menos deixa o duplicado voltar. O equilíbrio está em dosar pelo risco.',
  ],
  next: 'Fase 4: a diretoria quer "100% de qualidade". Troque a meta impossível por indicadores que significam algo.',
};
