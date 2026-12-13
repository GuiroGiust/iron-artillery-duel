import Phaser from 'phaser';
import {
  AiDifficulty,
  ArmoredBlockEntity,
  BarrelObstacle,
  BarrierSegment,
  ContainerBlock,
  MapVariantId,
  ShellType,
  SupportBlock,
} from './types';
import { WEAPONS } from './weapons';

export const WORLD_W = 2048;
export const WORLD_H = 1024;
export const BEDROCK_Y = 946;
export const GRAVITY = 520;
export const MIN_LAUNCH_SPEED = 260;
export const MAX_LAUNCH_SPEED = 1120;

export interface MapVariantInfo {
  id: MapVariantId;
  name: string;
}

export const MAP_VARIANTS: MapVariantInfo[] = [
  { id: 'scrap_canyon', name: 'SCRAP CANYON' },
  { id: 'twin_gantries', name: 'TWIN GANTRIES' },
  { id: 'armored_citadel', name: 'ARMORED CITADEL' },
  { id: 'sunken_depot', name: 'SUNKEN DEPOT' },
];

export function getMapVariantName(id: MapVariantId): string {
  return MAP_VARIANTS.find((v) => v.id === id)?.name ?? 'SCRAP CANYON';
}

export interface TowerSpec {
  x: number;
  width: number;
  baseY: number;
  height: number;
  style: 'bunker' | 'watchtower' | 'smokestack' | 'gantry';
}

export interface ArmoredBlockSpec {
  x: number;
  y: number; // bottom Y (fallback/reference)
  width: number;
  height: number;
  style: 'bunker' | 'shield' | 'cap';
  tier?: number;
  startY?: number;
  onBarrier?: boolean;
}

export interface TunnelSpec {
  x0: number;
  x1: number;
  floorY: number;
  ceilingY: number;
  archRise: number;
  roofTopY: number;
  kind: 'overpass' | 'underground' | 'citadel';
  rampWidth: number;
}

export interface SupportSpec {
  x: number;
  tier?: number;
  width?: number;
  height?: number;
  startY?: number;
}

export interface ContainerSpec {
  x: number;
  tier: number;
  variant: 'rust' | 'slate';
  startY?: number;
}

export interface BarrierSpec {
  x: number;
  width: number;
  baseWidth: number;
  baseY: number;
  topY: number;
  levels?: number;
}

const SPAWN_TUNNEL_CLEARANCE = 58;

const CHUNK_W = 256;
const CHUNK_H = 1024;
const CHUNK_COLS = WORLD_W / CHUNK_W; // 8
const CHUNK_ROWS = WORLD_H / CHUNK_H; // 1

export class DestructibleTerrain {
  private scene: Phaser.Scene;
  private mask: Uint8Array;
  private masterCanvas!: HTMLCanvasElement;
  private masterCtx!: CanvasRenderingContext2D;
  private terrainImageData!: ImageData;
  private terrainPixels!: Uint8ClampedArray;
  private chunkTextures: Phaser.Textures.CanvasTexture[] = [];
  private chunkSprites: Phaser.GameObjects.Image[] = [];
  private tunnelBgGfx?: Phaser.GameObjects.Graphics;
  private initialHeights: Float32Array;
  private towers: TowerSpec[] = [];
  private armoredBlocks: ArmoredBlockSpec[] = [];
  private tunnels: TunnelSpec[] = [];
  private barrier!: BarrierSpec;
  private barrelSpots: { x: number; startY: number }[] = [];
  private supportSpecs: SupportSpec[] = [];
  private containerSpecs: ContainerSpec[] = [];
  private playerSpawnX = 327;
  private enemySpawnX = 1721;
  private variantId: MapVariantId = 'scrap_canyon';
  private seedOffset = 0;
  private tilePixels: Uint8ClampedArray | null = null;
  private tileW = 0;
  private tileH = 0;
  private undergroundCanvas: HTMLCanvasElement | null = null;
  private undergroundPixels: Uint8ClampedArray | null = null;
  private revision = 0;
  private readonly supportOffsets = [-0.72, -0.48, -0.24, 0, 0.24, 0.48, 0.72];
  private readonly supportSamples = new Float64Array(7);

  // Reusable scratch buffers for zero-alloc cratering & tread smoothing
  private scratch2DCap = 0;
  private scratchOldMask = new Uint8Array(0);
  private scratchBufA = new Uint8Array(0);
  private scratchBufB = new Uint8Array(0);
  private scratchAirDist = new Uint8Array(0);
  private scratchCarvedDist = new Uint8Array(0);

  private scratch1DCap = 0;
  private scratchSurfY = new Float32Array(0);
  private scratchOrigSurfY = new Float32Array(0);
  private scratchSmoothBuf = new Float32Array(0);
  private scratchMaxDelta = new Float32Array(0);
  private scratchOrigYInt = new Int32Array(0);
  private scratchColMinY = new Int32Array(0);
  private scratchColMaxY = new Int32Array(0);
  private scratchRefreshMinY = new Int32Array(0);
  private scratchRefreshMaxY = new Int32Array(0);
  private scratchLocked = new Uint8Array(0);
  private scratchHasSurf = new Uint8Array(0);
  private scratchColChanged = new Uint8Array(0);
  private scratchRefreshCol = new Uint8Array(0);

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.mask = new Uint8Array(WORLD_W * WORLD_H);
    this.initialHeights = new Float32Array(WORLD_W);
    this.masterCanvas = document.createElement('canvas');
    this.masterCanvas.width = WORLD_W;
    this.masterCanvas.height = WORLD_H;
    this.masterCtx = this.masterCanvas.getContext('2d', { willReadFrequently: true })!;
  }

  private ensureScratch2D(size: number): void {
    if (size <= this.scratch2DCap) return;
    const nextCap = Math.max(size, this.scratch2DCap * 2, 65536);
    this.scratch2DCap = nextCap;
    this.scratchOldMask = new Uint8Array(nextCap);
    this.scratchBufA = new Uint8Array(nextCap);
    this.scratchBufB = new Uint8Array(nextCap);
    this.scratchAirDist = new Uint8Array(nextCap);
    this.scratchCarvedDist = new Uint8Array(nextCap);
  }

  private ensureScratch1D(len: number): void {
    if (len <= this.scratch1DCap) return;
    const nextCap = Math.max(len, this.scratch1DCap * 2, 512);
    this.scratch1DCap = nextCap;
    this.scratchSurfY = new Float32Array(nextCap);
    this.scratchOrigSurfY = new Float32Array(nextCap);
    this.scratchSmoothBuf = new Float32Array(nextCap);
    this.scratchMaxDelta = new Float32Array(nextCap);
    this.scratchOrigYInt = new Int32Array(nextCap);
    this.scratchColMinY = new Int32Array(nextCap);
    this.scratchColMaxY = new Int32Array(nextCap);
    this.scratchRefreshMinY = new Int32Array(nextCap);
    this.scratchRefreshMaxY = new Int32Array(nextCap);
    this.scratchLocked = new Uint8Array(nextCap);
    this.scratchHasSurf = new Uint8Array(nextCap);
    this.scratchColChanged = new Uint8Array(nextCap);
    this.scratchRefreshCol = new Uint8Array(nextCap);
  }

  public getRevision(): number {
    return this.revision;
  }

  public updateChunkCulling(viewLeft: number, viewTop: number, viewRight: number, viewBottom: number): void {
    const pad = 64;
    const vl = viewLeft - pad;
    const vt = viewTop - pad;
    const vr = viewRight + pad;
    const vb = viewBottom + pad;
    for (let row = 0; row < CHUNK_ROWS; row++) {
      const cy0 = row * CHUNK_H;
      const cy1 = cy0 + CHUNK_H;
      const rowVis = cy1 >= vt && cy0 <= vb;
      for (let col = 0; col < CHUNK_COLS; col++) {
        const idx = row * CHUNK_COLS + col;
        const spr = this.chunkSprites[idx];
        if (!spr) continue;
        if (!rowVis) {
          if (spr.visible) spr.setVisible(false);
          continue;
        }
        const cx0 = col * CHUNK_W;
        const cx1 = cx0 + CHUNK_W;
        const vis = cx1 >= vl && cx0 <= vr;
        if (spr.visible !== vis) {
          spr.setVisible(vis);
        }
      }
    }
  }

  private syncDirtyRectToChunks(x0: number, y0: number, x1: number, y1: number): void {
    const c0 = Math.max(0, Math.floor(x0 / CHUNK_W));
    const c1 = Math.min(CHUNK_COLS - 1, Math.floor(x1 / CHUNK_W));
    const r0 = Math.max(0, Math.floor(y0 / CHUNK_H));
    const r1 = Math.min(CHUNK_ROWS - 1, Math.floor(y1 / CHUNK_H));

    for (let row = r0; row <= r1; row++) {
      const chunkY = row * CHUNK_H;
      const iy0 = Math.max(y0, chunkY);
      const iy1 = Math.min(y1, chunkY + CHUNK_H - 1);
      const ih = iy1 - iy0 + 1;
      if (ih <= 0) continue;

      for (let col = c0; col <= c1; col++) {
        const chunkX = col * CHUNK_W;
        const ix0 = Math.max(x0, chunkX);
        const ix1 = Math.min(x1, chunkX + CHUNK_W - 1);
        const iw = ix1 - ix0 + 1;
        if (iw <= 0) continue;

        const tex = this.chunkTextures[row * CHUNK_COLS + col];
        if (!tex) continue;
        const cctx = tex.getContext();
        cctx.putImageData(this.terrainImageData, -chunkX, -chunkY, ix0, iy0, iw, ih);
        tex.refresh();
      }
    }
  }

  public build(
    seedOffset = 0,
    variantOverride?: MapVariantId,
  ): { terrainSprite: Phaser.GameObjects.Image; tunnelBg: Phaser.GameObjects.Graphics } {
    this.seedOffset = seedOffset;
    this.variantId = variantOverride ?? MAP_VARIANTS[Math.abs(seedOffset) % MAP_VARIANTS.length].id;
    this.generateLayout(seedOffset, this.variantId);
    this.populateMaskFromLayout();

    // Ensure 16 power-of-two 256x512 chunk CanvasTextures exist
    this.chunkTextures.length = 0;
    for (let row = 0; row < CHUNK_ROWS; row++) {
      for (let col = 0; col < CHUNK_COLS; col++) {
        const idx = row * CHUNK_COLS + col;
        const key = `destructible-terrain-c${idx}`;
        const tex = this.scene.textures.exists(key)
          ? (this.scene.textures.get(key) as Phaser.Textures.CanvasTexture)
          : this.scene.textures.createCanvas(key, CHUNK_W, CHUNK_H)!;
        this.chunkTextures.push(tex);
      }
    }

    this.renderInitialCanvas();
    this.renderTunnelBackdrop();
    this.revision++;

    for (let i = 0; i < this.chunkSprites.length; i++) {
      this.chunkSprites[i].destroy();
    }
    this.chunkSprites.length = 0;

    for (let row = 0; row < CHUNK_ROWS; row++) {
      for (let col = 0; col < CHUNK_COLS; col++) {
        const idx = row * CHUNK_COLS + col;
        const spr = this.scene.add
          .image(col * CHUNK_W, row * CHUNK_H, `destructible-terrain-c${idx}`)
          .setOrigin(0, 0)
          .setDepth(10);
        this.chunkSprites.push(spr);
      }
    }

    return {
      terrainSprite: this.chunkSprites[0],
      tunnelBg: this.tunnelBgGfx!,
    };
  }

  public getMapVariant(): MapVariantId {
    return this.variantId;
  }

  public getMapName(): string {
    return getMapVariantName(this.variantId);
  }

  public getPlayerSpawnX(): number {
    return this.playerSpawnX;
  }

  public getEnemySpawnX(): number {
    return this.enemySpawnX;
  }

  public getBarrelSpots(): { x: number; startY: number }[] {
    return this.barrelSpots;
  }

  public getSupportSpecs(): SupportSpec[] {
    return this.supportSpecs;
  }

  public getContainerSpecs(): ContainerSpec[] {
    return this.containerSpecs;
  }

  public getArmoredBlockSpecs(): ArmoredBlockSpec[] {
    return this.armoredBlocks;
  }

  public getBarrierSpec(): BarrierSpec {
    return this.barrier;
  }

  public getTowers(): TowerSpec[] {
    return this.towers;
  }

  public getTunnels(): TunnelSpec[] {
    return this.tunnels;
  }

  private generateLayout(seedOffset: number, variant: MapVariantId): void {
    this.towers = [];
    this.armoredBlocks = [];
    this.tunnels = [];
    this.barrelSpots = [];
    this.supportSpecs = [];
    this.containerSpecs = [];

    if (variant === 'twin_gantries') {
      this.buildTwinGantries(seedOffset);
    } else if (variant === 'armored_citadel') {
      this.buildArmoredCitadel(seedOffset);
    } else if (variant === 'sunken_depot') {
      this.buildSunkenDepot(seedOffset);
    } else {
      this.buildScrapCanyon(seedOffset);
    }
  }

  private initRollingGround(baseY: number, seedOffset: number, amp1 = 22, amp2 = 12): void {
    const p1 = 0.7 + seedOffset * 1.13;
    const p2 = 1.9 + seedOffset * 0.71;
    for (let x = 0; x < WORLD_W; x++) {
      const nx = x / WORLD_W;
      const h =
        baseY -
        Math.sin(nx * Math.PI * 2.0 + p1) * amp1 -
        Math.sin(nx * Math.PI * 5.0 + p2) * amp2 -
        Math.cos(nx * Math.PI * 11.0 + p1 * 0.5) * 5;
      this.initialHeights[x] = Phaser.Math.Clamp(Math.round(h), 580, BEDROCK_Y - 110);
    }
  }

  private buildScrapCanyon(seedOffset: number): void {
    const jitter = Math.round(Math.sin(seedOffset * 1.7) * 10);
    this.initRollingGround(688, seedOffset, 22, 12);

    this.flattenGroundSpan(80, 315, 688, 56);
    this.flattenGroundSpan(1733, 1968, 688, 56);

    const leftTunX0 = 385 + jitter;
    const leftTunX1 = leftTunX0 + 165;
    const leftFloor = 688;
    this.flattenGroundSpan(leftTunX0 - 116, leftTunX1 + 34, leftFloor, 36);

    const midTunX0 = 845;
    const midTunX1 = 1203;
    const midFloor = 724;
    const midRamp = 68;
    this.carveGroundDipWithRamps(midTunX0, midTunX1, midFloor, midRamp);

    const rightTunX0 = 1498 - jitter;
    const rightTunX1 = rightTunX0 + 165;
    const rightFloor = 688;
    this.flattenGroundSpan(rightTunX0 - 34, rightTunX1 + 116, rightFloor, 36);

    this.playerSpawnX = leftTunX0 - SPAWN_TUNNEL_CLEARANCE;
    this.enemySpawnX = rightTunX1 + SPAWN_TUNNEL_CLEARANCE;

    const pileLeftX = Math.round((leftTunX1 + (midTunX0 - midRamp)) * 0.5) + 4;
    const pileLeftY = 738;
    this.flattenGroundSpan(pileLeftX - 88, pileLeftX + 88, pileLeftY, 20);

    const pileRightX = Math.round((midTunX1 + midRamp + rightTunX0) * 0.5) - 4;
    const pileRightY = 738;
    this.flattenGroundSpan(pileRightX - 88, pileRightX + 88, pileRightY, 20);

    this.tunnels = [
      {
        x0: leftTunX0,
        x1: leftTunX1,
        floorY: leftFloor,
        ceilingY: leftFloor - 114,
        archRise: 12,
        roofTopY: leftFloor - 168,
        kind: 'overpass',
        rampWidth: 0,
      },
      {
        x0: midTunX0,
        x1: midTunX1,
        floorY: midFloor,
        ceilingY: midFloor - 120,
        archRise: 12,
        roofTopY: midFloor - 174, // 550 (thinner ~38-42px roof with level terraces)
        kind: 'citadel',
        rampWidth: midRamp,
      },
      {
        x0: rightTunX0,
        x1: rightTunX1,
        floorY: rightFloor,
        ceilingY: rightFloor - 114,
        archRise: 12,
        roofTopY: rightFloor - 168,
        kind: 'overpass',
        rampWidth: 0,
      },
    ];

    this.barrier = {
      x: 1024,
      width: 112,
      baseWidth: 132,
      baseY: midFloor,
      topY: 414,
      levels: 4,
    };

    const leftDeckY = this.tunnels[0].roofTopY;
    const rightDeckY = this.tunnels[2].roofTopY;
    this.towers = [
      {
        x: Math.round((leftTunX0 + leftTunX1) * 0.5) - 10,
        width: 62,
        baseY: leftDeckY,
        height: 185,
        style: 'smokestack',
      },
      {
        x: Math.round((rightTunX0 + rightTunX1) * 0.5) + 10,
        width: 76,
        baseY: rightDeckY,
        height: 210,
        style: 'gantry',
      },
    ];

    // Collapsible trestle supports holding courtyard container stacks
    this.supportSpecs = [
      { x: pileLeftX - 50, tier: 0, width: 96, height: 60 },
      { x: pileLeftX + 50, tier: 0, width: 96, height: 60 },
      { x: pileRightX - 50, tier: 0, width: 96, height: 60 },
      { x: pileRightX + 50, tier: 0, width: 96, height: 60 },
    ];

    this.containerSpecs = [
      // Left courtyard stepped stack (outer 2-tier at 594, inner 1-tier at 636)
      { x: pileLeftX - 50, tier: 0, variant: 'rust' },
      { x: pileLeftX + 50, tier: 0, variant: 'slate' },
      { x: pileLeftX - 50, tier: 1, variant: 'slate' },

      // Right courtyard stepped stack (inner 1-tier at 636, outer 2-tier at 594)
      { x: pileRightX - 50, tier: 0, variant: 'slate' },
      { x: pileRightX + 50, tier: 0, variant: 'rust' },
      { x: pileRightX + 50, tier: 1, variant: 'slate' },

      // Extra collapsible containers stacked directly on the thinner central tunnel roof wings
      { x: 906, tier: 0, variant: 'rust', startY: 220 },
      { x: 1142, tier: 0, variant: 'slate', startY: 220 },
    ];

    // Collapsible armored bastions stacked atop central containers + cap atop central pillar
    this.armoredBlocks = [
      { x: 906, y: 518, width: 60, height: 64, style: 'bunker', tier: 1, startY: 220 },
      { x: 1142, y: 518, width: 60, height: 64, style: 'bunker', tier: 1, startY: 220 },
      { x: 1024, y: 414, width: 112, height: 28, style: 'cap', tier: 2, onBarrier: true },
    ];

    // 4 pairs of barrels (8 total) at 4 distinct elevations: 636, 594, 520, 454
    this.barrelSpots = [
      { x: pileLeftX + 50, startY: 200 }, // Pair 1: y = 636
      { x: pileRightX - 50, startY: 200 },
      { x: pileLeftX - 50, startY: 200 }, // Pair 2: y = 594
      { x: pileRightX + 50, startY: 200 },
      { x: leftTunX0 + 132, startY: 200 }, // Pair 3: y = 520
      { x: rightTunX0 + 34, startY: 200 },
      { x: 906, startY: 200 }, // Pair 4: y = 454 (atop central roof armor)
      { x: 1142, startY: 200 },
    ];
  }

  private buildTwinGantries(seedOffset: number): void {
    const jitter = Math.round(Math.cos(seedOffset * 1.9) * 8);
    this.initRollingGround(684, seedOffset, 18, 10);

    // High outer ridges overlooking central basin
    this.flattenGroundSpan(70, 298, 666, 44);
    this.flattenGroundSpan(1750, 1978, 666, 44);

    const leftTunX0 = 335 + jitter;
    const leftTunX1 = leftTunX0 + 170;
    const leftFloor = 674;
    this.flattenGroundSpan(leftTunX0 - 116, leftTunX1 + 28, leftFloor, 34);

    const midTunX0 = 876;
    const midTunX1 = 1172;
    const midFloor = 718;
    const midRamp = 58;

    const rightTunX0 = 1543 - jitter;
    const rightTunX1 = rightTunX0 + 170;
    const rightFloor = 674;
    this.flattenGroundSpan(rightTunX0 - 28, rightTunX1 + 116, rightFloor, 34);

    this.playerSpawnX = leftTunX0 - SPAWN_TUNNEL_CLEARANCE;
    this.enemySpawnX = rightTunX1 + SPAWN_TUNNEL_CLEARANCE;

    // Flat inner courtyards for forward armor shields + collapsible container towers
    this.flattenGroundSpan(536, midTunX0 + 8, 716, 18);
    this.flattenGroundSpan(midTunX1 - 8, 1512, 716, 18);
    this.carveGroundDipWithRamps(midTunX0, midTunX1, midFloor, midRamp);

    this.tunnels = [
      {
        x0: leftTunX0,
        x1: leftTunX1,
        floorY: leftFloor,
        ceilingY: leftFloor - 116,
        archRise: 12,
        roofTopY: leftFloor - 172,
        kind: 'overpass',
        rampWidth: 0,
      },
      {
        x0: midTunX0,
        x1: midTunX1,
        floorY: midFloor,
        ceilingY: midFloor - 116,
        archRise: 12,
        roofTopY: midFloor - 170, // 548 (thinner ~38-44px roof with terraced wings)
        kind: 'citadel',
        rampWidth: midRamp,
      },
      {
        x0: rightTunX0,
        x1: rightTunX1,
        floorY: rightFloor,
        ceilingY: rightFloor - 116,
        archRise: 12,
        roofTopY: rightFloor - 172,
        kind: 'overpass',
        rampWidth: 0,
      },
    ];

    this.barrier = {
      x: 1024,
      width: 104,
      baseWidth: 126,
      baseY: midFloor,
      topY: 374,
      levels: 4,
    };

    // Towering multi-tier sky gantries on both sides
    this.towers = [
      {
        x: Math.round((leftTunX0 + leftTunX1) * 0.5) - 6,
        width: 82,
        baseY: this.tunnels[0].roofTopY,
        height: 242,
        style: 'gantry',
      },
      {
        x: Math.round((rightTunX0 + rightTunX1) * 0.5) + 6,
        width: 82,
        baseY: this.tunnels[2].roofTopY,
        height: 242,
        style: 'gantry',
      },
    ];

    // Collapsible supports holding courtyard container pyramids + central tunnel roof rigs
    this.supportSpecs = [
      { x: 660, tier: 0, width: 96, height: 62 },
      { x: 760, tier: 0, width: 96, height: 62 },
      { x: 1288, tier: 0, width: 96, height: 62 },
      { x: 1388, tier: 0, width: 96, height: 62 },
      { x: 922, tier: 0, width: 88, height: 48, startY: 220 },
      { x: 1126, tier: 0, width: 88, height: 48, startY: 220 },
    ];

    this.containerSpecs = [
      { x: 660, tier: 0, variant: 'rust' },
      { x: 760, tier: 0, variant: 'slate' },
      { x: 710, tier: 1, variant: 'slate' },
      { x: 1288, tier: 0, variant: 'slate' },
      { x: 1388, tier: 0, variant: 'rust' },
      { x: 1338, tier: 1, variant: 'rust' },

      // Containers stacked atop central tunnel roof supports
      { x: 922, tier: 0, variant: 'slate', startY: 220 },
      { x: 1126, tier: 0, variant: 'rust', startY: 220 },
    ];

    // Collapsible forward armored shield walls + central roof armored blocks + pillar cap
    this.armoredBlocks = [
      { x: 560, y: 716, width: 48, height: 108, style: 'shield', tier: 0, startY: 540 },
      { x: 1488, y: 716, width: 48, height: 108, style: 'shield', tier: 0, startY: 540 },
      { x: 922, y: 468, width: 58, height: 46, style: 'bunker', tier: 1, startY: 220 },
      { x: 1126, y: 468, width: 58, height: 46, style: 'bunker', tier: 1, startY: 220 },
      { x: 1024, y: 374, width: 106, height: 28, style: 'cap', tier: 2, onBarrier: true },
    ];

    // 4 pairs of barrels (8 total) at 4 distinct elevations: 608, 570, 502, 422
    this.barrelSpots = [
      { x: 560, startY: 200 }, // Pair 1: y = 608 (atop forward armored shields)
      { x: 1488, startY: 200 },
      { x: 710, startY: 200 }, // Pair 2: y = 570 (atop courtyard pyramids)
      { x: 1338, startY: 200 },
      { x: leftTunX1 - 24, startY: 200 }, // Pair 3: y = 502 (atop outer overpass roofs)
      { x: rightTunX0 + 24, startY: 200 },
      { x: 922, startY: 200 }, // Pair 4: y = 422 (atop central roof armored blocks)
      { x: 1126, startY: 200 },
    ];
  }

  private buildArmoredCitadel(seedOffset: number): void {
    const jitter = Math.round(Math.sin(seedOffset * 2.1) * 8);
    this.initRollingGround(704, seedOffset, 16, 8);

    this.flattenGroundSpan(80, 315, 706, 48);
    this.flattenGroundSpan(1733, 1968, 706, 48);

    const leftTunX0 = 385 + jitter;
    const leftTunX1 = leftTunX0 + 165;
    const leftFloor = 702;
    this.flattenGroundSpan(leftTunX0 - 116, leftTunX1 + 30, leftFloor, 34);

    // Wide central citadel bunker tunnel with thin terraced roof wings
    const midTunX0 = 808;
    const midTunX1 = 1240;
    const midFloor = 720;
    const midRamp = 72;
    this.carveGroundDipWithRamps(midTunX0, midTunX1, midFloor, midRamp);

    const rightTunX0 = 1498 - jitter;
    const rightTunX1 = rightTunX0 + 165;
    const rightFloor = 702;
    this.flattenGroundSpan(rightTunX0 - 30, rightTunX1 + 116, rightFloor, 34);

    this.playerSpawnX = leftTunX0 - SPAWN_TUNNEL_CLEARANCE;
    this.enemySpawnX = rightTunX1 + SPAWN_TUNNEL_CLEARANCE;

    // Sunken courtyard bays between side tunnels and central citadel
    this.flattenGroundSpan(588, 704, 756, 20);
    this.flattenGroundSpan(1344, 1460, 756, 20);

    this.tunnels = [
      {
        x0: leftTunX0,
        x1: leftTunX1,
        floorY: leftFloor,
        ceilingY: leftFloor - 114,
        archRise: 12,
        roofTopY: leftFloor - 166,
        kind: 'overpass',
        rampWidth: 0,
      },
      {
        x0: midTunX0,
        x1: midTunX1,
        floorY: midFloor,
        ceilingY: midFloor - 118,
        archRise: 12,
        roofTopY: midFloor - 172, // 548 (thinner ~40-42px roof)
        kind: 'citadel',
        rampWidth: midRamp,
      },
      {
        x0: rightTunX0,
        x1: rightTunX1,
        floorY: rightFloor,
        ceilingY: rightFloor - 114,
        archRise: 12,
        roofTopY: rightFloor - 166,
        kind: 'overpass',
        rampWidth: 0,
      },
    ];

    // Tall central citadel spire split into 4 collapsible levels
    this.barrier = {
      x: 1024,
      width: 108,
      baseWidth: 132,
      baseY: midFloor,
      topY: 360,
      levels: 4,
    };

    // Twin tall smokestacks on outer tunnels
    this.towers = [
      {
        x: Math.round((leftTunX0 + leftTunX1) * 0.5) - 8,
        width: 66,
        baseY: this.tunnels[0].roofTopY,
        height: 204,
        style: 'smokestack',
      },
      {
        x: Math.round((rightTunX0 + rightTunX1) * 0.5) + 8,
        width: 66,
        baseY: this.tunnels[2].roofTopY,
        height: 204,
        style: 'smokestack',
      },
    ];

    // Ground courtyard supports + elevated supports atop the thinner citadel roof wings
    this.supportSpecs = [
      { x: 646, tier: 0, width: 96, height: 60, startY: 420 },
      { x: 1402, tier: 0, width: 96, height: 60, startY: 420 },
      { x: 866, tier: 0, width: 90, height: 54, startY: 220 },
      { x: 1182, tier: 0, width: 90, height: 54, startY: 220 },
    ];

    this.containerSpecs = [
      { x: 646, tier: 0, variant: 'rust', startY: 420 },
      { x: 646, tier: 1, variant: 'slate', startY: 420 },
      { x: 1402, tier: 0, variant: 'slate', startY: 420 },
      { x: 1402, tier: 1, variant: 'rust', startY: 420 },

      // 2-tier container stacks on the thinner citadel roof wings (keeping same overall height)
      { x: 866, tier: 0, variant: 'slate', startY: 220 },
      { x: 866, tier: 1, variant: 'rust', startY: 220 },
      { x: 1182, tier: 0, variant: 'rust', startY: 220 },
      { x: 1182, tier: 1, variant: 'slate', startY: 220 },
    ];

    // Collapsible 2-level flanking armored towers + cap atop central pillar
    this.armoredBlocks = [
      { x: 946, y: 552, width: 42, height: 92, style: 'bunker', tier: 0, startY: 220 },
      { x: 946, y: 460, width: 42, height: 92, style: 'bunker', tier: 1, startY: 220 },
      { x: 1102, y: 552, width: 42, height: 92, style: 'bunker', tier: 0, startY: 220 },
      { x: 1102, y: 460, width: 42, height: 92, style: 'bunker', tier: 1, startY: 220 },
      { x: 1024, y: 360, width: 108, height: 32, style: 'cap', tier: 2, onBarrier: true },
    ];

    // 4 pairs of barrels (8 total) at 4 distinct elevations: 612, 536, 420, 368
    this.barrelSpots = [
      { x: 646, startY: 200 }, // Pair 1: y = 612 (courtyard stacks)
      { x: 1402, startY: 200 },
      { x: leftTunX1 - 24, startY: 200 }, // Pair 2: y = 536 (outer overpass roofs)
      { x: rightTunX0 + 24, startY: 200 },
      { x: 866, startY: 200 }, // Pair 3: y = 420 (citadel wing 2-tier stacks)
      { x: 1182, startY: 200 },
      { x: 946, startY: 200 }, // Pair 4: y = 368 (atop flanking armored towers)
      { x: 1102, startY: 200 },
    ];
  }

  private buildSunkenDepot(seedOffset: number): void {
    const jitter = Math.round(Math.cos(seedOffset * 2.3) * 8);
    this.initRollingGround(658, seedOffset, 14, 8);

    // High loading docks on left & right overlooking a deep sunken scrap pit
    this.flattenGroundSpan(70, 310, 656, 44);
    this.flattenGroundSpan(1738, 1978, 656, 44);

    const leftTunX0 = 355 + jitter;
    const leftTunX1 = leftTunX0 + 160;
    const leftFloor = 662;
    this.flattenGroundSpan(leftTunX0 - 116, leftTunX1 + 24, leftFloor, 30);

    const rightTunX0 = 1533 - jitter;
    const rightTunX1 = rightTunX0 + 160;
    const rightFloor = 662;
    this.flattenGroundSpan(rightTunX0 - 24, rightTunX1 + 116, rightFloor, 30);

    this.playerSpawnX = leftTunX0 - SPAWN_TUNNEL_CLEARANCE;
    this.enemySpawnX = rightTunX1 + SPAWN_TUNNEL_CLEARANCE;

    // Deep sunken scrap pit across the middle (x: 560..1488 at y = 746)
    const pitFloor = 746;
    this.carveGroundDipWithRamps(588, 1460, pitFloor, 66);

    const midTunX0 = 832;
    const midTunX1 = 1216;

    this.tunnels = [
      {
        x0: leftTunX0,
        x1: leftTunX1,
        floorY: leftFloor,
        ceilingY: leftFloor - 114,
        archRise: 12,
        roofTopY: leftFloor - 168, // 494
        kind: 'overpass',
        rampWidth: 0,
      },
      {
        x0: midTunX0,
        x1: midTunX1,
        floorY: pitFloor,
        ceilingY: pitFloor - 118,
        archRise: 12,
        roofTopY: pitFloor - 172, // 574 (thinner ~40-44px roof)
        kind: 'citadel',
        rampWidth: 0,
      },
      {
        x0: rightTunX0,
        x1: rightTunX1,
        floorY: rightFloor,
        ceilingY: rightFloor - 114,
        archRise: 12,
        roofTopY: rightFloor - 168, // 494
        kind: 'overpass',
        rampWidth: 0,
      },
    ];

    this.barrier = {
      x: 1024,
      width: 108,
      baseWidth: 132,
      baseY: pitFloor,
      topY: 394,
      levels: 4,
    };

    // High crane watchtowers on the outer loading docks
    this.towers = [
      {
        x: Math.round((leftTunX0 + leftTunX1) * 0.5) - 6,
        width: 72,
        baseY: this.tunnels[0].roofTopY,
        height: 190,
        style: 'watchtower',
      },
      {
        x: Math.round((rightTunX0 + rightTunX1) * 0.5) + 6,
        width: 80,
        baseY: this.tunnels[2].roofTopY,
        height: 224,
        style: 'gantry',
      },
    ];

    // Stepped sunken pit container rigs atop collapsible trestle supports
    this.supportSpecs = [
      { x: 644, tier: 0, width: 96, height: 68 },
      { x: 744, tier: 0, width: 96, height: 68 },
      { x: 1304, tier: 0, width: 96, height: 68 },
      { x: 1404, tier: 0, width: 96, height: 68 },
    ];

    this.containerSpecs = [
      // Sunken pit outer 2-tier stacks (top 594) and inner 1-tier stacks (top 636)
      { x: 644, tier: 0, variant: 'rust' },
      { x: 744, tier: 0, variant: 'slate' },
      { x: 644, tier: 1, variant: 'slate' },

      { x: 1304, tier: 0, variant: 'slate' },
      { x: 1404, tier: 0, variant: 'rust' },
      { x: 1404, tier: 1, variant: 'slate' },

      // Containers perched on the thinner central bunker roof supporting the armored parapets
      { x: 898, tier: 0, variant: 'rust', startY: 220 },
      { x: 1150, tier: 0, variant: 'slate', startY: 220 },
    ];

    // Collapsible armored parapet blocks perched on central containers + cap atop pillar
    this.armoredBlocks = [
      { x: 898, y: 542, width: 58, height: 96, style: 'shield', tier: 1, startY: 220 },
      { x: 1150, y: 542, width: 58, height: 96, style: 'shield', tier: 1, startY: 220 },
      { x: 1024, y: 394, width: 108, height: 28, style: 'cap', tier: 2, onBarrier: true },
    ];

    // 4 pairs of barrels (8 total) at 4 distinct elevations: 636, 594, 494, 446
    this.barrelSpots = [
      { x: 744, startY: 200 }, // Pair 1: y = 636 (inner pit 1-tier)
      { x: 1304, startY: 200 },
      { x: 644, startY: 200 }, // Pair 2: y = 594 (outer pit 2-tier)
      { x: 1404, startY: 200 },
      { x: leftTunX1 - 22, startY: 200 }, // Pair 3: y = 494 (outer loading docks)
      { x: rightTunX0 + 22, startY: 200 },
      { x: 898, startY: 200 }, // Pair 4: y = 446 (atop central roof armored parapets)
      { x: 1150, startY: 200 },
    ];
  }

  private flattenGroundSpan(x0: number, x1: number, targetY: number, feather = 48): void {
    const start = Math.max(0, Math.floor(x0));
    const end = Math.min(WORLD_W - 1, Math.ceil(x1));
    for (let x = Math.max(0, start - feather); x <= Math.min(WORLD_W - 1, end + feather); x++) {
      let t = 1;
      if (x < start) {
        t = (x - (start - feather)) / feather;
        t = t * t * (3 - 2 * t);
      } else if (x > end) {
        t = 1 - (x - end) / feather;
        t = t * t * (3 - 2 * t);
      }
      this.initialHeights[x] = Math.round(Phaser.Math.Linear(this.initialHeights[x], targetY, t));
    }
  }

  private carveGroundDipWithRamps(x0: number, x1: number, floorY: number, rampW: number): void {
    const start = Math.max(0, Math.floor(x0 - rampW));
    const end = Math.min(WORLD_W - 1, Math.ceil(x1 + rampW));
    for (let x = start; x <= end; x++) {
      let t = 1;
      if (x < x0) {
        t = (x - start) / Math.max(1, rampW);
        t = t * t * (3 - 2 * t);
      } else if (x > x1) {
        t = 1 - (x - x1) / Math.max(1, rampW);
        t = t * t * (3 - 2 * t);
      }
      this.initialHeights[x] = Math.round(Phaser.Math.Linear(this.initialHeights[x], floorY, t));
    }
  }

  private getTunnelRoofProfileY(tun: TunnelSpec, x: number): number {
    if (tun.kind === 'overpass') {
      const edgeDist = Math.min(x - tun.x0, tun.x1 - x);
      const bevel = edgeDist < 16 ? (16 - edgeDist) * 0.55 : 0;
      return tun.roofTopY + bevel;
    }
    if (tun.kind === 'citadel') {
      const nx = Phaser.Math.Clamp((x - tun.x0) / Math.max(1, tun.x1 - tun.x0), 0, 1);
      if (nx < 0.05) {
        return Math.round(Phaser.Math.Linear(tun.ceilingY - 12, tun.roofTopY + 10, nx / 0.05));
      }
      if (nx > 0.95) {
        return Math.round(Phaser.Math.Linear(tun.ceilingY - 12, tun.roofTopY + 10, (1 - nx) / 0.05));
      }
      if (nx < 0.28 || nx > 0.72) {
        return tun.roofTopY + 10; // Flat wing terrace for elevated supports/containers/armor
      }
      if (nx < 0.34) {
        return Math.round(Phaser.Math.Linear(tun.roofTopY + 10, tun.roofTopY, (nx - 0.28) / 0.06));
      }
      if (nx > 0.66) {
        return Math.round(Phaser.Math.Linear(tun.roofTopY + 10, tun.roofTopY, (0.72 - nx) / 0.06));
      }
      return tun.roofTopY;
    }
    // Underground mound roof rises gracefully from the tunnel portals toward roofTopY
    const nx = Phaser.Math.Clamp((x - tun.x0) / Math.max(1, tun.x1 - tun.x0), 0, 1);
    const dome = Math.sin(nx * Math.PI);
    const shoulder = Math.pow(dome, 0.35);
    return Math.round(Phaser.Math.Linear(tun.ceilingY - 12, tun.roofTopY, shoulder));
  }

  private getTunnelCeilingY(tun: TunnelSpec, x: number): number {
    const nx = Phaser.Math.Clamp((x - tun.x0) / Math.max(1, tun.x1 - tun.x0), 0, 1);
    const arch = Math.sin(nx * Math.PI) * tun.archRise;
    return Math.round(tun.ceilingY - arch);
  }

  private populateMaskFromLayout(): void {
    this.mask.fill(0);

    // 1. Base ground + bedrock
    for (let x = 0; x < WORLD_W; x++) {
      const topY = Math.floor(this.initialHeights[x]);
      for (let y = topY; y < BEDROCK_Y; y++) {
        this.mask[y * WORLD_W + x] = 1;
      }
      for (let y = BEDROCK_Y; y < WORLD_H; y++) {
        this.mask[y * WORLD_W + x] = 2; // Indestructible steel foundation
      }
    }

    // 2. Tunnel roofs / overhead hill bridges (carving clean slot for segmented central pillar)
    const b = this.barrier;
    const bSlotLeft = Math.floor(b.x - b.width * 0.5) - 1;
    const bSlotRight = Math.ceil(b.x + b.width * 0.5) + 1;
    for (const tun of this.tunnels) {
      const xStart = Math.max(0, Math.floor(tun.x0));
      const xEnd = Math.min(WORLD_W - 1, Math.ceil(tun.x1));
      for (let x = xStart; x <= xEnd; x++) {
        if (x > bSlotLeft && x < bSlotRight) continue;
        const topY = Math.max(20, Math.floor(this.getTunnelRoofProfileY(tun, x)));
        const botY = Math.min(BEDROCK_Y - 1, Math.floor(this.getTunnelCeilingY(tun, x)));
        for (let y = topY; y <= botY; y++) {
          this.mask[y * WORLD_W + x] = 1;
        }
      }
    }

    // 3. Destructible side towers & tall multi-tier gantries
    for (const tw of this.towers) {
      const x0 = Math.max(0, Math.floor(tw.x - tw.width * 0.5));
      const x1 = Math.min(WORLD_W - 1, Math.ceil(tw.x + tw.width * 0.5));
      const topY = Math.max(24, Math.floor(tw.baseY - tw.height));
      const botY = Math.min(BEDROCK_Y - 1, Math.ceil(tw.baseY + 8));

      for (let y = topY; y <= botY; y++) {
        const vNorm = (y - topY) / Math.max(1, tw.height); // 0 at top, 1 at base
        let inset = 0;
        if (tw.style === 'smokestack') {
          if (vNorm < 0.08) inset = 0;
          else if (vNorm < 0.65) inset = Math.round((1 - vNorm / 0.65) * 9 + 4);
        } else if (tw.style === 'gantry') {
          if (vNorm < 0.14) inset = 0;
          else if (vNorm < 0.52) inset = 9;
          else if (vNorm < 0.60) inset = 1; // Mid-tier gantry catwalk deck
          else inset = 5;
        } else if (tw.style === 'watchtower') {
          if (vNorm < 0.12) inset = 0;
          else inset = 5;
        } else {
          if (vNorm < 0.14) inset = 3;
        }

        for (let x = x0 + inset; x <= x1 - inset; x++) {
          this.mask[y * WORLD_W + x] = 1;
        }
      }
    }
  }

  private createSeededRng(seed: number): () => number {
    let s = (Math.imul(seed | 0, 1597334677) ^ 0x9e3779b9) >>> 0;
    if (s === 0) s = 0x6d2b79f5;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  private buildUndergroundBackdrop(
    tileSrc: HTMLImageElement | HTMLCanvasElement | undefined,
    pattern: CanvasPattern | null,
  ): HTMLCanvasElement {
    if (!this.undergroundCanvas) {
      this.undergroundCanvas = document.createElement('canvas');
      this.undergroundCanvas.width = WORLD_W;
      this.undergroundCanvas.height = WORLD_H;
    }
    const uctx = this.undergroundCanvas.getContext('2d')!;
    const rand = this.createSeededRng(this.seedOffset + 17);

    // 1. Rich warm-earth base
    uctx.fillStyle = '#3d2a1e';
    uctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // 2. Break up repeating tile pattern using dual offset/flipped low-opacity passes
    if (pattern) {
      uctx.save();
      uctx.globalAlpha = 0.48;
      uctx.fillStyle = pattern;
      uctx.fillRect(0, 380, WORLD_W, WORLD_H - 380);

      // Second flipped/shifted pass cancels the diagonal motif repetition
      uctx.translate(WORLD_W + 317, 173);
      uctx.scale(-1, 1);
      uctx.globalAlpha = 0.28;
      uctx.fillRect(0, 200, WORLD_W + 400, WORLD_H - 200);
      uctx.restore();
    } else if (tileSrc) {
      uctx.save();
      uctx.globalAlpha = 0.45;
      uctx.drawImage(tileSrc, 0, 380, WORLD_W, WORLD_H - 380);
      uctx.restore();
    }

    // 3. Organic subsoil geological strata bands
    const strataColors = [
      'rgba(92, 56, 36, 0.30)',
      'rgba(44, 31, 24, 0.36)',
      'rgba(108, 69, 41, 0.24)',
      'rgba(50, 44, 42, 0.32)',
      'rgba(32, 23, 18, 0.40)',
    ];
    for (let s = 0; s < 5; s++) {
      const baseY = 540 + s * 78 + (rand() - 0.5) * 26;
      const thick = 48 + rand() * 54;
      const phase = rand() * Math.PI * 2;
      const freq = 0.0028 + rand() * 0.003;
      uctx.beginPath();
      uctx.moveTo(0, WORLD_H);
      for (let x = 0; x <= WORLD_W; x += 32) {
        const wy = baseY + Math.sin(x * freq + phase) * 22 + Math.cos(x * freq * 2.1 - phase) * 10;
        uctx.lineTo(x, wy);
      }
      for (let x = WORLD_W; x >= 0; x -= 32) {
        const wy = baseY + thick + Math.sin(x * freq + phase + 0.8) * 18;
        uctx.lineTo(x, wy);
      }
      uctx.closePath();
      uctx.fillStyle = strataColors[s % strataColors.length];
      uctx.fill();
    }

    // Irregular mottled soil patches to further break up periodicity
    for (let p = 0; p < 44; p++) {
      const px = rand() * WORLD_W;
      const py = 540 + rand() * (BEDROCK_Y - 550);
      const rx = 45 + rand() * 110;
      const ry = 16 + rand() * 34;
      const rot = (rand() - 0.5) * 0.45;
      uctx.save();
      uctx.translate(px, py);
      uctx.rotate(rot);
      uctx.beginPath();
      uctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      uctx.fillStyle = p % 2 === 0 ? 'rgba(84, 52, 33, 0.22)' : 'rgba(26, 18, 14, 0.26)';
      uctx.fill();
      uctx.restore();
    }

    // 4. Larger buried rock formations & stone slabs
    const rockCount = 24;
    for (let i = 0; i < rockCount; i++) {
      const rx = 55 + (i / rockCount) * (WORLD_W - 110) + (rand() - 0.5) * 68;
      const ry = 736 + rand() * (BEDROCK_Y - 768);
      const rw = 32 + rand() * 54;
      const rh = 18 + rand() * 30;
      const rot = (rand() - 0.5) * 0.55;
      const verts = 6 + Math.floor(rand() * 3);

      const pts: { x: number; y: number }[] = [];
      for (let v = 0; v < verts; v++) {
        const ang = (v / verts) * Math.PI * 2;
        const radScale = 0.72 + rand() * 0.36;
        pts.push({
          x: Math.cos(ang) * rw * radScale,
          y: Math.sin(ang) * rh * radScale,
        });
      }

      uctx.save();
      uctx.translate(rx, ry);
      uctx.rotate(rot);
      uctx.globalAlpha = 0.84;

      // Recessed soil shadow behind rock
      uctx.beginPath();
      pts.forEach((pt, idx) => (idx === 0 ? uctx.moveTo(pt.x + 2, pt.y + 4) : uctx.lineTo(pt.x + 2, pt.y + 4)));
      uctx.closePath();
      uctx.fillStyle = 'rgba(14, 10, 8, 0.45)';
      uctx.fill();

      // Main rock body
      uctx.beginPath();
      pts.forEach((pt, idx) => (idx === 0 ? uctx.moveTo(pt.x, pt.y) : uctx.lineTo(pt.x, pt.y)));
      uctx.closePath();
      const tone = i % 3;
      uctx.fillStyle = tone === 0 ? '#49413b' : tone === 1 ? '#3e3a38' : '#52453b';
      uctx.fill();

      // Upper facet highlight & lower shadow facet clipped inside rock
      uctx.save();
      uctx.clip();
      uctx.fillStyle = 'rgba(156, 138, 120, 0.19)';
      uctx.beginPath();
      uctx.moveTo(-rw * 1.2, -rh * 1.2);
      uctx.lineTo(rw * 1.2, -rh * 1.2);
      uctx.lineTo(rw * 0.35, -rh * 0.05);
      uctx.lineTo(-rw * 0.8, rh * 0.25);
      uctx.closePath();
      uctx.fill();

      uctx.fillStyle = 'rgba(16, 12, 10, 0.30)';
      uctx.beginPath();
      uctx.moveTo(-rw * 1.1, rh * 0.25);
      uctx.lineTo(rw * 1.2, -rh * 0.1);
      uctx.lineTo(rw * 1.2, rh * 1.2);
      uctx.lineTo(-rw * 1.1, rh * 1.2);
      uctx.closePath();
      uctx.fill();

      // Rock fracture line
      uctx.strokeStyle = 'rgba(22, 17, 14, 0.45)';
      uctx.lineWidth = 1.4;
      uctx.beginPath();
      uctx.moveTo(-rw * 0.35, -rh * 0.18);
      uctx.lineTo(rw * 0.05, rh * 0.08);
      uctx.lineTo(rw * 0.38, -rh * 0.05);
      uctx.stroke();
      uctx.restore();

      uctx.strokeStyle = 'rgba(22, 16, 13, 0.52)';
      uctx.lineWidth = 1.8;
      uctx.stroke();
      uctx.restore();
    }

    // 5. Buried industrial pipes & rusted steel scrap beams
    const pipeCount = 9;
    for (let i = 0; i < pipeCount; i++) {
      const px = 95 + (i / pipeCount) * (WORLD_W - 190) + (rand() - 0.5) * 65;
      const py = 752 + rand() * (BEDROCK_Y - 782);
      const len = 84 + rand() * 114;
      const diam = 13 + rand() * 10;
      const angle = (rand() - 0.5) * 0.26;

      uctx.save();
      uctx.translate(px, py);
      uctx.rotate(angle);
      uctx.globalAlpha = 0.82;

      // Soil embed shadow
      uctx.fillStyle = 'rgba(12, 9, 7, 0.5)';
      uctx.fillRect(-len * 0.5 - 3, -diam * 0.5 + 3, len + 6, diam + 4);

      // Pipe cylinder shading
      const pGrad = uctx.createLinearGradient(0, -diam * 0.5, 0, diam * 0.5);
      if (i % 2 === 0) {
        pGrad.addColorStop(0, '#6e7378');
        pGrad.addColorStop(0.28, '#51565c');
        pGrad.addColorStop(0.75, '#313438');
        pGrad.addColorStop(1, '#1d1e20');
      } else {
        pGrad.addColorStop(0, '#7d5238');
        pGrad.addColorStop(0.28, '#5f3d29');
        pGrad.addColorStop(0.75, '#3a261b');
        pGrad.addColorStop(1, '#201510');
      }
      uctx.fillStyle = pGrad;
      uctx.fillRect(-len * 0.5, -diam * 0.5, len, diam);
      uctx.strokeStyle = 'rgba(20, 15, 12, 0.55)';
      uctx.lineWidth = 1.6;
      uctx.strokeRect(-len * 0.5, -diam * 0.5, len, diam);

      // Flange collars along pipe
      for (const fx of [-len * 0.45, 0, len * 0.42]) {
        uctx.fillStyle = '#4a433f';
        uctx.fillRect(fx - 4, -diam * 0.66, 8, diam * 1.32);
        uctx.strokeRect(fx - 4, -diam * 0.66, 8, diam * 1.32);
      }

      // Dirt occlusion overlapping pipe ends so it looks buried in soil
      uctx.fillStyle = 'rgba(46, 31, 22, 0.82)';
      uctx.beginPath();
      uctx.ellipse(-len * 0.46, 0, 16, diam * 0.85, 0, 0, Math.PI * 2);
      uctx.ellipse(len * 0.46, 2, 18, diam * 0.85, 0, 0, Math.PI * 2);
      uctx.fill();

      uctx.restore();
    }

    // Half-buried rusted gears & scrap plates in lower earth pockets
    for (let i = 0; i < 6; i++) {
      const gx = 130 + (i / 6) * (WORLD_W - 260) + (rand() - 0.5) * 90;
      const gy = 780 + rand() * (BEDROCK_Y - 815);
      const rad = 20 + rand() * 16;
      uctx.save();
      uctx.translate(gx, gy);
      uctx.rotate(rand() * Math.PI);
      uctx.globalAlpha = 0.72;
      uctx.fillStyle = 'rgba(56, 48, 44, 0.75)';
      uctx.strokeStyle = 'rgba(20, 15, 12, 0.5)';
      uctx.lineWidth = 1.6;
      const teeth = 10;
      uctx.beginPath();
      for (let t = 0; t < teeth * 2; t++) {
        const a = (t / (teeth * 2)) * Math.PI * 2;
        const r = t % 2 === 0 ? rad : rad * 0.78;
        if (t === 0) uctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else uctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      uctx.closePath();
      uctx.fill();
      uctx.stroke();
      uctx.beginPath();
      uctx.arc(0, 0, rad * 0.34, 0, Math.PI * 2);
      uctx.fillStyle = '#2d2119';
      uctx.fill();
      uctx.stroke();
      uctx.restore();
    }

    // 6. Subtle vertical depth gradient shading toward the bottom of the screen
    const depthGrad = uctx.createLinearGradient(0, 560, 0, BEDROCK_Y);
    depthGrad.addColorStop(0, 'rgba(42, 27, 18, 0.06)');
    depthGrad.addColorStop(0.45, 'rgba(22, 15, 11, 0.28)');
    depthGrad.addColorStop(0.8, 'rgba(13, 10, 10, 0.54)');
    depthGrad.addColorStop(1, 'rgba(7, 6, 7, 0.76)');
    uctx.fillStyle = depthGrad;
    uctx.fillRect(0, 560, WORLD_W, BEDROCK_Y - 560);

    this.undergroundPixels = uctx.getImageData(0, 0, WORLD_W, WORLD_H).data;
    return this.undergroundCanvas;
  }

  private renderInitialCanvas(): void {
    const ctx = this.masterCtx;
    ctx.clearRect(0, 0, WORLD_W, WORLD_H);

    const tileTex = this.scene.textures.get('terrain-tile');
    const tileSrc = tileTex?.getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined;
    const pattern = tileSrc ? ctx.createPattern(tileSrc, 'repeat') : null;
    if (tileSrc && !this.tilePixels) {
      const tw = (tileSrc as HTMLImageElement).naturalWidth || (tileSrc as HTMLCanvasElement).width || 0;
      const th = (tileSrc as HTMLImageElement).naturalHeight || (tileSrc as HTMLCanvasElement).height || 0;
      if (tw > 0 && th > 0) {
        const tmp = document.createElement('canvas');
        tmp.width = tw;
        tmp.height = th;
        const tctx = tmp.getContext('2d');
        if (tctx) {
          tctx.drawImage(tileSrc, 0, 0, tw, th);
          this.tilePixels = tctx.getImageData(0, 0, tw, th).data;
          this.tileW = tw;
          this.tileH = th;
        }
      }
    }

    const underground = this.buildUndergroundBackdrop(tileSrc, pattern);

    // 1. Base ground terrain
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, WORLD_H);
    for (let x = 0; x < WORLD_W; x += 2) {
      ctx.lineTo(x, this.initialHeights[x]);
    }
    ctx.lineTo(WORLD_W - 1, this.initialHeights[WORLD_W - 1]);
    ctx.lineTo(WORLD_W, WORLD_H);
    ctx.closePath();
    ctx.clip();

    ctx.drawImage(underground, 0, 0);

    // Rusted top crust bevel
    ctx.beginPath();
    ctx.moveTo(0, this.initialHeights[0] + 8);
    for (let x = 0; x < WORLD_W; x += 4) {
      ctx.lineTo(x, this.initialHeights[x] + 8);
    }
    ctx.lineWidth = 14;
    ctx.strokeStyle = 'rgba(148, 82, 38, 0.58)';
    ctx.stroke();

    // Crisp 2-pixel warm sunlit rim highlight along top terrain edge
    ctx.beginPath();
    ctx.moveTo(0, this.initialHeights[0] + 1.9);
    for (let x = 0; x < WORLD_W; x += 2) {
      ctx.lineTo(x, this.initialHeights[x] + 1.9);
    }
    ctx.lineWidth = 2.0;
    ctx.strokeStyle = '#ebb672';
    ctx.stroke();
    ctx.restore();

    // Base ground subtle dark 2D vector outline
    ctx.beginPath();
    ctx.moveTo(0, this.initialHeights[0]);
    for (let x = 0; x < WORLD_W; x += 2) {
      ctx.lineTo(x, this.initialHeights[x]);
    }
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#201915';
    ctx.stroke();

    // 2. Render tunnel roofs / overpass bridges
    for (const tun of this.tunnels) {
      this.drawTunnelRoof(ctx, tun, pattern);
    }

    // 3. Render industrial scrap towers & tall gantries
    for (const tw of this.towers) {
      this.drawTower(ctx, tw, pattern);
    }

    // 4. Indestructible steel foundation strip at BEDROCK_Y
    ctx.fillStyle = '#25292e';
    ctx.fillRect(0, BEDROCK_Y, WORLD_W, WORLD_H - BEDROCK_Y);

    ctx.fillStyle = '#181a1d';
    ctx.fillRect(0, BEDROCK_Y + 16, WORLD_W, WORLD_H - BEDROCK_Y - 16);

    // Hazard stripe band along bedrock rim
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, BEDROCK_Y + 5, WORLD_W, 11);
    ctx.clip();
    ctx.fillStyle = '#c47d1b';
    ctx.fillRect(0, BEDROCK_Y + 5, WORLD_W, 11);
    ctx.fillStyle = '#221f1c';
    for (let x = -24; x < WORLD_W + 24; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, BEDROCK_Y + 16);
      ctx.lineTo(x + 12, BEDROCK_Y + 5);
      ctx.lineTo(x + 22, BEDROCK_Y + 5);
      ctx.lineTo(x + 10, BEDROCK_Y + 16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Crisp brushed-steel top-edge highlight on metal floor
    ctx.fillStyle = '#b4c0cc';
    ctx.fillRect(0, BEDROCK_Y + 2, WORLD_W, 2);
    ctx.fillStyle = '#6c7782';
    ctx.fillRect(0, BEDROCK_Y + 4, WORLD_W, 1);

    ctx.fillStyle = '#201915';
    ctx.fillRect(0, BEDROCK_Y, WORLD_W, 1.5);

    // Capture persistent CPU pixel mirror once so cratering & smoothing never call getImageData()
    this.terrainImageData = ctx.getImageData(0, 0, WORLD_W, WORLD_H);
    this.terrainPixels = this.terrainImageData.data;

    // Populate all 16 chunks from masterCanvas
    for (let row = 0; row < CHUNK_ROWS; row++) {
      const sy = row * CHUNK_H;
      for (let col = 0; col < CHUNK_COLS; col++) {
        const sx = col * CHUNK_W;
        const tex = this.chunkTextures[row * CHUNK_COLS + col];
        if (!tex) continue;
        const cctx = tex.getContext();
        cctx.clearRect(0, 0, CHUNK_W, CHUNK_H);
        cctx.drawImage(this.masterCanvas, sx, sy, CHUNK_W, CHUNK_H, 0, 0, CHUNK_W, CHUNK_H);
        tex.refresh();
      }
    }
  }

  private drawTunnelRoof(
    ctx: CanvasRenderingContext2D,
    tun: TunnelSpec,
    pattern: CanvasPattern | null,
  ): void {
    const b = this.barrier;
    const bLeft = Math.floor(b.x - b.width * 0.5) - 1;
    const bRight = Math.ceil(b.x + b.width * 0.5) + 1;

    const spans: { x0: number; x1: number }[] =
      tun.x0 < bLeft && tun.x1 > bRight
        ? [
            { x0: tun.x0, x1: bLeft },
            { x0: bRight, x1: tun.x1 },
          ]
        : [{ x0: tun.x0, x1: tun.x1 }];

    for (const span of spans) {
      this.drawTunnelRoofSpan(ctx, tun, span.x0, span.x1, pattern);
    }
  }

  private drawTunnelRoofSpan(
    ctx: CanvasRenderingContext2D,
    tun: TunnelSpec,
    spanX0: number,
    spanX1: number,
    pattern: CanvasPattern | null,
  ): void {
    if (spanX1 - spanX0 < 4) return;
    ctx.save();
    ctx.beginPath();
    for (let x = spanX0; x <= spanX1; x += 2) {
      const ty = this.getTunnelRoofProfileY(tun, x);
      if (x === spanX0) ctx.moveTo(x, ty);
      else ctx.lineTo(x, ty);
    }
    ctx.lineTo(spanX1, this.getTunnelRoofProfileY(tun, spanX1));
    for (let x = spanX1; x >= spanX0; x -= 2) {
      const by = this.getTunnelCeilingY(tun, x);
      ctx.lineTo(x, by);
    }
    ctx.lineTo(spanX0, this.getTunnelCeilingY(tun, spanX0));
    ctx.closePath();

    ctx.save();
    ctx.clip();

    if (tun.kind === 'overpass') {
      // Clean flat 2D riveted steel bridge girder body matching container/support palette
      ctx.fillStyle = '#4c4641';
      ctx.fillRect(spanX0, tun.roofTopY - 6, spanX1 - spanX0, tun.ceilingY - tun.roofTopY + 18);

      // Subtle horizontal weathering plate band
      ctx.fillStyle = 'rgba(138, 78, 40, 0.22)';
      ctx.fillRect(spanX0, tun.roofTopY + 14, spanX1 - spanX0, 18);

      // Top rusted steel deck flange
      ctx.fillStyle = '#6f4e37';
      ctx.fillRect(spanX0, tun.roofTopY, spanX1 - spanX0, 11);
      ctx.fillStyle = '#201915';
      ctx.fillRect(spanX0, tun.roofTopY + 11, spanX1 - spanX0, 1);

      // Crisp 2-pixel warm top-edge rim highlight (inside top rim)
      ctx.beginPath();
      for (let x = spanX0; x <= spanX1; x += 2) {
        const ty = this.getTunnelRoofProfileY(tun, x) + 1.8;
        if (x === spanX0) ctx.moveTo(x, ty);
        else ctx.lineTo(x, ty);
      }
      ctx.lineWidth = 2.0;
      ctx.strokeStyle = '#e8b36e';
      ctx.stroke();

      // 2D vertical steel I-beam ribs along bridge span
      for (let rx = spanX0 + 28; rx < spanX1 - 14; rx += 36) {
        ctx.fillStyle = '#3d3732';
        ctx.fillRect(rx - 2.5, tun.roofTopY + 12, 5, tun.ceilingY - tun.roofTopY);
        ctx.fillStyle = 'rgba(196, 174, 150, 0.16)';
        ctx.fillRect(rx - 2.5, tun.roofTopY + 12, 1.5, tun.ceilingY - tun.roofTopY);
        ctx.fillStyle = '#201915';
        ctx.fillRect(rx - 3, tun.roofTopY + 12, 1, tun.ceilingY - tun.roofTopY);
        ctx.fillRect(rx + 2, tun.roofTopY + 12, 1, tun.ceilingY - tun.roofTopY);
      }
    } else {
      if (this.undergroundCanvas) {
        ctx.drawImage(this.undergroundCanvas, 0, 0);
      } else if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(spanX0, tun.roofTopY - 10, spanX1 - spanX0, tun.ceilingY - tun.roofTopY + 30);
      } else {
        ctx.fillStyle = '#3d2c22';
        ctx.fillRect(spanX0, tun.roofTopY - 10, spanX1 - spanX0, tun.ceilingY - tun.roofTopY + 30);
      }

      // 2D steel-armored deck plate on citadel or earth crust on mound
      ctx.beginPath();
      for (let x = spanX0; x <= spanX1; x += 4) {
        const ty = this.getTunnelRoofProfileY(tun, x) + 6;
        if (x === spanX0) ctx.moveTo(x, ty);
        else ctx.lineTo(x, ty);
      }
      ctx.lineWidth = 10;
      ctx.strokeStyle = tun.kind === 'citadel' ? '#4d535a' : 'rgba(138, 76, 38, 0.62)';
      ctx.stroke();

      if (tun.kind === 'citadel') {
        ctx.beginPath();
        for (let x = spanX0; x <= spanX1; x += 4) {
          const ty = this.getTunnelRoofProfileY(tun, x) + 11;
          if (x === spanX0) ctx.moveTo(x, ty);
          else ctx.lineTo(x, ty);
        }
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = '#201915';
        ctx.stroke();
      }

      // Crisp 2-pixel warm top-edge rim highlight defining walkable roof surface
      ctx.beginPath();
      for (let x = spanX0; x <= spanX1; x += 2) {
        const ty = this.getTunnelRoofProfileY(tun, x) + 1.8;
        if (x === spanX0) ctx.moveTo(x, ty);
        else ctx.lineTo(x, ty);
      }
      ctx.lineWidth = 2.0;
      ctx.strokeStyle = tun.kind === 'citadel' ? '#dfc194' : '#ebb672';
      ctx.stroke();
    }

    // Crisp 2D arched steel soffit fascia along the tunnel ceiling underside
    ctx.beginPath();
    for (let x = spanX0; x <= spanX1; x += 4) {
      const by = this.getTunnelCeilingY(tun, x) - 3.5;
      if (x === spanX0) ctx.moveTo(x, by);
      else ctx.lineTo(x, by);
    }
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#2d2622';
    ctx.stroke();

    ctx.beginPath();
    for (let x = spanX0; x <= spanX1; x += 4) {
      const by = this.getTunnelCeilingY(tun, x) - 7;
      if (x === spanX0) ctx.moveTo(x, by);
      else ctx.lineTo(x, by);
    }
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#201915';
    ctx.stroke();

    // Rivets along tunnel ceiling beam
    ctx.fillStyle = '#927b63';
    for (let rx = spanX0 + 14; rx < spanX1 - 10; rx += 22) {
      const ry = this.getTunnelCeilingY(tun, rx) - 3.8;
      ctx.beginPath();
      ctx.arc(rx, ry, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Subtle 2D vector outline around roof & arch ceiling
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#201915';
    ctx.stroke();
    ctx.restore();
  }

  private drawTower(
    ctx: CanvasRenderingContext2D,
    tw: TowerSpec,
    _pattern: CanvasPattern | null,
  ): void {
    const x0 = Math.floor(tw.x - tw.width * 0.5);
    const x1 = Math.ceil(tw.x + tw.width * 0.5);
    const topY = Math.floor(tw.baseY - tw.height);
    const botY = Math.ceil(tw.baseY + 8);

    // Build exact polygon matching mask silhouette
    const buildPoly = () => {
      ctx.beginPath();
      if (tw.style === 'smokestack') {
        const rimH = Math.round(tw.height * 0.08);
        const taperBot = Math.round(tw.height * 0.65);
        ctx.moveTo(x0, topY);
        ctx.lineTo(x1, topY);
        ctx.lineTo(x1, topY + rimH);
        ctx.lineTo(x1 - 13, topY + rimH + 2);
        ctx.lineTo(x1 - 4, topY + taperBot);
        ctx.lineTo(x1, botY);
        ctx.lineTo(x0, botY);
        ctx.lineTo(x0 + 4, topY + taperBot);
        ctx.lineTo(x0 + 13, topY + rimH + 2);
        ctx.lineTo(x0, topY + rimH);
      } else if (tw.style === 'gantry') {
        const capH = Math.round(tw.height * 0.14);
        const midTop = topY + Math.round(tw.height * 0.52);
        const midBot = topY + Math.round(tw.height * 0.60);
        ctx.moveTo(x0, topY);
        ctx.lineTo(x1, topY);
        ctx.lineTo(x1, topY + capH);
        ctx.lineTo(x1 - 9, topY + capH);
        ctx.lineTo(x1 - 9, midTop);
        ctx.lineTo(x1 - 1, midTop);
        ctx.lineTo(x1 - 1, midBot);
        ctx.lineTo(x1 - 5, midBot);
        ctx.lineTo(x1 - 5, botY);
        ctx.lineTo(x0 + 5, botY);
        ctx.lineTo(x0 + 5, midBot);
        ctx.lineTo(x0 + 1, midBot);
        ctx.lineTo(x0 + 1, midTop);
        ctx.lineTo(x0 + 9, midTop);
        ctx.lineTo(x0 + 9, topY + capH);
        ctx.lineTo(x0, topY + capH);
      } else if (tw.style === 'watchtower') {
        const capH = Math.round(tw.height * 0.12);
        ctx.moveTo(x0, topY);
        ctx.lineTo(x1, topY);
        ctx.lineTo(x1, topY + capH);
        ctx.lineTo(x1 - 5, topY + capH);
        ctx.lineTo(x1 - 5, botY);
        ctx.lineTo(x0 + 5, botY);
        ctx.lineTo(x0 + 5, topY + capH);
        ctx.lineTo(x0, topY + capH);
      } else {
        const capH = Math.round(tw.height * 0.14);
        ctx.moveTo(x0 + 3, topY);
        ctx.lineTo(x1 - 3, topY);
        ctx.lineTo(x1 - 3, topY + capH);
        ctx.lineTo(x1, topY + capH);
        ctx.lineTo(x1, botY);
        ctx.lineTo(x0, botY);
        ctx.lineTo(x0, topY + capH);
        ctx.lineTo(x0 + 3, topY + capH);
      }
      ctx.closePath();
    };

    ctx.save();
    buildPoly();
    ctx.save();
    ctx.clip();

    // Clean flat 2D weathered metal plate base matching containers & trestle supports
    ctx.fillStyle = tw.style === 'gantry' ? '#4d4742' : '#52453b';
    ctx.fillRect(x0, topY, tw.width, tw.height + 10);

    // Subtle rusted plate weathering bands
    ctx.fillStyle = 'rgba(138, 76, 38, 0.28)';
    for (let wy = topY + 18; wy < botY; wy += 44) {
      ctx.fillRect(x0, wy, tw.width, 16);
    }

    // Flat 2D stepped cel-shading edge strips (replaces muddy 3D cylinder gradient)
    ctx.fillStyle = 'rgba(202, 174, 144, 0.18)';
    ctx.fillRect(x0, topY, 10, tw.height + 10);
    ctx.fillStyle = 'rgba(22, 17, 14, 0.24)';
    ctx.fillRect(x1 - 10, topY, 10, tw.height + 10);

    // Central structural vertical spine with subtle 1px edges
    ctx.fillStyle = '#3c342e';
    ctx.fillRect(tw.x - 3, topY + 14, 6, tw.height - 16);
    ctx.fillStyle = 'rgba(32, 25, 21, 0.65)';
    ctx.fillRect(tw.x - 3, topY + 14, 1, tw.height - 16);
    ctx.fillRect(tw.x + 2, topY + 14, 1, tw.height - 16);

    // Horizontal steel plate tiers & 2D framed girder X-bracing
    for (let py = topY + 34; py < botY - 8; py += 38) {
      // Diagonal 2D girder X-bracing with gusset plates on tall gantry tiers
      if (tw.style === 'gantry' && py + 38 < botY) {
        const bxL = x0 + 11;
        const bxR = x1 - 11;
        const byT = py + 2;
        const byB = py + 35;

        // Outer subtle outline of struts
        ctx.lineCap = 'butt';
        ctx.strokeStyle = '#201915';
        ctx.lineWidth = 6.2;
        ctx.beginPath();
        ctx.moveTo(bxL, byT);
        ctx.lineTo(bxR, byB);
        ctx.moveTo(bxR, byT);
        ctx.lineTo(bxL, byB);
        ctx.stroke();

        // Inner steel strut fill
        ctx.strokeStyle = '#6c6258';
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.moveTo(bxL, byT);
        ctx.lineTo(bxR, byB);
        ctx.moveTo(bxR, byT);
        ctx.lineTo(bxL, byB);
        ctx.stroke();

        // Center gusset plate
        ctx.fillStyle = '#8b6a3b';
        ctx.fillRect(tw.x - 5, (byT + byB) * 0.5 - 4, 10, 8);
        ctx.strokeStyle = '#201915';
        ctx.lineWidth = 1;
        ctx.strokeRect(tw.x - 5, (byT + byB) * 0.5 - 4, 10, 8);
      }

      // Horizontal steel plate seam + subtle 1px highlight
      ctx.fillStyle = '#201915';
      ctx.fillRect(x0, py, tw.width, 1.2);
      ctx.fillStyle = 'rgba(202, 178, 152, 0.22)';
      ctx.fillRect(x0, py + 1.2, tw.width, 1);

      // Rivet dots below seam
      ctx.fillStyle = '#9c846b';
      for (let rx = x0 + 10; rx <= x1 - 10; rx += 14) {
        ctx.beginPath();
        ctx.arc(rx, py + 5.5, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subtle 2D vector surface wear: faint rust streaks, light edge scratches, and minimal stencil decals
    const rand = this.createSeededRng(this.seedOffset * 31 + Math.round(tw.x));

    // Faint vertical rust streaks dripping from seam rivets & upper collar
    for (let sIdx = 0; sIdx < 6; sIdx++) {
      const rx = x0 + 10 + rand() * Math.max(8, tw.width - 20);
      const ry = topY + 8 + rand() * Math.max(20, tw.height * 0.65);
      const rw = 1.6 + rand() * 1.8;
      const rh = 14 + rand() * 20;
      const streakGrad = ctx.createLinearGradient(0, ry, 0, ry + rh);
      streakGrad.addColorStop(0, 'rgba(136, 58, 22, 0.34)');
      streakGrad.addColorStop(0.55, 'rgba(122, 50, 20, 0.16)');
      streakGrad.addColorStop(1, 'rgba(122, 50, 20, 0)');
      ctx.fillStyle = streakGrad;
      ctx.beginPath();
      ctx.moveTo(rx - rw * 0.5, ry);
      ctx.lineTo(rx + rw * 0.5, ry);
      ctx.lineTo(rx + rw * 0.18, ry + rh);
      ctx.lineTo(rx - rw * 0.18, ry + rh);
      ctx.closePath();
      ctx.fill();
    }

    // Light edge scratches along side bevels & plate corners
    ctx.lineCap = 'round';
    for (let cIdx = 0; cIdx < 6; cIdx++) {
      const onLeft = cIdx % 2 === 0;
      const sx = onLeft ? x0 + 5 + rand() * 10 : x1 - 5 - rand() * 10;
      const sy = topY + 24 + rand() * Math.max(24, tw.height - 44);
      const len = 6 + rand() * 7;
      const ang = (onLeft ? -0.28 : 0.28) + (rand() - 0.5) * 0.32;
      const ex = sx + (onLeft ? 1 : -1) * Math.cos(ang) * len;
      const ey = sy + Math.sin(ang) * len;

      ctx.strokeStyle = 'rgba(20, 15, 12, 0.24)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(sx, sy + 1);
      ctx.lineTo(ex, ey + 1);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(226, 232, 238, 0.30)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }

    // Minimal stencil decal on upper-mid plate bay
    const isLeftSide = tw.x < WORLD_W * 0.5;
    const stencilText =
      tw.style === 'smokestack'
        ? isLeftSide
          ? 'STK-01'
          : 'STK-02'
        : tw.style === 'gantry'
          ? isLeftSide
            ? 'GNT-01'
            : 'GNT-02'
          : tw.style === 'watchtower'
            ? isLeftSide
              ? 'WT-01'
              : 'WT-02'
            : 'BNK-01';
    const stencilY =
      tw.style === 'gantry'
        ? topY + Math.round(tw.height * 0.68)
        : topY + Math.round(tw.height * 0.30);

    ctx.save();
    ctx.fillStyle = 'rgba(236, 222, 198, 0.28)';
    ctx.font = 'bold 9px "ChakraPetch", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(stencilText, tw.x, stencilY);
    // Tiny stencil accent bar above/below code
    ctx.fillStyle = 'rgba(232, 178, 92, 0.25)';
    ctx.fillRect(tw.x - 12, stencilY - 7, 24, 1.5);
    ctx.restore();

    // Industrial hazard bands near top (and mid-deck for multi-tier gantries)
    if (tw.style !== 'bunker') {
      const bands = tw.style === 'gantry' ? [0.11, 0.54] : [0.14];
      for (const bFrac of bands) {
        const bandY = topY + Math.round(tw.height * bFrac);
        ctx.fillStyle = '#c48224';
        ctx.fillRect(x0, bandY, tw.width, 8);
        ctx.fillStyle = '#241d18';
        for (let hx = x0 - 12; hx < x1 + 12; hx += 15) {
          ctx.beginPath();
          ctx.moveTo(hx, bandY + 8);
          ctx.lineTo(hx + 6, bandY);
          ctx.lineTo(hx + 11, bandY);
          ctx.lineTo(hx + 5, bandY + 8);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#201915';
        ctx.fillRect(x0, bandY, tw.width, 1);
        ctx.fillRect(x0, bandY + 8, tw.width, 1);
      }
    }

    // Gantry mid-tier catwalk shelf 2px warm rim highlight
    if (tw.style === 'gantry') {
      const midTop = topY + Math.round(tw.height * 0.52);
      ctx.fillStyle = '#e0ab6a';
      ctx.fillRect(x0 + 1, midTop + 1, tw.width - 2, 1.8);
    }

    // Rusted top armor cap & crisp 2-pixel warm top rim highlight
    ctx.fillStyle = '#734a30';
    ctx.fillRect(x0, topY, tw.width, 7);
    ctx.fillStyle = '#ebb672';
    ctx.fillRect(x0, topY + 1.2, tw.width, 2.0);
    ctx.fillStyle = '#201915';
    ctx.fillRect(x0, topY + 7, tw.width, 1);

    ctx.restore();

    buildPoly();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#201915';
    ctx.stroke();
    ctx.restore();
  }

  private renderTunnelBackdrop(): void {
    if (this.tunnelBgGfx) {
      this.tunnelBgGfx.destroy();
    }
    const g = this.scene.add.graphics().setDepth(6);
    this.tunnelBgGfx = g;

    for (const tun of this.tunnels) {
      const pad = 6;
      const x0 = tun.x0 - pad;
      const x1 = tun.x1 + pad;
      const topY = tun.ceilingY - 12;
      const botY = tun.floorY + 8;

      // Shadowed recessed back-wall plate inside tunnel
      g.fillStyle(0x211914, 0.58);
      g.fillRect(x0 + 8, topY, x1 - x0 - 16, botY - topY);

      // Vertical recessed steel H-beam support pillars (behind tanks)
      const span = tun.x1 - tun.x0;
      const pillarCount = span > 260 ? 4 : 2;
      for (let i = 0; i < pillarCount; i++) {
        const px =
          pillarCount === 2
            ? i === 0
              ? tun.x0 + 16
              : tun.x1 - 28
            : tun.x0 + 20 + (i * (span - 52)) / (pillarCount - 1);
        g.fillStyle(0x312822, 0.88);
        g.fillRect(px, topY, 12, botY - topY);
        g.fillStyle(0x463a31, 0.7);
        g.fillRect(px + 2, topY, 3, botY - topY);
        g.lineStyle(1.1, 0x1b1511, 0.85);
        g.strokeRect(px, topY, 12, botY - topY);

        // 2D gusset bracket at top of pillar
        const dir = i === 0 ? 1 : -1;
        const bx = dir === 1 ? px + 12 : px;
        g.fillStyle(0x3b3028, 0.9);
        g.beginPath();
        g.moveTo(bx, topY + 26);
        g.lineTo(bx + dir * 20, topY + 4);
        g.lineTo(bx, topY + 4);
        g.closePath();
        g.fillPath();
        g.lineStyle(1, 0x1b1511, 0.8);
        g.strokePath();
      }
    }
  }

  public getMaterialAt(x: number, y: number): number {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= WORLD_W || iy < 0) return 0;
    if (iy >= WORLD_H) return 2;
    return this.mask[iy * WORLD_W + ix];
  }

  public isSolid(x: number, y: number): boolean {
    return this.getMaterialAt(x, y) !== 0;
  }

  public getBarrierIntegrityPct(segments: BarrierSegment[] = []): number {
    if (segments.length === 0) return 0;
    const totalMax = segments.reduce((acc, s) => acc + s.maxHp, 0);
    if (totalMax <= 0) return 0;
    const totalHp = segments.reduce((acc, s) => acc + Math.max(0, s.hp), 0);
    return Math.round(Phaser.Math.Clamp((totalHp / totalMax) * 100, 0, 100));
  }

  public getArmoredIntegrityPct(blocks: ArmoredBlockEntity[] = []): number {
    if (this.armoredBlocks.length === 0) return 100;
    if (blocks.length === 0) return 0;
    const totalMax = this.armoredBlocks.length * 95;
    const totalHp = blocks.reduce((acc, b) => acc + Math.max(0, b.hp), 0);
    return Math.round(Phaser.Math.Clamp((totalHp / totalMax) * 100, 0, 100));
  }

  public isBarrierBreached(segments: BarrierSegment[] = []): boolean {
    if (!this.barrier) return false;
    const expectedLevels = this.barrier.levels ?? 4;
    const aliveLevels = segments.filter((s) => s.hp > 0).length;
    return aliveLevels < expectedLevels;
  }

  public getInitialHeight(x: number): number {
    const ix = Phaser.Math.Clamp(Math.round(x), 0, WORLD_W - 1);
    return this.initialHeights[ix];
  }

  /**
   * Finds the highest solid surface at or below `fromY` (scanning downward from `fromY`).
   */
  public findSurfaceBelow(x: number, fromY: number): number {
    const ix = Phaser.Math.Clamp(Math.round(x), 0, WORLD_W - 1);
    const startY = Phaser.Math.Clamp(Math.floor(fromY), 0, WORLD_H - 1);
    for (let y = startY; y < WORLD_H; y++) {
      if (this.mask[y * WORLD_W + ix] !== 0) {
        return y;
      }
    }
    return BEDROCK_Y;
  }

  /**
   * Samples walkable ground surface at `colX` near `footY`, ignoring vertical walls
   * and tunnel ceilings overhead so tanks never levitate up walls.
   */
  private sampleWalkableColumn(colX: number, footY: number, maxClimbUp: number): number | null {
    const scanStart = Math.max(0, Math.floor(footY - maxClimbUp));
    let y = scanStart;

    // If scanStart is solid (could be inside a wall or low overhang), scan down for air first
    if (this.mask[y * WORLD_W + colX] !== 0) {
      const airLimit = Math.min(WORLD_H - 1, Math.ceil(footY + 8));
      let foundAir = false;
      while (y <= airLimit) {
        if (this.mask[y * WORLD_W + colX] === 0) {
          foundAir = true;
          break;
        }
        y++;
      }
      if (!foundAir) {
        return null; // Solid wall column, not walkable ground
      }
    }

    for (; y < WORLD_H; y++) {
      if (this.mask[y * WORLD_W + colX] !== 0) {
        return y;
      }
    }
    return BEDROCK_Y;
  }

  private median3Opt(a: number, b: number, c: number): number {
    // Values >= 0 are valid; -1 means null
    const ha = a >= 0;
    const hb = b >= 0;
    const hc = c >= 0;
    if (ha && hb && hc) {
      if (a <= b) {
        return b <= c ? b : a <= c ? c : a;
      }
      return a <= c ? a : b <= c ? c : b;
    }
    if (ha && hb) return a < b ? a : b;
    if (ha && hc) return a < c ? a : c;
    if (hb && hc) return b < c ? b : c;
    if (ha) return a;
    if (hb) return b;
    if (hc) return c;
    return -1;
  }

  /**
   * Queries ground support across a horizontal tread span centered at `centerX`,
   * using 7-point multi-probe sampling so 1px jagged lips don't pop the tank
   * and treads pitch smoothly into and out of craters.
   * Returns `{ supported, groundY, slopeAngle }`.
   */
  public querySupport(
    centerX: number,
    footY: number,
    halfSpan: number,
    maxClimbUp = 38,
  ): { supported: boolean; groundY: number; slopeAngle: number } {
    const offsets = this.supportOffsets;
    const samples = this.supportSamples;
    let minValid = Infinity;
    let validCount = 0;

    for (let i = 0; i < 7; i++) {
      let colX = Math.round(centerX + halfSpan * offsets[i]);
      if (colX < 0) colX = 0;
      else if (colX >= WORLD_W) colX = WORLD_W - 1;
      const y = this.sampleWalkableColumn(colX, footY, maxClimbUp);
      if (y !== null) {
        samples[i] = y;
        validCount++;
        if (y < minValid) minValid = y;
      } else {
        samples[i] = -1;
      }
    }

    if (validCount === 0) {
      let midX = Math.round(centerX);
      if (midX < 0) midX = 0;
      else if (midX >= WORLD_W) midX = WORLD_W - 1;
      const fallbackY = this.findSurfaceBelow(midX, footY);
      return {
        supported: fallbackY <= footY + 4.0,
        groundY: fallbackY,
        slopeAngle: 0,
      };
    }

    const leftY = this.median3Opt(samples[0], samples[1], samples[2]);
    const midY = this.median3Opt(samples[2], samples[3], samples[4]);
    const rightY = this.median3Opt(samples[4], samples[5], samples[6]);

    let supportY: number;
    if (leftY >= 0 && rightY >= 0) {
      const chordY = (leftY + rightY) * 0.5;
      supportY = midY >= 0 ? (chordY < midY + 2 ? chordY : midY + 2) : chordY;
    } else {
      supportY = minValid;
    }

    const supported = supportY <= footY + 4.0;

    let slopeAngle = 0;
    const spanDist = halfSpan * 0.96 > 1 ? halfSpan * 0.96 : 1;
    if (leftY >= 0 && rightY >= 0) {
      slopeAngle = Math.atan2(rightY - leftY, spanDist);
    } else if (leftY >= 0 && midY >= 0) {
      slopeAngle = Math.atan2(midY - leftY, spanDist * 0.5);
    } else if (midY >= 0 && rightY >= 0) {
      slopeAngle = Math.atan2(rightY - midY, spanDist * 0.5);
    }
    if (slopeAngle < -0.54) slopeAngle = -0.54;
    else if (slopeAngle > 0.54) slopeAngle = 0.54;

    return { supported, groundY: supportY, slopeAngle };
  }

  /**
   * Checks whether a tank at `footY` moving horizontally toward `nextX` in direction `moveDir`
   * can step up any crater slope and has enough vertical headroom to fit through tunnels/archways.
   */
  public canTankMove(nextX: number, moveDir: number, footY: number, maxStepPx = 28): boolean {
    const centerCol = Phaser.Math.Clamp(Math.round(nextX), 8, WORLD_W - 9);
    const innerCol = Phaser.Math.Clamp(Math.round(nextX + moveDir * 13), 8, WORLD_W - 9);
    const outerCol = Phaser.Math.Clamp(Math.round(nextX + moveDir * 24), 8, WORLD_W - 9);

    const gyCenter = this.sampleWalkableColumn(centerCol, footY, maxStepPx);
    if (gyCenter === null || footY - gyCenter > maxStepPx) {
      return false;
    }

    const gyInner = this.sampleWalkableColumn(innerCol, footY, maxStepPx + 18);
    if (gyInner === null) {
      return false;
    }
    if (gyCenter - gyInner > 26) {
      return false; // Steep vertical cliff > ~63 deg right ahead of center
    }

    const gyOuter = this.sampleWalkableColumn(outerCol, footY, maxStepPx + 34);
    if (gyOuter === null) {
      return false; // Tall wall right at front nose
    }
    if (gyCenter - gyOuter > 46) {
      return false; // Continuous wall steeper than ~62 deg across nose span
    }

    // Check vertical tank body clearance above the ground across center & front probes
    const probeCols = [centerCol, innerCol, outerCol];
    const probeGrounds = [gyCenter, gyInner, gyOuter];
    for (let i = 0; i < probeCols.length; i++) {
      const px = probeCols[i];
      const gy = probeGrounds[i];
      let solidBodyHits = 0;
      const minClearY = Math.max(0, Math.floor(gy - 44));
      const maxClearY = Math.max(0, Math.floor(gy - 14));
      for (let y = minClearY; y <= maxClearY; y++) {
        if (this.mask[y * WORLD_W + px] !== 0) {
          solidBodyHits++;
        }
      }
      if (solidBodyHits >= 10) {
        return false; // Tunnel ceiling or thick overhang too low for tank hull
      }
    }

    return true;
  }

  public carveCrater(
    cx: number,
    cy: number,
    radius: number,
    shellType: ShellType = 'he',
  ): { touchedArmored: boolean; carvedArmored: number; carvedNormal: number } {
    const isAcid = shellType === 'acid';
    const stainR = 38;
    const smoothPad = Math.max(26, Math.ceil(radius * 0.52));
    const rOuter = Math.ceil(Math.max(radius, isAcid ? stainR + 4 : 0) + smoothPad);
    const x0 = Math.max(0, Math.floor(cx - rOuter));
    const x1 = Math.min(WORLD_W - 1, Math.ceil(cx + rOuter));
    const y0 = Math.max(0, Math.floor(cy - rOuter));
    const y1 = Math.min(BEDROCK_Y - 1, Math.ceil(cy + rOuter));

    const boxW = x1 - x0 + 1;
    const boxH = y1 - y0 + 1;
    if (boxW <= 0 || boxH <= 0) {
      return { touchedArmored: false, carvedArmored: 0, carvedNormal: 0 };
    }

    const boxSize = boxW * boxH;
    this.ensureScratch2D(boxSize);
    this.ensureScratch1D(boxW);

    // Snapshot pre-explosion mask inside the crater box
    const oldMask = this.scratchOldMask;
    for (let ly = 0; ly < boxH; ly++) {
      const rowOff = (y0 + ly) * WORLD_W + x0;
      oldMask.set(this.mask.subarray(rowOff, rowOff + boxW), ly * boxW);
    }

    const phase = (cx * 0.13 + cy * 0.07) % (Math.PI * 2);
    const smoothRadius = (angle: number): number =>
      radius + Math.sin(angle * 3 + phase) * 1.4 + Math.cos(angle * 5 - phase) * 0.8;

    let touchedArmored = false;
    let carvedArmored = 0;
    let carvedNormal = 0;

    // 1. Carve smooth bowl crater (Acid etches a small shallow surface crater with zero barrier/armor penetration)
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const distSq = dx * dx + dy * dy;
        const mat = this.mask[y * WORLD_W + x];
        if (mat === 0 || mat === 2) continue;

        if (isAcid) {
          if (mat === 1) {
            const ang = Math.atan2(dy, dx);
            const jitter = 1 + Math.sin(ang * 4 + phase) * 0.07 + Math.cos(ang * 7 - phase) * 0.04;
            const flare = dy < 0 ? Math.min(radius * 0.25, -dy * 0.24) : 0;
            const acidRx = (Math.max(12, radius) + flare) * jitter;
            const acidRy = Math.max(8, radius * 0.65) * jitter;
            if ((dx * dx) / (acidRx * acidRx) + (dy * dy) / (acidRy * acidRy) <= 1.0) {
              this.mask[y * WORLD_W + x] = 0;
              carvedNormal++;
            }
          }
          continue;
        }

        const ang = Math.atan2(dy, dx);
        const effR = smoothRadius(ang);

        if (mat === 4) {
          if (distSq <= effR * effR) touchedArmored = true;
          const armorR = effR * (shellType === 'ap' ? 0.85 : 0.36);
          if (distSq <= armorR * armorR) {
            this.mask[y * WORLD_W + x] = 0;
            carvedArmored++;
          }
        } else if (mat === 1 && dy < 0) {
          const flare = Math.min(radius * 0.35, -dy * 0.32);
          const rx = effR + flare;
          if ((dx * dx) / (rx * rx) + (dy * dy) / (effR * effR) <= 1.0) {
            this.mask[y * WORLD_W + x] = 0;
            carvedNormal++;
          }
        } else {
          if (distSq <= effR * effR) {
            this.mask[y * WORLD_W + x] = 0;
            carvedNormal++;
          }
        }
      }
    }

    // 2. 2D morphological smoothing & crater rim slope relaxation for normal ground (mat === 1)
    if (carvedNormal > 0 && boxW >= 6 && boxH >= 6) {
      let bufA = this.scratchBufA;
      let bufB = this.scratchBufB;
      for (let ly = 0; ly < boxH; ly++) {
        const rowOff = (y0 + ly) * WORLD_W + x0;
        bufA.set(this.mask.subarray(rowOff, rowOff + boxW), ly * boxW);
      }
      bufB.set(bufA.subarray(0, boxSize));

      for (let pass = 0; pass < 3; pass++) {
        for (let ly = 2; ly < boxH - 2; ly++) {
          for (let lx = 2; lx < boxW - 2; lx++) {
            const idx = ly * boxW + lx;
            const cur = bufA[idx];
            if (cur === 2 || cur === 3 || cur === 4) {
              bufB[idx] = cur;
              continue;
            }

            let solidCount = 0;
            let hasMat1Near = false;
            for (let oy = -2; oy <= 2; oy++) {
              const rOff = (ly + oy) * boxW + lx;
              for (let ox = -2; ox <= 2; ox++) {
                const v = bufA[rOff + ox];
                if (v !== 0) {
                  solidCount++;
                  if (v === 1 && ox >= -1 && ox <= 1 && oy >= -1 && oy <= 1) {
                    hasMat1Near = true;
                  }
                }
              }
            }

            if (cur === 1 && solidCount <= 11) {
              bufB[idx] = 0;
            } else if (cur === 0 && solidCount >= 16 && hasMat1Near) {
              bufB[idx] = 1;
            } else {
              bufB[idx] = cur;
            }
          }
        }
        const tmp = bufA;
        bufA = bufB;
        bufB = tmp;
      }

      for (let ly = 0; ly < boxH; ly++) {
        const rowOff = (y0 + ly) * WORLD_W + x0;
        this.mask.set(bufA.subarray(ly * boxW, ly * boxW + boxW), rowOff);
      }

      // 3. Crater rim slope relaxation (bevels steep upper lips into smooth ~45 deg ramps)
      const surfY = this.scratchSurfY;
      const origSurfY = this.scratchOrigSurfY;
      const locked = this.scratchLocked;
      locked.fill(0, 0, boxW);

      for (let lx = 0; lx < boxW; lx++) {
        const gx = x0 + lx;
        if (lx <= 1 || lx >= boxW - 2) {
          locked[lx] = 1;
        }
        if (y0 > 0 && this.mask[(y0 - 1) * WORLD_W + gx] !== 0) {
          locked[lx] = 1; // Tall wall/tower extends above crater band
        }

        let foundY = -1;
        for (let gy = y0; gy <= y1; gy++) {
          const m = this.mask[gy * WORLD_W + gx];
          if (m !== 0) {
            foundY = gy;
            if (m === 3 || m === 4 || m === 2) {
              locked[lx] = 1;
            }
            break;
          }
        }

        if (foundY === -1) {
          surfY[lx] = y1 + 1;
          locked[lx] = 1;
        } else {
          surfY[lx] = foundY;

          // Clear fragile thin overhanging crust (<=10px thick over small <36px air pocket)
          if (!locked[lx]) {
            let crustEnd = foundY;
            while (crustEnd <= y1 && crustEnd - foundY <= 10 && this.mask[crustEnd * WORLD_W + gx] === 1) {
              crustEnd++;
            }
            if (crustEnd - foundY <= 10 && crustEnd <= y1 && this.mask[crustEnd * WORLD_W + gx] === 0) {
              let airEnd = crustEnd;
              while (airEnd <= Math.min(BEDROCK_Y - 1, crustEnd + 40) && this.mask[airEnd * WORLD_W + gx] === 0) {
                airEnd++;
              }
              if (airEnd - crustEnd < 36) {
                for (let cyClear = foundY; cyClear < crustEnd; cyClear++) {
                  this.mask[cyClear * WORLD_W + gx] = 0;
                }
                surfY[lx] = airEnd;
              }
            }
          }
        }
        origSurfY[lx] = surfY[lx];
      }

      const MAX_SLOPE = 1.05;
      for (let iter = 0; iter < 26; iter++) {
        for (let lx = 2; lx < boxW - 2; lx++) {
          if (locked[lx] || locked[lx - 1]) continue;
          const diff = surfY[lx - 1] - surfY[lx];
          if (diff > MAX_SLOPE) {
            surfY[lx] += (surfY[lx - 1] - MAX_SLOPE - surfY[lx]) * 0.6;
          }
        }
        for (let lx = boxW - 3; lx >= 2; lx--) {
          if (locked[lx] || locked[lx + 1]) continue;
          const diff = surfY[lx + 1] - surfY[lx];
          if (diff > MAX_SLOPE) {
            surfY[lx] += (surfY[lx + 1] - MAX_SLOPE - surfY[lx]) * 0.6;
          }
        }
      }

      // Gentle 1D shoulder rounding on unlocked rim profile
      const smoothBuf = this.scratchSmoothBuf;
      smoothBuf.set(surfY.subarray(0, boxW));
      for (let pass = 0; pass < 3; pass++) {
        for (let lx = 2; lx < boxW - 2; lx++) {
          if (locked[lx] || locked[lx - 1] || locked[lx + 1]) {
            smoothBuf[lx] = surfY[lx];
            continue;
          }
          if (Math.abs(surfY[lx] - surfY[lx - 1]) > 16 || Math.abs(surfY[lx] - surfY[lx + 1]) > 16) {
            smoothBuf[lx] = surfY[lx];
            continue;
          }
          const avg = surfY[lx - 1] * 0.2 + surfY[lx] * 0.6 + surfY[lx + 1] * 0.2;
          smoothBuf[lx] = Math.max(origSurfY[lx] - 3, avg);
        }
        surfY.set(smoothBuf.subarray(0, boxW));
      }

      for (let lx = 2; lx < boxW - 2; lx++) {
        if (locked[lx]) continue;
        const gx = x0 + lx;
        const origY = Math.round(origSurfY[lx]);
        const newY = Phaser.Math.Clamp(Math.round(surfY[lx]), y0, y1 + 1);
        if (newY > origY) {
          for (let gy = origY; gy < newY && gy <= y1; gy++) {
            if (this.mask[gy * WORLD_W + gx] === 1) {
              this.mask[gy * WORLD_W + gx] = 0;
              carvedNormal++;
            }
          }
        } else if (newY < origY) {
          for (let gy = newY; gy < origY && gy <= y1; gy++) {
            if (this.mask[gy * WORLD_W + gx] === 0) {
              this.mask[gy * WORLD_W + gx] = 1;
            }
          }
        }
      }
    }

    // 4. Pixel-exact persistent buffer sync with smooth dark vector outline & scorch/acid rim (zero getImageData)
    const data = this.terrainPixels;

    const MAX_CHAMFER = 24; // 12px in half-pixel units
    const airDist = this.scratchAirDist;
    const carvedDist = this.scratchCarvedDist;
    airDist.fill(MAX_CHAMFER, 0, boxSize);
    carvedDist.fill(MAX_CHAMFER, 0, boxSize);

    let anyNewlyCarved = false;
    for (let ly = 0; ly < boxH; ly++) {
      const gy = y0 + ly;
      const rowMask = gy * WORLD_W + x0;
      const rowLocal = ly * boxW;
      for (let lx = 0; lx < boxW; lx++) {
        const idx = rowLocal + lx;
        const curMat = this.mask[rowMask + lx];
        if (curMat === 0) {
          airDist[idx] = 0;
          if (oldMask[idx] !== 0) {
            carvedDist[idx] = 0;
            anyNewlyCarved = true;
          }
        }
      }
    }

    if (!anyNewlyCarved && touchedArmored) {
      // Seed scorch zone at armor impact point even if armor wasn't pierced
      const rScorchSq = Math.max(16, radius * 0.45) ** 2;
      for (let ly = 0; ly < boxH; ly++) {
        const dy = y0 + ly - cy;
        for (let lx = 0; lx < boxW; lx++) {
          const dx = x0 + lx - cx;
          if (dx * dx + dy * dy <= rScorchSq) {
            carvedDist[ly * boxW + lx] = 0;
          }
        }
      }
    }

    this.propagateChamferDist(airDist, boxW, boxH);
    this.propagateChamferDist(carvedDist, boxW, boxH);

    for (let ly = 0; ly < boxH; ly++) {
      const gy = y0 + ly;
      const rowMask = gy * WORLD_W + x0;
      const rowLocal = ly * boxW;
      for (let lx = 0; lx < boxW; lx++) {
        const idx = rowLocal + lx;
        const worldIdx = rowMask + lx;
        const p = worldIdx * 4;
        const mat = this.mask[worldIdx];

        if (mat === 0) {
          data[p + 3] = 0;
          continue;
        }

        const gx = x0 + lx;
        // Fill newly added concave smoothing pixels with matched underground texture
        if (data[p + 3] === 0) {
          this.writeUndergroundRgb(data, p, gx, gy);
          data[p + 3] = 255;
        }

        if (isAcid) {
          const distToImpact = Math.hypot(gx - cx, gy - cy);
          if (distToImpact <= stainR) {
            const ad = airDist[idx];
            if (ad <= 18) {
              const falloff = Phaser.Math.Clamp(1 - distToImpact / stainR, 0, 1);
              const topFacing = ad <= 6 ? this.isTopFacingSurface(gx, gy) : false;
              if (ad <= 2) {
                data[p] = Math.round(data[p] * 0.28 + 18 * 0.72);
                data[p + 1] = Math.round(data[p + 1] * 0.28 + 42 * 0.72);
                data[p + 2] = Math.round(data[p + 2] * 0.28 + 12 * 0.72);
              } else if (ad <= 6 && topFacing) {
                const blend = 0.45 + falloff * 0.42;
                data[p] = Math.round(data[p] * (1 - blend) + 125 * blend);
                data[p + 1] = Math.round(data[p + 1] * (1 - blend) + 255 * blend);
                data[p + 2] = Math.round(data[p + 2] * (1 - blend) + 74 * blend);
              } else {
                const blend = falloff * (ad <= 8 ? 0.58 : 0.32);
                data[p] = Math.round(data[p] * (1 - blend) + 72 * blend);
                data[p + 1] = Math.round(data[p + 1] * (1 - blend) + 215 * blend);
                data[p + 2] = Math.round(data[p + 2] * (1 - blend) + 46 * blend);
              }
            }
          }
          continue;
        }

        const cd = carvedDist[idx];
        if (cd <= 20) {
          const ad = airDist[idx];
          const topFacing = ad <= 6 ? this.isTopFacingSurface(gx, gy) : false;
          if (mat === 4) {
            if (ad <= 2) {
              data[p] = Math.round(data[p] * 0.25 + 18 * 0.75);
              data[p + 1] = Math.round(data[p + 1] * 0.25 + 21 * 0.75);
              data[p + 2] = Math.round(data[p + 2] * 0.25 + 26 * 0.75);
            } else if (ad <= 6 && topFacing) {
              const hr = shellType === 'ap' ? 140 : 206;
              const hg = shellType === 'ap' ? 210 : 218;
              const hb = shellType === 'ap' ? 240 : 230;
              data[p] = Math.round(data[p] * 0.35 + hr * 0.65);
              data[p + 1] = Math.round(data[p + 1] * 0.35 + hg * 0.65);
              data[p + 2] = Math.round(data[p + 2] * 0.35 + hb * 0.65);
            } else if (ad <= 4) {
              data[p] = Math.min(255, Math.round(data[p] * 0.55 + (shellType === 'ap' ? 28 : 65)));
              data[p + 1] = Math.min(255, Math.round(data[p + 1] * 0.52 + (shellType === 'ap' ? 68 : 26)));
              data[p + 2] = Math.min(255, Math.round(data[p + 2] * 0.5 + (shellType === 'ap' ? 95 : 8)));
            } else if (cd <= 12) {
              data[p] = Math.round(data[p] * 0.72 + 22 * 0.28);
              data[p + 1] = Math.round(data[p + 1] * 0.72 + 18 * 0.28);
              data[p + 2] = Math.round(data[p + 2] * 0.72 + 16 * 0.28);
            }
          } else {
            if (ad <= 2) {
              // Crisp dark vector outline (#1b120d) on surface boundary
              data[p] = Math.round(data[p] * 0.16 + 27 * 0.84);
              data[p + 1] = Math.round(data[p + 1] * 0.16 + 18 * 0.84);
              data[p + 2] = Math.round(data[p + 2] * 0.16 + 13 * 0.84);
            } else if (ad <= 6 && topFacing) {
              // Crisp 2-pixel warm top-edge highlight defining collision edge
              const hr = mat === 3 ? 236 : 235;
              const hg = mat === 3 ? 190 : 182;
              const hb = mat === 3 ? 122 : 114;
              data[p] = Math.round(data[p] * 0.24 + hr * 0.76);
              data[p + 1] = Math.round(data[p + 1] * 0.24 + hg * 0.76);
              data[p + 2] = Math.round(data[p + 2] * 0.24 + hb * 0.76);
            } else if (ad <= 8) {
              // Warm scorched ember/rust crust on walls & under-rim
              data[p] = Math.round(data[p] * 0.58 + 118 * 0.42);
              data[p + 1] = Math.round(data[p + 1] * 0.58 + 46 * 0.42);
              data[p + 2] = Math.round(data[p + 2] * 0.58 + 18 * 0.42);
            } else if (ad <= 18) {
              // Soot gradient fading smoothly into intact ground
              const t = (1 - (ad - 8) / 10) * 0.34;
              data[p] = Math.round(data[p] * (1 - t) + 22 * t);
              data[p + 1] = Math.round(data[p + 1] * (1 - t) + 14 * t);
              data[p + 2] = Math.round(data[p + 2] * (1 - t) + 10 * t);
            }
          }
        }
      }
    }

    this.syncDirtyRectToChunks(x0, y0, x1, y1);
    this.revision++;
    return { touchedArmored, carvedArmored, carvedNormal };
  }

  /**
   * Actively smooths and flattens terrain edges, crater rims, and small faults
   * starting at the tank's leading edge (under and just ahead of the treads in `moveDir`),
   * while preserving tall walls/towers, barriers, armored blocks, and tunnel ceilings.
   */
  public smoothTerrainUnderTreads(
    centerX: number,
    footY: number,
    halfSpan = 44,
    moveDir: -1 | 0 | 1 = 0,
  ): boolean {
    const trailExtent = moveDir !== 0 ? halfSpan + 6 : halfSpan + 14;
    const leadExtent = moveDir !== 0 ? halfSpan + 44 : halfSpan + 14;
    const x0 = Math.max(0, Math.round(moveDir === -1 ? centerX - leadExtent : centerX - trailExtent));
    const x1 = Math.min(WORLD_W - 1, Math.round(moveDir === 1 ? centerX + leadExtent : centerX + trailExtent));

    const maxClimbUp = 62;
    const maxDropDown = 52;
    const y0 = Math.max(0, Math.floor(footY - maxClimbUp - 14));
    const y1 = Math.min(BEDROCK_Y - 1, Math.ceil(footY + maxDropDown + 14));

    const boxW = x1 - x0 + 1;
    const boxH = y1 - y0 + 1;
    if (boxW < 12 || boxH < 10) return false;

    const boxSize = boxW * boxH;
    this.ensureScratch1D(boxW);
    this.ensureScratch2D(boxSize);

    const surfY = this.scratchSurfY;
    const origY = this.scratchOrigYInt;
    const hasSurf = this.scratchHasSurf;
    const locked = this.scratchLocked;
    const maxDelta = this.scratchMaxDelta;
    hasSurf.fill(0, 0, boxW);
    locked.fill(0, 0, boxW);

    const probeY = Phaser.Math.Clamp(Math.round(footY - 4), 0, BEDROCK_Y - 1);
    const climbMinY = Math.max(0, Math.floor(footY - maxClimbUp));
    const dropMaxY = Math.min(BEDROCK_Y - 1, Math.ceil(footY + maxDropDown));

    for (let lx = 0; lx < boxW; lx++) {
      const gx = x0 + lx;
      if (lx < 4 || lx >= boxW - 4) {
        locked[lx] = 1;
      }

      let colY: number | null = null;
      if (this.mask[probeY * WORLD_W + gx] === 0) {
        for (let y = probeY; y <= dropMaxY; y++) {
          if (this.mask[y * WORLD_W + gx] !== 0) {
            colY = y;
            break;
          }
        }
      } else {
        for (let y = probeY; y >= climbMinY; y--) {
          if (this.mask[y * WORLD_W + gx] === 0) {
            colY = y + 1;
            break;
          }
        }
      }

      if (colY === null || colY <= y0 + 2 || colY >= y1 - 2) {
        locked[lx] = 1;
        surfY[lx] = footY;
        origY[lx] = Math.round(footY);
        continue;
      }

      const mat = this.mask[colY * WORLD_W + gx];
      if (mat !== 1) {
        locked[lx] = 1;
        surfY[lx] = colY;
        origY[lx] = colY;
        continue;
      }

      // Verify tank hull headroom above surface so we never smooth into low tunnel ceilings or thick overhangs
      let blockedCeiling = false;
      let solidRun = 0;
      const headTop = Math.max(0, colY - 40);
      for (let y = colY - 1; y >= headTop; y--) {
        const m = this.mask[y * WORLD_W + gx];
        if (m === 3 || m === 4) {
          blockedCeiling = true;
          break;
        }
        if (m !== 0) {
          solidRun++;
          if (solidRun >= 9) {
            blockedCeiling = true;
            break;
          }
        } else {
          solidRun = 0;
        }
      }

      if (blockedCeiling) {
        locked[lx] = 1;
        surfY[lx] = colY;
        origY[lx] = colY;
        continue;
      }

      hasSurf[lx] = 1;
      surfY[lx] = colY;
      origY[lx] = colY;

      if (moveDir !== 0) {
        const d = (gx - centerX) * moveDir;
        if (d >= 6 && d <= halfSpan + 32) {
          maxDelta[lx] = 28;
        } else if (d > -12 && d < 6) {
          maxDelta[lx] = Phaser.Math.Linear(3, 28, (d + 12) / 18);
        } else if (d > halfSpan + 32) {
          const t = Phaser.Math.Clamp(1 - (d - (halfSpan + 32)) / 12, 0, 1);
          maxDelta[lx] = Math.max(2, 28 * t);
        } else {
          maxDelta[lx] = 3;
        }
      } else {
        maxDelta[lx] = 6;
      }
    }

    // Lock buffer columns adjacent to walls, barriers, armored blocks, or sheer cliff drops
    for (let lx = 0; lx < boxW; lx++) {
      if (!hasSurf[lx]) {
        for (let ox = Math.max(0, lx - 2); ox <= Math.min(boxW - 1, lx + 2); ox++) {
          locked[ox] = 1;
        }
      }
    }
    for (let lx = 1; lx < boxW; lx++) {
      if (hasSurf[lx] && hasSurf[lx - 1] && Math.abs(origY[lx] - origY[lx - 1]) > 58) {
        locked[lx] = 1;
        locked[lx - 1] = 1;
      }
    }

    // Active leading-edge slope relaxation + smoothing
    const MAX_SLOPE = 0.64; // ~32.6 deg climbable ramp
    const smoothBuf = this.scratchSmoothBuf;
    smoothBuf.set(surfY.subarray(0, boxW));

    for (let iter = 0; iter < 28; iter++) {
      for (let lx = 4; lx < boxW - 5; lx++) {
        if (locked[lx] || locked[lx + 1]) continue;
        if (moveDir !== 0) {
          const d0 = (x0 + lx - centerX) * moveDir;
          if (d0 < -10) continue; // Focus slope relaxation starting under/at the leading tread edge
        }
        const diff = surfY[lx + 1] - surfY[lx];
        if (Math.abs(diff) > MAX_SLOPE) {
          const step = (Math.abs(diff) - MAX_SLOPE) * 0.42;
          if (diff > 0) {
            surfY[lx] += step;
            surfY[lx + 1] -= step;
          } else {
            surfY[lx] -= step;
            surfY[lx + 1] += step;
          }
          surfY[lx] = Phaser.Math.Clamp(surfY[lx], origY[lx] - maxDelta[lx], origY[lx] + maxDelta[lx]);
          surfY[lx + 1] = Phaser.Math.Clamp(
            surfY[lx + 1],
            origY[lx + 1] - maxDelta[lx + 1],
            origY[lx + 1] + maxDelta[lx + 1],
          );
        }
      }

      if (iter % 7 === 6) {
        for (let lx = 4; lx < boxW - 4; lx++) {
          if (locked[lx] || locked[lx - 1] || locked[lx + 1]) {
            smoothBuf[lx] = surfY[lx];
            continue;
          }
          const avg = surfY[lx - 1] * 0.25 + surfY[lx] * 0.5 + surfY[lx + 1] * 0.25;
          smoothBuf[lx] = Phaser.Math.Clamp(avg, origY[lx] - maxDelta[lx], origY[lx] + maxDelta[lx]);
        }
        surfY.set(smoothBuf.subarray(0, boxW));
      }
    }

    for (let pass = 0; pass < 3; pass++) {
      for (let lx = 4; lx < boxW - 4; lx++) {
        if (locked[lx] || locked[lx - 1] || locked[lx + 1]) {
          smoothBuf[lx] = surfY[lx];
          continue;
        }
        const avg = surfY[lx - 1] * 0.25 + surfY[lx] * 0.5 + surfY[lx + 1] * 0.25;
        smoothBuf[lx] = Phaser.Math.Clamp(avg, origY[lx] - maxDelta[lx], origY[lx] + maxDelta[lx]);
      }
      surfY.set(smoothBuf.subarray(0, boxW));
    }

    const colChanged = this.scratchColChanged;
    const colMinY = this.scratchColMinY;
    const colMaxY = this.scratchColMaxY;
    colChanged.fill(0, 0, boxW);
    colMinY.fill(y1, 0, boxW);
    colMaxY.fill(y0, 0, boxW);
    let anyChanged = false;

    for (let lx = 4; lx < boxW - 4; lx++) {
      if (locked[lx] || !hasSurf[lx]) continue;
      const gx = x0 + lx;
      const oldS = origY[lx];
      const newS = Phaser.Math.Clamp(Math.round(surfY[lx]), y0 + 2, y1 - 2);

      // Remove isolated thin floating dirt specks directly above the tread path
      for (let gy = Math.max(y0 + 2, newS - 16); gy < newS; gy++) {
        if (this.mask[gy * WORLD_W + gx] === 1) {
          const aboveClear = gy - 5 < 0 || this.mask[(gy - 5) * WORLD_W + gx] === 0;
          if (aboveClear) {
            this.mask[gy * WORLD_W + gx] = 0;
            colChanged[lx] = 1;
            colMinY[lx] = Math.min(colMinY[lx], gy);
            colMaxY[lx] = Math.max(colMaxY[lx], gy + 10);
            anyChanged = true;
          }
        }
      }

      if (newS > oldS) {
        for (let gy = oldS; gy < newS; gy++) {
          if (this.mask[gy * WORLD_W + gx] === 1) {
            this.mask[gy * WORLD_W + gx] = 0;
            colChanged[lx] = 1;
            anyChanged = true;
          }
        }
        if (colChanged[lx]) {
          colMinY[lx] = Math.min(colMinY[lx], oldS);
          colMaxY[lx] = Math.max(colMaxY[lx], newS + 12);
        }
      } else if (newS < oldS) {
        for (let gy = newS; gy < oldS; gy++) {
          if (this.mask[gy * WORLD_W + gx] === 0) {
            this.mask[gy * WORLD_W + gx] = 1;
            colChanged[lx] = 1;
            anyChanged = true;
          }
        }
        if (colChanged[lx]) {
          colMinY[lx] = Math.min(colMinY[lx], newS);
          colMaxY[lx] = Math.max(colMaxY[lx], oldS + 12);
        }
      }

      // Collapse tiny <10px air pockets directly beneath a newly smoothed surface
      if (colChanged[lx]) {
        let pocketEnd = newS + 1;
        while (
          pocketEnd <= Math.min(y1 - 1, newS + 10) &&
          this.mask[pocketEnd * WORLD_W + gx] === 0
        ) {
          pocketEnd++;
        }
        if (pocketEnd > newS + 1 && pocketEnd <= newS + 10 && this.mask[pocketEnd * WORLD_W + gx] !== 0) {
          for (let gy = newS + 1; gy < pocketEnd; gy++) {
            this.mask[gy * WORLD_W + gx] = 1;
          }
          colMaxY[lx] = Math.max(colMaxY[lx], pocketEnd + 4);
        }
      }
    }

    if (!anyChanged) return false;

    // Expand column refresh mask slightly so outlines & top-edge highlights blend cleanly
    const refreshCol = this.scratchRefreshCol;
    const refreshMinY = this.scratchRefreshMinY;
    const refreshMaxY = this.scratchRefreshMaxY;
    refreshCol.fill(0, 0, boxW);
    refreshMinY.fill(y1, 0, boxW);
    refreshMaxY.fill(y0, 0, boxW);
    for (let lx = 0; lx < boxW; lx++) {
      if (!colChanged[lx]) continue;
      for (let ox = Math.max(0, lx - 4); ox <= Math.min(boxW - 1, lx + 4); ox++) {
        refreshCol[ox] = 1;
        refreshMinY[ox] = Math.min(refreshMinY[ox], colMinY[lx]);
        refreshMaxY[ox] = Math.max(refreshMaxY[ox], colMaxY[lx]);
      }
    }

    const data = this.terrainPixels;

    const MAX_CHAMFER = 24;
    const airDist = this.scratchAirDist;
    airDist.fill(MAX_CHAMFER, 0, boxSize);

    for (let ly = 0; ly < boxH; ly++) {
      const gy = y0 + ly;
      const rowMask = gy * WORLD_W + x0;
      const rowLocal = ly * boxW;
      for (let lx = 0; lx < boxW; lx++) {
        if (this.mask[rowMask + lx] === 0) {
          airDist[rowLocal + lx] = 0;
        }
      }
    }
    this.propagateChamferDist(airDist, boxW, boxH);

    for (let ly = 0; ly < boxH; ly++) {
      const gy = y0 + ly;
      const rowMask = gy * WORLD_W + x0;
      const rowLocal = ly * boxW;
      for (let lx = 0; lx < boxW; lx++) {
        const idx = rowLocal + lx;
        const worldIdx = rowMask + lx;
        const p = worldIdx * 4;
        const mat = this.mask[worldIdx];
        if (mat === 0) {
          data[p + 3] = 0;
          continue;
        }
        if (mat !== 1) continue;

        const ad = airDist[idx];
        const wasTransparent = data[p + 3] === 0;
        const inBand = refreshCol[lx] && (ad <= 10 || (gy >= refreshMinY[lx] && gy <= refreshMaxY[lx]));
        if (wasTransparent || inBand) {
          const gx = x0 + lx;
          this.writeUndergroundRgb(data, p, gx, gy);
          data[p + 3] = 255;

          if (ad <= 2) {
            data[p] = Math.round(data[p] * 0.16 + 27 * 0.84);
            data[p + 1] = Math.round(data[p + 1] * 0.16 + 18 * 0.84);
            data[p + 2] = Math.round(data[p + 2] * 0.16 + 13 * 0.84);
          } else if (ad <= 6 && this.isTopFacingSurface(gx, gy)) {
            data[p] = Math.round(data[p] * 0.24 + 235 * 0.76);
            data[p + 1] = Math.round(data[p + 1] * 0.24 + 182 * 0.76);
            data[p + 2] = Math.round(data[p + 2] * 0.24 + 114 * 0.76);
          } else if (ad <= 10) {
            // Subtle warm crust transition below the top highlight
            data[p] = Math.round(data[p] * 0.76 + 148 * 0.24);
            data[p + 1] = Math.round(data[p + 1] * 0.76 + 82 * 0.24);
            data[p + 2] = Math.round(data[p + 2] * 0.76 + 38 * 0.24);
          }
        }
      }
    }

    this.syncDirtyRectToChunks(x0, y0, x1, y1);
    this.revision++;
    return true;
  }

  private writeUndergroundRgb(data: Uint8ClampedArray, p: number, gx: number, gy: number): void {
    if (this.undergroundPixels && gx >= 0 && gx < WORLD_W && gy >= 0 && gy < WORLD_H) {
      const up = (gy * WORLD_W + gx) * 4;
      data[p] = this.undergroundPixels[up];
      data[p + 1] = this.undergroundPixels[up + 1];
      data[p + 2] = this.undergroundPixels[up + 2];
      return;
    }
    let r = 58;
    let g = 41;
    let b = 31;
    if (this.tilePixels && this.tileW > 0 && this.tileH > 0) {
      const tx = ((gx % this.tileW) + this.tileW) % this.tileW;
      const ty = ((gy % this.tileH) + this.tileH) % this.tileH;
      const tp = (ty * this.tileW + tx) * 4;
      r = this.tilePixels[tp];
      g = this.tilePixels[tp + 1];
      b = this.tilePixels[tp + 2];
    }
    const depthT = Phaser.Math.Clamp((gy - 560) / Math.max(1, BEDROCK_Y - 560), 0, 1);
    const shade = 1 - depthT * 0.58;
    data[p] = Math.round(r * shade);
    data[p + 1] = Math.round(g * shade);
    data[p + 2] = Math.round(b * shade);
  }

  private isTopFacingSurface(gx: number, gy: number): boolean {
    for (let dy = 1; dy <= 4; dy++) {
      const sy = gy - dy;
      if (sy < 0) return true;
      if (this.mask[sy * WORLD_W + gx] === 0) return true;
    }
    return false;
  }

  private propagateChamferDist(distArr: Uint8Array, boxW: number, boxH: number): void {
    for (let ly = 0; ly < boxH; ly++) {
      const row = ly * boxW;
      for (let lx = 0; lx < boxW; lx++) {
        const idx = row + lx;
        let d = distArr[idx];
        if (d === 0) continue;
        if (lx > 0) d = Math.min(d, distArr[idx - 1] + 2);
        if (ly > 0) {
          d = Math.min(d, distArr[idx - boxW] + 2);
          if (lx > 0) d = Math.min(d, distArr[idx - boxW - 1] + 3);
          if (lx < boxW - 1) d = Math.min(d, distArr[idx - boxW + 1] + 3);
        }
        distArr[idx] = d;
      }
    }
    for (let ly = boxH - 1; ly >= 0; ly--) {
      const row = ly * boxW;
      for (let lx = boxW - 1; lx >= 0; lx--) {
        const idx = row + lx;
        let d = distArr[idx];
        if (d === 0) continue;
        if (lx < boxW - 1) d = Math.min(d, distArr[idx + 1] + 2);
        if (ly < boxH - 1) {
          d = Math.min(d, distArr[idx + boxW] + 2);
          if (lx > 0) d = Math.min(d, distArr[idx + boxW - 1] + 3);
          if (lx < boxW - 1) d = Math.min(d, distArr[idx + boxW + 1] + 3);
        }
        distArr[idx] = d;
      }
    }
  }

  /**
   * Carves a narrow high-velocity AP bore tunnel segment through destructible terrain/barrier/armor.
   */
  public carveBoreSegment(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    radius: number,
    refreshCanvas = true,
  ): { carvedCount: number; hitBarrier: boolean; hitArmored: boolean } {
    const outerR = radius + 7;
    const minX = Math.max(0, Math.floor(Math.min(x0, x1) - outerR));
    const maxX = Math.min(WORLD_W - 1, Math.ceil(Math.max(x0, x1) + outerR));
    const minY = Math.max(0, Math.floor(Math.min(y0, y1) - outerR));
    const maxY = Math.min(BEDROCK_Y - 1, Math.ceil(Math.max(y0, y1) + outerR));

    const segDx = x1 - x0;
    const segDy = y1 - y0;
    const segLenSq = Math.max(0.0001, segDx * segDx + segDy * segDy);
    const rSq = radius * radius;
    const cyanRSq = (radius + 2.5) * (radius + 2.5);
    const scorchRSq = (radius + 6) * (radius + 6);

    let carvedCount = 0;
    let hitBarrier = false;
    let hitArmored = false;
    const data = this.terrainPixels;

    for (let y = minY; y <= maxY; y++) {
      const rowOff = y * WORLD_W;
      for (let x = minX; x <= maxX; x++) {
        const idx = rowOff + x;
        const mat = this.mask[idx];
        if (mat === 0 || mat === 2) continue;

        const t = Phaser.Math.Clamp(((x - x0) * segDx + (y - y0) * segDy) / segLenSq, 0, 1);
        const cx = x0 + segDx * t;
        const cy = y0 + segDy * t;
        const dx = x - cx;
        const dy = y - cy;
        const dSq = dx * dx + dy * dy;
        if (dSq <= rSq) {
          if (mat === 3) hitBarrier = true;
          if (mat === 4) hitArmored = true;
          this.mask[idx] = 0;
          data[idx * 4 + 3] = 0;
          carvedCount++;
        } else if (dSq <= cyanRSq) {
          const p = idx * 4;
          if (data[p + 3] > 0) {
            data[p] = Math.round(data[p] * 0.55 + 72 * 0.45);
            data[p + 1] = Math.round(data[p + 1] * 0.55 + 196 * 0.45);
            data[p + 2] = Math.round(data[p + 2] * 0.55 + 240 * 0.45);
          }
        } else if (dSq <= scorchRSq) {
          const p = idx * 4;
          if (data[p + 3] > 0) {
            data[p] = Math.round(data[p] * 0.28 + 18 * 0.72);
            data[p + 1] = Math.round(data[p + 1] * 0.28 + 12 * 0.72);
            data[p + 2] = Math.round(data[p + 2] * 0.28 + 9 * 0.72);
          }
        }
      }
    }

    if (carvedCount > 0) {
      if (refreshCanvas) {
        this.syncDirtyRectToChunks(minX, minY, maxX, maxY);
      }
      this.revision++;
    }

    return { carvedCount, hitBarrier, hitArmored };
  }

  /**
   * Samples ground support beneath a wide rectangular container/support using median of 3 probes
   * so blasting out most of the ground under it causes it to drop into the crater.
   */
  public queryContainerGroundSupport(
    centerX: number,
    footY: number,
    width: number,
  ): { supported: boolean; groundY: number } {
    let xL = Math.round(centerX - width * 0.34);
    if (xL < 0) xL = 0;
    else if (xL >= WORLD_W) xL = WORLD_W - 1;
    let xM = Math.round(centerX);
    if (xM < 0) xM = 0;
    else if (xM >= WORLD_W) xM = WORLD_W - 1;
    let xR = Math.round(centerX + width * 0.34);
    if (xR < 0) xR = 0;
    else if (xR >= WORLD_W) xR = WORLD_W - 1;

    const yL = this.sampleWalkableColumn(xL, footY, 6) ?? this.findSurfaceBelow(xL, footY);
    const yM = this.sampleWalkableColumn(xM, footY, 6) ?? this.findSurfaceBelow(xM, footY);
    const yR = this.sampleWalkableColumn(xR, footY, 6) ?? this.findSurfaceBelow(xR, footY);

    let groundY: number;
    if (yL <= yM) {
      groundY = yM <= yR ? yM : yL <= yR ? yR : yL;
    } else {
      groundY = yL <= yR ? yL : yM <= yR ? yR : yM;
    }
    return {
      supported: groundY <= footY + 3.5,
      groundY,
    };
  }

  /**
   * Evaluates candidate firing arcs from (shooterX, shooterY) to (targetX, targetY)
   * accounting for weapon ballistics, wind, terrain, center barrier segments, armored blocks, barrels, containers, and supports.
   */
  public evaluateAiShot(
    shooterX: number,
    shooterY: number,
    targetX: number,
    targetY: number,
    barrels: BarrelObstacle[],
    containers: ContainerBlock[],
    assumedWindAccel: number,
    candidateAngles: number[],
    avoidObstacles: boolean,
    shellType: ShellType = 'he',
    supports: SupportBlock[] = [],
    armoredBlocks: ArmoredBlockEntity[] = [],
    barrierSegments: BarrierSegment[] = [],
  ): {
    angleDeg: number;
    power01: number;
    bestScore: number;
    blocked: boolean;
    piercedBarrier: boolean;
    piercedArmor: boolean;
    containersHit: number;
    supportsHit: number;
    barrelsHit: number;
    impactDist: number;
  } {
    const weapon = WEAPONS[shellType];
    const gEff = GRAVITY * weapon.gravityScale;
    const wEff = assumedWindAccel * weapon.windFactor;
    const minV = MIN_LAUNCH_SPEED * weapon.speedMultiplier;
    const maxV = MAX_LAUNCH_SPEED * weapon.speedMultiplier;

    const dx = targetX - shooterX;
    const absDx = Math.abs(dx);
    const dir = dx >= 0 ? 1 : -1;
    const muzzleDist = 58;

    let bestAngle = 52;
    let bestPower = 0.68;
    let bestScore = Infinity;
    let bestBlocked = true;
    let bestPiercedBarrier = false;
    let bestPiercedArmor = false;
    let bestContainersHit = 0;
    let bestSupportsHit = 0;
    let bestBarrelsHit = 0;
    let bestImpactDist = 9999;

    // Pre-compute minimum obstacle Y once so high-arc substeps skip all 5 obstacle loops
    let minObsY = Infinity;
    if (avoidObstacles) {
      for (let i = 0; i < barrels.length; i++) {
        const top = barrels[i].y - barrels[i].height;
        if (top < minObsY) minObsY = top;
      }
      for (let i = 0; i < containers.length; i++) {
        if (containers[i].hp > 0) {
          const top = containers[i].y - containers[i].height;
          if (top < minObsY) minObsY = top;
        }
      }
      for (let i = 0; i < supports.length; i++) {
        if (supports[i].hp > 0) {
          const top = supports[i].y - supports[i].height;
          if (top < minObsY) minObsY = top;
        }
      }
      for (let i = 0; i < armoredBlocks.length; i++) {
        if (armoredBlocks[i].hp > 0) {
          const top = armoredBlocks[i].y - armoredBlocks[i].height;
          if (top < minObsY) minObsY = top;
        }
      }
      for (let i = 0; i < barrierSegments.length; i++) {
        if (barrierSegments[i].hp > 0) {
          const top = barrierSegments[i].y - barrierSegments[i].height;
          if (top < minObsY) minObsY = top;
        }
      }
    }

    const targetCenterY = targetY - 20;

    for (let aIdx = 0; aIdx < candidateAngles.length; aIdx++) {
      const deg = candidateAngles[aIdx];
      const rad = Phaser.Math.DegToRad(deg);
      const cosR = Math.cos(rad);
      const sinR = Math.sin(rad);
      const startX = shooterX + dir * cosR * muzzleDist;
      const startY = shooterY - 26 - sinR * muzzleDist;

      const relX = dir * (targetX - startX);
      const relY = targetY - 18 - startY;
      if (relX <= 12) continue;

      const tanT = sinR / cosR;
      const wAlong = dir * wEff;
      const denomT = 0.5 * (gEff + wAlong * tanT);
      const numT = relX * tanT + relY;
      if (denomT <= 8 || numT <= 8) continue;

      const tEst = Math.sqrt(numT / denomT);
      const v = (relX - 0.5 * wAlong * tEst * tEst) / (cosR * tEst);

      if (!Number.isFinite(v) || v < minV || v > maxV) continue;

      let sx = startX;
      let sy = startY;
      let vx = dir * v * cosR;
      let vy = -v * sinR;
      const stepDt = 0.03;
      const subSteps = 2;
      const subDt = stepDt / subSteps;

      let hitDistSq = 9999 * 9999;
      let impactDist = 9999;
      let blockedEarly = false;
      let piercedBarrier = false;
      let piercedArmor = false;
      let containersHit = 0;
      let supportsHit = 0;
      let barrelsHit = 0;
      let penLeft = weapon.penetrationBudget;
      const piercedC = shellType === 'ap' ? new Set<number>() : null;
      const piercedS = shellType === 'ap' ? new Set<number>() : null;
      const piercedA = shellType === 'ap' ? new Set<number>() : null;
      const piercedB = shellType === 'ap' ? new Set<number>() : null;

      let didSplit = false;

      for (let t = 0; t < 6.5; t += stepDt) {
        if (shellType === 'scatter' && !didSplit && ((t >= 0.24 && vy >= 35) || t >= 0.62)) {
          didSplit = true;
          const baseAng = Math.atan2(vy, vx);
          const baseSpd = Math.hypot(vx, vy);
          let minBombDistSq = 9999 * 9999;
          let bombSplashHits = 0;
          const hitContainerIds = new Set<number>();
          const hitSupportIds = new Set<number>();

          for (let bIdx = -2; bIdx <= 2; bIdx++) {
            const bAng = baseAng + bIdx * 0.105;
            const bSpd = baseSpd * (0.92 + (2 - Math.abs(bIdx)) * 0.04);
            let bx = sx;
            let by = sy;
            let bvx = Math.cos(bAng) * bSpd;
            let bvy = Math.sin(bAng) * bSpd;
            let bClosestSq = 9999 * 9999;

            for (let bt = 0; bt < 3.5; bt += 0.035) {
              bvx += wEff * 0.035;
              bvy += gEff * 0.035;
              bx += bvx * 0.035;
              by += bvy * 0.035;

              const ddx = bx - targetX;
              const ddy = by - targetCenterY;
              const dSq = ddx * ddx + ddy * ddy;
              if (dSq < bClosestSq) bClosestSq = dSq;

              if (bx < 0 || bx > WORLD_W || by > WORLD_H) break;
              let stopped = false;
              if (by >= minObsY) {
                for (let i = 0; i < containers.length; i++) {
                  const c = containers[i];
                  if (c.hp <= 0) continue;
                  if (Math.abs(bx - c.x) <= c.width * 0.5 && by >= c.y - c.height && by <= c.y) {
                    hitContainerIds.add(c.id);
                    stopped = true;
                    break;
                  }
                }
                if (!stopped) {
                  for (let i = 0; i < supports.length; i++) {
                    const sup = supports[i];
                    if (sup.hp <= 0) continue;
                    if (Math.abs(bx - sup.x) <= sup.width * 0.5 && by >= sup.y - sup.height && by <= sup.y) {
                      hitSupportIds.add(sup.id);
                      stopped = true;
                      break;
                    }
                  }
                }
                if (!stopped) {
                  for (let i = 0; i < armoredBlocks.length; i++) {
                    const ab = armoredBlocks[i];
                    if (ab.hp <= 0) continue;
                    if (Math.abs(bx - ab.x) <= ab.width * 0.5 && by >= ab.y - ab.height && by <= ab.y) {
                      stopped = true;
                      break;
                    }
                  }
                }
                if (!stopped) {
                  for (let i = 0; i < barrierSegments.length; i++) {
                    const seg = barrierSegments[i];
                    if (seg.hp <= 0) continue;
                    if (Math.abs(bx - seg.x) <= seg.width * 0.5 && by >= seg.y - seg.height && by <= seg.y) {
                      stopped = true;
                      break;
                    }
                  }
                }
              }
              if (!stopped && by >= 0 && this.isSolid(bx, by)) {
                stopped = true;
              }
              if (stopped) {
                if (dSq <= 48 * 48) {
                  bombSplashHits++;
                }
                break;
              }
            }
            if (bClosestSq < minBombDistSq) minBombDistSq = bClosestSq;
          }

          hitDistSq = minBombDistSq;
          impactDist = Math.sqrt(minBombDistSq);
          containersHit = hitContainerIds.size;
          supportsHit = hitSupportIds.size;
          if (bombSplashHits === 0 && impactDist > 75) {
            blockedEarly = true;
          }
          break;
        }

        let terminated = false;
        for (let s = 0; s < subSteps; s++) {
          const prevX = sx;
          const prevY = sy;
          vx += wEff * subDt;
          vy += gEff * subDt;
          sx += vx * subDt;
          sy += vy * subDt;

          const ddx = sx - targetX;
          const ddy = sy - targetCenterY;
          const distSq = ddx * ddx + ddy * ddy;
          if (distSq < hitDistSq) hitDistSq = distSq;

          if (avoidObstacles && sy >= minObsY) {
            for (let i = 0; i < barrels.length; i++) {
              const b = barrels[i];
              if (
                Math.abs(sx - b.x) < b.width * 0.52 &&
                Math.abs(sy - (b.y - b.height * 0.5)) < b.height * 0.52
              ) {
                barrelsHit++;
                const distToTarget = Math.sqrt(distSq);
                impactDist = distToTarget;
                if (shellType !== 'acid' || distToTarget > weapon.splashMaxRange) {
                  blockedEarly = true;
                }
                terminated = true;
                break;
              }
            }
            if (terminated) break;

            for (let i = 0; i < containers.length; i++) {
              const c = containers[i];
              if (c.hp <= 0) continue;
              if (
                Math.abs(sx - c.x) <= c.width * 0.5 &&
                sy >= c.y - c.height &&
                sy <= c.y
              ) {
                if (shellType === 'ap' && penLeft > 0 && piercedC) {
                  if (!piercedC.has(c.id)) {
                    piercedC.add(c.id);
                    containersHit++;
                    penLeft -= 40;
                    vx *= 0.88;
                    vy *= 0.88;
                  }
                  if (penLeft <= 0) {
                    impactDist = Math.sqrt(distSq);
                    blockedEarly = true;
                    terminated = true;
                    break;
                  }
                } else {
                  containersHit++;
                  const distToTarget = Math.sqrt(distSq);
                  impactDist = distToTarget;
                  if (shellType !== 'acid' || distToTarget > weapon.splashMaxRange * 0.9) {
                    blockedEarly = true;
                  }
                  terminated = true;
                  break;
                }
              }
            }
            if (terminated) break;

            for (let i = 0; i < supports.length; i++) {
              const sup = supports[i];
              if (sup.hp <= 0) continue;
              if (
                Math.abs(sx - sup.x) <= sup.width * 0.5 &&
                sy >= sup.y - sup.height &&
                sy <= sup.y
              ) {
                if (shellType === 'ap' && penLeft > 0 && piercedS) {
                  if (!piercedS.has(sup.id)) {
                    piercedS.add(sup.id);
                    supportsHit++;
                    penLeft -= 28;
                    vx *= 0.92;
                    vy *= 0.92;
                  }
                  if (penLeft <= 0) {
                    impactDist = Math.sqrt(distSq);
                    blockedEarly = true;
                    terminated = true;
                    break;
                  }
                } else {
                  supportsHit++;
                  const distToTarget = Math.sqrt(distSq);
                  impactDist = distToTarget;
                  if (shellType !== 'acid' || distToTarget > weapon.splashMaxRange * 0.9) {
                    blockedEarly = true;
                  }
                  terminated = true;
                  break;
                }
              }
            }
            if (terminated) break;

            for (let i = 0; i < armoredBlocks.length; i++) {
              const ab = armoredBlocks[i];
              if (ab.hp <= 0) continue;
              if (
                Math.abs(sx - ab.x) <= ab.width * 0.5 &&
                sy >= ab.y - ab.height &&
                sy <= ab.y
              ) {
                if (shellType === 'ap' && penLeft > 0 && piercedA) {
                  piercedArmor = true;
                  if (!piercedA.has(ab.id)) {
                    piercedA.add(ab.id);
                    penLeft -= Math.min(82, Math.max(36, ab.width * 1.05));
                    vx *= 0.9;
                    vy *= 0.9;
                  }
                  if (penLeft <= 0) {
                    const distToTarget = Math.sqrt(distSq);
                    impactDist = distToTarget;
                    if (distToTarget > 72) blockedEarly = true;
                    terminated = true;
                    break;
                  }
                } else {
                  const distToTarget = Math.sqrt(distSq);
                  impactDist = distToTarget;
                  const clearThresh = shellType === 'acid' ? weapon.splashMaxRange * 0.9 : 72;
                  if (distToTarget > clearThresh) blockedEarly = true;
                  terminated = true;
                  break;
                }
              }
            }
            if (terminated) break;

            for (let i = 0; i < barrierSegments.length; i++) {
              const seg = barrierSegments[i];
              if (seg.hp <= 0) continue;
              if (
                Math.abs(sx - seg.x) <= seg.width * 0.5 &&
                sy >= seg.y - seg.height &&
                sy <= seg.y
              ) {
                if (shellType === 'ap' && penLeft > 0 && piercedB) {
                  piercedBarrier = true;
                  if (!piercedB.has(seg.id)) {
                    piercedB.add(seg.id);
                    penLeft -= Math.min(95, seg.width * 0.85);
                    vx *= 0.9;
                    vy *= 0.9;
                  }
                  if (penLeft <= 0) {
                    const distToTarget = Math.sqrt(distSq);
                    impactDist = distToTarget;
                    if (distToTarget > 72) blockedEarly = true;
                    terminated = true;
                    break;
                  }
                } else {
                  const distToTarget = Math.sqrt(distSq);
                  impactDist = distToTarget;
                  const clearThresh = shellType === 'acid' ? weapon.splashMaxRange * 0.9 : 72;
                  if (distToTarget > clearThresh) blockedEarly = true;
                  terminated = true;
                  break;
                }
              }
            }
            if (terminated) break;
          }

          if (t > 0.1 && sy >= 0) {
            const mat = this.getMaterialAt(sx, sy);
            if (mat !== 0) {
              if (shellType === 'ap' && mat !== 2 && penLeft > 0) {
                if (mat === 3) piercedBarrier = true;
                if (mat === 4) piercedArmor = true;
                const stepDist = Math.hypot(sx - prevX, sy - prevY);
                penLeft -= stepDist * (mat === 4 ? 1.05 : mat === 3 ? 1.0 : 0.95);
                vx *= 0.992;
                vy *= 0.992;
                if (penLeft <= 0) {
                  const distToTarget = Math.sqrt(distSq);
                  impactDist = distToTarget;
                  if (distToTarget > 72) blockedEarly = true;
                  terminated = true;
                  break;
                }
              } else {
                const distToTarget = Math.sqrt(distSq);
                impactDist = distToTarget;
                const clearThresh = shellType === 'acid' ? weapon.splashMaxRange * 0.9 : 72;
                if (distToTarget > clearThresh) {
                  blockedEarly = true;
                }
                terminated = true;
                break;
              }
            }
          }
          if (sx < 0 || sx > WORLD_W || sy > WORLD_H) {
            terminated = true;
            break;
          }
        }
        if (terminated) break;
      }

      const hitDist = Math.sqrt(hitDistSq);
      const penalty = blockedEarly ? 360 : 0;
      const preferredAngle = shellType === 'ap' ? 20 : 52;
      const effectiveDist = shellType === 'acid' ? Math.min(hitDist, impactDist) : hitDist;
      const score = effectiveDist + penalty + Math.abs(deg - preferredAngle) * 0.16;
      if (score < bestScore) {
        bestScore = score;
        bestAngle = deg;
        bestPower = Phaser.Math.Clamp((v - minV) / (maxV - minV), 0.08, 1);
        bestBlocked = blockedEarly;
        bestPiercedBarrier = piercedBarrier;
        bestPiercedArmor = piercedArmor;
        bestContainersHit = containersHit;
        bestSupportsHit = supportsHit;
        bestBarrelsHit = barrelsHit;
        bestImpactDist = impactDist;
      }
    }

    if (!Number.isFinite(bestScore)) {
      const approxV = Math.sqrt(Math.max(100, absDx * gEff));
      bestAngle = shellType === 'ap' ? 28 : 56;
      bestPower = Phaser.Math.Clamp((approxV - minV) / (maxV - minV), 0.25, 0.95);
      bestScore = 900;
      bestBlocked = true;
    }

    return {
      angleDeg: bestAngle,
      power01: bestPower,
      bestScore,
      blocked: bestBlocked,
      piercedBarrier: bestPiercedBarrier,
      piercedArmor: bestPiercedArmor,
      containersHit: bestContainersHit,
      supportsHit: bestSupportsHit,
      barrelsHit: bestBarrelsHit,
      impactDist: bestImpactDist,
    };
  }

  /**
   * Selects the smartest weapon & shot parameters for the AI based on battlefield state.
   */
  public chooseAiWeaponAndShot(
    shooterX: number,
    shooterY: number,
    targetX: number,
    targetY: number,
    barrels: BarrelObstacle[],
    containers: ContainerBlock[],
    turnNumber: number,
    difficulty: AiDifficulty,
    windAccel: number,
    supports: SupportBlock[] = [],
    armoredBlocks: ArmoredBlockEntity[] = [],
    barrierSegments: BarrierSegment[] = [],
  ): { weapon: ShellType; angleDeg: number; power01: number; blocked: boolean } {
    if (difficulty === 'recruit') {
      const roll = Math.random();
      const weapon: ShellType = roll < 0.34 ? 'he' : roll < 0.6 ? 'scatter' : roll < 0.8 ? 'ap' : 'acid';
      const shot = this.computeAiShot(
        shooterX,
        shooterY,
        targetX,
        targetY,
        barrels,
        containers,
        turnNumber,
        difficulty,
        windAccel,
        weapon,
        supports,
        armoredBlocks,
        barrierSegments,
      );
      return { weapon, ...shot };
    }

    const assumedWind = difficulty === 'veteran' ? windAccel * 0.55 : windAccel;
    const heAngles =
      difficulty === 'veteran'
        ? [28, 36, 44, 52, 60, 68, 76]
        : [20, 26, 32, 38, 44, 50, 56, 62, 68, 74, 79];
    const apAngles =
      difficulty === 'veteran'
        ? [8, 14, 20, 26, 34, 42]
        : [6, 10, 14, 18, 22, 26, 30, 36, 42];
    const scatterAngles =
      difficulty === 'veteran'
        ? [38, 46, 54, 62, 70, 76]
        : [34, 40, 46, 52, 58, 64, 70, 76];
    const acidAngles =
      difficulty === 'veteran'
        ? [28, 36, 44, 52, 60, 68, 76]
        : [20, 28, 36, 44, 52, 60, 68, 76];

    const heEval = this.evaluateAiShot(
      shooterX,
      shooterY,
      targetX,
      targetY,
      barrels,
      containers,
      assumedWind,
      heAngles,
      true,
      'he',
      supports,
      armoredBlocks,
      barrierSegments,
    );
    const apEval = this.evaluateAiShot(
      shooterX,
      shooterY,
      targetX,
      targetY,
      barrels,
      containers,
      assumedWind,
      apAngles,
      true,
      'ap',
      supports,
      armoredBlocks,
      barrierSegments,
    );
    const scatterEval = this.evaluateAiShot(
      shooterX,
      shooterY,
      targetX,
      targetY,
      barrels,
      containers,
      assumedWind,
      scatterAngles,
      true,
      'scatter',
      supports,
      armoredBlocks,
      barrierSegments,
    );
    const acidEval = this.evaluateAiShot(
      shooterX,
      shooterY,
      targetX,
      targetY,
      barrels,
      containers,
      assumedWind,
      acidAngles,
      true,
      'acid',
      supports,
      armoredBlocks,
      barrierSegments,
    );

    const barrierIntact = this.getBarrierIntegrityPct(barrierSegments) > 65;
    const strongWind = Math.abs(windAccel) > 45;

    // Tactical desirability scores (lower is better)
    let heUtility = heEval.bestScore;
    let apUtility = apEval.bestScore;
    let scatterUtility = scatterEval.bestScore;
    let acidUtility = acidEval.bestScore;

    if ((apEval.piercedBarrier || apEval.piercedArmor) && !apEval.blocked) {
      apUtility -= 28;
    } else if ((barrierIntact && apEval.piercedBarrier) || apEval.piercedArmor) {
      apUtility -= 16;
    }
    if (strongWind) {
      apUtility -= 14;
    }

    if (
      scatterEval.containersHit >= 2 ||
      scatterEval.supportsHit >= 1 ||
      (containers.length >= 4 && !scatterEval.blocked)
    ) {
      scatterUtility -= 22;
    }
    if (heEval.blocked && !scatterEval.blocked) {
      scatterUtility -= 18;
    }

    if (acidEval.barrelsHit > 0 && (heEval.blocked || apEval.blocked)) {
      acidUtility -= 46;
    } else if (acidEval.barrelsHit > 0) {
      acidUtility -= 24;
    }
    if ((heEval.blocked || apEval.blocked) && !acidEval.blocked && acidEval.impactDist <= 110) {
      acidUtility -= 32;
    } else if (!acidEval.blocked && acidEval.impactDist <= 95 && (acidEval.containersHit >= 1 || acidEval.supportsHit >= 1)) {
      acidUtility -= 18;
    }

    // If direct shots are blocked and barrels remain, consider targeting a blocking barrel directly with Acid
    let acidBarrelEval: { angleDeg: number; power01: number; blocked: boolean } | null = null;
    if (heEval.blocked && apEval.blocked && barrels.length > 0) {
      const candidateBarrels = barrels
        .filter((b) => b.x < shooterX - 180 && b.x > targetX - 80)
        .sort((a, b) => a.y - b.y);
      for (const brl of candidateBarrels.slice(0, 3)) {
        const bEval = this.evaluateAiShot(
          shooterX,
          shooterY,
          brl.x,
          brl.y - brl.height * 0.4,
          barrels.filter((other) => other !== brl),
          containers,
          assumedWind,
          acidAngles,
          true,
          'acid',
          supports,
          armoredBlocks,
          barrierSegments,
        );
        if (!bEval.blocked) {
          const meltScore = 150 + bEval.bestScore * 0.2;
          if (meltScore < acidUtility) {
            acidUtility = meltScore;
            acidBarrelEval = bEval;
          }
          break;
        }
      }
    }

    if (!heEval.blocked) {
      heUtility -= 8;
    }

    const options: { weapon: ShellType; utility: number }[] = [
      { weapon: 'he', utility: heUtility },
      { weapon: 'ap', utility: apUtility },
      { weapon: 'scatter', utility: scatterUtility },
      { weapon: 'acid', utility: acidUtility },
    ];
    options.sort((a, b) => a.utility - b.utility);

    let chosenWeapon = options[0].weapon;
    if (difficulty === 'veteran' && Math.random() < 0.24) {
      chosenWeapon = options[1].weapon;
    }

    // Reuse already-evaluated ballistic solution directly instead of re-simulating a second time
    const chosenEval =
      chosenWeapon === 'ap'
        ? apEval
        : chosenWeapon === 'scatter'
          ? scatterEval
          : chosenWeapon === 'acid'
            ? (acidBarrelEval ?? acidEval)
            : heEval;

    let angleSpread: number;
    let powerSpread: number;
    if (difficulty === 'veteran') {
      const tightness = Math.max(0.55, 1.0 - turnNumber * 0.06);
      angleSpread = 3.1 * tightness;
      powerSpread = 0.044 * tightness;
    } else {
      const tightness = Math.max(0.6, 1.0 - turnNumber * 0.04);
      angleSpread = 0.85 * tightness;
      powerSpread = 0.013 * tightness;
    }

    const angleJitter = (Math.random() * 2 - 1) * angleSpread;
    const powerJitter = (Math.random() * 2 - 1) * powerSpread;

    return {
      weapon: chosenWeapon,
      angleDeg: Phaser.Math.Clamp(Math.round(chosenEval.angleDeg + angleJitter), 4, 82),
      power01: Phaser.Math.Clamp(chosenEval.power01 + powerJitter, 0.1, 0.99),
      blocked: chosenEval.blocked,
    };
  }

  /**
   * Computes a difficulty-scaled ballistic angle & power for the AI tank.
   */
  public computeAiShot(
    shooterX: number,
    shooterY: number,
    targetX: number,
    targetY: number,
    barrels: BarrelObstacle[],
    containers: ContainerBlock[],
    turnNumber: number,
    difficulty: AiDifficulty,
    windAccel: number,
    shellType: ShellType = 'he',
    supports: SupportBlock[] = [],
    armoredBlocks: ArmoredBlockEntity[] = [],
    barrierSegments: BarrierSegment[] = [],
  ): { angleDeg: number; power01: number; blocked: boolean } {
    let assumedWind = 0;
    let candidates: number[];
    let avoidObstacles = true;
    let angleSpread = 3.5;
    let powerSpread = 0.05;

    if (difficulty === 'recruit') {
      assumedWind = 0; // Recruit ignores wind completely
      candidates = shellType === 'ap' ? [14, 22, 30, 40] : [36, 46, 56, 66, 74];
      avoidObstacles = false;
      angleSpread = 7.2;
      powerSpread = 0.095;
    } else if (difficulty === 'veteran') {
      assumedWind = windAccel * 0.55; // Veteran partially compensates for wind
      candidates =
        shellType === 'ap'
          ? [8, 14, 20, 26, 34, 42]
          : shellType === 'scatter'
            ? [38, 46, 54, 62, 70, 76]
            : [26, 34, 42, 50, 58, 66, 74, 78];
      avoidObstacles = true;
      const tightness = Math.max(0.55, 1.0 - turnNumber * 0.06);
      angleSpread = 3.1 * tightness;
      powerSpread = 0.044 * tightness;
    } else {
      // Ace: full wind compensation, fine angle sweep, full obstacle clearance
      assumedWind = windAccel;
      candidates =
        shellType === 'ap'
          ? [6, 10, 14, 18, 22, 26, 30, 34, 38, 44]
          : shellType === 'scatter'
            ? [32, 38, 44, 50, 56, 62, 68, 74, 78]
            : [16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 68, 72, 76, 80];
      avoidObstacles = true;
      const tightness = Math.max(0.6, 1.0 - turnNumber * 0.04);
      angleSpread = 0.85 * tightness;
      powerSpread = 0.013 * tightness;
    }

    const sol = this.evaluateAiShot(
      shooterX,
      shooterY,
      targetX,
      targetY,
      barrels,
      containers,
      assumedWind,
      candidates,
      avoidObstacles,
      shellType,
      supports,
      armoredBlocks,
      barrierSegments,
    );

    const angleJitter = (Math.random() * 2 - 1) * angleSpread;
    const powerJitter = (Math.random() * 2 - 1) * powerSpread;

    return {
      angleDeg: Phaser.Math.Clamp(Math.round(sol.angleDeg + angleJitter), 4, 82),
      power01: Phaser.Math.Clamp(sol.power01 + powerJitter, 0.1, 0.99),
      blocked: sol.blocked,
    };
  }
}
