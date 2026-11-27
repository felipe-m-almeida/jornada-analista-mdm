import Phaser from 'phaser';
import { W, H, ZOOM } from './gfx';
import { setupInput, press, clearHits } from './input';
import { audio } from './sfx';
import { newGame } from './state';
import { Boot } from './scenes/Boot';
import { Title } from './scenes/Title';
import { AvatarSelect } from './scenes/AvatarSelect';
import { World } from './scenes/World';
import { BattleScene } from './scenes/BattleScene';
import { Quiz } from './scenes/Quiz';
import { End } from './scenes/End';

setupInput();
newGame();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W * ZOOM,
  height: H * ZOOM,
  backgroundColor: '#1a1c2c',
  pixelArt: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [Boot, Title, AvatarSelect, World, BattleScene, Quiz, End],
});
game.events.on('prestep', () => { if (press('mute')) audio.muted = !audio.muted; });
game.events.on('poststep', clearHits);

// para os testes automatizados conduzirem o jogo pelo console
(window as unknown as { __jogo: Phaser.Game }).__jogo = game;
