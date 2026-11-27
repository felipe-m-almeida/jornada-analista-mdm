export type Page = string | { who?: string; text: string };

export interface Ent {
  x: number; y: number;
  pal?: string;            // NPC
  enemy?: string;          // chave em ENEMIES
  symptom?: string;        // chave em SYMPTOMS (fase da Academy: investigar, não lutar)
  field?: string;
  sample?: string;         // chave em SAMPLES (fase 3: amostra de cadastro e o tipo de regra que a resolve)          // chave em FIELDS (fase 2: mapear quem responde pelo grupo de campos)
  mark?: () => boolean;    // "!" amarelo sobre o NPC
  talk?: () => void;
  gone?: boolean;
}

export interface Zone { name: string; x0: number; y0: number; x1: number; y1: number; floor: string[]; line?: string; dark?: boolean }

export interface Chapter {
  title: string;
  map: string[];
  start: { x: number; y: number };
  door: { x: number; y: number };
  zones: Zone[];
  base: { floor: string[]; line?: string };
  belts: { row: number; from: number; to: number }[];
  preset?: { lvl: number; maxHp: number; skills: string[] };   // quem começa direto neste capítulo
  levelHeal: number;       // 0 = energia cheia ao subir de nível
  intro: Page[];
  radio: string;
  flavor: Record<string, string>;
  end: [string, string] | string[];
  ents: Ent[];
  academy?: boolean;       // fase da MDM Academy: HUD de evidências e capital, sem batalha
}
