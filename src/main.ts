import Phaser from 'phaser';
import { BattleScene } from './scenes/BattleScene';

async function boot(): Promise<void> {
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 600)),
    ]);
  } catch {
    // Proceed even if font readiness rejects
  }

  const battleScene = new BattleScene();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth || 1280,
    height: window.innerHeight || 720,
    backgroundColor: '#201914',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      powerPreference: 'high-performance',
    },
    scene: [battleScene],
  });

  // WebGL context loss safety
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  window.game = {
    get state() {
      return battleScene.getDebugState();
    },
    sim(seconds: number) {
      const step = 1 / 60;
      const count = Math.max(1, Math.round(seconds / step));
      for (let i = 0; i < count; i++) {
        battleScene.stepSimulation(step);
      }
    },
    pause() {
      battleScene.setPaused(true);
    },
    resume() {
      battleScene.setPaused(false);
    },
    setTestParams(params) {
      battleScene.setTestParams(params);
    },
  };
}

void boot();
