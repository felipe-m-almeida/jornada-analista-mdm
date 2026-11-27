// Regras do modo MDM Academy (fases de governança). Sem Phaser: usado nas cenas e nos testes.
// O jogador não corrige cadastro: investiga sintomas, ouve as áreas, convence a diretoria e decide.
import type { Symptom, Objection, DomainOption } from './data/fase1';
import type { FieldGroup, MedRound } from './data/fase2';
import type { Sample, RuleRound } from './data/fase3';
import { shuffle } from './state';

export type ArgType = 'financeiro' | 'operacional' | 'risco';
export type Area = 'compras' | 'operacao' | 'fiscal' | 'comercial' | 'financeiro' | 'engenharia';

export const ARG_NAME: Record<ArgType, string> = { financeiro: 'FINANCEIRO', operacional: 'OPERACIONAL', risco: 'RISCO' };
export const AREA_NAME: Record<Area, string> = { compras: 'Compras', operacao: 'Operação', fiscal: 'Fiscal', comercial: 'Comercial', financeiro: 'Financeiro', engenharia: 'Engenharia' };

export interface Evidence { id: string; type: ArgType; strong: boolean; title: string; text: string }

export interface AcademyState {
  evidences: Evidence[];
  heard: string[];                        // NPCs ouvidos antes da reunião
  capital: number;                        // capital político, 0..100
  orcamento: number;                      // orçamento aprovado, 0..100 (% do pedido)
  confianca: Record<Area, number>;        // 0..100 por área
  promessa: boolean;                      // prometeu resultado rápido na reunião
  outcome?: Outcome;
  domain?: DomainOption['id'];
  slots: Record<string, number>;          // em que letra fica a resposta certa de cada sintoma
  deck: number[];
  // fase 2
  owners: Record<string, { area: Area; right: boolean }>;   // grupo de campos -> dono que o jogador apontou
  acordo?: Outcome;                       // resultado da mediação
  model?: string;                         // modelo de posse escolhido
  sponsor?: string;
  cobrada: boolean;                       // a promessa da fase 1 já foi cobrada
  // fase 3
  samples: Record<string, boolean>;       // amostra coletada -> acertou o tipo de regra
  regras: string[];                       // regras que entraram na política, na ordem da oficina
  oficina?: Outcome;                      // resultado da oficina Engenharia x Compras
  rigor?: string;                         // rigidez da política
}

export const A = {} as AcademyState;
const clamp = (v: number) => Math.max(0, Math.min(100, v));

export function newAcademy() {
  Object.assign(A, {
    evidences: [], heard: [], capital: 50, orcamento: 0, promessa: false,
    confianca: { compras: 50, operacao: 50, fiscal: 50, comercial: 50, financeiro: 50, engenharia: 50 },
    outcome: undefined, domain: undefined, slots: {}, deck: [],
    owners: {}, acordo: undefined, model: undefined, sponsor: undefined, cobrada: false,
    samples: {}, regras: [], oficina: undefined, rigor: undefined,
  });
}

/** posição da resposta certa: sai de um baralho com as letras A, B e C, sem repetir a anterior,
 *  para a resposta não ficar sempre na mesma letra nem dar para decorar */
export function answerSlot(id: string): number {
  if (A.slots[id] !== undefined) return A.slots[id];
  const last = Object.values(A.slots).at(-1);
  if (!A.deck.length) {
    A.deck = shuffle([0, 1, 2]);
    if (A.deck[0] === last) A.deck.push(A.deck.shift()!);
  }
  return (A.slots[id] = A.deck.shift()!);
}

/** ordem das alternativas com a certa na posição sorteada */
export function answerOrder(s: Symptom): number[] {
  const wrong = shuffle(s.causes.map((_, i) => i).filter(i => i !== s.right));
  wrong.splice(answerSlot(s.id), 0, s.right);
  return wrong;
}

/** acertar a causa raiz dá a evidência forte (com número); errar dá a fraca */
export function collect(s: Symptom, rightCause: boolean): Evidence {
  const ev: Evidence = { id: s.id, type: s.evidence.type, strong: rightCause, title: s.evidence.title,
                         text: rightCause ? s.evidence.strong : s.evidence.weak };
  A.evidences = A.evidences.filter(e => e.id !== s.id).concat(ev);
  return ev;
}
export const hasEvidence = (id: string) => A.evidences.some(e => e.id === id);

/** ouvir uma área antes da reunião: libera a dica dela e aumenta a confiança daquela área */
export function hear(npc: string, area?: Area) {
  if (A.heard.includes(npc)) return false;
  A.heard.push(npc);
  if (area) A.confianca[area] = clamp(A.confianca[area] + 5);
  return true;
}

// ---------------------------------------------------------------- reunião com a diretoria
export const PROMISE_ID = 'promessa';
export const STALL_ID = 'tempo';
export type PlayResult = { kind: 'forte' | 'fraco' | 'fora' | 'promessa' | 'tempo'; delta: number; capital: number };

export const SCORE = { forte: 25, fraco: 15, foraForte: 5, foraFraco: 0, promessa: 10, capitalFora: -5 };
export const THRESHOLD = { total: 75, piloto: 50 };

export class Meeting {
  score = 0;
  round = 0;
  used: string[] = [];
  promised = false;
  constructor(public objections: Objection[], public evidences: Evidence[]) {}

  get done() { return this.round >= this.objections.length; }
  get objection() { return this.objections[this.round]; }
  hintKnown(o = this.objection) { return A.heard.includes(o.hintFrom); }

  /** o que o jogador pode jogar nesta rodada */
  options() {
    const cards = this.evidences.filter(e => !this.used.includes(e.id)).map(e => ({ id: e.id, ev: e }));
    const extra: { id: string; ev?: Evidence }[] = [];
    if (!this.promised) extra.push({ id: PROMISE_ID });
    extra.push({ id: STALL_ID });
    return [...cards, ...extra];
  }

  play(id: string): PlayResult {
    if (this.done) throw new Error('reunião encerrada');
    const o = this.objection;
    let r: PlayResult;
    if (id === PROMISE_ID) {
      if (this.promised) throw new Error('promessa já feita');
      this.promised = true; A.promessa = true;
      r = { kind: 'promessa', delta: SCORE.promessa, capital: 0 };
    } else if (id === STALL_ID) {
      r = { kind: 'tempo', delta: 0, capital: 0 };
    } else {
      const ev = this.evidences.find(e => e.id === id);
      if (!ev || this.used.includes(id)) throw new Error('evidência indisponível: ' + id);
      this.used.push(id);
      if (ev.type === o.wants) r = { kind: ev.strong ? 'forte' : 'fraco', delta: ev.strong ? SCORE.forte : SCORE.fraco, capital: 0 };
      else r = { kind: 'fora', delta: ev.strong ? SCORE.foraForte : SCORE.foraFraco, capital: SCORE.capitalFora };
    }
    this.score = clamp(this.score + r.delta);
    A.capital = clamp(A.capital + r.capital);
    this.round++;
    return r;
  }

  /** aplica o resultado no estado da Academy */
  close(): Outcome {
    const o = outcomeOf(this.score);
    A.outcome = o;
    A.orcamento = o.orcamento;
    A.capital = clamp(A.capital + o.capital);
    return o;
  }
}

export interface Outcome { id: 'total' | 'piloto' | 'minimo'; title: string; text: string; orcamento: number; capital: number }
export function outcomeOf(score: number): Outcome {
  if (score >= THRESHOLD.total) return { id: 'total', title: 'Programa aprovado', orcamento: 100, capital: 20,
    text: 'A diretoria aprova o programa de MDM com o orçamento pedido.' };
  if (score >= THRESHOLD.piloto) return { id: 'piloto', title: 'Piloto aprovado', orcamento: 60, capital: 0,
    text: 'A diretoria aprova um piloto, com parte do orçamento, e quer ver resultado antes de ampliar.' };
  return { id: 'minimo', title: 'Piloto mínimo', orcamento: 30, capital: -10,
    text: 'A diretoria não se convenceu. Libera um piloto pequeno e fica de olho.' };
}

export interface Effects { capital?: number; orcamento?: number; confianca?: Partial<Record<Area, number>> }
export function applyEffects(e: Effects) {
  if (e.capital) A.capital = clamp(A.capital + e.capital);
  if (e.orcamento) A.orcamento = clamp(A.orcamento + e.orcamento);
  for (const [k, v] of Object.entries(e.confianca ?? {})) A.confianca[k as Area] = clamp(A.confianca[k as Area] + (v ?? 0));
}

/** escolha do primeiro domínio: cada opção compra um resultado e adia outro */
export function decide(opt: DomainOption) {
  A.domain = opt.id;
  applyEffects(opt.effects);
}

// ---------------------------------------------------------------- fase 2: time de governança
/** ordem das áreas oferecidas para um grupo de campos, com a certa na posição sorteada */
export function ownerOrder(f: FieldGroup): number[] {
  const wrong = shuffle(f.options.map((_, i) => i).filter(i => i !== f.right));
  wrong.splice(answerSlot(f.id), 0, f.right);
  return wrong;
}
/** o jogador aponta o dono de um grupo de campos */
export function mapField(f: FieldGroup, chosen: number) {
  const o = { area: f.options[chosen], right: chosen === f.right };
  A.owners[f.id] = o;
  return o;
}
export const mapped = (id: string) => !!A.owners[id]?.right;

/** começa a fase 2: sem a fase 1, assume um piloto aprovado; com ela, as escolhas de antes voltam */
export function startFase2(carry: boolean): { who: string; text: string }[] {
  const out: { who: string; text: string }[] = [];
  if (!carry) {
    newAcademy();
    Object.assign(A, { capital: 55, orcamento: 60, outcome: outcomeOf(THRESHOLD.piloto) });
    out.push({ who: '', text: 'Começando direto pela fase 2: a diretoria aprovou um piloto, com 60% do orçamento.' });
  }
  A.heard = [];
  if (A.promessa && !A.cobrada) {
    A.cobrada = true;
    A.capital = clamp(A.capital - 10);
    out.push({ who: 'Rita (CFO)', text: 'Três meses, lembra? Já se passaram dois, e o cadastro continua igual. Capital político -10.' });
  }
  if (A.domain === 'fornecedor')
    out.push({ who: 'Marta (Fiscal)', text: 'Começar por fornecedor foi a escolha certa para nós. Pode contar com o Fiscal nessa conversa.' });
  if (A.orcamento < 20)
    out.push({ who: 'Helena (Gerente)', text: 'O orçamento está curto. Se precisar de alguém dedicado para coordenar, não vai ter dinheiro.' });
  return out;
}

export interface MedPlay { delta: number; full: boolean; missing: string[] }
/** mediação: cada rodada, uma proposta. A que separa a posse do registro da posse do campo aproxima as áreas,
 *  e só convence por inteiro se o jogador mapeou os grupos de campos de que ela fala */
export class Mediation {
  score: number;
  round = 0;
  picks: string[] = [];
  constructor(public rounds: MedRound[]) {
    this.score = A.domain === 'fornecedor' ? 10 : 0;   // a Marta já chega aberta
  }
  get done() { return this.round >= this.rounds.length; }
  get current() { return this.rounds[this.round]; }
  hintKnown(r = this.current) { return A.heard.includes(r.hintFrom); }
  play(id: string): MedPlay {
    if (this.done) throw new Error('mediação encerrada');
    const opt = this.current.options.find(o => o.id === id);
    if (!opt) throw new Error('opção inexistente: ' + id);
    const missing = (opt.needs ?? []).filter(n => !mapped(n));
    const full = !missing.length;
    const delta = full ? opt.acordo : Math.round(opt.acordo / 2);
    this.score = clamp(this.score + delta);
    applyEffects({ confianca: opt.confianca });
    this.picks.push(id);
    this.round++;
    return { delta, full, missing };
  }
  close(): Outcome {
    const o = mediationOutcome(this.score);
    A.acordo = o;
    applyEffects({ capital: o.capital, confianca: o.id === 'minimo' ? { compras: -5, fiscal: -5 } : {} });
    return o;
  }
}
export const MED_THRESHOLD = { total: 70, piloto: 40 };
export function mediationOutcome(score: number): Outcome {
  if (score >= MED_THRESHOLD.total) return { id: 'total', title: 'Acordo firmado', orcamento: 0, capital: 10,
    text: 'Ana e Marta saem da sala com a divisão clara: cada uma responde pelo que é dela.' };
  if (score >= MED_THRESHOLD.piloto) return { id: 'piloto', title: 'Acordo parcial', orcamento: 0, capital: 0,
    text: 'As duas aceitam a proposta, mas sem entusiasmo. Alguns pontos vão voltar a ser discutidos.' };
  return { id: 'minimo', title: 'Impasse', orcamento: 0, capital: -10,
    text: 'Ninguém cedeu. A briga pelo cadastro de fornecedor continua, agora com você no meio.' };
}

/** escolha registrada da fase 2 (modelo de posse ou sponsor) */
export function choose(kind: 'model' | 'sponsor' | 'rigor', id: string, effects: Effects) {
  A[kind] = id;
  applyEffects(effects);
}

// ---------------------------------------------------------------- fase 3: políticas e padrões
/** ordem das alternativas de uma amostra, com a certa na posição sorteada */
export function sampleOrder(sm: Sample): number[] {
  const wrong = shuffle(sm.options.map((_, i) => i).filter(i => i !== sm.right));
  wrong.splice(answerSlot(sm.id), 0, sm.right);
  return wrong;
}
/** o jogador responde a amostra: acertar o tipo de regra sustenta o argumento na oficina */
export function collectSample(sm: Sample, chosen: number) {
  const right = chosen === sm.right;
  A.samples[sm.id] = right;
  return right;
}
export const sampled = (id: string) => !!A.samples[id];

/** começa a fase 3: sem as fases anteriores, assume o que a fase 2 costuma deixar; com elas, as escolhas voltam */
export function startFase3(carry: boolean): { who: string; text: string }[] {
  const out: { who: string; text: string }[] = [];
  if (!carry) {
    newAcademy();
    Object.assign(A, { capital: 55, orcamento: 45, outcome: outcomeOf(THRESHOLD.piloto), model: 'grupos', sponsor: 'helena',
                       acordo: mediationOutcome(MED_THRESHOLD.total) });
    out.push({ who: '', text: 'Começando direto pela fase 3: há um piloto aprovado, posse por grupo de campos e a Helena como sponsor.' });
  }
  A.heard = [];
  if (A.domain === 'material')
    out.push({ who: 'Igor (Engenharia)', text: 'Vocês começaram por material, então a briga da descrição chegou cedo. Pelo menos estou na mesa desde o início.' });
  if (A.sponsor === 'cfo')
    out.push({ who: 'Rita (CFO)', text: 'Política escrita eu aprovo rápido na diretoria. Tragam uma que as duas áreas assinem.' });
  if (A.acordo?.id === 'minimo')
    out.push({ who: 'Ana (Compras)', text: 'Depois daquele impasse do fornecedor, eu chego desconfiada em qualquer reunião de regra.' });
  if (A.orcamento < 15)
    out.push({ who: 'Helena (Gerente)', text: 'O orçamento está curto. Classificar itens por criticidade custa, talvez não dê.' });
  return out;
}

export interface RulePlay { eng: number; com: number; delta: number; full: boolean }
/** oficina da política: cada rodada escreve uma regra. O placar é o lado MENOS satisfeito:
 *  agradar só uma área não sobe o equilíbrio. A regra que dosa pelo risco convence as duas,
 *  e só por inteiro se o jogador coletou a amostra que a sustenta */
export class Workshop {
  eng: number;
  com: number;
  round = 0;
  picks: string[] = [];
  constructor(public rounds: RuleRound[]) {
    this.eng = 40 + (A.domain === 'material' ? 10 : 0) + (A.sponsor === 'cfo' ? 5 : 0);
    this.com = 40 + (A.acordo?.id === 'minimo' ? -10 : 0) + (A.sponsor === 'cfo' ? 5 : 0);
  }
  get score() { return Math.min(this.eng, this.com); }
  get done() { return this.round >= this.rounds.length; }
  get current() { return this.rounds[this.round]; }
  hintKnown(r = this.current) { return A.heard.includes(r.hintFrom); }
  play(id: string): RulePlay {
    if (this.done) throw new Error('oficina encerrada');
    const opt = this.current.options.find(o => o.id === id);
    if (!opt) throw new Error('opção inexistente: ' + id);
    const full = !opt.needs || sampled(opt.needs);
    const k = (v: number) => (full || v < 0 ? v : Math.round(v / 2));
    const before = this.score, eng = k(opt.eng), com = k(opt.com);
    this.eng = clamp(this.eng + eng); this.com = clamp(this.com + com);
    applyEffects({ confianca: { engenharia: Math.round(eng / 2), compras: Math.round(com / 2) } });
    this.picks.push(id);
    A.regras.push(opt.rule);
    this.round++;
    return { eng, com, delta: this.score - before, full };
  }
  close(): Outcome {
    const o = workshopOutcome(this.score);
    A.oficina = o;
    applyEffects({ capital: o.capital });
    return o;
  }
}
export const WS_THRESHOLD = { total: 70, piloto: 50 };
export function workshopOutcome(score: number): Outcome {
  if (score >= WS_THRESHOLD.total) return { id: 'total', title: 'Política assinada', orcamento: 0, capital: 10,
    text: 'Igor e Ana assinam a política de material. Cada um cedeu num ponto e ganhou noutro.' };
  if (score >= WS_THRESHOLD.piloto) return { id: 'piloto', title: 'Política com ressalvas', orcamento: 0, capital: 0,
    text: 'A política sai, mas uma das áreas assina contrariada. Vai pedir exceção na primeira chance.' };
  return { id: 'minimo', title: 'Política no papel', orcamento: 0, capital: -10,
    text: 'A política foi escrita, mas ninguém se comprometeu com ela. Na prática, cada um segue fazendo do seu jeito.' };
}
