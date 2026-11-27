// Teclado e botões de toque viram ações (up, down, left, right, ok, back, note, mute).
// "hit" vale só no quadro em que a tecla desceu; é limpo depois de cada passo do jogo.
export type Action = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'note' | 'mute';
export const held: Partial<Record<Action, boolean>> = {};
export const hit: Partial<Record<Action, boolean>> = {};

const KEYMAP: Record<string, Action> = {
  ArrowUp:'up', KeyW:'up', ArrowDown:'down', KeyS:'down', ArrowLeft:'left', KeyA:'left',
  ArrowRight:'right', KeyD:'right', Enter:'ok', Space:'ok', KeyZ:'ok',
  Escape:'back', KeyX:'back', Backspace:'back', KeyC:'note', KeyM:'mute',
};
const down = (k: Action) => { if (!held[k]) hit[k] = true; held[k] = true; };

export function setupInput() {
  addEventListener('keydown', e => { const k = KEYMAP[e.code]; if (!k) return; e.preventDefault(); down(k); });
  addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) held[k] = false; });
  addEventListener('blur', () => { for (const k in held) held[k as Action] = false; });
  const touch = document.getElementById('touch');
  if (touch && matchMedia('(pointer: coarse)').matches) touch.style.display = 'flex';
  document.querySelectorAll<HTMLButtonElement>('#touch button').forEach(b => {
    const k = b.dataset.k as Action;
    b.addEventListener('pointerdown', e => { e.preventDefault(); down(k); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => { held[k] = false; }));
  });
}
export function press(k: Action) { if (hit[k]) { hit[k] = false; return true; } return false; }
export function clearHits() { for (const k in hit) hit[k as Action] = false; }
