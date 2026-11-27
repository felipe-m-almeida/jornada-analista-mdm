import Phaser from 'phaser';
import { FONT, pixelTex } from '../gfx';

/** espera a fonte de pixel carregar (senão o texto sai com a fonte reserva) e vai para o título */
export class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    pixelTex(this);
    const ready = document.fonts ? document.fonts.load(`8px ${FONT}`).catch(() => undefined) : Promise.resolve();
    Promise.race([ready, new Promise(r => setTimeout(r, 2500))]).then(() => this.scene.start('Title'));
  }
}
