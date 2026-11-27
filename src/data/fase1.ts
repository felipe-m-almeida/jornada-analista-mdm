// MDM Academy · Fase 1 — O caso de negócio.
// Conteúdo em dados: a Academy pode revisar falas, opções, efeitos e debriefing sem mexer nas cenas.
import type { ArgType } from '../governanca';

export interface Symptom {
  id: string; name: string;   // id = chave em ENEMIES (o sintoma usa o sprite do inimigo)
  intro: string[];
  question: string;
  causes: string[]; right: number;
  evidence: { title: string; type: ArgType; strong: string; weak: string };
  lesson: string;
}

export const SYMPTOMS: Record<string, Symptom> = {
  desc: {
    id: 'desc', name: 'Descrição Bagunçada',
    intro: ['O mesmo parafuso aparece com três descrições: "PARAF SEXT M10", "parafuso sext. m-10" e "PARAFUSO 10MM (USAR ESSE)".',
            'O almoxarife procura o item pelo nome e não acha.'],
    question: 'Qual é a causa raiz?',
    causes: ['Não existe padrão de descrição nem dono do cadastro',
             'O sistema de estoque não tem busca por sinônimo',
             'O almoxarifado não foi treinado para pesquisar itens'],
    right: 0,
    evidence: { title: 'Retrabalho no almoxarifado', type: 'operacional',
      strong: '3 h por dia procurando itens e 11 paradas de linha no trimestre por peça não encontrada.',
      weak: 'O almoxarifado reclama que "demora para achar as coisas".' },
    lesson: 'Sintoma operacional com causa de governança: sem padrão e sem dono, cada pessoa escreve de um jeito.',
  },
  campo: {
    id: 'campo', name: 'Campo Fantasma',
    intro: ['O NCM do material está vazio, e o cadastro foi aprovado assim mesmo.', 'Na expedição, a nota fiscal volta rejeitada.'],
    question: 'Qual é a causa raiz?',
    causes: ['O Fiscal não revisou aquele cadastro antes de aprovar',
             'Nenhuma regra impede aprovar um cadastro incompleto',
             'O fornecedor mandou a ficha técnica sem o NCM'],
    right: 1,
    evidence: { title: 'Notas rejeitadas', type: 'risco',
      strong: '38 notas rejeitadas no mês, caminhões parados em média 6 h e exposição a multa fiscal.',
      weak: 'Algumas notas voltam rejeitadas de vez em quando.' },
    lesson: 'Culpar a pessoa não resolve: o processo deixou passar. Regra de validação na entrada é decisão de gestão.',
  },
  gemeos: {
    id: 'gemeos', name: 'Gêmeos do Cadastro',
    intro: ['O mesmo cliente aparece em três códigos: um criado pelo Comercial, um pelo Financeiro, um pela filial.',
            'É por isso que cada área conta um número diferente de clientes ativos.'],
    question: 'Qual é a causa raiz?',
    causes: ['Cada relatório de BI usa um filtro de cliente diferente',
             'A migração do ERP antigo duplicou parte dos clientes',
             'Não há registro mestre: cada área cria o seu cliente'],
    right: 2,
    evidence: { title: 'Clientes e compras duplicados', type: 'financeiro',
      strong: '1.263 clientes duplicados explicam os números da CFO, e R$ 84 mil por ano em compras repetidas.',
      weak: 'Existem alguns cadastros repetidos.' },
    lesson: 'O número que não bate na diretoria nasce no cadastro: sem registro mestre, cada área tem a sua verdade.',
  },
  planilha: {
    id: 'planilha', name: 'Planilhão Paralelo',
    intro: ['"cadastro_FINAL_v3_agora_vai.xlsx": 14 abas, 2.000 linhas e ninguém responde por elas.',
            'Cada área concilia a planilha com o sistema toda sexta-feira.'],
    question: 'Qual é a causa raiz?',
    causes: ['Não há fluxo de solicitação: cada área inventou o seu',
             'O sistema é lento e as áreas preferem trabalhar no Excel',
             'Falta treinamento das áreas no sistema de cadastro'],
    right: 0,
    evidence: { title: 'Conciliação manual', type: 'financeiro',
      strong: 'R$ 120 mil por ano em horas de conciliação entre planilhas e sistema, em 4 áreas.',
      weak: 'O pessoal perde tempo com planilha.' },
    lesson: 'Planilha paralela é sintoma de processo ausente: proibir não resolve, oferecer um fluxo melhor resolve.',
  },
};

export interface Objection { who: string; char: string; text: string; wants: ArgType; hint: string; hintFrom: string }

/** a reunião com a diretoria: uma objeção por rodada */
export const OBJECTIONS: Objection[] = [
  { who: 'Rita (CFO)', char: 'cfo', text: 'Quanto essa bagunça custa para a empresa hoje?', wants: 'financeiro',
    hint: 'A Helena avisou: a Rita só se mexe com número em reais.', hintFrom: 'helena' },
  { who: 'Helena (Operações)', char: 'helena', text: 'E a fábrica? Um programa desses vai travar a operação ou ajudar?', wants: 'operacional',
    hint: 'Seu Jorge disse que a Helena acompanha as paradas de linha de perto.', hintFrom: 'jorge' },
  { who: 'Rita (CFO)', char: 'cfo', text: 'Por que agora? O que acontece se não fizermos nada este ano?', wants: 'risco',
    hint: 'A Marta lembrou: multa fiscal assusta mais que qualquer custo.', hintFrom: 'marta' },
  { who: 'Rita (CFO)', char: 'cfo', text: 'Cada área me traz um número de clientes. Por que eu acreditaria no seu?', wants: 'financeiro',
    hint: 'A Ana comentou que a CFO desconfia de quem não explica de onde vem o número.', hintFrom: 'ana' },
];

export const PROMISE = {
  title: 'Prometer resultado rápido',
  text: '"Em três meses a gente resolve tudo."',
  note: 'Convence um pouco agora, mas a diretoria vai cobrar a promessa nas próximas fases.',
};

export interface DomainOption {
  id: 'cliente' | 'material' | 'fornecedor'; name: string;
  gain: string; cost: string; later: string;
  effects: { capital?: number; orcamento?: number; confianca?: Record<string, number> };
}

export const DOMAINS: DomainOption[] = [
  { id: 'cliente', name: 'Cliente',
    gain: 'Resolve o número da CFO e dá vitória rápida para a diretoria.',
    cost: 'A fábrica continua com o material bagunçado.',
    later: 'Fase 4: os indicadores de cliente já chegam maduros.',
    effects: { capital: 15, confianca: { comercial: 15, operacao: -10 } } },
  { id: 'material', name: 'Material',
    gain: 'Menos parada de linha e retrabalho: a operação sente na hora.',
    cost: 'O maior volume de itens: consome mais orçamento, e a CFO espera mais pelo número.',
    later: 'Fase 3: o conflito Engenharia × Suprimentos chega mais cedo.',
    effects: { orcamento: -20, capital: -5, confianca: { operacao: 15, compras: 5 } } },
  { id: 'fornecedor', name: 'Fornecedor',
    gain: 'Tira o risco fiscal e o pagamento em dobro do caminho.',
    cost: 'Menos visível para a diretoria: o capital político não sobe.',
    later: 'Fase 7: a regulação fica mais fácil.',
    effects: { confianca: { fiscal: 15, compras: 5 } } },
];

export const DEBRIEF = {
  concept: [
    'Caso de negócio de MDM: o custo da má qualidade aparece como sintoma em várias áreas, e só vira programa quando alguém liga o sintoma à causa e a causa a um número.',
    'Cada pessoa da diretoria se convence com um tipo de argumento. Ouvir as áreas antes da reunião é parte do trabalho.',
    'Começar por um domínio é uma escolha de prioridade, não de certo ou errado: cada opção compra um resultado e adia outro.',
  ],
  next: 'Fase 2: com o programa aprovado, Compras e Fiscal disputam quem é dono do cadastro de fornecedor.',
};
