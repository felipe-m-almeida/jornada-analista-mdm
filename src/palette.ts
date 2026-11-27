// Paleta Sweetie 16 e conversão de cor para o Phaser
export const C = { k:'#1a1c2c', pu:'#5d275d', r:'#b13e53', o:'#ef7d57', y:'#ffcd75', lg:'#a7f070', g:'#38b764', t:'#257179',
            db:'#29366f', b:'#3b5dc9', lb:'#41a6f6', cy:'#73eff7', w:'#f4f4f4', l:'#94b0c2', gr:'#566c86', dg:'#333c57' };
export const SKIN = '#f2c29b';
export type Cor = string;
/** '#rrggbb' -> 0xrrggbb */
export const hex = (c: string): number => parseInt(c.slice(1), 16);
