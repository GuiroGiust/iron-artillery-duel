import { DEFAULT_CUSTOMIZATION, hexToRgb } from './customization';
import Phaser from 'phaser';
import { DestructibleTerrain, TowerSpec, TunnelSpec, WORLD_H, WORLD_W } from './terrain';
import {
  FlareDebugState,
  GameMode,
  NightLightingDebugState,
  ProjectileState,
  ScenarioLightStatus,
  ScreenState,
  ShellType,
  TankState,
  TurnPhase,
} from './types';

interface ScenarioLight {
  id: number;
  kind: 'tower' | 'tunnel';
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
  sideDir: -1 | 0 | 1; // -1 left side of tower, 1 right side of tower, 0 ceiling
  coneLength: number;
  coneSpreadHalf: number;
  coneTiltX: number; // horizontal offset of cone center at bottom
  status: ScenarioLightStatus;
  flickerTimer: number;
  flickerDuration: number;
  sparkTimer: number;
  phaseOffset: number;
  intensity: number;
}

interface DynamicFlashLight {
  kind: 'explosion' | 'muzzle';
  x: number;
  y: number;
  maxRadius: number;
  shellType: ShellType;
  owner?: 'player' | 'enemy';
  age: number;
  duration: number;
  peakStrength: number;
  phaseOffset: number;
}

export interface ActiveFlareLight {
  id: number;
  x: number;
  y: number;
  roundsLeft: number;
  grounded: boolean;
  phaseOffset: number;
  age: number;
}

export interface NightRenderParams {
  screen: ScreenState;
  gameMode: GameMode;
  phase: TurnPhase;
  activePlayer: 'player' | 'enemy';
  player: TankState;
  enemy: TankState;
  projectiles: ProjectileState[];
  flares: ActiveFlareLight[];
  acidRainActive: boolean;
  onSpark?: (x: number, y: number, kind: 'tower' | 'tunnel') => void;
}

const LIGHT_TEX_W = 320;
const LIGHT_TEX_H = 180;

const LIGHT_ATLAS_KEY = 'night-light-atlas';
const LIGHT_ATLAS_W = 1024;
const LIGHT_ATLAS_H = 512;

const FRAME_CONE_CUT = 'cone-cut';
const FRAME_CONE_BEAM = 'cone-beam';
const FRAME_RADIAL_CUT = 'radial-cut';
const FRAME_POV_CUT = 'pov-cut';
const FRAME_POV_TINT = 'pov-tint';
const FRAME_GLOW_HALO = 'glow-halo';
const FRAME_BULB_BLOOM = 'bulb-bloom';
const FRAME_PLAYER_HE_WASH = 'wash-he-player';
const FRAME_PLAYER_HE_HALO = 'halo-he-player';
const FRAME_P2_HE_WASH = 'wash-he-p2';
const FRAME_P2_HE_HALO = 'halo-he-p2';

const SHELL_TYPES: ShellType[] = ['he', 'scatter', 'ap', 'acid', 'flare'];

const CONE_STAMP_SIZE = 256;
const CONE_BASE_RADIUS = 250;
const CONE_BASE_HALF_W = 90;
const RADIAL_STAMP_SIZE = 128;
const RADIAL_BASE_R = 62;

const CLEAR_NIGHT_ALPHA = 0.93;
const ACID_RAIN_NIGHT_ALPHA = 0.975;
const CLEAR_NIGHT_RGB = 0x050811;
const ACID_RAIN_NIGHT_RGB = 0x020605;

function getShellLightColor(shellType: ShellType): { r: number; g: number; b: number } {
  switch (shellType) {
    case 'ap':
      return { r: 88, g: 213, b: 255 };
    case 'acid':
      return { r: 125, g: 255, b: 74 };
    case 'scatter':
      return { r: 255, g: 118, b: 64 };
    case 'flare':
      return { r: 255, g: 44, b: 44 };
    case 'he':
    default:
      return { r: 246, g: 185, b: 78 };
  }
}

function getShellSpotlightColor(shellType: ShellType): { r: number; g: number; b: number } {
  // Flare uses a deep vivid crimson-red light pool; other shells use a subtly toned hue.
  if (shellType === 'flare') {
    return { r: 255, g: 48, b: 42 };
  }
  const base = getShellLightColor(shellType);
  const satMix = 0.72;
  const neutralR = 165;
  const neutralG = 172;
  const neutralB = 182;
  return {
    r: Math.round(neutralR * (1 - satMix) + base.r * satMix),
    g: Math.round(neutralG * (1 - satMix) + base.g * satMix),
    b: Math.round(neutralB * (1 - satMix) + base.b * satMix),
  };
}

const SHELL_WASH_FRAMES: Record<ShellType, string> = {
  he: 'wash-he',
  scatter: 'wash-scatter',
  ap: 'wash-ap',
  acid: 'wash-acid',
  flare: 'wash-flare',
};

const SHELL_HALO_FRAMES: Record<ShellType, string> = {
  he: 'halo-he',
  scatter: 'halo-scatter',
  ap: 'halo-ap',
  acid: 'halo-acid',
  flare: 'halo-flare',
};

function getShellWashFrame(shellType: ShellType): string {
  return SHELL_WASH_FRAMES[shellType];
}

function getShellHaloFrame(shellType: ShellType): string {
  return SHELL_HALO_FRAMES[shellType];
}

function getShellSourceTexKey(shellType: ShellType): string {
  switch (shellType) {
    case 'ap':
      return 'shell-ap';
    case 'acid':
      return 'shell-acid';
    case 'scatter':
      return 'shell-scatter';
    case 'flare':
      return 'shell-flare';
    case 'he':
    default:
      return 'shell-he';
  }
}

function getShellHighlightTexKey(shellType: ShellType): string {
  return `night-shell-highlight-${shellType}`;
}

const PLAYER_HE_HIGHLIGHT_KEY = 'night-shell-highlight-he-player';
const P2_HE_HIGHLIGHT_KEY = 'night-shell-highlight-he-p2';

interface QueuedWashStamp {
  frame: string;
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  alpha: number;
}

export class NightLightingSystem {
  private scene: Phaser.Scene;
  private enabled = false;
  private darknessRT!: Phaser.GameObjects.RenderTexture;
  private fixtureGfx!: Phaser.GameObjects.Graphics;
  private glowPool: Phaser.GameObjects.Image[] = [];
  private shellHighlights: Phaser.GameObjects.Image[] = [];

  private lightTexW = LIGHT_TEX_W;
  private lightTexH = LIGHT_TEX_H;
  private scenarioLights: ScenarioLight[] = [];
  private flashLights: DynamicFlashLight[] = [];
  private activeProjsScratch: ProjectileState[] = [];
  private washQueue: QueuedWashStamp[] = [];
  private washQueueLen = 0;
  private readonly flickerScratch = { intensity: 1, radiusMult: 1 };
  private lastFlaresRef: ActiveFlareLight[] = [];
  private readonly stampCfg: {
    alpha: number;
    originX: number;
    originY: number;
    rotation: number;
    scaleX: number;
    scaleY: number;
    blendMode: Phaser.BlendModes | number;
  } = {
    alpha: 1,
    originX: 0.5,
    originY: 0.5,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    blendMode: Phaser.BlendModes.NORMAL,
  };
  private ambientAlpha = CLEAR_NIGHT_ALPHA;
  private elapsed = 0;
  private playerPovWeight = 1;
  private enemyPovWeight = 0;
  private lastShellLightsCount = 0;
  private lastPovOwner: 'player' | 'enemy' | 'both' | 'none' = 'none';
  private lastAcidRainDarker = false;
  private playerHeShellHex = DEFAULT_CUSTOMIZATION.shellColor;
  private p2HeShellHex = DEFAULT_CUSTOMIZATION.p2.shellColor;
  private hasPlayerCustomHe = false;
  private hasP2CustomHe = false;
  private lastGameMode: GameMode = '1p';

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.ensureStampAtlas();
    this.initDisplayObjects();
    // Pre-warm all 5 default shell highlight textures once so firing never stalls mid-frame
    for (let i = 0; i < SHELL_TYPES.length; i++) {
      this.ensureShellHighlightTexture(SHELL_TYPES[i], null);
    }
  }

  private drawRadialCell(
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    innerR: number,
    stops: Array<[number, string]>,
  ): void {
    ctx.clearRect(ox, oy, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);
    const cx = ox + RADIAL_STAMP_SIZE * 0.5;
    const cy = oy + RADIAL_STAMP_SIZE * 0.5;
    const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, RADIAL_BASE_R);
    for (let i = 0; i < stops.length; i++) {
      grad.addColorStop(stops[i][0], stops[i][1]);
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, RADIAL_BASE_R, 0, Math.PI * 2);
    ctx.fill();
  }

  private ensureStampAtlas(): void {
    if (this.scene.textures.exists(LIGHT_ATLAS_KEY)) {
      return;
    }
    const tex = this.scene.textures.createCanvas(LIGHT_ATLAS_KEY, LIGHT_ATLAS_W, LIGHT_ATLAS_H);
    if (!tex) return;
    const ctx = tex.getContext();
    ctx.clearRect(0, 0, LIGHT_ATLAS_W, LIGHT_ATLAS_H);

    // 1. Feathered 5-layer spotlight cone cutout at (0, 0, 256, 256)
    {
      const cx = CONE_STAMP_SIZE * 0.5;
      const baseHalfAngle = Math.atan2(CONE_BASE_HALF_W, CONE_BASE_RADIUS);
      const centerAngle = Math.PI * 0.5;
      const cutLayers: Array<{ angleMult: number; weight: number }> = [
        { angleMult: 0.58, weight: 0.39 },
        { angleMult: 0.76, weight: 0.3 },
        { angleMult: 0.94, weight: 0.21 },
        { angleMult: 1.12, weight: 0.13 },
        { angleMult: 1.3, weight: 0.065 },
      ];
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, CONE_STAMP_SIZE, CONE_STAMP_SIZE);
      ctx.clip();
      for (const layer of cutLayers) {
        const aHalf = baseHalfAngle * layer.angleMult;
        const w = layer.weight;
        const grad = ctx.createRadialGradient(cx, 0, 0, cx, 0, CONE_BASE_RADIUS);
        grad.addColorStop(0, `rgba(255,255,255,${w.toFixed(3)})`);
        grad.addColorStop(0.28, `rgba(255,255,255,${(w * 0.82).toFixed(3)})`);
        grad.addColorStop(0.54, `rgba(255,255,255,${(w * 0.44).toFixed(3)})`);
        grad.addColorStop(0.76, `rgba(255,255,255,${(w * 0.15).toFixed(3)})`);
        grad.addColorStop(0.91, `rgba(255,255,255,${(w * 0.03).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.beginPath();
        ctx.moveTo(cx, 0);
        ctx.arc(cx, 0, CONE_BASE_RADIUS, centerAngle - aHalf, centerAngle + aHalf);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
      }
      ctx.restore();
      tex.add(FRAME_CONE_CUT, 0, 0, 0, CONE_STAMP_SIZE, CONE_STAMP_SIZE);
    }

    // 2. Volumetric warm sodium-amber cone beam at (256, 0, 256, 256)
    {
      const ox = 256;
      const cx = ox + CONE_STAMP_SIZE * 0.5;
      const baseHalfAngle = Math.atan2(CONE_BASE_HALF_W, CONE_BASE_RADIUS);
      const centerAngle = Math.PI * 0.5;
      const beamLayers: Array<{ angleMult: number; weight: number }> = [
        { angleMult: 0.6, weight: 0.36 },
        { angleMult: 0.8, weight: 0.28 },
        { angleMult: 1.0, weight: 0.2 },
        { angleMult: 1.18, weight: 0.11 },
        { angleMult: 1.32, weight: 0.05 },
      ];
      ctx.save();
      ctx.beginPath();
      ctx.rect(ox, 0, CONE_STAMP_SIZE, CONE_STAMP_SIZE);
      ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      for (const layer of beamLayers) {
        const aHalf = baseHalfAngle * layer.angleMult;
        const a = layer.weight;
        const grad = ctx.createRadialGradient(cx, 0, 0, cx, 0, CONE_BASE_RADIUS);
        grad.addColorStop(0, `rgba(255, 212, 132, ${a.toFixed(3)})`);
        grad.addColorStop(0.32, `rgba(255, 192, 102, ${(a * 0.62).toFixed(3)})`);
        grad.addColorStop(0.64, `rgba(255, 178, 84, ${(a * 0.22).toFixed(3)})`);
        grad.addColorStop(0.88, `rgba(255, 172, 76, ${(a * 0.04).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255, 172, 76, 0)');
        ctx.beginPath();
        ctx.moveTo(cx, 0);
        ctx.arc(cx, 0, CONE_BASE_RADIUS, centerAngle - aHalf, centerAngle + aHalf);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
      }
      ctx.restore();
      tex.add(FRAME_CONE_BEAM, 0, ox, 0, CONE_STAMP_SIZE, CONE_STAMP_SIZE);
    }

    // 3. Smooth radial cutout stamp at (512, 0)
    this.drawRadialCell(ctx, 512, 0, 0, [
      [0, 'rgba(255,255,255,1)'],
      [0.45, 'rgba(255,255,255,0.68)'],
      [0.8, 'rgba(255,255,255,0.22)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    tex.add(FRAME_RADIAL_CUT, 0, 512, 0, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);

    // 4. Tank POV radial cutout stamp at (640, 0)
    this.drawRadialCell(ctx, 640, 0, RADIAL_BASE_R * 0.08, [
      [0, 'rgba(255,255,255,1)'],
      [0.42, 'rgba(255,255,255,0.56)'],
      [0.78, 'rgba(255,255,255,0.16)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    tex.add(FRAME_POV_CUT, 0, 640, 0, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);

    // 5. Tank POV cool muted blue-slate perception wash stamp at (768, 0)
    this.drawRadialCell(ctx, 768, 0, RADIAL_BASE_R * 0.06, [
      [0, 'rgba(36, 72, 118, 1)'],
      [0.5, 'rgba(28, 56, 94, 0.62)'],
      [0.85, 'rgba(20, 40, 70, 0.18)'],
      [1, 'rgba(20, 40, 70, 0)'],
    ]);
    tex.add(FRAME_POV_TINT, 0, 768, 0, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);

    // 6. White radial glow halo stamp at (896, 0)
    this.drawRadialCell(ctx, 896, 0, 0, [
      [0, 'rgba(255,248,224,1)'],
      [0.5, 'rgba(255,244,210,0.36)'],
      [1, 'rgba(255,244,210,0)'],
    ]);
    tex.add(FRAME_GLOW_HALO, 0, 896, 0, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);

    // 7. Warm sodium-amber bulb bloom stamp at (512, 128)
    this.drawRadialCell(ctx, 512, 128, 0, [
      [0, 'rgba(255,224,155,1)'],
      [0.5, 'rgba(255,214,132,0.36)'],
      [1, 'rgba(255,214,132,0)'],
    ]);
    tex.add(FRAME_BULB_BLOOM, 0, 512, 128, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);

    // Reserve custom HE stamp frames inside the same single atlas
    tex.add(FRAME_PLAYER_HE_WASH, 0, 640, 128, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);
    tex.add(FRAME_PLAYER_HE_HALO, 0, 768, 128, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);
    tex.add(FRAME_P2_HE_WASH, 0, 896, 128, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);
    tex.add(FRAME_P2_HE_HALO, 0, 0, 256, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);

    // 8. Per-shell subtle atmospheric wash (y=256) & colored glow halo (y=384) stamps
    for (let i = 0; i < SHELL_TYPES.length; i++) {
      const st = SHELL_TYPES[i];
      const col = getShellSpotlightColor(st);
      const cellX = 128 + i * RADIAL_STAMP_SIZE;

      this.drawRadialCell(ctx, cellX, 256, RADIAL_BASE_R * 0.06, [
        [0, `rgba(${col.r},${col.g},${col.b},1)`],
        [0.45, `rgba(${col.r},${col.g},${col.b},0.62)`],
        [0.8, `rgba(${col.r},${col.g},${col.b},0.2)`],
        [1, `rgba(${col.r},${col.g},${col.b},0)`],
      ]);
      tex.add(SHELL_WASH_FRAMES[st], 0, cellX, 256, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);

      this.drawRadialCell(ctx, cellX, 384, 0, [
        [0, `rgba(${col.r},${col.g},${col.b},1)`],
        [0.5, `rgba(${col.r},${col.g},${col.b},0.38)`],
        [1, `rgba(${col.r},${col.g},${col.b},0)`],
      ]);
      tex.add(SHELL_HALO_FRAMES[st], 0, cellX, 384, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);
    }

    tex.refresh();
  }

  private initDisplayObjects(): void {
    this.fixtureGfx = this.scene.add.graphics().setDepth(12.5).setVisible(false);

    this.darknessRT = this.scene.add
      .renderTexture(0, 0, this.lightTexW, this.lightTexH)
      .setOrigin(0, 0)
      .setDepth(52)
      .setVisible(false);
  }

  public onResize(cssW: number, cssH: number, dpr = 1): void {
    const safeW = Math.max(1, cssW);
    const safeH = Math.max(1, cssH);
    // Preserve exact viewport aspect ratio (critical on portrait mobile) while staying GPU-friendly
    const maxLongEdge = dpr >= 2 ? 576 : 480;
    const scale = Math.min(1, maxLongEdge / Math.max(safeW, safeH));
    const targetW = Math.max(160, Math.round((safeW * scale) / 2) * 2);
    const targetH = Math.max(160, Math.round((safeH * scale) / 2) * 2);
    if (targetW === this.lightTexW && targetH === this.lightTexH) return;
    this.lightTexW = targetW;
    this.lightTexH = targetH;
    if (this.darknessRT) {
      this.darknessRT.resize(targetW, targetH);
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.darknessRT.setVisible(enabled);
    this.fixtureGfx.setVisible(enabled);
    if (!enabled) {
      this.hideAllGlows();
      for (let i = 0; i < this.shellHighlights.length; i++) {
        this.shellHighlights[i].setVisible(false);
      }
    } else {
      this.redrawFixtures();
    }
  }

  private hideAllGlows(): void {
    for (let i = 0; i < this.glowPool.length; i++) {
      this.glowPool[i].setVisible(false);
    }
  }

  private acquireGlowSprite(index: number, frameName: string): Phaser.GameObjects.Image {
    let img = this.glowPool[index];
    if (!img) {
      img = this.scene.add
        .image(0, 0, LIGHT_ATLAS_KEY, frameName)
        .setDepth(53)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.glowPool[index] = img;
    } else if (img.frame.name !== frameName) {
      img.setFrame(frameName);
    }
    return img;
  }

  private queueWashStamp(
    frame: string,
    x: number,
    y: number,
    scaleX: number,
    scaleY: number,
    alpha: number,
  ): void {
    const idx = this.washQueueLen++;
    let item = this.washQueue[idx];
    if (!item) {
      item = { frame, x, y, scaleX, scaleY, alpha };
      this.washQueue[idx] = item;
    } else {
      item.frame = frame;
      item.x = x;
      item.y = y;
      item.scaleX = scaleX;
      item.scaleY = scaleY;
      item.alpha = alpha;
    }
  }

  public clearDynamicLights(): void {
    this.flashLights.length = 0;
  }

  public destroy(): void {
    this.fixtureGfx?.destroy();
    this.darknessRT?.destroy();
    for (const g of this.glowPool) {
      g.destroy();
    }
    this.glowPool = [];
    for (const h of this.shellHighlights) {
      h.destroy();
    }
    this.shellHighlights = [];
    this.scenarioLights = [];
    this.flashLights = [];
    this.washQueue = [];
    this.washQueueLen = 0;
  }

  public buildScenarioLights(
    towers: TowerSpec[],
    tunnels: TunnelSpec[],
    terrain: DestructibleTerrain,
  ): void {
    this.scenarioLights = [];
    this.flashLights = [];
    let nextId = 1;

    // 1. Tower floodlight fixtures (two downward-pointing brackets per tower)
    for (const tw of towers) {
      const topY = Math.floor(tw.baseY - tw.height);
      const mountY = topY + Math.round(tw.height * 0.28);
      const halfW = tw.width * 0.5;

      const leftX = Math.round(tw.x - halfW - 5);
      const leftAnchorX = Math.round(tw.x - halfW + 9);
      const leftGroundY = terrain.findSurfaceBelow(Math.max(20, leftX - 42), mountY + 12);
      const leftConeLen = Phaser.Math.Clamp(leftGroundY - mountY + 75, 250, 410);

      this.scenarioLights.push({
        id: nextId++,
        kind: 'tower',
        x: leftX,
        y: mountY,
        anchorX: leftAnchorX,
        anchorY: mountY,
        sideDir: -1,
        coneLength: leftConeLen,
        coneSpreadHalf: 112,
        coneTiltX: -32,
        status: 'active',
        flickerTimer: 0,
        flickerDuration: 0.44,
        sparkTimer: 0,
        phaseOffset: nextId * 1.73,
        intensity: 1,
      });

      const rightX = Math.round(tw.x + halfW + 5);
      const rightAnchorX = Math.round(tw.x + halfW - 9);
      const rightGroundY = terrain.findSurfaceBelow(Math.min(terrain.getWorldWidth() - 20, rightX + 42), mountY + 12);
      const rightConeLen = Phaser.Math.Clamp(rightGroundY - mountY + 75, 250, 410);

      this.scenarioLights.push({
        id: nextId++,
        kind: 'tower',
        x: rightX,
        y: mountY,
        anchorX: rightAnchorX,
        anchorY: mountY,
        sideDir: 1,
        coneLength: rightConeLen,
        coneSpreadHalf: 112,
        coneTiltX: 32,
        status: 'active',
        flickerTimer: 0,
        flickerDuration: 0.44,
        sparkTimer: 0,
        phaseOffset: nextId * 2.11,
        intensity: 1,
      });
    }

    // 2. Tunnel ceiling light fixtures (downward cones illuminating the tunnel floor)
    for (const tun of tunnels) {
      const span = tun.x1 - tun.x0;
      const lampPositions: number[] =
        span > 240
          ? [Math.round(tun.x0 + span * 0.25), Math.round(tun.x0 + span * 0.75)]
          : [Math.round((tun.x0 + tun.x1) * 0.5)];

      for (const lx of lampPositions) {
        const nx = Phaser.Math.Clamp((lx - tun.x0) / Math.max(1, span), 0, 1);
        const archOffset = Math.sin(nx * Math.PI) * tun.archRise;
        const ceilY = Math.round(tun.ceilingY - archOffset);
        const lampY = ceilY + 5;
        const anchorY = ceilY - 8;
        const coneLen = Phaser.Math.Clamp(tun.floorY - lampY + 18, 90, 170);

        this.scenarioLights.push({
          id: nextId++,
          kind: 'tunnel',
          x: lx,
          y: lampY,
          anchorX: lx,
          anchorY,
          sideDir: 0,
          coneLength: coneLen,
          coneSpreadHalf: span > 240 ? 94 : 84,
          coneTiltX: 0,
          status: 'active',
          flickerTimer: 0,
          flickerDuration: 0.42,
          sparkTimer: 0,
          phaseOffset: nextId * 1.37,
          intensity: 1,
        });
      }
    }

    this.redrawFixtures();
  }

  public checkDestructionFromBlast(
    bx: number,
    by: number,
    blastRadius: number,
    terrain: DestructibleTerrain,
    onSpark?: (x: number, y: number, kind: 'tower' | 'tunnel') => void,
  ): number {
    let brokenCount = 0;
    const hitRadius = blastRadius + 28;
    for (const light of this.scenarioLights) {
      if (light.status !== 'active') continue;
      const dist = Math.hypot(light.x - bx, light.y - by);
      const anchorLost = !this.hasAnchorSupport(light, terrain);
      if (dist <= hitRadius || anchorLost) {
        this.triggerLightFailure(light, onSpark);
        brokenCount += 1;
      }
    }
    if (brokenCount > 0 && this.enabled) {
      this.redrawFixtures();
    }
    return brokenCount;
  }

  public checkTerrainSupport(
    terrain: DestructibleTerrain,
    onSpark?: (x: number, y: number, kind: 'tower' | 'tunnel') => void,
  ): number {
    let brokenCount = 0;
    for (const light of this.scenarioLights) {
      if (light.status !== 'active') continue;
      if (!this.hasAnchorSupport(light, terrain)) {
        this.triggerLightFailure(light, onSpark);
        brokenCount += 1;
      }
    }
    if (brokenCount > 0 && this.enabled) {
      this.redrawFixtures();
    }
    return brokenCount;
  }

  private hasAnchorSupport(light: ScenarioLight, terrain: DestructibleTerrain): boolean {
    // Check a small cluster around the anchor pixel so a hairline crack doesn't break it,
    // while actual cratering/collapse of the tower wall or tunnel ceiling reliably kills it.
    if (terrain.isSolid(light.anchorX, light.anchorY)) return true;
    if (light.kind === 'tower') {
      return (
        terrain.isSolid(light.anchorX - light.sideDir * 4, light.anchorY) &&
        terrain.isSolid(light.anchorX, light.anchorY - 4)
      );
    }
    return (
      terrain.isSolid(light.anchorX - 5, light.anchorY - 2) &&
      terrain.isSolid(light.anchorX + 5, light.anchorY - 2)
    );
  }

  private triggerLightFailure(
    light: ScenarioLight,
    onSpark?: (x: number, y: number, kind: 'tower' | 'tunnel') => void,
  ): void {
    light.status = 'flickering';
    light.flickerTimer = light.flickerDuration;
    light.sparkTimer = 0;
    onSpark?.(light.x, light.y, light.kind);
  }

  private buildCustomHeStamps(
    hex: string,
    washX: number,
    washY: number,
    haloX: number,
    haloY: number,
    highlightKey: string,
  ): void {
    const tex = this.scene.textures.get(LIGHT_ATLAS_KEY) as Phaser.Textures.CanvasTexture | undefined;
    if (tex && typeof tex.getContext === 'function') {
      const base = hexToRgb(hex);
      const satMix = 0.78;
      const colR = Math.round(165 * (1 - satMix) + base.r * satMix);
      const colG = Math.round(172 * (1 - satMix) + base.g * satMix);
      const colB = Math.round(182 * (1 - satMix) + base.b * satMix);
      const ctx = tex.getContext();

      this.drawRadialCell(ctx, washX, washY, RADIAL_BASE_R * 0.06, [
        [0, `rgba(${colR},${colG},${colB},1)`],
        [0.45, `rgba(${colR},${colG},${colB},0.62)`],
        [0.8, `rgba(${colR},${colG},${colB},0.2)`],
        [1, `rgba(${colR},${colG},${colB},0)`],
      ]);

      this.drawRadialCell(ctx, haloX, haloY, 0, [
        [0, `rgba(${colR},${colG},${colB},1)`],
        [0.5, `rgba(${colR},${colG},${colB},0.38)`],
        [1, `rgba(${colR},${colG},${colB},0)`],
      ]);

      tex.refresh();
    }

    if (this.scene.textures.exists(highlightKey)) {
      this.scene.textures.remove(highlightKey);
    }
  }

  public setPlayerHeShellColor(hex: string): void {
    const clean = hex.toLowerCase();
    this.playerHeShellHex = clean;
    this.hasPlayerCustomHe = clean !== DEFAULT_CUSTOMIZATION.shellColor;
    if (this.hasPlayerCustomHe) {
      this.buildCustomHeStamps(clean, 640, 128, 768, 128, PLAYER_HE_HIGHLIGHT_KEY);
    } else if (this.scene.textures.exists(PLAYER_HE_HIGHLIGHT_KEY)) {
      this.scene.textures.remove(PLAYER_HE_HIGHLIGHT_KEY);
    }
  }

  public setP2HeShellColor(hex: string): void {
    const clean = hex.toLowerCase();
    this.p2HeShellHex = clean;
    this.hasP2CustomHe = clean !== DEFAULT_CUSTOMIZATION.p2.shellColor;
    if (this.hasP2CustomHe) {
      this.buildCustomHeStamps(clean, 896, 128, 0, 256, P2_HE_HIGHLIGHT_KEY);
    } else if (this.scene.textures.exists(P2_HE_HIGHLIGHT_KEY)) {
      this.scene.textures.remove(P2_HE_HIGHLIGHT_KEY);
    }
  }

  private getCustomHeOwner(shellType: ShellType, owner?: 'player' | 'enemy'): 'player' | 'p2' | null {
    if (shellType !== 'he') return null;
    if (owner === 'player' && this.hasPlayerCustomHe) {
      return 'player';
    }
    if (owner === 'enemy' && this.lastGameMode === '2p' && this.hasP2CustomHe) {
      return 'p2';
    }
    return null;
  }

  private computeFlareFlicker(
    timeSec: number,
    phaseOffset: number,
    isFinalRound = false,
  ): { intensity: number; radiusMult: number } {
    // Organic multi-frequency flicker like a real burning magnesium/strontium flare
    const out = this.flickerScratch;
    if (isFinalRound) {
      // Dying final-round flare: noticeably dimmer with erratic sputters and pulsing shrink
      const dyingWave = Math.sin(timeSec * 7.8 + phaseOffset * 1.4) * 0.1;
      const errMed = Math.sin(timeSec * 23.4 + phaseOffset * 2.7) * 0.11;
      const errFast = Math.sin(timeSec * 51.9 + phaseOffset * 4.3) * 0.08;
      const sputterVal = Math.sin(timeSec * 67.3 + phaseOffset * 5.1);
      const deepDrop = sputterVal > 0.48 ? -0.18 : sputterVal < -0.68 ? -0.12 : 0;
      out.intensity = Phaser.Math.Clamp(0.47 + dyingWave + errMed + errFast + deepDrop, 0.2, 0.64);
      out.radiusMult = Phaser.Math.Clamp(0.67 + dyingWave * 0.65 + errMed * 0.45 + deepDrop * 0.35, 0.52, 0.78);
      return out;
    }
    const slow = Math.sin(timeSec * 5.3 + phaseOffset) * 0.04;
    const med = Math.sin(timeSec * 19.7 + phaseOffset * 2.1) * 0.065;
    const fast = Math.sin(timeSec * 43.1 + phaseOffset * 3.7) * 0.045;
    const sputter = Math.sin(timeSec * 71.3 + phaseOffset * 5.3) > 0.72 ? -0.07 : 0;
    out.intensity = Phaser.Math.Clamp(0.94 + slow + med + fast + sputter, 0.76, 1.06);
    out.radiusMult = Phaser.Math.Clamp(1.0 + slow * 0.7 + med * 0.55 + fast * 0.35, 0.91, 1.07);
    return out;
  }

  public spawnExplosionLight(
    x: number,
    y: number,
    shellType: ShellType,
    isBomblet = false,
    scaleMult = 1.0,
    owner?: 'player' | 'enemy',
    durationOverride?: number,
  ): void {
    let baseRadius: number;
    let baseDuration: number;
    let basePeak: number;

    if (shellType === 'flare') {
      baseRadius = 240;
      baseDuration = 0.45;
      basePeak = 0.78;
    } else if (isBomblet) {
      // Scatter sub-munitions: smaller radius & softer intensity, but still lasts full 0.71s fireball + fade
      baseRadius = 265;
      baseDuration = 0.88;
      basePeak = 0.82;
    } else if (shellType === 'he') {
      // Large explosive: wide warm illumination through full fireball and cooling embers
      baseRadius = 435;
      baseDuration = 1.08;
      basePeak = 1.0;
    } else if (shellType === 'acid') {
      // Acid splash: tighter radius, lasts through splash ring and glowing toxic fumes
      baseRadius = 315;
      baseDuration = 0.84;
      basePeak = 0.84;
    } else if (shellType === 'scatter') {
      // Unsplit scatter shell
      baseRadius = 355;
      baseDuration = 0.94;
      basePeak = 0.9;
    } else {
      // AP or other standard detonation
      baseRadius = 345;
      baseDuration = 0.92;
      basePeak = 0.88;
    }

    const scaledDuration =
      durationOverride ??
      baseDuration * (scaleMult > 1 ? Math.min(1.32, 0.86 + 0.14 * scaleMult) : 1);
    const peakStrength = Phaser.Math.Clamp(
      basePeak * (scaleMult < 1 ? 0.65 + 0.35 * scaleMult : Math.min(1.06, scaleMult)),
      0.45,
      1.0,
    );

    this.flashLights.push({
      kind: 'explosion',
      x,
      y,
      maxRadius: baseRadius * scaleMult,
      shellType,
      owner,
      age: 0,
      duration: scaledDuration,
      peakStrength,
      phaseOffset: this.elapsed * 3.7 + x * 0.017 + y * 0.023,
    });
  }

  public spawnMuzzleLight(
    x: number,
    y: number,
    shellType: ShellType,
    owner?: 'player' | 'enemy',
  ): void {
    this.flashLights.push({
      kind: 'muzzle',
      x,
      y,
      maxRadius: 215,
      shellType,
      owner,
      age: 0,
      duration: 0.24,
      peakStrength: 0.88,
      phaseOffset: 0,
    });
  }

  public stepTimers(
    dt: number,
    onSpark?: (x: number, y: number, kind: 'tower' | 'tunnel') => void,
  ): void {
    this.elapsed += dt;

    let fixtureChanged = false;
    for (let i = 0; i < this.scenarioLights.length; i++) {
      const light = this.scenarioLights[i];
      if (light.status === 'flickering') {
        light.flickerTimer -= dt;
        light.sparkTimer -= dt;
        if (light.sparkTimer <= 0 && light.flickerTimer > 0.04) {
          light.sparkTimer = 0.08 + Math.random() * 0.08;
          onSpark?.(light.x, light.y, light.kind);
        }
        if (light.flickerTimer <= 0) {
          light.status = 'destroyed';
          light.intensity = 0;
          fixtureChanged = true;
        } else {
          // Rapid erratic dying sputter
          const norm = light.flickerTimer / Math.max(0.01, light.flickerDuration);
          const buzz = Math.sin(this.elapsed * 78 + light.phaseOffset * 5) > -0.15 ? 1 : 0.08;
          light.intensity = buzz * norm;
        }
      } else if (light.status === 'active') {
        // Subtle warm industrial lamp hum (0.95..1.0)
        light.intensity = 0.96 + Math.sin(this.elapsed * 7.5 + light.phaseOffset) * 0.025 + Math.sin(this.elapsed * 23 + light.phaseOffset) * 0.015;
      } else {
        light.intensity = 0;
      }
    }

    if (fixtureChanged && this.enabled) {
      this.redrawFixtures();
    }

    for (let i = this.flashLights.length - 1; i >= 0; i--) {
      const fl = this.flashLights[i];
      fl.age += dt;
      if (fl.age >= fl.duration) {
        this.flashLights.splice(i, 1);
      }
    }
  }

  private redrawFixtures(): void {
    const g = this.fixtureGfx;
    g.clear();
    if (!this.enabled) return;

    for (const light of this.scenarioLights) {
      const alive = light.status !== 'destroyed';
      const x = light.x;
      const y = light.y;

      if (light.kind === 'tower') {
        // Steel mounting arm extending from tower wall
        const wallX = x - light.sideDir * 7;
        g.lineStyle(2.5, 0x1d1815, 1);
        g.lineBetween(wallX, y - 3, x, y - 3);
        g.lineStyle(1.4, 0x5c534c, 1);
        g.lineBetween(wallX, y - 4, x, y - 4);

        // Angled industrial lamp hood
        g.fillStyle(alive ? 0x3a322c : 0x241e1a, 1);
        g.fillTriangle(x - 7, y + 1, x + 7, y + 1, x, y - 6);
        g.lineStyle(1.2, 0x15110e, 1);
        g.strokeTriangle(x - 7, y + 1, x + 7, y + 1, x, y - 6);

        // Glowing bulb or shattered dark socket
        if (alive) {
          g.fillStyle(0xffe7a8, 0.95);
          g.fillCircle(x, y + 2, 3.2);
        } else {
          g.fillStyle(0x181412, 0.9);
          g.fillCircle(x, y + 2, 2.2);
        }
      } else {
        // Tunnel ceiling fixture housing
        g.fillStyle(alive ? 0x3b332d : 0x211c18, 1);
        g.fillRect(x - 10, y - 5, 20, 5);
        g.lineStyle(1.1, 0x14100d, 1);
        g.strokeRect(x - 10, y - 5, 20, 5);

        if (alive) {
          g.fillStyle(0xffe6a0, 0.96);
          g.fillRect(x - 7, y, 14, 3);
        } else {
          g.fillStyle(0x191512, 0.9);
          g.fillRect(x - 6, y, 12, 2);
        }
      }
    }
  }

  public updateAndRender(
    dt: number,
    cam: Phaser.Cameras.Scene2D.Camera,
    params: NightRenderParams,
  ): void {
    this.lastGameMode = params.gameMode;
    this.lastAcidRainDarker = this.enabled && params.acidRainActive;
    this.lastFlaresRef = params.flares;

    const targetAmbient = params.acidRainActive ? ACID_RAIN_NIGHT_ALPHA : CLEAR_NIGHT_ALPHA;
    this.ambientAlpha = Phaser.Math.Linear(this.ambientAlpha, targetAmbient, Math.min(1, dt * 3.5));

    // Smoothly track which tank has the active POV dim light
    let targetPlayerPov = 0;
    let targetEnemyPov = 0;
    if (params.screen === 'title') {
      targetPlayerPov = 0.72;
      targetEnemyPov = 0.72;
      this.lastPovOwner = 'both';
    } else if (params.screen === 'gameover') {
      targetPlayerPov = params.player.hp > 0 ? 0.85 : 0;
      targetEnemyPov = params.enemy.hp > 0 ? 0.85 : 0;
      this.lastPovOwner = targetPlayerPov > 0 ? 'player' : targetEnemyPov > 0 ? 'enemy' : 'none';
    } else if (
      params.phase === 'player_aim' ||
      params.phase === 'turn_handoff' ||
      params.phase === 'player_projectile'
    ) {
      const dimMult = params.phase === 'player_projectile' ? 0.55 : 1.0;
      if (params.activePlayer === 'player') {
        targetPlayerPov = dimMult;
        this.lastPovOwner = 'player';
      } else {
        targetEnemyPov = dimMult;
        this.lastPovOwner = 'enemy';
      }
    } else if (params.phase === 'ai_turn' || params.phase === 'ai_projectile') {
      targetEnemyPov = params.phase === 'ai_projectile' ? 0.55 : 1.0;
      this.lastPovOwner = 'enemy';
    } else {
      // settling: keep a faint residual glow on whichever tank was acting
      if (params.activePlayer === 'player') {
        targetPlayerPov = 0.45;
        this.lastPovOwner = 'player';
      } else {
        targetEnemyPov = 0.45;
        this.lastPovOwner = 'enemy';
      }
    }

    const povLerp = Math.min(1, dt * 6.0);
    this.playerPovWeight = Phaser.Math.Linear(this.playerPovWeight, targetPlayerPov, povLerp);
    this.enemyPovWeight = Phaser.Math.Linear(this.enemyPovWeight, targetEnemyPov, povLerp);

    const activeProjs = this.activeProjsScratch;
    activeProjs.length = 0;
    for (let i = 0; i < params.projectiles.length; i++) {
      const pr = params.projectiles[i];
      if (pr.active) activeProjs.push(pr);
    }
    this.lastShellLightsCount = activeProjs.length;

    if (!this.enabled) {
      this.darknessRT.setVisible(false);
      this.fixtureGfx.setVisible(false);
      this.hideAllGlows();
      for (let i = 0; i < this.shellHighlights.length; i++) {
        this.shellHighlights[i].setVisible(false);
      }
      return;
    }

    this.darknessRT.setVisible(true);
    this.fixtureGfx.setVisible(true);

    // Compute exact CURRENT-frame camera world bounds directly from scrollX/scrollY/zoom
    const zoomX = cam.zoomX || cam.zoom || 1;
    const zoomY = cam.zoomY || cam.zoom || 1;
    const clampedScrollX = cam.useBounds ? cam.clampX(cam.scrollX) : cam.scrollX;
    const clampedScrollY = cam.useBounds ? cam.clampY(cam.scrollY) : cam.scrollY;
    const displayW = cam.width / zoomX;
    const displayH = cam.height / zoomY;
    const centerX = clampedScrollX + cam.width * 0.5;
    const centerY = clampedScrollY + cam.height * 0.5;
    // Generous overscan covers any cam.shake() offset or subpixel rounding on all 4 sides
    const pad = Math.ceil(Math.max(80, Math.max(displayW, displayH) * 0.08));
    const viewX = centerX - displayW * 0.5 - pad;
    const viewY = centerY - displayH * 0.5 - pad;
    const viewW = Math.max(1, displayW + pad * 2);
    const viewH = Math.max(1, displayH + pad * 2);

    this.darknessRT.setPosition(viewX, viewY).setDisplaySize(viewW, viewH);

    const sx = this.lightTexW / viewW;
    const sy = this.lightTexH / viewH;

    const rt = this.darknessRT;
    const cfg = this.stampCfg;
    let glowIdx = 0;
    this.washQueueLen = 0;

    // 1. Fill ambient night darkness on GPU RenderTexture
    rt.clear();
    rt.fill(params.acidRainActive ? ACID_RAIN_NIGHT_RGB : CLEAR_NIGHT_RGB, this.ambientAlpha);

    // Acid rain slightly dampens light reach for heavier storm atmosphere
    const rainReachMult = params.acidRainActive ? 0.88 : 1.0;

    // === PASS 1: ALL ERASE CUTOUT STAMPS (single WebGL texture + single ERASE blend batch) ===
    cfg.blendMode = Phaser.BlendModes.ERASE;

    // 2. Active Tank POV Perception cutouts (washes queued for Pass 2)
    if (this.playerPovWeight > 0.02 && params.player.hp > 0) {
      this.stampTankPovPerception(
        rt,
        (params.player.x - viewX) * sx,
        (params.player.y - 24 - viewY) * sy,
        sx,
        sy,
        this.playerPovWeight,
        rainReachMult,
      );
    }
    if (this.enemyPovWeight > 0.02 && params.enemy.hp > 0) {
      this.stampTankPovPerception(
        rt,
        (params.enemy.x - viewX) * sx,
        (params.enemy.y - 24 - viewY) * sy,
        sx,
        sy,
        this.enemyPovWeight,
        rainReachMult,
      );
    }

    // 3. Scenario downward light cones (towers & tunnels)
    for (let i = 0; i < this.scenarioLights.length; i++) {
      const light = this.scenarioLights[i];
      if (light.status === 'destroyed' || light.intensity <= 0.02) continue;

      const lenWorld = light.coneLength * rainReachMult;
      const tiltWorld = light.coneTiltX * rainReachMult;
      const halfSpreadWorld = light.coneSpreadHalf * rainReachMult;
      const botWorldX = light.x + tiltWorld;
      const botWorldY = light.y + lenWorld;

      // Skip off-screen lights with generous margin
      if (
        botWorldX + halfSpreadWorld * 1.45 < viewX ||
        botWorldX - halfSpreadWorld * 1.45 > viewX + viewW ||
        botWorldY + 40 < viewY ||
        light.y - 60 > viewY + viewH
      ) {
        continue;
      }

      const lx = (light.x - viewX) * sx;
      const ly = (light.y - viewY) * sy;
      const botCx = (botWorldX - viewX) * sx;
      const botY = (botWorldY - viewY) * sy;
      const halfSpreadTex = halfSpreadWorld * sx;
      const coneRadiusTex = Math.hypot(botCx - lx, botY - ly);
      const centerAngleTex = Math.atan2(botY - ly, botCx - lx);

      const inten = light.intensity;
      const peakCut = (light.kind === 'tunnel' ? 0.88 : 0.84) * inten;

      // A. Single GPU stamp of pre-baked 5-layer feathered cone cutout
      cfg.alpha = peakCut;
      cfg.originX = 0.5;
      cfg.originY = 0;
      cfg.rotation = centerAngleTex - Math.PI * 0.5;
      cfg.scaleX = halfSpreadTex / CONE_BASE_HALF_W;
      cfg.scaleY = coneRadiusTex / CONE_BASE_RADIUS;
      rt.stamp(LIGHT_ATLAS_KEY, FRAME_CONE_CUT, lx, ly, cfg);

      // B. Soft radial bulb halo right around the lamp fixture
      const bulbR = light.kind === 'tunnel' ? 46 : 42;
      cfg.alpha = Math.min(1, 0.9 * inten);
      cfg.originX = 0.5;
      cfg.originY = 0.5;
      cfg.rotation = 0;
      cfg.scaleX = (bulbR * sx) / RADIAL_BASE_R;
      cfg.scaleY = (bulbR * sy) / RADIAL_BASE_R;
      rt.stamp(LIGHT_ATLAS_KEY, FRAME_RADIAL_CUT, lx, ly, cfg);

      // C. Properly-scaled elliptical floor pool for tunnel lamps only
      if (light.kind === 'tunnel') {
        const poolRWorld = halfSpreadWorld * 0.88;
        const poolY = (botWorldY - 8 - viewY) * sy;
        cfg.alpha = 0.46 * inten;
        cfg.scaleX = (poolRWorld * sx) / RADIAL_BASE_R;
        cfg.scaleY = (poolRWorld * 0.4 * sy) / RADIAL_BASE_R;
        rt.stamp(LIGHT_ATLAS_KEY, FRAME_RADIAL_CUT, botCx, poolY, cfg);
      }

      // D. Volumetric warm sodium-amber cone beam as world-space additive sprite
      const coneRadiusWorld = Math.hypot(tiltWorld, lenWorld);
      const centerAngleWorld = Math.atan2(lenWorld, tiltWorld);
      const beamAlpha = (light.kind === 'tunnel' ? 0.15 : 0.16) * inten;
      const beamImg = this.acquireGlowSprite(glowIdx++, FRAME_CONE_BEAM);
      beamImg
        .setVisible(true)
        .clearTint()
        .setOrigin(0.5, 0)
        .setPosition(light.x, light.y)
        .setRotation(centerAngleWorld - Math.PI * 0.5)
        .setScale(halfSpreadWorld / CONE_BASE_HALF_W, coneRadiusWorld / CONE_BASE_RADIUS)
        .setAlpha(beamAlpha);

      // Warm bulb bloom
      const bloomImg = this.acquireGlowSprite(glowIdx++, FRAME_BULB_BLOOM);
      const bloomScale = 20 / RADIAL_BASE_R;
      bloomImg
        .setVisible(true)
        .clearTint()
        .setOrigin(0.5, 0.5)
        .setPosition(light.x, light.y + 1)
        .setRotation(0)
        .setScale(bloomScale, bloomScale)
        .setAlpha(0.52 * inten);
    }

    // 4. Flying Shell Moving Lights (ERASE cutouts now, washes queued for Pass 2)
    cfg.originX = 0.5;
    cfg.originY = 0.5;
    cfg.rotation = 0;
    for (let i = 0; i < activeProjs.length; i++) {
      const pr = activeProjs[i];
      const px = (pr.x - viewX) * sx;
      const py = (pr.y - viewY) * sy;
      if (pr.shellType === 'flare') {
        const flicker = this.computeFlareFlicker(this.elapsed, pr.age * 2.4 + 0.7, false);
        const radWorld = 390 * rainReachMult * flicker.radiusMult;
        const washFrame = getShellWashFrame('flare');
        const haloFrame = getShellHaloFrame('flare');

        // Large darkness cutout revealing battlefield around flying flare
        cfg.alpha = Math.min(0.95, 0.84 * flicker.intensity);
        cfg.scaleX = (radWorld * sx) / RADIAL_BASE_R;
        cfg.scaleY = (radWorld * sy) / RADIAL_BASE_R;
        rt.stamp(LIGHT_ATLAS_KEY, FRAME_RADIAL_CUT, px, py, cfg);

        // Queue rich crimson-red atmospheric wash for Pass 2
        this.queueWashStamp(
          washFrame,
          px,
          py,
          (radWorld * 0.96 * sx) / RADIAL_BASE_R,
          (radWorld * 0.96 * sy) / RADIAL_BASE_R,
          Math.min(0.65, 0.44 * flicker.intensity),
        );

        // Large red additive halo
        const haloImg = this.acquireGlowSprite(glowIdx++, haloFrame);
        const haloScale = (radWorld * 0.9) / RADIAL_BASE_R;
        haloImg
          .setVisible(true)
          .clearTint()
          .setOrigin(0.5, 0.5)
          .setPosition(pr.x, pr.y)
          .setRotation(0)
          .setScale(haloScale, haloScale)
          .setAlpha(Math.min(0.55, 0.34 * flicker.intensity));

        // Hot burning flare core bloom
        const coreImg = this.acquireGlowSprite(glowIdx++, FRAME_GLOW_HALO);
        const coreScale = (26 * flicker.radiusMult) / RADIAL_BASE_R;
        coreImg
          .setVisible(true)
          .setTint(0xff6b5a)
          .setOrigin(0.5, 0.5)
          .setPosition(pr.x, pr.y)
          .setRotation(0)
          .setScale(coreScale, coreScale)
          .setAlpha(Math.min(0.88, 0.72 * flicker.intensity));
        continue;
      }

      const baseR = pr.isBomblet ? 104 : pr.shellType === 'acid' ? 160 : 150;
      const radWorld = baseR * rainReachMult;
      const customOwner = this.getCustomHeOwner(pr.shellType, pr.owner);
      const washFrame =
        customOwner === 'player'
          ? FRAME_PLAYER_HE_WASH
          : customOwner === 'p2'
            ? FRAME_P2_HE_WASH
            : getShellWashFrame(pr.shellType);
      const haloFrame =
        customOwner === 'player'
          ? FRAME_PLAYER_HE_HALO
          : customOwner === 'p2'
            ? FRAME_P2_HE_HALO
            : getShellHaloFrame(pr.shellType);

      cfg.alpha = pr.isBomblet ? 0.2 : 0.34;
      cfg.scaleX = (radWorld * sx) / RADIAL_BASE_R;
      cfg.scaleY = (radWorld * sy) / RADIAL_BASE_R;
      rt.stamp(LIGHT_ATLAS_KEY, FRAME_RADIAL_CUT, px, py, cfg);

      this.queueWashStamp(
        washFrame,
        px,
        py,
        (radWorld * 0.96 * sx) / RADIAL_BASE_R,
        (radWorld * 0.96 * sy) / RADIAL_BASE_R,
        pr.isBomblet ? 0.14 : 0.22,
      );

      const haloImg = this.acquireGlowSprite(glowIdx++, haloFrame);
      const haloScale = (radWorld * 0.88) / RADIAL_BASE_R;
      haloImg
        .setVisible(true)
        .clearTint()
        .setOrigin(0.5, 0.5)
        .setPosition(pr.x, pr.y)
        .setRotation(0)
        .setScale(haloScale, haloScale)
        .setAlpha(pr.isBomblet ? 0.08 : 0.16);
    }

    // 4b. Planted Burning Flares
    for (let i = 0; i < params.flares.length; i++) {
      const flare = params.flares[i];
      if (flare.roundsLeft <= 0) continue;
      const isFinalRound = flare.roundsLeft === 1;
      const flicker = this.computeFlareFlicker(this.elapsed, flare.phaseOffset, isFinalRound);
      const radWorld = 415 * rainReachMult * flicker.radiusMult;

      // Skip far off-screen flares
      if (
        flare.x + radWorld < viewX ||
        flare.x - radWorld > viewX + viewW ||
        flare.y + radWorld < viewY ||
        flare.y - radWorld > viewY + viewH
      ) {
        continue;
      }

      const fx = (flare.x - viewX) * sx;
      const fy = (flare.y - viewY) * sy;
      const washFrame = getShellWashFrame('flare');
      const haloFrame = getShellHaloFrame('flare');

      cfg.alpha = Math.min(0.95, 0.86 * flicker.intensity);
      cfg.scaleX = (radWorld * sx) / RADIAL_BASE_R;
      cfg.scaleY = (radWorld * sy) / RADIAL_BASE_R;
      rt.stamp(LIGHT_ATLAS_KEY, FRAME_RADIAL_CUT, fx, fy, cfg);

      this.queueWashStamp(
        washFrame,
        fx,
        fy,
        (radWorld * 0.96 * sx) / RADIAL_BASE_R,
        (radWorld * 0.96 * sy) / RADIAL_BASE_R,
        Math.min(0.65, 0.46 * flicker.intensity),
      );

      const haloImg = this.acquireGlowSprite(glowIdx++, haloFrame);
      const haloScale = (radWorld * 0.92) / RADIAL_BASE_R;
      haloImg
        .setVisible(true)
        .clearTint()
        .setOrigin(0.5, 0.5)
        .setPosition(flare.x, flare.y)
        .setRotation(0)
        .setScale(haloScale, haloScale)
        .setAlpha(Math.min(0.55, 0.36 * flicker.intensity));

      const coreImg = this.acquireGlowSprite(glowIdx++, FRAME_GLOW_HALO);
      const coreScale = (28 * flicker.radiusMult) / RADIAL_BASE_R;
      coreImg
        .setVisible(true)
        .setTint(0xff6452)
        .setOrigin(0.5, 0.5)
        .setPosition(flare.x, flare.y - 2)
        .setRotation(0)
        .setScale(coreScale, coreScale)
        .setAlpha(Math.min(0.9, (isFinalRound ? 0.62 : 0.74) * flicker.intensity));
    }

    // 5. Explosion & Muzzle Flash Lights
    for (let i = 0; i < this.flashLights.length; i++) {
      const fl = this.flashLights[i];
      const t = Phaser.Math.Clamp(fl.age / Math.max(0.01, fl.duration), 0, 1);

      let envelope: number;
      let coreEnvelope: number;
      let radWorld: number;

      if (fl.kind === 'explosion') {
        // Organic fire-flicker while the explosion fireball burns
        const flickerWave =
          Math.sin(this.elapsed * 28 + fl.phaseOffset) * 0.04 +
          Math.sin(this.elapsed * 53 + fl.phaseOffset * 1.9) * 0.025;
        const flickerMult = 1 + flickerWave;

        if (t < 0.05) {
          // Instant ignition rise
          envelope = 0.48 + 0.52 * (t / 0.05);
        } else if (t < 0.54) {
          // Sustained bright fireball plateau with subtle fire flicker
          const plateauU = (t - 0.05) / 0.49;
          envelope = Phaser.Math.Clamp((1.0 - 0.2 * plateauU) * flickerMult, 0, 1.04);
        } else {
          // Smooth dissipation as the fireball breaks into glowing embers and smoke
          const fadeU = (t - 0.54) / 0.46;
          envelope = Phaser.Math.Clamp(0.8 * Math.pow(1 - fadeU, 1.35) * flickerMult, 0, 1);
        }

        // White-hot core cools slightly faster than the warm orange surround
        coreEnvelope = Math.pow(Phaser.Math.Clamp(envelope, 0, 1), 1.35);

        // Rapid blast expansion, held wide while burning, then gentle contraction as embers cool
        const radiusFactor =
          t < 0.14
            ? 0.55 + 0.45 * (t / 0.14)
            : t <= 0.58
              ? 1.0
              : 1.0 - 0.28 * ((t - 0.58) / 0.42);
        const blastRainMult = params.acidRainActive ? 0.93 : 1.0;
        radWorld = fl.maxRadius * radiusFactor * (1 + flickerWave * 0.45) * blastRainMult;
      } else {
        // Snappy muzzle flash: fast rise, quick exponential decay
        envelope = t < 0.08 ? t / 0.08 : Math.pow(1 - (t - 0.08) / 0.92, 1.75);
        coreEnvelope = envelope;
        radWorld = fl.maxRadius * (0.45 + 0.55 * Math.min(1, t * 4.5));
      }

      const strength = fl.peakStrength * envelope;
      if (strength <= 0.01) continue;

      // Skip off-screen flash lights to keep GPU stamping lean
      if (
        fl.x + radWorld < viewX ||
        fl.x - radWorld > viewX + viewW ||
        fl.y + radWorld < viewY ||
        fl.y - radWorld > viewY + viewH
      ) {
        continue;
      }

      const fx = (fl.x - viewX) * sx;
      const fy = (fl.y - viewY) * sy;

      cfg.alpha = Math.min(1, strength * (fl.kind === 'explosion' ? 1.12 : 1.05));
      cfg.scaleX = (radWorld * sx) / RADIAL_BASE_R;
      cfg.scaleY = (radWorld * sy) / RADIAL_BASE_R;
      rt.stamp(LIGHT_ATLAS_KEY, FRAME_RADIAL_CUT, fx, fy, cfg);

      const customOwner = this.getCustomHeOwner(fl.shellType, fl.owner);
      const outerWashFrame =
        customOwner === 'player'
          ? FRAME_PLAYER_HE_WASH
          : customOwner === 'p2'
            ? FRAME_P2_HE_WASH
            : getShellWashFrame(fl.shellType);
      const outerFrame =
        customOwner === 'player'
          ? FRAME_PLAYER_HE_HALO
          : customOwner === 'p2'
            ? FRAME_P2_HE_HALO
            : getShellHaloFrame(fl.shellType);

      // Warm atmospheric firelight wash queued into Pass 2 (zero extra draw passes)
      if (fl.kind === 'explosion') {
        this.queueWashStamp(
          outerWashFrame,
          fx,
          fy,
          (radWorld * 0.98 * sx) / RADIAL_BASE_R,
          (radWorld * 0.98 * sy) / RADIAL_BASE_R,
          Math.min(0.42, 0.34 * strength),
        );
      }

      const outerImg = this.acquireGlowSprite(glowIdx++, outerFrame);
      const outerScale = (radWorld * (fl.kind === 'explosion' ? 0.88 : 0.82)) / RADIAL_BASE_R;
      outerImg
        .setVisible(true)
        .clearTint()
        .setOrigin(0.5, 0.5)
        .setPosition(fl.x, fl.y)
        .setRotation(0)
        .setScale(outerScale, outerScale)
        .setAlpha(Math.min(0.6, (fl.kind === 'explosion' ? 0.46 : 0.52) * strength));

      const coreStrength = fl.peakStrength * coreEnvelope;
      const coreImg = this.acquireGlowSprite(glowIdx++, FRAME_GLOW_HALO);
      const coreScale = (radWorld * (fl.kind === 'explosion' ? 0.36 : 0.34)) / RADIAL_BASE_R;
      coreImg
        .setVisible(true)
        .clearTint()
        .setOrigin(0.5, 0.5)
        .setPosition(fl.x, fl.y)
        .setRotation(0)
        .setScale(coreScale, coreScale)
        .setAlpha(Math.min(0.75, (fl.kind === 'explosion' ? 0.62 : 0.65) * coreStrength));
    }

    // === PASS 2: ALL NORMAL WASH STAMPS (single WebGL texture + single NORMAL blend batch) ===
    if (this.washQueueLen > 0) {
      cfg.blendMode = Phaser.BlendModes.NORMAL;
      cfg.originX = 0.5;
      cfg.originY = 0.5;
      cfg.rotation = 0;
      for (let i = 0; i < this.washQueueLen; i++) {
        const w = this.washQueue[i];
        cfg.alpha = w.alpha;
        cfg.scaleX = w.scaleX;
        cfg.scaleY = w.scaleY;
        rt.stamp(LIGHT_ATLAS_KEY, w.frame, w.x, w.y, cfg);
      }
    }

    // Hide any unused pooled additive glow sprites
    for (let i = glowIdx; i < this.glowPool.length; i++) {
      this.glowPool[i].setVisible(false);
    }

    // Flush GPU RenderTexture commands
    rt.render();

    // 6. Rich, saturated night-lit shell overlays rendered above darkness & glow
    this.syncShellHighlights(activeProjs);
  }

  private syncShellHighlights(activeProjs: ProjectileState[]): void {
    for (let i = 0; i < activeProjs.length; i++) {
      const pr = activeProjs[i];
      const customOwner = this.getCustomHeOwner(pr.shellType, pr.owner);
      const texKey = this.ensureShellHighlightTexture(pr.shellType, customOwner);
      if (!texKey) continue;

      let img = this.shellHighlights[i];
      if (!img) {
        img = this.scene.add
          .image(pr.x, pr.y, texKey)
          .setDepth(53.6)
          .setBlendMode(Phaser.BlendModes.NORMAL);
        this.shellHighlights[i] = img;
      } else if (img.texture.key !== texKey) {
        img.setTexture(texKey);
      }

      const angle = Math.atan2(pr.vy, pr.vx);
      img
        .setVisible(true)
        .setPosition(pr.x, pr.y)
        .setRotation(angle)
        .setScale(pr.sprite.scaleX, pr.sprite.scaleY)
        .setAlpha(pr.isBomblet ? 0.94 : 0.96);
      if (pr.isBomblet) {
        img.setTint(0xffcc88);
      } else {
        img.clearTint();
      }
    }

    for (let i = activeProjs.length; i < this.shellHighlights.length; i++) {
      this.shellHighlights[i].setVisible(false);
    }
  }

  private ensureShellHighlightTexture(
    shellType: ShellType,
    customOwner: 'player' | 'p2' | null = null,
  ): string | null {
    const outKey =
      customOwner === 'player'
        ? PLAYER_HE_HIGHLIGHT_KEY
        : customOwner === 'p2'
          ? P2_HE_HIGHLIGHT_KEY
          : getShellHighlightTexKey(shellType);
    if (this.scene.textures.exists(outKey)) {
      return outKey;
    }

    const srcKey =
      customOwner === 'player' && this.scene.textures.exists('shell-he-custom')
        ? 'shell-he-custom'
        : customOwner === 'p2' && this.scene.textures.exists('shell-he-custom-p2')
          ? 'shell-he-custom-p2'
          : getShellSourceTexKey(shellType);
    const useCustomHe = customOwner !== null;
    if (!this.scene.textures.exists(srcKey)) {
      return null;
    }

    const srcTex = this.scene.textures.get(srcKey);
    const srcImg = srcTex.getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined;
    if (!srcImg) return null;

    const w = srcImg.width || 256;
    const h = srcImg.height || 128;
    const canvasTex = this.scene.textures.createCanvas(outKey, w, h);
    if (!canvasTex) return null;

    const ctx = canvasTex.getContext();
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(srcImg, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    for (let y = 0; y < h; y++) {
      const ny = y / h;
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const a = data[idx + 3];
        if (a < 24) {
          data[idx + 3] = 0;
          continue;
        }

        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const nx = x / w;
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const chroma = (maxC - minC) / 255;

        // Default night-shaded metallic body: preserves dark vector outlines and rich hull tones
        let brightnessMult = lum < 0.16 ? 0.85 : 0.88;
        let satBoost = 1.08;
        let specLift = 0;

        if (shellType === 'he') {
          // Vivid golden-amber warhead band (or custom HE shell hue) at nx ~0.62..0.78
          const isHeNoseBand = useCustomHe
            ? nx >= 0.62 && nx <= 0.8 && (chroma > 0.2 || lum > 0.52)
            : nx >= 0.62 && nx <= 0.78 && r > 140 && g > 75 && r > b * 1.8;
          if (isHeNoseBand) {
            brightnessMult = 1.2;
            satBoost = 1.3;
            specLift = ny < 0.46 ? 0.14 : 0.04;
          } else if (nx >= 0.12 && nx <= 0.24 && r > 105 && g > 68 && r > b * 1.35) {
            // Warm gleaming copper driving band
            brightnessMult = 1.1;
            satBoost = 1.2;
            specLift = lum > 0.5 ? 0.1 : 0.02;
          } else if ((ny < 0.44 && lum > 0.34) || (nx > 0.74 && ny < 0.54 && lum > 0.28)) {
            // Crisp upper metallic casing & ogive nose cone specular
            brightnessMult = 1.1;
            satBoost = 1.05;
            specLift = 0.14;
          }
        } else if (shellType === 'scatter') {
          // Vivid glowing ember-orange warhead payload band at nx ~0.60..0.76
          if (nx >= 0.6 && nx <= 0.76 && r > 145 && g > 42 && r > b * 2.2) {
            brightnessMult = 1.22;
            satBoost = 1.3;
            specLift = lum > 0.55 ? 0.14 : 0.04;
          } else if (r > 95 && r > b * 1.65 && g < r * 0.65) {
            // Weathered burnt-rust segmented canister panels
            brightnessMult = 1.06;
            satBoost = 1.2;
            specLift = ny < 0.42 && lum > 0.38 ? 0.1 : 0;
          } else if ((nx > 0.72 && ny < 0.52 && lum > 0.26) || (ny < 0.42 && lum > 0.34)) {
            // Crisp dark-steel nose cone & machined locking ring specular
            brightnessMult = 1.08;
            satBoost = 1.04;
            specLift = 0.14;
          }
        } else if (shellType === 'ap') {
          // Vivid electric-blue cyan accelerator collar & tail fin trim (nx ~0.04..0.40)
          if (b > 105 && g > 95 && b > r * 1.35) {
            brightnessMult = 1.24;
            satBoost = 1.34;
            specLift = lum > 0.65 ? 0.14 : 0.04;
          } else if (nx > 0.62 && lum > 0.32) {
            // Sharp brushed tungsten-steel needle penetrator tip
            brightnessMult = 1.12;
            satBoost = 1.04;
            specLift = ny < 0.5 ? 0.2 : 0.08;
          } else if (ny < 0.44 && lum > 0.34) {
            // Crisp upper sabot body metallic highlight
            brightnessMult = 1.06;
            satBoost = 1.04;
            specLift = 0.12;
          }
        } else if (shellType === 'flare') {
          // Vivid burning crimson-red magnesium ignition tip (nx >= 0.84) & red hazard stripes
          if (nx >= 0.84 && r > 115 && r > g * 1.5) {
            brightnessMult = 1.26;
            satBoost = 1.32;
            specLift = lum > 0.55 ? 0.18 : 0.06;
          } else if (r > 95 && r > g * 1.55 && r > b * 1.55) {
            brightnessMult = 1.16;
            satBoost = 1.28;
            specLift = 0.04;
          } else if (ny < 0.44 && lum > 0.32) {
            // Ribbed dark gunmetal canister highlight
            brightnessMult = 1.08;
            satBoost = 1.04;
            specLift = 0.14;
          }
        } else {
          // Acid: glowing pressurized acid-green sight-glass chamber & nose vents + crisp yellow hazard collar
          if (g > 110 && g > r * 1.05 && g > b * 1.5) {
            brightnessMult = 1.18;
            satBoost = 1.32;
            specLift = lum > 0.68 && chroma < 0.42 ? 0.12 : 0.02;
          } else if (r > 130 && g > 105 && b < 75) {
            // Crisp yellow-black hazard stripe collar
            brightnessMult = 1.08;
            satBoost = 1.2;
            specLift = lum > 0.65 ? 0.08 : 0;
          } else if (ny < 0.42 && lum > 0.34) {
            // Riveted gunmetal & brass cage specular
            brightnessMult = 1.06;
            satBoost = 1.05;
            specLift = 0.12;
          }
        }

        let nr = r * brightnessMult;
        let ng = g * brightnessMult;
        let nb = b * brightnessMult;

        // Boost chroma around pixel luminance so core hues stay vivid in the dark
        const nLum = 0.299 * nr + 0.587 * ng + 0.114 * nb;
        nr = nLum + (nr - nLum) * satBoost;
        ng = nLum + (ng - nLum) * satBoost;
        nb = nLum + (nb - nLum) * satBoost;

        if (specLift > 0) {
          nr = nr * (1 - specLift) + 255 * specLift;
          ng = ng * (1 - specLift) + 255 * specLift;
          nb = nb * (1 - specLift) + 255 * specLift;
        }

        data[idx] = Phaser.Math.Clamp(Math.round(nr), 0, 255);
        data[idx + 1] = Phaser.Math.Clamp(Math.round(ng), 0, 255);
        data[idx + 2] = Phaser.Math.Clamp(Math.round(nb), 0, 255);
        data[idx + 3] = a;
      }
    }

    ctx.putImageData(imgData, 0, 0);
    canvasTex.refresh();
    return outKey;
  }

  private stampTankPovPerception(
    rt: Phaser.GameObjects.RenderTexture,
    cx: number,
    cy: number,
    sx: number,
    sy: number,
    weight: number,
    rainReachMult: number,
  ): void {
    // Dim, localized spatial perception (~198px clear, tighter in acid rain)
    const radiusWorld = 198 * rainReachMult;
    const scaleX = (radiusWorld * sx) / RADIAL_BASE_R;
    const scaleY = (radiusWorld * sy) / RADIAL_BASE_R;
    const peakCutout = (rainReachMult < 1 ? 0.48 : 0.54) * weight;

    const cfg = this.stampCfg;
    cfg.originX = 0.5;
    cfg.originY = 0.5;
    cfg.rotation = 0;
    cfg.scaleX = scaleX;
    cfg.scaleY = scaleY;
    cfg.alpha = peakCutout;
    cfg.blendMode = Phaser.BlendModes.ERASE;
    rt.stamp(LIGHT_ATLAS_KEY, FRAME_POV_CUT, cx, cy, cfg);

    // Queue cool muted blue-slate perception wash for Pass 2
    this.queueWashStamp(
      FRAME_POV_TINT,
      cx,
      cy,
      scaleX,
      scaleY,
      (rainReachMult < 1 ? 0.24 : 0.28) * weight,
    );
  }

  public getDebugState(): NightLightingDebugState {
    let activeLightsCount = 0;
    let flickeringLightsCount = 0;
    let destroyedLightsCount = 0;
    for (const l of this.scenarioLights) {
      if (l.status === 'active') activeLightsCount += 1;
      else if (l.status === 'flickering') flickeringLightsCount += 1;
      else destroyedLightsCount += 1;
    }

    const flaresDebug: FlareDebugState[] = this.lastFlaresRef.map((f) => ({
      id: f.id,
      x: Math.round(f.x),
      y: Math.round(f.y),
      roundsLeft: f.roundsLeft,
      grounded: f.grounded,
    }));

    return {
      enabled: this.enabled,
      ambientDarkness: Number((this.enabled ? this.ambientAlpha : 0).toFixed(3)),
      acidRainDarker: this.lastAcidRainDarker,
      totalLightsCount: this.scenarioLights.length,
      activeLightsCount,
      flickeringLightsCount,
      destroyedLightsCount,
      shellLightsCount: this.enabled ? this.lastShellLightsCount : 0,
      explosionLightsCount: this.enabled ? this.flashLights.length : 0,
      flaresCount: flaresDebug.length,
      flares: flaresDebug,
      povLightActive: this.enabled && (this.playerPovWeight > 0.05 || this.enemyPovWeight > 0.05),
      povLightOwner: this.enabled ? this.lastPovOwner : 'none',
      lights: this.scenarioLights.map((l) => ({
        id: l.id,
        kind: l.kind,
        x: l.x,
        y: l.y,
        status: l.status,
      })),
    };
  }
}
