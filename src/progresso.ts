// Fases concluídas, guardadas no navegador. Uma fase só é liberada quando a anterior do mesmo módulo
// foi concluída. Sem Phaser: usado no menu, no fim das fases e nos testes.
// Chave da fase: o mesmo número do World (0, 1, 2... na Análise; -1, -2, -3... na Governança).
const KEY = 'mdm-progresso';
let done = new Set<number>();

try {
  const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
  if (Array.isArray(raw)) done = new Set(raw.filter((n): n is number => typeof n === 'number'));
} catch { /* sem storage ou valor corrompido: começa do zero */ }

function save() {
  try { localStorage.setItem(KEY, JSON.stringify([...done])); } catch { /* sem storage: vale só nesta sessão */ }
}

export const isDone = (chapter: number) => done.has(chapter);
export function complete(chapter: number) {
  if (done.has(chapter)) return;
  done.add(chapter); save();
}
/** a primeira fase de cada módulo está sempre liberada; as outras, só com a anterior concluída */
export function unlocked(chapters: number[], i: number) {
  return i === 0 || done.has(chapters[i - 1]);
}
/** só para os testes */
export function resetProgress() { done = new Set(); save(); }

/** chave da fase da Governança a partir da chave do debriefing ('fase2' -> -2) */
export const govChapter = (debriefKey: string) => -Number(debriefKey.replace('fase', ''));
