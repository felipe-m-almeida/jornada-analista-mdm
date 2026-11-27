// Decisões das fases da Academy: cada uma é uma lista de opções com ganho, custo e efeito mais tarde.
// A cena Decision mostra qualquer uma delas pela chave.
import { A, decide, choose, type Effects } from './governanca';
import { DOMAINS, type DomainOption } from './data/fase1';
import { MODELS, SPONSORS } from './data/fase2';
import { RIGOR } from './data/fase3';

export interface DecisionOption {
  id: string; name: string; gain: string; cost: string; later: string;
  effects: Effects;
  minOrcamento?: number;      // opção que custa orçamento fica travada se não houver
  lockedText?: string;
}
export interface DecisionSpec {
  title: string;
  options: DecisionOption[];
  apply(o: DecisionOption): void;
  next: { scene: string; data?: object };
}

export const isLocked = (o: DecisionOption) => o.minOrcamento !== undefined && A.orcamento < o.minOrcamento;

export const DECISIONS: Record<string, () => DecisionSpec> = {
  'fase1-dominio': () => ({
    title: 'Por qual domínio o programa começa?', options: DOMAINS,
    apply: o => decide(o as DomainOption), next: { scene: 'Debrief', data: { key: 'fase1' } } }),
  'fase2-modelo': () => ({
    title: 'Quem é dono do fornecedor?', options: MODELS,
    apply: o => choose('model', o.id, o.effects), next: { scene: 'Decision', data: { key: 'fase2-sponsor' } } }),
  'fase2-sponsor': () => ({
    title: 'Quem patrocina o programa?', options: SPONSORS,
    apply: o => choose('sponsor', o.id, o.effects), next: { scene: 'Debrief', data: { key: 'fase2' } } }),
  'fase3-rigor': () => ({
    title: 'Quão rígida é a política de material?', options: RIGOR,
    apply: o => choose('rigor', o.id, o.effects), next: { scene: 'Debrief', data: { key: 'fase3' } } }),
};
