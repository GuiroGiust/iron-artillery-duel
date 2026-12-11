import Phaser from 'phaser';
import { DestructibleTerrain, TowerSpec, TunnelSpec, WORLD_H, WORLD_W } from './terrain';
import {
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
  x: number;
  y: number;
  maxRadius: number;
  shellType: ShellType;
  age: number;
  duration: number;
  peakStrength: number;
}

export interface NightRenderParams {
  screen: ScreenState;
  phase: TurnPhase;
  activePlayer: 'player' | 'enemy';
  player: TankState;
  enemy: TankState;
  projectiles: ProjectileState[];
  acidRainActive: boolean;
  onSpark?: (x: number, y: number, kind: 'tower' | 'tunnel') => void;
}

const LIGHT_TEX_W = 480;
const LIGHT_TEX_H = 270;

const STAMP_CONE_CUT = 'night-stamp-cone-cut';
const STAMP_CONE_BEAM = 'night-stamp-cone-beam';
const STAMP_RADIAL_CUT = 'night-stamp-radial-cut';
const STAMP_POV_CUT = 'night-stamp-pov-cut';
const STAMP_POV_TINT = 'night-stamp-pov-tint';
const STAMP_GLOW_HALO = 'night-stamp-glow-halo';
const STAMP_BULB_BLOOM = 'night-stamp-bulb-bloom';

const SHELL_TYPES: ShellType[] = ['he', 'scatter', 'ap', 'acid'];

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
    case 'he':
    default:
      return { r: 246, g: 185, b: 78 };
  }
}

function getShellSpotlightColor(shellType: ShellType): { r: number; g: number; b: number } {
  // Subtle, low-saturation shell-colored pool: carries each shell type's unmistakable hue
  // (amber HE, ember Scatter, cyan AP, toxic green Acid) without washing out night contrast.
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

function getShellWashStampKey(shellType: ShellType): string {
  return `night-stamp-shell-wash-${shellType}`;
}

function getShellHaloStampKey(shellType: ShellType): string {
  return `night-stamp-shell-halo-${shellType}`;
}

function getShellSourceTexKey(shellType: ShellType): string {
  switch (shellType) {
    case 'ap':
      return 'shell-ap';
    case 'acid':
      return 'shell-acid';
    case 'scatter':
      return 'shell-scatter';
    case 'he':
    default:
      return 'shell-he';
  }
}

function getShellHighlightTexKey(shellType: ShellType): string {
  return `night-shell-highlight-${shellType}`;
}

export class NightLightingSystem {
  private scene: Phaser.Scene;
  private enabled = false;
  private darknessRT!: Phaser.GameObjects.RenderTexture;
  private fixtureGfx!: Phaser.GameObjects.Graphics;
  private glowPool: Phaser.GameObjects.Image[] = [];
  private shellHighlights: Phaser.GameObjects.Image[] = [];

  private scenarioLights: ScenarioLight[] = [];
  private flashLights: DynamicFlashLight[] = [];
  private ambientAlpha = CLEAR_NIGHT_ALPHA;
  private elapsed = 0;
  private playerPovWeight = 1;
  private enemyPovWeight = 0;
  private lastShellLightsCount = 0;
  private lastPovOwner: 'player' | 'enemy' | 'both' | 'none' = 'none';
  private lastAcidRainDarker = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.ensureStampTextures();
    this.initDisplayObjects();
  }

  private ensureStampTextures(): void {
    // 1. Feathered 5-layer spotlight cone cutout (baked once, reused for all tower/tunnel lights)
    if (!this.scene.textures.exists(STAMP_CONE_CUT)) {
      const tex = this.scene.textures.createCanvas(STAMP_CONE_CUT, CONE_STAMP_SIZE, CONE_STAMP_SIZE);
      if (tex) {
        const ctx = tex.getContext();
        const cx = CONE_STAMP_SIZE * 0.5;
        const baseHalfAngle = Math.atan2(CONE_BASE_HALF_W, CONE_BASE_RADIUS);
        const centerAngle = Math.PI * 0.5;
        ctx.clearRect(0, 0, CONE_STAMP_SIZE, CONE_STAMP_SIZE);
        const cutLayers: Array<{ angleMult: number; weight: number }> = [
          { angleMult: 0.58, weight: 0.39 },
          { angleMult: 0.76, weight: 0.3 },
          { angleMult: 0.94, weight: 0.21 },
          { angleMult: 1.12, weight: 0.13 },
          { angleMult: 1.3, weight: 0.065 },
        ];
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
        tex.refresh();
      }
    }

    // 2. Volumetric warm sodium-amber cone beam (baked once for world-space ADD sprites)
    if (!this.scene.textures.exists(STAMP_CONE_BEAM)) {
      const tex = this.scene.textures.createCanvas(STAMP_CONE_BEAM, CONE_STAMP_SIZE, CONE_STAMP_SIZE);
      if (tex) {
        const ctx = tex.getContext();
        const cx = CONE_STAMP_SIZE * 0.5;
        const baseHalfAngle = Math.atan2(CONE_BASE_HALF_W, CONE_BASE_RADIUS);
        const centerAngle = Math.PI * 0.5;
        ctx.clearRect(0, 0, CONE_STAMP_SIZE, CONE_STAMP_SIZE);
        ctx.globalCompositeOperation = 'lighter';
        const beamLayers: Array<{ angleMult: number; weight: number }> = [
          { angleMult: 0.6, weight: 0.36 },
          { angleMult: 0.8, weight: 0.28 },
          { angleMult: 1.0, weight: 0.2 },
          { angleMult: 1.18, weight: 0.11 },
          { angleMult: 1.32, weight: 0.05 },
        ];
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
        tex.refresh();
      }
    }

    // 3. Smooth radial cutout stamp (for bulb halos, tunnel pools, shell lights, explosion flashes)
    if (!this.scene.textures.exists(STAMP_RADIAL_CUT)) {
      const tex = this.scene.textures.createCanvas(STAMP_RADIAL_CUT, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);
      if (tex) {
        const ctx = tex.getContext();
        const c = RADIAL_STAMP_SIZE * 0.5;
        ctx.clearRect(0, 0, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);
        const grad = ctx.createRadialGradient(c, c, 0, c, c, RADIAL_BASE_R);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.45, 'rgba(255,255,255,0.68)');
        grad.addColorStop(0.8, 'rgba(255,255,255,0.22)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(c, c, RADIAL_BASE_R, 0, Math.PI * 2);
        ctx.fill();
        tex.refresh();
      }
    }

    // 4. Tank POV radial cutout stamp
    if (!this.scene.textures.exists(STAMP_POV_CUT)) {
      const tex = this.scene.textures.createCanvas(STAMP_POV_CUT, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);
      if (tex) {
        const ctx = tex.getContext();
        const c = RADIAL_STAMP_SIZE * 0.5;
        ctx.clearRect(0, 0, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);
        const grad = ctx.createRadialGradient(c, c, RADIAL_BASE_R * 0.08, c, c, RADIAL_BASE_R);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.42, 'rgba(255,255,255,0.56)');
        grad.addColorStop(0.78, 'rgba(255,255,255,0.16)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(c, c, RADIAL_BASE_R, 0, Math.PI * 2);
        ctx.fill();
        tex.refresh();
      }
    }

    // 5. Tank POV cool muted blue-slate perception wash stamp
    if (!this.scene.textures.exists(STAMP_POV_TINT)) {
      const tex = this.scene.textures.createCanvas(STAMP_POV_TINT, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);
      if (tex) {
        const ctx = tex.getContext();
        const c = RADIAL_STAMP_SIZE * 0.5;
        ctx.clearRect(0, 0, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);
        const grad = ctx.createRadialGradient(c, c, RADIAL_BASE_R * 0.06, c, c, RADIAL_BASE_R);
        grad.addColorStop(0, 'rgba(36, 72, 118, 1)');
        grad.addColorStop(0.5, 'rgba(28, 56, 94, 0.62)');
        grad.addColorStop(0.85, 'rgba(20, 40, 70, 0.18)');
        grad.addColorStop(1, 'rgba(20, 40, 70, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(c, c, RADIAL_BASE_R, 0, Math.PI * 2);
        ctx.fill();
        tex.refresh();
      }
    }

    // 6. White radial glow halo stamp (for hot explosion cores)
    if (!this.scene.textures.exists(STAMP_GLOW_HALO)) {
      const tex = this.scene.textures.createCanvas(STAMP_GLOW_HALO, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);
      if (tex) {
        const ctx = tex.getContext();
        const c = RADIAL_STAMP_SIZE * 0.5;
        ctx.clearRect(0, 0, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);
        const grad = ctx.createRadialGradient(c, c, 0, c, c, RADIAL_BASE_R);
        grad.addColorStop(0, 'rgba(255,248,224,1)');
        grad.addColorStop(0.5, 'rgba(255,244,210,0.36)');
        grad.addColorStop(1, 'rgba(255,244,210,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(c, c, RADIAL_BASE_R, 0, Math.PI * 2);
        ctx.fill();
        tex.refresh();
      }
    }

    // 7. Warm sodium-amber bulb bloom stamp (pre-baked color so Phaser.CANVAS renders true tint)
    if (!this.scene.textures.exists(STAMP_BULB_BLOOM)) {
      const tex = this.scene.textures.createCanvas(STAMP_BULB_BLOOM, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);
      if (tex) {
        const ctx = tex.getContext();
        const c = RADIAL_STAMP_SIZE * 0.5;
        ctx.clearRect(0, 0, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);
        const grad = ctx.createRadialGradient(c, c, 0, c, c, RADIAL_BASE_R);
        grad.addColorStop(0, 'rgba(255,224,155,1)');
        grad.addColorStop(0.5, 'rgba(255,214,132,0.36)');
        grad.addColorStop(1, 'rgba(255,214,132,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(c, c, RADIAL_BASE_R, 0, Math.PI * 2);
        ctx.fill();
        tex.refresh();
      }
    }

    // 8. Per-shell subtle atmospheric wash & gentle colored glow halo stamps
    //    (pre-baked per ShellType so Phaser.CANVAS & WebGL both render true shell-tinted spotlights)
    for (const st of SHELL_TYPES) {
      const washKey = getShellWashStampKey(st);
      if (!this.scene.textures.exists(washKey)) {
        const tex = this.scene.textures.createCanvas(washKey, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);
        if (tex) {
          const col = getShellSpotlightColor(st);
          const ctx = tex.getContext();
          const c = RADIAL_STAMP_SIZE * 0.5;
          ctx.clearRect(0, 0, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);
          const grad = ctx.createRadialGradient(c, c, RADIAL_BASE_R * 0.06, c, c, RADIAL_BASE_R);
          grad.addColorStop(0, `rgba(${col.r},${col.g},${col.b},1)`);
          grad.addColorStop(0.45, `rgba(${col.r},${col.g},${col.b},0.62)`);
          grad.addColorStop(0.8, `rgba(${col.r},${col.g},${col.b},0.2)`);
          grad.addColorStop(1, `rgba(${col.r},${col.g},${col.b},0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(c, c, RADIAL_BASE_R, 0, Math.PI * 2);
          ctx.fill();
          tex.refresh();
        }
      }

      const haloKey = getShellHaloStampKey(st);
      if (!this.scene.textures.exists(haloKey)) {
        const tex = this.scene.textures.createCanvas(haloKey, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);
        if (tex) {
          const col = getShellSpotlightColor(st);
          const ctx = tex.getContext();
          const c = RADIAL_STAMP_SIZE * 0.5;
          ctx.clearRect(0, 0, RADIAL_STAMP_SIZE, RADIAL_STAMP_SIZE);
          const grad = ctx.createRadialGradient(c, c, 0, c, c, RADIAL_BASE_R);
          grad.addColorStop(0, `rgba(${col.r},${col.g},${col.b},1)`);
          grad.addColorStop(0.5, `rgba(${col.r},${col.g},${col.b},0.38)`);
          grad.addColorStop(1, `rgba(${col.r},${col.g},${col.b},0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(c, c, RADIAL_BASE_R, 0, Math.PI * 2);
          ctx.fill();
          tex.refresh();
        }
      }
    }
  }

  private initDisplayObjects(): void {
    this.fixtureGfx = this.scene.add.graphics().setDepth(12.5).setVisible(false);

    this.darknessRT = this.scene.add
      .renderTexture(0, 0, LIGHT_TEX_W, LIGHT_TEX_H)
      .setOrigin(0, 0)
      .setDepth(52)
      .setVisible(false);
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
      for (const h of this.shellHighlights) {
        h.setVisible(false);
      }
    } else {
      this.redrawFixtures();
    }
  }

  private hideAllGlows(): void {
    for (const g of this.glowPool) {
      g.setVisible(false);
    }
  }

  private acquireGlowSprite(index: number, texKey: string): Phaser.GameObjects.Image {
    let img = this.glowPool[index];
    if (!img) {
      img = this.scene.add
        .image(0, 0, texKey)
        .setDepth(53)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.glowPool[index] = img;
    } else if (img.texture.key !== texKey) {
      img.setTexture(texKey);
    }
    return img;
  }

  public clearDynamicLights(): void {
    this.flashLights = [];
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
      const rightGroundY = terrain.findSurfaceBelow(Math.min(WORLD_W - 20, rightX + 42), mountY + 12);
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

  public spawnExplosionLight(
    x: number,
    y: number,
    shellType: ShellType,
    isBomblet = false,
    scaleMult = 1.0,
  ): void {
    const baseRadius = isBomblet ? 250 : shellType === 'he' ? 410 : shellType === 'acid' ? 350 : 340;
    const duration = isBomblet ? 0.45 : shellType === 'he' ? 0.72 : 0.58;
    this.flashLights.push({
      x,
      y,
      maxRadius: baseRadius * scaleMult,
      shellType,
      age: 0,
      duration,
      peakStrength: Math.min(1.0, 0.96 * scaleMult),
    });
  }

  public spawnMuzzleLight(x: number, y: number, shellType: ShellType): void {
    this.flashLights.push({
      x,
      y,
      maxRadius: 215,
      shellType,
      age: 0,
      duration: 0.24,
      peakStrength: 0.88,
    });
  }

  public stepTimers(
    dt: number,
    onSpark?: (x: number, y: number, kind: 'tower' | 'tunnel') => void,
  ): void {
    this.elapsed += dt;

    let fixtureChanged = false;
    for (const light of this.scenarioLights) {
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
    this.lastAcidRainDarker = this.enabled && params.acidRainActive;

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

    const activeProjs = params.projectiles.filter((p) => p.active);
    this.lastShellLightsCount = activeProjs.length;

    if (!this.enabled) {
      this.darknessRT.setVisible(false);
      this.fixtureGfx.setVisible(false);
      this.hideAllGlows();
      for (const h of this.shellHighlights) {
        h.setVisible(false);
      }
      return;
    }

    this.darknessRT.setVisible(true);
    this.fixtureGfx.setVisible(true);

    // Compute exact CURRENT-frame camera world bounds directly from scrollX/scrollY/zoom
    // (cam.worldView is only updated in cam.preRender() AFTER scene.update(), so reading it
    // here caused 1-frame lag and exposed bright strips along the top/left edges during fast pans).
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

    const sx = LIGHT_TEX_W / viewW;
    const sy = LIGHT_TEX_H / viewH;
    const toX = (wx: number) => (wx - viewX) * sx;
    const toY = (wy: number) => (wy - viewY) * sy;

    const rt = this.darknessRT;
    let glowIdx = 0;

    // 1. Fill ambient night darkness on GPU RenderTexture
    rt.clear();
    rt.fill(params.acidRainActive ? ACID_RAIN_NIGHT_RGB : CLEAR_NIGHT_RGB, this.ambientAlpha);

    // Acid rain slightly dampens light reach for heavier storm atmosphere
    const rainReachMult = params.acidRainActive ? 0.88 : 1.0;

    // 2. Active Tank POV Perception (dim, cold slate-blue spatial awareness drawn BEFORE real spotlights
    //    so warm tower/tunnel spotlights always shine over and dominate the POV perception)
    if (this.playerPovWeight > 0.02 && params.player.hp > 0) {
      this.stampTankPovPerception(
        rt,
        toX(params.player.x),
        toY(params.player.y - 24),
        sx,
        sy,
        this.playerPovWeight,
        rainReachMult,
      );
    }
    if (this.enemyPovWeight > 0.02 && params.enemy.hp > 0) {
      this.stampTankPovPerception(
        rt,
        toX(params.enemy.x),
        toY(params.enemy.y - 24),
        sx,
        sy,
        this.enemyPovWeight,
        rainReachMult,
      );
    }

    // 3. Scenario downward light cones (towers & tunnels) — pre-baked 5-layer feathered radial falloff
    for (const light of this.scenarioLights) {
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

      const lx = toX(light.x);
      const ly = toY(light.y);
      const botCx = toX(botWorldX);
      const botY = toY(botWorldY);
      const halfSpreadTex = halfSpreadWorld * sx;
      const coneRadiusTex = Math.hypot(botCx - lx, botY - ly);
      const centerAngleTex = Math.atan2(botY - ly, botCx - lx);

      const inten = light.intensity;
      const peakCut = (light.kind === 'tunnel' ? 0.88 : 0.84) * inten;

      // A. Single GPU stamp of pre-baked 5-layer feathered cone cutout
      rt.stamp(STAMP_CONE_CUT, undefined, lx, ly, {
        alpha: peakCut,
        originX: 0.5,
        originY: 0,
        rotation: centerAngleTex - Math.PI * 0.5,
        scaleX: halfSpreadTex / CONE_BASE_HALF_W,
        scaleY: coneRadiusTex / CONE_BASE_RADIUS,
        blendMode: Phaser.BlendModes.ERASE,
      });

      // B. Soft radial bulb halo right around the lamp fixture
      const bulbR = light.kind === 'tunnel' ? 46 : 42;
      rt.stamp(STAMP_RADIAL_CUT, undefined, lx, ly, {
        alpha: Math.min(1, 0.9 * inten),
        scaleX: (bulbR * sx) / RADIAL_BASE_R,
        scaleY: (bulbR * sy) / RADIAL_BASE_R,
        blendMode: Phaser.BlendModes.ERASE,
      });

      // C. Properly-scaled elliptical floor pool for tunnel lamps only
      if (light.kind === 'tunnel') {
        const poolRWorld = halfSpreadWorld * 0.88;
        const poolY = toY(botWorldY - 8);
        rt.stamp(STAMP_RADIAL_CUT, undefined, botCx, poolY, {
          alpha: 0.46 * inten,
          scaleX: (poolRWorld * sx) / RADIAL_BASE_R,
          scaleY: (poolRWorld * 0.4 * sy) / RADIAL_BASE_R,
          blendMode: Phaser.BlendModes.ERASE,
        });
      }

      // D. Volumetric warm sodium-amber cone beam as world-space additive sprite
      const coneRadiusWorld = Math.hypot(tiltWorld, lenWorld);
      const centerAngleWorld = Math.atan2(lenWorld, tiltWorld);
      const beamAlpha = (light.kind === 'tunnel' ? 0.15 : 0.16) * inten;
      const beamImg = this.acquireGlowSprite(glowIdx++, STAMP_CONE_BEAM);
      beamImg
        .setVisible(true)
        .clearTint()
        .setOrigin(0.5, 0)
        .setPosition(light.x, light.y)
        .setRotation(centerAngleWorld - Math.PI * 0.5)
        .setScale(halfSpreadWorld / CONE_BASE_HALF_W, coneRadiusWorld / CONE_BASE_RADIUS)
        .setAlpha(beamAlpha);

      // Warm bulb bloom
      const bloomImg = this.acquireGlowSprite(glowIdx++, STAMP_BULB_BLOOM);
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

    // 4. Flying Shell Moving Lights (subtle, low-saturation shell-tinted ambient pool + gentle colored halo)
    for (const pr of activeProjs) {
      const px = toX(pr.x);
      const py = toY(pr.y);
      const baseR = pr.isBomblet ? 104 : pr.shellType === 'acid' ? 160 : 150;
      const radWorld = baseR * rainReachMult;
      const washKey = getShellWashStampKey(pr.shellType);
      const haloKey = getShellHaloStampKey(pr.shellType);

      // Soft ambient darkness cutout (reveals nearby silhouettes without flattening night contrast)
      rt.stamp(STAMP_RADIAL_CUT, undefined, px, py, {
        alpha: pr.isBomblet ? 0.2 : 0.34,
        scaleX: (radWorld * sx) / RADIAL_BASE_R,
        scaleY: (radWorld * sy) / RADIAL_BASE_R,
        blendMode: Phaser.BlendModes.ERASE,
      });

      // Subtle shell-colored atmospheric wash inside the darkness layer (tints the revealed pool
      // to match the shell's type without adding harsh brightness or washing out contrast)
      rt.stamp(washKey, undefined, px, py, {
        alpha: pr.isBomblet ? 0.14 : 0.22,
        scaleX: (radWorld * 0.96 * sx) / RADIAL_BASE_R,
        scaleY: (radWorld * 0.96 * sy) / RADIAL_BASE_R,
        blendMode: Phaser.BlendModes.NORMAL,
      });

      // Gentle shell-tinted additive halo (restrained alpha prevents scatter bomblet blow-out)
      const haloImg = this.acquireGlowSprite(glowIdx++, haloKey);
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

    // 5. Explosion & Muzzle Flash Lights
    for (const fl of this.flashLights) {
      const t = Phaser.Math.Clamp(fl.age / Math.max(0.01, fl.duration), 0, 1);
      // Fast rise, smooth exponential fade
      const envelope = t < 0.08 ? t / 0.08 : Math.pow(1 - (t - 0.08) / 0.92, 1.75);
      const strength = fl.peakStrength * envelope;
      if (strength <= 0.01) continue;

      const fx = toX(fl.x);
      const fy = toY(fl.y);
      const radWorld = fl.maxRadius * (0.45 + 0.55 * Math.min(1, t * 4.5));

      rt.stamp(STAMP_RADIAL_CUT, undefined, fx, fy, {
        alpha: Math.min(1, strength * 1.05),
        scaleX: (radWorld * sx) / RADIAL_BASE_R,
        scaleY: (radWorld * sy) / RADIAL_BASE_R,
        blendMode: Phaser.BlendModes.ERASE,
      });

      const outerKey = getShellHaloStampKey(fl.shellType);
      const outerImg = this.acquireGlowSprite(glowIdx++, outerKey);
      const outerScale = (radWorld * 0.82) / RADIAL_BASE_R;
      outerImg
        .setVisible(true)
        .clearTint()
        .setOrigin(0.5, 0.5)
        .setPosition(fl.x, fl.y)
        .setRotation(0)
        .setScale(outerScale, outerScale)
        .setAlpha(Math.min(1, 0.52 * strength));

      const coreImg = this.acquireGlowSprite(glowIdx++, STAMP_GLOW_HALO);
      const coreScale = (radWorld * 0.34) / RADIAL_BASE_R;
      coreImg
        .setVisible(true)
        .clearTint()
        .setOrigin(0.5, 0.5)
        .setPosition(fl.x, fl.y)
        .setRotation(0)
        .setScale(coreScale, coreScale)
        .setAlpha(Math.min(1, 0.65 * strength));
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
      const texKey = this.ensureShellHighlightTexture(pr.shellType);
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

  private ensureShellHighlightTexture(shellType: ShellType): string | null {
    const outKey = getShellHighlightTexKey(shellType);
    if (this.scene.textures.exists(outKey)) {
      return outKey;
    }

    const srcKey = getShellSourceTexKey(shellType);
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
          // Rich glowing orange-amber nose band
          if (nx >= 0.65 && nx <= 0.85 && r > 155 && g > 70) {
            brightnessMult = 1.12;
            satBoost = 1.24;
            specLift = ny < 0.42 ? 0.12 : 0.03;
          } else if (nx <= 0.18 && r > 115 && g > 85) {
            // Warm gleaming brass base rim
            brightnessMult = 1.06;
            satBoost = 1.16;
            specLift = lum > 0.56 ? 0.12 : 0.02;
          } else if ((ny < 0.4 && lum > 0.36) || (nx > 0.78 && ny < 0.54 && lum > 0.3)) {
            // Crisp upper metallic specular & nose tip gleam
            brightnessMult = 1.08;
            satBoost = 1.04;
            specLift = 0.14;
          }
        } else if (shellType === 'scatter') {
          // Vivid glowing ember-orange energy ring near nose
          if (nx >= 0.49 && nx <= 0.66 && r > 180 && g > 72) {
            brightnessMult = 1.14;
            satBoost = 1.24;
            specLift = lum > 0.68 ? 0.16 : 0.04;
          } else if (r > 105 && r > b * 1.35) {
            // Deep saturated rust-orange segmented hull
            brightnessMult = 1.02;
            satBoost = 1.18;
            specLift = ny < 0.38 && lum > 0.44 ? 0.12 : 0;
          } else if ((nx > 0.76 && ny < 0.52 && lum > 0.26) || (ny < 0.38 && lum > 0.36)) {
            // Crisp nose tip & steel segment highlight
            brightnessMult = 1.06;
            satBoost = 1.04;
            specLift = 0.14;
          }
        } else if (shellType === 'ap') {
          // Vivid electric cyan energy collar & fins (saturated, never washed to ice-white)
          if (b > 120 && g > 120 && b > r * 1.12) {
            brightnessMult = 1.08;
            satBoost = 1.24;
            specLift = lum > 0.76 ? 0.12 : 0.02;
          } else if (nx > 0.64 && lum > 0.36) {
            // Sharp metallic silver needle tip
            brightnessMult = 1.1;
            satBoost = 1.05;
            specLift = ny < 0.48 ? 0.18 : 0.06;
          } else if (ny < 0.42 && lum > 0.4) {
            // Crisp upper barrel metallic ridge
            brightnessMult = 1.04;
            satBoost = 1.04;
            specLift = 0.1;
          }
        } else {
          // Acid: keep rich, saturated toxic neon-green canister & chartreuse tip (no white washout)
          if (g > 135 && g > r * 1.02 && g > b * 1.2) {
            brightnessMult = 1.04;
            satBoost = 1.28;
            // Only preserve tight specular sheen on the glass reflection bar itself
            specLift = lum > 0.78 && chroma < 0.38 ? 0.12 : 0;
          } else if (lum > 0.45 && r > 135 && g > 105) {
            // Rich hazard yellow stripes & brass rim
            brightnessMult = 1.02;
            satBoost = 1.18;
            specLift = lum > 0.7 ? 0.08 : 0;
          } else if (ny < 0.38 && lum > 0.38) {
            // Crisp upper rim highlight
            brightnessMult = 1.04;
            satBoost = 1.06;
            specLift = 0.1;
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

    rt.stamp(STAMP_POV_CUT, undefined, cx, cy, {
      alpha: peakCutout,
      scaleX,
      scaleY,
      blendMode: Phaser.BlendModes.ERASE,
    });

    // Cool muted blue-slate perception wash (drawn into darkness layer, not additive glow,
    // so it cools the warm scrapyard palette without reading as a physical light source)
    const tintAlpha = (rainReachMult < 1 ? 0.24 : 0.28) * weight;
    rt.stamp(STAMP_POV_TINT, undefined, cx, cy, {
      alpha: tintAlpha,
      scaleX,
      scaleY,
      blendMode: Phaser.BlendModes.NORMAL,
    });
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
