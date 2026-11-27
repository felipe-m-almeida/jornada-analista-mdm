import Phaser from 'phaser';
import { C, hex } from '../palette';
import { W, H, T, pixelCam, painter, bar, txt, tex, charTex, charWalk, charIdle, approach, glowTex, vignetteTex } from '../gfx';
import type { Facing } from '../characters';
import { held, hit, press } from '../input';
import { SFX } from '../sfx';
import { G, run, beginChapter, type Dir } from '../state';
import { CHAPTERS } from '../data/chapters';
import { FASE1 } from '../data/fase1Mapa';
import { FASE2, fase2Intro } from '../data/fase2Mapa';
import { FASE3, fase3Intro } from '../data/fase3Mapa';
import { A, newAcademy, startFase2, startFase3 } from '../governanca';
import { NEED_FIELDS, NEED_SAMPLES } from '../investigacoes';
import { NEED_EVIDENCE } from '../data/fase1Mapa';
import { ENEMIES } from '../data/enemies';
import type { Ent, Page } from '../data/types';
import { bindApi } from '../api';
import { avatar } from '../avatar';
import { DialogBox } from '../dialog';
import { SOLID, zoneOf, drawStatic, drawAnimated, lightsOf } from '../tiles';

const DIRS: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const STEP_FRAMES = 8;   // quadros para andar uma casa

/** o que a batalha ou o quiz devolvem ao mapa */
export type WakeData = { kind: 'retreat' } | { kind: 'defeat' } | { kind: 'quiz'; pages: Page[]; boss: boolean };

interface EntView { e: Ent; spr: Phaser.GameObjects.Sprite; shadow: Phaser.GameObjects.Ellipse; mark?: Phaser.GameObjects.Text }

export class World extends Phaser.Scene {
  frame = 0;
  staticG!: Phaser.GameObjects.Graphics;
  animG!: Phaser.GameObjects.Graphics;
  hud!: Phaser.GameObjects.Graphics;
  hudQ!: Phaser.GameObjects.Text;
  hudR!: Phaser.GameObjects.Text;
  shownQuality = 40;
  player!: Phaser.GameObjects.Sprite;
  pShadow!: Phaser.GameObjects.Ellipse;
  move = { moving: false, prog: 0, tx: 0, ty: 0, cool: 0 };
  ents: EntView[] = [];
  dialog!: DialogBox;
  zone = '';
  banner?: Phaser.GameObjects.Container;
  dust!: Phaser.GameObjects.Particles.ParticleEmitter;
  busy = false;   // transição para a batalha em curso

  constructor() { super('World'); }

  /** chapter < 0: fase da MDM Academy */
  init(data: { chapter: number; carry: boolean }) {
    if (data.chapter === -1) { newAcademy(); beginChapter(FASE1, data.chapter, false); }
    else if (data.chapter === -2) { FASE2.intro = fase2Intro(startFase2(data.carry)); beginChapter(FASE2, data.chapter, false); }
    else if (data.chapter === -3) { FASE3.intro = fase3Intro(startFase3(data.carry)); beginChapter(FASE3, data.chapter, false); }
    else beginChapter(CHAPTERS[data.chapter], data.chapter, data.carry);
  }

  create() {
    const cam = pixelCam(this);
    cam.fadeIn(350, 0, 0, 0);
    this.frame = 0; this.zone = ''; this.busy = false; this.shownQuality = G.quality;
    this.move = { moving: false, prog: 0, tx: G.p.x, ty: G.p.y, cool: 0 };

    this.staticG = this.add.graphics().setDepth(0);
    this.animG = this.add.graphics().setDepth(1);
    this.redrawStatic();
    this.atmosphere();
    this.steam();

    this.dust = this.add.particles(0, 0, 'px', {
      speedX: { min: -12, max: 12 }, speedY: { min: -10, max: -2 }, lifespan: 300, scale: { start: 1, end: 0 },
      alpha: { start: 0.7, end: 0 }, tint: hex(C.l), emitting: false,
    }).setDepth(5);

    this.ents = run.ch.ents.filter(e => !e.gone).map(e => this.makeEnt(e));
    this.pShadow = this.add.ellipse(0, 0, 10, 3, 0x000000, 0.3);
    this.player = this.add.sprite(0, 0, charTex(this, avatar().char, 'up')).setOrigin(0.5, 1);
    this.placePlayer();

    this.hud = this.add.graphics().setDepth(1000);
    this.hudQ = txt(this, '', 122, 3).setDepth(1001);
    this.hudR = txt(this, '', 316, 3, C.w, 'right').setDepth(1001);
    if (!run.ch.academy) txt(this, 'DADOS', 4, 3, C.l).setDepth(1001);

    this.dialog = new DialogBox(this);
    bindApi({ say: (p, d) => this.say(p, d), openDoor: () => this.openDoor(), go: (k, d) => this.transition(k, d ?? {}) });

    // os ouvintes da cena sobrevivem ao reinício (capítulo seguinte): tira ao encerrar
    const onWake = (_s: Phaser.Scenes.Systems, data: WakeData) => this.onWake(data);
    this.events.on(Phaser.Scenes.Events.WAKE, onWake);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.WAKE, onWake));
    this.say(run.ch.intro, () => this.onStep());
  }

  // ---------------------------------------------------------------- montagem
  redrawStatic() { this.staticG.clear(); drawStatic(painter(this.staticG), run.ch, run.map); }

  /** salas escuras, pontos de luz, poeira no ar e vinheta */
  atmosphere() {
    const dark = this.add.graphics().setDepth(7), dr = painter(dark);
    run.ch.zones.filter(z => z.dark).forEach(z =>
      dr(z.x0 * T, z.y0 * T, (z.x1 - z.x0 + 1) * T, (z.y1 - z.y0 + 1) * T, 'rgba(8,10,24,.45)'));
    glowTex(this);
    lightsOf(run.map).forEach((l, i) => {
      const g = this.add.image(l.x, l.y, 'glow').setBlendMode(Phaser.BlendModes.ADD)
        .setTint(l.color).setAlpha(l.a).setScale(l.r / 32).setDepth(8);
      if (l.flicker) this.tweens.add({ targets: g, alpha: l.a * 0.55, duration: 300 + (i * 97) % 500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    });
    this.add.particles(0, 0, 'px', {
      x: { min: 0, max: W }, y: { min: 14, max: H }, lifespan: 6000, frequency: 260,
      speedX: { min: -3, max: 3 }, speedY: { min: -4, max: -1 }, scale: 0.5,
      alpha: { onEmit: () => 0, onUpdate: (_p: unknown, _k: string, t: number) => Math.sin(t * Math.PI) * 0.35 }, tint: 0xfff0c0,
    }).setDepth(940);
    this.add.image(0, 0, vignetteTex(this)).setOrigin(0, 0).setDepth(950);
  }

  steam() {
    run.map.forEach((row, y) => row.forEach((c, x) => {
      if (c !== 'C') return;
      this.add.particles(x * T + 8, y * T + 6, 'px', {
        speedX: { min: -3, max: 3 }, speedY: { min: -14, max: -8 }, lifespan: 900, frequency: 260,
        scale: { start: 0.6, end: 1.6 }, alpha: { start: 0.6, end: 0 }, tint: hex(C.w),
      }).setDepth(3);
    }));
  }

  makeEnt(e: Ent): EntView {
    const shadow = this.add.ellipse(e.x * T + 8, e.y * T + 15, 10, 3, 0x000000, 0.3).setDepth(9);
    let spr: Phaser.GameObjects.Sprite;
    const foe = e.enemy ?? e.symptom ?? e.field ?? e.sample;
    if (foe) {
      const d = e.field || e.sample ? { spr: 'pasta', pal: 'pasta' } : ENEMIES[foe];
      spr = this.add.sprite(e.x * T + 8, e.y * T + 14, tex(this, d.spr, d.pal)).setOrigin(0.5, 1);
      // flutua e "respira"
      this.tweens.add({ targets: spr, y: spr.y - 2, duration: 700 + (e.x * 37) % 300, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      this.tweens.add({ targets: spr, scaleX: 1.06, scaleY: 0.95, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: 200 });
    } else {
      spr = this.add.sprite(e.x * T + 8, e.y * T + 16, charTex(this, e.pal!, 'down')).setOrigin(0.5, 1);
      spr.play({ key: charIdle(this, e.pal!, 'down'), startFrame: 0 });
      spr.anims.setProgress(((e.x * 7 + e.y * 3) % 10) / 10);   // cada um pisca numa hora
      // olha para os lados de vez em quando
      const looks: [Facing, boolean][] = [['down', false], ['side', false], ['down', false], ['side', true]];
      let k = 0;
      this.time.addEvent({ loop: true, delay: 1900 + (e.x * 131) % 1500, callback: () => {
        if (this.dialog.active) return;
        const [f, flip] = looks[++k % looks.length];
        spr.play(charIdle(this, e.pal!, f)).setFlipX(flip);
      } });
    }
    spr.setDepth(10 + e.y);
    const v: EntView = { e, spr, shadow };
    if (foe || e.mark) {
      const [ch, col] = e.symptom || e.field || e.sample ? ['?', C.cy] : e.enemy ? ['!', C.r] : ['!', C.y];
      v.mark = txt(this, ch, e.x * T + 8, e.y * T + (foe ? -14 : -20), col, 'center').setDepth(900);
      this.tweens.add({ targets: v.mark, y: v.mark.y - 2, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    return v;
  }

  placePlayer() {
    const m = this.move, k = m.moving ? m.prog : 0;
    const x = (G.p.x + (m.tx - G.p.x) * k) * T, y = (G.p.y + (m.ty - G.p.y) * k) * T;
    // no meio do passo o corpo desce 1 px
    const bob = m.moving && Math.floor(m.prog * 4) % 2 ? 1 : 0;
    this.player.setPosition(x + 8, y + 16 + bob).setDepth(10 + y / T);
    this.pShadow.setPosition(x + 8, y + 15).setDepth(9);
  }

  facePlayer() {
    const id = avatar().char, d = G.p.dir;
    const f: Facing = d === 'up' ? 'up' : d === 'down' ? 'down' : 'side';
    this.player.setFlipX(d === 'left');
    const key = this.move.moving ? charWalk(this, id, f) : charIdle(this, id, f);
    if (this.player.anims.currentAnim?.key !== key) this.player.play(key);
  }

  // ---------------------------------------------------------------- regras do mapa
  entAt(x: number, y: number) { return run.ch.ents.find(e => !e.gone && e.x === x && e.y === y); }
  blocked(x: number, y: number) { return SOLID.includes((run.map[y] || [])[x] || '#') || !!this.entAt(x, y); }

  say(pages: Page[], done?: () => void) { this.dialog.open(pages, done); }

  openDoor() {
    const { x, y } = run.ch.door;
    G.flags.door = true; run.map[y][x] = '.';
    this.redrawStatic();
    SFX.door();
    this.cameras.main.shake(250, 0.004);
    this.add.particles(x * T + 8, y * T + 8, 'px', {
      speed: { min: 20, max: 60 }, lifespan: 600, quantity: 24, emitting: false,
      tint: [hex(C.r), hex(C.y), hex(C.k)], scale: { start: 1.5, end: 0 },
    }).setDepth(950).explode(24);
  }

  onStep() {
    const z = zoneOf(run.ch, G.p.x, G.p.y);
    if (z && z.name !== this.zone) { this.zone = z.name; this.showBanner(z.name); }
  }

  showBanner(text: string) {
    this.banner?.destroy();
    const w = text.length * 8 + 20, g = this.add.graphics(), r = painter(g);
    r(160 - w / 2, 20, w, 18, C.k); r(160 - w / 2 + 1, 21, w - 2, 16, C.w); r(160 - w / 2 + 2, 22, w - 4, 14, C.db);
    const b = this.add.container(0, -40, [g, txt(this, text, 160, 25, C.y, 'center')]).setDepth(1500);
    this.banner = b;
    this.tweens.chain({ targets: b, tweens: [
      { y: 0, duration: 250, ease: 'Back.Out' },
      { y: -40, duration: 250, delay: 1500, ease: 'Quad.In', onComplete: () => b.destroy() },
    ] });
  }

  interact() {
    const [dx, dy] = DIRS[G.p.dir], fx = G.p.x + dx, fy = G.p.y + dy;
    const e = this.entAt(fx, fy);
    if (e) {
      if (e.enemy || e.symptom || e.field || e.sample) return this.encounter(e);
      const v = this.ents.find(o => o.e === e);
      if (v) {
        // o NPC se vira para quem chegou
        const f: Facing = G.p.y < e.y ? 'up' : G.p.y > e.y ? 'down' : 'side';
        v.spr.play(charIdle(this, e.pal!, f)).setFlipX(G.p.x < e.x);
        this.tweens.add({ targets: v.spr, y: v.spr.y - 3, duration: 90, yoyo: true });
      }
      return e.talk!();
    }
    const tile = run.map[fy][fx];
    if (tile === 'C' && run.ch.academy) return this.say(['Máquina de café. Um café antes de encarar a diretoria.']);
    if (tile === 'C') {
      G.hp = G.shownHp = G.maxHp; G.coffee = 3; SFX.learn();
      this.add.particles(this.player.x + 8, this.player.y + 4, 'px', {
        speedY: { min: -40, max: -15 }, speedX: { min: -15, max: 15 }, lifespan: 700, quantity: 14, emitting: false,
        tint: [hex(C.lg), hex(C.g)], scale: { start: 1.2, end: 0 },
      }).setDepth(950).explode(14);
      return this.say(['Máquina de café. Energia restaurada e garrafa térmica cheia: 3 cafés para as batalhas.']);
    }
    if (run.ch.flavor[tile]) this.say([run.ch.flavor[tile]]);
  }

  /** chefe só depois da porta; os outros abrem a batalha com uma transição */
  encounter(e: Ent) {
    if (e.symptom || e.field || e.sample) return this.transition('Investigation', { ent: e }, e);
    const d = ENEMIES[e.enemy!];
    if (d.boss && !G.flags.door) return this.say(['O chefe nem te nota. Fale com a gerência primeiro.']);
    this.transition('Battle', { ent: e }, e);
  }

  /** flash e faixas pretas fechando a tela; o mapa dorme e a outra cena entra */
  transition(key: string, data: object, e?: Ent) {
    this.busy = true; this.move.moving = false; this.facePlayer();
    SFX.swoosh();
    const cam = this.cameras.main;
    cam.flash(120, 255, 255, 255);
    const v = this.ents.find(o => o.e === e);
    if (v) this.tweens.add({ targets: v.spr, scaleX: 1.4, scaleY: 1.4, duration: 300, yoyo: true });
    // faixas pretas fechando a tela
    const bars = this.add.graphics().setDepth(3000);
    const t = { k: 0 };
    this.tweens.add({ targets: t, k: 1, duration: 420, delay: 120, ease: 'Quad.In', onUpdate: () => {
      bars.clear(); bars.fillStyle(0x000000, 1);
      for (let i = 0; i < 8; i++) {
        const w = W * t.k;
        if (i % 2) bars.fillRect(W - w, i * 30, w, 30); else bars.fillRect(0, i * 30, w, 30);
      }
    }, onComplete: () => {
      bars.destroy();
      this.scene.sleep();
      this.scene.launch(key, data);
    } });
  }

  onWake(data: WakeData) {
    this.busy = false;
    this.cameras.main.fadeIn(300, 0, 0, 0);
    // tira do mapa quem foi vencido
    this.ents = this.ents.filter(v => {
      if (!v.e.gone) return true;
      v.mark?.destroy(); v.shadow.destroy(); v.spr.destroy();
      return false;
    });
    if (data.kind === 'retreat') { this.move.cool = 30; }
    if (data.kind === 'defeat') {
      G.p = { x: run.ch.start.x, y: run.ch.start.y, dir: 'up' };
      this.move = { moving: false, prog: 0, tx: G.p.x, ty: G.p.y, cool: 20 };
      this.placePlayer(); this.facePlayer(); this.onStep();
    }
    if (data.kind === 'quiz') {
      if (data.boss) return this.say(data.pages, () => this.toEnd());
      this.say(data.pages);
    }
  }

  toEnd() {
    this.busy = true;
    SFX.win();
    this.cameras.main.fadeOut(500, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('End'));
  }

  // ---------------------------------------------------------------- quadro a quadro
  update() {
    this.frame++;
    this.animG.clear(); drawAnimated(painter(this.animG), run.ch, run.map, this.frame);
    this.ents.forEach(v => v.mark?.setVisible(v.e.enemy || v.e.symptom || v.e.field || v.e.sample ? true : !!v.e.mark?.()));
    this.drawHud();
    if (this.busy) return;
    if (this.dialog.update()) return;

    const m = this.move;
    if (m.cool > 0) m.cool--;
    if (m.moving) {
      m.prog += 1 / STEP_FRAMES;
      if (m.prog >= 1) { m.moving = false; G.p.x = m.tx; G.p.y = m.ty; m.prog = 0; this.onStep(); }
      this.placePlayer();
      if (m.moving) return;
    }
    if (press('note')) return this.openNotebook();
    if (press('ok')) { this.facePlayer(); return this.interact(); }
    let moved = false;
    for (const d of ['up', 'down', 'left', 'right'] as Dir[]) {
      if (!held[d] && !hit[d]) continue;   // toque rápido também anda uma casa
      G.p.dir = d;
      const [dx, dy] = DIRS[d], nx = G.p.x + dx, ny = G.p.y + dy, e = this.entAt(nx, ny);
      if (e && (e.enemy || e.symptom || e.field || e.sample) && m.cool === 0) { this.facePlayer(); return this.encounter(e); }
      if (!this.blocked(nx, ny)) {
        m.tx = nx; m.ty = ny; m.moving = true; m.prog = 0; moved = true;
        this.dust.emitParticleAt(this.player.x + 8, this.player.y + 16, 2);
        if (this.frame % 2 === 0) SFX.step();
      }
      break;
    }
    this.facePlayer();
    if (!moved) this.placePlayer();
  }

  drawHud() {
    if (run.ch.academy) {
      this.hud.clear();
      painter(this.hud)(0, 0, W, 13, 'rgba(26,28,44,.88)');
      const [label, n, need] = run.chi === -2 ? ['MAPEADOS', Object.keys(A.owners).length, NEED_FIELDS]
        : run.chi === -3 ? ['AMOSTRAS', Object.keys(A.samples).length, NEED_SAMPLES] : ['EVIDÊNCIAS', A.evidences.length, NEED_EVIDENCE];
      this.hudQ.setPosition(4, 3).setText(`${label} ${n}/4`).setColor(n >= need ? C.lg : C.y);
      this.hudR.setText(`CAPITAL ${A.capital}`).setColor(C.cy);
      return;
    }
    this.shownQuality = approach(this.shownQuality, G.quality, 0.5);
    const q = Math.round(this.shownQuality);
    const qc = q < 60 ? C.r : q < 85 ? C.y : C.lg;
    this.hud.clear();
    const r = painter(this.hud);
    r(0, 0, W, 13, 'rgba(26,28,44,.88)');
    bar(r, 48, 4, 70, q / 100, qc);
    this.hudQ.setText(q + '%').setColor(qc);
    this.hudR.setText(`Nv${G.lvl} EN ${G.hp}/${G.maxHp}`);
  }

  openNotebook() {
    SFX.blip();
    if (!G.lessons.length) return this.say([{ who: 'Caderno do Analista', text: 'Ainda vazio. Corrija um problema de dados para registrar a primeira lição.' }]);
    this.say([{ who: 'Caderno do Analista', text: `${G.lessons.length} lição(ões) registrada(s).` },
              ...G.lessons.flatMap(l => l.text.map(t => ({ who: l.title, text: t })))]);
  }
}
