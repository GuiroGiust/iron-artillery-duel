import Phaser from 'phaser';
import { AudioController } from '../audio';
import { GameHud } from '../hud';
import { loadSavedStats, saveStats, setTouchControls } from '../platform';
import {
  BEDROCK_Y,
  DestructibleTerrain,
  GRAVITY,
  MAP_VARIANTS,
  MAX_LAUNCH_SPEED,
  MIN_LAUNCH_SPEED,
  WORLD_H,
  WORLD_W,
} from '../terrain';
import {
  AiDifficulty,
  ArmoredBlockEntity,
  BarrelObstacle,
  BarrierSegment,
  ContainerBlock,
  GameDebugState,
  MapVariantId,
  MatchStats,
  ProjectileState,
  ScreenState,
  ShellType,
  SupportBlock,
  TankState,
  TurnPhase,
  WindState,
} from '../types';
import { WEAPONS } from '../weapons';

const TANK_SCALE = 0.32;
const BARREL_SCALE = 0.25;
const BARREL_MUZZLE_LEN = 56;
const TANK_MOVE_SPEED = 125;
const BARREL_AIM_SPEED = 48; // deg/s
const TURN_TIME_LIMIT = 25; // seconds per turn

const CONTAINER_SCALE = 0.19;
const CONTAINER_WIDTH = 94;
const CONTAINER_HEIGHT = 42;
const CONTAINER_MAX_HP = 55;

const SUPPORT_DEFAULT_WIDTH = 96;
const SUPPORT_DEFAULT_HEIGHT = 66;
const SUPPORT_MAX_HP = 34;
const SUPPORT_TEX_BODY_W = 360;
const SUPPORT_TEX_BODY_H = 248;

const ARMORED_BLOCK_MAX_HP = 95;
const BARRIER_SEG_MAX_HP = 85;

const WIND_ACCEL_MAX = 105; // px/s^2 (~24 MPH)

interface DebrisPiece {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  vr: number;
  life: number;
  maxLife: number;
}

interface ParticleDot {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  startScaleX: number;
  endScaleX: number;
  startScaleY: number;
  endScaleY: number;
  startAlpha: number;
  gravityFactor: number;
}

interface TankVisual {
  hull: Phaser.GameObjects.Image;
  barrel: Phaser.GameObjects.Image;
  hpBg: Phaser.GameObjects.Rectangle;
  hpBar: Phaser.GameObjects.Rectangle;
}

export class BattleScene extends Phaser.Scene {
  private audio!: AudioController;
  private terrain!: DestructibleTerrain;
  private hud!: GameHud;
  private uiCamera!: Phaser.Cameras.Scene2D.Camera;
  private uiLayer!: Phaser.GameObjects.Layer;

  private screen: ScreenState = 'title';
  private phase: TurnPhase = 'title';
  private difficulty: AiDifficulty = 'veteran';
  private selectedWeapon: ShellType = 'he';
  private aiSelectedWeapon: ShellType = 'he';
  private turnNumber = 1;
  private turnTimeLeft = TURN_TIME_LIMIT;
  private roundSeed = Math.floor(Math.random() * 1000);
  private currentVariant: MapVariantId = MAP_VARIANTS[Math.floor(Math.random() * MAP_VARIANTS.length)].id;
  private paused = false;

  private windAccel = 0;
  private dustTimer = 0;
  private windStreakTimer = 0;
  private barrierBreachAnnounced = false;

  private bgSkyRect!: Phaser.GameObjects.Rectangle;
  private bgFar!: Phaser.GameObjects.Image[];
  private bgMid!: Phaser.GameObjects.Image[];
  private bgHaze!: Phaser.GameObjects.Image;
  private trajectoryGfx!: Phaser.GameObjects.Graphics;
  private chargeRing!: Phaser.GameObjects.Image;

  private player!: TankState;
  private enemy!: TankState;
  private playerVis!: TankVisual;
  private enemyVis!: TankVisual;

  private barrels: BarrelObstacle[] = [];
  private supports: SupportBlock[] = [];
  private containers: ContainerBlock[] = [];
  private armoredBlocks: ArmoredBlockEntity[] = [];
  private barrierSegments: BarrierSegment[] = [];
  private projectiles: ProjectileState[] = [];
  private debris: DebrisPiece[] = [];
  private particles: ParticleDot[] = [];

  private isCharging = false;
  private chargePower01 = 0;
  private chargeDir: 1 | -1 = 1;
  private pointerFiring = false;
  private spaceWasDown = false;
  private splitClickQueued = false;
  private angleAdjustQueue = 0;

  private aiThinkTimer = 0;
  private aiStage: 'wait' | 'move' | 'aim' | 'charge' = 'wait';
  private aiMoveDir: -1 | 0 | 1 = 0;
  private aiMoveTimeLeft = 0;
  private aiTargetAngle = 48;
  private aiTargetPower = 0.65;
  private aiChargeProgress = 0;
  private enemyLastHp = 100;
  private aiWasBlockedLastTurn = false;

  private settleTimer = 0;
  private pendingNextTurn: 'player' | 'enemy' = 'enemy';
  private lastImpactX = 1024;
  private lastImpactY = 580;
  private camTargetX = 1024;
  private camTargetY = 580;
  private camZoomTarget = 1;
  private baseZoom = 1;

  private stats: MatchStats = {
    turns: 1,
    playerShots: 0,
    playerDirectHits: 0,
    playerDamageDealt: 0,
    winner: null,
    difficulty: 'veteran',
  };

  private keys!: {
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    w: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    enter: Phaser.Input.Keyboard.Key;
  };

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private enterKeyHandler?: () => void;
  private diffKeyHandler?: (ev: KeyboardEvent) => void;

  constructor() {
    super({ key: 'BattleScene' });
  }

  private pickRandomVariant(exclude?: MapVariantId): MapVariantId {
    const pool = exclude ? MAP_VARIANTS.filter((v) => v.id !== exclude) : MAP_VARIANTS;
    const picked = pool[Math.floor(Math.random() * pool.length)] ?? MAP_VARIANTS[0];
    return picked.id;
  }

  public init(): void {
    this.screen = 'title';
    this.phase = 'title';
    this.selectedWeapon = 'he';
    this.aiSelectedWeapon = 'he';
    this.turnNumber = 1;
    this.turnTimeLeft = TURN_TIME_LIMIT;
    this.paused = false;
    this.windAccel = 0;
    this.dustTimer = 0;
    this.windStreakTimer = 0;
    this.barrierBreachAnnounced = false;
    this.isCharging = false;
    this.chargePower01 = 0;
    this.chargeDir = 1;
    this.pointerFiring = false;
    this.spaceWasDown = false;
    this.splitClickQueued = false;
    this.angleAdjustQueue = 0;
    this.projectiles = [];
    this.barrels = [];
    this.supports = [];
    this.containers = [];
    this.armoredBlocks = [];
    this.barrierSegments = [];
    this.debris = [];
    this.particles = [];
    this.enemyLastHp = 100;
    this.aiWasBlockedLastTurn = false;
    this.aiThinkTimer = 0;
    this.aiStage = 'wait';
    this.aiMoveDir = 0;
    this.aiMoveTimeLeft = 0;
    this.aiChargeProgress = 0;
    this.lastImpactX = 1024;
    this.lastImpactY = 580;
    this.stats = {
      turns: 1,
      playerShots: 0,
      playerDirectHits: 0,
      playerDamageDealt: 0,
      winner: null,
      difficulty: this.difficulty,
    };
  }

  public preload(): void {
    this.load.image('scrapyard-bg', 'assets/backgrounds/scrapyard_bg.png');
    this.load.image('scrapyard-mid', 'assets/backgrounds/scrapyard_mid.png');
    this.load.image('terrain-tile', 'assets/sprites/terrain_tile.png');

    this.load.image('player-hull', 'assets/sprites/player_tank_hull.png');
    this.load.image('enemy-hull', 'assets/sprites/enemy_tank_hull.png');
    this.load.image('gun-barrel', 'assets/sprites/gun_barrel.png');
    this.load.image('steel-barrel', 'assets/sprites/steel_barrel.png');
    this.load.image('cannon-shell', 'assets/sprites/cannon_shell.png');
    this.load.image('shell-he', 'assets/sprites/shell_he.png');
    this.load.image('shell-scatter', 'assets/sprites/shell_scatter.png');
    this.load.image('shell-ap', 'assets/sprites/shell_ap.png');
    this.load.image('shell-acid', 'assets/sprites/shell_acid.png');
    this.load.image('center-barrier', 'assets/sprites/center_barrier.png');
    this.load.image('armored-plate', 'assets/sprites/armored_plate.png');
    this.load.image('collapsible-support', 'assets/sprites/collapsible_support.png');
    this.load.image('container-rust', 'assets/sprites/container_rust.png');
    this.load.image('container-slate', 'assets/sprites/container_slate.png');

    this.load.spritesheet('explosion-anim', 'assets/sprites/explosion_anim_8x4.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.spritesheet('scrap-debris', 'assets/sprites/scrap_debris_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });

    this.load.audio('ambience', 'assets/audio/ambience.mp3');
    this.load.audio('cannon_fire', 'assets/audio/cannon_fire.wav');
    this.load.audio('explosion', 'assets/audio/explosion.wav');
    this.load.audio('acid_splash', 'assets/audio/acid_splash.wav');
    this.load.audio('acid_melt', 'assets/audio/acid_melt.wav');
    this.load.audio('ricochet', 'assets/audio/ricochet.wav');
    this.load.audio('turret_click', 'assets/audio/turret_click.wav');
    this.load.audio('engine_loop', 'assets/audio/engine_loop.wav');
    this.load.audio('tank_land', 'assets/audio/tank_land.wav');
    this.load.audio('tank_shatter', 'assets/audio/tank_shatter.wav');
    this.load.audio('victory', 'assets/audio/victory.wav');
    this.load.audio('defeat', 'assets/audio/defeat.wav');
  }

  public create(): void {
    this.ensureProceduralVfxTextures();
    if (!this.anims.exists('explode')) {
      this.anims.create({
        key: 'explode',
        frames: this.anims.generateFrameNumbers('explosion-anim', { start: 0, end: 16 }),
        frameRate: 24,
        repeat: 0,
      });
    }

    this.audio = new AudioController(this);
    this.terrain = new DestructibleTerrain(this);

    // Background layers
    this.bgSkyRect = this.add
      .rectangle(0, 0, 4000, 3000, 0x726c5f)
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(0);

    this.bgFar = [
      this.add.image(-1024, 420, 'scrapyard-bg').setOrigin(0, 0.5).setScrollFactor(0.18, 0.25).setDepth(1),
      this.add.image(1024, 420, 'scrapyard-bg').setOrigin(0, 0.5).setScrollFactor(0.18, 0.25).setDepth(1),
    ];

    this.bgHaze = this.add
      .image(0, 0, 'atmo-haze')
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(1.5);

    this.bgMid = [
      this.add.image(-1024, 520, 'scrapyard-mid').setOrigin(0, 0.5).setScrollFactor(0.45, 0.45).setDepth(2),
      this.add.image(1024, 520, 'scrapyard-mid').setOrigin(0, 0.5).setScrollFactor(0.45, 0.45).setDepth(2),
    ];

    this.trajectoryGfx = this.add.graphics().setDepth(38);
    this.chargeRing = this.add.image(0, 0, 'spark-dot').setDepth(37).setVisible(false);

    // Setup match battlefield (visible behind Title overlay)
    this.setupBattlefield();

    // Setup HUD
    this.hud = new GameHud(
      this,
      {
        onStartGame: () => this.startGame(),
        onPlayAgain: () => this.restartMatch(),
        onSelectDifficulty: (diff) => {
          this.difficulty = diff;
          this.stats.difficulty = diff;
          this.audio.unlockAndStartAmbience();
          this.audio.playSfx('turret_click', 0.4, 1.0);
        },
        onSelectWeapon: (weapon) => this.selectPlayerWeapon(weapon),
        onToggleMute: () => this.audio.toggleMute(),
        onToggleBgmMute: () => {
          this.audio.unlockAndStartAmbience();
          const bgmMuted = this.audio.toggleBgmMute();
          this.audio.playSfx('turret_click', 0.4, bgmMuted ? 0.85 : 1.1);
          this.syncHud();
          return bgmMuted;
        },
        onTogglePause: () => this.togglePause(),
        onResumeGame: () => {
          this.audio.unlockAndStartAmbience();
          this.audio.playSfx('turret_click', 0.4, 1.05);
          this.setPaused(false);
        },
        onRestartMatch: () => {
          this.audio.unlockAndStartAmbience();
          this.audio.playSfx('turret_click', 0.4, 1.0);
          this.restartMatch();
        },
        onMainMenu: () => {
          this.audio.unlockAndStartAmbience();
          this.audio.playSfx('turret_click', 0.4, 0.9);
          this.returnToMenu();
        },
        onFirePointerDown: () => {
          if (!this.paused && this.phase === 'player_aim') {
            this.audio.unlockAndStartAmbience();
            this.pointerFiring = true;
          }
        },
        onFirePointerUp: () => {
          if (this.pointerFiring) {
            this.pointerFiring = false;
            if (!this.paused && this.phase === 'player_aim' && this.isCharging) {
              this.fireCurrentPlayerShot();
            }
          }
        },
        onAngleAdjust: (deltaDeg: number) => {
          if (!this.paused && this.phase === 'player_aim' && !this.isCharging) {
            this.audio.unlockAndStartAmbience();
            this.angleAdjustQueue += deltaDeg;
          }
        },
      },
      this.difficulty,
    );
    this.hud.setMapName(this.terrain.getMapName());

    // Keyboard bindings
    const kb = this.input.keyboard!;
    this.keys = {
      left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      up: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      down: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
      a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      space: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      enter: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER),
    };

    this.enterKeyHandler = () => {
      if (this.screen === 'title') {
        this.startGame();
      } else if (this.screen === 'gameover') {
        this.restartMatch();
      }
    };
    kb.on('keydown-ENTER', this.enterKeyHandler);

    this.diffKeyHandler = (ev: KeyboardEvent) => {
      if (!ev.repeat && this.screen === 'playing' && (ev.key === 'Escape' || ev.key === 'p' || ev.key === 'P')) {
        this.togglePause();
        return;
      }
      if (this.paused) return;
      if (this.screen === 'title') {
        if (ev.key === '1') this.setDifficulty('recruit');
        else if (ev.key === '2') this.setDifficulty('veteran');
        else if (ev.key === '3') this.setDifficulty('ace');
      } else if (this.screen === 'playing' && this.phase === 'player_aim' && !this.isCharging) {
        if (ev.key === '1') this.selectPlayerWeapon('he');
        else if (ev.key === '2') this.selectPlayerWeapon('scatter');
        else if (ev.key === '3') this.selectPlayerWeapon('ap');
        else if (ev.key === '4') this.selectPlayerWeapon('acid');
      }
    };
    kb.on('keydown', this.diffKeyHandler);

    this.input.on('pointerdown', (_pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
      if (this.paused) return;
      if (currentlyOver && currentlyOver.length > 0) return;
      if (this.screen === 'playing' && this.phase === 'player_projectile') {
        this.splitClickQueued = true;
      }
    });

    // Unlock audio on first pointer or key interaction
    this.input.once('pointerdown', () => this.audio.unlockAndStartAmbience());
    kb.once('keydown', () => this.audio.unlockAndStartAmbience());

    // Camera setup: main camera renders world only; dedicated uiCamera renders HUD at 1:1 scale
    this.uiLayer = this.add.layer(this.hud.getRootObjects()).setDepth(100);
    this.uiCamera = this.cameras.add(0, 0, this.scale.width, this.scale.height);
    this.cameras.main.ignore(this.uiLayer);
    for (const child of this.children.list) {
      if (child !== this.uiLayer) {
        this.uiCamera.ignore(child);
      }
    }

    this.cameras.main.setBounds(0, -480, WORLD_W, WORLD_H + 480);
    this.updateCameraScale(this.scale.width, this.scale.height);
    this.camTargetX = WORLD_W * 0.5;
    this.camTargetY = 560;
    this.cameras.main.centerOn(this.camTargetX, this.camTargetY);

    this.resizeHandler = (size: Phaser.Structs.Size) => {
      this.uiCamera.setSize(size.width, size.height);
      this.updateCameraScale(size.width, size.height);
      this.hud.layout(size.width, size.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
      if (this.enterKeyHandler && this.input.keyboard) {
        this.input.keyboard.off('keydown-ENTER', this.enterKeyHandler);
      }
      if (this.diffKeyHandler && this.input.keyboard) {
        this.input.keyboard.off('keydown', this.diffKeyHandler);
      }
      setTouchControls(false);
      this.audio.destroy();
    });

    setTouchControls(false);
    this.syncHud();
  }

  private selectPlayerWeapon(weapon: ShellType): void {
    if (this.paused || this.phase !== 'player_aim' || this.isCharging) return;
    if (this.selectedWeapon === weapon) return;
    this.selectedWeapon = weapon;
    this.hud.setWeapon(weapon, false);
    this.audio.unlockAndStartAmbience();
    this.audio.playSfx(
      'turret_click',
      0.45,
      weapon === 'ap' ? 1.2 : weapon === 'acid' ? 1.12 : weapon === 'scatter' ? 1.05 : 0.9,
    );
  }

  private setDifficulty(diff: AiDifficulty): void {
    this.difficulty = diff;
    this.stats.difficulty = diff;
    this.hud.setDifficulty(diff);
    this.audio.unlockAndStartAmbience();
    this.audio.playSfx('turret_click', 0.4, 1.0);
  }

  private w<T extends Phaser.GameObjects.GameObject>(obj: T): T {
    if (this.uiCamera) {
      this.uiCamera.ignore(obj);
    }
    return obj;
  }

  private ensureProceduralVfxTextures(): void {
    if (!this.textures.exists('smoke-puff')) {
      const c = this.textures.createCanvas('smoke-puff', 32, 32)!;
      const ctx = c.getContext();
      const g = ctx.createRadialGradient(16, 16, 2, 16, 16, 15);
      g.addColorStop(0, 'rgba(32, 28, 26, 0.95)');
      g.addColorStop(0.55, 'rgba(54, 47, 43, 0.72)');
      g.addColorStop(1, 'rgba(54, 47, 43, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 32, 32);
      c.refresh();
    }

    if (!this.textures.exists('spark-dot')) {
      const c = this.textures.createCanvas('spark-dot', 16, 16)!;
      const ctx = c.getContext();
      const g = ctx.createRadialGradient(8, 8, 1, 8, 8, 7);
      g.addColorStop(0, 'rgba(255, 248, 190, 1)');
      g.addColorStop(0.45, 'rgba(255, 160, 48, 0.95)');
      g.addColorStop(1, 'rgba(255, 90, 15, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 16, 16);
      c.refresh();
    }

    if (!this.textures.exists('acid-drop')) {
      const c = this.textures.createCanvas('acid-drop', 16, 16)!;
      const ctx = c.getContext();
      const g = ctx.createRadialGradient(8, 8, 1, 8, 8, 7.5);
      g.addColorStop(0, 'rgba(224, 255, 180, 1)');
      g.addColorStop(0.45, 'rgba(125, 255, 74, 0.96)');
      g.addColorStop(1, 'rgba(42, 168, 22, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 16, 16);
      c.refresh();
    }

    if (!this.textures.exists('acid-ring')) {
      const c = this.textures.createCanvas('acid-ring', 128, 128)!;
      const ctx = c.getContext();
      const g = ctx.createRadialGradient(64, 64, 18, 64, 64, 62);
      g.addColorStop(0, 'rgba(125, 255, 74, 0)');
      g.addColorStop(0.55, 'rgba(125, 255, 74, 0.32)');
      g.addColorStop(0.84, 'rgba(170, 255, 110, 0.85)');
      g.addColorStop(1, 'rgba(54, 180, 28, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(64, 64, 62, 0, Math.PI * 2);
      ctx.fill();
      c.refresh();
    }

    if (!this.textures.exists('dust-mote')) {
      const c = this.textures.createCanvas('dust-mote', 14, 14)!;
      const ctx = c.getContext();
      const g = ctx.createRadialGradient(7, 7, 1, 7, 7, 6.5);
      g.addColorStop(0, 'rgba(255, 244, 220, 0.98)');
      g.addColorStop(0.5, 'rgba(244, 220, 182, 0.72)');
      g.addColorStop(1, 'rgba(244, 220, 182, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 14, 14);
      c.refresh();
    }

    if (!this.textures.exists('wind-streak')) {
      const c = this.textures.createCanvas('wind-streak', 64, 12)!;
      const ctx = c.getContext();
      const hg = ctx.createLinearGradient(0, 6, 64, 6);
      hg.addColorStop(0, 'rgba(255, 244, 220, 0)');
      hg.addColorStop(0.35, 'rgba(255, 244, 220, 0.75)');
      hg.addColorStop(0.75, 'rgba(255, 248, 232, 0.95)');
      hg.addColorStop(1, 'rgba(255, 248, 232, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.ellipse(32, 6, 30, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      c.refresh();
    }

    if (!this.textures.exists('atmo-haze')) {
      const c = this.textures.createCanvas('atmo-haze', 16, 512)!;
      const ctx = c.getContext();
      const hg = ctx.createLinearGradient(0, 0, 0, 512);
      hg.addColorStop(0, 'rgba(176, 158, 136, 0)');
      hg.addColorStop(0.38, 'rgba(176, 158, 136, 0.05)');
      hg.addColorStop(0.66, 'rgba(172, 154, 132, 0.12)');
      hg.addColorStop(1, 'rgba(164, 146, 126, 0.18)');
      ctx.fillStyle = hg;
      ctx.fillRect(0, 0, 16, 512);
      c.refresh();
    }
  }

  private updateCameraScale(viewW: number, viewH: number): void {
    const wRatio = viewW / 1280;
    const hRatio = viewH / 720;
    this.baseZoom = Phaser.Math.Clamp(Math.min(wRatio * 1.05, hRatio * 1.12), 0.62, 1.18);
    this.bgSkyRect.setPosition(viewW * 0.5, viewH * 0.5);
    this.bgHaze
      .setPosition(viewW * 0.5, viewH * 0.5)
      .setDisplaySize(Math.max(4000, viewW * 2.5), Math.max(2000, viewH * 2.5));
  }

  private setupBattlefield(): void {
    const built = this.terrain.build(this.roundSeed, this.currentVariant);
    this.w(built.tunnelBg);
    this.w(built.terrainSprite);

    const pX = this.terrain.getPlayerSpawnX();
    const pY = this.terrain.findSurfaceBelow(pX, 300);
    this.player = {
      id: 'player',
      name: 'IRON VANGUARD',
      x: pX,
      y: pY,
      vy: 0,
      grounded: true,
      slopeAngle: 0,
      barrelAngleDeg: 42,
      hp: 100,
      maxHp: 100,
      facing: 1,
      smokeTimer: 0,
      fallStartY: pY,
    };

    const eX = this.terrain.getEnemySpawnX();
    const eY = this.terrain.findSurfaceBelow(eX, 300);
    this.enemy = {
      id: 'enemy',
      name: 'RUST REAPER',
      x: eX,
      y: eY,
      vy: 0,
      grounded: true,
      slopeAngle: 0,
      barrelAngleDeg: 46,
      hp: 100,
      maxHp: 100,
      facing: -1,
      smokeTimer: 0,
      fallStartY: eY,
    };

    this.playerVis = this.createTankVisual(this.player, 'player-hull');
    this.enemyVis = this.createTankVisual(this.enemy, 'enemy-hull');

    // 1. Place central barrier pillar split into collapsible destructible levels (bottom-to-top)
    const bSpec = this.terrain.getBarrierSpec();
    const levels = bSpec.levels ?? 4;
    const totalBarrierH = Math.max(80, bSpec.baseY - bSpec.topY);
    const nominalSegH = Math.round(totalBarrierH / levels);
    for (let lvl = 0; lvl < levels; lvl++) {
      const segBot = bSpec.baseY - lvl * nominalSegH;
      const segTop = lvl === levels - 1 ? bSpec.topY : bSpec.baseY - (lvl + 1) * nominalSegH;
      const segH = Math.max(24, segBot - segTop);
      const texKey = `barrier-seg-${lvl}`;
      this.createBarrierSegmentTexture(texKey, bSpec.width, bSpec.baseWidth, segH, lvl, levels);

      const sprite = this.w(
        this.add.image(bSpec.x, segBot, texKey).setOrigin(0.5, 1).setDepth(19),
      );

      const hpBg = this.w(
        this.add
          .rectangle(bSpec.x, segBot - segH - 8, 56, 6, 0x14100d, 0.85)
          .setStrokeStyle(1, 0x5c4c3f, 0.9)
          .setDepth(39)
          .setVisible(false),
      );
      const hpBar = this.w(
        this.add
          .rectangle(bSpec.x - 27, segBot - segH - 8, 54, 4, 0xe89b3c, 1)
          .setOrigin(0, 0.5)
          .setDepth(40)
          .setVisible(false),
      );

      this.barrierSegments.push({
        id: lvl,
        level: lvl,
        x: bSpec.x,
        y: segBot,
        vy: 0,
        grounded: true,
        fallStartY: segBot,
        width: bSpec.width,
        baseWidth: lvl === 0 ? bSpec.baseWidth : bSpec.width,
        height: segH,
        hp: BARRIER_SEG_MAX_HP,
        maxHp: BARRIER_SEG_MAX_HP,
        sprite,
        hpBg,
        hpBar,
      });
    }

    // 2. Place collapsible supports, containers, and armored blocks in unified tier order (0 -> 1 -> 2)
    type SpawnEntry =
      | { kind: 'support'; tier: number; idx: number; spec: ReturnType<DestructibleTerrain['getSupportSpecs']>[number] }
      | { kind: 'container'; tier: number; idx: number; spec: ReturnType<DestructibleTerrain['getContainerSpecs']>[number] }
      | { kind: 'armored'; tier: number; idx: number; spec: ReturnType<DestructibleTerrain['getArmoredBlockSpecs']>[number] };

    const spawnEntries: SpawnEntry[] = [];
    this.terrain.getSupportSpecs().forEach((spec, idx) => {
      spawnEntries.push({ kind: 'support', tier: spec.tier ?? 0, idx, spec });
    });
    this.terrain.getContainerSpecs().forEach((spec, idx) => {
      spawnEntries.push({ kind: 'container', tier: spec.tier ?? 0, idx, spec });
    });
    this.terrain.getArmoredBlockSpecs().forEach((spec, idx) => {
      spawnEntries.push({ kind: 'armored', tier: spec.tier ?? 0, idx, spec });
    });

    const kindRank = { support: 0, container: 1, armored: 2 };
    spawnEntries.sort((a, b) => a.tier - b.tier || kindRank[a.kind] - kindRank[b.kind] || a.idx - b.idx);

    const findHighestStackedSurface = (cx: number, width: number, groundY: number): number => {
      let y = groundY;
      for (const sup of this.supports) {
        if (Math.abs(cx - sup.x) < (width + sup.width) * 0.44) {
          y = Math.min(y, sup.y - sup.height);
        }
      }
      for (const existing of this.containers) {
        if (Math.abs(cx - existing.x) < (width + existing.width) * 0.44) {
          y = Math.min(y, existing.y - existing.height);
        }
      }
      for (const ab of this.armoredBlocks) {
        if (Math.abs(cx - ab.x) < (width + ab.width) * 0.44) {
          y = Math.min(y, ab.y - ab.height);
        }
      }
      return y;
    };

    for (const entry of spawnEntries) {
      if (entry.kind === 'support') {
        const sp = entry.spec;
        const sw = sp.width ?? SUPPORT_DEFAULT_WIDTH;
        const sh = sp.height ?? SUPPORT_DEFAULT_HEIGHT;
        const groundY = this.terrain.queryContainerGroundSupport(sp.x, sp.startY ?? 360, sw).groundY;
        const y = findHighestStackedSurface(sp.x, sw, groundY);

        const sprite = this.w(
          this.add
            .image(sp.x, y, 'collapsible-support')
            .setOrigin(0.5, 252 / 256)
            .setScale(sw / SUPPORT_TEX_BODY_W, sh / SUPPORT_TEX_BODY_H)
            .setDepth(20),
        );

        const hpBg = this.w(
          this.add
            .rectangle(sp.x, y - sh - 8, 52, 6, 0x14100d, 0.85)
            .setStrokeStyle(1, 0x5c4c3f, 0.9)
            .setDepth(39)
            .setVisible(false),
        );
        const hpBar = this.w(
          this.add
            .rectangle(sp.x - 25, y - sh - 8, 50, 4, 0xf2b444, 1)
            .setOrigin(0, 0.5)
            .setDepth(40)
            .setVisible(false),
        );

        this.supports.push({
          id: entry.idx,
          x: sp.x,
          y,
          vy: 0,
          grounded: true,
          fallStartY: y,
          width: sw,
          height: sh,
          hp: SUPPORT_MAX_HP,
          maxHp: SUPPORT_MAX_HP,
          sprite,
          hpBg,
          hpBar,
        });
      } else if (entry.kind === 'container') {
        const sp = entry.spec;
        const texKey = sp.variant === 'rust' ? 'container-rust' : 'container-slate';
        const groundY = this.terrain.queryContainerGroundSupport(sp.x, sp.startY ?? 360, CONTAINER_WIDTH).groundY;
        const y = findHighestStackedSurface(sp.x, CONTAINER_WIDTH, groundY);

        const sprite = this.w(
          this.add
            .image(sp.x, y, texKey)
            .setOrigin(0.5, 250 / 256)
            .setScale(CONTAINER_SCALE)
            .setDepth(21),
        );

        const hpBg = this.w(
          this.add
            .rectangle(sp.x, y - CONTAINER_HEIGHT - 8, 52, 6, 0x14100d, 0.85)
            .setStrokeStyle(1, 0x5c4c3f, 0.9)
            .setDepth(39)
            .setVisible(false),
        );
        const hpBar = this.w(
          this.add
            .rectangle(sp.x - 25, y - CONTAINER_HEIGHT - 8, 50, 4, 0xe59c38, 1)
            .setOrigin(0, 0.5)
            .setDepth(40)
            .setVisible(false),
        );

        this.containers.push({
          id: entry.idx,
          x: sp.x,
          y,
          vy: 0,
          grounded: true,
          fallStartY: y,
          tiltAngle: 0,
          width: CONTAINER_WIDTH,
          height: CONTAINER_HEIGHT,
          hp: CONTAINER_MAX_HP,
          maxHp: CONTAINER_MAX_HP,
          variant: sp.variant,
          sprite,
          hpBg,
          hpBar,
        });
      } else {
        const sp = entry.spec;
        let y: number;
        if (sp.onBarrier && this.barrierSegments.length > 0) {
          y = Math.min(...this.barrierSegments.map((seg) => seg.y - seg.height));
        } else {
          const groundY = this.terrain.queryContainerGroundSupport(sp.x, sp.startY ?? 220, sp.width).groundY;
          y = findHighestStackedSurface(sp.x, sp.width, groundY);
        }

        const texKey = `armored-block-${entry.idx}`;
        this.createArmoredBlockTexture(texKey, sp.width, sp.height);

        const sprite = this.w(
          this.add.image(sp.x, y, texKey).setOrigin(0.5, 1).setDepth(21.5),
        );

        const hpBg = this.w(
          this.add
            .rectangle(sp.x, y - sp.height - 8, 52, 6, 0x14100d, 0.85)
            .setStrokeStyle(1, 0x5c4c3f, 0.9)
            .setDepth(39)
            .setVisible(false),
        );
        const hpBar = this.w(
          this.add
            .rectangle(sp.x - 25, y - sp.height - 8, 50, 4, 0x9cb4c9, 1)
            .setOrigin(0, 0.5)
            .setDepth(40)
            .setVisible(false),
        );

        this.armoredBlocks.push({
          id: entry.idx,
          x: sp.x,
          y,
          vy: 0,
          grounded: true,
          fallStartY: y,
          width: sp.width,
          height: sp.height,
          hp: ARMORED_BLOCK_MAX_HP,
          maxHp: ARMORED_BLOCK_MAX_HP,
          style: sp.style,
          sprite,
          hpBg,
          hpBar,
        });
      }
    }

    // 3. Place heavy steel drums across tactical scrap yard spots (can rest on terrain, supports, containers, or armor)
    const barrelSpots = this.terrain.getBarrelSpots();
    for (let i = 0; i < barrelSpots.length; i++) {
      const bx = barrelSpots[i].x;
      let by = this.terrain.findSurfaceBelow(bx, barrelSpots[i].startY);
      const propTop = this.getContainerTopUnder(bx, barrelSpots[i].startY, 16);
      if (propTop !== null && propTop < by) {
        by = propTop;
      }
      const sprite = this.w(
        this.add
          .image(bx, by, 'steel-barrel')
          .setOrigin(0.5, 252 / 256)
          .setScale(0.21)
          .setDepth(22),
      );

      this.barrels.push({
        id: i,
        x: bx,
        y: by,
        vy: 0,
        grounded: true,
        width: 34,
        height: 52,
        sprite,
      });
    }

    if (this.hud) {
      this.hud.setMapName(this.terrain.getMapName());
    }

    this.syncTankVisuals(this.player, this.playerVis);
    this.syncTankVisuals(this.enemy, this.enemyVis);
  }

  private createBarrierSegmentTexture(
    key: string,
    width: number,
    baseWidth: number,
    height: number,
    level: number,
    totalLevels: number,
  ): void {
    if (this.textures.exists(key)) {
      this.textures.remove(key);
    }
    const texW = level === 0 ? baseWidth : width;
    const tex = this.textures.createCanvas(key, texW, height)!;
    const ctx = tex.getContext();

    const bx0 = 0;
    const bx1 = texW;
    const x0 = Math.floor((texW - width) * 0.5);
    const x1 = x0 + width;
    const flangeY = level === 0 ? Math.max(8, height - 26) : height;

    const buildPath = () => {
      ctx.beginPath();
      ctx.moveTo(x0 + 1.5, 1.5);
      ctx.lineTo(x1 - 1.5, 1.5);
      if (level === 0 && baseWidth > width) {
        ctx.lineTo(x1 - 1.5, flangeY);
        ctx.lineTo(bx1 - 1.5, flangeY);
        ctx.lineTo(bx1 - 1.5, height - 1.5);
        ctx.lineTo(bx0 + 1.5, height - 1.5);
        ctx.lineTo(bx0 + 1.5, flangeY);
        ctx.lineTo(x0 + 1.5, flangeY);
      } else {
        ctx.lineTo(x1 - 1.5, height - 1.5);
        ctx.lineTo(x0 + 1.5, height - 1.5);
      }
      ctx.closePath();
    };

    ctx.save();
    buildPath();
    ctx.clip();

    const barrierTex = this.textures.get('center-barrier');
    const barrierSrc = barrierTex?.getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined;
    if (barrierSrc) {
      // Map each level from bottom (0) to top (totalLevels - 1) to its matching slice of center_barrier.png
      const srcX = 79;
      const srcW = 353;
      const srcTotalY = 5;
      const srcTotalH = 503;
      const sliceFrac = 1 / totalLevels;
      const topFrac = (totalLevels - 1 - level) * sliceFrac;
      const sy = srcTotalY + Math.round(topFrac * srcTotalH);
      const sh = Math.max(20, Math.round(sliceFrac * srcTotalH));
      ctx.drawImage(barrierSrc, srcX, sy, srcW, sh, -2, 0, texW + 4, height);
    } else {
      ctx.fillStyle = '#735036';
      ctx.fillRect(0, 0, texW, height);
    }

    // Subtle modular steel beam divider trim at bottom/top of each level
    ctx.fillStyle = 'rgba(28, 22, 18, 0.78)';
    ctx.fillRect(x0, 0, width, 6);
    ctx.fillRect(x0, height - 5, width, 5);
    ctx.fillStyle = '#8b735b';
    for (let rx = x0 + 12; rx < x1 - 8; rx += 20) {
      ctx.beginPath();
      ctx.arc(rx, 3, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    if (level === 0) {
      const baseGrad = ctx.createLinearGradient(0, height - 24, 0, height);
      baseGrad.addColorStop(0, 'rgba(18, 12, 8, 0)');
      baseGrad.addColorStop(1, 'rgba(12, 8, 6, 0.58)');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, height - 24, texW, 24);
    }

    ctx.restore();

    buildPath();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1b120d';
    ctx.stroke();

    tex.refresh();
  }

  private createArmoredBlockTexture(key: string, width: number, height: number): void {
    if (this.textures.exists(key)) {
      this.textures.remove(key);
    }
    const tex = this.textures.createCanvas(key, width, height)!;
    const ctx = tex.getContext();

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.clip();

    const armorTex = this.textures.get('armored-plate');
    const armorSrc = armorTex?.getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined;
    if (armorSrc) {
      const modH = Math.min(height, Math.max(36, Math.round(width * 0.95)));
      for (let py = 0; py < height; py += modH) {
        const drawH = Math.min(modH, height - py);
        ctx.drawImage(armorSrc, 5, 21, 246, 230, 0, py, width, drawH);
      }
    } else {
      ctx.fillStyle = '#3f4750';
      ctx.fillRect(0, 0, width, height);
    }

    const grad = ctx.createLinearGradient(0, 0, width, 0);
    grad.addColorStop(0, 'rgba(205, 222, 240, 0.18)');
    grad.addColorStop(0.5, 'rgba(30, 36, 44, 0.05)');
    grad.addColorStop(1, 'rgba(10, 12, 16, 0.42)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    const stripeH = Math.min(8, Math.max(5, Math.floor(height * 0.16)));
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, stripeH);
    ctx.clip();
    ctx.fillStyle = '#d48d20';
    ctx.fillRect(0, 0, width, stripeH);
    ctx.fillStyle = '#1d1c1a';
    for (let hx = -16; hx < width + 16; hx += 14) {
      ctx.beginPath();
      ctx.moveTo(hx, stripeH);
      ctx.lineTo(hx + 6, 0);
      ctx.lineTo(hx + 11, 0);
      ctx.lineTo(hx + 5, stripeH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();

    ctx.lineWidth = 3;
    ctx.strokeStyle = '#12151a';
    ctx.strokeRect(1.5, 1.5, width - 3, height - 3);
    tex.refresh();
  }

  private createTankVisual(tank: TankState, hullKey: string): TankVisual {
    const hullOriginY = tank.id === 'player' ? 250 / 256 : 252 / 256;
    const hull = this.w(
      this.add.image(tank.x, tank.y, hullKey).setOrigin(0.5, hullOriginY).setScale(TANK_SCALE).setDepth(26),
    );

    const barrel = this.w(
      this.add
        .image(tank.x, tank.y, 'gun-barrel')
        .setOrigin(28 / 256, 0.5)
        .setScale(BARREL_SCALE)
        .setDepth(25),
    );
    if (tank.facing === -1) {
      barrel.setFlipY(true);
    }

    const hpBg = this.w(
      this.add.rectangle(tank.x, tank.y - 68, 56, 8, 0x14100d, 0.85).setStrokeStyle(1, 0x5c4c3f, 0.9).setDepth(40),
    );
    const hpBar = this.w(
      this.add
        .rectangle(tank.x - 27, tank.y - 68, 54, 6, tank.id === 'player' ? 0x4d94db : 0xe35442, 1)
        .setOrigin(0, 0.5)
        .setDepth(41),
    );

    return { hull, barrel, hpBg, hpBar };
  }

  private syncTankVisuals(tank: TankState, vis: TankVisual): void {
    const alive = tank.hp > 0;
    vis.hull.setVisible(alive);
    vis.barrel.setVisible(alive);
    vis.hpBg.setVisible(alive && this.screen === 'playing');
    vis.hpBar.setVisible(alive && this.screen === 'playing');
    if (!alive) return;

    vis.hull.setPosition(tank.x, tank.y);
    vis.hull.setRotation(tank.slopeAngle);

    // Turret pivot offset in local hull space
    const localDx = tank.id === 'player' ? (294 - 256) * TANK_SCALE : (212 - 256) * TANK_SCALE;
    const localDy = tank.id === 'player' ? (120 - 250) * TANK_SCALE : (108 - 252) * TANK_SCALE;

    const cosS = Math.cos(tank.slopeAngle);
    const sinS = Math.sin(tank.slopeAngle);
    const pivotX = tank.x + localDx * cosS - localDy * sinS;
    const pivotY = tank.y + localDx * sinS + localDy * cosS;

    vis.barrel.setPosition(pivotX, pivotY);
    vis.barrel.setRotation(this.getBarrelWorldRadians(tank));

    // In-world floating HP bar
    const barW = 54;
    const barY = tank.y - 65;
    vis.hpBg.setPosition(tank.x, barY);
    vis.hpBar.setPosition(tank.x - barW * 0.5, barY);
    const ratio = Phaser.Math.Clamp(tank.hp / tank.maxHp, 0, 1);
    vis.hpBar.setScale(ratio, 1);
  }

  private getBarrelWorldRadians(tank: TankState): number {
    const elevRad = Phaser.Math.DegToRad(tank.barrelAngleDeg);
    if (tank.facing === 1) {
      return -elevRad + tank.slopeAngle * 0.45;
    }
    return Math.PI + elevRad + tank.slopeAngle * 0.45;
  }

  private getMuzzleWorldPos(tank: TankState, vis: TankVisual): { x: number; y: number; angleRad: number } {
    const angleRad = this.getBarrelWorldRadians(tank);
    return {
      x: vis.barrel.x + Math.cos(angleRad) * BARREL_MUZZLE_LEN,
      y: vis.barrel.y + Math.sin(angleRad) * BARREL_MUZZLE_LEN,
      angleRad,
    };
  }

  public startGame(): void {
    if (this.screen === 'playing') return;
    this.audio.unlockAndStartAmbience();
    this.screen = 'playing';
    this.phase = 'player_aim';
    this.turnNumber = 1;
    this.turnTimeLeft = TURN_TIME_LIMIT;
    this.stats.difficulty = this.difficulty;
    this.enemyLastHp = this.enemy.hp;
    this.aiWasBlockedLastTurn = false;
    this.rollWind(true);
    this.hud.setLastShotPower(null);
    this.spawnCallout(this.player.x + 175, this.player.y - 122, `SECTOR: ${this.terrain.getMapName()}`, '#f2d084');
    setTouchControls(true);
    this.syncHud();
  }

  private clearDynamicObjects(): void {
    for (const pr of this.projectiles) {
      pr.sprite.destroy();
    }
    this.projectiles = [];
    for (const b of this.barrels) b.sprite.destroy();
    this.barrels = [];
    for (const s of this.supports) {
      s.sprite.destroy();
      s.hpBg.destroy();
      s.hpBar.destroy();
    }
    this.supports = [];
    for (const c of this.containers) {
      c.sprite.destroy();
      c.hpBg.destroy();
      c.hpBar.destroy();
    }
    this.containers = [];
    for (const ab of this.armoredBlocks) {
      ab.sprite.destroy();
      ab.hpBg.destroy();
      ab.hpBar.destroy();
    }
    this.armoredBlocks = [];
    for (const seg of this.barrierSegments) {
      seg.sprite.destroy();
      seg.hpBg.destroy();
      seg.hpBar.destroy();
    }
    this.barrierSegments = [];
    for (const d of this.debris) d.sprite.destroy();
    this.debris = [];
    for (const p of this.particles) p.sprite.destroy();
    this.particles = [];
    this.playerVis.hull.destroy();
    this.playerVis.barrel.destroy();
    this.playerVis.hpBg.destroy();
    this.playerVis.hpBar.destroy();
    this.enemyVis.hull.destroy();
    this.enemyVis.barrel.destroy();
    this.enemyVis.hpBg.destroy();
    this.enemyVis.hpBar.destroy();
  }

  public restartMatch(variantOverride?: MapVariantId): void {
    this.setPaused(false);
    this.tweens.killAll();
    this.roundSeed += 1 + Math.floor(Math.random() * 97);
    this.currentVariant = variantOverride ?? this.pickRandomVariant(this.currentVariant);
    this.audio.stopEngine();

    this.clearDynamicObjects();

    this.init();
    this.setupBattlefield();
    this.startGame();
  }

  public returnToMenu(): void {
    this.setPaused(false);
    this.tweens.killAll();
    this.roundSeed += 1 + Math.floor(Math.random() * 97);
    this.currentVariant = this.pickRandomVariant(this.currentVariant);
    this.audio.stopEngine();

    this.clearDynamicObjects();

    this.init();
    this.setupBattlefield();
    setTouchControls(false);
    this.syncHud();
  }

  private getWindState(): WindState {
    const absAccel = Math.abs(this.windAccel);
    if (absAccel < 4) {
      return { accel: 0, speedMph: 0, direction: 'calm' };
    }
    return {
      accel: this.windAccel,
      speedMph: Math.max(1, Math.round(absAccel / 4.35)),
      direction: this.windAccel > 0 ? 'right' : 'left',
    };
  }

  private rollWind(isInitial: boolean): void {
    if (isInitial) {
      let w = (Math.random() * 2 - 1) * 78;
      if (Math.abs(w) < 10) w = Math.random() < 0.25 ? 0 : (Math.random() < 0.5 ? -22 : 22);
      this.windAccel = Math.round(w);
    } else {
      // Shift wind each turn: moderate drift with occasional gust reversal
      const flip = Math.random() < 0.28 ? -0.65 : 1;
      const delta = (Math.random() * 2 - 1) * 48;
      let next = this.windAccel * flip + delta;
      if (Math.abs(next) < 8) next = 0;
      this.windAccel = Math.round(Phaser.Math.Clamp(next, -WIND_ACCEL_MAX, WIND_ACCEL_MAX));
    }
  }

  public update(time: number, delta: number): void {
    if (this.paused) return;
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt, time);
    this.updateCamera(dt);
    this.drawAimGuide();
    this.syncTankVisuals(this.player, this.playerVis);
    this.syncTankVisuals(this.enemy, this.enemyVis);
    this.syncHud();
  }

  public stepSimulation(dt: number, nowMs = performance.now()): void {
    if (this.paused) return;
    // 1. Update segmented central pillar, collapsible props (supports/containers/armored blocks), tanks, and barrels
    this.updateBarrierPhysics(dt);
    this.updateCollapsiblePropsPhysics(dt);
    this.updateTankPhysics(this.player, dt);
    this.updateTankPhysics(this.enemy, dt);
    this.updateBarrelPhysics(dt);

    // 2. Damaged tank & container smoke/spark vents + ambient wind dust
    this.updateTankDamageVfx(this.player, dt);
    this.updateTankDamageVfx(this.enemy, dt);
    this.updateAmbientWindVfx(dt);

    // 3. Debris & spark/smoke particles
    this.updateDebrisAndParticles(dt);

    if (this.screen !== 'playing') {
      return;
    }

    // 4. Phase logic
    if (this.phase === 'player_aim') {
      this.updatePlayerTurn(dt, nowMs);
    } else if (this.phase === 'player_projectile' || this.phase === 'ai_projectile') {
      this.updateProjectiles(dt);
    } else if (this.phase === 'ai_turn') {
      this.updateAiTurn(dt, nowMs);
    } else if (this.phase === 'settling') {
      this.settleTimer -= dt;
      const allSettled =
        (this.player.grounded && this.enemy.grounded && this.areContainersGrounded()) ||
        this.settleTimer < -2.4;
      if (this.settleTimer <= 0 && allSettled) {
        if (this.player.hp <= 0 || this.enemy.hp <= 0) {
          this.triggerGameOver();
        } else if (this.pendingNextTurn === 'enemy') {
          this.beginAiTurn();
        } else {
          this.beginPlayerTurn();
        }
      }
    }
  }

  private areContainersGrounded(): boolean {
    for (const seg of this.barrierSegments) {
      if (seg.hp > 0 && !seg.grounded) return false;
    }
    for (const s of this.supports) {
      if (s.hp > 0 && !s.grounded) return false;
    }
    for (const c of this.containers) {
      if (c.hp > 0 && !c.grounded) return false;
    }
    for (const ab of this.armoredBlocks) {
      if (ab.hp > 0 && !ab.grounded) return false;
    }
    for (const b of this.barrels) {
      if (!b.grounded) return false;
    }
    return true;
  }

  private readGamepadInput(): { moveX: number; aimY: number; fireHeld: boolean } {
    let moveX = 0;
    let aimY = 0;
    let fireHeld = false;
    try {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const pad of pads) {
        if (!pad) continue;
        const ax0 = pad.axes[0] ?? 0;
        const ax1 = pad.axes[1] ?? 0;
        if (Math.abs(ax0) > 0.25) moveX = Math.sign(ax0);
        if (Math.abs(ax1) > 0.25) aimY = -Math.sign(ax1);
        if (pad.buttons[14]?.pressed) moveX = -1;
        if (pad.buttons[15]?.pressed) moveX = 1;
        if (pad.buttons[12]?.pressed) aimY = 1;
        if (pad.buttons[13]?.pressed) aimY = -1;
        if (pad.buttons[0]?.pressed || pad.buttons[7]?.pressed) fireHeld = true;
      }
    } catch {
      // Ignore gamepad access restrictions
    }
    return { moveX, aimY, fireHeld };
  }

  private updatePlayerTurn(dt: number, nowMs: number): void {
    this.splitClickQueued = false;

    // Turn countdown timer
    this.turnTimeLeft = Math.max(0, this.turnTimeLeft - dt);
    if (this.turnTimeLeft <= 0) {
      this.expirePlayerTurn();
      return;
    }

    const gp = this.readGamepadInput();
    const fireDown = this.keys.space.isDown || this.pointerFiring || gp.fireHeld;

    // Start / sustain charge
    if (fireDown && !this.isCharging) {
      this.isCharging = true;
      this.chargePower01 = 0.08;
      this.chargeDir = 1;
      this.audio.setEngineMoving(false);
    }

    if (this.isCharging) {
      if (fireDown) {
        // Climb power smoothly 0.08 -> 1.0 over ~1.25s, oscillating near top if held long
        this.chargePower01 += this.chargeDir * dt * 0.75;
        if (this.chargePower01 >= 1.0) {
          this.chargePower01 = 1.0;
          this.chargeDir = -1;
        } else if (this.chargePower01 <= 0.12 && this.chargeDir === -1) {
          this.chargePower01 = 0.12;
          this.chargeDir = 1;
        }
        this.spaceWasDown = true;
        return;
      } else {
        // Released! Launch bullet and end player's turn immediately
        this.spaceWasDown = false;
        this.fireCurrentPlayerShot();
        return;
      }
    }

    this.spaceWasDown = fireDown;

    // Driving within turn time constraint (supporting tunnels, barrels, barrier & containers)
    let moveDir: -1 | 0 | 1 = 0;
    if (this.keys.left.isDown || this.keys.a.isDown || gp.moveX < 0) moveDir -= 1;
    if (this.keys.right.isDown || this.keys.d.isDown || gp.moveX > 0) moveDir += 1;

    let moving = false;
    if (moveDir !== 0) {
      const supportNow = this.terrain.querySupport(this.player.x, this.player.y, 44, 38);
      const nearGround = this.player.grounded || Math.abs(supportNow.groundY - this.player.y) <= 18;
      if (nearGround) {
        moving = this.tryMoveTankHoriz(this.player, moveDir as -1 | 1, TANK_MOVE_SPEED, dt, 70, WORLD_W - 70);
      }
    }
    this.audio.setEngineMoving(moving);

    // Barrel elevation
    let aimDir = 0;
    if (this.keys.up.isDown || this.keys.w.isDown || gp.aimY > 0) aimDir += 1;
    if (this.keys.down.isDown || this.keys.s.isDown || gp.aimY < 0) aimDir -= 1;

    if (aimDir !== 0 || this.angleAdjustQueue !== 0) {
      const prevAngle = Math.round(this.player.barrelAngleDeg);
      this.player.barrelAngleDeg = Phaser.Math.Clamp(
        this.player.barrelAngleDeg + aimDir * BARREL_AIM_SPEED * dt + this.angleAdjustQueue,
        -5,
        85,
      );
      this.angleAdjustQueue = 0;
      if (Math.round(this.player.barrelAngleDeg) !== prevAngle) {
        this.audio.playTurretClick(nowMs);
      }
    }
  }

  private tryMoveTankHoriz(
    tank: TankState,
    moveDir: -1 | 1,
    speed: number,
    dt: number,
    minX: number,
    maxX: number,
  ): boolean {
    const totalStep = moveDir * speed * dt;
    const clampedTarget = Phaser.Math.Clamp(tank.x + totalStep, minX, maxX);
    const delta = clampedTarget - tank.x;
    if (Math.abs(delta) < 0.01) return false;

    const smoothAtTank = (): boolean => {
      const probeX = Phaser.Math.Clamp(tank.x + moveDir * 2, minX, maxX);
      if (this.hitsObstacleHoriz(tank.x, probeX, tank.y, 44)) {
        return false;
      }
      const supCheck = this.terrain.querySupport(tank.x, tank.y, 44, 38);
      const cTopCheck = this.getContainerTopUnder(tank.x, tank.y, 34);
      if (cTopCheck !== null && supCheck.groundY > cTopCheck + 6) {
        return false;
      }
      const changed = this.terrain.smoothTerrainUnderTreads(tank.x, tank.y, 44, moveDir);
      if (changed) {
        const postSup = this.terrain.querySupport(tank.x, tank.y, 44, 38);
        if (postSup.groundY <= tank.y + 6) {
          tank.y = postSup.groundY;
          tank.grounded = true;
          tank.vy = 0;
        }
        if (Math.random() < 0.45) {
          this.spawnParticle(
            'dust-mote',
            tank.x + moveDir * 36 + (Math.random() - 0.5) * 10,
            tank.y - 3,
            -moveDir * (18 + Math.random() * 24),
            -16 - Math.random() * 22,
            0.38,
            0.55,
            0.95,
            0.35,
            0xbfa07a,
            { startAlpha: 0.55 },
          );
        }
      }
      return changed;
    };

    // Actively smooth/flatten crater rims and small terrain faults starting at the tank's leading edge
    smoothAtTank();

    const subSteps = Math.max(1, Math.ceil(Math.abs(delta) / 2));
    const subStep = delta / subSteps;
    let movedTotal = 0;

    for (let i = 0; i < subSteps; i++) {
      const nextX = Phaser.Math.Clamp(tank.x + subStep, minX, maxX);
      if (this.hitsObstacleHoriz(tank.x, nextX, tank.y, 44)) {
        break;
      }
      if (!this.terrain.canTankMove(nextX, moveDir, tank.y)) {
        if (smoothAtTank() && this.terrain.canTankMove(nextX, moveDir, tank.y)) {
          // Smoothed edge cleared the blockage; proceed
        } else {
          break;
        }
      }
      movedTotal += Math.abs(nextX - tank.x);
      tank.x = nextX;

      // Immediately track upward/downward slope so subsequent sub-steps climb smoothly
      const sup = this.terrain.querySupport(tank.x, tank.y, 44, 38);
      const cTop = this.getContainerTopUnder(tank.x, tank.y, 34);
      const groundY = cTop !== null && cTop < sup.groundY ? cTop : sup.groundY;
      if (groundY <= tank.y + 4) {
        tank.y = groundY;
        tank.grounded = true;
        tank.vy = 0;
      }
    }

    if (movedTotal > 0.05) {
      if (subSteps > 1) {
        smoothAtTank();
      }
      return true;
    }

    return false;
  }

  private expirePlayerTurn(): void {
    this.isCharging = false;
    this.chargePower01 = 0;
    this.pointerFiring = false;
    this.spaceWasDown = false;
    this.splitClickQueued = false;
    this.angleAdjustQueue = 0;
    this.audio.setEngineMoving(false);

    this.lastImpactX = this.player.x;
    this.lastImpactY = this.player.y - 60;
    this.spawnCallout(this.player.x, this.player.y - 78, "TIME'S UP!", '#ff7a59');
    this.pendingNextTurn = 'enemy';
    this.settleTimer = 0.55;
    this.phase = 'settling';
  }

  private hitsObstacleHoriz(curX: number, nextX: number, y: number, tankHalfW: number): boolean {
    for (const b of this.barrels) {
      if (
        Math.abs(nextX - b.x) < tankHalfW + b.width * 0.42 &&
        Math.abs(nextX - b.x) < Math.abs(curX - b.x) &&
        Math.abs(y - b.y) < 38
      ) {
        return true;
      }
    }
    for (const s of this.supports) {
      if (s.hp <= 0) continue;
      if (
        Math.abs(nextX - s.x) < tankHalfW + s.width * 0.46 &&
        Math.abs(nextX - s.x) < Math.abs(curX - s.x) &&
        y > s.y - s.height + 6 &&
        y - 40 < s.y
      ) {
        return true;
      }
    }
    for (const c of this.containers) {
      if (c.hp <= 0) continue;
      if (
        Math.abs(nextX - c.x) < tankHalfW + c.width * 0.46 &&
        Math.abs(nextX - c.x) < Math.abs(curX - c.x) &&
        y > c.y - c.height + 6 &&
        y - 40 < c.y
      ) {
        return true;
      }
    }
    for (const ab of this.armoredBlocks) {
      if (ab.hp <= 0) continue;
      if (
        Math.abs(nextX - ab.x) < tankHalfW + ab.width * 0.46 &&
        Math.abs(nextX - ab.x) < Math.abs(curX - ab.x) &&
        y > ab.y - ab.height + 6 &&
        y - 40 < ab.y
      ) {
        return true;
      }
    }
    for (const seg of this.barrierSegments) {
      if (seg.hp <= 0) continue;
      if (
        Math.abs(nextX - seg.x) < tankHalfW + seg.width * 0.46 &&
        Math.abs(nextX - seg.x) < Math.abs(curX - seg.x) &&
        y > seg.y - seg.height + 6 &&
        y - 40 < seg.y
      ) {
        return true;
      }
    }
    return false;
  }

  private fireCurrentPlayerShot(): void {
    const power = Phaser.Math.Clamp(this.chargePower01, 0.08, 1);
    this.isCharging = false;
    this.pointerFiring = false;
    this.splitClickQueued = false;
    this.audio.setEngineMoving(false);
    this.hud.setLastShotPower(power);
    this.stats.playerShots += 1;

    this.launchProjectile(this.player, this.playerVis, power, this.selectedWeapon);
    this.phase = 'player_projectile';
  }

  private getAiMinSafeX(): number {
    const b = this.terrain.getBarrierSpec();
    return Math.max(1150, b.x + b.baseWidth * 0.5 + 75);
  }

  private beginAiTurn(): void {
    this.phase = 'ai_turn';
    this.aiStage = 'wait';
    this.aiThinkTimer = this.difficulty === 'recruit' ? 0.72 : this.difficulty === 'ace' ? 0.42 : 0.55;
    const tookDamage = this.enemy.hp < this.enemyLastHp;
    this.enemyLastHp = this.enemy.hp;
    const minAiX = this.getAiMinSafeX();

    if (this.difficulty === 'recruit') {
      if (this.enemy.x > WORLD_W - 140) {
        this.aiMoveDir = -1;
        this.aiMoveTimeLeft = 0.35;
      } else if (this.enemy.x < minAiX + 60) {
        this.aiMoveDir = 1;
        this.aiMoveTimeLeft = 0.35;
      } else if (Math.random() < 0.22) {
        this.aiMoveDir = Math.random() < 0.5 ? -1 : 1;
        this.aiMoveTimeLeft = 0.22;
      } else {
        this.aiMoveDir = 0;
        this.aiMoveTimeLeft = 0;
      }
      return;
    }

    if (this.difficulty === 'veteran') {
      if (this.enemy.x > WORLD_W - 135) {
        this.aiMoveDir = -1;
        this.aiMoveTimeLeft = 0.45;
      } else if (this.enemy.x < minAiX + 30) {
        this.aiMoveDir = 1;
        this.aiMoveTimeLeft = 0.45;
      } else if (tookDamage || this.aiWasBlockedLastTurn) {
        this.aiMoveDir = this.enemy.x > 1700 ? -1 : Math.random() < 0.5 ? -1 : 1;
        this.aiMoveTimeLeft = 0.45 + Math.random() * 0.3;
      } else if (Math.random() < 0.4) {
        this.aiMoveDir = Math.random() < 0.5 ? -1 : 1;
        this.aiMoveTimeLeft = 0.28 + Math.random() * 0.25;
      } else {
        this.aiMoveDir = 0;
        this.aiMoveTimeLeft = 0;
      }
      return;
    }

    // Ace: evaluates candidate nearby positions across HE, AP, and Acid sightlines & evades after taking hits
    const aceAngles = [14, 22, 32, 42, 52, 62, 72, 78];
    const evalCurrHe = this.terrain.evaluateAiShot(
      this.enemy.x,
      this.enemy.y,
      this.player.x,
      this.player.y,
      this.barrels,
      this.containers,
      this.windAccel,
      aceAngles,
      true,
      'he',
      this.supports,
      this.armoredBlocks,
      this.barrierSegments,
    );
    const evalCurrAp = this.terrain.evaluateAiShot(
      this.enemy.x,
      this.enemy.y,
      this.player.x,
      this.player.y,
      this.barrels,
      this.containers,
      this.windAccel,
      [8, 14, 20, 28, 36],
      true,
      'ap',
      this.supports,
      this.armoredBlocks,
      this.barrierSegments,
    );
    const evalCurrAcid = this.terrain.evaluateAiShot(
      this.enemy.x,
      this.enemy.y,
      this.player.x,
      this.player.y,
      this.barrels,
      this.containers,
      this.windAccel,
      aceAngles,
      true,
      'acid',
      this.supports,
      this.armoredBlocks,
      this.barrierSegments,
    );

    const offsets = [-110, -60, 60, 110];
    let bestOffset = 0;
    let bestPosScore =
      Math.min(evalCurrHe.bestScore, evalCurrAp.bestScore, evalCurrAcid.bestScore) + (tookDamage ? 22 : 0);

    for (const off of offsets) {
      const testX = Phaser.Math.Clamp(this.enemy.x + off, minAiX, WORLD_W - 100);
      if (Math.abs(testX - this.enemy.x) < 25) continue;
      const dir = Math.sign(testX - this.enemy.x);
      if (
        !this.terrain.canTankMove(this.enemy.x + dir * 24, dir, this.enemy.y) ||
        this.hitsObstacleHoriz(this.enemy.x, testX, this.enemy.y, 44)
      ) {
        continue;
      }
      const testY = this.terrain.findSurfaceBelow(testX, this.enemy.y - 24);
      if (Math.abs(testY - this.enemy.y) > 40) continue;

      const evalHe = this.terrain.evaluateAiShot(
        testX,
        testY,
        this.player.x,
        this.player.y,
        this.barrels,
        this.containers,
        this.windAccel,
        aceAngles,
        true,
        'he',
        this.supports,
        this.armoredBlocks,
        this.barrierSegments,
      );
      const evalAp = this.terrain.evaluateAiShot(
        testX,
        testY,
        this.player.x,
        this.player.y,
        this.barrels,
        this.containers,
        this.windAccel,
        [8, 14, 20, 28, 36],
        true,
        'ap',
        this.supports,
        this.armoredBlocks,
        this.barrierSegments,
      );
      const evalAcid = this.terrain.evaluateAiShot(
        testX,
        testY,
        this.player.x,
        this.player.y,
        this.barrels,
        this.containers,
        this.windAccel,
        aceAngles,
        true,
        'acid',
        this.supports,
        this.armoredBlocks,
        this.barrierSegments,
      );
      const score = Math.min(evalHe.bestScore, evalAp.bestScore, evalAcid.bestScore);
      if (score + 6 < bestPosScore) {
        bestPosScore = score;
        bestOffset = testX - this.enemy.x;
      }
    }

    if (Math.abs(bestOffset) >= 25) {
      this.aiMoveDir = bestOffset > 0 ? 1 : -1;
      this.aiMoveTimeLeft = Phaser.Math.Clamp(Math.abs(bestOffset) / (TANK_MOVE_SPEED * 0.85), 0.25, 0.95);
    } else if (tookDamage) {
      this.aiMoveDir = this.enemy.x > 1680 ? -1 : 1;
      this.aiMoveTimeLeft = 0.45;
    } else {
      this.aiMoveDir = 0;
      this.aiMoveTimeLeft = 0;
    }
  }

  private beginPlayerTurn(): void {
    this.turnNumber += 1;
    this.stats.turns = this.turnNumber;
    this.turnTimeLeft = TURN_TIME_LIMIT;
    this.isCharging = false;
    this.chargePower01 = 0;
    this.splitClickQueued = false;
    this.rollWind(false);
    this.phase = 'player_aim';
  }

  private computeAndStoreAiShot(): void {
    const sol = this.terrain.chooseAiWeaponAndShot(
      this.enemy.x,
      this.enemy.y,
      this.player.x,
      this.player.y,
      this.barrels,
      this.containers,
      this.turnNumber,
      this.difficulty,
      this.windAccel,
      this.supports,
      this.armoredBlocks,
      this.barrierSegments,
    );
    this.aiSelectedWeapon = sol.weapon;
    this.aiTargetAngle = sol.angleDeg;
    this.aiTargetPower = sol.power01;
    this.aiWasBlockedLastTurn = sol.blocked;

    const spec = WEAPONS[this.aiSelectedWeapon];
    this.spawnCallout(this.enemy.x, this.enemy.y - 84, `AI: ${spec.name}`, spec.colorHex);
  }

  private updateAiTurn(dt: number, nowMs: number): void {
    if (this.aiStage === 'wait') {
      this.aiThinkTimer -= dt;
      if (this.aiThinkTimer <= 0) {
        this.aiStage = this.aiMoveTimeLeft > 0 ? 'move' : 'aim';
        if (this.aiStage === 'aim') {
          this.computeAndStoreAiShot();
        }
      }
      return;
    }

    if (this.aiStage === 'move') {
      this.aiMoveTimeLeft -= dt;
      const moved =
        this.aiMoveDir !== 0 &&
        this.tryMoveTankHoriz(
          this.enemy,
          this.aiMoveDir,
          TANK_MOVE_SPEED * 0.85,
          dt,
          this.getAiMinSafeX() - 40,
          WORLD_W - 80,
        );
      if (moved) {
        this.audio.setEngineMoving(true);
      } else {
        this.aiMoveTimeLeft = 0;
      }

      if (this.aiMoveTimeLeft <= 0) {
        this.audio.setEngineMoving(false);
        this.computeAndStoreAiShot();
        this.aiStage = 'aim';
      }
      return;
    }

    if (this.aiStage === 'aim') {
      const diff = this.aiTargetAngle - this.enemy.barrelAngleDeg;
      const step = BARREL_AIM_SPEED * dt;
      if (Math.abs(diff) <= step) {
        this.enemy.barrelAngleDeg = this.aiTargetAngle;
        this.aiStage = 'charge';
        this.aiChargeProgress = 0;
      } else {
        this.enemy.barrelAngleDeg += Math.sign(diff) * step;
        this.audio.playTurretClick(nowMs);
      }
      return;
    }

    if (this.aiStage === 'charge') {
      this.aiChargeProgress += dt * 1.15;
      if (this.aiChargeProgress >= 0.72) {
        this.launchProjectile(this.enemy, this.enemyVis, this.aiTargetPower, this.aiSelectedWeapon);
        this.phase = 'ai_projectile';
      }
    }
  }

  private launchProjectile(tank: TankState, vis: TankVisual, power01: number, shellType: ShellType): void {
    const weapon = WEAPONS[shellType];
    const muzzle = this.getMuzzleWorldPos(tank, vis);
    const baseSpeed = MIN_LAUNCH_SPEED + (MAX_LAUNCH_SPEED - MIN_LAUNCH_SPEED) * power01;
    const speed = baseSpeed * weapon.speedMultiplier;
    const vx = Math.cos(muzzle.angleRad) * speed;
    const vy = Math.sin(muzzle.angleRad) * speed;

    const sprite = this.w(
      this.add
        .image(muzzle.x, muzzle.y, weapon.textureKey)
        .setScale(weapon.spriteScale)
        .setRotation(muzzle.angleRad)
        .setDepth(32),
    );

    this.projectiles.push({
      active: true,
      owner: tank.id,
      shellType,
      isBomblet: false,
      hasSplit: false,
      penetrationLeft: weapon.penetrationBudget,
      boredDistance: 0,
      inSolid: false,
      piercedContainers: [],
      piercedSupports: [],
      piercedArmoredBlocks: [],
      piercedBarrierSegments: [],
      x: muzzle.x,
      y: muzzle.y,
      vx,
      vy,
      age: 0,
      ricochetCount: 0,
      ricochetCooldown: 0,
      trailTimer: 0,
      sprite,
    });

    // Muzzle blast sparks & sound
    this.audio.playSfx(
      'cannon_fire',
      0.78,
      shellType === 'ap' ? 1.18 : shellType === 'acid' ? 1.08 : shellType === 'scatter' ? 1.05 : 0.96,
    );
    this.cameras.main.shake(shellType === 'ap' ? 150 : 120, shellType === 'ap' ? 0.005 : 0.004);
    this.spawnBurstParticles(muzzle.x, muzzle.y, 12, Math.cos(muzzle.angleRad) * 180, Math.sin(muzzle.angleRad) * 180, true);
  }

  private splitScatterShell(parent: ProjectileState): void {
    const baseAngle = Math.atan2(parent.vy, parent.vx);
    const baseSpeed = Math.hypot(parent.vx, parent.vy);
    const count = WEAPONS.scatter.bombletCount;
    const half = (count - 1) * 0.5;

    this.audio.playSfx('explosion', 0.48, 1.45);
    this.spawnBurstParticles(parent.x, parent.y, 14, parent.vx * 0.25, parent.vy * 0.25, true);
    this.spawnCallout(parent.x, parent.y - 26, 'AIRBURST!', '#ff9b66');

    for (let i = 0; i < count; i++) {
      const offset = i - half;
      const bAngle = baseAngle + offset * 0.105;
      const bSpeed = baseSpeed * (0.92 + (half - Math.abs(offset)) * 0.04);
      const bvx = Math.cos(bAngle) * bSpeed;
      const bvy = Math.sin(bAngle) * bSpeed;

      const sprite = this.w(
        this.add
          .image(parent.x, parent.y, 'shell-scatter')
          .setScale(0.095)
          .setTint(0xffaa55)
          .setRotation(bAngle)
          .setDepth(32),
      );

      this.projectiles.push({
        active: true,
        owner: parent.owner,
        shellType: 'scatter',
        isBomblet: true,
        hasSplit: true,
        penetrationLeft: 0,
        boredDistance: 0,
        inSolid: false,
        piercedContainers: [],
        piercedSupports: [],
        piercedArmoredBlocks: [],
        piercedBarrierSegments: [],
        x: parent.x,
        y: parent.y,
        vx: bvx,
        vy: bvy,
        age: parent.age,
        ricochetCount: parent.ricochetCount,
        ricochetCooldown: 0.04,
        trailTimer: 0,
        sprite,
      });
    }

    parent.active = false;
    parent.sprite.destroy();
  }

  private updateProjectiles(dt: number): void {
    if (this.projectiles.length === 0) return;

    const gp = this.readGamepadInput();
    const spaceDown = this.keys.space.isDown || gp.fireHeld;
    const spaceJustPressed = spaceDown && !this.spaceWasDown;
    this.spaceWasDown = spaceDown;
    const manualSplitRequested = spaceJustPressed || this.splitClickQueued;
    this.splitClickQueued = false;

    let turnOwner: 'player' | 'enemy' = this.phase === 'player_projectile' ? 'player' : 'enemy';

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (!p.active) {
        p.sprite.destroy();
        this.projectiles.splice(i, 1);
        continue;
      }

      turnOwner = p.owner;
      const weapon = WEAPONS[p.shellType];

      p.age += dt;
      p.ricochetCooldown = Math.max(0, p.ricochetCooldown - dt);

      // Scatter mid-air split trigger (manual Space/click or near apex)
      if (p.shellType === 'scatter' && !p.isBomblet && !p.hasSplit) {
        const canManualSplit = p.owner === 'player' && p.age >= 0.14 && manualSplitRequested;
        const autoApexSplit = (p.age >= 0.24 && p.vy >= 35) || p.age >= 0.62;
        if (canManualSplit || autoApexSplit) {
          this.splitScatterShell(p);
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      // Emit trail behind flying shell
      p.trailTimer += dt;
      const trailInterval = p.shellType === 'ap' ? 0.015 : p.shellType === 'acid' ? 0.018 : p.isBomblet ? 0.032 : 0.024;
      if (p.trailTimer >= trailInterval) {
        p.trailTimer = 0;
        if (p.shellType === 'ap') {
          this.spawnParticle('spark-dot', p.x, p.y, -p.vx * 0.04, -p.vy * 0.04, 0.28, 0.55, 0.08, 0, 0x6be2ff);
        } else if (p.shellType === 'acid') {
          this.spawnParticle(
            'acid-drop',
            p.x + (Math.random() - 0.5) * 6,
            p.y + (Math.random() - 0.5) * 6,
            -p.vx * 0.05 + (Math.random() - 0.5) * 24,
            -p.vy * 0.05 + 14 + Math.random() * 20,
            0.34,
            0.65,
            0.12,
            0.35,
            0x7dff4a,
          );
          if (Math.random() < 0.5) {
            this.spawnParticle('smoke-puff', p.x, p.y, (Math.random() - 0.5) * 16, -14, 0.36, 0.28, 0.65, -0.05, 0x4db82e);
          }
        } else {
          this.spawnParticle(
            'smoke-puff',
            p.x,
            p.y,
            (Math.random() - 0.5) * 18,
            -12 - Math.random() * 14,
            p.isBomblet ? 0.34 : 0.45,
            p.isBomblet ? 0.24 : 0.35,
            p.isBomblet ? 0.55 : 0.85,
            0,
            p.isBomblet ? 0x9c7b68 : 0x8a7d72,
          );
        }
      }

      const subSteps = 5;
      const subDt = dt / subSteps;
      let removed = false;

      for (let s = 0; s < subSteps; s++) {
        const prevX = p.x;
        const prevY = p.y;
        p.vx += this.windAccel * weapon.windFactor * subDt;
        p.vy += GRAVITY * weapon.gravityScale * subDt;
        p.x += p.vx * subDt;
        p.y += p.vy * subDt;

        // 1. Out of horizontal/bottom bounds -> vanish into space
        if (p.x < -90 || p.x > WORLD_W + 90 || p.y > WORLD_H + 60) {
          if (this.projectiles.length === 1) {
            this.lastImpactX = Phaser.Math.Clamp(p.x, 200, WORLD_W - 200);
            this.lastImpactY = Phaser.Math.Clamp(p.y, 160, 680);
            this.spawnCallout(
              Phaser.Math.Clamp(p.x, 80, WORLD_W - 80),
              Phaser.Math.Clamp(p.y, 120, WORLD_H - 120),
              'SHOT LOST',
              '#d8c3a5',
            );
          }
          p.active = false;
          p.sprite.destroy();
          this.projectiles.splice(i, 1);
          removed = true;
          break;
        }

        // 2. Heavy steel barrel ricochet (Acid shell detonates and melts barrels instead of ricocheting)
        if (p.shellType === 'acid') {
          const hitBarrel = this.checkBarrelCollision(p);
          if (hitBarrel) {
            this.detonateProjectile(p, p.x, p.y, null, false, hitBarrel);
            p.active = false;
            p.sprite.destroy();
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          }
        } else if (p.ricochetCooldown <= 0 && p.ricochetCount < 5) {
          const hitBarrel = this.checkBarrelCollision(p);
          if (hitBarrel) {
            this.applyBarrelRicochet(p, hitBarrel);
            continue;
          }
        }

        // 3. Direct tank hull check
        const hitPlayer = this.checkTankHit(p, this.player);
        const hitEnemy = this.checkTankHit(p, this.enemy);
        if (hitPlayer || hitEnemy) {
          this.detonateProjectile(p, p.x, p.y, hitPlayer ? this.player : this.enemy);
          p.active = false;
          p.sprite.destroy();
          this.projectiles.splice(i, 1);
          removed = true;
          break;
        }

        // 4. Collapsible shipping container collision
        const hitContainer = this.checkContainerCollision(p);
        if (hitContainer) {
          if (p.shellType === 'ap' && p.penetrationLeft > 0) {
            if (!p.piercedContainers.includes(hitContainer.id)) {
              p.piercedContainers.push(hitContainer.id);
              this.damageSingleContainer(hitContainer, weapon.containerDirectDmg, p.x, p.y);
              p.penetrationLeft -= 40;
              p.vx *= 0.88;
              p.vy *= 0.88;
              this.audio.playSfx('ricochet', 0.55, 1.35);
              this.spawnBurstParticles(p.x, p.y, 10, p.vx * 0.2, p.vy * 0.2, true);
            }
            if (p.penetrationLeft <= 0) {
              this.detonateProjectile(p, p.x, p.y, null);
              p.active = false;
              p.sprite.destroy();
              this.projectiles.splice(i, 1);
              removed = true;
              break;
            }
          } else {
            this.detonateProjectile(p, p.x, p.y, null);
            p.active = false;
            p.sprite.destroy();
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          }
        }

        // 4b. Collapsible support trestle collision
        const hitSupport = this.checkSupportCollision(p);
        if (hitSupport) {
          if (p.shellType === 'ap' && p.penetrationLeft > 0) {
            if (!p.piercedSupports.includes(hitSupport.id)) {
              p.piercedSupports.push(hitSupport.id);
              this.damageSingleSupport(hitSupport, weapon.containerDirectDmg, p.x, p.y);
              p.penetrationLeft -= 28;
              p.vx *= 0.92;
              p.vy *= 0.92;
              this.audio.playSfx('ricochet', 0.5, 1.4);
              this.spawnBurstParticles(p.x, p.y, 8, p.vx * 0.2, p.vy * 0.2, true);
            }
            if (p.penetrationLeft <= 0) {
              this.detonateProjectile(p, p.x, p.y, null);
              p.active = false;
              p.sprite.destroy();
              this.projectiles.splice(i, 1);
              removed = true;
              break;
            }
          } else {
            this.detonateProjectile(p, p.x, p.y, null);
            p.active = false;
            p.sprite.destroy();
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          }
        }

        // 4c. Collapsible armored fortification block collision
        const hitArmored = this.checkArmoredBlockCollision(p);
        if (hitArmored) {
          if (p.shellType === 'ap' && p.penetrationLeft > 0) {
            if (!p.piercedArmoredBlocks.includes(hitArmored.id)) {
              p.piercedArmoredBlocks.push(hitArmored.id);
              this.damageSingleArmoredBlock(hitArmored, Math.round(weapon.containerDirectDmg * 1.18), p.x, p.y);
              p.penetrationLeft -= Math.min(82, Math.max(36, hitArmored.width * 1.05));
              p.vx *= 0.9;
              p.vy *= 0.9;
              this.audio.playSfx('ricochet', 0.65, 0.8);
              this.spawnBurstParticles(p.x, p.y, 12, -p.vx * 0.15, -p.vy * 0.15, true);
              this.spawnCallout(p.x, p.y - 34, 'ARMOR BREACH!', '#58d5ff');
            }
            if (p.penetrationLeft <= 0) {
              this.detonateProjectile(p, p.x, p.y, null, true, null, hitArmored);
              p.active = false;
              p.sprite.destroy();
              this.projectiles.splice(i, 1);
              removed = true;
              break;
            }
          } else {
            this.detonateProjectile(p, p.x, p.y, null, true, null, hitArmored);
            p.active = false;
            p.sprite.destroy();
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          }
        }

        // 4d. Segmented central pillar level collision
        const hitBarrierSeg = this.checkBarrierSegmentCollision(p);
        if (hitBarrierSeg) {
          if (p.shellType === 'ap' && p.penetrationLeft > 0) {
            if (!p.piercedBarrierSegments.includes(hitBarrierSeg.id)) {
              p.piercedBarrierSegments.push(hitBarrierSeg.id);
              this.damageSingleBarrierSegment(hitBarrierSeg, 62, p.x, p.y);
              p.penetrationLeft -= Math.min(95, hitBarrierSeg.width * 0.85);
              p.vx *= 0.9;
              p.vy *= 0.9;
              this.audio.playSfx('ricochet', 0.65, 0.86);
              this.spawnBurstParticles(p.x, p.y, 12, -p.vx * 0.15, -p.vy * 0.15, true);
              this.spawnCallout(p.x, p.y - 34, 'PIERCING!', '#58d5ff');
            }
            if (p.penetrationLeft <= 0) {
              this.detonateProjectile(p, p.x, p.y, null, true);
              p.active = false;
              p.sprite.destroy();
              this.projectiles.splice(i, 1);
              removed = true;
              break;
            }
          } else {
            this.detonateProjectile(p, p.x, p.y, null, true);
            p.active = false;
            p.sprite.destroy();
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          }
        }

        // 5. Destructible terrain collision
        if (p.y >= 0) {
          const spd = Math.hypot(p.vx, p.vy) || 1;
          const nx = p.vx / spd;
          const ny = p.vy / spd;
          const probeX = p.shellType === 'ap' ? p.x + nx * (weapon.boreRadius + 1) : p.x;
          const probeY = p.shellType === 'ap' ? p.y + ny * (weapon.boreRadius + 1) : p.y;
          const mat = this.terrain.getMaterialAt(probeX, probeY);

          if (mat !== 0) {
            if (p.shellType === 'ap' && mat !== 2 && p.penetrationLeft > 0) {
              const stepDist = Math.hypot(p.x - prevX, p.y - prevY);
              const boreRes = this.terrain.carveBoreSegment(prevX, prevY, p.x, p.y, weapon.boreRadius, true);
              if (!p.inSolid) {
                p.inSolid = true;
                this.audio.playSfx('ricochet', 0.65, boreRes.hitArmored ? 0.8 : boreRes.hitBarrier ? 0.86 : 1.15);
                this.spawnBurstParticles(probeX, probeY, 12, -p.vx * 0.15, -p.vy * 0.15, true);
                if (boreRes.hitArmored && p.boredDistance < 8) {
                  this.spawnCallout(probeX, probeY - 34, 'ARMOR BREACH!', '#58d5ff');
                } else if (boreRes.hitBarrier && p.boredDistance < 6) {
                  this.spawnCallout(probeX, probeY - 34, 'PIERCING!', '#58d5ff');
                }
              } else if (Math.random() < 0.35) {
                this.spawnParticle('spark-dot', p.x, p.y, -p.vx * 0.15, -p.vy * 0.15, 0.25, 0.65, 0.1, 0.4, 0x7ae2ff);
              }
              p.penetrationLeft -= stepDist * (mat === 4 ? 1.05 : mat === 3 ? 1.0 : 0.95);
              p.boredDistance += stepDist;
              p.vx *= 0.992;
              p.vy *= 0.992;

              if (p.penetrationLeft <= 0) {
                this.detonateProjectile(p, probeX, probeY, null);
                p.active = false;
                p.sprite.destroy();
                this.projectiles.splice(i, 1);
                removed = true;
                break;
              }
            } else {
              this.detonateProjectile(p, probeX, probeY, null, mat === 3 || mat === 4);
              p.active = false;
              p.sprite.destroy();
              this.projectiles.splice(i, 1);
              removed = true;
              break;
            }
          } else if (p.inSolid) {
            p.inSolid = false;
            this.spawnBurstParticles(p.x, p.y, 10, p.vx * 0.2, p.vy * 0.2, true);
          }
        }
      }

      if (!removed && p.active) {
        p.sprite.setPosition(p.x, p.y);
        p.sprite.setRotation(Math.atan2(p.vy, p.vx));
      }
    }

    if (!this.barrierBreachAnnounced && this.terrain.isBarrierBreached(this.barrierSegments)) {
      this.barrierBreachAnnounced = true;
      const b = this.terrain.getBarrierSpec();
      this.spawnCallout(b.x, b.topY - 20, 'BARRIER BREACHED!', '#58d5ff');
    }

    if (this.projectiles.length === 0) {
      this.endProjectileTurn(turnOwner === 'player' ? 'enemy' : 'player');
    }
  }

  private checkArmoredBlockCollision(p: ProjectileState): ArmoredBlockEntity | null {
    for (const ab of this.armoredBlocks) {
      if (ab.hp <= 0) continue;
      if (
        Math.abs(p.x - ab.x) <= ab.width * 0.5 &&
        p.y >= ab.y - ab.height &&
        p.y <= ab.y
      ) {
        return ab;
      }
    }
    return null;
  }

  private checkBarrierSegmentCollision(p: ProjectileState): BarrierSegment | null {
    for (const seg of this.barrierSegments) {
      if (seg.hp <= 0) continue;
      if (
        Math.abs(p.x - seg.x) <= seg.width * 0.5 &&
        p.y >= seg.y - seg.height &&
        p.y <= seg.y
      ) {
        return seg;
      }
    }
    return null;
  }

  private checkSupportCollision(p: ProjectileState): SupportBlock | null {
    for (const s of this.supports) {
      if (s.hp <= 0) continue;
      if (
        Math.abs(p.x - s.x) <= s.width * 0.5 &&
        p.y >= s.y - s.height &&
        p.y <= s.y
      ) {
        return s;
      }
    }
    return null;
  }

  private checkContainerCollision(p: ProjectileState): ContainerBlock | null {
    for (const c of this.containers) {
      if (c.hp <= 0) continue;
      if (
        Math.abs(p.x - c.x) <= c.width * 0.5 &&
        p.y >= c.y - c.height &&
        p.y <= c.y
      ) {
        return c;
      }
    }
    return null;
  }

  private checkBarrelCollision(p: ProjectileState): BarrelObstacle | null {
    for (const b of this.barrels) {
      const cx = b.x;
      const cy = b.y - b.height * 0.5;
      const halfW = b.width * 0.52;
      const halfH = b.height * 0.52;
      if (Math.abs(p.x - cx) <= halfW && Math.abs(p.y - cy) <= halfH) {
        return b;
      }
    }
    return null;
  }

  private applyBarrelRicochet(p: ProjectileState, b: BarrelObstacle): void {
    const cx = b.x;
    const cy = b.y - b.height * 0.5;
    const dx = (p.x - cx) / (b.width * 0.5);
    const dy = (p.y - cy) / (b.height * 0.5);

    let nx = 0;
    let ny = 0;
    if (Math.abs(dx) > Math.abs(dy)) {
      nx = Math.sign(dx) || 1;
    } else {
      ny = Math.sign(dy) || -1;
    }

    const dot = p.vx * nx + p.vy * ny;
    const rvx = p.vx - 2 * dot * nx;
    const rvy = p.vy - 2 * dot * ny;

    const speed = Math.hypot(rvx, rvy) * 0.86;
    const deflect = Phaser.Math.DegToRad((Math.random() > 0.5 ? 1 : -1) * (7 + Math.random() * 11));
    const newAngle = Math.atan2(rvy, rvx) + deflect;

    p.vx = Math.cos(newAngle) * speed;
    p.vy = Math.sin(newAngle) * speed;
    p.x += nx * 10;
    p.y += ny * 10;
    p.ricochetCount += 1;
    p.ricochetCooldown = 0.08;

    this.audio.playSfx('ricochet', 0.8, 0.94 + Math.random() * 0.16);
    this.spawnBurstParticles(p.x, p.y, 14, nx * 160, ny * 160, true);
    this.spawnCallout(b.x, b.y - b.height - 16, 'RICOCHET!', '#ffd166');

    this.tweens.add({
      targets: b.sprite,
      angle: nx * 9,
      duration: 90,
      yoyo: true,
      ease: 'Sine.easeOut',
    });
  }

  private checkTankHit(p: ProjectileState, tank: TankState): boolean {
    if (tank.hp <= 0) return false;
    if (tank.id === p.owner && p.age < 0.14) return false;

    const cx = tank.x;
    const cy = tank.y - 22;
    return Math.abs(p.x - cx) <= 44 && Math.abs(p.y - cy) <= 24;
  }

  private detonateProjectile(
    p: ProjectileState,
    x: number,
    y: number,
    directTank: TankState | null,
    hitReinforcedSurface = false,
    directBarrel: BarrelObstacle | null = null,
    directArmored: ArmoredBlockEntity | null = null,
  ): void {
    const weapon = WEAPONS[p.shellType];
    const isAcid = p.shellType === 'acid';
    const craterRadius = p.shellType === 'scatter' && !p.isBomblet ? 40 : weapon.craterRadius;

    this.lastImpactX = Phaser.Math.Clamp(x, 260, WORLD_W - 260);
    this.lastImpactY = Phaser.Math.Clamp(y, 160, 680);

    // 1. Carve terrain crater (Acid causes minimal surface dent + stain)
    const craterRes = this.terrain.carveCrater(x, y, craterRadius, p.shellType);

    if (isAcid) {
      // 2a. Toxic green acid splash VFX & audio (pure green chemical burst, no fiery orange)
      const outerRing = this.w(
        this.add.image(x, y, 'acid-ring').setScale(0.22).setAlpha(0.96).setDepth(45),
      );
      this.tweens.add({
        targets: outerRing,
        scale: (weapon.splashMaxRange * 2) / 128,
        alpha: 0,
        duration: 420,
        ease: 'Cubic.easeOut',
        onComplete: () => outerRing.destroy(),
      });

      const innerSplash = this.w(
        this.add.image(x, y, 'acid-drop').setScale(3.6).setAlpha(0.95).setTint(0xa8ff60).setDepth(45),
      );
      this.tweens.add({
        targets: innerSplash,
        scale: 7.2,
        alpha: 0,
        duration: 280,
        ease: 'Quad.easeOut',
        onComplete: () => innerSplash.destroy(),
      });

      this.audio.playSfx('acid_splash', 0.85, 0.94 + Math.random() * 0.12);
      this.cameras.main.shake(150, 0.005);
      this.spawnAcidSplashParticles(x, y, 36, false);

      // Melt any metal barrels hit directly or caught within acid splash radius
      this.applyAcidBarrelMelt(x, y, weapon.splashMaxRange, directBarrel);
    } else {
      // 2b. Standard explosion animation & sound & shake
      const boomScale = p.isBomblet ? 0.24 : p.shellType === 'he' ? 0.44 : 0.3;
      const boom = this.w(this.add.sprite(x, y, 'explosion-anim').setScale(boomScale).setDepth(45));
      if (p.shellType === 'ap') boom.setTint(0x9ceeff);
      boom.play('explode');
      boom.once('animationcomplete', () => boom.destroy());

      this.audio.playSfx('explosion', p.isBomblet ? 0.52 : 0.85, p.isBomblet ? 1.28 : 1.0);
      if (hitReinforcedSurface || craterRes.touchedArmored) {
        this.audio.playSfx('ricochet', 0.48, directArmored || craterRes.touchedArmored ? 0.7 : 0.78);
      }
      if ((directArmored || craterRes.touchedArmored) && p.shellType !== 'ap' && !p.isBomblet) {
        this.spawnCallout(x, y - 36, 'ARMOR RESIST!', '#b8d0e8');
        this.spawnBurstParticles(x, y, 10, 0, -170, true);
      }
      this.cameras.main.shake(p.isBomblet ? 120 : 220, p.isBomblet ? 0.0045 : 0.009);

      // Flying scrap chunks and sparks
      this.spawnBurstParticles(x, y, p.isBomblet ? 10 : 22, 0, -140, true);
      this.spawnScrapDebris(x, y, p.isBomblet ? 3 : 7, p.isBomblet ? 190 : 260);
    }

    // 3. Apply blast/splash damage to tanks, collapsible supports, containers, armored blocks, and central pillar levels
    this.applySplashDamage(this.player, x, y, p.owner, p.shellType, directTank === this.player);
    this.applySplashDamage(this.enemy, x, y, p.owner, p.shellType, directTank === this.enemy);
    this.applySupportSplashDamage(x, y, p.shellType);
    this.applyContainerSplashDamage(x, y, p.shellType);
    this.applyArmoredBlockSplashDamage(x, y, p.shellType, directArmored);
    this.applyBarrierSegmentSplashDamage(x, y, p.shellType);
  }

  private applyAcidBarrelMelt(
    bx: number,
    by: number,
    splashRange: number,
    directBarrel: BarrelObstacle | null,
  ): void {
    let meltedCount = 0;
    for (let i = this.barrels.length - 1; i >= 0; i--) {
      const b = this.barrels[i];
      const clampedX = Phaser.Math.Clamp(bx, b.x - b.width * 0.5, b.x + b.width * 0.5);
      const clampedY = Phaser.Math.Clamp(by, b.y - b.height, b.y);
      const dist = Math.hypot(bx - clampedX, by - clampedY);
      if (b === directBarrel || dist <= splashRange) {
        this.meltBarrelAt(i);
        meltedCount++;
      }
    }
    if (meltedCount > 0) {
      this.audio.playSfx('acid_melt', 0.82, 0.94 + Math.random() * 0.12);
    }
  }

  private meltBarrelAt(index: number): void {
    const b = this.barrels[index];
    const cx = b.x;
    const cy = b.y - b.height * 0.5;
    const spr = b.sprite;
    this.barrels.splice(index, 1);

    this.spawnAcidSplashParticles(cx, cy, 22, true);
    this.spawnCallout(cx, b.y - b.height - 18, 'BARREL MELTED!', '#7dff4a');

    spr.setTint(0x88ff4d);
    this.tweens.add({
      targets: spr,
      scaleY: 0.02,
      scaleX: 0.28,
      alpha: 0,
      duration: 240,
      ease: 'Quad.easeIn',
      onComplete: () => spr.destroy(),
    });
  }

  private spawnAcidSplashParticles(x: number, y: number, count: number, meltingMetal: boolean): void {
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * (0.05 + Math.random() * 0.9) + (Math.random() - 0.5) * 0.6;
      const spd = 65 + Math.random() * 210;
      const isFume = i % 3 === 0;
      const isSlag = meltingMetal && i % 5 === 0;
      this.spawnParticle(
        isFume ? 'smoke-puff' : 'acid-drop',
        x + (Math.random() - 0.5) * 18,
        y + (Math.random() - 0.5) * 18,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd - (isFume ? 45 : 30),
        isFume ? 0.55 + Math.random() * 0.35 : 0.42 + Math.random() * 0.32,
        isFume ? 0.45 : 0.95,
        isFume ? 1.35 : 0.18,
        isFume ? -0.18 : 0.85,
        isSlag ? 0x2f3b2a : isFume ? 0x56cc32 : i % 2 === 0 ? 0x9bff54 : 0x5be028,
      );
    }
  }

  private hasCollapsibleAbove(x: number, topY: number, width: number, excludeObj?: unknown): boolean {
    return (
      this.containers.some(
        (other) =>
          other !== excludeObj &&
          other.hp > 0 &&
          other.y <= topY + 10 &&
          Math.abs(other.x - x) < (width + other.width) * 0.44,
      ) ||
      this.supports.some(
        (other) =>
          other !== excludeObj &&
          other.hp > 0 &&
          other.y <= topY + 10 &&
          Math.abs(other.x - x) < (width + other.width) * 0.44,
      ) ||
      this.armoredBlocks.some(
        (other) =>
          other !== excludeObj &&
          other.hp > 0 &&
          other.y <= topY + 10 &&
          Math.abs(other.x - x) < (width + other.width) * 0.44,
      ) ||
      this.barrierSegments.some(
        (other) =>
          other !== excludeObj &&
          other.hp > 0 &&
          other.y <= topY + 10 &&
          Math.abs(other.x - x) < (width + other.width) * 0.44,
      )
    );
  }

  private damageSingleSupport(s: SupportBlock, dmg: number, bx: number, by: number): void {
    const idx = this.supports.indexOf(s);
    if (idx === -1 || s.hp <= 0) return;

    s.hp = Math.max(0, s.hp - dmg);
    if (s.hp <= 0) {
      const hadAbove = this.hasCollapsibleAbove(s.x, s.y - s.height, s.width, s);
      this.destroySupportAt(idx);
      if (hadAbove) {
        this.spawnCallout(bx, by - 64, 'SUPPORT COLLAPSED!', '#ffae42');
      }
    } else {
      const ratio = Phaser.Math.Clamp(s.hp / s.maxHp, 0, 1);
      s.sprite.setTint(ratio < 0.5 ? 0x9c8878 : 0xc8b8aa);
      s.hpBg.setVisible(true);
      s.hpBar.setVisible(true).setScale(ratio, 1);
    }
  }

  private applySupportSplashDamage(bx: number, by: number, shellType: ShellType): void {
    const weapon = WEAPONS[shellType];
    const maxRange = weapon.containerMaxRange;
    let triggeredCollapse = false;

    for (let i = this.supports.length - 1; i >= 0; i--) {
      const s = this.supports[i];
      if (s.hp <= 0) continue;

      const clampedX = Phaser.Math.Clamp(bx, s.x - s.width * 0.5, s.x + s.width * 0.5);
      const clampedY = Phaser.Math.Clamp(by, s.y - s.height, s.y);
      const dist = Math.hypot(bx - clampedX, by - clampedY);
      if (dist > maxRange) continue;

      let dmg = 0;
      if (dist <= 12) {
        dmg = weapon.containerDirectDmg;
      } else if (dist <= 30) {
        dmg = weapon.containerNearDmg;
      } else {
        const t = 1 - (dist - 30) / Math.max(1, maxRange - 30);
        dmg = Math.max(weapon.containerEdgeDmg, Math.round(weapon.containerEdgeDmg + t * 14));
      }

      s.hp = Math.max(0, s.hp - dmg);
      if (s.hp <= 0) {
        if (this.hasCollapsibleAbove(s.x, s.y - s.height, s.width, s)) triggeredCollapse = true;
        this.destroySupportAt(i);
      } else {
        const ratio = Phaser.Math.Clamp(s.hp / s.maxHp, 0, 1);
        s.sprite.setTint(ratio < 0.5 ? 0x9c8878 : 0xc8b8aa);
        s.hpBg.setVisible(true);
        s.hpBar.setVisible(true).setScale(ratio, 1);
      }
    }

    if (triggeredCollapse) {
      this.spawnCallout(bx, by - 64, 'SUPPORT COLLAPSED!', '#ffae42');
    }
  }

  private destroySupportAt(index: number): void {
    const s = this.supports[index];
    const cx = s.x;
    const cy = s.y - s.height * 0.5;

    this.audio.playSfx('tank_shatter', 0.45, 1.32);
    this.spawnScrapDebris(cx, cy, 8, 280);
    this.spawnBurstParticles(cx, cy, 14, 0, -120, true);

    s.sprite.destroy();
    s.hpBg.destroy();
    s.hpBar.destroy();
    this.supports.splice(index, 1);
  }

  private damageSingleContainer(c: ContainerBlock, dmg: number, bx: number, by: number): void {
    const idx = this.containers.indexOf(c);
    if (idx === -1 || c.hp <= 0) return;

    c.hp = Math.max(0, c.hp - dmg);
    if (c.hp <= 0) {
      const hadAbove = this.hasCollapsibleAbove(c.x, c.y - c.height, c.width, c);
      this.destroyContainerAt(idx);
      if (hadAbove) {
        this.spawnCallout(bx, by - 64, 'COLLAPSE!', '#ffae42');
      }
    } else {
      const ratio = Phaser.Math.Clamp(c.hp / c.maxHp, 0, 1);
      c.sprite.setTint(ratio < 0.5 ? 0x9c8878 : 0xc8b8aa);
      c.hpBg.setVisible(true);
      c.hpBar.setVisible(true).setScale(ratio, 1);
    }
  }

  private applyContainerSplashDamage(bx: number, by: number, shellType: ShellType): void {
    const weapon = WEAPONS[shellType];
    const maxRange = weapon.containerMaxRange;
    let triggeredCollapse = false;

    for (let i = this.containers.length - 1; i >= 0; i--) {
      const c = this.containers[i];
      if (c.hp <= 0) continue;

      const clampedX = Phaser.Math.Clamp(bx, c.x - c.width * 0.5, c.x + c.width * 0.5);
      const clampedY = Phaser.Math.Clamp(by, c.y - c.height, c.y);
      const dist = Math.hypot(bx - clampedX, by - clampedY);
      if (dist > maxRange) continue;

      let dmg = 0;
      if (dist <= 10) {
        dmg = weapon.containerDirectDmg;
      } else if (dist <= 26) {
        dmg = weapon.containerNearDmg;
      } else {
        const t = 1 - (dist - 26) / Math.max(1, maxRange - 26);
        dmg = Math.max(weapon.containerEdgeDmg, Math.round(weapon.containerEdgeDmg + t * 14));
      }

      c.hp = Math.max(0, c.hp - dmg);
      if (c.hp <= 0) {
        if (this.hasCollapsibleAbove(c.x, c.y - c.height, c.width, c)) triggeredCollapse = true;
        this.destroyContainerAt(i);
      } else {
        const ratio = Phaser.Math.Clamp(c.hp / c.maxHp, 0, 1);
        c.sprite.setTint(ratio < 0.5 ? 0x9c8878 : 0xc8b8aa);
        c.hpBg.setVisible(true);
        c.hpBar.setVisible(true).setScale(ratio, 1);
      }
    }

    if (triggeredCollapse) {
      this.spawnCallout(bx, by - 64, 'COLLAPSE!', '#ffae42');
    }
  }

  private destroyContainerAt(index: number): void {
    const c = this.containers[index];
    const cx = c.x;
    const cy = c.y - c.height * 0.5;

    this.audio.playSfx('tank_shatter', 0.5, 1.18);
    this.spawnScrapDebris(cx, cy, 10, 310);
    this.spawnBurstParticles(cx, cy, 16, 0, -130, true);

    c.sprite.destroy();
    c.hpBg.destroy();
    c.hpBar.destroy();
    this.containers.splice(index, 1);
  }

  private damageSingleArmoredBlock(ab: ArmoredBlockEntity, dmg: number, bx: number, by: number): void {
    const idx = this.armoredBlocks.indexOf(ab);
    if (idx === -1 || ab.hp <= 0) return;

    ab.hp = Math.max(0, ab.hp - dmg);
    if (ab.hp <= 0) {
      const hadAbove = this.hasCollapsibleAbove(ab.x, ab.y - ab.height, ab.width, ab);
      this.destroyArmoredBlockAt(idx);
      if (hadAbove) {
        this.spawnCallout(bx, by - 64, 'ARMOR COLLAPSE!', '#9cb4c9');
      }
    } else {
      const ratio = Phaser.Math.Clamp(ab.hp / ab.maxHp, 0, 1);
      ab.sprite.setTint(ratio < 0.5 ? 0x9c8878 : 0xc8b8aa);
      ab.hpBg.setVisible(true);
      ab.hpBar.setVisible(true).setScale(ratio, 1);
    }
  }

  private applyArmoredBlockSplashDamage(
    bx: number,
    by: number,
    shellType: ShellType,
    directArmored: ArmoredBlockEntity | null = null,
  ): void {
    const weapon = WEAPONS[shellType];
    const maxRange = weapon.containerMaxRange;
    const armorMult = shellType === 'ap' ? 1.18 : shellType === 'acid' ? 0.48 : 0.56;
    let triggeredCollapse = false;

    for (let i = this.armoredBlocks.length - 1; i >= 0; i--) {
      const ab = this.armoredBlocks[i];
      if (ab.hp <= 0) continue;

      const clampedX = Phaser.Math.Clamp(bx, ab.x - ab.width * 0.5, ab.x + ab.width * 0.5);
      const clampedY = Phaser.Math.Clamp(by, ab.y - ab.height, ab.y);
      const dist = Math.hypot(bx - clampedX, by - clampedY);
      if (ab !== directArmored && dist > maxRange) continue;

      let baseDmg = 0;
      if (ab === directArmored || dist <= 12) {
        baseDmg = weapon.containerDirectDmg;
      } else if (dist <= 28) {
        baseDmg = weapon.containerNearDmg;
      } else {
        const t = 1 - (dist - 28) / Math.max(1, maxRange - 28);
        baseDmg = Math.max(weapon.containerEdgeDmg, Math.round(weapon.containerEdgeDmg + t * 14));
      }

      const dmg = Math.max(4, Math.round(baseDmg * armorMult));
      ab.hp = Math.max(0, ab.hp - dmg);
      if (ab.hp <= 0) {
        if (this.hasCollapsibleAbove(ab.x, ab.y - ab.height, ab.width, ab)) triggeredCollapse = true;
        this.destroyArmoredBlockAt(i);
      } else {
        const ratio = Phaser.Math.Clamp(ab.hp / ab.maxHp, 0, 1);
        ab.sprite.setTint(ratio < 0.5 ? 0x9c8878 : 0xc8b8aa);
        ab.hpBg.setVisible(true);
        ab.hpBar.setVisible(true).setScale(ratio, 1);
      }
    }

    if (triggeredCollapse) {
      this.spawnCallout(bx, by - 64, 'ARMOR COLLAPSE!', '#9cb4c9');
    }
  }

  private destroyArmoredBlockAt(index: number): void {
    const ab = this.armoredBlocks[index];
    const cx = ab.x;
    const cy = ab.y - ab.height * 0.5;

    this.audio.playSfx('tank_shatter', 0.55, 0.96);
    this.spawnScrapDebris(cx, cy, 12, 320);
    this.spawnBurstParticles(cx, cy, 18, 0, -140, true);

    ab.sprite.destroy();
    ab.hpBg.destroy();
    ab.hpBar.destroy();
    this.armoredBlocks.splice(index, 1);
  }

  private damageSingleBarrierSegment(seg: BarrierSegment, dmg: number, bx: number, by: number): void {
    const idx = this.barrierSegments.indexOf(seg);
    if (idx === -1 || seg.hp <= 0) return;

    seg.hp = Math.max(0, seg.hp - dmg);
    if (seg.hp <= 0) {
      const hadAbove = this.hasCollapsibleAbove(seg.x, seg.y - seg.height, seg.width, seg);
      this.destroyBarrierSegmentAt(idx);
      if (hadAbove) {
        this.spawnCallout(bx, by - 64, 'PILLAR COLLAPSE!', '#ffae42');
      }
    } else {
      const ratio = Phaser.Math.Clamp(seg.hp / seg.maxHp, 0, 1);
      seg.sprite.setTint(ratio < 0.5 ? 0x9c8878 : 0xc8b8aa);
      seg.hpBg.setVisible(true);
      seg.hpBar.setVisible(true).setScale(ratio, 1);
    }
  }

  private applyBarrierSegmentSplashDamage(bx: number, by: number, shellType: ShellType): void {
    const weapon = WEAPONS[shellType];
    const maxRange = weapon.containerMaxRange;
    const mult = shellType === 'acid' ? 0.65 : 1.0;
    let triggeredCollapse = false;

    for (let i = this.barrierSegments.length - 1; i >= 0; i--) {
      const seg = this.barrierSegments[i];
      if (seg.hp <= 0) continue;

      const clampedX = Phaser.Math.Clamp(bx, seg.x - seg.width * 0.5, seg.x + seg.width * 0.5);
      const clampedY = Phaser.Math.Clamp(by, seg.y - seg.height, seg.y);
      const dist = Math.hypot(bx - clampedX, by - clampedY);
      if (dist > maxRange) continue;

      let baseDmg = 0;
      if (dist <= 12) {
        baseDmg = weapon.containerDirectDmg;
      } else if (dist <= 28) {
        baseDmg = weapon.containerNearDmg;
      } else {
        const t = 1 - (dist - 28) / Math.max(1, maxRange - 28);
        baseDmg = Math.max(weapon.containerEdgeDmg, Math.round(weapon.containerEdgeDmg + t * 14));
      }

      const dmg = Math.max(4, Math.round(baseDmg * mult));
      seg.hp = Math.max(0, seg.hp - dmg);
      if (seg.hp <= 0) {
        if (this.hasCollapsibleAbove(seg.x, seg.y - seg.height, seg.width, seg)) triggeredCollapse = true;
        this.destroyBarrierSegmentAt(i);
      } else {
        const ratio = Phaser.Math.Clamp(seg.hp / seg.maxHp, 0, 1);
        seg.sprite.setTint(ratio < 0.5 ? 0x9c8878 : 0xc8b8aa);
        seg.hpBg.setVisible(true);
        seg.hpBar.setVisible(true).setScale(ratio, 1);
      }
    }

    if (triggeredCollapse) {
      this.spawnCallout(bx, by - 64, 'PILLAR COLLAPSE!', '#ffae42');
    }
  }

  private destroyBarrierSegmentAt(index: number): void {
    const seg = this.barrierSegments[index];
    const cx = seg.x;
    const cy = seg.y - seg.height * 0.5;

    this.audio.playSfx('tank_shatter', 0.62, 0.9);
    this.spawnScrapDebris(cx, cy, 14, 340);
    this.spawnBurstParticles(cx, cy, 20, 0, -150, true);

    seg.sprite.destroy();
    seg.hpBg.destroy();
    seg.hpBar.destroy();
    this.barrierSegments.splice(index, 1);
  }

  private applySplashDamage(
    tank: TankState,
    bx: number,
    by: number,
    shooter: 'player' | 'enemy',
    shellType: ShellType,
    isDirectHullHit: boolean,
  ): void {
    if (tank.hp <= 0) return;
    const weapon = WEAPONS[shellType];
    const dist = Math.hypot(tank.x - bx, tank.y - 20 - by);
    if (!isDirectHullHit && dist > weapon.splashMaxRange) return;

    let dmg = 0;
    let direct = isDirectHullHit || dist <= weapon.directRadius;
    if (direct) {
      dmg = weapon.directDamage;
      direct = true;
    } else {
      const t = 1 - (dist - weapon.directRadius) / Math.max(1, weapon.splashMaxRange - weapon.directRadius);
      dmg = Math.max(weapon.minSplashDamage, Math.round(weapon.minSplashDamage + t * (weapon.maxSplashDamage - weapon.minSplashDamage)));
    }

    tank.hp = Math.max(0, tank.hp - dmg);
    if (shooter === 'player' && tank.id === 'enemy') {
      this.stats.playerDamageDealt += dmg;
      if (direct) this.stats.playerDirectHits += 1;
    }

    const label =
      shellType === 'acid'
        ? direct
          ? `ACID SPLASH! -${dmg}`
          : `ACID -${dmg}`
        : direct && shellType === 'ap'
          ? `ARMOR PIERCED! -${dmg}`
          : direct
            ? `DIRECT HIT! -${dmg}`
            : `-${dmg}`;
    const color =
      shellType === 'acid'
        ? '#7dff4a'
        : shellType === 'ap' && direct
          ? '#58d5ff'
          : direct
            ? '#ff7043'
            : '#ffd166';
    this.spawnCallout(tank.x, tank.y - 78, label, color);

    if (tank.hp <= 0) {
      this.shatterTank(tank);
    }
  }

  private shatterTank(tank: TankState): void {
    this.audio.playSfx('tank_shatter', 0.92);
    this.cameras.main.shake(420, 0.016);

    const bigBoom = this.w(this.add.sprite(tank.x, tank.y - 24, 'explosion-anim').setScale(0.62).setDepth(48));
    bigBoom.play('explode');
    bigBoom.once('animationcomplete', () => bigBoom.destroy());

    this.spawnScrapDebris(tank.x, tank.y - 18, 18, 420);
    this.spawnBurstParticles(tank.x, tank.y - 20, 32, 0, -180, true);
  }

  private endProjectileTurn(nextTurn: 'player' | 'enemy'): void {
    for (const pr of this.projectiles) {
      pr.sprite.destroy();
    }
    this.projectiles = [];
    this.pendingNextTurn = nextTurn;
    this.settleTimer = 0.65;
    this.phase = 'settling';
  }

  private triggerGameOver(): void {
    this.phase = 'gameover';
    this.screen = 'gameover';
    this.audio.stopEngine();
    setTouchControls(false);

    const playerWon = this.enemy.hp <= 0 && this.player.hp > 0;
    this.stats.winner = playerWon ? 'player' : 'enemy';
    this.audio.playSfx(playerWon ? 'victory' : 'defeat', 0.8);

    void loadSavedStats().then((saved) => {
      const next = {
        wins: saved.wins + (playerWon ? 1 : 0),
        losses: saved.losses + (playerWon ? 0 : 1),
        bestTurns:
          playerWon && (saved.bestTurns === null || this.turnNumber < saved.bestTurns)
            ? this.turnNumber
            : saved.bestTurns,
      };
      return saveStats(next);
    });
  }

  private getContainerTopUnder(x: number, footY: number, halfW: number): number | null {
    let bestTop: number | null = null;
    for (const s of this.supports) {
      if (s.hp <= 0) continue;
      if (Math.abs(x - s.x) < halfW + s.width * 0.44) {
        const topY = s.y - s.height;
        if (topY >= footY - 12 && (bestTop === null || topY < bestTop)) {
          bestTop = topY;
        }
      }
    }
    for (const c of this.containers) {
      if (c.hp <= 0) continue;
      if (Math.abs(x - c.x) < halfW + c.width * 0.44) {
        const topY = c.y - c.height;
        if (topY >= footY - 12 && (bestTop === null || topY < bestTop)) {
          bestTop = topY;
        }
      }
    }
    for (const ab of this.armoredBlocks) {
      if (ab.hp <= 0) continue;
      if (Math.abs(x - ab.x) < halfW + ab.width * 0.44) {
        const topY = ab.y - ab.height;
        if (topY >= footY - 12 && (bestTop === null || topY < bestTop)) {
          bestTop = topY;
        }
      }
    }
    for (const seg of this.barrierSegments) {
      if (seg.hp <= 0) continue;
      if (Math.abs(x - seg.x) < halfW + seg.width * 0.44) {
        const topY = seg.y - seg.height;
        if (topY >= footY - 12 && (bestTop === null || topY < bestTop)) {
          bestTop = topY;
        }
      }
    }
    return bestTop;
  }

  private updateBarrierPhysics(dt: number): void {
    this.barrierSegments.sort((a, b) => b.y - a.y);

    for (let i = 0; i < this.barrierSegments.length; i++) {
      const seg = this.barrierSegments[i];
      if (seg.hp <= 0) continue;

      const terrainSup = this.terrain.queryContainerGroundSupport(seg.x, seg.y, seg.width);
      let supportY = terrainSup.groundY;

      for (const other of this.barrierSegments) {
        if (other === seg || other.hp <= 0) continue;
        if (other.y > seg.y - 4 && Math.abs(seg.x - other.x) < (seg.width + other.width) * 0.44) {
          const topY = other.y - other.height;
          if (topY >= seg.y - 12 && topY < supportY) {
            supportY = topY;
          }
        }
      }

      const supported = supportY <= seg.y + 3.5;
      if (supported && seg.vy >= 0) {
        if (!seg.grounded) {
          const fallDist = seg.y - seg.fallStartY;
          seg.grounded = true;
          seg.vy = 0;
          seg.y = supportY;
          if (fallDist > 20) {
            this.handleHeavyBlockSlam(seg, fallDist, 0.22, 22);
          }
        } else {
          seg.y = supportY;
          seg.vy = 0;
        }
      } else {
        if (seg.grounded) {
          seg.grounded = false;
          seg.fallStartY = seg.y;
        }
        seg.vy += GRAVITY * dt;
        seg.y += seg.vy * dt;
        if (seg.y >= supportY && seg.vy > 0) {
          seg.y = supportY;
          const fallDist = seg.y - seg.fallStartY;
          seg.grounded = true;
          seg.vy = 0;
          if (fallDist > 20) {
            this.handleHeavyBlockSlam(seg, fallDist, 0.22, 22);
          }
        }
        if (seg.y > BEDROCK_Y) {
          seg.y = BEDROCK_Y;
          seg.grounded = true;
          seg.vy = 0;
        }
      }

      if (seg.hp > 0) {
        seg.sprite.setPosition(seg.x, seg.y);
        const barY = seg.y - seg.height - 8;
        seg.hpBg.setPosition(seg.x, barY);
        seg.hpBar.setPosition(seg.x - 27, barY);
      }
    }

    for (let i = this.barrierSegments.length - 1; i >= 0; i--) {
      if (this.barrierSegments[i].hp <= 0) {
        this.destroyBarrierSegmentAt(i);
      }
    }
  }

  private updateCollapsiblePropsPhysics(dt: number): void {
    type PropItem =
      | { kind: 'support'; obj: SupportBlock }
      | { kind: 'container'; obj: ContainerBlock }
      | { kind: 'armored'; obj: ArmoredBlockEntity };

    const items: PropItem[] = [];
    for (const s of this.supports) {
      if (s.hp > 0) items.push({ kind: 'support', obj: s });
    }
    for (const c of this.containers) {
      if (c.hp > 0) items.push({ kind: 'container', obj: c });
    }
    for (const ab of this.armoredBlocks) {
      if (ab.hp > 0) items.push({ kind: 'armored', obj: ab });
    }

    // Process lowest-to-highest across all collapsible types so multi-type stacks settle in 1 pass
    items.sort((a, b) => b.obj.y - a.obj.y);

    for (const item of items) {
      const obj = item.obj;
      if (obj.hp <= 0) continue;

      const terrainSup = this.terrain.queryContainerGroundSupport(obj.x, obj.y, obj.width);
      let supportY = terrainSup.groundY;

      for (const seg of this.barrierSegments) {
        if (seg.hp <= 0) continue;
        if (seg.y > obj.y - 4 && Math.abs(obj.x - seg.x) < (obj.width + seg.width) * 0.44) {
          const topY = seg.y - seg.height;
          if (topY >= obj.y - 12 && topY < supportY) {
            supportY = topY;
          }
        }
      }
      for (const sup of this.supports) {
        if (sup === obj || sup.hp <= 0) continue;
        if (sup.y > obj.y - 4 && Math.abs(obj.x - sup.x) < (obj.width + sup.width) * 0.44) {
          const topY = sup.y - sup.height;
          if (topY >= obj.y - 12 && topY < supportY) {
            supportY = topY;
          }
        }
      }
      for (const cont of this.containers) {
        if (cont === obj || cont.hp <= 0) continue;
        if (cont.y > obj.y - 4 && Math.abs(obj.x - cont.x) < (obj.width + cont.width) * 0.44) {
          const topY = cont.y - cont.height;
          if (topY >= obj.y - 12 && topY < supportY) {
            supportY = topY;
          }
        }
      }
      for (const ab of this.armoredBlocks) {
        if (ab === obj || ab.hp <= 0) continue;
        if (ab.y > obj.y - 4 && Math.abs(obj.x - ab.x) < (obj.width + ab.width) * 0.44) {
          const topY = ab.y - ab.height;
          if (topY >= obj.y - 12 && topY < supportY) {
            supportY = topY;
          }
        }
      }

      const supported = supportY <= obj.y + 3.5;
      if (supported && obj.vy >= 0) {
        if (!obj.grounded) {
          const fallDist = obj.y - obj.fallStartY;
          obj.grounded = true;
          obj.vy = 0;
          obj.y = supportY;
          if (item.kind === 'container') {
            item.obj.tiltAngle = 0;
            if (fallDist > 16) this.handleContainerSlam(item.obj, fallDist);
          } else if (item.kind === 'armored') {
            if (fallDist > 20) this.handleHeavyBlockSlam(item.obj, fallDist, 0.18, 22);
          } else {
            if (fallDist > 20) this.handleHeavyBlockSlam(item.obj, fallDist, 0.45, 14);
          }
        } else {
          obj.y = supportY;
          obj.vy = 0;
          if (item.kind === 'container') {
            item.obj.tiltAngle = Phaser.Math.Linear(item.obj.tiltAngle, 0, Math.min(1, dt * 14));
          }
        }
      } else {
        if (obj.grounded) {
          obj.grounded = false;
          obj.fallStartY = obj.y;
        }
        obj.vy += GRAVITY * dt;
        obj.y += obj.vy * dt;
        if (item.kind === 'container') {
          const targetTilt = (item.obj.id % 2 === 0 ? 1 : -1) * 0.05;
          item.obj.tiltAngle = Phaser.Math.Linear(item.obj.tiltAngle, targetTilt, Math.min(1, dt * 5));
        }

        if (obj.y >= supportY && obj.vy > 0) {
          obj.y = supportY;
          const fallDist = obj.y - obj.fallStartY;
          obj.grounded = true;
          obj.vy = 0;
          if (item.kind === 'container') {
            item.obj.tiltAngle = 0;
            if (fallDist > 16) this.handleContainerSlam(item.obj, fallDist);
          } else if (item.kind === 'armored') {
            if (fallDist > 20) this.handleHeavyBlockSlam(item.obj, fallDist, 0.18, 22);
          } else {
            if (fallDist > 20) this.handleHeavyBlockSlam(item.obj, fallDist, 0.45, 14);
          }
        }
        if (obj.y > BEDROCK_Y) {
          obj.y = BEDROCK_Y;
          obj.grounded = true;
          obj.vy = 0;
          if (item.kind === 'container') item.obj.tiltAngle = 0;
        }
      }

      if (obj.hp > 0) {
        if (item.kind === 'container') {
          item.obj.sprite.setPosition(obj.x, obj.y).setRotation(item.obj.tiltAngle);
        } else {
          obj.sprite.setPosition(obj.x, obj.y);
        }
        const barY = obj.y - obj.height - 8;
        obj.hpBg.setPosition(obj.x, barY);
        obj.hpBar.setPosition(obj.x - 25, barY);
      }
    }

    for (let i = this.supports.length - 1; i >= 0; i--) {
      if (this.supports[i].hp <= 0) this.destroySupportAt(i);
    }
    for (let i = this.containers.length - 1; i >= 0; i--) {
      if (this.containers[i].hp <= 0) this.destroyContainerAt(i);
    }
    for (let i = this.armoredBlocks.length - 1; i >= 0; i--) {
      if (this.armoredBlocks[i].hp <= 0) this.destroyArmoredBlockAt(i);
    }
  }

  private handleHeavyBlockSlam(
    blk: { x: number; y: number; width: number; hp: number; maxHp: number; sprite: Phaser.GameObjects.Image; hpBg: Phaser.GameObjects.Rectangle; hpBar: Phaser.GameObjects.Rectangle },
    fallDist: number,
    dmgFactor: number,
    crushDmg: number,
  ): void {
    this.audio.playSfx('tank_land', 0.68, 0.72);
    this.cameras.main.shake(110, 0.0045);
    this.spawnBurstParticles(blk.x, blk.y, 12, 0, -55, true);

    if (fallDist > 24) {
      const slamDmg = Math.min(30, Math.round(fallDist * dmgFactor));
      blk.hp = Math.max(0, blk.hp - slamDmg);
      if (blk.hp > 0) {
        const ratio = Phaser.Math.Clamp(blk.hp / blk.maxHp, 0, 1);
        blk.sprite.setTint(ratio < 0.5 ? 0x9c8878 : 0xc8b8aa);
        blk.hpBg.setVisible(true);
        blk.hpBar.setVisible(true).setScale(ratio, 1);
      }

      for (const tank of [this.player, this.enemy]) {
        if (
          tank.hp > 0 &&
          Math.abs(tank.x - blk.x) < blk.width * 0.5 + 24 &&
          Math.abs(tank.y - blk.y) < 42
        ) {
          tank.hp = Math.max(0, tank.hp - crushDmg);
          this.spawnCallout(tank.x, tank.y - 78, `CRUSHED! -${crushDmg}`, '#ff7043');
          if (tank.hp <= 0) {
            this.shatterTank(tank);
          }
        }
      }
    }
  }

  private handleContainerSlam(c: ContainerBlock, fallDist: number): void {
    this.audio.playSfx('tank_land', 0.65, 0.78);
    this.cameras.main.shake(95, 0.0038);
    this.spawnBurstParticles(c.x, c.y, 12, 0, -55, true);

    if (fallDist > 26) {
      const slamDmg = Math.min(34, Math.round(fallDist * 0.24));
      c.hp = Math.max(0, c.hp - slamDmg);
      if (c.hp > 0) {
        const ratio = Phaser.Math.Clamp(c.hp / c.maxHp, 0, 1);
        c.sprite.setTint(ratio < 0.5 ? 0x9c8878 : 0xc8b8aa);
        c.hpBg.setVisible(true);
        c.hpBar.setVisible(true).setScale(ratio, 1);
      }

      // Crush any tank caught directly underneath the falling container
      for (const tank of [this.player, this.enemy]) {
        if (
          tank.hp > 0 &&
          Math.abs(tank.x - c.x) < c.width * 0.5 + 24 &&
          Math.abs(tank.y - c.y) < 38
        ) {
          const crushDmg = 18;
          tank.hp = Math.max(0, tank.hp - crushDmg);
          this.spawnCallout(tank.x, tank.y - 78, `CRUSHED! -${crushDmg}`, '#ff7043');
          if (tank.hp <= 0) {
            this.shatterTank(tank);
          }
        }
      }
    }
  }

  private updateAmbientWindVfx(dt: number): void {
    const absW = Math.abs(this.windAccel);
    if (absW < 4 || this.screen !== 'playing') return;

    const strength01 = Phaser.Math.Clamp(absW / WIND_ACCEL_MAX, 0.12, 1);
    const cam = this.cameras.main;
    const viewLeft = cam.worldView.x;
    const viewTop = cam.worldView.y;
    const viewW = cam.worldView.width || 1280;
    const viewH = cam.worldView.height || 720;
    const dir = this.windAccel > 0 ? 1 : -1;

    // Vivid airborne wind streaks across the sky
    const streakInterval = Phaser.Math.Clamp(0.15 - strength01 * 0.105, 0.04, 0.15);
    this.windStreakTimer += dt;
    if (this.windStreakTimer >= streakInterval) {
      this.windStreakTimer = 0;
      const startX =
        dir > 0
          ? viewLeft - 40 + Math.random() * viewW * 0.72
          : viewLeft + viewW * 0.28 + Math.random() * (viewW * 0.72 + 40);
      const startY = viewTop + 35 + Math.random() * Math.max(220, viewH * 0.72);
      const speedX = this.windAccel * 3.6 + dir * (90 + strength01 * 90);
      const speedY = (Math.random() - 0.5) * 20;
      const sx = 0.75 + strength01 * 1.15;
      const sy = 0.7 + strength01 * 0.35;

      this.spawnParticle(
        'wind-streak',
        startX,
        startY,
        speedX,
        speedY,
        0.55 + Math.random() * 0.45,
        sx,
        sx * 0.8,
        0,
        0xfff2d9,
        {
          startScaleY: sy,
          endScaleY: sy * 0.65,
          startAlpha: 0.48 + strength01 * 0.34,
          rotation: Math.atan2(speedY, speedX),
        },
      );
    }

    // Crisp floating dust motes carried by the wind
    const dustInterval = Phaser.Math.Clamp(0.18 - strength01 * 0.12, 0.055, 0.18);
    this.dustTimer += dt;
    if (this.dustTimer >= dustInterval) {
      this.dustTimer = 0;
      const startX = dir > 0 ? viewLeft + Math.random() * viewW * 0.65 : viewLeft + viewW * (0.35 + Math.random() * 0.65);
      const startY = viewTop + 45 + Math.random() * Math.max(220, viewH - 150);
      const speedX = this.windAccel * 2.9 + dir * (55 + strength01 * 45);
      const sc = 0.65 + Math.random() * 0.5;

      this.spawnParticle(
        'dust-mote',
        startX,
        startY,
        speedX,
        (Math.random() - 0.5) * 22,
        0.95 + Math.random() * 0.7,
        sc,
        sc * 0.55,
        0,
        0xfae9cd,
        { startAlpha: 0.62 + strength01 * 0.28 },
      );
    }
  }

  private updateTankPhysics(tank: TankState, dt: number): void {
    if (tank.hp <= 0) return;

    const support = this.terrain.querySupport(tank.x, tank.y, 44, 38);
    const cTop = this.getContainerTopUnder(tank.x, tank.y, 34);
    const groundY = cTop !== null && cTop < support.groundY ? cTop : support.groundY;
    const slopeAngle = cTop !== null && cTop < support.groundY ? 0 : support.slopeAngle;
    const supported = groundY <= tank.y + 4.0;

    if (supported && tank.vy >= 0) {
      if (!tank.grounded) {
        const fallDist = tank.y - tank.fallStartY;
        tank.grounded = true;
        tank.vy = 0;
        if (fallDist > 26) {
          this.audio.playSfx('tank_land', 0.72);
          this.cameras.main.shake(100, 0.003);
          this.spawnBurstParticles(tank.x, tank.y, 10, 0, -60, false);
        }
      }
      tank.y = groundY;
      tank.slopeAngle = Phaser.Math.Linear(tank.slopeAngle, slopeAngle, Math.min(1, dt * 14));
    } else {
      if (tank.grounded) {
        tank.grounded = false;
        tank.fallStartY = tank.y;
      }
      tank.vy += GRAVITY * dt;
      tank.y += tank.vy * dt;
      tank.slopeAngle = Phaser.Math.Linear(tank.slopeAngle, 0, Math.min(1, dt * 5));

      const land = this.terrain.querySupport(tank.x, tank.y, 44, 4);
      const landCTop = this.getContainerTopUnder(tank.x, tank.y, 34);
      const landY = landCTop !== null && landCTop < land.groundY ? landCTop : land.groundY;
      if (landY <= tank.y + 3.5 && tank.vy > 0) {
        tank.y = landY;
        const fallDist = tank.y - tank.fallStartY;
        tank.grounded = true;
        tank.vy = 0;
        if (fallDist > 26) {
          this.audio.playSfx('tank_land', 0.72);
          this.cameras.main.shake(100, 0.003);
          this.spawnBurstParticles(tank.x, tank.y, 10, 0, -60, false);
        }
      }
      if (tank.y > BEDROCK_Y) {
        tank.y = BEDROCK_Y;
        tank.grounded = true;
        tank.vy = 0;
      }
    }
  }

  private updateBarrelPhysics(dt: number): void {
    for (const b of this.barrels) {
      const support = this.terrain.querySupport(b.x, b.y, b.width * 0.45, 6);
      const cTop = this.getContainerTopUnder(b.x, b.y, b.width * 0.4);
      const groundY = cTop !== null && cTop < support.groundY ? cTop : support.groundY;
      const supported = groundY <= b.y + 3.5;

      if (supported && b.vy >= 0) {
        b.y = groundY;
        b.vy = 0;
        b.grounded = true;
      } else {
        b.grounded = false;
        b.vy += GRAVITY * dt;
        b.y += b.vy * dt;
        const land = this.terrain.querySupport(b.x, b.y, b.width * 0.45, 4);
        const landCTop = this.getContainerTopUnder(b.x, b.y, b.width * 0.4);
        const landY = landCTop !== null && landCTop < land.groundY ? landCTop : land.groundY;
        if (landY <= b.y + 3.5 && b.vy > 0) {
          b.y = landY;
          b.vy = 0;
          b.grounded = true;
        }
        if (b.y > BEDROCK_Y) {
          b.y = BEDROCK_Y;
          b.vy = 0;
          b.grounded = true;
        }
      }
      b.sprite.setPosition(b.x, b.y);
    }
  }

  private updateTankDamageVfx(tank: TankState, dt: number): void {
    if (tank.hp <= 0 || tank.hp > 68) return;

    const severe = tank.hp <= 36;
    const interval = severe ? 0.075 : 0.19;
    tank.smokeTimer += dt;
    if (tank.smokeTimer >= interval) {
      tank.smokeTimer = 0;
      const sx = tank.x + (Math.random() - 0.5) * 28;
      const sy = tank.y - 34;
      this.spawnParticle(
        'smoke-puff',
        sx,
        sy,
        (Math.random() - 0.5) * 22,
        -45 - Math.random() * 30,
        severe ? 0.85 : 0.65,
        severe ? 0.55 : 0.4,
        severe ? 1.45 : 1.05,
        -0.12,
        0x221d1a,
      );

      if (severe && Math.random() < 0.65) {
        this.spawnParticle(
          'spark-dot',
          sx,
          sy + 4,
          (Math.random() - 0.5) * 90,
          -65 - Math.random() * 70,
          0.35,
          0.6,
          0.1,
          0.6,
          0xffb84d,
        );
      }
    }
  }

  private spawnParticle(
    tex: string,
    x: number,
    y: number,
    vx: number,
    vy: number,
    maxLife: number,
    startScale: number,
    endScale: number,
    gravityFactor: number,
    tint?: number,
    opts?: { startScaleY?: number; endScaleY?: number; startAlpha?: number; rotation?: number },
  ): void {
    const startScaleY = opts?.startScaleY ?? startScale;
    const endScaleY = opts?.endScaleY ?? endScale;
    const startAlpha = opts?.startAlpha ?? 1;
    const sprite = this.w(
      this.add
        .image(x, y, tex)
        .setScale(startScale, startScaleY)
        .setAlpha(startAlpha)
        .setDepth(35),
    );
    if (opts?.rotation !== undefined) sprite.setRotation(opts.rotation);
    if (tint !== undefined) sprite.setTint(tint);
    this.particles.push({
      sprite,
      vx,
      vy,
      life: maxLife,
      maxLife,
      startScaleX: startScale,
      endScaleX: endScale,
      startScaleY,
      endScaleY,
      startAlpha,
      gravityFactor,
    });
  }

  private spawnBurstParticles(
    x: number,
    y: number,
    count: number,
    biasVx: number,
    biasVy: number,
    withSparks: boolean,
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 210;
      const isSpark = withSparks && i % 2 === 0;
      this.spawnParticle(
        isSpark ? 'spark-dot' : 'smoke-puff',
        x + (Math.random() - 0.5) * 14,
        y + (Math.random() - 0.5) * 14,
        Math.cos(ang) * spd + biasVx * 0.4,
        Math.sin(ang) * spd + biasVy * 0.4,
        isSpark ? 0.35 + Math.random() * 0.3 : 0.45 + Math.random() * 0.35,
        isSpark ? 0.85 : 0.6,
        isSpark ? 0.1 : 1.5,
        isSpark ? 0.75 : -0.1,
        isSpark ? 0xffae38 : 0x3a322d,
      );
    }
  }

  private spawnScrapDebris(x: number, y: number, count: number, maxSpeed: number): void {
    for (let i = 0; i < count; i++) {
      const frame = i % 4;
      const ang = -Math.PI * (0.15 + Math.random() * 0.7);
      const spd = 120 + Math.random() * maxSpeed;
      const sprite = this.w(
        this.add
          .image(x, y, 'scrap-debris', frame)
          .setScale(0.055 + Math.random() * 0.03)
          .setDepth(36),
      );
      this.debris.push({
        sprite,
        vx: Math.cos(ang) * spd + (Math.random() - 0.5) * 90,
        vy: Math.sin(ang) * spd - 60,
        vr: (Math.random() - 0.5) * 10,
        life: 1.6 + Math.random() * 0.7,
        maxLife: 2.2,
      });
    }
  }

  private updateDebrisAndParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.sprite.destroy();
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy += GRAVITY * pt.gravityFactor * dt;
      pt.sprite.x += pt.vx * dt;
      pt.sprite.y += pt.vy * dt;
      const t = 1 - pt.life / pt.maxLife;
      pt.sprite.setScale(
        Phaser.Math.Linear(pt.startScaleX, pt.endScaleX, t),
        Phaser.Math.Linear(pt.startScaleY, pt.endScaleY, t),
      );
      pt.sprite.setAlpha(pt.startAlpha * (1 - t * 0.9));
    }

    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life -= dt;
      if (d.life <= 0 || d.sprite.y > WORLD_H + 60) {
        d.sprite.destroy();
        this.debris.splice(i, 1);
        continue;
      }
      d.vy += GRAVITY * dt;
      d.sprite.x += d.vx * dt;
      d.sprite.y += d.vy * dt;
      d.sprite.rotation += d.vr * dt;
      if (d.life < 0.5) {
        d.sprite.setAlpha(d.life / 0.5);
      }
    }
  }

  private spawnCallout(x: number, y: number, text: string, color: string): void {
    const label = this.w(
      this.add
        .text(x, y, text, {
          fontFamily: '"ChakraPetch", sans-serif',
          fontSize: '20px',
          fontStyle: 'bold',
          color,
        })
        .setOrigin(0.5, 0.5)
        .setShadow(0, 2, 'rgba(0,0,0,0.9)', 4)
        .setDepth(60),
    );

    this.tweens.add({
      targets: label,
      y: y - 42,
      alpha: 0,
      duration: 1050,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  private updateCamera(dt: number): void {
    const cam = this.cameras.main;
    const activeProjs = this.projectiles.filter((pr) => pr.active);

    if (this.screen === 'title') {
      this.camTargetX = WORLD_W * 0.5;
      this.camTargetY = 560;
      this.camZoomTarget = this.baseZoom * 0.62;
    } else if (activeProjs.length > 0) {
      let sumX = 0;
      let sumY = 0;
      let sumVx = 0;
      let sumVy = 0;
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      for (const pr of activeProjs) {
        sumX += pr.x;
        sumY += pr.y;
        sumVx += pr.vx;
        sumVy += pr.vy;
        if (pr.x < minX) minX = pr.x;
        if (pr.x > maxX) maxX = pr.x;
        if (pr.y < minY) minY = pr.y;
      }
      const n = activeProjs.length;
      const cx = sumX / n;
      const cy = sumY / n;
      const avx = sumVx / n;
      const avy = sumVy / n;

      const leadX = Phaser.Math.Clamp(avx * 0.12, -160, 160);
      const leadY = Phaser.Math.Clamp(avy * 0.08, -100, 100);
      this.camTargetX = Phaser.Math.Clamp(cx + leadX, 340, WORLD_W - 340);
      this.camTargetY = Phaser.Math.Clamp(cy + leadY, -200, 680);

      const altFactor = minY < 220 ? Phaser.Math.Clamp((220 - minY) / 600, 0, 0.22) : 0;
      const spreadFactor = n > 1 ? Phaser.Math.Clamp((maxX - minX) / 1400, 0, 0.18) : 0;
      this.camZoomTarget = this.baseZoom * (1 - Math.max(altFactor, spreadFactor));
    } else if (this.phase === 'settling') {
      this.camTargetX = Phaser.Math.Clamp(this.lastImpactX, 420, WORLD_W - 420);
      this.camTargetY = Phaser.Math.Clamp(this.lastImpactY - 60, 200, 680);
      this.camZoomTarget = this.baseZoom;
    } else if (this.phase === 'ai_turn' || this.phase === 'ai_projectile') {
      this.camTargetX = Phaser.Math.Clamp(this.enemy.x - 190, 420, WORLD_W - 420);
      this.camTargetY = Phaser.Math.Clamp(this.enemy.y - 110, 200, 680);
      this.camZoomTarget = this.baseZoom;
    } else {
      this.camTargetX = Phaser.Math.Clamp(this.player.x + 210, 420, WORLD_W - 420);
      this.camTargetY = Phaser.Math.Clamp(this.player.y - 110, 200, 680);
      this.camZoomTarget = this.baseZoom;
    }

    const lerpRate = activeProjs.length > 0 ? Math.min(1, dt * 8.5) : Math.min(1, dt * 4.5);
    const nextZoom = Phaser.Math.Linear(cam.zoom, this.camZoomTarget, Math.min(1, dt * 3.5));
    cam.setZoom(nextZoom);

    const curCx = cam.scrollX + cam.width * 0.5;
    const curCy = cam.scrollY + cam.height * 0.5;
    const nx = Phaser.Math.Linear(curCx, this.camTargetX, lerpRate);
    const ny = Phaser.Math.Linear(curCy, this.camTargetY, lerpRate);
    cam.centerOn(nx, ny);
  }

  private drawAimGuide(): void {
    this.trajectoryGfx.clear();
    const show = this.screen === 'playing' && this.phase === 'player_aim';
    if (!show) {
      this.chargeRing.setVisible(false);
      return;
    }

    const weapon = WEAPONS[this.selectedWeapon];
    const muzzle = this.getMuzzleWorldPos(this.player, this.playerVis);

    if (!this.isCharging) {
      this.chargeRing.setVisible(false);
      for (let i = 0; i < 5; i++) {
        const dist = (i + 1) * 16;
        const gx = muzzle.x + Math.cos(muzzle.angleRad) * dist;
        const gy = muzzle.y + Math.sin(muzzle.angleRad) * dist;
        const alpha = 0.9 - i * 0.15;
        const r = 4.2 - i * 0.45;
        this.trajectoryGfx.fillStyle(0x1b120d, alpha * 0.85);
        this.trajectoryGfx.fillCircle(gx, gy, r + 1.5);
        this.trajectoryGfx.fillStyle(weapon.colorNum, alpha);
        this.trajectoryGfx.fillCircle(gx, gy, r);
      }
      return;
    }

    // Visual charge pulse at barrel tip
    this.chargeRing.setVisible(true);
    this.chargeRing.setPosition(muzzle.x, muzzle.y);
    this.chargeRing.setScale(1.0 + this.chargePower01 * 1.7);
    this.chargeRing.setAlpha(0.55 + this.chargePower01 * 0.4);
    this.chargeRing.setTint(
      this.selectedWeapon === 'ap'
        ? 0x58d5ff
        : this.selectedWeapon === 'acid'
          ? 0x7dff4a
          : this.chargePower01 > 0.78
            ? 0xff4d32
            : weapon.colorNum,
    );

    const power = Phaser.Math.Clamp(this.chargePower01, 0.08, 1);
    const baseSpeed = MIN_LAUNCH_SPEED + (MAX_LAUNCH_SPEED - MIN_LAUNCH_SPEED) * power;
    const speed = baseSpeed * weapon.speedMultiplier;
    let px = muzzle.x;
    let py = muzzle.y;
    let vx = Math.cos(muzzle.angleRad) * speed;
    let vy = Math.sin(muzzle.angleRad) * speed;

    const maxPreviewTime = (this.selectedWeapon === 'ap' ? 0.55 : 0.4) + power * 1.18;
    const stepDt = 0.042;
    const points: { x: number; y: number }[] = [{ x: px, y: py }];
    const borePoints: { x: number; y: number }[] = [];
    let impactPoint: { x: number; y: number } | null = null;
    let splitPoint: { x: number; y: number; vx: number; vy: number } | null = null;

    let penLeft = weapon.penetrationBudget;
    let inBore = false;

    for (let t = stepDt; t <= maxPreviewTime; t += stepDt) {
      const subSteps = 3;
      const subDt = stepDt / subSteps;
      let hit = false;

      if (this.selectedWeapon === 'scatter' && !splitPoint && ((t >= 0.24 && vy >= 35) || t >= 0.62)) {
        splitPoint = { x: px, y: py, vx, vy };
        break;
      }

      for (let s = 0; s < subSteps; s++) {
        const prevX = px;
        const prevY = py;
        vx += this.windAccel * weapon.windFactor * subDt;
        vy += GRAVITY * weapon.gravityScale * subDt;
        px += vx * subDt;
        py += vy * subDt;

        if (px < 0 || px > WORLD_W || py > WORLD_H) {
          hit = true;
          break;
        }

        let hitObstacle = false;
        for (const b of this.barrels) {
          if (Math.abs(px - b.x) <= b.width * 0.52 && Math.abs(py - (b.y - b.height * 0.5)) <= b.height * 0.52) {
            hitObstacle = true;
            break;
          }
        }
        if (hitObstacle) {
          impactPoint = { x: px, y: py };
          hit = true;
          break;
        }

        let hitContainer = false;
        for (const c of this.containers) {
          if (c.hp <= 0) continue;
          if (Math.abs(px - c.x) <= c.width * 0.5 && py >= c.y - c.height && py <= c.y) {
            hitContainer = true;
            break;
          }
        }
        if (hitContainer) {
          if (this.selectedWeapon === 'ap' && penLeft > 0) {
            if (!inBore) {
              inBore = true;
              impactPoint = { x: px, y: py };
            }
            penLeft -= Math.hypot(px - prevX, py - prevY) * 1.4;
            if (penLeft <= 0) {
              hit = true;
              break;
            }
          } else {
            impactPoint = { x: px, y: py };
            hit = true;
            break;
          }
        }

        let hitSupport = false;
        for (const sup of this.supports) {
          if (sup.hp <= 0) continue;
          if (Math.abs(px - sup.x) <= sup.width * 0.5 && py >= sup.y - sup.height && py <= sup.y) {
            hitSupport = true;
            break;
          }
        }
        if (hitSupport) {
          if (this.selectedWeapon === 'ap' && penLeft > 0) {
            if (!inBore) {
              inBore = true;
              impactPoint = { x: px, y: py };
            }
            penLeft -= Math.hypot(px - prevX, py - prevY) * 1.1;
            if (penLeft <= 0) {
              hit = true;
              break;
            }
          } else {
            impactPoint = { x: px, y: py };
            hit = true;
            break;
          }
        }

        let hitArmored = false;
        for (const ab of this.armoredBlocks) {
          if (ab.hp <= 0) continue;
          if (Math.abs(px - ab.x) <= ab.width * 0.5 && py >= ab.y - ab.height && py <= ab.y) {
            hitArmored = true;
            break;
          }
        }
        if (hitArmored) {
          if (this.selectedWeapon === 'ap' && penLeft > 0) {
            if (!inBore) {
              inBore = true;
              impactPoint = { x: px, y: py };
            }
            penLeft -= Math.hypot(px - prevX, py - prevY) * 1.05;
            if (penLeft <= 0) {
              hit = true;
              break;
            }
          } else {
            impactPoint = { x: px, y: py };
            hit = true;
            break;
          }
        }

        let hitBarrierSeg = false;
        for (const seg of this.barrierSegments) {
          if (seg.hp <= 0) continue;
          if (Math.abs(px - seg.x) <= seg.width * 0.5 && py >= seg.y - seg.height && py <= seg.y) {
            hitBarrierSeg = true;
            break;
          }
        }
        if (hitBarrierSeg) {
          if (this.selectedWeapon === 'ap' && penLeft > 0) {
            if (!inBore) {
              inBore = true;
              impactPoint = { x: px, y: py };
            }
            penLeft -= Math.hypot(px - prevX, py - prevY) * 1.0;
            if (penLeft <= 0) {
              hit = true;
              break;
            }
          } else {
            impactPoint = { x: px, y: py };
            hit = true;
            break;
          }
        }

        if (t > 0.06 && py >= 0) {
          const mat = this.terrain.getMaterialAt(px, py);
          if (mat !== 0) {
            if (this.selectedWeapon === 'ap' && mat !== 2 && penLeft > 0) {
              if (!inBore) {
                inBore = true;
                impactPoint = { x: px, y: py };
              }
              penLeft -= Math.hypot(px - prevX, py - prevY) * (mat === 4 ? 1.05 : 1.0);
              vx *= 0.992;
              vy *= 0.992;
              if (penLeft <= 0) {
                hit = true;
                break;
              }
            } else {
              impactPoint = { x: px, y: py };
              hit = true;
              break;
            }
          }
        }
      }

      if (inBore) {
        borePoints.push({ x: px, y: py });
      } else {
        points.push({ x: px, y: py });
      }
      if (hit) break;
    }

    const arcColor =
      this.selectedWeapon === 'ap'
        ? 0x58d5ff
        : this.selectedWeapon === 'acid'
          ? 0x7dff4a
          : this.selectedWeapon === 'scatter'
            ? 0xff8a4c
            : power < 0.5
              ? 0xf7cf66
              : power < 0.82
                ? 0xff9338
                : 0xff5238;

    // Draw dashed connecting curve segments behind trajectory nodes
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const frac = i / Math.max(1, points.length - 1);
      const segAlpha = (1 - frac * 0.68) * 0.82;
      this.trajectoryGfx.lineStyle(4, 0x1b120d, segAlpha * 0.65);
      this.trajectoryGfx.beginPath();
      this.trajectoryGfx.moveTo(p0.x, p0.y);
      this.trajectoryGfx.lineTo(p1.x, p1.y);
      this.trajectoryGfx.strokePath();

      this.trajectoryGfx.lineStyle(2.2, arcColor, segAlpha);
      this.trajectoryGfx.beginPath();
      this.trajectoryGfx.moveTo(p0.x, p0.y);
      this.trajectoryGfx.lineTo(p1.x, p1.y);
      this.trajectoryGfx.strokePath();
    }

    // Draw trajectory beads along the predicted path
    for (let i = 1; i < points.length; i++) {
      const pt = points[i];
      const frac = i / Math.max(1, points.length - 1);
      const alpha = 0.96 - frac * 0.64;
      const radius = (this.selectedWeapon === 'ap' ? 3.8 : 4.6) - frac * 1.8;

      this.trajectoryGfx.fillStyle(0x1b120d, alpha * 0.85);
      this.trajectoryGfx.fillCircle(pt.x, pt.y, radius + 1.4);

      this.trajectoryGfx.fillStyle(i % 2 === 0 ? 0xfff5d4 : arcColor, alpha);
      this.trajectoryGfx.fillCircle(pt.x, pt.y, radius);
    }

    // AP bore penetration preview line through barriers/terrain
    if (this.selectedWeapon === 'ap' && borePoints.length > 0 && impactPoint) {
      this.trajectoryGfx.lineStyle(3, 0x9cf0ff, 0.85);
      this.trajectoryGfx.beginPath();
      this.trajectoryGfx.moveTo(impactPoint.x, impactPoint.y);
      for (const bp of borePoints) {
        this.trajectoryGfx.lineTo(bp.x, bp.y);
      }
      this.trajectoryGfx.strokePath();

      const lastBp = borePoints[borePoints.length - 1];
      this.trajectoryGfx.fillStyle(0x58d5ff, 0.92);
      this.trajectoryGfx.fillCircle(lastBp.x, lastBp.y, 4.5);
    }

    // Scatter spread preview rays at predicted airburst node
    if (this.selectedWeapon === 'scatter' && splitPoint) {
      this.trajectoryGfx.lineStyle(3, 0x1b120d, 0.9);
      this.trajectoryGfx.strokeCircle(splitPoint.x, splitPoint.y, 9);
      this.trajectoryGfx.lineStyle(2, 0xffb36b, 0.95);
      this.trajectoryGfx.strokeCircle(splitPoint.x, splitPoint.y, 9);

      const baseAng = Math.atan2(splitPoint.vy, splitPoint.vx);
      const baseSpd = Math.hypot(splitPoint.vx, splitPoint.vy);
      for (let bIdx = -2; bIdx <= 2; bIdx++) {
        const bAng = baseAng + bIdx * 0.105;
        const bSpd = baseSpd * (0.92 + (2 - Math.abs(bIdx)) * 0.04);
        let bx = splitPoint.x;
        let by = splitPoint.y;
        let bvx = Math.cos(bAng) * bSpd;
        let bvy = Math.sin(bAng) * bSpd;

        this.trajectoryGfx.lineStyle(2, 0xff9b66, 0.72);
        this.trajectoryGfx.beginPath();
        this.trajectoryGfx.moveTo(bx, by);
        for (let k = 0; k < 7; k++) {
          const dtSub = 0.055;
          bvx += this.windAccel * weapon.windFactor * dtSub;
          bvy += GRAVITY * weapon.gravityScale * dtSub;
          bx += bvx * dtSub;
          by += bvy * dtSub;
          this.trajectoryGfx.lineTo(bx, by);
        }
        this.trajectoryGfx.strokePath();
        this.trajectoryGfx.fillStyle(0xffcb85, 0.9);
        this.trajectoryGfx.fillCircle(bx, by, 3.2);
      }
    }

    // Draw predicted impact reticle (plus blast-radius ring for HE / splash ring for Acid)
    if (impactPoint) {
      this.trajectoryGfx.lineStyle(3, 0x1b120d, 0.85);
      this.trajectoryGfx.strokeCircle(impactPoint.x, impactPoint.y, 10);
      this.trajectoryGfx.lineStyle(2, arcColor, 0.95);
      this.trajectoryGfx.strokeCircle(impactPoint.x, impactPoint.y, 10);

      if (this.selectedWeapon === 'he') {
        this.trajectoryGfx.lineStyle(1.5, arcColor, 0.45);
        this.trajectoryGfx.strokeCircle(impactPoint.x, impactPoint.y, 34);
      } else if (this.selectedWeapon === 'acid') {
        this.trajectoryGfx.lineStyle(1.8, arcColor, 0.42);
        this.trajectoryGfx.strokeCircle(impactPoint.x, impactPoint.y, WEAPONS.acid.splashMaxRange);
      }
    }
  }

  private syncHud(): void {
    const showSplitHint =
      this.phase === 'player_projectile' &&
      this.projectiles.some((pr) => pr.active && pr.owner === 'player' && pr.shellType === 'scatter' && !pr.isBomblet && !pr.hasSplit);

    this.hud.updateState(
      this.screen,
      this.phase,
      this.turnNumber,
      this.turnTimeLeft,
      TURN_TIME_LIMIT,
      this.player,
      this.enemy,
      this.chargePower01,
      this.isCharging,
      this.stats,
      this.getWindState(),
      this.difficulty,
      this.selectedWeapon,
      this.aiSelectedWeapon,
      showSplitHint,
      this.paused,
      this.audio.isBgmMuted(),
    );
  }

  public getDebugState(): GameDebugState {
    const firstProj = this.projectiles[0] ?? null;
    return {
      screen: this.screen,
      phase: this.phase,
      paused: this.paused,
      bgmMuted: this.audio.isBgmMuted(),
      bgmVolume: this.audio.getBgmVolume(),
      bgmEffectiveVolume: this.audio.getEffectiveBgmVolume(),
      difficulty: this.difficulty,
      mapVariant: this.terrain.getMapVariant(),
      mapName: this.terrain.getMapName(),
      selectedWeapon: this.selectedWeapon,
      aiSelectedWeapon: this.aiSelectedWeapon,
      barrierIntactPct: this.terrain.getBarrierIntegrityPct(this.barrierSegments),
      armoredIntegrityPct: this.terrain.getArmoredIntegrityPct(this.armoredBlocks),
      turn: this.turnNumber,
      turnTimeLeft: Number(this.turnTimeLeft.toFixed(2)),
      turnTimeMax: TURN_TIME_LIMIT,
      wind: this.getWindState(),
      score: Math.round(this.stats.playerDamageDealt),
      lives: Math.ceil(this.player.hp),
      isCharging: this.isCharging,
      chargePower: Number(this.chargePower01.toFixed(3)),
      containersCount: this.containers.length,
      supportsCount: this.supports.length,
      armoredBlocksCount: this.armoredBlocks.length,
      barrierSegmentsCount: this.barrierSegments.length,
      barrelsCount: this.barrels.length,
      projectilesCount: this.projectiles.length,
      containers: this.containers.map((c) => ({
        id: c.id,
        x: Math.round(c.x),
        y: Math.round(c.y),
        hp: c.hp,
        grounded: c.grounded,
      })),
      supports: this.supports.map((s) => ({
        id: s.id,
        x: Math.round(s.x),
        y: Math.round(s.y),
        hp: s.hp,
        grounded: s.grounded,
      })),
      armoredBlocks: this.armoredBlocks.map((ab) => ({
        id: ab.id,
        x: Math.round(ab.x),
        y: Math.round(ab.y),
        hp: ab.hp,
        style: ab.style,
        grounded: ab.grounded,
      })),
      barrierSegments: this.barrierSegments.map((seg) => ({
        id: seg.id,
        level: seg.level,
        x: Math.round(seg.x),
        y: Math.round(seg.y),
        hp: seg.hp,
        grounded: seg.grounded,
      })),
      barrels: this.barrels.map((b) => {
        const groundY = Math.round(this.terrain.getInitialHeight(b.x));
        return {
          id: b.id,
          x: Math.round(b.x),
          y: Math.round(b.y),
          groundY,
          elevationAboveGround: Math.round(groundY - b.y),
          grounded: b.grounded,
        };
      }),
      player: {
        x: Math.round(this.player.x),
        y: Math.round(this.player.y),
        hp: Math.ceil(this.player.hp),
        angle: Math.round(this.player.barrelAngleDeg),
        grounded: this.player.grounded,
      },
      enemy: {
        x: Math.round(this.enemy.x),
        y: Math.round(this.enemy.y),
        hp: Math.ceil(this.enemy.hp),
        angle: Math.round(this.enemy.barrelAngleDeg),
        grounded: this.enemy.grounded,
      },
      projectile: firstProj
        ? {
            active: firstProj.active,
            shellType: firstProj.shellType,
            isBomblet: firstProj.isBomblet,
            x: Math.round(firstProj.x),
            y: Math.round(firstProj.y),
            vx: Math.round(firstProj.vx),
            vy: Math.round(firstProj.vy),
            ricochets: firstProj.ricochetCount,
          }
        : null,
    };
  }

  public togglePause(): void {
    if (this.screen !== 'playing') return;
    this.audio.unlockAndStartAmbience();
    this.setPaused(!this.paused);
    this.audio.playSfx('turret_click', 0.4, this.paused ? 0.85 : 1.05);
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    if (p) {
      this.audio.setEngineMoving(false);
      this.pointerFiring = false;
      this.isCharging = false;
      this.chargePower01 = 0;
      this.angleAdjustQueue = 0;
      this.splitClickQueued = false;
      this.tweens.pauseAll();
      this.anims.pauseAll();
      if (this.screen === 'playing') {
        setTouchControls(false);
      }
    } else {
      this.tweens.resumeAll();
      this.anims.resumeAll();
      if (this.screen === 'playing') {
        setTouchControls(true);
      }
    }
    if (this.hud) {
      this.syncHud();
    }
  }

  public setTestParams(
    params: Partial<{
      playerHp: number;
      enemyHp: number;
      difficulty: AiDifficulty;
      windAccel: number;
      selectedWeapon: ShellType;
      mapVariant: MapVariantId;
    }>,
  ): void {
    if (params.mapVariant !== undefined && params.mapVariant !== this.currentVariant) {
      if (this.screen === 'playing') {
        this.restartMatch(params.mapVariant);
      } else {
        this.currentVariant = params.mapVariant;
        this.clearDynamicObjects();
        this.init();
        this.setupBattlefield();
      }
    }
    if (params.difficulty !== undefined) this.setDifficulty(params.difficulty);
    if (params.selectedWeapon !== undefined) this.selectPlayerWeapon(params.selectedWeapon);
    if (params.windAccel !== undefined) {
      this.windAccel = Phaser.Math.Clamp(params.windAccel, -WIND_ACCEL_MAX, WIND_ACCEL_MAX);
    }
    if (params.playerHp !== undefined) this.player.hp = params.playerHp;
    if (params.enemyHp !== undefined) this.enemy.hp = params.enemyHp;
    if (this.player.hp <= 0 || this.enemy.hp <= 0) {
      this.triggerGameOver();
    }
    this.syncHud();
  }
}
