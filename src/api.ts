// Ponte entre os dados (falas dos NPCs) e a cena do mapa, que mostra o diálogo e abre a porta.
import type { Page } from './data/types';
import { SKILLS } from './data/skills';

interface Impl { say: (pages: Page[], done?: () => void) => void; openDoor: () => void }
let impl: Impl = { say: () => {}, openDoor: () => {} };
export const bindApi = (x: Impl) => { impl = x; };
export const say = (pages: Page[], done?: () => void) => impl.say(pages, done);
export const openDoor = () => impl.openDoor();
export const teach = (id: string) => say([`Nova habilidade: ${SKILLS[id].name.toUpperCase()}! ${SKILLS[id].desc}`]);
