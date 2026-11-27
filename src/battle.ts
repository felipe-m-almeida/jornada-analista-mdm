// Regras da batalha, sem Phaser. A cena lê a fila de mensagens e chama os efeitos (fx) na hora de
// mostrar cada uma; os ganchos (hooks) avisam a cena para animar. Os testes rodam este módulo puro.
import { ENEMIES, type EnemyDef } from './data/enemies';
import { SKILLS } from './data/skills';
import type { Ent } from './data/types';
import { G, run, has, rnd } from './state';

export interface Msg { text?: string; fx?: () => void }

/** o que as dicas dos inimigos podem consultar */
export interface BattleView { merged: boolean; shield: boolean; diagnosed: boolean; links: number; age: number; revived: boolean }

export interface Hooks {
  enemyHit(big: boolean, dmg: number): void;
  enemyHeal(n: number): void;
  playerHurt(dmg: number): void;
  playerHeal(n: number): void;
  shieldDown(): void;
  linksCut(): void;
  diagnosed(): void;
  backfire(n: number): void;
  enemyDefeated(): void;
  levelUp(): void;
  toQuiz(): void;
  toDefeat(): void;
  retreat(): void;
}
export const noHooks: Hooks = {
  enemyHit() {}, enemyHeal() {}, playerHurt() {}, playerHeal() {}, shieldDown() {}, linksCut() {},
  diagnosed() {}, backfire() {}, enemyDefeated() {}, levelUp() {}, toQuiz() {}, toDefeat() {}, retreat() {},
};

export const MENU = ['HABILIDADES', 'CAFÉ', 'ANALISAR', 'RECUAR'];

export class Battle implements BattleView {
  d: EnemyDef;
  hp: number; shown: number; max: number;
  shield: boolean; shieldShown: boolean; merged = false;
  links: number; linksShown: number;
  diagnosed = false; diagShown = false;
  miss = 0; hinted = false; over = false;
  age = 0; revived = false;
  queue: Msg[] = [];

  constructor(public e: Ent, public hooks: Hooks = noHooks) {
    const d = (this.d = ENEMIES[e.enemy!]);
    this.hp = this.shown = this.max = d.hp;
    this.shield = this.shieldShown = !!d.shield;
    this.links = this.linksShown = d.links || 0;
    d.intro.forEach(s => this.say(s));
  }
  say(text: string, fx?: () => void) { this.queue.push({ text, fx }); }
  fx(fx: () => void) { this.queue.push({ fx }); }

  useSkill(id: string) {
    // bônus pela metade: no fim do cap. 2 o ataque comum não pode superar a regeneração do chefe
    const d = this.d, sk = SKILLS[id], bonus = Math.floor((G.lvl - 1) / 2);
    let dmg: number, note: string, big = false, dropShield = false, cutLinks = false;
    G.turns++;
    this.say(`Você usou ${sk.name.toUpperCase()}!`);
    const shieldSkill = d.shieldSkill ?? 'governanca';
    if (this.shield && id !== shieldSkill) { dmg = 1; note = d.shieldMsgs?.block ?? 'Ninguém é dono da planilha: a correção não se sustenta.'; }
    else if (this.shield) {
      dmg = 6 + bonus; note = d.shieldMsgs?.drop ?? 'A planilha ganhou um DONO e regras escritas. O escudo caiu!';
      this.shield = false; dropShield = big = true;
    }
    else if (id === d.weak && d.needsDiagnosis && !this.diagnosed) {
      dmg = -6; note = 'Reprocessou sem corrigir: falhou de novo pelo mesmo motivo, e a fila cresceu!'; this.miss += 2;
    } else if (d.backfireOn?.includes(id)) {
      dmg = -6; note = d.backfireMsg!; this.miss += 2;
    } else if (id === d.weak) {
      dmg = rnd(10, 13) + bonus; big = true; note = 'É SUPER EFICAZ! Você atacou a causa raiz.';
      if ((d.regen || d.ages) && !this.merged) { this.merged = true; note = d.superMsg!; }
      if (d.links && this.links > 0) { this.links = 0; cutLinks = true; note = d.superMsg!; }
    } else { dmg = rnd(3, 5) + bonus; note = 'Ajuda um pouco, mas não resolve a causa.'; this.miss++; }
    this.hp = Math.max(0, Math.min(this.max, this.hp - dmg));
    // vencido sem a habilidade certa: volta uma vez, com metade da vida
    const revive = this.hp <= 0 && !!d.revive && !this.revived && id !== d.weak;
    if (revive) { this.revived = true; this.hp = Math.ceil(this.max / 2); }
    const hpNow = this.hp;
    const label = dmg >= 0 ? `(-${dmg})` : `(+${-dmg} para o inimigo)`;
    this.say(`${note} ${label}`, () => {
      this.shown = hpNow;
      if (dmg < 0) { this.hooks.backfire(-dmg); return; }
      if (dropShield) { this.shieldShown = false; this.hooks.shieldDown(); }
      if (cutLinks) { this.linksShown = 0; this.hooks.linksCut(); }
      this.hooks.enemyHit(big, dmg);
    });
    if (revive) this.say(d.reviveMsg!, () => { this.hooks.enemyHeal(hpNow); });
    if (hpNow <= 0) this.victory(); else this.enemyTurn();
  }

  enemyTurn() {
    const d = this.d;
    const regen = d.links ? this.links : (d.regen && !this.merged ? d.regen : 0);
    if (regen && this.hp < this.max) {
      const n = Math.min(regen, this.max - this.hp); this.hp += n; const hpNow = this.hp;
      this.say(d.regenMsg!.replace('{n}', String(n)), () => { this.shown = hpNow; this.hooks.enemyHeal(n); });
    }
    // dado que envelhece: cada turno sem a habilidade certa, o próximo erro dói mais
    if (d.ages && !this.merged) {
      this.age += d.ages;
      if (this.age % 2 === 0) this.say(d.ageMsg!);
    }
    const [msg, base] = d.attacks[rnd(0, d.attacks.length - 1)];
    const dmg = base + rnd(0, 1) + (this.links > 0 ? 1 : 0) + (d.ages && !this.merged ? Math.floor(this.age / 2) : 0);
    G.hp = Math.max(0, G.hp - dmg);
    const hpNow = G.hp;
    this.say(`${d.name}: ${msg} (-${dmg} de energia)`, () => { G.shownHp = hpNow; this.hooks.playerHurt(dmg); });
    if (hpNow <= 0) return this.defeat();
    if (d.hint && this.miss >= 2 && !this.hinted) {
      const h = d.hint(this, has);
      if (h) { this.hinted = true; this.say(h); }
    }
  }

  victory() {
    const d = this.d, e = this.e;
    this.over = true;
    this.say(`${d.name} foi corrigido!`, () => this.hooks.enemyDefeated());
    // no cap. 2 subir de nível não enche a energia: o desgaste entre lutas faz parte da dificuldade
    const heal = run.ch.levelHeal;
    this.say(`Você subiu para o nível ${G.lvl + 1}! ${heal ? `+${heal} de energia.` : 'Energia restaurada.'}`, () => {
      G.lvl++; G.maxHp += 5; G.hp = G.shownHp = heal ? Math.min(G.maxHp, G.hp + heal) : G.maxHp;
      this.hooks.levelUp();
    });
    this.fx(() => { e.gone = true; if (!d.boss) G.wins++; this.hooks.toQuiz(); });
  }

  defeat() {
    this.over = true;
    this.say('Você foi soterrado de retrabalho...');
    this.say('Depois de um café, você volta ao começo do turno. O problema continua lá.');
    this.fx(() => { G.hp = G.shownHp = G.maxHp; G.coffee = 3; this.hooks.toDefeat(); });
  }

  coffee() {
    if (G.coffee <= 0) return this.say('Acabou o café! Procure a máquina de café no mapa.');
    if (G.hp >= G.maxHp) return this.say('Sua energia já está cheia.');
    G.coffee--; const heal = Math.min(12, G.maxHp - G.hp); G.hp += heal; const h = G.hp;
    this.say(`Você tomou um café. +${heal} de energia.`, () => { G.shownHp = h; this.hooks.playerHeal(heal); });
    this.enemyTurn();
  }

  analyze() {
    const d = this.d;
    if (d.needsDiagnosis && !this.diagnosed) {
      this.diagnosed = true;
      d.diagnosis!.forEach((s, j) => this.say(s, j === d.diagnosis!.length - 1 ? () => { this.diagShown = true; this.hooks.diagnosed(); } : undefined));
      return;
    }
    d.analyze.forEach(s => this.say(s));
  }

  retreat() {
    this.over = true;
    this.say('Você recuou para pensar melhor.');
    this.fx(() => this.hooks.retreat());
  }

  /** menu principal: 1 café, 2 analisar, 3 recuar (0 abre a lista de habilidades, na cena) */
  menuAction(i: number) {
    if (i === 1) return this.coffee();
    if (i === 2) return this.analyze();
    if (i === 3) return this.retreat();
  }
}
