import Phaser from 'phaser';
import { BattleScene } from './scenes/BattleScene';

function getRenderDpr(cssW: number, cssH: number): number {
  const raw = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const clamped = Math.min(Math.max(raw, 1), 2);
  // Keep total backing pixels bounded so high-DPR screens stay sharp without excessive fill-rate.
  const maxPixels = 2_073_600;
  const area = Math.max(1, cssW * cssH);
  const areaCap = Math.sqrt(maxPixels / area);
  return Math.max(1, Math.min(clamped, areaCap));
}

async function boot(): Promise<void> {
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 600)),
    ]);
  } catch {
    // Proceed even if font readiness rejects
  }

  const container = document.getElementById('game-container');
  const getViewportCssSize = (): { cssW: number; cssH: number } => {
    const rect = container?.getBoundingClientRect();
    const cssW = Math.max(1, Math.round(rect && rect.width > 0 ? rect.width : window.innerWidth || 1280));
    const cssH = Math.max(1, Math.round(rect && rect.height > 0 ? rect.height : window.innerHeight || 720));
    return { cssW, cssH };
  };

  const initial = getViewportCssSize();
  const initialDpr = getRenderDpr(initial.cssW, initial.cssH);
  const initialW = Math.max(1, Math.round(initial.cssW * initialDpr));
  const initialH = Math.max(1, Math.round(initial.cssH * initialDpr));

  const battleScene = new BattleScene();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: initialW,
    height: initialH,
    backgroundColor: '#201914',
    scale: {
      mode: Phaser.Scale.NONE,
      zoom: 1 / initialDpr,
      autoRound: false,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      powerPreference: 'high-performance',
    },
    scene: [battleScene],
  });

  const syncCanvasResolution = (): void => {
    if (!game.isBooted || !game.scale?.canvas) return;
    const { cssW, cssH } = getViewportCssSize();
    const dpr = getRenderDpr(cssW, cssH);
    const backingW = Math.max(1, Math.round(cssW * dpr));
    const backingH = Math.max(1, Math.round(cssH * dpr));
    const targetZoom = 1 / dpr;

    if (
      game.scale.width !== backingW ||
      game.scale.height !== backingH ||
      Math.abs(game.scale.zoom - targetZoom) > 1e-4
    ) {
      game.scale.zoom = targetZoom;
      game.scale.resize(backingW, backingH);
    }

    const canvas = game.scale.canvas;
    if (canvas.style.width !== '100%') canvas.style.width = '100%';
    if (canvas.style.height !== '100%') canvas.style.height = '100%';
    game.scale.updateBounds();
  };

  game.events.once('ready', syncCanvasResolution);

  let resizeRaf = 0;
  const scheduleSync = (): void => {
    if (resizeRaf) return;
    resizeRaf = window.requestAnimationFrame(() => {
      resizeRaf = 0;
      syncCanvasResolution();
    });
  };

  window.addEventListener('resize', scheduleSync, { passive: true });
  window.addEventListener('orientationchange', scheduleSync, { passive: true });
  window.visualViewport?.addEventListener('resize', scheduleSync, { passive: true });

  const onFullscreenChange = (): void => {
    scheduleSync();
    window.setTimeout(scheduleSync, 120);
  };
  document.addEventListener('fullscreenchange', onFullscreenChange, { passive: true });
  document.addEventListener('webkitfullscreenchange', onFullscreenChange, { passive: true });
  document.addEventListener('mozfullscreenchange', onFullscreenChange, { passive: true });
  document.addEventListener('MSFullscreenChange', onFullscreenChange, { passive: true });

  if (typeof ResizeObserver !== 'undefined' && container) {
    const ro = new ResizeObserver(scheduleSync);
    ro.observe(container);
  }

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
