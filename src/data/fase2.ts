// MDM Academy · Fase 2 — Montando o time de governança.
// O programa foi aprovado, mas ninguém sabe quem decide. Compras e Fiscal disputam o cadastro de fornecedor.
// Conteúdo em dados: a Academy pode revisar falas, opções, efeitos e debriefing sem mexer nas cenas.
import type { Area } from '../governanca';
import type { DecisionOption } from '../decisoes';

/** grupo de campos do fornecedor: o jogador descobre quem responde por ele */
export interface FieldGroup {
  id: string; name: string;
  intro: string[];
  question: string;
  options: Area[]; right: number;
  consulted: Area | 'recebimento'; informed: Area | 'recebimento';
  lesson: string;
}

export const FIELDS: Record<string, FieldGroup> = {
  gerais: {
    id: 'gerais', name: 'Dados gerais',
    intro: ['Razão social, CNPJ e endereço. Quem traz esses dados é quem fala com o fornecedor no primeiro contato.',
            'Na doca, o Recebimento confere o CNPJ da nota com o cadastro e segura o caminhão quando não bate.'],
    question: 'Quem cria e responde por esses dados?',
    options: ['compras', 'fiscal', 'financeiro'], right: 0,
    consulted: 'fiscal', informed: 'recebimento',
    lesson: 'Quem cria o registro é o dono natural dos dados gerais. Quem sofre com o erro (o Recebimento) é informado, não aprova.',
  },
  fiscais: {
    id: 'fiscais', name: 'Dados fiscais',
    intro: ['Inscrição estadual, regime tributário e CNAE do fornecedor.',
            'Quando a inscrição está errada, a nota é rejeitada, e a multa cai no Fiscal, não em quem cadastrou.'],
    question: 'Quem deve responder por esses dados?',
    options: ['compras', 'fiscal', 'financeiro'], right: 1,
    consulted: 'compras', informed: 'financeiro',
    lesson: 'O dono de um grupo de campos é quem responde pela consequência do erro: o Fiscal aprova o que é fiscal, mesmo sem criar o fornecedor.',
  },
  bancarios: {
    id: 'bancarios', name: 'Dados bancários',
    intro: ['Banco, agência, conta e chave PIX do fornecedor.',
            'Duas vezes este ano um pagamento foi para a conta errada depois de um "pedido de atualização" por e-mail.'],
    question: 'Quem deve responder por esses dados?',
    options: ['compras', 'fiscal', 'financeiro'], right: 2,
    consulted: 'compras', informed: 'fiscal',
    lesson: 'Dado bancário é alvo de fraude: o dono fica no Financeiro, que paga, e toda troca de conta tem dupla checagem.',
  },
  comerciais: {
    id: 'comerciais', name: 'Condições comerciais',
    intro: ['Condição de pagamento, comprador responsável e prazo de entrega.',
            'Cada comprador combina uma condição diferente, e o Financeiro descobre qual vale só na hora de pagar.'],
    question: 'Quem deve responder por esses dados?',
    options: ['compras', 'fiscal', 'financeiro'], right: 0,
    consulted: 'financeiro', informed: 'recebimento',
    lesson: 'Condição negociada é de Compras. O Financeiro é consultado, porque é ele quem paga no prazo combinado.',
  },
};

// ---------------------------------------------------------------- mediação Ana × Marta
export interface MedOption {
  id: string; label: string; detail: string;
  acordo: number;                                   // quanto aproxima as duas áreas
  confianca: Partial<Record<Area, number>>;
  needs?: string[];                                 // grupos de campos que precisam estar mapeados
}
export interface MedRound { who: string; char: string; text: string; hint: string; hintFrom: string; options: MedOption[] }

export const MEDIATION: MedRound[] = [
  { who: 'Ana (Compras)', char: 'ana', text: 'O fornecedor é nosso: a gente negocia e cadastra. Compras é a dona.',
    hint: 'A Dona Rosa notou: cada área cuida de um pedaço, ninguém do todo.', hintFrom: 'rosa',
    options: [
      { id: 'registro', label: 'Compras é dona do registro', acordo: 30, confianca: { compras: 5, fiscal: 5 },
        needs: ['gerais', 'comerciais'], detail: 'Compras cria o fornecedor e responde pelos dados gerais e comerciais; os outros grupos têm outro dono.' },
      { id: 'tudo', label: 'Compras é dona de tudo', acordo: 5, confianca: { compras: 15, fiscal: -15 },
        detail: 'Agrada a Ana; o Fiscal e o Financeiro ficam sem voz no que é deles.' },
      { id: 'adiar', label: 'Decidir a posse mais tarde', acordo: -5, confianca: { compras: -5, fiscal: -5 },
        detail: 'Ninguém perde agora, e a briga continua do mesmo jeito.' },
    ] },
  { who: 'Marta (Fiscal)', char: 'marta', text: 'A multa cai no Fiscal. Nenhum fornecedor entra sem o nosso aval.',
    hint: 'A Helena avisou: a Marta quer a palavra final só no que é fiscal.', hintFrom: 'helena',
    options: [
      { id: 'atributo', label: 'Fiscal aprova só o que é fiscal', acordo: 30, confianca: { fiscal: 10, compras: 5 },
        needs: ['fiscais'], detail: 'Dá ao Fiscal a palavra final no que é dele, sem travar o resto.' },
      { id: 'gargalo', label: 'Fiscal aprova todo fornecedor', acordo: 5, confianca: { fiscal: 15, compras: -15 },
        detail: 'Segurança alta, mas todo cadastro passa a esperar na fila do Fiscal.' },
      { id: 'risco', label: 'Multa é risco da empresa toda', acordo: -5, confianca: { fiscal: -10 },
        detail: 'Parece justo, mas tira a responsabilidade de todo mundo.' },
    ] },
  { who: 'Rita (CFO)', char: 'cfo', text: 'E a conta do fornecedor? Este ano pagamos duas vezes em conta errada.',
    hint: 'O Sérgio contou: as fraudes vieram de troca de conta por e-mail.', hintFrom: 'sergio',
    options: [
      { id: 'financeiro', label: 'Financeiro dono, com checagem', acordo: 30, confianca: { financeiro: 15 },
        needs: ['bancarios'], detail: 'Quem paga responde pela conta, e toda troca é conferida por outra pessoa.' },
      { id: 'compras', label: 'Compras cuida da conta também', acordo: 0, confianca: { compras: -5, financeiro: -10 },
        detail: 'Mais trabalho para Compras, e o risco de fraude continua igual.' },
      { id: 'email', label: 'Conta nova por e-mail oficial', acordo: -10, confianca: { financeiro: -10 },
        detail: 'É exatamente assim que as fraudes aconteceram.' },
    ] },
];

// ---------------------------------------------------------------- decisões
export const MODELS: DecisionOption[] = [
  { id: 'compras', name: 'Compras', gain: 'Cadastro rápido, e Compras passa a confiar em você.',
    cost: 'O Fiscal perde a voz no que é fiscal, e a confiança dele cai.',
    later: 'Fase 7: o Fiscal colabora menos quando a regulação apertar.',
    effects: { confianca: { compras: 15, fiscal: -15 } } },
  { id: 'fiscal', name: 'Fiscal', gain: 'Conformidade alta: nada fiscal passa errado.',
    cost: 'Cadastro lento: Compras volta para a planilha paralela.',
    later: 'Fase 8: mais resistência à mudança nas áreas.',
    effects: { confianca: { fiscal: 15, compras: -15 } } },
  { id: 'grupos', name: 'Por grupo', gain: 'Cada área se compromete com o grupo de campos que é dela.',
    cost: 'Mais reuniões e um steward para coordenar: 20 de orçamento.',
    later: 'Fase 5: o modelo federado fica natural.',
    effects: { orcamento: -20, confianca: { compras: 5, fiscal: 5, financeiro: 5 } }, minOrcamento: 20,
    lockedText: 'Sem orçamento para o steward: o piloto da fase 1 ficou pequeno demais.' },
];

export const SPONSORS: DecisionOption[] = [
  { id: 'cfo', name: 'Rita (CFO)', gain: 'Capital político: a diretoria ouve o programa.',
    cost: 'Pouco tempo na agenda: as decisões demoram a sair.',
    later: 'Fase 3: as políticas passam mais rápido na diretoria.',
    effects: { capital: 15, confianca: { operacao: -5 } } },
  { id: 'helena', name: 'Helena', gain: 'Presença na fábrica: a operação adere ao programa.',
    cost: 'Menos peso na diretoria quando faltar orçamento.',
    later: 'Fase 6: a mudança chega mais fácil ao chão de fábrica.',
    effects: { capital: -5, confianca: { operacao: 15 } } },
];

export const DEBRIEF2 = {
  concept: [
    'Papéis de governança: o sponsor patrocina e destrava; o data owner decide e responde pelo dado; o data steward cuida do dia a dia; o custodiante (TI) guarda e opera o sistema.',
    'Matriz RACI: para cada grupo de campos, quem faz (R), quem aprova (A, um só), quem é consultado (C) e quem é informado (I).',
    'Posse por grupo de campos: quem cria o registro não precisa ser dono de tudo. Cada área responde pelo que conhece e pelo erro que sofre.',
  ],
  next: 'Fase 3: Engenharia e Suprimentos brigam pelo padrão de descrição de material. Sem padrão, as duplicidades voltam.',
};
