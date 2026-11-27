import { AVATARS } from './data/avatars';

// a escolha fica no navegador só por conveniência; sem armazenamento, começa no primeiro
let AV = 0;
try { AV = Math.min(AVATARS.length - 1, Math.max(0, +(localStorage.getItem('mdm-avatar') ?? 0) || 0)); } catch { /* sem storage */ }

export const avatarIndex = () => AV;
export const avatar = () => AVATARS[AV];
export function setAvatar(i: number) {
  AV = i;
  try { localStorage.setItem('mdm-avatar', String(i)); } catch { /* sem storage */ }
}
