// Investigações das fases da Academy: o que se vê → uma pergunta com 3 alternativas → um resultado que
// vale para a reunião. Fase 1: sintoma e causa raiz. Fase 2: grupo de campos e quem responde por ele.
import { A, collect, answerOrder, ownerOrder, mapField, sampleOrder, collectSample, ARG_NAME, AREA_NAME } from './governanca';
import { SYMPTOMS } from './data/fase1';
import { FIELDS } from './data/fase2';
import { SAMPLES, KIND_NAME } from './data/fase3';
import { ENEMIES } from './data/enemies';
import { NEED_EVIDENCE } from './data/fase1Mapa';
import type { Ent } from './data/types';
import type { Tone } from './reunioes';

export interface InquiryResult {
  right: boolean;
  header: string; headerTone: Tone;
  note?: string;                                   // quando erra: qual era a certa
  card: { head: string; headTone: Tone; title: string; text: string; textTone: Tone };
}
export interface Inquiry {
  title: string; name: string; spr: string; pal: string;
  intro: string[]; question: string;
  options: string[];                               // já na ordem mostrada
  answer(i: number): InquiryResult;
  lesson: string;
  progress(): string;
}

export const NEED_FIELDS = 3;
export const NEED_SAMPLES = 3;

export function inquiryFor(e: Ent): Inquiry {
  if (e.symptom) {
    const s = SYMPTOMS[e.symptom], d = ENEMIES[s.id], order = answerOrder(s);
    return {
      title: 'INVESTIGAÇÃO', name: s.name, spr: d.spr, pal: d.pal, intro: s.intro, question: s.question,
      options: order.map(i => s.causes[i]), lesson: s.lesson,
      answer(i) {
        const right = order[i] === s.right, ev = collect(s, right);
        return {
          right, header: right ? 'CAUSA RAIZ ENCONTRADA!' : 'Você tratou o sintoma, não a causa.', headerTone: right ? 'good' : 'bad',
          note: right ? undefined : `Causa raiz: ${s.causes[s.right]}.`,
          card: { head: `EVIDÊNCIA ${ev.strong ? 'FORTE' : 'FRACA'} · ${ARG_NAME[ev.type]}`, headTone: ev.type,
                  title: ev.title, text: ev.text, textTone: ev.strong ? 'info' : 'dim' },
        };
      },
      progress() {
        const n = A.evidences.length;
        return n >= NEED_EVIDENCE ? `Evidências: ${n}/4. Já dá para pedir a reunião à Helena.` : `Evidências: ${n}/4. Lição guardada no caderno (tecla C).`;
      },
    };
  }
  if (e.sample) {
    const sm = SAMPLES[e.sample], order = sampleOrder(sm);
    return {
      title: 'AMOSTRA', name: sm.name, spr: 'pasta', pal: 'pasta', intro: sm.intro, question: sm.question,
      options: order.map(i => sm.options[i]), lesson: sm.lesson,
      answer(i) {
        const right = collectSample(sm, order[i]);
        return {
          right, header: right ? 'REGRA ENCONTRADA!' : 'Isso alivia o sintoma, mas não muda a regra.', headerTone: right ? 'good' : 'bad',
          note: right ? undefined : `O que resolve: ${sm.options[sm.right]}.`,
          card: right
            ? { head: `TIPO: ${KIND_NAME[sm.kind]}`, headTone: 'good', title: sm.name, text: sm.finding, textTone: 'info' }
            : { head: 'AMOSTRA FRACA', headTone: 'bad', title: sm.name,
                text: 'Na oficina da política, o argumento sobre isso vale metade.', textTone: 'dim' },
        };
      },
      progress() {
        const n = Object.keys(A.samples).length;
        return n >= NEED_SAMPLES ? `Amostras: ${n}/4. A Helena já pode chamar a oficina.` : `Amostras: ${n}/4. Lição guardada no caderno (tecla C).`;
      },
    };
  }
  const f = FIELDS[e.field!], order = ownerOrder(f);
  const other = (a: string) => (a === 'recebimento' ? 'Recebimento' : AREA_NAME[a as keyof typeof AREA_NAME]);
  return {
    title: 'MAPEAMENTO', name: f.name, spr: 'pasta', pal: 'pasta', intro: f.intro, question: f.question,
    options: order.map(i => AREA_NAME[f.options[i]]), lesson: f.lesson,
    answer(i) {
      const o = mapField(f, order[i]), owner = AREA_NAME[f.options[f.right]];
      return {
        right: o.right, header: o.right ? 'DONO IDENTIFICADO!' : 'Essa área usa o dado, mas não responde.',
        headerTone: o.right ? 'good' : 'bad',
        note: o.right ? undefined : `Quem responde: ${owner}.`,
        card: o.right
          ? { head: `DONO: ${owner.toUpperCase()}`, headTone: 'good', title: f.name,
              text: `${owner} aprova. Consultado: ${other(f.consulted)}. Informado: ${other(f.informed)}.`, textTone: 'info' }
          : { head: 'DONO INCERTO', headTone: 'bad', title: f.name,
              text: `Você apontou ${AREA_NAME[o.area]}. Na mediação, a proposta sobre esse grupo vale metade.`, textTone: 'dim' },
      };
    },
    progress() {
      const n = Object.keys(A.owners).length;
      return n >= NEED_FIELDS ? `Grupos mapeados: ${n}/4. A Helena já pode marcar a mediação.` : `Grupos mapeados: ${n}/4. Lição guardada no caderno (tecla C).`;
    },
  };
}
