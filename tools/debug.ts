// Ferramentas de inspeção usadas só no desenvolvimento, pelo console:
//   (await import('/tools/debug.ts')).sheet(['avTi'])
import Phaser from 'phaser';
import { charTex } from '../src/gfx';
import { CHARS, type Facing } from '../src/characters';
import { SYMPTOMS } from '../src/data/fase1';

const game = () => (window as unknown as { __jogo: Phaser.Game }).__jogo;

export function show(c: HTMLCanvasElement) {
  let im = document.getElementById('dbg') as HTMLImageElement | null;
  if (!im) { im = document.createElement('img'); im.id = 'dbg'; document.body.appendChild(im); im.onclick = () => im!.remove(); }
  im.src = c.toDataURL();
  im.style.cssText = 'position:fixed;left:0;top:0;z-index:9999;width:618px;image-rendering:pixelated;background:#000';
}
export function hide() { document.getElementById('dbg')?.remove(); }

/** folha com os personagens: frente, passo, piscada, costas, lado, passo de lado */
export function sheet(ids = Object.keys(CHARS)) {
  const sc = game().scene.getScenes(true)[0];
  const cols: [Facing, 0 | 1 | 2 | 3][] = [['down', 0], ['down', 1], ['down', 3], ['up', 0], ['side', 0], ['side', 1]];
  const Z = 8, c = document.createElement('canvas');
  c.width = cols.length * 18 * Z; c.height = ids.length * 26 * Z;
  const x = c.getContext('2d')!; x.imageSmoothingEnabled = false;
  x.fillStyle = '#6a7a8a'; x.fillRect(0, 0, c.width, c.height);
  ids.forEach((id, j) => cols.forEach(([f, fr], i) => {
    const img = sc.textures.get(charTex(sc, id, f, fr)).getSourceImage() as HTMLCanvasElement;
    x.drawImage(img, i * 18 * Z + Z, j * 26 * Z + Z, 16 * Z, 24 * Z);
  }));
  show(c);
}
/** trecho da tela do jogo ampliado (coordenadas do jogo, 320x240); usa o snapshot do WebGL */
export function crop(x0: number, y0: number, w: number, h: number) {
  const g = game(), k = g.canvas.width / 320;
  g.renderer.snapshotArea(x0 * k, y0 * k, w * k, h * k, img => {
    const c = document.createElement('canvas'), im = img as HTMLImageElement;
    c.width = im.width; c.height = im.height;
    c.getContext('2d')!.drawImage(im, 0, 0);
    show(c);
  });
}

// ---------- condução do jogo pelo console
export const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
export async function key(code: string, ms = 120) {
  dispatchEvent(new KeyboardEvent('keydown', { code })); await sleep(50);
  dispatchEvent(new KeyboardEvent('keyup', { code })); await sleep(ms);
}
export const scenes = () => game().scene.getScenes(true).map(s => s.scene.key);
type DialogScene = Phaser.Scene & { dialog: { active: boolean } };
/** vai direto para o mapa de um capítulo, já sem o diálogo de abertura */
export async function toWorld(chapter: number) {
  while (!scenes().includes('Title')) await sleep(100);
  game().scene.getScene('Title').scene.start('World', { chapter, carry: false });
  let w = game().scene.getScene('World') as DialogScene;
  for (let i = 0; i < 50 && !w?.dialog; i++) { await sleep(100); w = game().scene.getScene('World') as DialogScene; }
  await sleep(300);
  for (let i = 0; i < 60 && w.dialog.active; i++) await key('Enter', 30);
  await sleep(400);
  return w;
}

// ---------- passo a passo (funciona com o painel oculto, quando o navegador pausa a animação)
let clock = 0;
/** avança n quadros de 1/60 s; tweens também (o gerenciador deles mede tempo real) */
export function step(n = 1) {
  const g = game();
  if (g.loop.running) g.loop.sleep();
  if (!clock) clock = performance.now();
  for (let i = 0; i < n; i++) {
    clock += 1000 / 60;
    g.scene.scenes.forEach(s => { const tm = s.tweens as unknown as { getDelta?: () => number }; if (tm) tm.getDelta = () => 1000 / 60; });
    g.step(clock, 1000 / 60);
  }
}
export function tap(code: string, frames = 6) {
  dispatchEvent(new KeyboardEvent('keydown', { code })); step(1);
  dispatchEvent(new KeyboardEvent('keyup', { code })); step(frames);
}
export const sceneOf = <T = Phaser.Scene>(k: string) => game().scene.getScene(k) as T;
/** como crop(), mas renderiza um quadro para o snapshot sair */
export function shot(x0 = 0, y0 = 0, w = 320, h = 240) { crop(x0, y0, w, h); step(1); }

// ---------- MDM Academy: joga a fase 1 até a reunião (rights[i] = acertar a causa do sintoma i)
type AnyScene = Phaser.Scene & Record<string, any>;   // eslint-disable-line @typescript-eslint/no-explicit-any
export function academyToMeeting(rights = [true, true, true, false]) {
  const g = game();
  for (let i = 0; i < 200 && !g.scene.getScene('Title').sys.isActive(); i++) step(5);
  g.scene.getScene('Title').scene.start('World', { chapter: -1, carry: false });
  step(30);
  const w = sceneOf<AnyScene>('World');
  const skip = () => { for (let n = 0; w.dialog.active && n < 80; n++) tap('Enter', 4); };
  skip(); step(20);
  const pos: string[] = [];
  ['gemeos', 'planilha', 'campo', 'desc'].forEach((id, k) => {
    w.encounter(w.ents.find((v: AnyScene) => v.e.symptom === id).e); step(80);
    const s = sceneOf<AnyScene>('Investigation');
    tap('Enter', 40);
    const sy = SYMPTOMS[id], p = (s.q.options as string[]).indexOf(sy.causes[sy.right]); pos.push('ABC'[p]);
    for (let i = 0; i < (rights[k] ? p : (p + 1) % 3); i++) tap('ArrowDown', 4);
    tap('Enter', 60); tap('Enter', 60); skip(); step(10);
  });
  const talk = (pal: string) => { w.ents.find((v: AnyScene) => v.e.pal === pal).e.talk(); step(5); skip(); };
  ['helena', 'ana', 'marta', 'jorge', 'helena'].forEach(talk);
  step(30);
  w.ents.find((v: AnyScene) => v.e.pal === 'cfo').e.talk(); step(5); skip(); step(90);
  step(80);
  return pos;
}

/** fase 2 até a mediação: mapeia as pastas (rights[i] = acertar o dono) e ouve as áreas */
export function fase2ToMediation(rights = [true, true, true, true], talkTo = ['helena', 'ana', 'marta', 'sergio', 'rosa']) {
  const g = game();
  for (let i = 0; i < 200 && !g.scene.getScene('Title').sys.isActive(); i++) step(5);
  g.scene.getScene('Title').scene.start('World', { chapter: -2, carry: false });
  step(30);
  const w = sceneOf<AnyScene>('World');
  const skip = () => { for (let n = 0; w.dialog.active && n < 80; n++) tap('Enter', 4); };
  skip(); step(20);
  ['gerais', 'comerciais', 'bancarios', 'fiscais'].forEach((id, k) => {
    w.encounter(w.ents.find((v: AnyScene) => v.e.field === id).e); step(80);
    const s = sceneOf<AnyScene>('Investigation');
    tap('Enter', 40);
    const names = s.q.options as string[];
    const rightName = ({ gerais: 'Compras', comerciais: 'Compras', bancarios: 'Financeiro', fiscais: 'Fiscal' } as Record<string, string>)[id];
    const p = names.indexOf(rightName);
    for (let i = 0; i < (rights[k] ? p : (p + 1) % 3); i++) tap('ArrowDown', 4);
    tap('Enter', 60); tap('Enter', 60); skip(); step(10);
  });
  const talk = (pal: string) => { w.ents.find((v: AnyScene) => v.e.pal === pal).e.talk(); step(5); skip(); };
  talkTo.forEach(talk); talk('helena');
  step(30);
  w.ents.find((v: AnyScene) => v.e.pal === 'cfo').e.talk(); step(5); skip(); step(170);
}
