// Reuniões das fases da Academy. Cada fase tem as suas regras (governanca.ts); aqui elas viram o que a
// cena Meeting mostra: pergunta da rodada, opções, resultado e desfecho. Sem Phaser, para dar para testar.
import { A, Meeting, Mediation, Workshop, WS_THRESHOLD, PROMISE_ID, SCORE, THRESHOLD, MED_THRESHOLD, ARG_NAME, AREA_NAME,
         type ArgType, type Area } from './governanca';
import { OBJECTIONS, PROMISE } from './data/fase1';
import { MEDIATION, FIELDS } from './data/fase2';
import { WORKSHOP, SAMPLES } from './data/fase3';
import { shuffle } from './state';

/** cor de cada pedaço de texto, resolvida na cena */
export type Tone = ArgType | 'good' | 'mid' | 'bad' | 'info' | 'dim' | 'gray' | 'w';

export interface MOption { id: string; label: string; tag?: string; tagTone?: Tone; head: string; headTone: Tone; body: string }
export interface MRound { who: string; char: string; text: string; hint?: string; n: number; total: number }
export interface MResult {
  who: string; reaction: string; mood: 'good' | 'ok' | 'bad' | 'neutral';
  scoreLine: string; scoreTone: Tone; notes?: string;
  why: string; whyTone: Tone;
  card?: { title: string; titleTone: Tone; text: string; textTone: Tone };
}
export interface MOutcome { title: string; text: string; tone: Tone; rows: [string, string][]; nextLabel: string; next: { scene: string; data?: object } }
export interface MeetingLike {
  barLabel: string;
  people: { char: string; x: number }[];
  intro: { title: string; text: string; rules: [string, Tone][] };
  thresholds: [number, number];
  readonly score: number;
  readonly done: boolean;
  round(): MRound;
  options(): MOption[];
  play(id: string): MResult;
  close(): MOutcome;
}

const signed = (v: number) => (v >= 0 ? '+' : '') + v;

// ---------------------------------------------------------------- fase 1: o caso de negócio para a diretoria
const REACTION1: Record<string, string> = {
  forte: 'É esse o argumento que eu queria ouvir.',
  fraco: 'Faz sentido... mas cadê o número?',
  fora: 'Não foi isso que eu perguntei.',
  promessa: 'Três meses. Anotado. Vou cobrar.',
  tempo: 'Então volte quando tiver o dado.',
};
const STALL = { title: 'Pedir tempo para trazer o dado', text: 'Não convence nada nesta pergunta, mas também não gasta capital político.' };

export function fase1Meeting(): MeetingLike {
  const M = new Meeting(OBJECTIONS, A.evidences.slice());
  return {
    barLabel: 'CONVENCIMENTO',
    people: [{ char: 'cfo', x: 190 }, { char: 'helena', x: 288 }],
    intro: {
      title: 'COMO FUNCIONA A REUNIÃO',
      text: `A Rita e a Helena fazem ${OBJECTIONS.length} perguntas. Em cada uma, você responde com UMA das suas evidências.`,
      rules: [
        ['Cada pergunta pede um tipo:', 'w'],
        ['custo, dinheiro ...... FINANCEIRO', 'financeiro'],
        ['fábrica, operação .... OPERACIONAL', 'operacional'],
        ['multa, prazo ......... RISCO', 'risco'],
        [`Tipo certo, com número: +${SCORE.forte}`, 'good'],
        [`Tipo certo, sem número: +${SCORE.fraco}`, 'good'],
        ['Tipo errado: quase nada, -capital', 'bad'],
        [`${THRESHOLD.total} aprova o programa; ${THRESHOLD.piloto}, piloto`, 'info'],
      ],
    },
    thresholds: [THRESHOLD.piloto, THRESHOLD.total],
    get score() { return M.score; },
    get done() { return M.done; },
    round() {
      const o = M.objection;
      return { who: o.who, char: o.char, text: o.text, hint: M.hintKnown() ? o.hint : undefined, n: M.round + 1, total: M.objections.length };
    },
    options() {
      return M.options().map(op => {
        if (op.ev) return {
          id: op.id, label: op.ev.title, tag: { financeiro: 'FIN', operacional: 'OPE', risco: 'RIS' }[op.ev.type],
          tagTone: op.ev.strong ? op.ev.type : 'gray' as Tone,
          head: `${ARG_NAME[op.ev.type]} · ${op.ev.strong ? 'FORTE (tem número)' : 'FRACA (sem número)'}`,
          headTone: op.ev.strong ? op.ev.type : 'dim' as Tone, body: op.ev.text,
        };
        if (op.id === PROMISE_ID) return { id: op.id, label: PROMISE.title, head: `PROMESSA · +${SCORE.promessa}, só uma vez`, headTone: 'bad' as Tone, body: PROMISE.note };
        return { id: op.id, label: STALL.title, head: 'SEM ARGUMENTO · +0', headTone: 'dim' as Tone, body: STALL.text };
      });
    },
    play(id) {
      const o = M.objection, r = M.play(id), ev = M.evidences.find(e => e.id === id);
      const why = r.kind === 'forte' ? `A pergunta pedia ${ARG_NAME[o.wants]} e você trouxe ${ARG_NAME[o.wants]} com número.`
        : r.kind === 'fraco' ? `Tipo certo (${ARG_NAME[o.wants]}), mas a evidência é fraca: sem número.`
        : r.kind === 'fora' ? `A pergunta pedia ${ARG_NAME[o.wants]}; você trouxe ${ARG_NAME[ev!.type]}.`
        : r.kind === 'promessa' ? PROMISE.note : STALL.text;
      return {
        who: o.who, reaction: REACTION1[r.kind],
        mood: r.kind === 'forte' ? 'good' : r.kind === 'fraco' ? 'ok' : r.kind === 'fora' ? 'bad' : 'neutral',
        scoreLine: `Convencimento ${signed(r.delta)}`, scoreTone: r.delta >= 15 ? 'good' : r.capital ? 'bad' : 'dim',
        notes: r.capital ? `Capital político ${r.capital}` : undefined,
        why, whyTone: r.kind === 'fora' || r.kind === 'promessa' ? 'bad' : 'w',
        card: ev && { title: ev.title, titleTone: ev.type, text: ev.text, textTone: ev.strong ? 'info' : 'dim' },
      };
    },
    close() {
      const out = M.close();
      return {
        title: out.title, text: out.text, tone: out.id === 'total' ? 'good' : out.id === 'piloto' ? 'mid' : 'bad',
        rows: [['Convencimento', `${M.score}/100`], ['Orçamento aprovado', `${A.orcamento}%`],
               ['Capital político', `${A.capital}`], ['Promessa feita', A.promessa ? 'sim' : 'não']],
        nextLabel: 'ENTER: escolher o primeiro domínio', next: { scene: 'Decision', data: { key: 'fase1-dominio' } },
      };
    },
  };
}

// ---------------------------------------------------------------- fase 2: mediação Ana × Marta
export function fase2Meeting(): MeetingLike {
  const M = new Mediation(MEDIATION);
  // a ordem das propostas muda a cada partida: a boa não fica sempre no mesmo lugar
  const orders = MEDIATION.map(r => shuffle(r.options.map(o => o.id)));
  const fieldNames = (ids: string[]) => ids.map(i => FIELDS[i].name.toLowerCase()).join(' e ');
  return {
    barLabel: 'ACORDO',
    people: [{ char: 'ana', x: 172 }, { char: 'marta', x: 232 }, { char: 'cfo', x: 292 }],
    intro: {
      title: 'COMO FUNCIONA A MEDIAÇÃO',
      text: 'Ana (Compras) e Marta (Fiscal) disputam o cadastro de fornecedor. A cada fala, você faz UMA proposta.',
      rules: [
        ['Acordo bom: cada área responde', 'good'],
        ['pelo grupo de campos que é dela.', 'good'],
        ['Uma área levar tudo não é acordo.', 'bad'],
        ['Empurrar a decisão afasta as duas.', 'bad'],
        ['Proposta sobre um grupo de campos', 'info'],
        ['que você não mapeou vale metade.', 'info'],
        [`${MED_THRESHOLD.total} firma o acordo; ${MED_THRESHOLD.piloto}, parcial`, 'info'],
      ],
    },
    thresholds: [MED_THRESHOLD.piloto, MED_THRESHOLD.total],
    get score() { return M.score; },
    get done() { return M.done; },
    round() {
      const r = M.current;
      return { who: r.who, char: r.char, text: r.text, hint: M.hintKnown() ? r.hint : undefined, n: M.round + 1, total: M.rounds.length };
    },
    options() {
      const r = M.current;
      return orders[M.round].map(id => {
        const o = r.options.find(x => x.id === id)!;
        return { id, label: o.label, head: 'O QUE ISSO SIGNIFICA', headTone: 'dim' as Tone, body: o.detail };
      });
    },
    play(id) {
      const r = M.current, o = r.options.find(x => x.id === id)!;
      const p = M.play(id);
      const conf = Object.entries(o.confianca).filter(([, v]) => v).map(([k, v]) => `${AREA_NAME[k as Area]} ${signed(v!)}`).join('  ');
      const why = o.needs ? (p.full ? 'Você separou quem é dono do registro de quem é dono de cada grupo de campos.'
                                    : `A ideia é boa, mas você não mapeou ${fieldNames(p.missing)}: sem isso, o argumento fica no ar e vale metade.`)
        : o.acordo > 0 ? 'Uma área ganha e a outra perde: isso não é acordo.'
        : 'Isso empurra o problema em vez de resolver.';
      const reaction = p.delta >= 25 ? 'Assim dá para trabalhar.' : p.delta >= 10 ? 'Pode ser, mas tem ponta solta.'
        : p.delta >= 0 ? 'Isso não resolve nada para mim.' : 'Assim não dá.';
      return {
        who: r.who, reaction, mood: p.delta >= 25 ? 'good' : p.delta >= 10 ? 'ok' : 'bad',
        scoreLine: `Acordo ${signed(p.delta)}`, scoreTone: p.delta >= 25 ? 'good' : p.delta > 0 ? 'mid' : 'bad',
        notes: conf ? `Confiança: ${conf}` : undefined,
        why, whyTone: o.needs && p.full ? 'good' : o.needs ? 'mid' : 'bad',
      };
    },
    close() {
      const out = M.close();
      return {
        title: out.title, text: out.text, tone: out.id === 'total' ? 'good' : out.id === 'piloto' ? 'mid' : 'bad',
        rows: [['Acordo', `${M.score}/100`], ['Capital político', `${A.capital}`],
               ['Confiança de Compras', `${A.confianca.compras}`], ['Confiança do Fiscal', `${A.confianca.fiscal}`]],
        nextLabel: 'ENTER: decidir quem é dono', next: { scene: 'Decision', data: { key: 'fase2-modelo' } },
      };
    },
  };
}

// ---------------------------------------------------------------- fase 3: oficina da política de material
export function fase3Meeting(): MeetingLike {
  const M = new Workshop(WORKSHOP);
  const orders = WORKSHOP.map(r => shuffle(r.options.map(o => o.id)));
  return {
    barLabel: 'EQUILÍBRIO',
    people: [{ char: 'igor', x: 172 }, { char: 'ana', x: 232 }, { char: 'cfo', x: 292 }],
    intro: {
      title: 'COMO FUNCIONA A OFICINA',
      text: `Igor e Ana escrevem a política de material. São ${WORKSHOP.length} regras; em cada uma, você propõe UMA.`,
      rules: [
        ['A barra é a área menos contente:', 'w'],
        ['agradar só uma não sobe a barra.', 'w'],
        ['Precisão técnica: Engenharia.', 'info'],
        ['Prazo de atendimento: Compras.', 'info'],
        ['Rigor dosado pelo risco: as duas.', 'good'],
        ['Sem a amostra que prova: metade.', 'bad'],
        [`${WS_THRESHOLD.total} assina; ${WS_THRESHOLD.piloto}, com ressalvas`, 'info'],
      ],
    },
    thresholds: [WS_THRESHOLD.piloto, WS_THRESHOLD.total],
    get score() { return M.score; },
    get done() { return M.done; },
    round() {
      const r = M.current;
      return { who: r.who, char: r.char, text: r.text, hint: M.hintKnown() ? r.hint : undefined, n: M.round + 1, total: M.rounds.length };
    },
    options() {
      const r = M.current;
      return orders[M.round].map(id => {
        const o = r.options.find(x => x.id === id)!;
        return { id, label: o.label, head: `REGRA DE ${r.topic.toUpperCase()}`, headTone: 'dim' as Tone, body: o.detail };
      });
    },
    play(id) {
      const r = M.current, o = r.options.find(x => x.id === id)!;
      const p = M.play(id);
      const why = o.needs ? (p.full ? 'A regra ataca a causa, e a sua amostra prova o ponto: as duas áreas aceitam.'
                                    : `A regra é boa, mas a amostra "${SAMPLES[o.needs].name}" ficou fraca: o argumento vale metade.`)
        : o.eng > 0 && o.com < 0 ? 'Agrada a Engenharia e afasta Compras: o equilíbrio fica no lado mais fraco.'
        : o.com > 0 && o.eng < 0 ? 'Agrada Compras e afasta a Engenharia: o equilíbrio fica no lado mais fraco.'
        : 'Ninguém ganha: essa regra não resolve o problema.';
      const reaction = p.delta >= 10 ? 'Assim eu assino.' : p.delta > 0 ? 'Pode ser, mas falta alguma coisa.'
        : p.eng + p.com > 0 ? 'Para um lado está ótimo. Para o outro, não.' : 'Assim não dá.';
      return {
        who: r.who, reaction, mood: p.delta >= 10 ? 'good' : p.delta > 0 ? 'ok' : 'bad',
        scoreLine: `Engenharia ${signed(p.eng)} · Compras ${signed(p.com)}`, scoreTone: p.delta >= 10 ? 'good' : p.delta > 0 ? 'mid' : 'bad',
        notes: `Agora: Engenharia ${M.eng} · Compras ${M.com}`,
        why, whyTone: o.needs && p.full ? 'good' : o.needs ? 'mid' : 'bad',
      };
    },
    close() {
      const out = M.close();
      return {
        title: out.title, text: out.text, tone: out.id === 'total' ? 'good' : out.id === 'piloto' ? 'mid' : 'bad',
        rows: [['Equilíbrio', `${M.score}/100`], ['Engenharia', `${M.eng}`], ['Compras', `${M.com}`], ['Capital político', `${A.capital}`]],
        nextLabel: 'ENTER: decidir o rigor da política', next: { scene: 'Decision', data: { key: 'fase3-rigor' } },
      };
    },
  };
}

export const MEETINGS: Record<string, () => MeetingLike> = { fase1: fase1Meeting, fase2: fase2Meeting, fase3: fase3Meeting };
