// Debriefing de cada fase da Academy: o que o jogador fez, recursos, consequências, conceito e o que vem.
import { C } from './palette';
import { A, AREA_NAME, ARG_NAME, mapped, sampled, type Area } from './governanca';
import { DEBRIEF, DOMAINS, PROMISE, SYMPTOMS } from './data/fase1';
import { DEBRIEF2, FIELDS, MODELS, SPONSORS } from './data/fase2';
import { DEBRIEF3, RIGOR, SAMPLES, WORKSHOP } from './data/fase3';

export type Line = { text: string; color?: string; bar?: number; cells?: string[] };   // cells: linha de tabela
export interface DPage { title: string; lines: Line[] }
export interface DebriefSpec { title: string; pages: DPage[]; nextLabel: string; next: { scene: string; data?: object } }

const resources = (): DPage => ({ title: 'RECURSOS', lines: [
  { text: `Orçamento: ${A.orcamento}%`, bar: A.orcamento },
  { text: `Capital político: ${A.capital}`, bar: A.capital },
  ...(Object.keys(A.confianca) as Area[]).map(k => ({ text: `${AREA_NAME[k]}: ${A.confianca[k]}`, bar: A.confianca[k] })),
] });
const heardCount = () => A.heard.filter(h => h !== 'porta').length;

function fase1(): DebriefSpec {
  const dom = DOMAINS.find(d => d.id === A.domain);
  const strong = A.evidences.filter(e => e.strong).length;
  const conseq: Line[] = [];
  if (dom) conseq.push({ text: `Começar por ${dom.name}: ${dom.later}`, color: C.cy });
  if (A.promessa) conseq.push({ text: `Promessa de resultado rápido. ${PROMISE.note}`, color: C.o });
  if (A.outcome?.id === 'minimo') conseq.push({ text: 'Com piloto mínimo, a fase 2 começa com pouca margem de erro.', color: C.o });
  if (A.outcome?.id === 'total') conseq.push({ text: 'Com o programa aprovado, a diretoria vai querer indicador de resultado.', color: C.lg });
  const missed = Object.values(SYMPTOMS).filter(s => !A.evidences.some(e => e.id === s.id));
  if (missed.length) conseq.push({ text: `Sintoma não investigado: ${missed.map(s => s.name).join(', ')}.`, color: C.l });
  return {
    title: 'DEBRIEFING - FASE 1',
    pages: [
      { title: 'O QUE VOCÊ FEZ', lines: [
        { text: `Evidências: ${A.evidences.length}/4, ${strong} forte(s)`, color: C.y },
        ...A.evidences.map(e => ({ text: `${e.strong ? '+' : '-'} ${e.title} (${ARG_NAME[e.type].toLowerCase()})`, color: e.strong ? C.lg : C.l })),
        { text: `Pessoas ouvidas antes da reunião: ${heardCount()}`, color: C.y },
        { text: `Reunião: ${A.outcome?.title ?? '-'}`, color: C.y },
        { text: `Primeiro domínio: ${dom?.name ?? '-'}`, color: C.y },
      ] },
      resources(),
      { title: 'O QUE ISSO MUDA DEPOIS', lines: conseq },
      { title: 'CONCEITO DA FASE', lines: DEBRIEF.concept.slice(0, 2).map(text => ({ text })) },
      { title: 'E AGORA', lines: [{ text: DEBRIEF.concept[2] }, { text: DEBRIEF.next, color: C.cy }] },
    ],
    nextLabel: 'ENTER: ir para a fase 2', next: { scene: 'World', data: { chapter: -2, carry: true } },
  };
}

const PARTY: Record<string, string> = { ...AREA_NAME, recebimento: 'Recebimento', steward: 'Steward' };
/** siglas da tabela RACI (a página tem 36 colunas de texto) */
export const SIGLA: Record<string, string> = { Compras: 'COM', Fiscal: 'FIS', Financeiro: 'FIN', Recebimento: 'REC', Steward: 'STW', 'Operação': 'OPE', Comercial: 'CML', Engenharia: 'ENG' };
const SHORT: Record<string, string> = { gerais: 'Gerais', fiscais: 'Fiscais', bancarios: 'Bancários', comerciais: 'Comerciais' };

/** matriz RACI do fornecedor que sai do modelo escolhido (e, na posse por grupo, do que o jogador mapeou) */
export function raci(): { group: string; short: string; a: string; r: string; c: string; i: string; wrong: boolean }[] {
  return Object.values(FIELDS).map(f => {
    let a: string, r: string, wrong = false;
    if (A.model === 'compras') { a = 'compras'; r = 'compras'; }
    else if (A.model === 'fiscal') { a = 'fiscal'; r = 'compras'; }
    else {
      const o = A.owners[f.id];
      a = o ? o.area : f.options[f.right];
      wrong = !!o && !o.right;
      r = 'steward';
    }
    return { group: f.name, short: SHORT[f.id], a: PARTY[a], r: PARTY[r], c: PARTY[f.consulted], i: PARTY[f.informed], wrong };
  });
}

function fase2(): DebriefSpec {
  const model = MODELS.find(m => m.id === A.model), sponsor = SPONSORS.find(s => s.id === A.sponsor);
  const rows = raci();
  const conseq: Line[] = [];
  if (model) conseq.push({ text: `Posse "${model.name}": ${model.later}`, color: C.cy });
  if (sponsor) conseq.push({ text: `Sponsor ${sponsor.name}: ${sponsor.later}`, color: C.cy });
  if (A.acordo?.id === 'minimo') conseq.push({ text: 'O impasse deixou Compras e Fiscal desconfiados: a próxima reunião começa difícil.', color: C.o });
  const wrong = rows.filter(r => r.wrong);
  if (wrong.length) conseq.push({ text: `Dono errado em ${wrong.map(r => r.group.toLowerCase()).join(', ')}: o problema volta quando o primeiro erro aparecer.`, color: C.o });
  if (A.model !== 'grupos') conseq.push({ text: 'Uma área dona de tudo decide o que não conhece: os erros dos outros grupos continuam.', color: C.o });
  return {
    title: 'DEBRIEFING - FASE 2',
    pages: [
      { title: 'O QUE VOCÊ FEZ', lines: [
        { text: `Grupos de campos mapeados: ${Object.values(FIELDS).filter(f => mapped(f.id)).length}/4`, color: C.y },
        ...Object.values(FIELDS).map(f => {
          const o = A.owners[f.id];
          return { text: `${o?.right ? '+' : '-'} ${f.name}: ${o ? AREA_NAME[o.area] : 'não mapeado'}`, color: o?.right ? C.lg : C.l };
        }),
        { text: `Pessoas ouvidas: ${heardCount()}`, color: C.y },
        { text: `Mediação: ${A.acordo?.title ?? '-'}`, color: C.y },
        { text: `Posse: ${model?.name ?? '-'}. Sponsor: ${sponsor?.name ?? '-'}`, color: C.y },
      ] },
      { title: 'MATRIZ RACI DO FORNECEDOR', lines: [
        { text: '', cells: ['GRUPO', 'A', 'R', 'C', 'I'], color: C.l },
        ...rows.map(r => ({ text: '', cells: [r.short + (r.wrong ? '*' : ''), SIGLA[r.a], SIGLA[r.r], SIGLA[r.c], SIGLA[r.i]],
                            color: r.wrong ? C.o : C.w })),
        { text: 'A aprova (um só) · R faz · C é consultado · I é informado', color: C.cy },
        { text: 'COM Compras · FIS Fiscal · FIN Financeiro · REC Recebimento · STW Steward', color: C.l },
        ...(rows.some(r => r.wrong) ? [{ text: '* dono errado: você apontou a área errada no mapeamento.', color: C.o }] : []),
      ] },
      resources(),
      { title: 'O QUE ISSO MUDA DEPOIS', lines: conseq },
      { title: 'CONCEITO DA FASE', lines: DEBRIEF2.concept.slice(0, 2).map(text => ({ text })) },
      { title: 'E AGORA', lines: [{ text: DEBRIEF2.concept[2] }, { text: DEBRIEF2.next, color: C.cy }] },
    ],
    nextLabel: 'ENTER: ir para a fase 3', next: { scene: 'World', data: { chapter: -3, carry: true } },
  };
}

function fase3(): DebriefSpec {
  const rigor = RIGOR.find(r => r.id === A.rigor);
  const rules = WORKSHOP.map((r, i) => {
    const o = r.options.find(x => x.rule === A.regras[i]);
    return { topic: r.topic, text: A.regras[i] ?? '-', good: !!o?.needs };
  });
  const conseq: Line[] = [];
  if (rigor) conseq.push({ text: `Política ${rigor.name.toLowerCase()}: ${rigor.later}`, color: C.cy });
  if (A.oficina?.id === 'minimo') conseq.push({ text: 'Política no papel: sem compromisso das áreas, a regra vira exceção na primeira pressa.', color: C.o });
  const weak = rules.filter(r => !r.good);
  if (weak.length) conseq.push({ text: `Regra que pende para um lado em ${weak.map(r => r.topic.toLowerCase()).join(', ')}: a área que perdeu vai pedir exceção.`, color: C.o });
  const missed = Object.values(SAMPLES).filter(sm => !sampled(sm.id));
  if (missed.length) conseq.push({ text: `Amostra sem a regra certa: ${missed.map(sm => sm.name).join(', ')}.`, color: C.l });
  return {
    title: 'DEBRIEFING - FASE 3',
    pages: [
      { title: 'O QUE VOCÊ FEZ', lines: [
        { text: `Amostras com a regra certa: ${missed.length ? 4 - missed.length : 4}/4`, color: C.y },
        ...Object.values(SAMPLES).map(sm => {
          const got = A.samples[sm.id];
          return { text: `${got ? '+' : '-'} ${sm.name}: ${got === undefined ? 'não coletada' : got ? 'regra certa' : 'regra errada'}`, color: got ? C.lg : C.l };
        }),
        { text: `Pessoas ouvidas: ${heardCount()}`, color: C.y },
        { text: `Oficina: ${A.oficina?.title ?? '-'}`, color: C.y },
        { text: `Rigor: ${rigor?.name ?? '-'}`, color: C.y },
      ] },
      { title: 'A POLÍTICA DE MATERIAL', lines: [
        ...rules.map(r => ({ text: `${r.good ? '+' : '-'} ${r.text}`, color: r.good ? C.lg : C.o })),
        { text: `Rigor geral: ${rigor?.name ?? '-'}`, color: C.y },
        { text: 'Legenda: + dosada pelo risco · - pende para uma área', color: C.l },
      ] },
      resources(),
      { title: 'O QUE ISSO MUDA DEPOIS', lines: conseq },
      { title: 'CONCEITO DA FASE', lines: DEBRIEF3.concept.slice(0, 2).map(text => ({ text })) },
      { title: 'E AGORA', lines: [{ text: DEBRIEF3.concept[2] }, { text: DEBRIEF3.next, color: C.cy }, { text: '(em construção)', color: C.l }] },
    ],
    nextLabel: 'ENTER para voltar ao início', next: { scene: 'Title' },
  };
}

export const DEBRIEFS: Record<string, () => DebriefSpec> = { fase1, fase2, fase3 };
