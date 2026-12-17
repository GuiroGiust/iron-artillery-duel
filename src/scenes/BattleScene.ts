import Phaser from 'phaser';
import { AudioController } from '../audio';
import {
  applyTurretRimLighting,
  DEFAULT_CUSTOMIZATION,
  DEFAULT_P1_CUSTOMIZATION,
  DEFAULT_P2_CUSTOMIZATION,
  hexToNumber,
  renderCustomizedShellCanvas,
  renderCustomizedTankCanvas,
  TANK_MODEL_SPECS,
} from '../customization';
import { GameHud } from '../hud';
import { ActiveFlareLight, NightLightingSystem } from '../lighting';
import {
  loadAudioSettings,
  loadCustomization,
  loadSavedStats,
  saveAudioSettings,
  saveCustomization,
  saveStats,
  setTouchControls,
} from '../platform';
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
  CampaignDebugState,
  CampaignHudState,
  CampaignMissionConfig,
  ContainerBlock,
  GameDebugState,
  GameMode,
  MapVariantId,
  MatchStats,
  ProjectileState,
  ScreenState,
  ShellType,
  SupportBlock,
  TankCustomization,
  TankState,
  TurnPhase,
  TutorialHintState,
  WeatherState,
  WindState,
} from '../types';
import { WEAPONS } from '../weapons';

const TANK_SCALE = 0.32;
const BARREL_SCALE = 0.25;
const BARREL_MUZZLE_LEN = 56;
const TANK_MOVE_SPEED = 125;
const BARREL_AIM_SPEED = 48; // deg/s
const TURN_TIME_LIMIT = 25; // seconds per turn
const BASE_CHARGE_SPEED = 0.75 * 0.95; // 0.7125/s (5% slower than original 0.75)
const EASY_CHARGE_SPEED_MULT = 0.9; // Additional 10% slower on EASY (recruit) in 1P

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
const CAMPAIGN_M0_BARRIER_SEG_HP = 65;

const CAMPAIGN_M0_DIRT_STEP_X = 460;
const CAMPAIGN_M0_SUPPORT_X = 890;
const CAMPAIGN_M0_BARREL_X = 1220;
const CAMPAIGN_M0_ARMOR_X = 1520;
const CAMPAIGN_M0_TERRITORY_X = 1780;
const CAMPAIGN_M0_OBJECTIVE_X = 3820;
const CAMPAIGN_M0_OBJECTIVE_RADIUS = 100;
const CAMPAIGN_MAX_ENEMY_SIGHT_RANGE = 1150;

const CAMPAIGN_MISSIONS: Record<number, CampaignMissionConfig> = {
  0: {
    missionId: 0,
    title: 'TUTORIAL: BREACH THE PERIMETER',
    mapVariant: 'campaign_m0',
    isNight: false,
    difficulty: 'recruit',
    noTurnTimer: true,
    noAcidRain: true,
  },
};

const WIND_ACCEL_MAX = 105; // px/s^2 (~24 MPH)

const ACID_RAIN_MAX_ROUNDS = 6;
// Decreasing probability to continue raining after each completed round (1->2, 2->3, ..., 5->6)
const ACID_RAIN_CONTINUE_CHANCES = [0.75, 0.62, 0.5, 0.38, 0.26] as const;
const ACID_RAIN_TRIGGER_CHANCE = 0.36;
const ACID_RAIN_DAMAGE_FRAC = 0.05;
const ACID_RAIN_FALL_VY = 560; // px/s downward
const ACID_RAIN_WIND_VX_SCALE = 3.2; // px/s horizontal per windAccel
const ACID_RAIN_DROP_COUNT = 155;
const ACID_EXPOSURE_BADGE_DURATION = 3.0; // seconds badge stays visible when player starts exposing themselves
const ACID_EXPOSURE_BADGE_FADE_SEC = 0.45; // smooth fade-out at end of 3s badge window
const ACID_HIGHLIGHT_FADE_SEC = 0.28; // quick smooth fade-in / fade-out for top-of-tank acid highlight

interface AcidRainDrop {
  x: number;
  y: number;
  len: number;
  speedScale: number;
  alpha: number;
  width: number;
  bright: boolean;
  sprite: Phaser.GameObjects.Image;
}

interface FinalBlastSequence {
  active: boolean;
  tankId: 'player' | 'enemy';
  x: number;
  y: number;
  elapsed: number;
  duration: number;
  stage: number;
  smokeTimer: number;
  emberTimer: number;
  flashAlpha: number;
}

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

interface BurnFlare extends ActiveFlareLight {
  vy: number;
  angleRad: number;
  sprite: Phaser.GameObjects.Image;
  smokeTimer: number;
  sparkTimer: number;
}

interface TankVisual {
  hull: Phaser.GameObjects.Image;
  acidTopHighlight: Phaser.GameObjects.Image;
  acidHighlightAlpha: number;
  barrel: Phaser.GameObjects.Image;
  hitFlashHull: Phaser.GameObjects.Image;
  hitFlashBarrel: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  hpBg: Phaser.GameObjects.Rectangle;
  hpBar: Phaser.GameObjects.Rectangle;
  recoilTimer: number;
  recoilDuration: number;
  recoilIntensity: number;
  treadDustTimer: number;
  acidFlashTimer: number;
  hitFlashTimer: number;
  hitFlashDuration: number;
  hitFlashPeakAlpha: number;
  hitFlashColor: number;
}

interface ForegroundBeacon {
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
  color: number;
  phase: number;
  speed: number;
  flickerOffset: number;
  alive: boolean;
  core: Phaser.GameObjects.Image;
  halo: Phaser.GameObjects.Image;
}

interface ForegroundVent {
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
  dirX: number;
  timer: number;
  interval: number;
  alive: boolean;
}

interface ForegroundSparkNode {
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
  dirX: number;
  timer: number;
  interval: number;
  alive: boolean;
}

export class BattleScene extends Phaser.Scene {
  private audio!: AudioController;
  private audioSettingsTouched = false;
  private terrain!: DestructibleTerrain;
  private lighting!: NightLightingSystem;
  private hud!: GameHud;

  private screen: ScreenState = 'title';
  private phase: TurnPhase = 'title';
  private gameMode: GameMode = '1p';
  private nightMode = false;
  private skirmishNightMode = false;
  private activePlayer: 'player' | 'enemy' = 'player';
  private difficulty: AiDifficulty = 'veteran';
  private skirmishDifficulty: AiDifficulty = 'veteran';
  private selectedWeapon: ShellType = 'he';
  private p1SelectedWeapon: ShellType = 'he';
  private p2SelectedWeapon: ShellType = 'he';
  private p1LastShotPower: number | null = null;
  private p2LastShotPower: number | null = null;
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

  private acidRainRoundsLeft = 0;
  private acidRainCooldown = 0;
  private acidRainAppliedThisTurn = false;
  private pendingAcidRainTarget: 'player' | 'enemy' | null = null;
  private acidRainPanTimer = 0;
  private acidRainDrops: AcidRainDrop[] = [];
  private acidRainDropsVisible = false;
  private acidRainWasActive = false;
  private acidRainTintAlpha = 0;
  private acidTankSizzleTimer = 0;
  private acidExposurePulseTime = 0;
  private wasActiveTankExposed = false;
  private acidExposureBadgeTimer = 0;

  private hitStopFrames = 0;
  private hitStopPausedAnims = false;
  private dirShakeTimer = 0;
  private dirShakeDuration = 0.22;
  private dirShakeDirX = 0;
  private dirShakeDirY = 0;
  private dirShakeAmp = 0;
  private dirShakeFreq = 5.5;
  private dirShakeCross = 0.24;
  private lastCamShakeX = 0;
  private lastCamShakeY = 0;
  private lastImpactKind: 'none' | 'direct_tank' | 'heavy_cover' | 'terrain' = 'none';
  private impactFlashTotal = 0;
  private finalBlast: FinalBlastSequence | null = null;
  private destroyedTankIds = new Set<'player' | 'enemy'>();
  private destroyedTanks = new Set<TankState>();

  // Campaign Mode (Mission 0+) state
  private currentCampaignMissionId = 0;
  private campaignEnemies: TankState[] = [];
  private campaignEnemyVis: TankVisual[] = [];
  private activeEnemyIndex = 0;
  private campaignTerritoryX = CAMPAIGN_M0_TERRITORY_X;
  private campaignTerritoryEntered = false;
  private campaignObjectiveX = CAMPAIGN_M0_OBJECTIVE_X;
  private campaignObjectiveRadius = CAMPAIGN_M0_OBJECTIVE_RADIUS;
  private campaignObjectiveReached = false;
  private campaignMarkersGfx?: Phaser.GameObjects.Container;
  private campaignBeaconGfx?: Phaser.GameObjects.Graphics;
  private campaignBeaconPulse = 0;
  private campaignEnemyEvalInfo: { canSee: boolean; reason: string }[] = [];
  private campaignPrecomputedShot: { weapon: ShellType; angleDeg: number; power01: number; blocked: boolean } | null =
    null;
  private lastTurnWasEnemy = false;

  private bgFar!: Phaser.GameObjects.Image[];
  private bgMid!: Phaser.GameObjects.Image[];
  private bgHaze!: Phaser.GameObjects.Image;
  private acidSkyTint!: Phaser.GameObjects.Rectangle;
  private finalFlashOverlay!: Phaser.GameObjects.Rectangle;
  private acidExposureBadge!: Phaser.GameObjects.Container;
  private acidExposureBadgeBg!: Phaser.GameObjects.Graphics;
  private acidExposureBadgeText!: Phaser.GameObjects.Text;
  private lastBadgePointerDx = NaN;
  private trajectoryGfx!: Phaser.GameObjects.Graphics;
  private chargeRing!: Phaser.GameObjects.Image;

  private player!: TankState;
  private enemy!: TankState;
  private playerVis!: TankVisual;
  private enemyVis!: TankVisual;
  private customization: TankCustomization = {
    unlocked: DEFAULT_CUSTOMIZATION.unlocked,
    ...DEFAULT_P1_CUSTOMIZATION,
    p2: { ...DEFAULT_P2_CUSTOMIZATION },
  };
  private customizationTouched = false;
  private hardClickTimestamps: number[] = [];

  private barrels: BarrelObstacle[] = [];
  private supports: SupportBlock[] = [];
  private containers: ContainerBlock[] = [];
  private armoredBlocks: ArmoredBlockEntity[] = [];
  private barrierSegments: BarrierSegment[] = [];
  private projectiles: ProjectileState[] = [];
  private flares: BurnFlare[] = [];
  private nextFlareId = 1;
  private debris: DebrisPiece[] = [];
  private particles: ParticleDot[] = [];
  private particlePool: Phaser.GameObjects.Image[] = [];
  private debrisPool: Phaser.GameObjects.Image[] = [];
  private flashSprites: Phaser.GameObjects.Image[] = [];
  private fgBeacons: ForegroundBeacon[] = [];
  private fgVents: ForegroundVent[] = [];
  private fgSparkNodes: ForegroundSparkNode[] = [];
  private fgAmbientTime = 0;
  private fgDustTimer = 0;
  private lastFgAmbientRev = -1;

  // Performance caches & sleep tracking
  private worldStructureRevision = 0;
  private lastBarrierPhysRev = -1;
  private lastPropsPhysRev = -1;
  private lastBarrelsPhysRev = -1;
  private lastFlaresPhysRev = -1;
  private lastMetalAabbRev = -1;
  private metalAabbBuf = new Float32Array(256);
  private metalAabbCount = 0;
  private metalMinY = Infinity;
  private metalMaxY = -Infinity;
  private lastAcidAudioShouldPlay: boolean | null = null;
  private tankPhysCacheMap = new WeakMap<TankState, { x: number; y: number; rev: number; targetSlope: number }>();
  private tankPhysCache: Record<'player' | 'enemy', { x: number; y: number; rev: number; targetSlope: number }> = {
    player: { x: NaN, y: NaN, rev: -1, targetSlope: 0 },
    enemy: { x: NaN, y: NaN, rev: -1, targetSlope: 0 },
  };
  private exposureCache: Record<
    'player' | 'enemy',
    { x: number; y: number; rev: number; wind: number; exposed: boolean }
  > = {
    player: { x: NaN, y: NaN, rev: -1, wind: NaN, exposed: false },
    enemy: { x: NaN, y: NaN, rev: -1, wind: NaN, exposed: false },
  };
  private propItemsScratch: Array<
    | { kind: 'support'; obj: SupportBlock }
    | { kind: 'container'; obj: ContainerBlock }
    | { kind: 'armored'; obj: ArmoredBlockEntity }
  > = [];
  private lastAimStaticKey = '';
  private readonly aimPtsX = new Float32Array(64);
  private readonly aimPtsY = new Float32Array(64);
  private readonly aimBoreX = new Float32Array(64);
  private readonly aimBoreY = new Float32Array(64);
  private readonly windStateScratch: WindState = { accel: 0, speedMph: 0, direction: 'calm' };
  private readonly weatherStateScratch: WeatherState = {
    type: 'clear',
    acidRainActive: false,
    acidRainRoundsLeft: 0,
    acidRainMaxRounds: ACID_RAIN_MAX_ROUNDS,
    playerExposed: false,
    enemyExposed: false,
    activeExposureWarning: false,
    exposureBadgeVisible: false,
    exposureBadgeTimeLeft: 0,
    playerHighlightAlpha: 0,
    enemyHighlightAlpha: 0,
  };
  private readonly peekStateScratch: { visible: boolean; side: 'left' | 'right'; active: boolean } = {
    visible: false,
    side: 'right',
    active: false,
  };
  private readonly acidVelScratch = { vx: 0, vy: ACID_RAIN_FALL_VY };
  private readonly nightRenderParamsScratch: {
    screen: ScreenState;
    gameMode: GameMode;
    phase: TurnPhase;
    activePlayer: 'player' | 'enemy';
    player: TankState;
    enemy: TankState;
    projectiles: ProjectileState[];
    flares: BurnFlare[];
    acidRainActive: boolean;
  } = {
    screen: 'title',
    gameMode: '1p',
    phase: 'title',
    activePlayer: 'player',
    player: null as unknown as TankState,
    enemy: null as unknown as TankState,
    projectiles: [],
    flares: [],
    acidRainActive: false,
  };

  private isCharging = false;
  private chargePower01 = 0;
  private chargeDir: 1 | -1 = 1;
  private pointerFiring = false;
  private spaceWasDown = false;
  private waitForFireRelease = false;
  private pendingSectorCallout = false;
  private splitClickQueued = false;
  private angleAdjustQueue = 0;
  private hudMoveDir: -1 | 0 | 1 = 0;
  private hudAimDir: -1 | 0 | 1 = 0;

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
  private peekHeld = false;
  private peekAutoTimer = 0;
  private peekSide: 'left' | 'right' = 'right';

  private stats: MatchStats = {
    mode: '1p',
    nightMode: false,
    turns: 1,
    playerShots: 0,
    playerDirectHits: 0,
    playerDamageDealt: 0,
    p2Shots: 0,
    p2DirectHits: 0,
    p2DamageDealt: 0,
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
  private enterKeyHandler?: (ev?: KeyboardEvent) => void;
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
    this.activePlayer = 'player';
    this.selectedWeapon = 'he';
    this.p1SelectedWeapon = 'he';
    this.p2SelectedWeapon = 'he';
    this.p1LastShotPower = null;
    this.p2LastShotPower = null;
    this.aiSelectedWeapon = 'he';
    this.turnNumber = 1;
    this.turnTimeLeft = TURN_TIME_LIMIT;
    this.paused = false;
    this.windAccel = 0;
    this.dustTimer = 0;
    this.windStreakTimer = 0;
    this.barrierBreachAnnounced = false;
    this.acidRainRoundsLeft = 0;
    this.acidRainCooldown = 0;
    this.acidRainAppliedThisTurn = false;
    this.pendingAcidRainTarget = null;
    this.acidRainPanTimer = 0;
    this.acidRainDrops = [];
    this.acidRainDropsVisible = false;
    this.acidRainWasActive = false;
    this.acidRainTintAlpha = 0;
    this.acidTankSizzleTimer = 0;
    this.acidExposurePulseTime = 0;
    this.wasActiveTankExposed = false;
    this.acidExposureBadgeTimer = 0;
    this.hitStopFrames = 0;
    this.hitStopPausedAnims = false;
    this.dirShakeTimer = 0;
    this.dirShakeDuration = 0.22;
    this.dirShakeDirX = 0;
    this.dirShakeDirY = 0;
    this.dirShakeAmp = 0;
    this.dirShakeFreq = 5.5;
    this.dirShakeCross = 0.24;
    this.lastCamShakeX = 0;
    this.lastCamShakeY = 0;
    this.lastImpactKind = 'none';
    this.impactFlashTotal = 0;
    this.finalBlast = null;
    this.destroyedTankIds.clear();
    this.destroyedTanks.clear();
    this.campaignEnemies = [];
    this.campaignEnemyVis = [];
    this.activeEnemyIndex = 0;
    this.campaignTerritoryX = CAMPAIGN_M0_TERRITORY_X;
    this.campaignTerritoryEntered = false;
    this.campaignObjectiveX = CAMPAIGN_M0_OBJECTIVE_X;
    this.campaignObjectiveRadius = CAMPAIGN_M0_OBJECTIVE_RADIUS;
    this.campaignObjectiveReached = false;
    this.campaignBeaconPulse = 0;
    this.campaignEnemyEvalInfo = [];
    this.campaignPrecomputedShot = null;
    this.lastTurnWasEnemy = false;
    this.tankPhysCacheMap = new WeakMap();
    this.isCharging = false;
    this.chargePower01 = 0;
    this.chargeDir = 1;
    this.pointerFiring = false;
    this.spaceWasDown = false;
    this.waitForFireRelease = false;
    this.pendingSectorCallout = false;
    this.splitClickQueued = false;
    this.angleAdjustQueue = 0;
    this.hudMoveDir = 0;
    this.hudAimDir = 0;
    this.peekHeld = false;
    this.peekAutoTimer = 0;
    this.peekSide = 'right';
    this.projectiles = [];
    this.flares = [];
    this.nextFlareId = 1;
    this.barrels = [];
    this.supports = [];
    this.containers = [];
    this.armoredBlocks = [];
    this.barrierSegments = [];
    this.debris = [];
    this.particles = [];
    this.particlePool = [];
    this.debrisPool = [];
    this.flashSprites = [];
    this.fgBeacons = [];
    this.fgVents = [];
    this.fgSparkNodes = [];
    this.fgAmbientTime = 0;
    this.fgDustTimer = 0;
    this.lastFgAmbientRev = -1;
    this.worldStructureRevision = 0;
    this.lastBarrierPhysRev = -1;
    this.lastPropsPhysRev = -1;
    this.lastBarrelsPhysRev = -1;
    this.lastFlaresPhysRev = -1;
    this.lastMetalAabbRev = -1;
    this.metalAabbCount = 0;
    this.lastAcidAudioShouldPlay = null;
    this.lastBadgePointerDx = NaN;
    this.tankPhysCache.player.rev = -1;
    this.tankPhysCache.enemy.rev = -1;
    this.exposureCache.player.rev = -1;
    this.exposureCache.enemy.rev = -1;
    this.lastAimStaticKey = '';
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
      mode: this.gameMode,
      nightMode: this.nightMode,
      turns: 1,
      playerShots: 0,
      playerDirectHits: 0,
      playerDamageDealt: 0,
      p2Shots: 0,
      p2DirectHits: 0,
      p2DamageDealt: 0,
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
    this.load.image('bastion-hull', 'assets/sprites/bastion_tank_hull.png');
    this.load.image('viper-hull', 'assets/sprites/viper_tank_hull.png');
    this.load.image('poster-tank-left', 'assets/sprites/poster_tank_left.png');
    this.load.image('poster-tank-right', 'assets/sprites/poster_tank_right.png');
    this.load.image('gun-barrel', 'assets/sprites/gun_barrel.png');
    this.load.image('steel-barrel', 'assets/sprites/steel_barrel.png');
    this.load.image('cannon-shell', 'assets/sprites/cannon_shell.png');
    this.load.image('shell-he', 'assets/sprites/shell_he.png');
    this.load.image('shell-scatter', 'assets/sprites/shell_scatter.png');
    this.load.image('shell-ap', 'assets/sprites/shell_ap.png');
    this.load.image('shell-acid', 'assets/sprites/shell_acid.png');
    this.load.image('shell-flare', 'assets/sprites/shell_flare.png');
    this.load.image('center-barrier', 'assets/sprites/center_barrier.png');
    this.load.image('tower-gantry', 'assets/sprites/tower_gantry.png');
    this.load.image('tower-smokestack', 'assets/sprites/tower_smokestack.png');
    this.load.image('tunnel-overpass', 'assets/sprites/tunnel_overpass.png');
    this.load.image('tunnel-interior', 'assets/sprites/tunnel_interior.png');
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
    this.load.audio('acid_rain_loop', 'assets/audio/acid_rain_loop.wav');
    this.load.audio('acid_sizzle_metal', 'assets/audio/acid_sizzle_metal.wav');
    this.load.audio('acid_sizzle_tank', 'assets/audio/acid_sizzle_tank.wav');
    this.load.audio('acid_damage_sizzle', 'assets/audio/acid_damage_sizzle.wav');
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
    this.lighting = new NightLightingSystem(this);

    // Clamp vertical wrap on background textures so bottom rows never bleed into top sky rows
    this.clampTextureVerticalWrap('scrapyard-bg');
    this.clampTextureVerticalWrap('scrapyard-mid');

    // Background layers (camera backgroundColor matches top sky row seamlessly)
    this.cameras.main.setBackgroundColor(this.nightMode ? 0x141921 : 0x726c5f);

    this.bgFar = [
      this.add
        .image(-1024, 390, 'scrapyard-bg')
        .setOrigin(0, 0.5)
        .setScale(1, 1.14)
        .setScrollFactor(0.16, 0.22)
        .setDepth(1),
      this.add
        .image(1024, 390, 'scrapyard-bg')
        .setOrigin(0, 0.5)
        .setScale(1, 1.14)
        .setScrollFactor(0.16, 0.22)
        .setDepth(1),
    ];

    // Second background layer (gears, cranes, lattice towers) — slightly closer and 100% opaque with baked atmospheric haze
    const midScale = 0.68;
    const midW = Math.round(2048 * midScale);
    const midH = Math.round(1024 * midScale);
    this.bgMid = [-midW, 0, midW, midW * 2].map((mx) =>
      this.add
        .image(mx, 568, 'scrapyard-mid')
        .setOrigin(0, 0.5)
        .setDisplaySize(midW, midH)
        .setScrollFactor(0.31, 0.26)
        .setAlpha(1)
        .setDepth(2),
    );

    // Atmospheric haze sits in front of bgMid so the 300m-distant midground separates cleanly from the battlefield
    this.bgHaze = this.add
      .image(0, 0, 'atmo-haze')
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(2.2);

    this.acidSkyTint = this.add
      .rectangle(0, 0, 1280, 720, 0x3b6e18, 0)
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(2.5)
      .setVisible(false);

    this.finalFlashOverlay = this.add
      .rectangle(0, 0, 1280, 720, 0xfff4d6, 0)
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(85)
      .setVisible(false);

    this.acidExposureBadgeBg = this.add.graphics();
    const badgeDpr = Math.min(window.devicePixelRatio || 1, 3) * 1.5;
    this.acidExposureBadgeText = this.add
      .text(10, 0, 'EXPOSED TO ACID', {
        fontFamily: '"ChakraPetch", sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#c8ff6e',
        resolution: badgeDpr,
      })
      .setOrigin(0.5, 0.5)
      .setShadow(0, 1, 'rgba(0,0,0,0.9)', 2);
    this.acidExposureBadge = this.add
      .container(0, 0, [this.acidExposureBadgeBg, this.acidExposureBadgeText])
      .setDepth(58)
      .setVisible(false);
    this.trajectoryGfx = this.add.graphics().setDepth(56);
    this.chargeRing = this.add.image(0, 0, 'spark-dot-white').setDepth(55).setVisible(false);

    // Setup match battlefield (visible behind Title overlay)
    this.setupBattlefield();

    // Setup HUD
    this.hud = new GameHud(
      this,
      {
        onStartGame: () => this.startGame(),
        onPlayAgain: () => this.restartMatch(),
        onSelectMode: (mode) => this.setMode(mode),
        onSelectNightMode: (nightMode) => {
          if (this.isCampaignMode()) return;
          this.setNightMode(nightMode);
        },
        onSelectDifficulty: (diff) => {
          if (this.isCampaignMode()) return;
          this.setDifficulty(diff);
        },
        onCustomizationChanged: (custom) => {
          this.customizationTouched = true;
          this.customization = { ...custom, p2: { ...custom.p2 } };
          this.audio.unlockAndStartAmbience();
          this.audio.playSfx('turret_click', 0.38, 1.12);
          this.rebuildCustomPlayerTextures();
          void saveCustomization(this.customization);
        },
        onConfirmHandoff: () => this.confirmTurnHandoff(),
        onSelectWeapon: (weapon) => this.selectPlayerWeapon(weapon),
        onToggleMute: () => {
          const muted = this.audio.toggleMute();
          if (!muted) {
            this.audio.unlockAndStartAmbience();
            this.syncAcidRainAudio();
          }
          this.syncHud();
          return muted;
        },
        onToggleBgmMute: () => {
          this.audio.unlockAndStartAmbience();
          const bgmMuted = this.audio.toggleBgmMute();
          this.audio.playSfx('turret_click', 0.4, bgmMuted ? 0.85 : 1.1);
          this.syncHud();
          return bgmMuted;
        },
        onSetBgmVolume: (volume01: number, commit: boolean) => {
          this.audioSettingsTouched = true;
          this.audio.unlockAndStartAmbience();
          if (volume01 > 0 && this.audio.isBgmMuted()) {
            this.audio.setBgmMuted(false);
          }
          this.audio.setBgmVolume(volume01);
          if (commit) {
            void saveAudioSettings({
              bgmVolume: this.audio.getBgmVolume(),
              sfxVolume: this.audio.getSfxVolume(),
            });
          }
          this.syncHud();
        },
        onSetSfxVolume: (volume01: number, commit: boolean) => {
          this.audioSettingsTouched = true;
          this.audio.unlockAndStartAmbience();
          if (volume01 > 0 && this.audio.isMuted()) {
            this.audio.setMuted(false);
            this.syncAcidRainAudio();
          }
          this.audio.setSfxVolume(volume01);
          if (commit) {
            if (volume01 > 0) {
              this.audio.playSfx('turret_click', 0.45, 1.05);
            }
            void saveAudioSettings({
              bgmVolume: this.audio.getBgmVolume(),
              sfxVolume: this.audio.getSfxVolume(),
            });
          }
          this.syncHud();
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
          this.returnToMenu();
          this.audio.unlockAndStartAmbience();
          this.audio.playSfx('turret_click', 0.4, 0.9);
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
        onMoveInput: (dir: -1 | 0 | 1) => {
          if (dir !== 0) this.audio.unlockAndStartAmbience();
          this.hudMoveDir = dir;
        },
        onAimInput: (dir: -1 | 0 | 1) => {
          if (dir !== 0) this.audio.unlockAndStartAmbience();
          this.hudAimDir = dir;
        },
        onSplitTap: () => {
          if (!this.paused && this.screen === 'playing' && this.phase === 'player_projectile') {
            this.splitClickQueued = true;
          }
        },
        onPeekStart: () => {
          if (!this.paused && this.screen === 'playing' && this.phase === 'player_aim' && !this.isCharging) {
            this.audio.unlockAndStartAmbience();
            if (this.peekAutoTimer > 0 && !this.peekHeld) {
              // Second click during timed peek returns camera immediately
              this.peekAutoTimer = 0;
              this.audio.playSfx('turret_click', 0.22, 0.92);
            } else {
              this.peekHeld = true;
              this.peekAutoTimer = 0;
              this.audio.playSfx('turret_click', 0.25, 1.15);
            }
          }
        },
        onPeekEnd: (wasQuickTap: boolean) => {
          if (this.peekHeld) {
            this.peekHeld = false;
            if (wasQuickTap && !this.paused && this.screen === 'playing' && this.phase === 'player_aim' && !this.isCharging) {
              this.peekAutoTimer = 1.8;
            } else {
              this.peekAutoTimer = 0;
            }
          }
        },
      },
      this.difficulty,
      this.gameMode,
      this.nightMode,
    );
    this.hud.setMapName(this.terrain.getMapName());

    // Hydrate persisted BGM & SFX volume settings without blocking boot
    void loadAudioSettings().then((settings) => {
      if (this.audioSettingsTouched || !this.audio) return;
      this.audio.setBgmVolume(settings.bgmVolume);
      this.audio.setSfxVolume(settings.sfxVolume);
      if (this.hud) {
        this.syncHud();
      }
    });

    // Build initial P1 & P2 custom textures immediately so 2P Local uses P2's default chassis (Bastion)
    this.rebuildCustomPlayerTextures();

    // Hydrate persisted tank customization & secret unlock state without blocking boot
    void loadCustomization().then((saved) => {
      if (this.customizationTouched || !this.hud) return;
      this.customization = { ...saved, p2: { ...saved.p2 } };
      this.rebuildCustomPlayerTextures();
      this.hud.setCustomization(this.customization, false);
    });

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

    this.enterKeyHandler = (ev?: KeyboardEvent) => {
      if (ev?.repeat) return;
      if (this.screen === 'title') {
        if (this.hud?.isCustomizationOpen()) return;
        this.startGame();
      } else if (this.screen === 'playing' && this.phase === 'turn_handoff' && !this.paused) {
        this.confirmTurnHandoff();
      } else if (this.screen === 'gameover') {
        this.restartMatch();
      }
    };
    kb.on('keydown-ENTER', this.enterKeyHandler);

    this.diffKeyHandler = (ev: KeyboardEvent) => {
      if (!ev.repeat && this.screen === 'title' && this.hud?.isCustomizationOpen()) {
        if (ev.key === 'Escape') {
          this.hud.closeCustomization();
          this.audio.playSfx('turret_click', 0.35, 0.92);
        }
        return;
      }
      if (!ev.repeat && this.screen === 'playing' && (ev.key === 'Escape' || ev.key === 'p' || ev.key === 'P')) {
        this.togglePause();
        return;
      }
      if (this.paused) return;
      if (this.screen === 'playing' && this.phase === 'turn_handoff') {
        if (!ev.repeat && (ev.code === 'Space' || ev.key === ' ')) {
          ev.preventDefault();
          this.confirmTurnHandoff();
        }
        return;
      }
      if (this.screen === 'title') {
        if (!ev.repeat && !this.isCampaignMode() && (ev.key === 'n' || ev.key === 'N')) {
          this.setNightMode(!this.nightMode);
          return;
        }
        if (this.gameMode === '1p') {
          if (ev.key === '1') this.setDifficulty('recruit');
          else if (ev.key === '2') this.setDifficulty('veteran');
          else if (ev.key === '3') this.setDifficulty('ace');
        }
      } else if (this.screen === 'playing' && this.phase === 'player_aim' && !this.isCharging) {
        if (ev.key === '1') this.selectPlayerWeapon('he');
        else if (ev.key === '2') this.selectPlayerWeapon('scatter');
        else if (ev.key === '3') this.selectPlayerWeapon('ap');
        else if (ev.key === '4') this.selectPlayerWeapon('acid');
        else if (ev.key === '5' && this.nightMode) this.selectPlayerWeapon('flare');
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

    this.cameras.main.setBounds(0, -480, this.getWorldWidth(), WORLD_H + 480);
    this.updateCameraScale(this.scale.width, this.scale.height);
    this.cameras.main.setZoom(this.screen === 'title' ? this.baseZoom * 0.62 : this.baseZoom);
    this.camTargetX = this.getWorldWidth() * 0.5;
    this.camTargetY = 560;
    this.cameras.main.centerOn(this.camTargetX, this.camTargetY);

    this.resizeHandler = (size: Phaser.Structs.Size) => {
      const prevBaseZoom = this.baseZoom;
      this.updateCameraScale(size.width, size.height);
      if (prevBaseZoom > 0 && this.baseZoom > 0 && this.cameras?.main) {
        this.cameras.main.setZoom(this.cameras.main.zoom * (this.baseZoom / prevBaseZoom));
      }
      const dpr = this.getRenderDpr();
      this.hud.layout(size.width / dpr, size.height / dpr);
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
      this.lighting?.destroy();
      this.hud?.destroy();
      setTouchControls(false);
      this.audio.destroy();
    });

    setTouchControls(false);
    this.syncHud();
  }

  private getActiveHumanTank(): TankState {
    return this.activePlayer === 'player' ? this.player : this.enemy;
  }

  private getActiveHumanWeapon(): ShellType {
    return this.activePlayer === 'player' ? this.p1SelectedWeapon : this.p2SelectedWeapon;
  }

  private setActiveHumanWeapon(weapon: ShellType): void {
    if (this.activePlayer === 'player') {
      this.p1SelectedWeapon = weapon;
    } else {
      this.p2SelectedWeapon = weapon;
    }
    this.selectedWeapon = weapon;
  }

  private selectPlayerWeapon(weapon: ShellType): void {
    if (this.paused || this.phase !== 'player_aim' || this.isCharging) return;
    if (weapon === 'flare' && !this.nightMode) return;
    if (this.getActiveHumanWeapon() === weapon) return;
    this.setActiveHumanWeapon(weapon);
    this.hud.setWeapon(weapon, false);
    this.audio.unlockAndStartAmbience();
    this.audio.playSfx(
      'turret_click',
      0.45,
      weapon === 'flare' ? 1.28 : weapon === 'ap' ? 1.2 : weapon === 'acid' ? 1.12 : weapon === 'scatter' ? 1.05 : 0.9,
    );
  }

  private getWorldWidth(): number {
    return this.terrain?.getWorldWidth() ?? WORLD_W;
  }

  private isCampaignMode(): boolean {
    return this.gameMode === 'campaign';
  }

  private getCurrentCampaignMission(): CampaignMissionConfig {
    return CAMPAIGN_MISSIONS[this.currentCampaignMissionId] ?? CAMPAIGN_MISSIONS[0];
  }

  private isTurnTimerDisabled(): boolean {
    return this.isCampaignMode() && this.getCurrentCampaignMission().noTurnTimer;
  }

  private getTankVisual(tank: TankState): TankVisual | undefined {
    if (tank === this.player) return this.playerVis;
    const idx = this.campaignEnemies.indexOf(tank);
    if (idx !== -1 && this.campaignEnemyVis[idx]) return this.campaignEnemyVis[idx];
    return this.enemyVis;
  }

  private getNearestAliveEnemy(): { tank: TankState; vis: TankVisual; index: number } | null {
    let bestIdx = -1;
    let bestDist = Infinity;
    for (let i = 0; i < this.campaignEnemies.length; i++) {
      const e = this.campaignEnemies[i];
      if (e.hp <= 0) continue;
      const d = Math.abs(e.x - this.player.x);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    if (bestIdx === -1) return null;
    return { tank: this.campaignEnemies[bestIdx], vis: this.campaignEnemyVis[bestIdx], index: bestIdx };
  }

  private getCampaignTutorialHint(): TutorialHintState | null {
    if (
      !this.isCampaignMode() ||
      this.currentCampaignMissionId !== 0 ||
      this.screen !== 'playing' ||
      this.campaignTerritoryEntered ||
      this.campaignObjectiveReached
    ) {
      return null;
    }

    const px = this.player.x;
    const weapon = this.selectedWeapon;

    // Station 1: Steep Dirt Barricade (x = 460)
    if (px < CAMPAIGN_M0_DIRT_STEP_X + 24) {
      if (weapon === 'acid') {
        return {
          id: 'dirt_acid_warn',
          tag: 'TUTORIAL 1/4  •  DIRT BARRICADE',
          text: 'Acid [4] barely dents dirt! Switch to Explosive [1] or Scatter [2] to blast a climbable ramp.',
          accent: 'acid',
        };
      }
      if (weapon === 'ap') {
        return {
          id: 'dirt_ap_tip',
          tag: 'TUTORIAL 1/4  •  DIRT BARRICADE',
          text: 'Piercing [3] bores narrow holes. Use Explosive [1] or Scatter [2] to carve a wide ramp.',
          accent: 'cyan',
        };
      }
      return {
        id: 'dirt_step',
        tag: 'TUTORIAL 1/4  •  DIRT BARRICADE',
        text: 'Too steep to drive over! Blast the dirt step with Explosive [1] or Scatter [2] to climb through.',
        accent: 'amber',
      };
    }

    // Station 2: Collapsible Support + Container (x = 890)
    if (px < CAMPAIGN_M0_SUPPORT_X + 70) {
      let supportAlive = false;
      for (let i = 0; i < this.supports.length; i++) {
        const s = this.supports[i];
        if (s.hp > 0 && Math.abs(s.x - CAMPAIGN_M0_SUPPORT_X) < 110) {
          supportAlive = true;
          break;
        }
      }
      if (supportAlive) {
        return {
          id: 'support_intact',
          tag: 'TUTORIAL 2/4  •  COLLAPSIBLE SUPPORT',
          text: 'Shoot the trestle support underneath — destroying it drops the heavy container above.',
          accent: 'amber',
        };
      }

      let containerAlive = false;
      for (let i = 0; i < this.containers.length; i++) {
        const c = this.containers[i];
        if (c.hp > 0 && Math.abs(c.x - CAMPAIGN_M0_SUPPORT_X) < 110) {
          containerAlive = true;
          break;
        }
      }
      if (containerAlive) {
        return {
          id: 'container_dropped',
          tag: 'TUTORIAL 2/4  •  CONTAINER DROPPED',
          text: 'Support collapsed & container dropped! Clear it with Explosive [1] or Piercing [3].',
          accent: 'amber',
        };
      }
    }

    // Station 3: Steel Ricochet Barrel (x = 1220)
    if (px < CAMPAIGN_M0_BARREL_X + 65) {
      let barrelAlive = false;
      for (let i = 0; i < this.barrels.length; i++) {
        const b = this.barrels[i];
        if (Math.abs(b.x - CAMPAIGN_M0_BARREL_X) < 120) {
          barrelAlive = true;
          break;
        }
      }
      if (barrelAlive) {
        if (weapon === 'acid') {
          return {
            id: 'barrel_acid_ready',
            tag: 'TUTORIAL 3/4  •  STEEL BARREL',
            text: 'Acid [4] armed! Fire at the steel barrel to melt it cleanly out of your path.',
            accent: 'acid',
          };
        }
        return {
          id: 'barrel_ricochet',
          tag: 'TUTORIAL 3/4  •  STEEL BARREL',
          text: 'Standard shells ricochet off steel barrels! Switch to Acid [4] to melt it cleanly.',
          accent: 'acid',
        };
      }
    }

    // Station 4: Armored Shield (x = 1520) & Outer Perimeter Wall (x = 1620)
    let armorIntact = false;
    for (let i = 0; i < this.armoredBlocks.length; i++) {
      const ab = this.armoredBlocks[i];
      if (ab.hp > 0 && Math.abs(ab.x - CAMPAIGN_M0_ARMOR_X) < 130) {
        armorIntact = true;
        break;
      }
    }
    const wallIntact = this.terrain.getBarrierIntegrityPct(this.barrierSegments) > 0;
    if (armorIntact || wallIntact) {
      if (weapon === 'ap') {
        return {
          id: 'armor_ap_ready',
          tag: 'TUTORIAL 4/4  •  ARMORED WALL',
          text: 'Piercing [3] armed! Punch cleanly through the armored shield and outer perimeter wall.',
          accent: 'cyan',
        };
      }
      return {
        id: 'armor_switch',
        tag: 'TUTORIAL 4/4  •  ARMORED WALL',
        text: 'Heavy armor resists regular blasts. Switch to Piercing [3] to punch through the shield & wall.',
        accent: 'cyan',
      };
    }

    return {
      id: 'breach_ready',
      tag: 'PERIMETER BREACHED',
      text: 'Path clear! Drive past the red marker to enter Enemy Territory — defenders activate on entry.',
      accent: 'alert',
    };
  }

  private getCampaignHudState(): CampaignHudState | null {
    if (!this.isCampaignMode()) return null;
    const mission = this.getCurrentCampaignMission();
    const total = this.campaignEnemies.length;
    let alive = 0;
    for (let i = 0; i < total; i++) {
      if (this.campaignEnemies[i].hp > 0) alive++;
    }
    let objectiveText: string;
    if (this.campaignObjectiveReached) {
      objectiveText = 'EXTRACTION ZONE REACHED — MISSION COMPLETE';
    } else if (!this.campaignTerritoryEntered) {
      const wallIntact = this.terrain.getBarrierIntegrityPct(this.barrierSegments) > 0;
      objectiveText = wallIntact
        ? 'BREACH THE PERIMETER WALL & ENTER ENEMY TERRITORY'
        : 'WALL BREACHED — ADVANCE INTO ENEMY TERRITORY';
    } else {
      const distM = Math.max(0, Math.round((this.campaignObjectiveX - this.player.x) / 10));
      objectiveText =
        alive > 0
          ? `REACH EXTRACTION ZONE (${distM}m)  •  ${alive} DEFENDER${alive > 1 ? 'S' : ''} ACTIVE`
          : `ALL DEFENDERS CLEARED — REACH EXTRACTION ZONE (${distM}m)`;
    }
    return {
      active: true,
      missionId: mission.missionId,
      missionTitle: mission.title,
      objectiveText,
      territoryEntered: this.campaignTerritoryEntered,
      objectiveReached: this.campaignObjectiveReached,
      enemiesAlive: alive,
      enemiesTotal: total,
      noTurnTimer: mission.noTurnTimer,
      noAcidRain: mission.noAcidRain,
      tutorialHint: this.getCampaignTutorialHint(),
    };
  }

  private getCampaignDebugState(): CampaignDebugState | null {
    if (!this.isCampaignMode()) return null;
    const mission = this.getCurrentCampaignMission();
    let alive = 0;
    const enemies = this.campaignEnemies.map((e, idx) => {
      const isAlive = e.hp > 0;
      if (isAlive) alive++;
      const evalInfo = this.campaignEnemyEvalInfo[idx] ?? { canSee: false, reason: 'STANDBY' };
      return {
        name: e.name,
        x: Math.round(e.x),
        y: Math.round(e.y),
        hp: Math.ceil(e.hp),
        alive: isAlive,
        canSeePlayer: evalInfo.canSee,
        skipReason: evalInfo.reason,
      };
    });
    return {
      missionId: mission.missionId,
      missionTitle: mission.title,
      isNight: mission.isNight,
      difficulty: mission.difficulty,
      worldWidth: this.getWorldWidth(),
      territoryX: this.campaignTerritoryX,
      territoryEntered: this.campaignTerritoryEntered,
      objectiveX: this.campaignObjectiveX,
      objectiveReached: this.campaignObjectiveReached,
      noTurnTimer: mission.noTurnTimer,
      noAcidRain: mission.noAcidRain,
      enemiesAlive: alive,
      enemiesTotal: this.campaignEnemies.length,
      enemies,
      tutorialHint: this.getCampaignTutorialHint(),
    };
  }

  private buildCampaignMarkers(): void {
    this.campaignMarkersGfx?.destroy(true);
    this.campaignMarkersGfx = undefined;
    this.campaignBeaconGfx = undefined;
    if (!this.isCampaignMode()) return;

    const container = this.add.container(0, 0).setDepth(18);
    this.w(container);
    this.campaignMarkersGfx = container;

    // 1. Enemy Territory boundary marker at x = campaignTerritoryX
    const terrX = this.campaignTerritoryX;
    const terrY = this.terrain.findSurfaceBelow(terrX, 300);
    const terrGfx = this.add.graphics();
    // Dashed vertical hazard line fading up
    for (let dy = 8; dy < 220; dy += 18) {
      const alpha = Phaser.Math.Clamp(0.65 * (1 - dy / 220), 0.08, 0.65);
      terrGfx.lineStyle(2, 0xe86442, alpha);
      terrGfx.beginPath();
      terrGfx.moveTo(terrX, terrY - dy);
      terrGfx.lineTo(terrX, terrY - dy - 9);
      terrGfx.strokePath();
    }
    // Steel post & caution signpost
    terrGfx.fillStyle(0x2a221c, 1);
    terrGfx.fillRect(terrX - 3, terrY - 96, 6, 98);
    terrGfx.fillStyle(0x1f1914, 0.94);
    terrGfx.lineStyle(2, 0xe86442, 0.95);
    terrGfx.fillRoundedRect(terrX - 74, terrY - 124, 148, 28, 4);
    terrGfx.strokeRoundedRect(terrX - 74, terrY - 124, 148, 28, 4);
    const terrLabel = this.add
      .text(terrX, terrY - 110, 'ENEMY TERRITORY ▶', {
        fontFamily: '"ChakraPetch", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ff9a7b',
      })
      .setOrigin(0.5, 0.5);

    // 2. Extraction / Objective Zone marker at x = campaignObjectiveX
    const objX = this.campaignObjectiveX;
    const objY = this.terrain.findSurfaceBelow(objX, 300);
    const objHalfW = this.campaignObjectiveRadius;
    const objGfx = this.add.graphics();
    // Industrial hazard pad stripes on the ground
    objGfx.fillStyle(0x1e2618, 0.92);
    objGfx.fillRect(objX - objHalfW, objY - 6, objHalfW * 2, 10);
    objGfx.lineStyle(2, 0x8ce84b, 0.92);
    objGfx.strokeRect(objX - objHalfW, objY - 6, objHalfW * 2, 10);
    // Corner beacon posts
    for (const side of [-1, 1]) {
      const px = objX + side * (objHalfW - 8);
      objGfx.fillStyle(0x2b241d, 1);
      objGfx.fillRect(px - 3, objY - 58, 6, 56);
      objGfx.fillStyle(0x9aff54, 1);
      objGfx.fillCircle(px, objY - 60, 5);
    }
    // Floating objective sign
    objGfx.fillStyle(0x172112, 0.94);
    objGfx.lineStyle(2, 0x8ce84b, 0.96);
    objGfx.fillRoundedRect(objX - 82, objY - 134, 164, 30, 5);
    objGfx.strokeRoundedRect(objX - 82, objY - 134, 164, 30, 5);
    const objLabel = this.add
      .text(objX, objY - 119, '★ EXTRACTION ZONE', {
        fontFamily: '"ChakraPetch", sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#b8ff7a',
      })
      .setOrigin(0.5, 0.5);

    this.campaignBeaconGfx = this.add.graphics();
    container.add([terrGfx, terrLabel, objGfx, this.campaignBeaconGfx, objLabel]);
    this.updateCampaignMarkers(0);
  }

  private updateCampaignMarkers(dt: number): void {
    if (!this.isCampaignMode() || !this.campaignBeaconGfx) return;
    this.campaignBeaconPulse += dt * 3.2;
    const pulse = 0.5 + 0.5 * Math.sin(this.campaignBeaconPulse);
    const objX = this.campaignObjectiveX;
    const objY = this.terrain.findSurfaceBelow(objX, 300);
    const objHalfW = this.campaignObjectiveRadius;

    const g = this.campaignBeaconGfx;
    g.clear();
    // Soft upward light column
    g.fillStyle(0x8ce84b, 0.08 + pulse * 0.08);
    g.fillRect(objX - objHalfW + 10, objY - 102, (objHalfW - 10) * 2, 96);
    // Animated downward chevron indicator
    const chevY = objY - 82 + Math.sin(this.campaignBeaconPulse * 1.4) * 6;
    g.lineStyle(3, 0xb8ff7a, 0.65 + pulse * 0.35);
    g.beginPath();
    g.moveTo(objX - 16, chevY - 8);
    g.lineTo(objX, chevY + 6);
    g.lineTo(objX + 16, chevY - 8);
    g.strokePath();
  }

  private checkCampaignProgress(): void {
    if (!this.isCampaignMode() || this.screen !== 'playing' || this.player.hp <= 0) return;

    if (!this.campaignTerritoryEntered && this.player.x >= this.campaignTerritoryX) {
      this.campaignTerritoryEntered = true;
      this.audio.playSfx('turret_click', 0.6, 0.72);
      this.spawnCallout(this.player.x, this.player.y - 118, 'ENEMY TERRITORY BREACHED!', '#ff8c66');
    }

    if (
      !this.campaignObjectiveReached &&
      this.player.x >= this.campaignObjectiveX - this.campaignObjectiveRadius
    ) {
      this.campaignObjectiveReached = true;
      this.audio.setEngineMoving(false);
      this.spawnCallout(this.player.x, this.player.y - 118, 'EXTRACTION ZONE REACHED!', '#a9e667');
      this.triggerGameOver();
    }
  }

  /**
   * Campaign AI sightline, confinement, and self-harm evaluation for a defending enemy tank.
   * Enemy tanks cannot attack if:
   * - Player is too far away
   * - Enemy tank is confined (under ceiling without direct sightline)
   * - Player is hidden underground (under ceiling without direct sightline)
   *   (Players standing ABOVE ground on top of a short tunnel have open sky above them and CAN be attacked)
   * - No safe shot exists without self-harming the firing tank.
   */
  private evaluateCampaignEnemyCanAttack(
    enemyTank: TankState,
  ): {
    canFire: boolean;
    reason: string;
    shot?: { weapon: ShellType; angleDeg: number; power01: number; blocked: boolean };
  } {
    if (enemyTank.hp <= 0) {
      return { canFire: false, reason: 'DESTROYED' };
    }
    if (!this.campaignTerritoryEntered) {
      return { canFire: false, reason: 'OUTSIDE TERRITORY' };
    }

    const dx = this.player.x - enemyTank.x;
    const distX = Math.abs(dx);
    if (distX > CAMPAIGN_MAX_ENEMY_SIGHT_RANGE) {
      return { canFire: false, reason: 'TOO FAR' };
    }

    const facing: 1 | -1 = dx >= 0 ? 1 : -1;
    const directLos = this.terrain.hasDirectLineOfSight(
      enemyTank.x,
      enemyTank.y - 34,
      this.player.x,
      this.player.y - 26,
      this.containers,
      this.supports,
      this.armoredBlocks,
      this.barrierSegments,
    );

    // Enemy tank confined under ceiling/tunnel without clear direct sightline
    const enemyUnderRoof = this.terrain.isPointUnderSolidCeiling(enemyTank.x, enemyTank.y, 180);
    if (enemyUnderRoof && !directLos) {
      return { canFire: false, reason: 'CONFINED' };
    }

    // Player hidden underground / inside a tunnel without direct line of sight
    // Note: Standing above ground on top of a short tunnel returns isPointUnderSolidCeiling === false, so enemies CAN attack!
    const playerHiddenUnderground = this.terrain.isPointUnderSolidCeiling(this.player.x, this.player.y, 220);
    if (playerHiddenUnderground && !directLos) {
      return { canFire: false, reason: 'TARGET UNDERGROUND' };
    }

    // Compute a safe shot that avoids self-harm (will not detonate on nearby cover/ceiling)
    const safeShot = this.terrain.chooseSafeCampaignAiShot(
      enemyTank.x,
      enemyTank.y,
      this.player.x,
      this.player.y,
      facing,
      this.barrels,
      this.containers,
      this.turnNumber,
      this.difficulty,
      this.windAccel,
      this.supports,
      this.armoredBlocks,
      this.barrierSegments,
    );

    if (!safeShot.canFire) {
      return { canFire: false, reason: 'NO SAFE SHOT' };
    }

    return {
      canFire: true,
      reason: 'ENGAGING',
      shot: {
        weapon: safeShot.weapon,
        angleDeg: safeShot.angleDeg,
        power01: safeShot.power01,
        blocked: safeShot.blocked,
      },
    };
  }

  private beginNextCampaignEnemyTurn(startIndex: number): void {
    // Refresh sightline status for all campaign defenders and find the next one that can safely engage
    for (let i = startIndex; i < this.campaignEnemies.length; i++) {
      const e = this.campaignEnemies[i];
      const evalRes = this.evaluateCampaignEnemyCanAttack(e);
      this.campaignEnemyEvalInfo[i] = { canSee: evalRes.canFire, reason: evalRes.reason };
      if (evalRes.canFire && evalRes.shot) {
        e.facing = this.player.x >= e.x ? 1 : -1;
        this.activeEnemyIndex = i;
        this.enemy = e;
        this.enemyVis = this.campaignEnemyVis[i];
        this.campaignPrecomputedShot = evalRes.shot;
        this.lastTurnWasEnemy = true;
        this.beginAiTurn();
        return;
      }
    }

    // No remaining defenders can see/safely attack the player — return control to the player
    this.campaignPrecomputedShot = null;
    this.lastTurnWasEnemy = false;
    const nearest = this.getNearestAliveEnemy();
    if (nearest) {
      this.activeEnemyIndex = nearest.index;
      this.enemy = nearest.tank;
      this.enemyVis = nearest.vis;
    }
    this.beginHumanTurn('player', true);
  }

  private setMode(mode: GameMode): void {
    const prevMode = this.gameMode;
    this.gameMode = mode;
    this.stats.mode = mode;

    if (mode === 'campaign') {
      const mission = this.getCurrentCampaignMission();
      this.applyNightMode(mission.isNight, false);
      this.applyDifficulty(mission.difficulty);
    } else if (prevMode === 'campaign') {
      this.applyNightMode(this.skirmishNightMode, false);
      this.applyDifficulty(this.skirmishDifficulty);
    }

    if (!this.isAcidRainAllowed()) {
      this.acidRainRoundsLeft = 0;
      this.pendingAcidRainTarget = null;
    }

    if (this.screen === 'title' && prevMode !== mode && this.terrain) {
      const missionVariant = this.getCurrentCampaignMission().mapVariant;
      if (mode === 'campaign' && this.currentVariant !== missionVariant) {
        this.currentVariant = missionVariant;
        this.clearDynamicObjects();
        this.init();
        this.gameMode = mode;
        this.stats.mode = mode;
        this.setupBattlefield();
      } else if (mode !== 'campaign' && this.currentVariant === missionVariant) {
        this.currentVariant = this.pickRandomVariant();
        this.clearDynamicObjects();
        this.init();
        this.gameMode = mode;
        this.stats.mode = mode;
        this.setupBattlefield();
      }
    }

    this.applyRightTankAppearance();
    if (this.hud) {
      this.hud.setMode(mode);
      this.hud.setMapName(this.terrain.getMapName());
    }
    this.audio.unlockAndStartAmbience();
    this.audio.playSfx('turret_click', 0.4, mode === '2p' ? 1.08 : mode === 'campaign' ? 1.02 : 0.96);
  }

  private applyNightMode(nightMode: boolean, playSfx: boolean): void {
    this.nightMode = nightMode;
    this.stats.nightMode = nightMode;
    if (!nightMode) {
      if (this.p1SelectedWeapon === 'flare') this.p1SelectedWeapon = 'he';
      if (this.p2SelectedWeapon === 'flare') this.p2SelectedWeapon = 'he';
      if (this.selectedWeapon === 'flare') {
        this.selectedWeapon = 'he';
        this.hud?.setWeapon('he', false);
      }
    }
    this.lighting?.setEnabled(nightMode);
    this.applyNightBackdropPalette();
    const rainDepth = nightMode ? 53.5 : 42;
    for (let i = 0; i < this.acidRainDrops.length; i++) {
      const d = this.acidRainDrops[i];
      d.sprite.setDepth(rainDepth);
      d.sprite.setFrame(nightMode ? (d.bright ? 'night-bright' : 'night-dim') : d.bright ? 'day-bright' : 'day-dim');
    }
    if (this.hud) {
      this.hud.setNightMode(nightMode);
    }
    if (playSfx) {
      this.audio.unlockAndStartAmbience();
      this.audio.playSfx('turret_click', 0.4, nightMode ? 0.84 : 1.12);
    }
  }

  private setNightMode(nightMode: boolean): void {
    if (!this.isCampaignMode()) {
      this.skirmishNightMode = nightMode;
    }
    this.applyNightMode(nightMode, true);
  }

  private clampTextureVerticalWrap(key: string): void {
    if (!this.textures.exists(key)) return;
    const tex = this.textures.get(key);
    const glTex = tex?.source?.[0]?.glTexture;
    if (!glTex) return;
    const renderer = this.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer | undefined;
    const gl = renderer?.gl;
    if (!gl) return;
    glTex.wrapS = gl.CLAMP_TO_EDGE;
    glTex.wrapT = gl.CLAMP_TO_EDGE;
    if (glTex.webGLTexture) {
      gl.bindTexture(gl.TEXTURE_2D, glTex.webGLTexture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
  }

  private applyNightBackdropPalette(): void {
    if (!this.cameras?.main) return;
    if (this.nightMode) {
      // Exact match to scrapyard-bg top sky row (#726b5f) multiplied by tint 0x2d3a58
      this.cameras.main.setBackgroundColor(0x141921);
      for (const img of this.bgFar) img.setTint(0x2d3a58);
      for (const img of this.bgMid) {
        img.setTint(0x283550);
        img.setAlpha(1);
      }
      this.bgHaze?.setAlpha(0.12);
    } else {
      this.cameras.main.setBackgroundColor(0x726c5f);
      for (const img of this.bgFar) img.clearTint();
      for (const img of this.bgMid) {
        img.clearTint();
        img.setAlpha(1);
      }
      this.bgHaze?.setAlpha(0.38);
    }
    const beaconDepth = this.nightMode ? 53.15 : 14.5;
    for (let i = 0; i < this.fgBeacons.length; i++) {
      const b = this.fgBeacons[i];
      b.halo.setDepth(beaconDepth);
      b.core.setDepth(beaconDepth + 0.02);
    }
  }

  private spawnLightFailureSparks(x: number, y: number, _kind: 'tower' | 'tunnel'): void {
    this.spawnBurstParticles(x, y + 4, 8, (Math.random() - 0.5) * 40, 45, true);
    this.audio?.playSfx('ricochet', 0.22, 1.55 + Math.random() * 0.3);
  }

  private applyDifficulty(diff: AiDifficulty): void {
    this.difficulty = diff;
    this.stats.difficulty = diff;
    if (!this.isAcidRainAllowed()) {
      this.acidRainRoundsLeft = 0;
      this.pendingAcidRainTarget = null;
    }
    this.hud?.setDifficulty(diff);
  }

  private setDifficulty(diff: AiDifficulty): void {
    if (!this.isCampaignMode()) {
      this.skirmishDifficulty = diff;
    }
    this.applyDifficulty(diff);
    this.audio.unlockAndStartAmbience();
    this.audio.playSfx('turret_click', 0.4, 1.0);
    if (diff === 'ace' && this.screen === 'title' && !this.isCampaignMode()) {
      this.recordHardDifficultySelection();
    }
  }

  private recordHardDifficultySelection(): void {
    if (this.customization.unlocked) return;
    const now = Date.now();
    this.hardClickTimestamps.push(now);
    this.hardClickTimestamps = this.hardClickTimestamps.filter((ts) => now - ts <= 5000);
    if (this.hardClickTimestamps.length >= 7) {
      this.hardClickTimestamps = [];
      this.customizationTouched = true;
      this.customization = {
        ...this.customization,
        unlocked: true,
        p2: { ...this.customization.p2 },
      };
      void saveCustomization(this.customization);
      this.hud?.setCustomization(this.customization, true);
      this.audio?.playSfx('turret_click', 0.65, 1.48);
      this.time.delayedCall(90, () => {
        this.audio?.playSfx('turret_click', 0.55, 1.85);
      });
    }
  }

  private getCustomHeShellColor(owner: 'player' | 'enemy'): string | null {
    if (owner === 'player') {
      return this.customization.shellColor !== DEFAULT_CUSTOMIZATION.shellColor
        ? this.customization.shellColor
        : null;
    }
    if (owner === 'enemy' && this.gameMode === '2p') {
      return this.customization.p2.shellColor !== DEFAULT_CUSTOMIZATION.p2.shellColor
        ? this.customization.p2.shellColor
        : null;
    }
    return null;
  }

  private buildAcidTopTextureFromData(srcData: Uint8ClampedArray, outKey: string): void {
    let acidTex: Phaser.Textures.CanvasTexture | null = null;
    if (this.textures.exists(outKey)) {
      acidTex = this.textures.get(outKey) as Phaser.Textures.CanvasTexture;
    } else {
      acidTex = this.textures.createCanvas(outKey, 512, 256);
    }
    if (!acidTex || typeof acidTex.getContext !== 'function') return;

    const octx = acidTex.getContext();
    const outImg = octx.createImageData(512, 256);
    const out = outImg.data;
    for (let x = 0; x < 512; x++) {
      let topY = -1;
      for (let y = 0; y < 256; y++) {
        if (srcData[(y * 512 + x) * 4 + 3] > 110) {
          topY = y;
          break;
        }
      }
      if (topY === -1 || topY > 194) continue;
      for (let dy = -3; dy <= -1; dy++) {
        const py = topY + dy;
        if (py < 0) continue;
        const p = (py * 512 + x) * 4;
        const glowAlpha = dy === -1 ? 0.52 : dy === -2 ? 0.3 : 0.14;
        out[p] = 178;
        out[p + 1] = 255;
        out[p + 2] = 92;
        out[p + 3] = Math.round(glowAlpha * 255);
      }
      for (let dy = 0; dy <= 30; dy++) {
        const py = topY + dy;
        if (py >= 198) break;
        const p = (py * 512 + x) * 4;
        const srcA = srcData[p + 3];
        if (srcA < 90) continue;
        const rimAlpha = dy <= 5 ? 0.88 - dy * 0.04 : Math.max(0, 0.58 * (1 - (dy - 5) / 25));
        const finalA = Math.round(rimAlpha * (srcA / 255) * 255);
        if (finalA <= 0) continue;
        out[p] = dy <= 5 ? 190 : 136;
        out[p + 1] = 255;
        out[p + 2] = dy <= 5 ? 112 : 76;
        out[p + 3] = finalA;
      }
    }
    octx.putImageData(outImg, 0, 0);
    acidTex.refresh();
  }

  private rebuildCustomHeShellTexture(outKey: string, shellColor: string): void {
    if (!this.textures.exists('shell-he')) return;
    const shellImg = this.textures.get('shell-he').getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined;
    if (!shellImg) return;
    const sw = shellImg.width || 256;
    const sh = shellImg.height || 128;
    let shellTex: Phaser.Textures.CanvasTexture | null = null;
    if (this.textures.exists(outKey)) {
      shellTex = this.textures.get(outKey) as Phaser.Textures.CanvasTexture;
    } else {
      shellTex = this.textures.createCanvas(outKey, sw, sh);
    }
    if (shellTex && typeof shellTex.getContext === 'function') {
      renderCustomizedShellCanvas(shellTex.getContext(), shellImg, shellColor);
      shellTex.refresh();
    }
  }

  private applyRightTankAppearance(): void {
    if (!this.enemyVis) return;
    if (this.gameMode === '2p') {
      const p2Spec = TANK_MODEL_SPECS[this.customization.p2.tankModel];
      const hullKey = this.textures.exists('p2-hull-lit') ? 'p2-hull-lit' : 'enemy-hull-lit';
      const acidKey = this.textures.exists('p2-hull-acid-top') ? 'p2-hull-acid-top' : 'enemy-hull-acid-top';
      this.enemyVis.hull.setTexture(hullKey).setOrigin(0.5, p2Spec.hullOriginY);
      this.enemyVis.acidTopHighlight.setTexture(acidKey).setOrigin(0.5, p2Spec.hullOriginY);
      this.enemyVis.hitFlashHull.setTexture(hullKey).setOrigin(0.5, p2Spec.hullOriginY);
    } else {
      // 1P vs AI: AI always uses its untouched default Ironclad hull
      const aiHullKey = this.textures.exists('enemy-hull-lit') ? 'enemy-hull-lit' : 'enemy-hull';
      const aiAcidKey = this.textures.exists('enemy-hull-acid-top') ? 'enemy-hull-acid-top' : aiHullKey;
      this.enemyVis.hull.setTexture(aiHullKey).setOrigin(0.5, 252 / 256);
      this.enemyVis.acidTopHighlight.setTexture(aiAcidKey).setOrigin(0.5, 252 / 256);
      this.enemyVis.hitFlashHull.setTexture(aiHullKey).setOrigin(0.5, 252 / 256);
    }
    if (this.enemy) {
      this.syncTankVisuals(this.enemy, this.enemyVis);
    }
  }

  private rebuildCustomPlayerTextures(): void {
    const vanguardImg = this.textures.exists('player-hull')
      ? (this.textures.get('player-hull').getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined)
      : undefined;
    const ironcladImg = this.textures.exists('enemy-hull')
      ? (this.textures.get('enemy-hull').getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined)
      : undefined;
    const bastionImg = this.textures.exists('bastion-hull')
      ? (this.textures.get('bastion-hull').getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined)
      : undefined;
    const viperImg = this.textures.exists('viper-hull')
      ? (this.textures.get('viper-hull').getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined)
      : undefined;
    const sources = {
      vanguard: vanguardImg ?? null,
      ironclad: ironcladImg ?? null,
      bastion: bastionImg ?? null,
      viper: viperImg ?? null,
    };

    // 1. Rebuild Player 1 hull (player-hull-lit) & acid top highlight
    let litTex: Phaser.Textures.CanvasTexture | null = null;
    if (this.textures.exists('player-hull-lit')) {
      litTex = this.textures.get('player-hull-lit') as Phaser.Textures.CanvasTexture;
    } else {
      litTex = this.textures.createCanvas('player-hull-lit', 512, 256);
    }

    if (litTex && typeof litTex.getContext === 'function') {
      const ctx = litTex.getContext();
      renderCustomizedTankCanvas(ctx, this.customization, sources);
      const srcData = ctx.getImageData(0, 0, 512, 256).data;
      this.buildAcidTopTextureFromData(srcData, 'player-hull-acid-top');
      applyTurretRimLighting(ctx, this.customization.tankModel);
      litTex.refresh();
    }

    // 2. Rebuild Player 2 hull (p2-hull-lit, mirrored to face left) & acid top highlight (2P Local only)
    const p2Scratch = document.createElement('canvas');
    p2Scratch.width = 512;
    p2Scratch.height = 256;
    const p2Sctx = p2Scratch.getContext('2d');
    if (p2Sctx) {
      renderCustomizedTankCanvas(p2Sctx, this.customization.p2, sources);

      // Mirror pre-rim silhouette horizontally so p2-hull-acid-top faces left
      const p2MirrorPre = document.createElement('canvas');
      p2MirrorPre.width = 512;
      p2MirrorPre.height = 256;
      const pmCtx = p2MirrorPre.getContext('2d');
      if (pmCtx) {
        pmCtx.translate(512, 0);
        pmCtx.scale(-1, 1);
        pmCtx.drawImage(p2Scratch, 0, 0);
        this.buildAcidTopTextureFromData(pmCtx.getImageData(0, 0, 512, 256).data, 'p2-hull-acid-top');
      }

      applyTurretRimLighting(p2Sctx, this.customization.p2.tankModel);

      let p2LitTex: Phaser.Textures.CanvasTexture | null = null;
      if (this.textures.exists('p2-hull-lit')) {
        p2LitTex = this.textures.get('p2-hull-lit') as Phaser.Textures.CanvasTexture;
      } else {
        p2LitTex = this.textures.createCanvas('p2-hull-lit', 512, 256);
      }
      if (p2LitTex && typeof p2LitTex.getContext === 'function') {
        const p2Ctx = p2LitTex.getContext();
        p2Ctx.save();
        p2Ctx.clearRect(0, 0, 512, 256);
        p2Ctx.translate(512, 0);
        p2Ctx.scale(-1, 1);
        p2Ctx.drawImage(p2Scratch, 0, 0);
        p2Ctx.restore();
        p2LitTex.refresh();
      }
    }

    // 3. Rebuild P1 & P2 custom HE shell textures
    this.rebuildCustomHeShellTexture('shell-he-custom', this.customization.shellColor);
    this.rebuildCustomHeShellTexture('shell-he-custom-p2', this.customization.p2.shellColor);

    // 4. Update live Player 1 & Player 2 tank visuals + Night Battle shell spotlight tints
    const spec = TANK_MODEL_SPECS[this.customization.tankModel];
    if (this.playerVis) {
      this.playerVis.hull.setTexture('player-hull-lit').setOrigin(0.5, spec.hullOriginY);
      this.playerVis.acidTopHighlight.setTexture('player-hull-acid-top').setOrigin(0.5, spec.hullOriginY);
      this.playerVis.hitFlashHull.setTexture('player-hull-lit').setOrigin(0.5, spec.hullOriginY);
      if (this.player) {
        this.syncTankVisuals(this.player, this.playerVis);
      }
    }
    this.applyRightTankAppearance();
    this.lighting?.setPlayerHeShellColor(this.customization.shellColor);
    this.lighting?.setP2HeShellColor(this.customization.p2.shellColor);
  }

  private w<T extends Phaser.GameObjects.GameObject>(obj: T): T {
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

    if (!this.textures.exists('spark-dot-white')) {
      const c = this.textures.createCanvas('spark-dot-white', 16, 16)!;
      const ctx = c.getContext();
      const g = ctx.createRadialGradient(8, 8, 1, 8, 8, 7);
      g.addColorStop(0, 'rgba(255, 255, 255, 1)');
      g.addColorStop(0.45, 'rgba(255, 255, 255, 0.95)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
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

    if (!this.textures.exists('impact-flash-core')) {
      const c = this.textures.createCanvas('impact-flash-core', 128, 128)!;
      const ctx = c.getContext();
      const cx = 64;
      const cy = 64;

      // Subtle warm outer glow halo (tight and high-contrast, never muddy)
      const halo = ctx.createRadialGradient(cx, cy, 8, cx, cy, 56);
      halo.addColorStop(0, 'rgba(255, 252, 232, 0.96)');
      halo.addColorStop(0.35, 'rgba(255, 206, 86, 0.72)');
      halo.addColorStop(0.68, 'rgba(255, 148, 38, 0.24)');
      halo.addColorStop(1, 'rgba(255, 130, 20, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, 56, 0, Math.PI * 2);
      ctx.fill();

      // Crisp 2D vector 8-point starburst rays (4 long primary + 4 secondary tapered facets)
      const drawSpike = (angle: number, outerR: number, halfWidth: number, color: string) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, -halfWidth);
        ctx.lineTo(outerR, 0);
        ctx.lineTo(0, halfWidth);
        ctx.lineTo(-halfWidth * 0.4, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        drawSpike(a, 62, 6.5, 'rgba(255, 224, 122, 0.92)');
        drawSpike(a, 52, 3.6, 'rgba(255, 255, 248, 0.98)');
      }
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        drawSpike(a, 44, 4.8, 'rgba(255, 210, 98, 0.88)');
        drawSpike(a, 34, 2.5, 'rgba(255, 255, 245, 0.96)');
      }

      // High-contrast bright white core disc
      ctx.fillStyle = 'rgba(255, 255, 255, 1)';
      ctx.beginPath();
      ctx.arc(cx, cy, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 232, 146, 0.95)';
      ctx.lineWidth = 3;
      ctx.stroke();

      c.refresh();
    }

    if (!this.textures.exists('impact-shock-ring')) {
      const c = this.textures.createCanvas('impact-shock-ring', 160, 160)!;
      const ctx = c.getContext();
      const cx = 80;
      const cy = 80;

      // Crisp 2D vector concentric shockwave ring
      ctx.strokeStyle = 'rgba(255, 212, 102, 0.45)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx, cy, 67, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 252, 236, 0.96)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 71, 0, Math.PI * 2);
      ctx.stroke();

      c.refresh();
    }

    if (!this.textures.exists('impact-flash-core-white')) {
      const c = this.textures.createCanvas('impact-flash-core-white', 128, 128)!;
      const ctx = c.getContext();
      const cx = 64;
      const cy = 64;

      const halo = ctx.createRadialGradient(cx, cy, 8, cx, cy, 56);
      halo.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
      halo.addColorStop(0.35, 'rgba(255, 255, 255, 0.72)');
      halo.addColorStop(0.68, 'rgba(255, 255, 255, 0.24)');
      halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, 56, 0, Math.PI * 2);
      ctx.fill();

      const drawSpike = (angle: number, outerR: number, halfWidth: number, color: string) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, -halfWidth);
        ctx.lineTo(outerR, 0);
        ctx.lineTo(0, halfWidth);
        ctx.lineTo(-halfWidth * 0.4, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        drawSpike(a, 62, 6.5, 'rgba(255, 255, 255, 0.92)');
        drawSpike(a, 52, 3.6, 'rgba(255, 255, 255, 0.98)');
      }
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        drawSpike(a, 44, 4.8, 'rgba(255, 255, 255, 0.88)');
        drawSpike(a, 34, 2.5, 'rgba(255, 255, 255, 0.96)');
      }

      ctx.fillStyle = 'rgba(255, 255, 255, 1)';
      ctx.beginPath();
      ctx.arc(cx, cy, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.lineWidth = 3;
      ctx.stroke();

      c.refresh();
    }

    if (!this.textures.exists('impact-shock-ring-white')) {
      const c = this.textures.createCanvas('impact-shock-ring-white', 160, 160)!;
      const ctx = c.getContext();
      const cx = 80;
      const cy = 80;

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx, cy, 67, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 71, 0, Math.PI * 2);
      ctx.stroke();

      c.refresh();
    }

    if (!this.textures.exists('atmo-haze')) {
      const c = this.textures.createCanvas('atmo-haze', 16, 512)!;
      const ctx = c.getContext();
      const hg = ctx.createLinearGradient(0, 0, 0, 512);
      hg.addColorStop(0, 'rgba(176, 158, 136, 0)');
      hg.addColorStop(0.32, 'rgba(178, 160, 138, 0.08)');
      hg.addColorStop(0.64, 'rgba(176, 158, 136, 0.18)');
      hg.addColorStop(1, 'rgba(168, 150, 130, 0.26)');
      ctx.fillStyle = hg;
      ctx.fillRect(0, 0, 16, 512);
      c.refresh();
      this.clampTextureVerticalWrap('atmo-haze');
    }

    if (!this.textures.exists('contact-shadow')) {
      const c = this.textures.createCanvas('contact-shadow', 128, 24)!;
      const ctx = c.getContext();
      ctx.save();
      ctx.translate(64, 12);
      ctx.scale(1, 0.18);
      const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 62);
      g.addColorStop(0, 'rgba(12, 8, 5, 0.84)');
      g.addColorStop(0.58, 'rgba(14, 9, 6, 0.56)');
      g.addColorStop(0.84, 'rgba(16, 11, 7, 0.22)');
      g.addColorStop(1, 'rgba(16, 11, 7, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      c.refresh();
    }

    if (!this.textures.exists('support-contact-shadow')) {
      const c = this.textures.createCanvas('support-contact-shadow', 128, 24)!;
      const ctx = c.getContext();
      // Subtle ambient span under trestle
      ctx.save();
      ctx.translate(64, 12);
      ctx.scale(1, 0.15);
      const spanG = ctx.createRadialGradient(0, 0, 8, 0, 0, 58);
      spanG.addColorStop(0, 'rgba(12, 8, 5, 0.24)');
      spanG.addColorStop(1, 'rgba(12, 8, 5, 0)');
      ctx.fillStyle = spanG;
      ctx.beginPath();
      ctx.arc(0, 0, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Focused AO contact pads beneath the left and right trestle feet
      for (const fx of [24, 104]) {
        ctx.save();
        ctx.translate(fx, 12);
        ctx.scale(1, 0.34);
        const fg = ctx.createRadialGradient(0, 0, 2, 0, 0, 20);
        fg.addColorStop(0, 'rgba(10, 6, 4, 0.86)');
        fg.addColorStop(0.65, 'rgba(12, 8, 5, 0.45)');
        fg.addColorStop(1, 'rgba(12, 8, 5, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      c.refresh();
    }

    if (!this.textures.exists('tread-dust')) {
      const c = this.textures.createCanvas('tread-dust', 24, 24)!;
      const ctx = c.getContext();
      // Subtle dark outline halo so puffs read cleanly against dark earth & shadows
      ctx.fillStyle = 'rgba(42, 30, 20, 0.28)';
      ctx.beginPath();
      ctx.arc(9, 14, 6.4, 0, Math.PI * 2);
      ctx.arc(15, 13.5, 5.9, 0, Math.PI * 2);
      ctx.arc(12, 10, 6.0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(222, 196, 156, 0.88)';
      ctx.beginPath();
      ctx.arc(9, 14, 5.5, 0, Math.PI * 2);
      ctx.arc(15, 13.5, 5.0, 0, Math.PI * 2);
      ctx.arc(12, 10, 5.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(250, 232, 202, 0.78)';
      ctx.beginPath();
      ctx.arc(11.5, 9.5, 3.6, 0, Math.PI * 2);
      ctx.fill();
      c.refresh();
    }

    if (!this.textures.exists('acid-rain-atlas')) {
      const c = this.textures.createCanvas('acid-rain-atlas', 64, 64)!;
      const ctx = c.getContext();
      ctx.clearRect(0, 0, 64, 64);
      ctx.lineCap = 'round';

      const drawStreak = (
        slotIdx: number,
        coreW: number,
        coreStyle: string,
        glowW?: number,
        glowStyle?: string,
      ) => {
        const cx = slotIdx * 16 + 8;
        if (glowW && glowStyle) {
          ctx.strokeStyle = glowStyle;
          ctx.lineWidth = glowW;
          ctx.beginPath();
          ctx.moveTo(cx, 4);
          ctx.lineTo(cx, 60);
          ctx.stroke();
        }
        ctx.strokeStyle = coreStyle;
        ctx.lineWidth = coreW;
        ctx.beginPath();
        ctx.moveTo(cx, 4);
        ctx.lineTo(cx, 60);
        ctx.stroke();
      };

      drawStreak(0, 1.8, 'rgba(126, 232, 70, 0.54)');
      drawStreak(1, 2.1, 'rgba(200, 255, 87, 0.70)');
      drawStreak(2, 1.8, 'rgba(146, 245, 82, 0.60)', 4.2, 'rgba(91, 232, 52, 0.16)');
      drawStreak(3, 2.1, 'rgba(216, 255, 120, 0.80)', 4.2, 'rgba(91, 232, 52, 0.16)');

      c.add('day-dim', 0, 0, 0, 16, 64);
      c.add('day-bright', 0, 16, 0, 16, 64);
      c.add('night-dim', 0, 32, 0, 16, 64);
      c.add('night-bright', 0, 48, 0, 16, 64);
      c.refresh();
    }

    this.ensureEnhancedTankTextures();
  }

  private ensureEnhancedTankTextures(): void {
    const configs: { srcKey: string; outKey: string; xMin: number; xMax: number; yMax: number }[] = [
      { srcKey: 'player-hull', outKey: 'player-hull-lit', xMin: 204, xMax: 318, yMax: 134 },
      { srcKey: 'enemy-hull', outKey: 'enemy-hull-lit', xMin: 186, xMax: 338, yMax: 132 },
    ];

    for (const cfg of configs) {
      if (this.textures.exists(cfg.outKey)) continue;
      const srcTex = this.textures.get(cfg.srcKey);
      const srcImg = srcTex?.getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined;
      if (!srcImg) continue;

      const c = this.textures.createCanvas(cfg.outKey, 512, 256)!;
      const ctx = c.getContext();
      ctx.drawImage(srcImg, 0, 0);

      const img = ctx.getImageData(0, 0, 512, 256);
      const data = img.data;
      const hr = 255;
      const hg = 224;
      const hb = 170;

      for (let x = cfg.xMin; x <= cfg.xMax; x++) {
        let topY = -1;
        for (let y = 40; y <= cfg.yMax; y++) {
          if (data[(y * 512 + x) * 4 + 3] > 140) {
            topY = y;
            break;
          }
        }
        if (topY === -1) continue;

        const edgeTaper = Phaser.Math.Clamp(
          Math.min(x - cfg.xMin, cfg.xMax - x) / 14,
          0.25,
          1,
        );

        // ~6 source pixels = ~2 world pixels at TANK_SCALE = 0.32
        for (let dy = 3; dy <= 8; dy++) {
          const py = topY + dy;
          if (py >= 256) break;
          const p = (py * 512 + x) * 4;
          if (data[p + 3] < 140) continue;
          const fade = dy <= 6 ? 0.68 : 0.38;
          const blend = fade * edgeTaper;
          data[p] = Math.round(data[p] * (1 - blend) + hr * blend);
          data[p + 1] = Math.round(data[p + 1] * (1 - blend) + hg * blend);
          data[p + 2] = Math.round(data[p + 2] * (1 - blend) + hb * blend);
        }
      }

      ctx.putImageData(img, 0, 0);
      c.refresh();
    }

    // Generate crisp top-part acid rain exposure highlight overlays for both tanks
    const acidTopConfigs: { srcKey: string; outKey: string }[] = [
      { srcKey: 'player-hull', outKey: 'player-hull-acid-top' },
      { srcKey: 'enemy-hull', outKey: 'enemy-hull-acid-top' },
    ];
    for (const cfg of acidTopConfigs) {
      if (this.textures.exists(cfg.outKey)) continue;
      const srcTex = this.textures.get(cfg.srcKey);
      const srcImg = srcTex?.getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined;
      if (!srcImg) continue;

      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = 512;
      srcCanvas.height = 256;
      const sctx = srcCanvas.getContext('2d')!;
      sctx.drawImage(srcImg, 0, 0);
      const srcData = sctx.getImageData(0, 0, 512, 256).data;

      const outTex = this.textures.createCanvas(cfg.outKey, 512, 256)!;
      const octx = outTex.getContext();
      const outImg = octx.createImageData(512, 256);
      const out = outImg.data;

      for (let x = 0; x < 512; x++) {
        let topY = -1;
        for (let y = 0; y < 256; y++) {
          if (srcData[(y * 512 + x) * 4 + 3] > 110) {
            topY = y;
            break;
          }
        }
        if (topY === -1 || topY > 194) continue;

        // Subtle crisp outer lime edge glow just above the top silhouette (~1 world px)
        for (let dy = -3; dy <= -1; dy++) {
          const py = topY + dy;
          if (py < 0) continue;
          const p = (py * 512 + x) * 4;
          const glowAlpha = dy === -1 ? 0.52 : dy === -2 ? 0.3 : 0.14;
          out[p] = 178;
          out[p + 1] = 255;
          out[p + 2] = 92;
          out[p + 3] = Math.round(glowAlpha * 255);
        }

        // Crisp bright rim along top of turret & upper hull deck + downward upper-surface wash
        for (let dy = 0; dy <= 30; dy++) {
          const py = topY + dy;
          if (py >= 198) break;
          const p = (py * 512 + x) * 4;
          const srcAlpha = srcData[p + 3];
          if (srcAlpha < 110) continue;

          let r: number;
          let g: number;
          let b: number;
          let a: number;
          if (dy <= 6) {
            // Crisp bright top rim where rain hits directly
            const t = dy / 6;
            r = Math.round(218 * (1 - t) + 150 * t);
            g = 255;
            b = Math.round(126 * (1 - t) + 74 * t);
            a = 0.96 - t * 0.12;
          } else {
            // Smooth green highlight wash covering upper turret & upper hull
            const t = (dy - 6) / 24;
            const falloff = Math.pow(1 - t, 1.45);
            r = 108;
            g = 242;
            b = 58;
            a = 0.76 * falloff;
          }
          const finalA = Math.round(a * (srcAlpha / 255) * 255);
          if (finalA > out[p + 3]) {
            out[p] = r;
            out[p + 1] = g;
            out[p + 2] = b;
            out[p + 3] = finalA;
          }
        }
      }

      octx.putImageData(outImg, 0, 0);
      outTex.refresh();
    }
  }

  private getEnhancedContainerTextureKey(variant: 'rust' | 'slate', variantIdx: number): string {
    const idx = ((variantIdx % 4) + 4) % 4;
    const outKey = `container-${variant}-lit-${idx}`;
    if (this.textures.exists(outKey)) {
      return outKey;
    }

    const srcKey = variant === 'rust' ? 'container-rust' : 'container-slate';
    const srcTex = this.textures.get(srcKey);
    const srcImg = srcTex?.getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined;
    if (!srcImg) {
      return srcKey;
    }

    const c = this.textures.createCanvas(outKey, 512, 256)!;
    const ctx = c.getContext();
    ctx.drawImage(srcImg, 0, 0);

    // 1. Add crisp 2-world-pixel warm highlight along top container edge (~10 source px at 0.19 scale)
    const img = ctx.getImageData(0, 0, 512, 256);
    const data = img.data;
    const hr = 246;
    const hg = 202;
    const hb = 138;
    for (let x = 10; x <= 502; x++) {
      let topY = -1;
      for (let y = 10; y <= 60; y++) {
        if (data[(y * 512 + x) * 4 + 3] > 140) {
          topY = y;
          break;
        }
      }
      if (topY === -1) continue;
      const edgeTaper = Phaser.Math.Clamp(Math.min(x - 10, 502 - x) / 14, 0.25, 1);
      for (let dy = 3; dy <= 11; dy++) {
        const py = topY + dy;
        if (py >= 256) break;
        const p = (py * 512 + x) * 4;
        if (data[p + 3] < 140) continue;
        const fade = dy <= 8 ? 0.64 : 0.34;
        const blend = fade * edgeTaper;
        data[p] = Math.round(data[p] * (1 - blend) + hr * blend);
        data[p + 1] = Math.round(data[p + 1] * (1 - blend) + hg * blend);
        data[p + 2] = Math.round(data[p + 2] * (1 - blend) + hb * blend);
      }
    }
    ctx.putImageData(img, 0, 0);

    // 2. Subtle clean 2D vector surface wear (clipped strictly to existing opaque container pixels)
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';

    const seed = (variant === 'rust' ? 101 : 211) + idx * 37;
    const pseudo = (n: number) => {
      const s = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453;
      return s - Math.floor(s);
    };

    // Faint vertical rust streaks weeping down from top rail
    for (let s = 0; s < 5; s++) {
      const sx = 34 + pseudo(s * 3 + 1) * 440;
      const sy = 36 + pseudo(s * 3 + 2) * 14;
      const sw = 4 + pseudo(s * 3 + 3) * 4;
      const sh = 38 + pseudo(s * 3 + 4) * 46;
      const rg = ctx.createLinearGradient(0, sy, 0, sy + sh);
      rg.addColorStop(0, variant === 'rust' ? 'rgba(92, 34, 12, 0.36)' : 'rgba(132, 60, 24, 0.34)');
      rg.addColorStop(0.55, 'rgba(116, 48, 18, 0.16)');
      rg.addColorStop(1, 'rgba(116, 48, 18, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(sx - sw * 0.5, sy);
      ctx.lineTo(sx + sw * 0.5, sy);
      ctx.lineTo(sx + sw * 0.15, sy + sh);
      ctx.lineTo(sx - sw * 0.15, sy + sh);
      ctx.closePath();
      ctx.fill();
    }

    // Light edge scratches along corners & skirt rails
    ctx.lineCap = 'round';
    for (let sc = 0; sc < 6; sc++) {
      const sx = 24 + pseudo(sc * 5 + 20) * 450;
      const sy = sc % 2 === 0 ? 48 + pseudo(sc * 5 + 21) * 32 : 185 + pseudo(sc * 5 + 22) * 42;
      const len = 14 + pseudo(sc * 5 + 23) * 20;
      const ang = (pseudo(sc * 5 + 24) - 0.5) * 0.45;
      const ex = sx + Math.cos(ang) * len;
      const ey = sy + Math.sin(ang) * len;

      ctx.strokeStyle = 'rgba(20, 14, 10, 0.24)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy + 2);
      ctx.lineTo(ex, ey + 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(228, 236, 244, 0.34)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }

    // Minimal stencil decals (positioned to complement container_rust's CRGO-451 and break up container_slate)
    ctx.fillStyle = 'rgba(238, 226, 204, 0.34)';
    ctx.font = 'bold 16px "ChakraPetch", monospace';
    ctx.textBaseline = 'middle';
    if (variant === 'rust') {
      const labels = ['UNIT-04', 'SEC-2A', 'WT 24T', 'YARD-7'];
      ctx.textAlign = 'left';
      ctx.fillText(labels[idx], 38, 72);
      ctx.fillStyle = 'rgba(236, 186, 98, 0.30)';
      ctx.fillRect(38, 84, 56, 3);
    } else {
      const labels = ['IND-09', 'CARGO-3', 'DEPOT-6', 'HVY-12'];
      const lx = idx % 2 === 0 ? 110 : 340;
      ctx.textAlign = 'center';
      ctx.font = 'bold 22px "ChakraPetch", monospace';
      ctx.fillText(labels[idx], lx, 140);
      ctx.fillStyle = 'rgba(236, 186, 98, 0.28)';
      ctx.fillRect(lx - 42, 158, 84, 3.5);
      // Small secondary weight stencil on opposite upper corner
      ctx.fillStyle = 'rgba(238, 226, 204, 0.28)';
      ctx.font = 'bold 13px "ChakraPetch", monospace';
      ctx.fillText('18T', idx % 2 === 0 ? 430 : 78, 76);
    }

    ctx.restore();
    c.refresh();
    return outKey;
  }

  private getRenderDpr(): number {
    const z = this.scale?.zoom || 1;
    return z > 0 ? 1 / z : 1;
  }

  private updateCameraScale(viewW: number, viewH: number): void {
    const dpr = this.getRenderDpr();
    const cssW = viewW / dpr;
    const cssH = viewH / dpr;
    const wRatio = cssW / 1280;
    const hRatio = cssH / 720;
    const logicalZoom = Phaser.Math.Clamp(Math.min(wRatio * 1.05, hRatio * 1.12), 0.62, 1.18);
    this.baseZoom = logicalZoom * dpr;

    // Compensate Phaser's parallax center offset for HiDPI backing dimensions so bgFar/bgMid
    // align identically in world space regardless of devicePixelRatio.
    const dxFar = (viewW - cssW) * 0.5 * (1 - 0.16);
    const dyFar = (viewH - cssH) * 0.5 * (1 - 0.22);
    if (this.bgFar && this.bgFar.length >= 2) {
      this.bgFar[0].setPosition(-1024 + dxFar, 390 + dyFar);
      this.bgFar[1].setPosition(1024 + dxFar, 390 + dyFar);
    }
    const midScale = 0.68;
    const midW = Math.round(2048 * midScale);
    const dxMid = (viewW - cssW) * 0.5 * (1 - 0.31);
    const dyMid = (viewH - cssH) * 0.5 * (1 - 0.26);
    if (this.bgMid) {
      const midBases = [-midW, 0, midW, midW * 2];
      for (let i = 0; i < this.bgMid.length && i < midBases.length; i++) {
        this.bgMid[i].setPosition(midBases[i] + dxMid, 568 + dyMid);
      }
    }

    // Size screen-space overlays (scrollFactor 0) to cover the viewport even at minimum zoom (0.62 * 0.62 ~ 0.38x)
    const overlayW = Math.ceil(cssW / Math.max(0.35, logicalZoom * 0.58)) + 32;
    const overlayH = Math.ceil(cssH / Math.max(0.35, logicalZoom * 0.58)) + 32;
    this.acidSkyTint?.setPosition(viewW * 0.5, viewH * 0.5).setSize(overlayW, overlayH);
    this.finalFlashOverlay?.setPosition(viewW * 0.5, viewH * 0.5).setSize(overlayW, overlayH);
    this.bgHaze
      .setPosition(viewW * 0.5, viewH * 0.5)
      .setDisplaySize(overlayW, overlayH);

    // Keep Night Battle lighting RenderTexture matched to viewport aspect ratio & crisp on mobile
    this.lighting?.onResize(cssW, cssH, dpr);
  }

  private setupBattlefield(): void {
    if (this.isCampaignMode()) {
      const mission = this.getCurrentCampaignMission();
      this.currentVariant = mission.mapVariant;
      this.nightMode = mission.isNight;
      this.difficulty = mission.difficulty;
    }
    const built = this.terrain.build(this.roundSeed, this.currentVariant);
    this.w(built.tunnelBg);
    this.w(built.terrainSprite);

    this.cameras?.main?.setBounds(0, -480, this.getWorldWidth(), WORLD_H + 480);

    this.lighting?.buildScenarioLights(
      this.terrain.getTowers(),
      this.terrain.getTunnels(),
      this.terrain,
    );
    this.lighting?.setEnabled(this.nightMode);
    this.buildForegroundAmbientDetails();
    this.applyNightBackdropPalette();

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

    this.playerVis = this.createTankVisual(this.player, 'player-hull-lit');
    const rightHullKey =
      this.gameMode === '2p' && this.textures.exists('p2-hull-lit') ? 'p2-hull-lit' : 'enemy-hull-lit';

    const spawnXs = this.terrain.getEnemySpawnXs();
    const defenderNames = ['PERIMETER GUARD 1', 'GARRISON GUARD 2', 'SECTOR GUARD 3'];
    this.campaignEnemies = [];
    this.campaignEnemyVis = [];
    this.campaignEnemyEvalInfo = [];
    this.activeEnemyIndex = 0;

    for (let idx = 0; idx < spawnXs.length; idx++) {
      const eX = spawnXs[idx];
      const eY = this.terrain.findSurfaceBelow(eX, 300);
      const eTank: TankState = {
        id: 'enemy',
        name: this.isCampaignMode() ? (defenderNames[idx] ?? `DEFENDER ${idx + 1}`) : 'RUST REAPER',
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
      const eVis = this.createTankVisual(eTank, rightHullKey);
      this.campaignEnemies.push(eTank);
      this.campaignEnemyVis.push(eVis);
      this.campaignEnemyEvalInfo.push({ canSee: false, reason: 'STANDBY' });
    }

    this.enemy = this.campaignEnemies[0];
    this.enemyVis = this.campaignEnemyVis[0];

    // 1. Place central barrier pillar split into collapsible destructible levels (bottom-to-top)
    const bSpec = this.terrain.getBarrierSpec();
    const levels = bSpec.levels ?? 4;
    const segMaxHp = this.isCampaignMode() ? CAMPAIGN_M0_BARRIER_SEG_HP : BARRIER_SEG_MAX_HP;
    const totalBarrierH = Math.max(80, bSpec.baseY - bSpec.topY);
    const nominalSegH = Math.round(totalBarrierH / levels);
    for (let lvl = 0; lvl < levels; lvl++) {
      const segBot = bSpec.baseY - lvl * nominalSegH;
      const segTop = lvl === levels - 1 ? bSpec.topY : bSpec.baseY - (lvl + 1) * nominalSegH;
      const segH = Math.max(24, segBot - segTop);
      const texKey = `barrier-seg-${lvl}`;
      this.createBarrierSegmentTexture(texKey, bSpec.width, bSpec.baseWidth, segH, lvl, levels);

      const segDepth = 19 + lvl * 0.05;
      const sprite = this.w(
        this.add.image(bSpec.x, segBot, texKey).setOrigin(0.5, 1).setDepth(segDepth),
      );
      const segBaseW = lvl === 0 ? bSpec.baseWidth : bSpec.width;
      const shadow = this.w(
        this.add
          .image(bSpec.x, segBot + 1, 'contact-shadow')
          .setOrigin(0.5, 0.5)
          .setDisplaySize(segBaseW * 1.06, 10)
          .setAlpha(0.72)
          .setDepth(segDepth - 0.01),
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
        baseWidth: segBaseW,
        height: segH,
        hp: segMaxHp,
        maxHp: segMaxHp,
        sprite,
        shadow,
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

    const propDepthForY = (yPos: number): number => Phaser.Math.Clamp(20 + (1000 - yPos) * 0.001, 20, 21.8);

    for (const entry of spawnEntries) {
      if (entry.kind === 'support') {
        const sp = entry.spec;
        const sw = sp.width ?? SUPPORT_DEFAULT_WIDTH;
        const sh = sp.height ?? SUPPORT_DEFAULT_HEIGHT;
        const groundY = this.terrain.queryContainerGroundSupport(sp.x, sp.startY ?? 360, sw).groundY;
        const y = findHighestStackedSurface(sp.x, sw, groundY);
        const pDepth = propDepthForY(y);

        const sprite = this.w(
          this.add
            .image(sp.x, y, 'collapsible-support')
            .setOrigin(0.5, 252 / 256)
            .setScale(sw / SUPPORT_TEX_BODY_W, sh / SUPPORT_TEX_BODY_H)
            .setDepth(pDepth),
        );
        const shadow = this.w(
          this.add
            .image(sp.x, y + 1, 'support-contact-shadow')
            .setOrigin(0.5, 0.5)
            .setDisplaySize(sw * 1.06, 10)
            .setAlpha(0.72)
            .setDepth(pDepth - 0.0005),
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
          shadow,
          hpBg,
          hpBar,
        });
      } else if (entry.kind === 'container') {
        const sp = entry.spec;
        const texKey = this.getEnhancedContainerTextureKey(sp.variant, entry.idx);
        const groundY = this.terrain.queryContainerGroundSupport(sp.x, sp.startY ?? 360, CONTAINER_WIDTH).groundY;
        const y = findHighestStackedSurface(sp.x, CONTAINER_WIDTH, groundY);
        const pDepth = propDepthForY(y);

        const sprite = this.w(
          this.add
            .image(sp.x, y, texKey)
            .setOrigin(0.5, 250 / 256)
            .setScale(CONTAINER_SCALE)
            .setDepth(pDepth),
        );
        const shadow = this.w(
          this.add
            .image(sp.x, y + 1, 'contact-shadow')
            .setOrigin(0.5, 0.5)
            .setDisplaySize(CONTAINER_WIDTH * 1.05, 10)
            .setAlpha(0.74)
            .setDepth(pDepth - 0.0005),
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
          shadow,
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
        const pDepth = propDepthForY(y);

        const sprite = this.w(
          this.add.image(sp.x, y, texKey).setOrigin(0.5, 1).setDepth(pDepth),
        );
        const shadow = this.w(
          this.add
            .image(sp.x, y + 1, 'contact-shadow')
            .setOrigin(0.5, 0.5)
            .setDisplaySize(sp.width * 1.06, 10)
            .setAlpha(0.74)
            .setDepth(pDepth - 0.0005),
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
          shadow,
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
      const bDepth = Phaser.Math.Clamp(22 + (1000 - by) * 0.001, 22, 22.9);
      const sprite = this.w(
        this.add
          .image(bx, by, 'steel-barrel')
          .setOrigin(0.5, 252 / 256)
          .setScale(0.21)
          .setDepth(bDepth),
      );
      const shadow = this.w(
        this.add
          .image(bx, by + 1, 'contact-shadow')
          .setOrigin(0.5, 0.5)
          .setDisplaySize(44, 9)
          .setAlpha(0.76)
          .setDepth(bDepth - 0.0005),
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
        shadow,
      });
    }

    this.buildCampaignMarkers();

    if (this.hud) {
      this.hud.setMapName(this.terrain.getMapName());
    }

    this.syncTankVisuals(this.player, this.playerVis);
    for (let i = 0; i < this.campaignEnemies.length; i++) {
      this.syncTankVisuals(this.campaignEnemies[i], this.campaignEnemyVis[i]);
    }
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
    const inset = 0.7;

    const buildPath = () => {
      ctx.beginPath();
      ctx.moveTo(x0 + inset, inset);
      ctx.lineTo(x1 - inset, inset);
      if (level === 0 && baseWidth > width) {
        ctx.lineTo(x1 - inset, flangeY);
        ctx.lineTo(bx1 - inset, flangeY);
        ctx.lineTo(bx1 - inset, height - inset);
        ctx.lineTo(bx0 + inset, height - inset);
        ctx.lineTo(bx0 + inset, flangeY);
        ctx.lineTo(x0 + inset, flangeY);
      } else {
        ctx.lineTo(x1 - inset, height - inset);
        ctx.lineTo(x0 + inset, height - inset);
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
      const srcW = 354;
      const srcTotalY = 8;
      const srcTotalH = 499;
      const sliceFrac = 1 / totalLevels;
      const topFrac = (totalLevels - 1 - level) * sliceFrac;
      const sy = srcTotalY + Math.round(topFrac * srcTotalH);
      const sh = Math.max(20, Math.round(sliceFrac * srcTotalH));
      ctx.drawImage(barrierSrc, srcX, sy, srcW, sh, -1, 0, texW + 2, height);
    } else {
      ctx.fillStyle = '#735036';
      ctx.fillRect(0, 0, texW, height);
    }

    // Subtle 2D vector surface wear: faint rust streaks & light edge scratches
    const pseudo = (n: number) => {
      const s = Math.sin((level + 1) * 43.17 + n * 91.7) * 43758.5453;
      return s - Math.floor(s);
    };
    for (let st = 0; st < 3; st++) {
      const rx = x0 + 16 + pseudo(st * 4 + 1) * Math.max(12, width - 32);
      const ry = 4 + pseudo(st * 4 + 2) * Math.max(8, height * 0.45);
      const rw = 2 + pseudo(st * 4 + 3) * 2;
      const rh = 12 + pseudo(st * 4 + 4) * 18;
      const rg = ctx.createLinearGradient(0, ry, 0, ry + rh);
      rg.addColorStop(0, 'rgba(116, 48, 18, 0.30)');
      rg.addColorStop(1, 'rgba(116, 48, 18, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(rx, ry, rw, rh);
    }
    ctx.lineCap = 'round';
    for (let sc = 0; sc < 3; sc++) {
      const onLeft = sc % 2 === 0;
      const sx = onLeft ? x0 + 6 + pseudo(sc + 20) * 14 : x1 - 6 - pseudo(sc + 20) * 14;
      const sy = 10 + pseudo(sc + 30) * Math.max(10, height - 20);
      const ex = sx + (onLeft ? 8 : -8);
      const ey = sy + (pseudo(sc + 40) - 0.5) * 6;
      ctx.strokeStyle = 'rgba(226, 232, 238, 0.25)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }

    // Subtle 2D riveted flange joint between stacked barrier levels (no thick black bars)
    if (level < totalLevels - 1) {
      ctx.fillStyle = 'rgba(72, 62, 54, 0.55)';
      ctx.fillRect(x0, 0, width, 3);
      ctx.fillStyle = 'rgba(182, 166, 148, 0.25)';
      ctx.fillRect(x0 + 2, 1, width - 4, 1);
      ctx.fillStyle = 'rgba(32, 25, 21, 0.65)';
      ctx.fillRect(x0, 3, width, 1);
    } else {
      // Crisp 2-pixel warm rim highlight along top of the central tower
      ctx.fillStyle = '#ebb672';
      ctx.fillRect(x0 + 2, 1.5, width - 4, 2);
    }
    if (level > 0) {
      ctx.fillStyle = 'rgba(64, 55, 48, 0.5)';
      ctx.fillRect(x0, height - 3, width, 3);
      ctx.fillStyle = 'rgba(32, 25, 21, 0.55)';
      ctx.fillRect(x0, height - 3, width, 1);
    }

    if (level === 0) {
      const baseGrad = ctx.createLinearGradient(0, height - 18, 0, height);
      baseGrad.addColorStop(0, 'rgba(18, 12, 8, 0)');
      baseGrad.addColorStop(1, 'rgba(18, 14, 11, 0.28)');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, height - 18, texW, 18);
    }

    ctx.restore();

    buildPath();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#201915';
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
      if (width > height * 1.65) {
        // Wide horizontal armor cap: tile square-proportioned segments without vertical squashing
        const panelW = Math.max(36, Math.round(height * 1.45));
        for (let px = 0; px < width; px += panelW) {
          const drawW = Math.min(panelW, width - px);
          ctx.drawImage(armorSrc, 5, 22, 246, 230, px, 0, drawW, height);
          if (px > 0) {
            ctx.fillStyle = '#201915';
            ctx.fillRect(px, 0, 1, height);
          }
        }
      } else {
        const modH = Math.min(height, Math.max(36, Math.round(width * 0.95)));
        for (let py = 0; py < height; py += modH) {
          const drawH = Math.min(modH, height - py);
          ctx.drawImage(armorSrc, 5, 22, 246, 230, 0, py, width, drawH);
          if (py > 0) {
            ctx.fillStyle = '#201915';
            ctx.fillRect(0, py, width, 1);
          }
        }
      }
    } else {
      ctx.fillStyle = '#474f57';
      ctx.fillRect(0, 0, width, height);
    }

    // Subtle flat 2D cel-shaded edge highlight/shadow instead of dark 3D cylinder gradient
    ctx.fillStyle = 'rgba(205, 218, 232, 0.14)';
    ctx.fillRect(1, 1, Math.min(4, Math.max(2, Math.round(width * 0.08))), height - 2);
    ctx.fillStyle = 'rgba(18, 20, 24, 0.22)';
    ctx.fillRect(width - Math.min(5, Math.max(2, Math.round(width * 0.09))), 1, Math.min(5, Math.max(2, Math.round(width * 0.09))), height - 2);

    const stripeH = Math.min(7, Math.max(5, Math.floor(height * 0.16)));
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, stripeH);
    ctx.clip();
    ctx.fillStyle = '#c88824';
    ctx.fillRect(0, 0, width, stripeH);
    ctx.fillStyle = '#241d18';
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

    ctx.fillStyle = '#201915';
    ctx.fillRect(0, stripeH, width, 1);

    // Subtle 2px warm top rim highlight + light rust drips under hazard stripe
    ctx.fillStyle = 'rgba(244, 198, 134, 0.68)';
    ctx.fillRect(2, 1.3, width - 4, 1.8);

    const rg = ctx.createLinearGradient(0, stripeH + 1, 0, Math.min(height - 2, stripeH + 18));
    rg.addColorStop(0, 'rgba(128, 54, 22, 0.28)');
    rg.addColorStop(1, 'rgba(128, 54, 22, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(Math.round(width * 0.22), stripeH + 1, 2.5, 14);
    ctx.fillRect(Math.round(width * 0.72), stripeH + 1, 2, 11);

    ctx.restore();

    ctx.lineWidth = 1.3;
    ctx.strokeStyle = '#201915';
    ctx.strokeRect(0.65, 0.65, width - 1.3, height - 1.3);
    tex.refresh();
  }

  private createTankVisual(tank: TankState, hullKey: string): TankVisual {
    const isP2 = tank.id === 'enemy' && this.gameMode === '2p';
    const resolvedHullKey = this.textures.exists(hullKey)
      ? hullKey
      : tank.id === 'player'
        ? 'player-hull'
        : 'enemy-hull';
    const hullOriginY =
      tank.id === 'player'
        ? TANK_MODEL_SPECS[this.customization.tankModel].hullOriginY
        : isP2
          ? TANK_MODEL_SPECS[this.customization.p2.tankModel].hullOriginY
          : 252 / 256;
    const shadow = this.w(
      this.add
        .image(tank.x, tank.y + 1, 'contact-shadow')
        .setOrigin(0.5, 0.5)
        .setDisplaySize(90, 14)
        .setAlpha(0.66)
        .setDepth(24.5),
    );
    const hull = this.w(
      this.add.image(tank.x, tank.y, resolvedHullKey).setOrigin(0.5, hullOriginY).setScale(TANK_SCALE).setDepth(26),
    );
    const acidTopKey = isP2 ? 'p2-hull-acid-top' : `${tank.id}-hull-acid-top`;
    const acidTopHighlight = this.w(
      this.add
        .image(tank.x, tank.y, this.textures.exists(acidTopKey) ? acidTopKey : resolvedHullKey)
        .setOrigin(0.5, hullOriginY)
        .setScale(TANK_SCALE)
        .setAlpha(0)
        .setVisible(false)
        .setDepth(26.2),
    );
    const hitFlashHull = this.w(
      this.add
        .image(tank.x, tank.y, resolvedHullKey)
        .setOrigin(0.5, hullOriginY)
        .setScale(TANK_SCALE)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setVisible(false)
        .setDepth(26.5),
    );

    const barrel = this.w(
      this.add
        .image(tank.x, tank.y, 'gun-barrel')
        .setOrigin(28 / 256, 0.5)
        .setScale(BARREL_SCALE)
        .setDepth(25),
    );
    const hitFlashBarrel = this.w(
      this.add
        .image(tank.x, tank.y, 'gun-barrel')
        .setOrigin(28 / 256, 0.5)
        .setScale(BARREL_SCALE)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setVisible(false)
        .setDepth(25.5),
    );
    if (tank.facing === -1) {
      barrel.setFlipY(true);
      hitFlashBarrel.setFlipY(true);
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

    return {
      hull,
      acidTopHighlight,
      acidHighlightAlpha: 0,
      barrel,
      hitFlashHull,
      hitFlashBarrel,
      shadow,
      hpBg,
      hpBar,
      recoilTimer: 0,
      recoilDuration: 0.24,
      recoilIntensity: 1,
      treadDustTimer: 0,
      acidFlashTimer: 0,
      hitFlashTimer: 0,
      hitFlashDuration: 0.14,
      hitFlashPeakAlpha: 0.85,
      hitFlashColor: 0xfff0b8,
    };
  }

  private getBarrelRetractionFactor(vis: TankVisual): number {
    if (vis.recoilTimer <= 0 || vis.recoilDuration <= 0) return 0;
    const p = Phaser.Math.Clamp(1 - vis.recoilTimer / vis.recoilDuration, 0, 1);
    // Fast hydraulic snap-back into the turret/mantlet, then smooth controlled return to battery
    if (p <= 0.13) {
      return Math.sin((p / 0.13) * (Math.PI * 0.5));
    }
    if (p >= 0.86) return 0;
    const u = (p - 0.13) / 0.73;
    return 0.5 * (1 + Math.cos(u * Math.PI));
  }

  private getTankBodyRecoilFactor(vis: TankVisual): number {
    if (vis.recoilTimer <= 0 || vis.recoilDuration <= 0) return 0;
    const p = Phaser.Math.Clamp(1 - vis.recoilTimer / vis.recoilDuration, 0, 1);
    // Sharp kick opposite the firing direction, then damped back-and-forth rebound settling to exact 0
    if (p <= 0.14) {
      return Math.sin((p / 0.14) * (Math.PI * 0.5));
    }
    const u = (p - 0.14) / 0.86;
    return Math.pow(1 - u, 2.1) * Math.cos(u * Math.PI * 2.5);
  }

  private getTankSuspensionFactor(vis: TankVisual): number {
    if (vis.recoilTimer <= 0 || vis.recoilDuration <= 0) return 0;
    const p = Phaser.Math.Clamp(1 - vis.recoilTimer / vis.recoilDuration, 0, 1);
    if (p <= 0.14) {
      return Math.sin((p / 0.14) * (Math.PI * 0.5));
    }
    const u = (p - 0.14) / 0.86;
    return Math.pow(1 - u, 2.2) * Math.cos(u * Math.PI * 1.5);
  }

  private syncTankVisuals(tank: TankState, vis: TankVisual): void {
    const alive = tank.hp > 0;
    vis.barrel.setVisible(alive);
    vis.hpBg.setVisible(alive && this.screen === 'playing');
    vis.hpBar.setVisible(alive && this.screen === 'playing');
    if (!alive) {
      vis.acidHighlightAlpha = 0;
      vis.acidTopHighlight.setVisible(false).setAlpha(0);
      vis.hitFlashHull.setVisible(false);
      vis.hitFlashBarrel.setVisible(false);
      vis.hull
        .setVisible(true)
        .setTint(0x1b1613)
        .setAlpha(0.92)
        .setPosition(tank.x, tank.y + 4)
        .setScale(TANK_SCALE * 0.96, TANK_SCALE * 0.62)
        .setRotation(tank.slopeAngle + tank.facing * 0.14);
      vis.shadow
        .setVisible(tank.grounded)
        .setPosition(tank.x, tank.y + 2)
        .setRotation(tank.slopeAngle)
        .setDisplaySize(96, 15);
      return;
    }

    vis.hull.setVisible(true).setAlpha(1);
    vis.shadow.setVisible(tank.grounded);

    if (vis.acidFlashTimer > 0) {
      vis.hull.setTint(0x9eff5a);
      vis.barrel.setTint(0x9eff5a);
    } else {
      vis.hull.clearTint();
      vis.barrel.clearTint();
    }

    const bodyRecoil = this.getTankBodyRecoilFactor(vis) * vis.recoilIntensity;
    const suspRecoil = this.getTankSuspensionFactor(vis) * vis.recoilIntensity;
    const barrelRetract = this.getBarrelRetractionFactor(vis) * vis.recoilIntensity;

    // Visual-only back-and-forth chassis recoil along ground slope (tank.x / tank.y never drift)
    const elevRad = Phaser.Math.DegToRad(tank.barrelAngleDeg);
    const horizontalKickScale = 0.65 + 0.35 * Math.cos(elevRad);
    const bodyShift = -tank.facing * bodyRecoil * 12.0 * horizontalKickScale;
    const hullX = tank.x + Math.cos(tank.slopeAngle) * bodyShift;
    const hullY = tank.y + Math.sin(tank.slopeAngle) * bodyShift;

    const stretchX = 1 + 0.055 * suspRecoil;
    const squashY = 1 - 0.115 * suspRecoil;
    const tiltOffset = -tank.facing * 0.085 * bodyRecoil;
    const hullRot = tank.slopeAngle + tiltOffset;

    vis.hull.setPosition(hullX, hullY);
    vis.hull.setScale(TANK_SCALE * stretchX, TANK_SCALE * squashY);
    vis.hull.setRotation(hullRot);

    vis.acidTopHighlight
      .setPosition(hullX, hullY)
      .setScale(TANK_SCALE * stretchX, TANK_SCALE * squashY)
      .setRotation(hullRot);

    vis.shadow.setPosition(hullX, hullY + 1);
    vis.shadow.setRotation(tank.slopeAngle);
    vis.shadow.setDisplaySize(90 * (1 + 0.04 * Math.max(0, suspRecoil)), 14);

    // Turret pivot offset in local hull space (tracks chassis recoil, suspension squash & pitch rock)
    let localDx: number;
    let localDy: number;
    if (tank.id === 'player') {
      const pSpec = TANK_MODEL_SPECS[this.customization.tankModel];
      const pOriginPxY = Math.round(pSpec.hullOriginY * 256);
      localDx = (pSpec.turretPivotX - 256) * TANK_SCALE * stretchX;
      localDy = (pSpec.turretPivotY - pOriginPxY) * TANK_SCALE * squashY;
    } else if (this.gameMode === '2p') {
      const eSpec = TANK_MODEL_SPECS[this.customization.p2.tankModel];
      const eOriginPxY = Math.round(eSpec.hullOriginY * 256);
      const mirroredPivotX = 512 - eSpec.turretPivotX;
      localDx = (mirroredPivotX - 256) * TANK_SCALE * stretchX;
      localDy = (eSpec.turretPivotY - eOriginPxY) * TANK_SCALE * squashY;
    } else {
      localDx = (212 - 256) * TANK_SCALE * stretchX;
      localDy = (108 - 252) * TANK_SCALE * squashY;
    }

    const cosS = Math.cos(hullRot);
    const sinS = Math.sin(hullRot);
    const barrelRad = this.getBarrelWorldRadians(tank) + tiltOffset * 0.45;
    const retractDist = Math.max(0, barrelRetract) * 18.0;
    const pivotX = hullX + localDx * cosS - localDy * sinS - Math.cos(barrelRad) * retractDist;
    const pivotY = hullY + localDx * sinS + localDy * cosS - Math.sin(barrelRad) * retractDist;

    vis.barrel.setPosition(pivotX, pivotY);
    vis.barrel.setRotation(barrelRad);

    // Crisp additive hit-flash overlay (works cleanly in Canvas renderer)
    if (vis.hitFlashTimer > 0 && vis.hitFlashDuration > 0) {
      const flashRatio = Phaser.Math.Clamp(vis.hitFlashTimer / vis.hitFlashDuration, 0, 1);
      const flashAlpha = vis.hitFlashPeakAlpha * Math.pow(flashRatio, 1.35);
      vis.hitFlashHull
        .setVisible(true)
        .setPosition(hullX, hullY)
        .setScale(TANK_SCALE * stretchX, TANK_SCALE * squashY)
        .setRotation(hullRot)
        .setTint(vis.hitFlashColor)
        .setAlpha(flashAlpha);
      vis.hitFlashBarrel
        .setVisible(true)
        .setPosition(pivotX, pivotY)
        .setRotation(barrelRad)
        .setTint(vis.hitFlashColor)
        .setAlpha(flashAlpha);
    } else {
      vis.hitFlashHull.setVisible(false);
      vis.hitFlashBarrel.setVisible(false);
    }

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
    if (this.isCampaignMode()) {
      const mission = this.getCurrentCampaignMission();
      this.applyNightMode(mission.isNight, false);
      this.applyDifficulty(mission.difficulty);
      if (this.currentVariant !== mission.mapVariant) {
        this.currentVariant = mission.mapVariant;
        this.clearDynamicObjects();
        this.init();
        this.gameMode = 'campaign';
        this.setupBattlefield();
      }
    }
    this.audio.stopVictoryFanfare();
    this.audio.setBgmScreenMode('battle');
    this.audio.unlockAndStartAmbience();
    this.screen = 'playing';
    this.turnNumber = 1;
    this.turnTimeLeft = TURN_TIME_LIMIT;
    this.activePlayer = 'player';
    this.selectedWeapon = this.p1SelectedWeapon;
    this.stats.mode = this.gameMode;
    this.stats.nightMode = this.nightMode;
    this.stats.difficulty = this.difficulty;
    this.enemyLastHp = this.enemy.hp;
    this.aiWasBlockedLastTurn = false;
    this.campaignTerritoryEntered = false;
    this.campaignObjectiveReached = false;
    this.campaignPrecomputedShot = null;
    this.lastTurnWasEnemy = false;
    this.acidRainRoundsLeft = 0;
    this.acidRainCooldown = 0;
    this.acidRainAppliedThisTurn = false;
    this.pendingAcidRainTarget = null;
    this.acidRainPanTimer = 0;
    for (let i = 0; i < this.acidRainDrops.length; i++) {
      this.acidRainDrops[i].sprite.destroy();
    }
    this.acidRainDrops = [];
    this.acidRainDropsVisible = false;
    this.acidRainWasActive = false;
    this.finalBlast = null;
    this.destroyedTankIds.clear();
    this.destroyedTanks.clear();
    this.finalFlashOverlay?.setFillStyle(0xfff4d6, 0);
    this.rollWind(true);
    this.hud.setWeapon(this.selectedWeapon, false);
    this.hud.setLastShotPower(null);
    if (this.gameMode === '2p') {
      this.phase = 'turn_handoff';
      this.pendingSectorCallout = true;
      setTouchControls(false);
    } else if (this.isCampaignMode()) {
      const mission = this.getCurrentCampaignMission();
      this.phase = 'player_aim';
      this.pendingSectorCallout = false;
      this.spawnCallout(
        this.player.x + 185,
        this.player.y - 122,
        `MISSION ${mission.missionId}: ${mission.title}`,
        '#a9e667',
      );
      setTouchControls(true);
    } else {
      this.phase = 'player_aim';
      this.pendingSectorCallout = false;
      this.spawnCallout(this.player.x + 175, this.player.y - 122, `SECTOR: ${this.terrain.getMapName()}`, '#f2d084');
      setTouchControls(true);
    }
    this.syncHud();
  }

  public confirmTurnHandoff(): void {
    if (this.screen !== 'playing' || this.phase !== 'turn_handoff' || this.paused) return;
    this.audio.unlockAndStartAmbience();
    this.audio.playSfx('turret_click', 0.45, 1.08);
    this.phase = 'player_aim';
    this.turnTimeLeft = TURN_TIME_LIMIT;
    this.isCharging = false;
    this.chargePower01 = 0;
    this.pointerFiring = false;
    this.angleAdjustQueue = 0;
    this.splitClickQueued = false;
    this.waitForFireRelease = true;

    this.selectedWeapon = this.getActiveHumanWeapon();
    this.hud.setWeapon(this.selectedWeapon, false);
    this.hud.setLastShotPower(this.activePlayer === 'player' ? this.p1LastShotPower : this.p2LastShotPower);

    if (this.pendingSectorCallout) {
      this.pendingSectorCallout = false;
      this.spawnCallout(this.player.x + 175, this.player.y - 122, `SECTOR: ${this.terrain.getMapName()}`, '#f2d084');
    }

    setTouchControls(true);
    this.syncHud();
  }

  private clearDynamicObjects(): void {
    for (const pr of this.projectiles) {
      pr.sprite.destroy();
    }
    this.projectiles = [];
    for (const fl of this.flares) {
      fl.sprite.destroy();
    }
    this.flares = [];
    for (const b of this.barrels) {
      b.sprite.destroy();
      b.shadow?.destroy();
    }
    this.barrels = [];
    for (const s of this.supports) {
      s.sprite.destroy();
      s.shadow?.destroy();
      s.hpBg.destroy();
      s.hpBar.destroy();
    }
    this.supports = [];
    for (const c of this.containers) {
      c.sprite.destroy();
      c.shadow?.destroy();
      c.hpBg.destroy();
      c.hpBar.destroy();
    }
    this.containers = [];
    for (const ab of this.armoredBlocks) {
      ab.sprite.destroy();
      ab.shadow?.destroy();
      ab.hpBg.destroy();
      ab.hpBar.destroy();
    }
    this.armoredBlocks = [];
    for (const seg of this.barrierSegments) {
      seg.sprite.destroy();
      seg.shadow?.destroy();
      seg.hpBg.destroy();
      seg.hpBar.destroy();
    }
    this.barrierSegments = [];
    for (const d of this.debris) d.sprite.destroy();
    this.debris = [];
    for (const s of this.debrisPool) s.destroy();
    this.debrisPool = [];
    for (const p of this.particles) p.sprite.destroy();
    this.particles = [];
    for (const s of this.particlePool) s.destroy();
    this.particlePool = [];
    this.clearForegroundAmbientDetails();
    this.campaignMarkersGfx?.destroy(true);
    this.campaignMarkersGfx = undefined;
    this.campaignBeaconGfx = undefined;
    this.worldStructureRevision++;
    this.lastBarrierPhysRev = -1;
    this.lastPropsPhysRev = -1;
    this.lastBarrelsPhysRev = -1;
    this.lastFlaresPhysRev = -1;
    this.lastMetalAabbRev = -1;
    this.metalAabbCount = 0;
    this.lastAcidAudioShouldPlay = null;
    this.lastBadgePointerDx = NaN;
    this.tankPhysCacheMap = new WeakMap();
    this.tankPhysCache.player.rev = -1;
    this.tankPhysCache.enemy.rev = -1;
    this.exposureCache.player.rev = -1;
    this.exposureCache.enemy.rev = -1;
    this.lastAimStaticKey = '';
    for (const f of this.flashSprites) {
      if (f.scene) f.destroy();
    }
    this.flashSprites = [];
    this.lighting?.clearDynamicLights();
    for (let i = 0; i < this.acidRainDrops.length; i++) {
      this.acidRainDrops[i].sprite.destroy();
    }
    this.acidRainDrops = [];
    this.acidRainDropsVisible = false;
    this.acidRainWasActive = false;
    this.acidSkyTint?.setFillStyle(0x3b6e18, 0).setVisible(false);
    this.wasActiveTankExposed = false;
    this.acidExposureBadgeTimer = 0;
    this.acidExposureBadge?.setVisible(false);
    this.finalBlast = null;
    this.destroyedTankIds.clear();
    this.destroyedTanks.clear();
    this.finalFlashOverlay?.setFillStyle(0xfff4d6, 0).setVisible(false);
    this.trajectoryGfx?.clear();
    this.chargeRing?.setVisible(false);
    this.playerVis.hull.destroy();
    this.playerVis.acidTopHighlight.destroy();
    this.playerVis.barrel.destroy();
    this.playerVis.hitFlashHull.destroy();
    this.playerVis.hitFlashBarrel.destroy();
    this.playerVis.shadow.destroy();
    this.playerVis.hpBg.destroy();
    this.playerVis.hpBar.destroy();
    const destroyedVis = new Set<TankVisual>();
    for (const vis of this.campaignEnemyVis) {
      if (!vis || destroyedVis.has(vis)) continue;
      destroyedVis.add(vis);
      vis.hull.destroy();
      vis.acidTopHighlight.destroy();
      vis.barrel.destroy();
      vis.hitFlashHull.destroy();
      vis.hitFlashBarrel.destroy();
      vis.shadow.destroy();
      vis.hpBg.destroy();
      vis.hpBar.destroy();
    }
    if (this.enemyVis && !destroyedVis.has(this.enemyVis)) {
      this.enemyVis.hull.destroy();
      this.enemyVis.acidTopHighlight.destroy();
      this.enemyVis.barrel.destroy();
      this.enemyVis.hitFlashHull.destroy();
      this.enemyVis.hitFlashBarrel.destroy();
      this.enemyVis.shadow.destroy();
      this.enemyVis.hpBg.destroy();
      this.enemyVis.hpBar.destroy();
    }
    this.campaignEnemies = [];
    this.campaignEnemyVis = [];
  }

  public restartMatch(variantOverride?: MapVariantId): void {
    this.setPaused(false);
    this.tweens.killAll();
    this.time.removeAllEvents();
    this.roundSeed += 1 + Math.floor(Math.random() * 97);
    this.currentVariant = this.isCampaignMode()
      ? this.getCurrentCampaignMission().mapVariant
      : (variantOverride ?? this.pickRandomVariant(this.currentVariant));
    this.audio.stopVictoryFanfare();
    this.audio.stopEngine();
    this.audio.setAcidRainActive(false);
    this.audio.resetAcidRainAudioStats();

    this.clearDynamicObjects();

    this.init();
    this.setupBattlefield();
    this.startGame();
  }

  public returnToMenu(): void {
    this.setPaused(false);
    this.tweens.killAll();
    this.time.removeAllEvents();
    this.roundSeed += 1 + Math.floor(Math.random() * 97);
    this.currentVariant = this.isCampaignMode()
      ? this.getCurrentCampaignMission().mapVariant
      : this.pickRandomVariant(this.currentVariant);
    this.audio.stopVictoryFanfare();
    this.audio.setBgmScreenMode('menu');
    this.audio.stopEngine();
    this.audio.setAcidRainActive(false);
    this.audio.resetAcidRainAudioStats();

    this.clearDynamicObjects();

    this.init();
    this.setupBattlefield();
    this.hud?.setLastShotPower(null);
    this.hud?.setWeapon('he', false);
    setTouchControls(false);
    this.syncHud();
  }

  private getWindState(allocate = false): WindState {
    const absAccel = Math.abs(this.windAccel);
    const accel = absAccel < 4 ? 0 : this.windAccel;
    const speedMph = absAccel < 4 ? 0 : Math.max(1, Math.round(absAccel / 4.35));
    const direction: 'left' | 'right' | 'calm' = absAccel < 4 ? 'calm' : this.windAccel > 0 ? 'right' : 'left';
    if (allocate) {
      return { accel, speedMph, direction };
    }
    const w = this.windStateScratch;
    w.accel = accel;
    w.speedMph = speedMph;
    w.direction = direction;
    return w;
  }

  private rollWind(isInitial: boolean): void {
    if (isInitial) {
      let w = (Math.random() * 2 - 1) * 92;
      if (Math.abs(w) < 10) w = Math.random() < 0.2 ? 0 : (Math.random() < 0.5 ? -26 : 26);
      this.windAccel = Math.round(Phaser.Math.Clamp(w, -WIND_ACCEL_MAX, WIND_ACCEL_MAX));
    } else {
      // Shift wind each turn: moderate drift with occasional strong gusts or reversals
      const flip = Math.random() < 0.28 ? -0.65 : 1;
      const gustSpan = Math.random() < 0.3 ? 76 : 52;
      const delta = (Math.random() * 2 - 1) * gustSpan;
      let next = this.windAccel * flip + delta;
      if (Math.abs(next) < 8) next = 0;
      this.windAccel = Math.round(Phaser.Math.Clamp(next, -WIND_ACCEL_MAX, WIND_ACCEL_MAX));
    }
  }

  private isAcidRainAllowed(): boolean {
    if (this.isCampaignMode()) return !this.getCurrentCampaignMission().noAcidRain;
    return this.gameMode === '2p' || this.difficulty !== 'recruit';
  }

  private getChargePowerSpeed(): number {
    const isEasyMode = (this.gameMode === '1p' || this.gameMode === 'campaign') && this.difficulty === 'recruit';
    return isEasyMode ? BASE_CHARGE_SPEED * EASY_CHARGE_SPEED_MULT : BASE_CHARGE_SPEED;
  }

  private getAcidRainVelocity(): { vx: number; vy: number } {
    this.acidVelScratch.vx = this.windAccel * ACID_RAIN_WIND_VX_SCALE;
    this.acidVelScratch.vy = ACID_RAIN_FALL_VY;
    return this.acidVelScratch;
  }

  private ensureMetalAabbCache(): void {
    if (this.lastMetalAabbRev === this.worldStructureRevision) return;
    this.lastMetalAabbRev = this.worldStructureRevision;
    const total =
      this.containers.length +
      this.supports.length +
      this.armoredBlocks.length +
      this.barrierSegments.length +
      this.barrels.length;
    if (total * 4 > this.metalAabbBuf.length) {
      this.metalAabbBuf = new Float32Array(Math.max(total * 4, this.metalAabbBuf.length * 2));
    }
    const buf = this.metalAabbBuf;
    let count = 0;
    let minY = Infinity;
    let maxY = -Infinity;

    const pushRect = (x: number, y: number, w: number, h: number) => {
      const hw = w * 0.5;
      const top = y - h;
      const idx = count * 4;
      buf[idx] = x - hw;
      buf[idx + 1] = x + hw;
      buf[idx + 2] = top;
      buf[idx + 3] = y;
      if (top < minY) minY = top;
      if (y > maxY) maxY = y;
      count++;
    };

    for (let i = 0; i < this.containers.length; i++) {
      const c = this.containers[i];
      if (c.hp > 0) pushRect(c.x, c.y, c.width, c.height);
    }
    for (let i = 0; i < this.supports.length; i++) {
      const s = this.supports[i];
      if (s.hp > 0) pushRect(s.x, s.y, s.width, s.height);
    }
    for (let i = 0; i < this.armoredBlocks.length; i++) {
      const ab = this.armoredBlocks[i];
      if (ab.hp > 0) pushRect(ab.x, ab.y, ab.width, ab.height);
    }
    for (let i = 0; i < this.barrierSegments.length; i++) {
      const seg = this.barrierSegments[i];
      if (seg.hp > 0) pushRect(seg.x, seg.y, seg.width, seg.height);
    }
    for (let i = 0; i < this.barrels.length; i++) {
      const b = this.barrels[i];
      pushRect(b.x, b.y, b.width, b.height);
    }

    this.metalAabbCount = count;
    this.metalMinY = minY;
    this.metalMaxY = maxY;
  }

  private isMetalStructureAt(x: number, y: number): boolean {
    this.ensureMetalAabbCache();
    if (this.metalAabbCount === 0 || y < this.metalMinY || y > this.metalMaxY) return false;
    const buf = this.metalAabbBuf;
    const end = this.metalAabbCount * 4;
    for (let i = 0; i < end; i += 4) {
      if (x >= buf[i] && x <= buf[i + 1] && y >= buf[i + 2] && y <= buf[i + 3]) {
        return true;
      }
    }
    return false;
  }

  private isSolidCoverAt(x: number, y: number): boolean {
    if (this.terrain.isSolid(x, y)) return true;
    return this.isMetalStructureAt(x, y);
  }

  private getCombinedWorldRevision(): number {
    return (this.terrain?.getRevision() ?? 0) * 1000003 + this.worldStructureRevision;
  }

  private classifyAcidDropHit(x: number, y: number): 'none' | 'terrain' | 'metal' | 'tank' {
    const p = this.player;
    if (p && p.hp > 0 && Math.abs(x - p.x) <= 42 && y >= p.y - 44 && y <= p.y) {
      return 'tank';
    }
    const e = this.enemy;
    if (e && e.hp > 0 && Math.abs(x - e.x) <= 42 && y >= e.y - 44 && y <= e.y) {
      return 'tank';
    }
    if (y >= 210 && this.isMetalStructureAt(x, y)) return 'metal';
    if (this.terrain.isSolid(x, y)) return 'terrain';
    return 'none';
  }

  private syncAcidRainAudio(): void {
    if (!this.audio) return;
    const shouldPlay =
      !this.paused &&
      this.screen === 'playing' &&
      this.acidRainRoundsLeft > 0 &&
      this.isAcidRainAllowed();
    if (this.lastAcidAudioShouldPlay === shouldPlay) return;
    this.lastAcidAudioShouldPlay = shouldPlay;
    this.audio.setAcidRainActive(shouldPlay);
  }

  private isPositionExposedToAcidRain(x: number, footY: number): boolean {
    const { vx, vy } = this.getAcidRainVelocity();
    const mag = Math.hypot(vx, vy) || 1;
    // Raycast upward against the incoming wind-angled rain vector
    const ux = -vx / mag;
    const uy = -vy / mag;
    const sx0 = x - 20;
    const sy0 = footY - 38;
    const sx1 = x;
    const sy1 = footY - 42;
    const sx2 = x + 20;
    const sy2 = footY - 38;

    let exposedRays = 0;
    const step = 8;
    for (let r = 0; r < 3; r++) {
      const sx = r === 0 ? sx0 : r === 1 ? sx1 : sx2;
      const sy = r === 0 ? sy0 : r === 1 ? sy1 : sy2;
      let blocked = false;
      for (let dist = 10; dist <= 1250; dist += step) {
        const rx = sx + ux * dist;
        const ry = sy + uy * dist;
        if (ry < -220 || rx < -120 || rx > this.getWorldWidth() + 120) {
          break;
        }
        if (this.isSolidCoverAt(rx, ry)) {
          blocked = true;
          break;
        }
      }
      if (!blocked) exposedRays += 1;
    }
    return exposedRays >= 2;
  }

  private isTankExposedToAcidRain(tank: TankState): boolean {
    if (!tank || tank.hp <= 0) return false;
    const cache = this.exposureCache[tank.id];
    const rx = Math.round(tank.x);
    const ry = Math.round(tank.y);
    const rev = this.getCombinedWorldRevision();
    const rw = Math.round(this.windAccel);
    if (cache.rev === rev && cache.x === rx && cache.y === ry && cache.wind === rw) {
      return cache.exposed;
    }
    const exposed = this.isPositionExposedToAcidRain(tank.x, tank.y);
    cache.x = rx;
    cache.y = ry;
    cache.rev = rev;
    cache.wind = rw;
    cache.exposed = exposed;
    return exposed;
  }

  private isActiveTankExposedToAcidRain(): boolean {
    if (this.screen !== 'playing' || this.phase !== 'player_aim') return false;
    if (this.acidRainRoundsLeft <= 0 || !this.isAcidRainAllowed()) return false;
    const activeTank = this.getActiveHumanTank();
    return this.isTankExposedToAcidRain(activeTank);
  }

  private getWeatherState(allocate = false): WeatherState {
    const active = this.acidRainRoundsLeft > 0 && this.isAcidRainAllowed();
    const playerExposed = active && this.player ? this.isTankExposedToAcidRain(this.player) : false;
    const enemyExposed = active && this.enemy ? this.isTankExposedToAcidRain(this.enemy) : false;
    const activeExposureWarning =
      active &&
      this.screen === 'playing' &&
      this.phase === 'player_aim' &&
      (this.activePlayer === 'player' ? playerExposed : enemyExposed);
    const pAlpha = this.playerVis?.acidTopHighlight?.visible ? this.playerVis.acidTopHighlight.alpha : 0;
    const eAlpha = this.enemyVis?.acidTopHighlight?.visible ? this.enemyVis.acidTopHighlight.alpha : 0;
    if (allocate) {
      return {
        type: active ? 'acid_rain' : 'clear',
        acidRainActive: active,
        acidRainRoundsLeft: active ? this.acidRainRoundsLeft : 0,
        acidRainMaxRounds: ACID_RAIN_MAX_ROUNDS,
        playerExposed,
        enemyExposed,
        activeExposureWarning,
        exposureBadgeVisible: Boolean(this.acidExposureBadge?.visible),
        exposureBadgeTimeLeft: Math.round(this.acidExposureBadgeTimer * 1000) / 1000,
        playerHighlightAlpha: Math.round(pAlpha * 1000) / 1000,
        enemyHighlightAlpha: Math.round(eAlpha * 1000) / 1000,
      };
    }
    const ws = this.weatherStateScratch;
    ws.type = active ? 'acid_rain' : 'clear';
    ws.acidRainActive = active;
    ws.acidRainRoundsLeft = active ? this.acidRainRoundsLeft : 0;
    ws.playerExposed = playerExposed;
    ws.enemyExposed = enemyExposed;
    ws.activeExposureWarning = activeExposureWarning;
    ws.exposureBadgeVisible = Boolean(this.acidExposureBadge?.visible);
    ws.exposureBadgeTimeLeft = Math.round(this.acidExposureBadgeTimer * 1000) / 1000;
    ws.playerHighlightAlpha = Math.round(pAlpha * 1000) / 1000;
    ws.enemyHighlightAlpha = Math.round(eAlpha * 1000) / 1000;
    return ws;
  }

  private rollAcidRainDuration(): number {
    let rounds = 1;
    for (let i = 0; i < ACID_RAIN_CONTINUE_CHANCES.length && rounds < ACID_RAIN_MAX_ROUNDS; i++) {
      if (Math.random() < ACID_RAIN_CONTINUE_CHANCES[i]) {
        rounds += 1;
      } else {
        break;
      }
    }
    return rounds;
  }

  private updateAcidRainForNewRound(): void {
    if (!this.isAcidRainAllowed()) {
      this.acidRainRoundsLeft = 0;
      this.acidRainCooldown = 0;
      this.syncAcidRainAudio();
      return;
    }
    if (this.acidRainRoundsLeft > 0) {
      this.acidRainRoundsLeft = Math.max(0, this.acidRainRoundsLeft - 1);
      if (this.acidRainRoundsLeft === 0) {
        this.acidRainCooldown = 1;
        this.spawnCallout(this.player.x, this.player.y - 104, 'ACID RAIN CLEARED', '#b8e06c');
      }
      this.syncAcidRainAudio();
      return;
    }
    if (this.acidRainCooldown > 0) {
      this.acidRainCooldown -= 1;
      this.syncAcidRainAudio();
      return;
    }
    if (Math.random() < ACID_RAIN_TRIGGER_CHANCE) {
      this.acidRainRoundsLeft = this.rollAcidRainDuration();
      this.audio.playSfx('acid_splash', 0.42, 0.88);
      this.spawnCallout(this.player.x, this.player.y - 104, 'ACID RAIN! SEEK COVER', '#8bff4a');
    }
    this.syncAcidRainAudio();
  }

  private applyAcidRainDamage(tank: TankState): void {
    if (tank.hp <= 0) return;
    const dmg = Math.max(1, Math.round(tank.maxHp * ACID_RAIN_DAMAGE_FRAC));
    tank.hp = Math.max(0, tank.hp - dmg);
    const vis = tank.id === 'player' ? this.playerVis : this.enemyVis;
    if (vis) {
      vis.acidFlashTimer = 0.36;
    }
    this.audio.playAcidDamageSizzle();
    this.audio.playSfx('acid_splash', 0.46, 1.04);
    this.spawnCallout(tank.x, tank.y - 84, '-5% ACID', '#8bff4a');
    this.spawnAcidSplashParticles(tank.x, tank.y - 28, 18, true);
    if (tank.hp <= 0) {
      this.shatterTank(tank);
    }
  }

  private respawnAcidRainDrop(
    drop: AcidRainDrop,
    viewLeft: number,
    viewTop: number,
    viewW: number,
    viewH: number,
    vx: number,
    vy: number,
    randomizeY: boolean,
  ): void {
    const padX = Math.abs(vx / Math.max(1, vy)) * (viewH + 140) + 140;
    const minX = viewLeft - padX;
    const maxX = viewLeft + viewW + padX;
    drop.x = minX + Math.random() * (maxX - minX);
    drop.y = randomizeY
      ? viewTop - 80 + Math.random() * (viewH + 140)
      : viewTop - 25 - Math.random() * 140;
    drop.len = 16 + Math.random() * 16;
    drop.speedScale = 0.85 + Math.random() * 0.32;
    drop.alpha = 0.36 + Math.random() * 0.4;
    drop.width = 1.4 + Math.random() * 0.9;
    drop.bright = Math.random() < 0.38;
    const frameName = this.nightMode
      ? drop.bright
        ? 'night-bright'
        : 'night-dim'
      : drop.bright
        ? 'day-bright'
        : 'day-dim';
    if (drop.sprite.frame.name !== frameName) {
      drop.sprite.setFrame(frameName);
    }
    drop.sprite.setScale(0.72, drop.len / 56).setAlpha(1);
  }

  private hideAllAcidRainDrops(): void {
    for (let i = 0; i < this.acidRainDrops.length; i++) {
      const spr = this.acidRainDrops[i].sprite;
      if (spr.visible) spr.setVisible(false);
      if (spr.alpha !== 1) spr.setAlpha(1);
    }
    this.acidRainDropsVisible = false;
  }

  private updateAcidRainVfx(dt: number): void {
    const active = this.screen === 'playing' && this.acidRainRoundsLeft > 0 && this.isAcidRainAllowed();
    this.syncAcidRainAudio();
    const targetTint = active ? 0.13 : 0;
    if (Math.abs(this.acidRainTintAlpha - targetTint) > 0.0005) {
      this.acidRainTintAlpha = Phaser.Math.Linear(this.acidRainTintAlpha, targetTint, Math.min(1, dt * 3.5));
      if (this.acidSkyTint) {
        if (this.acidRainTintAlpha <= 0.001) {
          this.acidRainTintAlpha = 0;
          this.acidSkyTint.setVisible(false);
        } else {
          this.acidSkyTint.setVisible(true).setFillStyle(0x3b6e18, this.acidRainTintAlpha);
        }
      }
    }

    if (!active) {
      this.acidRainWasActive = false;
      if (!this.acidRainDropsVisible || this.acidRainDrops.length === 0) {
        this.acidRainDropsVisible = false;
        return;
      }
      if (this.screen !== 'playing' || !this.isAcidRainAllowed()) {
        this.hideAllAcidRainDrops();
        return;
      }
      const cam = this.cameras.main;
      const viewLeft = cam.worldView.x;
      const viewTop = cam.worldView.y;
      const viewW = cam.worldView.width || 1280;
      const viewH = cam.worldView.height || 720;
      const viewRight = viewLeft + viewW;
      const viewBottom = viewTop + viewH;
      const { vx, vy } = this.getAcidRainVelocity();
      const dropRot = Math.atan2(vy, vx) - Math.PI * 0.5;
      const drops = this.acidRainDrops;
      let anyVisible = false;

      for (let i = 0; i < drops.length; i++) {
        const drop = drops[i];
        const spr = drop.sprite;
        if (!spr.visible) continue;

        drop.x += vx * drop.speedScale * dt;
        drop.y += vy * drop.speedScale * dt;
        const nextAlpha = spr.alpha - dt * 1.6;

        let hit = false;
        if (drop.y > 40 && drop.x >= 0 && drop.x <= this.getWorldWidth()) {
          hit = this.classifyAcidDropHit(drop.x, drop.y) !== 'none';
        }
        const onScreen =
          drop.x >= viewLeft - 48 &&
          drop.x <= viewRight + 48 &&
          drop.y >= viewTop - 48 &&
          drop.y <= viewBottom + 48;

        if (hit || !onScreen || nextAlpha <= 0.02) {
          spr.setVisible(false).setAlpha(1);
        } else {
          spr.x = drop.x;
          spr.y = drop.y;
          spr.rotation = dropRot;
          spr.setAlpha(nextAlpha);
          anyVisible = true;
        }
      }

      if (!anyVisible) {
        this.acidRainDropsVisible = false;
      }
      return;
    }

    const cam = this.cameras.main;
    const viewLeft = cam.worldView.x;
    const viewTop = cam.worldView.y;
    const viewW = cam.worldView.width || 1280;
    const viewH = cam.worldView.height || 720;
    const camCx = viewLeft + viewW * 0.5;
    const { vx, vy } = this.getAcidRainVelocity();
    const dropRot = Math.atan2(vy, vx) - Math.PI * 0.5;
    const rainDepth = this.nightMode ? 53.5 : 42;

    if (this.acidRainDrops.length === 0) {
      for (let i = 0; i < ACID_RAIN_DROP_COUNT; i++) {
        const sprite = this.add
          .image(0, 0, 'acid-rain-atlas', this.nightMode ? 'night-dim' : 'day-dim')
          .setOrigin(0.5, 1)
          .setDepth(rainDepth);
        const drop: AcidRainDrop = {
          x: 0,
          y: 0,
          len: 20,
          speedScale: 1,
          alpha: 0.55,
          width: 1.8,
          bright: false,
          sprite,
        };
        this.respawnAcidRainDrop(drop, viewLeft, viewTop, viewW, viewH, vx, vy, true);
        this.acidRainDrops.push(drop);
      }
    } else if (!this.acidRainWasActive) {
      for (let i = 0; i < this.acidRainDrops.length; i++) {
        this.respawnAcidRainDrop(this.acidRainDrops[i], viewLeft, viewTop, viewW, viewH, vx, vy, true);
      }
    }
    this.acidRainWasActive = true;
    this.acidRainDropsVisible = true;

    const padX = Math.abs(vx / Math.max(1, vy)) * (viewH + 160) + 180;
    const bottomLimit = viewTop + viewH + 70;
    const drops = this.acidRainDrops;
    const viewRight = viewLeft + viewW;
    const viewBottom = viewTop + viewH;

    for (let i = 0; i < drops.length; i++) {
      const drop = drops[i];
      drop.x += vx * drop.speedScale * dt;
      drop.y += vy * drop.speedScale * dt;

      let hitKind: 'none' | 'terrain' | 'metal' | 'tank' = 'none';
      if (drop.y > 40 && drop.x >= 0 && drop.x <= this.getWorldWidth()) {
        hitKind = this.classifyAcidDropHit(drop.x, drop.y);
      }

      if (hitKind !== 'none') {
        const inView =
          drop.x >= viewLeft - 40 &&
          drop.x <= viewRight + 40 &&
          drop.y >= viewTop - 20 &&
          drop.y <= viewBottom + 20;

        if (inView) {
          const distFrac = Math.min(1, Math.abs(drop.x - camCx) / Math.max(240, viewW * 0.65));
          const proximity = 1.0 - distFrac * 0.55;
          if (hitKind === 'tank') {
            this.audio.playAcidTankSizzle(proximity);
          } else if (hitKind === 'metal') {
            this.audio.playAcidMetalSizzle(proximity);
          }

          if (this.particles.length < 185 && Math.random() < 0.32) {
            this.spawnParticle(
              Math.random() < 0.72 ? 'acid-drop' : 'smoke-puff',
              drop.x,
              drop.y - 2,
              (Math.random() - 0.5) * 65 + vx * 0.08,
              -35 - Math.random() * 55,
              0.22 + Math.random() * 0.2,
              0.48,
              0.12,
              0.65,
              Math.random() < 0.5 ? 0x9bff54 : 0xc8ff57,
              {
                startAlpha: this.nightMode ? 0.68 : 0.75,
                depth: this.nightMode ? 53.4 : 35,
              },
            );
          }
        }
        this.respawnAcidRainDrop(drop, viewLeft, viewTop, viewW, viewH, vx, vy, false);
      } else if (
        drop.y > bottomLimit ||
        drop.x < viewLeft - padX - 80 ||
        drop.x > viewRight + padX + 80
      ) {
        this.respawnAcidRainDrop(drop, viewLeft, viewTop, viewW, viewH, vx, vy, false);
      }

      const spr = drop.sprite;
      const onScreen =
        drop.x >= viewLeft - 48 &&
        drop.x <= viewRight + 48 &&
        drop.y >= viewTop - 48 &&
        drop.y <= viewBottom + 48;
      if (onScreen) {
        if (!spr.visible) spr.setVisible(true);
        if (spr.alpha !== 1) spr.setAlpha(1);
        spr.x = drop.x;
        spr.y = drop.y;
        spr.rotation = dropRot;
      } else if (spr.visible) {
        spr.setVisible(false);
      }
    }

    // Subtle sizzle sparks & audio on exposed tanks so players can read exposure vs. cover
    this.acidTankSizzleTimer += dt;
    if (this.acidTankSizzleTimer >= 0.24) {
      this.acidTankSizzleTimer = 0;
      for (let tIdx = 0; tIdx < 2; tIdx++) {
        const tank = tIdx === 0 ? this.player : this.enemy;
        if (!tank || tank.hp <= 0) continue;
        if (this.isTankExposedToAcidRain(tank)) {
          if (tank.x >= viewLeft - 80 && tank.x <= viewRight + 80) {
            const distFrac = Math.min(1, Math.abs(tank.x - camCx) / Math.max(240, viewW * 0.65));
            const proximity = 1.0 - distFrac * 0.5;
            this.audio.playAcidTankSizzle(proximity * 0.92);
          }
          if (this.particles.length < 195) {
            this.spawnParticle(
              Math.random() < 0.65 ? 'acid-drop' : 'smoke-puff',
              tank.x + (Math.random() - 0.5) * 56,
              tank.y - 26 - Math.random() * 14,
              (Math.random() - 0.5) * 45 + vx * 0.06,
              -42 - Math.random() * 48,
              0.35 + Math.random() * 0.25,
              0.52,
              0.18,
              0.25,
              0x9bff54,
              { startAlpha: 0.72, depth: this.nightMode ? 53.4 : 35 },
            );
          }
        }
      }
    }
  }

  private updateAcidExposureIndicator(dt: number): void {
    if (!this.acidExposureBadge || !this.acidExposureBadgeBg) return;

    const exposed = this.isActiveTankExposedToAcidRain();

    const anyHighlightActive =
      exposed ||
      (this.playerVis?.acidHighlightAlpha ?? 0) > 0 ||
      (this.enemyVis?.acidHighlightAlpha ?? 0) > 0;
    if (anyHighlightActive && dt > 0) {
      this.acidExposurePulseTime += dt;
    }
    const pulse = 0.5 + 0.5 * Math.sin(this.acidExposurePulseTime * 5.2);

    // Smoothly fade the crisp top-of-tank acid exposure highlight in and out (~0.28s)
    const fadeStep = dt > 0 ? dt / ACID_HIGHLIGHT_FADE_SEC : 0;
    for (let idx = 0; idx < 2; idx++) {
      const t = idx === 0 ? this.player : this.enemy;
      const vis = idx === 0 ? this.playerVis : this.enemyVis;
      if (!t || !vis?.acidTopHighlight) continue;
      if (t.hp <= 0) {
        vis.acidHighlightAlpha = 0;
        vis.acidTopHighlight.setVisible(false).setAlpha(0);
        continue;
      }
      const target = exposed && this.activePlayer === t.id ? 1 : 0;
      if (fadeStep > 0) {
        if (vis.acidHighlightAlpha < target) {
          vis.acidHighlightAlpha = Math.min(target, vis.acidHighlightAlpha + fadeStep);
        } else if (vis.acidHighlightAlpha > target) {
          vis.acidHighlightAlpha = Math.max(target, vis.acidHighlightAlpha - fadeStep);
        }
      }
      if (vis.acidHighlightAlpha > 0.001) {
        const u = vis.acidHighlightAlpha;
        const eased = u * u * (3 - 2 * u);
        vis.acidTopHighlight.setVisible(true).setAlpha(eased * (0.82 + 0.18 * pulse));
      } else {
        vis.acidHighlightAlpha = 0;
        if (vis.acidTopHighlight.visible) {
          vis.acidTopHighlight.setVisible(false).setAlpha(0);
        }
      }
    }

    if (!exposed) {
      this.wasActiveTankExposed = false;
      this.acidExposureBadgeTimer = 0;
      if (this.acidExposureBadge.visible) {
        this.acidExposureBadge.setVisible(false);
      }
      return;
    }

    if (!this.wasActiveTankExposed) {
      this.wasActiveTankExposed = true;
      this.acidExposureBadgeTimer = ACID_EXPOSURE_BADGE_DURATION;
    } else if (this.acidExposureBadgeTimer > 0 && dt > 0) {
      this.acidExposureBadgeTimer = Math.max(0, this.acidExposureBadgeTimer - dt);
    }

    const tank = this.getActiveHumanTank();
    const bobY = Math.sin(this.acidExposurePulseTime * 3.8) * 2.2;

    // "EXPOSED TO ACID" badge only appears for 3s when the player starts exposing themselves
    if (this.acidExposureBadgeTimer <= 0) {
      if (this.acidExposureBadge.visible) {
        this.acidExposureBadge.setVisible(false);
      }
      return;
    }

    const badgeAlpha =
      this.acidExposureBadgeTimer < ACID_EXPOSURE_BADGE_FADE_SEC
        ? Phaser.Math.Clamp(this.acidExposureBadgeTimer / ACID_EXPOSURE_BADGE_FADE_SEC, 0, 1)
        : 1;

    // Responsive zoom compensation so the badge stays legible on mobile viewports without growing oversized
    const renderDpr = this.getRenderDpr();
    const camZoom = (this.cameras?.main?.zoom ?? renderDpr) / renderDpr;
    const badgeScale = Phaser.Math.Clamp(1 / Math.max(0.62, camZoom), 1.0, 1.36);

    const badgeW = 166;
    const badgeH = 26;
    const halfW = badgeW * 0.5;
    const halfH = badgeH * 0.5;
    const marginX = halfW * badgeScale + 10;
    const badgeX = Phaser.Math.Clamp(tank.x, marginX, this.getWorldWidth() - marginX);
    const badgeY = tank.y - 96 - (badgeScale - 1) * 14 + bobY;
    const pointerDx = Math.round(Phaser.Math.Clamp((tank.x - badgeX) / badgeScale, -halfW + 14, halfW - 14));

    this.acidExposureBadge
      .setVisible(true)
      .setAlpha(badgeAlpha * (0.9 + 0.1 * pulse))
      .setPosition(badgeX, badgeY)
      .setScale(badgeScale);

    // Only rebuild badge Graphics geometry when pointer offset changes instead of every frame
    if (this.lastBadgePointerDx !== pointerDx) {
      this.lastBadgePointerDx = pointerDx;
      const g = this.acidExposureBadgeBg;
      g.clear();

      g.lineStyle(4, 0x7ee846, 0.24);
      g.strokeRoundedRect(-halfW - 1, -halfH - 1, badgeW + 2, badgeH + 2, 7);

      g.fillStyle(0x141f0f, 0.94);
      g.fillRoundedRect(-halfW, -halfH, badgeW, badgeH, 6);

      g.lineStyle(1.8, 0x8ef24c, 0.92);
      g.strokeRoundedRect(-halfW, -halfH, badgeW, badgeH, 6);

      g.fillStyle(0x141f0f, 0.94);
      g.fillTriangle(pointerDx - 5, halfH - 0.5, pointerDx + 5, halfH - 0.5, pointerDx, halfH + 5.5);
      g.lineStyle(1.8, 0x8ef24c, 0.92);
      g.beginPath();
      g.moveTo(pointerDx - 5, halfH);
      g.lineTo(pointerDx, halfH + 5.5);
      g.lineTo(pointerDx + 5, halfH);
      g.strokePath();

      const iconX = -halfW + 17;
      const iconY = 0;
      g.fillStyle(0x9aff54, 0.96);
      g.fillTriangle(iconX, iconY - 7.5, iconX - 4.8, iconY + 1, iconX + 4.8, iconY + 1);
      g.fillCircle(iconX, iconY + 2, 4.8);
      g.fillStyle(0xe8ffbf, 0.95);
      g.fillCircle(iconX - 1.4, iconY + 1.4, 1.4);
    }
  }

  public update(time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    if (this.paused) {
      this.audio.update(dt);
      return;
    }
    this.stepSimulation(dt, time);
    this.updateCamera(dt);
    this.drawAimGuide();
    this.syncTankVisuals(this.player, this.playerVis);
    for (let i = 0; i < this.campaignEnemies.length; i++) {
      this.syncTankVisuals(this.campaignEnemies[i], this.campaignEnemyVis[i]);
    }
    this.updateAcidExposureIndicator(dt);
    const nrp = this.nightRenderParamsScratch;
    nrp.screen = this.screen;
    nrp.gameMode = this.gameMode;
    nrp.phase = this.phase;
    nrp.activePlayer = this.activePlayer;
    nrp.player = this.player;
    nrp.enemy = this.enemy;
    nrp.projectiles = this.projectiles;
    nrp.flares = this.flares;
    nrp.acidRainActive = this.screen === 'playing' && this.acidRainRoundsLeft > 0 && this.isAcidRainAllowed();
    this.lighting?.updateAndRender(dt, this.cameras.main, nrp);
    this.syncHud();
  }

  public stepSimulation(dt: number, nowMs = performance.now()): void {
    this.audio.update(dt);
    if (this.paused) return;

    if (this.hitStopFrames > 0) {
      this.hitStopFrames -= 1;
      if (this.hitStopFrames === 0 && this.hitStopPausedAnims) {
        this.hitStopPausedAnims = false;
        this.anims.resumeAll();
        this.tweens.resumeAll();
      }
      return;
    }

    if (this.playerVis) {
      if (this.playerVis.recoilTimer > 0) {
        this.playerVis.recoilTimer = Math.max(0, this.playerVis.recoilTimer - dt);
      }
      if (this.playerVis.acidFlashTimer > 0) {
        this.playerVis.acidFlashTimer = Math.max(0, this.playerVis.acidFlashTimer - dt);
      }
      if (this.playerVis.hitFlashTimer > 0) {
        this.playerVis.hitFlashTimer = Math.max(0, this.playerVis.hitFlashTimer - dt);
      }
    }
    for (let i = 0; i < this.campaignEnemyVis.length; i++) {
      const ev = this.campaignEnemyVis[i];
      if (!ev) continue;
      if (ev.recoilTimer > 0) {
        ev.recoilTimer = Math.max(0, ev.recoilTimer - dt);
      }
      if (ev.acidFlashTimer > 0) {
        ev.acidFlashTimer = Math.max(0, ev.acidFlashTimer - dt);
      }
      if (ev.hitFlashTimer > 0) {
        ev.hitFlashTimer = Math.max(0, ev.hitFlashTimer - dt);
      }
    }

    // 1. Update segmented central pillar, collapsible props (supports/containers/armored blocks), tanks, and barrels
    this.updateBarrierPhysics(dt);
    this.updateCollapsiblePropsPhysics(dt);
    this.updateTankPhysics(this.player, dt);
    for (let i = 0; i < this.campaignEnemies.length; i++) {
      this.updateTankPhysics(this.campaignEnemies[i], dt);
    }
    this.updateBarrelPhysics(dt);
    this.updateFlares(dt);

    // 2. Damaged tank & container smoke/spark vents + ambient wind dust + first-layer details + acid rain + campaign beacons
    this.updateTankDamageVfx(this.player, dt);
    for (let i = 0; i < this.campaignEnemies.length; i++) {
      this.updateTankDamageVfx(this.campaignEnemies[i], dt);
    }
    this.updateAmbientWindVfx(dt);
    this.updateForegroundAmbientDetails(dt);
    this.updateAcidRainVfx(dt);
    this.updateCampaignMarkers(dt);

    // 3. Debris, spark/smoke particles, night lighting timers, and dramatic final tank explosion sequence
    this.updateDebrisAndParticles(dt);
    this.lighting?.stepTimers(dt, (lx, ly, kind) => this.spawnLightFailureSparks(lx, ly, kind));
    this.updateFinalBlastSequence(dt);

    if (this.screen !== 'playing') {
      return;
    }

    // Check Campaign territory crossing & objective zone arrival
    this.checkCampaignProgress();
    if (this.screen !== 'playing') {
      return;
    }

    // 4. Phase logic (turn_handoff pauses the turn timer until active player confirms ready)
    if (this.phase === 'turn_handoff') {
      return;
    } else if (this.phase === 'player_aim') {
      this.updatePlayerTurn(dt, nowMs);
    } else if (this.phase === 'player_projectile' || this.phase === 'ai_projectile') {
      this.updateProjectiles(dt);
    } else if (this.phase === 'ai_turn') {
      this.updateAiTurn(dt, nowMs);
    } else if (this.phase === 'settling') {
      if (this.pendingAcidRainTarget !== null) {
        this.acidRainPanTimer -= dt;
        if (this.acidRainPanTimer <= 0) {
          const targetTank = this.pendingAcidRainTarget === 'player' ? this.player : this.enemy;
          this.pendingAcidRainTarget = null;
          this.applyAcidRainDamage(targetTank);
          this.settleTimer = 1.05;
        }
        return;
      }

      const matchEnded = this.isCampaignMode()
        ? this.player.hp <= 0 || this.campaignObjectiveReached
        : this.player.hp <= 0 || this.enemy.hp <= 0;
      if (matchEnded) {
        if (this.finalBlast && this.finalBlast.active) {
          if (this.finalBlast.elapsed < this.finalBlast.duration) {
            return;
          }
          this.finalBlast.active = false;
        }
        this.triggerGameOver();
        return;
      }

      this.settleTimer -= dt;
      let enemiesGrounded = true;
      for (let i = 0; i < this.campaignEnemies.length; i++) {
        if (this.campaignEnemies[i].hp > 0 && !this.campaignEnemies[i].grounded) {
          enemiesGrounded = false;
          break;
        }
      }
      const allSettled =
        (this.player.grounded && enemiesGrounded && this.areContainersGrounded()) ||
        this.settleTimer < -2.4;
      if (this.settleTimer <= 0 && allSettled) {

        // Apply end-of-turn Acid Rain damage to the tank whose turn just ended (if exposed)
        if (this.acidRainRoundsLeft > 0 && this.isAcidRainAllowed() && !this.acidRainAppliedThisTurn) {
          this.acidRainAppliedThisTurn = true;
          const finishingSide: 'player' | 'enemy' = this.pendingNextTurn === 'enemy' ? 'player' : 'enemy';
          const finishingTank = finishingSide === 'player' ? this.player : this.enemy;
          if (finishingTank.hp > 0 && this.isTankExposedToAcidRain(finishingTank)) {
            this.lastImpactX = finishingTank.x;
            this.lastImpactY = finishingTank.y - 40;
            const cam = this.cameras.main;
            const camCx = cam ? cam.scrollX + cam.width * 0.5 : finishingTank.x;
            if (Math.abs(camCx - finishingTank.x) > 220) {
              this.pendingAcidRainTarget = finishingSide;
              this.acidRainPanTimer = 0.48;
            } else {
              this.applyAcidRainDamage(finishingTank);
              this.settleTimer = 1.05;
            }
            return;
          }
        }

        if (this.isCampaignMode()) {
          if (this.pendingNextTurn === 'enemy') {
            if (!this.campaignTerritoryEntered) {
              // No enemy turns until the player physically crosses into enemy territory
              this.beginHumanTurn('player', true);
            } else {
              this.beginNextCampaignEnemyTurn(0);
            }
          } else if (this.lastTurnWasEnemy) {
            // Continue cycling through remaining defending enemy tanks
            this.beginNextCampaignEnemyTurn(this.activeEnemyIndex + 1);
          } else {
            this.beginHumanTurn('player', true);
          }
        } else if (this.pendingNextTurn === 'enemy') {
          if (this.gameMode === '2p') {
            this.beginHumanTurn('enemy', false);
          } else {
            this.beginAiTurn();
          }
        } else {
          this.beginHumanTurn('player', true);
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
    const tank = this.getActiveHumanTank();

    if (this.peekAutoTimer > 0) {
      this.peekAutoTimer = Math.max(0, this.peekAutoTimer - dt);
    }

    // Turn countdown timer (disabled in Campaign Mission 0)
    if (!this.isTurnTimerDisabled()) {
      this.turnTimeLeft = Math.max(0, this.turnTimeLeft - dt);
      if (this.turnTimeLeft <= 0) {
        this.cancelPeek();
        this.expirePlayerTurn();
        return;
      }
    }

    const gp = this.readGamepadInput();
    const rawFireDown = this.keys.space.isDown || this.pointerFiring || gp.fireHeld;
    if (this.waitForFireRelease) {
      if (!rawFireDown) {
        this.waitForFireRelease = false;
      }
    }
    const fireDown = !this.waitForFireRelease && rawFireDown;

    // Start / sustain charge
    if (fireDown && !this.isCharging) {
      this.cancelPeek();
      this.isCharging = true;
      this.chargePower01 = 0.08;
      this.chargeDir = 1;
      this.audio.setEngineMoving(false);
    }

    if (this.isCharging) {
      if (fireDown) {
        // Climb power smoothly 0.08 -> 1.0, oscillating near top if held long
        this.chargePower01 += this.chargeDir * dt * this.getChargePowerSpeed();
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
    if (this.keys.left.isDown || this.keys.a.isDown || gp.moveX < 0 || this.hudMoveDir < 0) moveDir -= 1;
    if (this.keys.right.isDown || this.keys.d.isDown || gp.moveX > 0 || this.hudMoveDir > 0) moveDir += 1;

    let moving = false;
    if (moveDir !== 0) {
      this.cancelPeek();
      const supportNow = this.terrain.querySupport(tank.x, tank.y, 44, 38);
      const nearGround = tank.grounded || Math.abs(supportNow.groundY - tank.y) <= 18;
      if (nearGround) {
        moving = this.tryMoveTankHoriz(tank, moveDir as -1 | 1, TANK_MOVE_SPEED, dt, 70, this.getWorldWidth() - 70);
      }
    }
    this.audio.setEngineMoving(moving);

    // Barrel elevation
    let aimDir = 0;
    if (this.keys.up.isDown || this.keys.w.isDown || gp.aimY > 0 || this.hudAimDir > 0) aimDir += 1;
    if (this.keys.down.isDown || this.keys.s.isDown || gp.aimY < 0 || this.hudAimDir < 0) aimDir -= 1;

    if (aimDir !== 0 || this.angleAdjustQueue !== 0) {
      this.cancelPeek();
      const prevAngle = Math.round(tank.barrelAngleDeg);
      tank.barrelAngleDeg = Phaser.Math.Clamp(
        tank.barrelAngleDeg + aimDir * BARREL_AIM_SPEED * dt + this.angleAdjustQueue,
        -5,
        85,
      );
      this.angleAdjustQueue = 0;
      if (Math.round(tank.barrelAngleDeg) !== prevAngle) {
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
      // Kick up stylized dust puffs from tank treads while driving
      const vis = tank.id === 'player' ? this.playerVis : this.enemyVis;
      if (vis) {
        vis.treadDustTimer -= dt;
        if (vis.treadDustTimer <= 0) {
          vis.treadDustTimer = 0.045;
          const puffCount = Math.random() < 0.5 ? 2 : 1;
          for (let k = 0; k < puffCount; k++) {
            const offsetX = -moveDir * (16 + Math.random() * 20);
            const sc = 0.58 + Math.random() * 0.24;
            this.spawnParticle(
              'tread-dust',
              tank.x + offsetX,
              tank.y - 3 - Math.random() * 4,
              -moveDir * (24 + Math.random() * 28),
              -18 - Math.random() * 20,
              0.38 + Math.random() * 0.14,
              sc,
              sc * 1.85,
              0.12,
              k === 0 ? 0xe0c398 : 0xcba87c,
              { startAlpha: 0.86, rotation: (Math.random() - 0.5) * 0.8 },
            );
          }
        }
      }
      return true;
    }

    return false;
  }

  private expirePlayerTurn(): void {
    const tank = this.getActiveHumanTank();
    this.isCharging = false;
    this.chargePower01 = 0;
    this.pointerFiring = false;
    this.spaceWasDown = false;
    this.splitClickQueued = false;
    this.angleAdjustQueue = 0;
    this.audio.setEngineMoving(false);

    this.lastImpactX = tank.x;
    this.lastImpactY = tank.y - 60;
    this.spawnCallout(tank.x, tank.y - 78, "TIME'S UP!", '#ff7a59');
    this.pendingNextTurn = this.activePlayer === 'player' ? 'enemy' : 'player';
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
    const tank = this.getActiveHumanTank();
    const vis = this.activePlayer === 'player' ? this.playerVis : this.enemyVis;
    const weapon = this.getActiveHumanWeapon();
    const power = Phaser.Math.Clamp(this.chargePower01, 0.08, 1);

    this.isCharging = false;
    this.pointerFiring = false;
    this.splitClickQueued = false;
    this.audio.setEngineMoving(false);

    if (this.activePlayer === 'player') {
      this.p1LastShotPower = power;
      this.stats.playerShots += 1;
    } else {
      this.p2LastShotPower = power;
      this.stats.p2Shots += 1;
    }
    this.hud.setLastShotPower(power);

    this.launchProjectile(tank, vis, power, weapon);
    this.phase = 'player_projectile';
  }

  private getAiMinSafeX(): number {
    const b = this.terrain.getBarrierSpec();
    return Math.max(1150, b.x + b.baseWidth * 0.5 + 75);
  }

  private beginAiTurn(): void {
    this.phase = 'ai_turn';
    this.acidRainAppliedThisTurn = false;
    this.pendingAcidRainTarget = null;
    this.aiStage = 'wait';
    this.aiThinkTimer = this.difficulty === 'recruit' ? 0.72 : this.difficulty === 'ace' ? 0.42 : 0.55;
    const tookDamage = this.enemy.hp < this.enemyLastHp;
    this.enemyLastHp = this.enemy.hp;
    const minAiX = this.getAiMinSafeX();

    if (this.difficulty === 'recruit') {
      if (this.enemy.x > this.getWorldWidth() - 140) {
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
      if (this.enemy.x > this.getWorldWidth() - 135) {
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
      const testX = Phaser.Math.Clamp(this.enemy.x + off, minAiX, this.getWorldWidth() - 100);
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
      const acidCoverBonus =
        this.acidRainRoundsLeft > 0 && !this.isPositionExposedToAcidRain(testX, testY) ? -18 : 0;
      const score = Math.min(evalHe.bestScore, evalAp.bestScore, evalAcid.bestScore) + acidCoverBonus;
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

  private beginHumanTurn(side: 'player' | 'enemy', advanceRound: boolean): void {
    this.acidRainAppliedThisTurn = false;
    this.pendingAcidRainTarget = null;
    this.wasActiveTankExposed = false;
    this.acidExposureBadgeTimer = 0;
    if (advanceRound) {
      this.turnNumber += 1;
      this.stats.turns = this.turnNumber;
      this.rollWind(false);
      this.updateAcidRainForNewRound();
      this.decrementFlaresForNewRound();
    }
    this.activePlayer = side;
    this.selectedWeapon = this.getActiveHumanWeapon();
    this.hud.setWeapon(this.selectedWeapon, false);
    this.hud.setLastShotPower(side === 'player' ? this.p1LastShotPower : this.p2LastShotPower);
    this.turnTimeLeft = TURN_TIME_LIMIT;
    this.isCharging = false;
    this.chargePower01 = 0;
    this.pointerFiring = false;
    this.splitClickQueued = false;
    this.angleAdjustQueue = 0;
    if (this.gameMode === '2p') {
      this.phase = 'turn_handoff';
      setTouchControls(false);
    } else {
      this.phase = 'player_aim';
      setTouchControls(true);
    }
  }

  private computeAndStoreAiShot(): void {
    if (this.isCampaignMode() && this.campaignPrecomputedShot) {
      const sol = this.campaignPrecomputedShot;
      this.campaignPrecomputedShot = null;
      this.aiSelectedWeapon = sol.weapon;
      this.aiTargetAngle = sol.angleDeg;
      this.aiTargetPower = sol.power01;
      this.aiWasBlockedLastTurn = sol.blocked;
      const spec = WEAPONS[this.aiSelectedWeapon];
      this.spawnCallout(this.enemy.x, this.enemy.y - 84, `${this.enemy.name}: ${spec.name}`, spec.colorHex);
      return;
    }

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
          this.getWorldWidth() - 80,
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
        this.stats.p2Shots += 1;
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

    const shellTexKey =
      shellType === 'he' && tank.id === 'player' && this.textures.exists('shell-he-custom')
        ? 'shell-he-custom'
        : shellType === 'he' &&
            tank.id === 'enemy' &&
            this.gameMode === '2p' &&
            this.textures.exists('shell-he-custom-p2')
          ? 'shell-he-custom-p2'
          : weapon.textureKey;

    const sprite = this.w(
      this.add
        .image(muzzle.x, muzzle.y, shellTexKey)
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

    // Tank barrel retraction + back-and-forth chassis recoil + suspension compression
    vis.recoilDuration = shellType === 'flare' ? 0.36 : 0.52;
    vis.recoilTimer = vis.recoilDuration;
    const weaponRecoil =
      shellType === 'flare'
        ? 0.65
        : shellType === 'ap'
          ? 1.24
          : shellType === 'he'
            ? 1.12
            : shellType === 'scatter'
              ? 1.0
              : 0.96;
    vis.recoilIntensity = weaponRecoil * (0.86 + 0.24 * Phaser.Math.Clamp(power01, 0, 1));

    // Muzzle blast sparks & reverberant cannon fire sound
    this.audio.playCannonFire(
      shellType === 'flare' ? 0.6 : 0.78,
      shellType === 'flare'
        ? 1.34
        : shellType === 'ap'
          ? 1.18
          : shellType === 'acid'
            ? 1.08
            : shellType === 'scatter'
              ? 1.05
              : 0.96,
    );
    this.cameras.main.shake(
      shellType === 'flare' ? 80 : shellType === 'ap' ? 150 : 120,
      shellType === 'flare' ? 0.0022 : shellType === 'ap' ? 0.005 : 0.004,
    );
    this.spawnBurstParticles(muzzle.x, muzzle.y, 12, Math.cos(muzzle.angleRad) * 180, Math.sin(muzzle.angleRad) * 180, true);
    this.lighting?.spawnMuzzleLight(muzzle.x, muzzle.y, shellType, tank.id);
  }

  private splitScatterShell(parent: ProjectileState): void {
    const baseAngle = Math.atan2(parent.vy, parent.vx);
    const baseSpeed = Math.hypot(parent.vx, parent.vy);
    const count = WEAPONS.scatter.bombletCount;
    const half = (count - 1) * 0.5;

    this.audio.playSfx('explosion', 0.48, 1.45);
    this.lighting?.spawnExplosionLight(parent.x, parent.y, 'scatter', true, 0.85, parent.owner);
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
        const canManualSplit =
          this.phase === 'player_projectile' && p.owner === this.activePlayer && p.age >= 0.14 && manualSplitRequested;
        const autoApexSplit = (p.age >= 0.24 && p.vy >= 35) || p.age >= 0.62;
        if (canManualSplit || autoApexSplit) {
          this.splitScatterShell(p);
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      // Emit trail behind flying shell
      p.trailTimer += dt;
      const trailInterval =
        p.shellType === 'flare'
          ? 0.016
          : p.shellType === 'ap'
            ? 0.015
            : p.shellType === 'acid'
              ? 0.018
              : p.isBomblet
                ? 0.032
                : 0.024;
      if (p.trailTimer >= trailInterval) {
        p.trailTimer = 0;
        if (p.shellType === 'flare') {
          const flareDepth = this.nightMode ? 53.5 : 35;
          this.spawnParticle(
            'spark-dot',
            p.x + (Math.random() - 0.5) * 5,
            p.y + (Math.random() - 0.5) * 5,
            -p.vx * 0.06 + (Math.random() - 0.5) * 28,
            -p.vy * 0.06 - 10 + (Math.random() - 0.5) * 26,
            0.34,
            0.78,
            0.1,
            0.18,
            Math.random() < 0.35 ? 0xff9e7a : 0xff3636,
            { startAlpha: 0.96, depth: flareDepth },
          );
          if (Math.random() < 0.65) {
            this.spawnParticle(
              'smoke-puff',
              p.x,
              p.y,
              -p.vx * 0.03 + this.windAccel * 0.16 + (Math.random() - 0.5) * 14,
              -18 - Math.random() * 14,
              0.52,
              0.3,
              0.82,
              -0.06,
              0x9a423e,
              { startAlpha: 0.62, depth: flareDepth },
            );
          }
        } else if (p.shellType === 'ap') {
          this.spawnParticle('spark-dot-white', p.x, p.y, -p.vx * 0.04, -p.vy * 0.04, 0.28, 0.55, 0.08, 0, 0x58d5ff);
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
          const customHeHex = p.shellType === 'he' ? this.getCustomHeShellColor(p.owner) : null;
          if (customHeHex) {
            const cNum = hexToNumber(customHeHex);
            this.spawnParticle(
              'spark-dot-white',
              p.x,
              p.y,
              -p.vx * 0.04 + (Math.random() - 0.5) * 18,
              -p.vy * 0.04 + (Math.random() - 0.5) * 18,
              0.3,
              0.68,
              0.12,
              0,
              cNum,
            );
          }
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
        if (p.x < -90 || p.x > this.getWorldWidth() + 90 || p.y > WORLD_H + 60) {
          if (this.projectiles.length === 1) {
            this.lastImpactX = Phaser.Math.Clamp(p.x, 200, this.getWorldWidth() - 200);
            this.lastImpactY = Phaser.Math.Clamp(p.y, 160, 680);
            this.spawnCallout(
              Phaser.Math.Clamp(p.x, 80, this.getWorldWidth() - 80),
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

        // 2. Heavy steel barrel ricochet (Acid melts barrels; Flare plants on contact)
        if (p.shellType === 'flare') {
          const hitBarrel = this.checkBarrelCollision(p);
          if (hitBarrel) {
            this.plantFlare(p, prevX, prevY);
            p.active = false;
            p.sprite.destroy();
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          }
        } else if (p.shellType === 'acid') {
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
        let hitTank: TankState | null = null;
        if (this.checkTankHit(p, this.player)) {
          hitTank = this.player;
        } else {
          for (let ei = 0; ei < this.campaignEnemies.length; ei++) {
            const eTank = this.campaignEnemies[ei];
            if (this.checkTankHit(p, eTank)) {
              hitTank = eTank;
              break;
            }
          }
        }
        if (hitTank) {
          if (p.shellType === 'flare') {
            this.plantFlare(p, prevX, prevY);
          } else {
            this.detonateProjectile(p, p.x, p.y, hitTank);
          }
          p.active = false;
          p.sprite.destroy();
          this.projectiles.splice(i, 1);
          removed = true;
          break;
        }

        // 4. Collapsible shipping container collision
        const hitContainer = this.checkContainerCollision(p);
        if (hitContainer) {
          if (p.shellType === 'flare') {
            this.plantFlare(p, prevX, prevY);
            p.active = false;
            p.sprite.destroy();
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          } else if (p.shellType === 'ap' && p.penetrationLeft > 0) {
            if (!p.piercedContainers.includes(hitContainer.id)) {
              p.piercedContainers.push(hitContainer.id);
              this.damageSingleContainer(hitContainer, weapon.containerDirectDmg, p.x, p.y);
              if (hitContainer.hp > 0 && hitContainer.sprite.active) {
                this.spawnCoverHitFlash(hitContainer.sprite, p.shellType, 0.9);
              }
              this.spawnImpactFlash(p.x, p.y, p.shellType, {
                intensity: 0.72,
                directTank: false,
                heavyCover: true,
              });
              this.triggerDirectionalShake(p.vx, p.vy, 7.2, 0.14, { freq: 7.0, crossRatio: 0.22 });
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
          if (p.shellType === 'flare') {
            this.plantFlare(p, prevX, prevY);
            p.active = false;
            p.sprite.destroy();
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          } else if (p.shellType === 'ap' && p.penetrationLeft > 0) {
            if (!p.piercedSupports.includes(hitSupport.id)) {
              p.piercedSupports.push(hitSupport.id);
              this.damageSingleSupport(hitSupport, weapon.containerDirectDmg, p.x, p.y);
              if (hitSupport.hp > 0 && hitSupport.sprite.active) {
                this.spawnCoverHitFlash(hitSupport.sprite, p.shellType, 0.85);
              }
              this.spawnImpactFlash(p.x, p.y, p.shellType, {
                intensity: 0.65,
                directTank: false,
                heavyCover: true,
              });
              this.triggerDirectionalShake(p.vx, p.vy, 6.2, 0.13, { freq: 7.0, crossRatio: 0.2 });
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
          if (p.shellType === 'flare') {
            this.plantFlare(p, prevX, prevY);
            p.active = false;
            p.sprite.destroy();
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          }
          const onCentralTower = Math.abs(hitArmored.x - this.terrain.getBarrierSpec().x) <= 155;
          if (p.shellType === 'ap' && p.penetrationLeft > 0) {
            if (!p.piercedArmoredBlocks.includes(hitArmored.id)) {
              p.piercedArmoredBlocks.push(hitArmored.id);
              this.damageSingleArmoredBlock(hitArmored, Math.round(weapon.containerDirectDmg * 1.18), p.x, p.y);
              if (hitArmored.hp > 0 && hitArmored.sprite.active) {
                this.spawnCoverHitFlash(hitArmored.sprite, p.shellType, 1.0);
              }
              this.spawnImpactFlash(p.x, p.y, p.shellType, {
                intensity: 0.85,
                directTank: false,
                heavyCover: true,
              });
              this.triggerDirectionalShake(p.vx, p.vy, 9.0, 0.16, { freq: 7.4, crossRatio: 0.24 });
              p.penetrationLeft -= Math.min(82, Math.max(36, hitArmored.width * 1.05));
              p.vx *= 0.9;
              p.vy *= 0.9;
              this.audio.playSfx('ricochet', 0.65, 0.8);
              this.spawnBurstParticles(p.x, p.y, 12, -p.vx * 0.15, -p.vy * 0.15, true);
              this.spawnCallout(p.x, p.y - 34, 'ARMOR BREACH!', '#58d5ff');
            }
            if (p.penetrationLeft <= 0) {
              this.detonateProjectile(p, p.x, p.y, null, true, null, hitArmored, onCentralTower);
              p.active = false;
              p.sprite.destroy();
              this.projectiles.splice(i, 1);
              removed = true;
              break;
            }
          } else {
            this.detonateProjectile(p, p.x, p.y, null, true, null, hitArmored, onCentralTower);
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
          if (p.shellType === 'flare') {
            this.plantFlare(p, prevX, prevY);
            p.active = false;
            p.sprite.destroy();
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          } else if (p.shellType === 'ap' && p.penetrationLeft > 0) {
            if (!p.piercedBarrierSegments.includes(hitBarrierSeg.id)) {
              p.piercedBarrierSegments.push(hitBarrierSeg.id);
              this.damageSingleBarrierSegment(hitBarrierSeg, 62, p.x, p.y);
              if (hitBarrierSeg.hp > 0 && hitBarrierSeg.sprite.active) {
                this.spawnCoverHitFlash(hitBarrierSeg.sprite, p.shellType, 1.0);
              }
              this.spawnImpactFlash(p.x, p.y, p.shellType, {
                intensity: 0.88,
                directTank: false,
                heavyCover: true,
              });
              this.triggerDirectionalShake(p.vx, p.vy, 9.5, 0.17, { freq: 7.4, crossRatio: 0.24 });
              p.penetrationLeft -= Math.min(95, hitBarrierSeg.width * 0.85);
              p.vx *= 0.9;
              p.vy *= 0.9;
              this.audio.playSfx('ricochet', 0.65, 0.86);
              this.spawnBurstParticles(p.x, p.y, 12, -p.vx * 0.15, -p.vy * 0.15, true);
              this.spawnCallout(p.x, p.y - 34, 'PIERCING!', '#58d5ff');
            }
            if (p.penetrationLeft <= 0) {
              this.detonateProjectile(p, p.x, p.y, null, true, null, null, true);
              p.active = false;
              p.sprite.destroy();
              this.projectiles.splice(i, 1);
              removed = true;
              break;
            }
          } else {
            this.detonateProjectile(p, p.x, p.y, null, true, null, null, true);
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
            if (p.shellType === 'flare') {
              this.plantFlare(p, prevX, prevY);
              p.active = false;
              p.sprite.destroy();
              this.projectiles.splice(i, 1);
              removed = true;
              break;
            } else if (p.shellType === 'ap' && mat !== 2 && p.penetrationLeft > 0) {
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
                this.spawnParticle('spark-dot-white', p.x, p.y, -p.vx * 0.15, -p.vy * 0.15, 0.25, 0.65, 0.1, 0.4, 0x58d5ff);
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

  private plantFlare(p: ProjectileState, x: number, y: number): void {
    const fx = Phaser.Math.Clamp(x, 24, this.getWorldWidth() - 24);
    const fy = Phaser.Math.Clamp(y, 24, WORLD_H - 16);
    this.lastImpactX = Phaser.Math.Clamp(fx, 260, this.getWorldWidth() - 260);
    this.lastImpactY = Phaser.Math.Clamp(fy, 160, 680);

    // Planted slightly tilted upward so the glowing red tip stands out above the surface
    const angleRad = -Math.PI * 0.5 + Phaser.Math.Clamp(p.vx * 0.00045, -0.42, 0.42);
    const sprite = this.w(
      this.add
        .image(fx, fy - 3, 'shell-flare')
        .setScale(0.095)
        .setRotation(angleRad)
        .setDepth(53.7),
    );

    this.flares.push({
      id: this.nextFlareId++,
      x: fx,
      y: fy - 3,
      vy: 0,
      grounded: true,
      roundsLeft: 4,
      phaseOffset: Math.random() * Math.PI * 2,
      age: 0,
      angleRad,
      sprite,
      smokeTimer: 0,
      sparkTimer: 0,
    });
    this.lastFlaresPhysRev = -1;

    // Crisp red ignition burst & hiss audio
    const flareDepth = this.nightMode ? 53.6 : 36;
    for (let i = 0; i < 16; i++) {
      const a = -Math.PI * 0.9 + Math.random() * Math.PI * 0.8;
      const spd = 45 + Math.random() * 135;
      this.spawnParticle(
        'spark-dot',
        fx,
        fy - 5,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        0.38 + Math.random() * 0.25,
        0.72,
        0.1,
        0.45,
        i % 3 === 0 ? 0xffa88a : 0xff3636,
        { startAlpha: 0.96, depth: flareDepth },
      );
    }
    this.lighting?.spawnExplosionLight(fx, fy - 3, 'flare', true, 0.85, p.owner);
    this.audio.playSfx('acid_sizzle_metal', 0.52, 1.32);
    this.audio.playSfx('turret_click', 0.35, 1.4);
    this.spawnCallout(fx, fy - 34, 'FLARE LIT! (4 RNDS)', '#ff6b6b');
  }

  private isFlareSupported(fx: number, fy: number): boolean {
    if (fy >= BEDROCK_Y - 6) return true;
    // Check terrain just below flare base
    if (
      this.terrain.getMaterialAt(fx, fy + 8) !== 0 ||
      this.terrain.getMaterialAt(fx - 4, fy + 8) !== 0 ||
      this.terrain.getMaterialAt(fx + 4, fy + 8) !== 0
    ) {
      return true;
    }
    // Check cover props directly below flare
    for (const c of this.containers) {
      if (c.hp > 0 && Math.abs(fx - c.x) <= c.width * 0.52 && fy + 8 >= c.y - c.height && fy <= c.y) {
        return true;
      }
    }
    for (const s of this.supports) {
      if (s.hp > 0 && Math.abs(fx - s.x) <= s.width * 0.52 && fy + 8 >= s.y - s.height && fy <= s.y) {
        return true;
      }
    }
    for (const ab of this.armoredBlocks) {
      if (ab.hp > 0 && Math.abs(fx - ab.x) <= ab.width * 0.52 && fy + 8 >= ab.y - ab.height && fy <= ab.y) {
        return true;
      }
    }
    for (const seg of this.barrierSegments) {
      if (seg.hp > 0 && Math.abs(fx - seg.x) <= seg.width * 0.52 && fy + 8 >= seg.y - seg.height && fy <= seg.y) {
        return true;
      }
    }
    return false;
  }

  private updateFlares(dt: number): void {
    if (this.flares.length === 0) return;
    const flareDepth = this.nightMode ? 53.5 : 35;
    const combinedRev = this.getCombinedWorldRevision();
    const checkSupport = this.lastFlaresPhysRev !== combinedRev;
    let allGrounded = true;

    for (let i = this.flares.length - 1; i >= 0; i--) {
      const fl = this.flares[i];
      fl.age += dt;

      // Gravity if terrain/cover beneath flare was blasted away
      if (!fl.grounded || checkSupport) {
        const supported = this.isFlareSupported(fl.x, fl.y);
        if (!supported) {
          fl.grounded = false;
          allGrounded = false;
          fl.vy += GRAVITY * 0.72 * dt;
          fl.y += fl.vy * dt;
          if (fl.y > WORLD_H + 50) {
            fl.sprite.destroy();
            this.flares.splice(i, 1);
            continue;
          }
          if (this.isFlareSupported(fl.x, fl.y)) {
            fl.vy = 0;
            fl.grounded = true;
          }
        } else {
          fl.vy = 0;
          fl.grounded = true;
        }
      }

      const isFinalRound = fl.roundsLeft === 1;
      // Subtle flicker pulse on the burning flare sprite itself (dimmer & erratic sputter on final round)
      if (isFinalRound) {
        const sputter =
          Math.sin(fl.age * 23.4 + fl.phaseOffset * 2.7) * 0.14 +
          Math.sin(fl.age * 51.9 + fl.phaseOffset * 4.3) * 0.1;
        const drop = Math.sin(fl.age * 67.3 + fl.phaseOffset * 5.1) > 0.48 ? -0.22 : 0;
        const alpha = Phaser.Math.Clamp(0.62 + sputter + drop, 0.28, 0.82);
        const pulse = Phaser.Math.Clamp(0.88 + sputter * 0.45, 0.78, 0.96);
        fl.sprite.setPosition(fl.x, fl.y).setScale(0.095 * pulse).setAlpha(alpha);
      } else {
        const pulse = 0.94 + Math.sin(fl.age * 28 + fl.phaseOffset) * 0.06;
        fl.sprite.setPosition(fl.x, fl.y).setScale(0.095 * pulse).setAlpha(1);
      }

      // Continuous burning flare sparks & drifting red smoke wisps
      fl.sparkTimer += dt;
      const sparkInterval = isFinalRound ? 0.17 : 0.09;
      if (fl.sparkTimer >= sparkInterval) {
        fl.sparkTimer = 0;
        const tipX = fl.x + Math.cos(fl.angleRad) * 9;
        const tipY = fl.y + Math.sin(fl.angleRad) * 9;
        this.spawnParticle(
          'spark-dot',
          tipX + (Math.random() - 0.5) * 3,
          tipY + (Math.random() - 0.5) * 3,
          this.windAccel * 0.25 + (Math.random() - 0.5) * 30,
          -24 - Math.random() * 32,
          0.3 + Math.random() * 0.16,
          isFinalRound ? 0.48 : 0.58,
          0.08,
          0.25,
          Math.random() < 0.3 ? 0xffb28c : 0xff3838,
          { startAlpha: isFinalRound ? 0.58 : 0.94, depth: flareDepth },
        );
      }

      fl.smokeTimer += dt;
      if (fl.smokeTimer >= 0.2) {
        fl.smokeTimer = 0;
        const tipX = fl.x + Math.cos(fl.angleRad) * 10;
        const tipY = fl.y + Math.sin(fl.angleRad) * 10;
        this.spawnParticle(
          'smoke-puff',
          tipX,
          tipY,
          this.windAccel * 0.35 + (Math.random() - 0.5) * 16,
          -26 - Math.random() * 14,
          0.75,
          0.24,
          0.78,
          -0.06,
          isFinalRound ? 0x6e4a47 : 0x8f3a36,
          { startAlpha: isFinalRound ? 0.38 : 0.45, depth: flareDepth },
        );
      }
    }

    if (allGrounded) {
      this.lastFlaresPhysRev = combinedRev;
    }
  }

  private decrementFlaresForNewRound(): void {
    for (let i = this.flares.length - 1; i >= 0; i--) {
      const fl = this.flares[i];
      fl.roundsLeft -= 1;
      if (fl.roundsLeft <= 0) {
        // Burn out with a final wisp of grey smoke
        for (let s = 0; s < 4; s++) {
          this.spawnParticle(
            'smoke-puff',
            fl.x + (Math.random() - 0.5) * 8,
            fl.y - 4,
            this.windAccel * 0.2 + (Math.random() - 0.5) * 20,
            -20 - Math.random() * 18,
            0.7,
            0.35,
            0.95,
            -0.04,
            0x6a615c,
            { startAlpha: 0.5, depth: this.nightMode ? 53.5 : 35 },
          );
        }
        fl.sprite.destroy();
        this.flares.splice(i, 1);
      }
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
    this.spawnImpactFlash(p.x, p.y, p.shellType, {
      intensity: 0.62,
      directTank: false,
      heavyCover: true,
    });
    if (b.sprite.active) {
      this.spawnCoverHitFlash(b.sprite, p.shellType, 0.95);
    }
    this.triggerDirectionalShake(-nx, -ny, 5.5, 0.13, { freq: 7.4, crossRatio: 0.2 });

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

  private triggerDirectionalShake(
    dirX: number,
    dirY: number,
    amplitude = 9,
    duration = 0.22,
    opts?: { freq?: number; crossRatio?: number; force?: boolean },
  ): void {
    const prevProgress =
      this.dirShakeTimer > 0
        ? Phaser.Math.Clamp(1 - this.dirShakeTimer / Math.max(0.01, this.dirShakeDuration), 0, 1)
        : 1;
    const prevRemainingAmp =
      this.dirShakeTimer > 0 ? this.dirShakeAmp * Math.pow(1 - prevProgress, 1.85) : 0;

    if (!opts?.force && prevRemainingAmp > amplitude * 1.05) {
      this.dirShakeTimer = Math.max(this.dirShakeTimer, duration * 0.5);
      return;
    }

    const len = Math.hypot(dirX, dirY) || 1;
    this.dirShakeDirX = dirX / len;
    this.dirShakeDirY = dirY / len;
    this.dirShakeAmp = opts?.force ? amplitude : Math.max(amplitude, prevRemainingAmp);
    this.dirShakeDuration = Math.max(0.06, duration);
    this.dirShakeTimer = this.dirShakeDuration;
    this.dirShakeFreq = opts?.freq ?? 5.5;
    this.dirShakeCross = opts?.crossRatio ?? 0.24;
  }

  private getFlashTintForShell(shellType: ShellType): number | undefined {
    if (shellType === 'ap') return 0x58d5ff;
    if (shellType === 'acid') return 0xc8ff82;
    return undefined;
  }

  private getEntityFlashColorForShell(shellType: ShellType): number {
    if (shellType === 'ap') return 0x58d5ff;
    if (shellType === 'acid') return 0xb8ff7a;
    return 0xfff0b8;
  }

  private trackFlashSprite(img: Phaser.GameObjects.Image): void {
    this.flashSprites.push(img);
  }

  private untrackAndDestroyFlash(img: Phaser.GameObjects.Image): void {
    const idx = this.flashSprites.indexOf(img);
    if (idx !== -1) this.flashSprites.splice(idx, 1);
    if (img.scene) img.destroy();
  }

  private spawnImpactFlash(
    x: number,
    y: number,
    shellType: ShellType,
    opts: { intensity: number; directTank: boolean; heavyCover: boolean; isBomblet?: boolean },
  ): void {
    this.impactFlashTotal += 1;
    const tint = this.getFlashTintForShell(shellType);
    const scaleMult = (opts.isBomblet ? 0.68 : 1.0) * Phaser.Math.Clamp(opts.intensity, 0.5, 1.55);

    // 1. Crisp bright white/amber core starburst flash (white base when tinted so blue never shifts green)
    const core = this.w(
      this.add
        .image(x, y, tint !== undefined ? 'impact-flash-core-white' : 'impact-flash-core')
        .setScale(0.38 * scaleMult)
        .setRotation(Math.random() * Math.PI * 0.5)
        .setAlpha(opts.directTank ? 1.0 : 0.92)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(47),
    );
    if (tint !== undefined) core.setTint(tint);
    this.trackFlashSprite(core);

    this.tweens.add({
      targets: core,
      scale: (opts.directTank ? 1.28 : 0.96) * scaleMult,
      alpha: 0,
      duration: opts.directTank ? 165 : 125,
      ease: 'Quad.easeOut',
      onComplete: () => this.untrackAndDestroyFlash(core),
    });

    // 2. High-contrast radial vector shockwave ring for direct hits and heavy-cover detonations
    if (opts.directTank || opts.heavyCover) {
      const ring = this.w(
        this.add
          .image(x, y, tint !== undefined ? 'impact-shock-ring-white' : 'impact-shock-ring')
          .setScale(0.2 * scaleMult)
          .setAlpha(opts.directTank ? 0.95 : 0.78)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(46),
      );
      if (tint !== undefined) ring.setTint(tint);
      this.trackFlashSprite(ring);

      this.tweens.add({
        targets: ring,
        scale: (opts.directTank ? 1.18 : 0.88) * scaleMult,
        alpha: 0,
        duration: opts.directTank ? 225 : 170,
        ease: 'Cubic.easeOut',
        onComplete: () => this.untrackAndDestroyFlash(ring),
      });
    }
  }

  private triggerTankHitFlash(tank: TankState, shellType: ShellType, direct: boolean): void {
    const vis = this.getTankVisual(tank);
    if (!vis) return;
    vis.hitFlashDuration = direct ? 0.17 : 0.11;
    vis.hitFlashTimer = vis.hitFlashDuration;
    vis.hitFlashPeakAlpha = direct ? 0.9 : 0.52;
    vis.hitFlashColor = this.getEntityFlashColorForShell(shellType);
  }

  private spawnCoverHitFlash(sprite: Phaser.GameObjects.Image, shellType: ShellType, proximity01: number): void {
    if (!sprite.active || !sprite.scene) return;
    const peakAlpha = Phaser.Math.Clamp(0.32 + 0.52 * proximity01, 0.32, 0.85);
    const flash = this.w(
      this.add
        .image(sprite.x, sprite.y, sprite.texture.key, sprite.frame?.name)
        .setOrigin(sprite.originX, sprite.originY)
        .setScale(sprite.scaleX, sprite.scaleY)
        .setRotation(sprite.rotation)
        .setFlip(sprite.flipX, sprite.flipY)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setTint(this.getEntityFlashColorForShell(shellType))
        .setAlpha(peakAlpha)
        .setDepth(sprite.depth + 0.08),
    );
    this.trackFlashSprite(flash);

    this.tweens.add({
      targets: flash,
      alpha: 0,
      duration: Math.round(105 + 45 * proximity01),
      ease: 'Quad.easeOut',
      onComplete: () => this.untrackAndDestroyFlash(flash),
    });
  }

  private assessHeavyCoverProximity(
    x: number,
    y: number,
    shellType: ShellType,
    isBomblet: boolean,
    directBarrel: BarrelObstacle | null,
    directArmored: ArmoredBlockEntity | null,
    hitReinforcedSurface: boolean,
    isCentralTowerImpact: boolean,
  ): {
    nearHeavyCover: boolean;
    proximity01: number;
    weight: number;
    nearCovers: { sprite: Phaser.GameObjects.Image; proximity01: number }[];
  } {
    const weapon = WEAPONS[shellType];
    const coverRange = isBomblet ? 76 : Math.max(weapon.containerMaxRange + 26, 108);
    let bestProx = 0;
    let bestWeight = 0;
    const nearCovers: { sprite: Phaser.GameObjects.Image; proximity01: number }[] = [];

    const checkRect = (
      cx: number,
      bottomY: number,
      w: number,
      h: number,
      sprite: Phaser.GameObjects.Image,
      weight: number,
      isDirect: boolean,
    ) => {
      const clampedX = Phaser.Math.Clamp(x, cx - w * 0.5, cx + w * 0.5);
      const clampedY = Phaser.Math.Clamp(y, bottomY - h, bottomY);
      const dist = isDirect ? 0 : Math.hypot(x - clampedX, y - clampedY);
      if (!isDirect && dist > coverRange) return;
      const prox = isDirect ? 1 : Phaser.Math.Clamp(1 - dist / coverRange, 0.15, 1);
      if (prox * weight > bestProx * bestWeight) {
        bestProx = prox;
        bestWeight = weight;
      }
      nearCovers.push({ sprite, proximity01: prox });
    };

    for (const ab of this.armoredBlocks) {
      if (ab.hp > 0) checkRect(ab.x, ab.y, ab.width, ab.height, ab.sprite, 1.0, ab === directArmored);
    }
    for (const seg of this.barrierSegments) {
      if (seg.hp > 0) checkRect(seg.x, seg.y, seg.width, seg.height, seg.sprite, 1.0, false);
    }
    for (const c of this.containers) {
      if (c.hp > 0) checkRect(c.x, c.y, c.width, c.height, c.sprite, 0.88, false);
    }
    for (const b of this.barrels) {
      checkRect(b.x, b.y, b.width, b.height, b.sprite, 0.8, b === directBarrel);
    }
    for (const s of this.supports) {
      if (s.hp > 0) checkRect(s.x, s.y, s.width, s.height, s.sprite, 0.74, false);
    }

    if (isCentralTowerImpact || hitReinforcedSurface) {
      bestProx = Math.max(bestProx, 0.88);
      bestWeight = Math.max(bestWeight, 1.0);
    }

    return {
      nearHeavyCover: bestWeight > 0,
      proximity01: bestProx,
      weight: bestWeight,
      nearCovers,
    };
  }

  private detonateProjectile(
    p: ProjectileState,
    x: number,
    y: number,
    directTank: TankState | null,
    hitReinforcedSurface = false,
    directBarrel: BarrelObstacle | null = null,
    directArmored: ArmoredBlockEntity | null = null,
    hitCentralTower = false,
  ): void {
    const weapon = WEAPONS[p.shellType];
    const isAcid = p.shellType === 'acid';
    const craterRadius = p.shellType === 'scatter' && !p.isBomblet ? 40 : weapon.craterRadius;

    this.lastImpactX = Phaser.Math.Clamp(x, 260, this.getWorldWidth() - 260);
    this.lastImpactY = Phaser.Math.Clamp(y, 160, 680);

    // 1. Carve terrain crater (Acid causes minimal surface dent + stain)
    const craterRes = this.terrain.carveCrater(x, y, craterRadius, p.shellType);
    this.lighting?.spawnExplosionLight(
      x,
      y,
      p.shellType === 'ap' ? 'he' : p.shellType,
      p.isBomblet,
      p.shellType === 'ap' ? 0.8 : 1.0,
      p.shellType === 'ap' ? undefined : p.owner,
    );
    this.lighting?.checkDestructionFromBlast(
      x,
      y,
      Math.max(craterRadius, weapon.splashMaxRange * 0.72),
      this.terrain,
      (lx, ly, kind) => this.spawnLightFailureSparks(lx, ly, kind),
    );
    const bSpec = this.terrain.getBarrierSpec();
    const isCentralTowerImpact =
      hitCentralTower ||
      ((hitReinforcedSurface || craterRes.touchedArmored) && Math.abs(x - bSpec.x) <= 155);

    // Assess proximity to heavy cover before splash damage potentially destroys cover sprites
    const coverInfo = this.assessHeavyCoverProximity(
      x,
      y,
      p.shellType,
      p.isBomblet,
      directBarrel,
      directArmored,
      hitReinforcedSurface || craterRes.touchedArmored,
      isCentralTowerImpact,
    );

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
      this.spawnAcidSplashParticles(x, y, 36, false);

      // Melt any metal barrels hit directly or caught within acid splash radius
      this.applyAcidBarrelMelt(x, y, weapon.splashMaxRange, directBarrel);
    } else {
      // 2b. Standard explosion animation & sound
      const boomScale = p.isBomblet ? 0.24 : p.shellType === 'he' ? 0.44 : 0.3;
      const boom = this.w(this.add.sprite(x, y, 'explosion-anim').setScale(boomScale).setDepth(45));
      if (p.shellType === 'he') {
        const customHeHex = this.getCustomHeShellColor(p.owner);
        if (customHeHex) {
          boom.setTint(hexToNumber(customHeHex));
        }
      }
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

      // Flying scrap chunks and sparks
      this.spawnBurstParticles(x, y, p.isBomblet ? 10 : 22, 0, -140, true);
      this.spawnScrapDebris(x, y, p.isBomblet ? 3 : 7, p.isBomblet ? 190 : 260);
    }

    // 3. Apply blast/splash damage to tanks, collapsible supports, containers, armored blocks, and central pillar levels
    const playerHit = this.applySplashDamage(this.player, x, y, p.owner, p.shellType, directTank === this.player);
    let anyEnemyDirect = false;
    let anyEnemyShattered = false;
    const enemyHits: { tank: TankState; hit: boolean; direct: boolean; shattered: boolean }[] = [];
    for (let ei = 0; ei < this.campaignEnemies.length; ei++) {
      const eTank = this.campaignEnemies[ei];
      const res = this.applySplashDamage(eTank, x, y, p.owner, p.shellType, directTank === eTank);
      enemyHits.push({ tank: eTank, ...res });
      if (res.direct) anyEnemyDirect = true;
      if (res.shattered) anyEnemyShattered = true;
    }
    this.applySupportSplashDamage(x, y, p.shellType);
    this.applyContainerSplashDamage(x, y, p.shellType);
    this.applyArmoredBlockSplashDamage(x, y, p.shellType, directArmored);
    this.applyBarrierSegmentSplashDamage(x, y, p.shellType);

    // 4. Unified damped screen shake & high-contrast impact flash effects
    const isDirectTankHit = directTank !== null || playerHit.direct || anyEnemyDirect;
    const isTankShattered = playerHit.shattered || anyEnemyShattered;
    const isNearHeavyCover = coverInfo.nearHeavyCover;

    const pSpd = Math.hypot(p.vx, p.vy) || 1;
    const shakeDirX = p.vx / pSpd;
    const shakeDirY = p.vy / pSpd;
    const shellShakeMult =
      p.shellType === 'he'
        ? 1.15
        : p.shellType === 'ap'
          ? 1.08
          : p.shellType === 'acid'
            ? 0.8
            : p.isBomblet
              ? 0.56
              : 0.88;

    if (isDirectTankHit) {
      this.lastImpactKind = 'direct_tank';
      if (!isTankShattered) {
        this.triggerDirectionalShake(
          shakeDirX,
          shakeDirY,
          16.5 * shellShakeMult,
          p.isBomblet ? 0.24 : 0.32,
          { freq: 6.2, crossRatio: 0.45 },
        );
      }
      this.spawnImpactFlash(x, y, p.shellType, {
        intensity: 1.2 * (p.shellType === 'he' ? 1.1 : 1.0),
        directTank: true,
        heavyCover: isNearHeavyCover,
        isBomblet: p.isBomblet,
      });
    } else if (isNearHeavyCover) {
      this.lastImpactKind = 'heavy_cover';
      const coverAmp = (6.5 + 7.8 * coverInfo.proximity01 * coverInfo.weight) * shellShakeMult;
      const coverDur = (p.isBomblet ? 0.14 : 0.18) + 0.1 * coverInfo.proximity01;
      this.triggerDirectionalShake(shakeDirX, shakeDirY, coverAmp, coverDur, {
        freq: isCentralTowerImpact || p.shellType === 'ap' ? 6.6 : 5.6,
        crossRatio: 0.28,
      });
      this.spawnImpactFlash(x, y, p.shellType, {
        intensity: 0.68 + 0.42 * coverInfo.proximity01,
        directTank: false,
        heavyCover: true,
        isBomblet: p.isBomblet,
      });
    } else {
      this.lastImpactKind = 'terrain';
      this.triggerDirectionalShake(
        shakeDirX,
        shakeDirY,
        (p.isBomblet ? 3.5 : 5.8) * shellShakeMult,
        p.isBomblet ? 0.13 : 0.17,
        { freq: 5.0, crossRatio: 0.22 },
      );
    }

    // Brief hit-flash on struck tanks
    if (playerHit.hit && this.player.hp > 0) {
      this.triggerTankHitFlash(this.player, p.shellType, playerHit.direct);
    }
    for (let ei = 0; ei < enemyHits.length; ei++) {
      const eh = enemyHits[ei];
      if (eh.hit && eh.tank.hp > 0) {
        this.triggerTankHitFlash(eh.tank, p.shellType, eh.direct);
      }
    }

    // Brief hit-flash on surviving heavy cover near the blast
    if (isNearHeavyCover) {
      for (const entry of coverInfo.nearCovers) {
        if (entry.sprite.active) {
          this.spawnCoverHitFlash(entry.sprite, p.shellType, entry.proximity01);
        }
      }
    }

    // 5. Tiny 2-frame impact freeze (hit-stop) when shells detonate against the central tower
    if (isCentralTowerImpact && this.player.hp > 0 && this.enemy.hp > 0) {
      this.hitStopFrames = 2;
      if (!this.paused && !this.hitStopPausedAnims) {
        this.hitStopPausedAnims = true;
        this.anims.pauseAll();
        this.tweens.pauseAll();
      }
    }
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
    b.shadow?.destroy();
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
    s.shadow?.destroy();
    s.hpBg.destroy();
    s.hpBar.destroy();
    this.supports.splice(index, 1);
    this.worldStructureRevision++;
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
    c.shadow?.destroy();
    c.hpBg.destroy();
    c.hpBar.destroy();
    this.containers.splice(index, 1);
    this.worldStructureRevision++;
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
    ab.shadow?.destroy();
    ab.hpBg.destroy();
    ab.hpBar.destroy();
    this.armoredBlocks.splice(index, 1);
    this.worldStructureRevision++;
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
    seg.shadow?.destroy();
    seg.hpBg.destroy();
    seg.hpBar.destroy();
    this.barrierSegments.splice(index, 1);
    this.worldStructureRevision++;
  }

  private applySplashDamage(
    tank: TankState,
    bx: number,
    by: number,
    shooter: 'player' | 'enemy',
    shellType: ShellType,
    isDirectHullHit: boolean,
  ): { hit: boolean; direct: boolean; dmg: number; shattered: boolean } {
    if (tank.hp <= 0) return { hit: false, direct: false, dmg: 0, shattered: false };
    const weapon = WEAPONS[shellType];
    const dist = Math.hypot(tank.x - bx, tank.y - 20 - by);
    if (!isDirectHullHit && dist > weapon.splashMaxRange) {
      return { hit: false, direct: false, dmg: 0, shattered: false };
    }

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
    } else if (shooter === 'enemy' && tank.id === 'player') {
      this.stats.p2DamageDealt += dmg;
      if (direct) this.stats.p2DirectHits += 1;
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

    const shattered = tank.hp <= 0;
    if (shattered) {
      this.shatterTank(tank);
    }
    return { hit: true, direct, dmg, shattered };
  }

  private spawnShockwaveRing(
    x: number,
    y: number,
    startScale: number,
    endScale: number,
    duration: number,
    tint?: number,
    alpha = 0.96,
  ): void {
    const ring = this.w(
      this.add
        .image(x, y, 'impact-shock-ring')
        .setScale(startScale)
        .setAlpha(alpha)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(49),
    );
    if (tint !== undefined) ring.setTint(tint);
    this.trackFlashSprite(ring);

    this.tweens.add({
      targets: ring,
      scale: endScale,
      alpha: 0,
      duration,
      ease: 'Cubic.easeOut',
      onComplete: () => this.untrackAndDestroyFlash(ring),
    });
  }

  private spawnFinalEmbersAndSmoke(
    x: number,
    y: number,
    smokeCount: number,
    emberCount: number,
    speedMult = 1,
  ): void {
    for (let i = 0; i < smokeCount; i++) {
      const ang = -Math.PI * (0.08 + Math.random() * 0.84);
      const spd = (45 + Math.random() * 145) * speedMult;
      const darkTint = i % 3 === 0 ? 0x1b1614 : i % 3 === 1 ? 0x2f2723 : 0x453932;
      this.spawnParticle(
        'smoke-puff',
        x + (Math.random() - 0.5) * 34,
        y + (Math.random() - 0.5) * 20,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd - 55,
        0.95 + Math.random() * 0.75,
        0.75 + Math.random() * 0.45,
        2.15 + Math.random() * 0.85,
        -0.14,
        darkTint,
        { startAlpha: 0.92 },
      );
    }

    for (let i = 0; i < emberCount; i++) {
      const ang = -Math.PI * (0.05 + Math.random() * 0.9);
      const spd = (95 + Math.random() * 290) * speedMult;
      const emberTint = i % 3 === 0 ? 0xfff0a6 : i % 3 === 1 ? 0xffa630 : 0xff5a1f;
      this.spawnParticle(
        'spark-dot',
        x + (Math.random() - 0.5) * 26,
        y + (Math.random() - 0.5) * 18,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd - 90,
        0.55 + Math.random() * 0.65,
        0.95 + Math.random() * 0.45,
        0.12,
        0.65,
        emberTint,
        { startAlpha: 1 },
      );
    }
  }

  private spawnFlyingTurretDebris(tank: TankState): void {
    const vis = this.getTankVisual(tank);
    const bx = vis?.barrel ? vis.barrel.x : tank.x;
    const by = vis?.barrel ? vis.barrel.y : tank.y - 26;
    const rot = vis?.barrel ? vis.barrel.rotation : this.getBarrelWorldRadians(tank);

    // Launch the tank's gun barrel tumbling high through the air
    const barrelPiece = this.w(
      this.add
        .image(bx, by, 'gun-barrel')
        .setScale(TANK_SCALE * 0.98)
        .setRotation(rot)
        .setTint(0x6e5f55)
        .setDepth(46),
    );
    const dir = (Math.random() < 0.5 ? -1 : 1) * (115 + Math.random() * 120);
    this.debris.push({
      sprite: barrelPiece,
      vx: dir,
      vy: -490 - Math.random() * 110,
      vr: (dir > 0 ? 1 : -1) * (8.5 + Math.random() * 5.5),
      life: 2.6,
      maxLife: 2.6,
    });

    // Launch heavy charred armor plate chunks alongside regular scrap debris
    for (let i = 0; i < 6; i++) {
      const frame = i % 4;
      const ang = -Math.PI * (0.18 + Math.random() * 0.64);
      const spd = 210 + Math.random() * 340;
      const plate = this.w(
        this.add
          .image(tank.x + (Math.random() - 0.5) * 24, tank.y - 20, 'scrap-debris', frame)
          .setScale(0.085 + Math.random() * 0.035)
          .setTint(0x4a3d36)
          .setDepth(45),
      );
      this.debris.push({
        sprite: plate,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 95,
        vr: (Math.random() - 0.5) * 14,
        life: 2.1 + Math.random() * 0.6,
        maxLife: 2.7,
      });
    }
  }

  private shatterTank(tank: TankState): void {
    if (this.destroyedTanks.has(tank)) return;
    this.destroyedTanks.add(tank);
    if (!this.isCampaignMode() || tank.id === 'player') {
      this.destroyedTankIds.add(tank.id);
    }

    const isNonFatalCampaignDefender = this.isCampaignMode() && tank.id === 'enemy';

    // 1. Stronger hit-stop freeze so the fatal impact hits with real weight
    this.hitStopFrames = isNonFatalCampaignDefender ? 4 : 7;
    if (!this.paused && !this.hitStopPausedAnims) {
      this.hitStopPausedAnims = true;
      this.anims.pauseAll();
      this.tweens.pauseAll();
    }

    // 2. Layered heavy destruction audio
    this.audio.playSfx('tank_shatter', 1.0, 0.9);
    this.audio.playSfx('explosion', 0.92, 0.72);

    // 3. Heavy multi-directional screen shake & bright impact flash
    this.triggerDirectionalShake(0.38, -0.92, isNonFatalCampaignDefender ? 24 : 34, 0.62, {
      freq: 8.5,
      crossRatio: 0.85,
      force: true,
    });
    if (!isNonFatalCampaignDefender) {
      this.finalFlashOverlay?.setVisible(true).setFillStyle(0xfff6dc, 0.78);
    }
    this.spawnImpactFlash(tank.x, tank.y - 24, 'he', {
      intensity: 1.55,
      directTank: true,
      heavyCover: false,
    });
    this.spawnShockwaveRing(tank.x, tank.y - 22, 0.24, 2.65, 420, 0xffe4a3, 0.98);

    // 4. Carve a scorched blast crater under the destroyed tank
    this.terrain.carveCrater(tank.x, tank.y - 4, 42, 'he');
    this.lighting?.spawnExplosionLight(tank.x, tank.y - 24, 'he', false, 1.42, undefined, 1.25);
    this.lighting?.checkDestructionFromBlast(
      tank.x,
      tank.y - 16,
      72,
      this.terrain,
      (lx, ly, kind) => this.spawnLightFailureSparks(lx, ly, kind),
    );

    // 5. Stage 0 primary fireball + flying turret/scrap debris + embers & billowing smoke
    const bigBoom = this.w(this.add.sprite(tank.x, tank.y - 26, 'explosion-anim').setScale(0.88).setDepth(49));
    bigBoom.play('explode');
    bigBoom.once('animationcomplete', () => bigBoom.destroy());

    this.spawnFlyingTurretDebris(tank);
    this.spawnScrapDebris(tank.x, tank.y - 18, 28, 520);
    this.spawnFinalEmbersAndSmoke(tank.x, tank.y - 22, 16, 36, 1.25);
    this.spawnCallout(
      tank.x,
      tank.y - 98,
      isNonFatalCampaignDefender ? `${tank.name} DESTROYED!` : 'TANK DESTROYED!',
      isNonFatalCampaignDefender ? '#a9e667' : '#ff5a36',
    );

    // 6. Start multi-stage destruction & dramatic smoking wreckage linger before Game Over (for duel or player death)
    this.lastImpactX = tank.x;
    this.lastImpactY = tank.y - 24;
    if (!isNonFatalCampaignDefender) {
      this.finalBlast = {
        active: true,
        tankId: tank.id,
        x: tank.x,
        y: tank.y,
        elapsed: 0,
        duration: 2.25,
        stage: 0,
        smokeTimer: 0,
        emberTimer: 0,
        flashAlpha: 0.78,
      };
    }
  }

  private updateFinalBlastSequence(dt: number): void {
    const fb = this.finalBlast;
    if (!fb) return;

    // Fade full-screen bright impact flash smoothly
    if (fb.flashAlpha > 0) {
      fb.flashAlpha = Math.max(0, fb.flashAlpha - dt * 2.15);
      if (fb.flashAlpha <= 0.001) {
        fb.flashAlpha = 0;
        this.finalFlashOverlay?.setVisible(false);
      } else {
        this.finalFlashOverlay?.setVisible(true).setFillStyle(0xfff6dc, fb.flashAlpha);
      }
    }

    // Track resting tank position in case the crater caused it to settle slightly lower
    const deadTank = fb.tankId === 'player' ? this.player : this.enemy;
    if (deadTank) {
      fb.x = deadTank.x;
      fb.y = deadTank.y;
    }

    fb.elapsed += dt;

    // Stage 1: Secondary ammo-rack detonation
    if (fb.stage === 0 && fb.elapsed >= 0.22) {
      fb.stage = 1;
      const ox = fb.x + (Math.random() - 0.5) * 44;
      const oy = fb.y - 30;
      this.audio.playSfx('explosion', 0.95, 0.82);
      this.audio.playSfx('tank_shatter', 0.72, 1.12);
      this.triggerDirectionalShake(0.88, -0.47, 26, 0.52, {
        freq: 7.5,
        crossRatio: 0.9,
        force: true,
      });
      fb.flashAlpha = Math.max(fb.flashAlpha, 0.45);
      this.finalFlashOverlay?.setVisible(true).setFillStyle(0xfff0c8, fb.flashAlpha);
      this.spawnShockwaveRing(ox, oy, 0.2, 3.15, 480, 0xffaa44, 0.92);
      this.lighting?.spawnExplosionLight(ox, oy, 'he', false, 1.38, undefined, 1.25);

      const secondBoom = this.w(this.add.sprite(ox, oy, 'explosion-anim').setScale(1.02).setDepth(50));
      secondBoom.play('explode');
      secondBoom.once('animationcomplete', () => secondBoom.destroy());

      this.spawnScrapDebris(fb.x, fb.y - 24, 14, 460);
      this.spawnFinalEmbersAndSmoke(ox, oy, 14, 30, 1.1);
    }

    // Stage 2: Final towering fireball & heavy plume
    if (fb.stage === 1 && fb.elapsed >= 0.5) {
      fb.stage = 2;
      const ox = fb.x + (Math.random() - 0.5) * 28;
      const oy = fb.y - 46;
      this.audio.playSfx('explosion', 0.88, 0.62);
      this.triggerDirectionalShake(-0.76, 0.65, 18, 0.46, {
        freq: 6.5,
        crossRatio: 0.88,
        force: true,
      });
      fb.flashAlpha = Math.max(fb.flashAlpha, 0.28);
      this.finalFlashOverlay?.setVisible(true).setFillStyle(0xffe0b2, fb.flashAlpha);
      this.spawnShockwaveRing(ox, oy, 0.18, 2.45, 440, 0xff6622, 0.84);
      this.lighting?.spawnExplosionLight(ox, oy, 'he', false, 1.35, undefined, 1.4);

      const thirdBoom = this.w(this.add.sprite(ox, oy, 'explosion-anim').setScale(1.18).setDepth(51));
      thirdBoom.play('explode');
      thirdBoom.once('animationcomplete', () => thirdBoom.destroy());

      this.spawnFinalEmbersAndSmoke(ox, oy, 18, 28, 0.95);
    }

    // Continuous billowing smoke & rising embers from the smoking wreckage
    const inLinger = fb.active && this.screen === 'playing';
    const smokeInterval = inLinger ? 0.065 : 0.14;
    const emberInterval = inLinger ? 0.085 : 0.18;

    fb.smokeTimer += dt;
    if (fb.smokeTimer >= smokeInterval) {
      fb.smokeTimer = 0;
      const windDrift = this.windAccel * 0.28;
      this.spawnParticle(
        'smoke-puff',
        fb.x + (Math.random() - 0.5) * 42,
        fb.y - 12 - Math.random() * 14,
        windDrift + (Math.random() - 0.5) * 34,
        -55 - Math.random() * 48,
        1.15 + Math.random() * 0.65,
        0.65 + Math.random() * 0.35,
        2.1 + Math.random() * 0.7,
        -0.12,
        Math.random() < 0.6 ? 0x1e1917 : 0x352c27,
        { startAlpha: inLinger ? 0.88 : 0.68 },
      );
    }

    fb.emberTimer += dt;
    if (fb.emberTimer >= emberInterval) {
      fb.emberTimer = 0;
      const windDrift = this.windAccel * 0.36;
      this.spawnParticle(
        'spark-dot',
        fb.x + (Math.random() - 0.5) * 38,
        fb.y - 14 - Math.random() * 12,
        windDrift + (Math.random() - 0.5) * 75,
        -85 - Math.random() * 95,
        0.65 + Math.random() * 0.55,
        0.75 + Math.random() * 0.35,
        0.1,
        0.22,
        Math.random() < 0.5 ? 0xffb340 : 0xff6224,
        { startAlpha: 0.95 },
      );
    }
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
    this.audio.setAcidRainActive(false);
    setTouchControls(false);

    let winner: 'player' | 'enemy';
    if (this.isCampaignMode()) {
      winner = this.campaignObjectiveReached && this.player.hp > 0 ? 'player' : 'enemy';
    } else if (this.enemy.hp <= 0 && this.player.hp > 0) {
      winner = 'player';
    } else if (this.player.hp <= 0 && this.enemy.hp > 0) {
      winner = 'enemy';
    } else {
      winner = this.gameMode === '2p' && this.activePlayer === 'enemy' ? 'player' : 'enemy';
    }

    this.stats.mode = this.gameMode;
    this.stats.winner = winner;
    const playerWon = winner === 'player';

    if (this.gameMode === '2p') {
      this.audio.playVictoryFanfare();
      return;
    }

    if (playerWon) {
      this.audio.playVictoryFanfare();
    } else {
      this.audio.playDefeatMarch();
    }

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
    const combinedRev = this.getCombinedWorldRevision();
    if (this.lastBarrierPhysRev === combinedRev) {
      return;
    }

    this.barrierSegments.sort((a, b) => b.y - a.y);
    let anyActive = false;

    for (let i = 0; i < this.barrierSegments.length; i++) {
      const seg = this.barrierSegments[i];
      if (seg.hp <= 0) {
        anyActive = true;
        continue;
      }

      const prevY = seg.y;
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
        anyActive = true;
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

      if (Math.abs(seg.y - prevY) > 0.05) {
        anyActive = true;
        this.worldStructureRevision++;
      }

      if (seg.hp > 0) {
        const segDepth = 19 + seg.level * 0.05;
        seg.sprite.setPosition(seg.x, seg.y).setDepth(segDepth);
        if (seg.shadow) {
          seg.shadow
            .setPosition(seg.x, seg.y + 1)
            .setDepth(segDepth - 0.01)
            .setVisible(seg.grounded);
        }
        const barY = seg.y - seg.height - 8;
        seg.hpBg.setPosition(seg.x, barY);
        seg.hpBar.setPosition(seg.x - 27, barY);
      }
    }

    for (let i = this.barrierSegments.length - 1; i >= 0; i--) {
      if (this.barrierSegments[i].hp <= 0) {
        this.destroyBarrierSegmentAt(i);
        anyActive = true;
      }
    }

    if (!anyActive) {
      this.lastBarrierPhysRev = this.getCombinedWorldRevision();
    }
  }

  private updateCollapsiblePropsPhysics(dt: number): void {
    const combinedRev = this.getCombinedWorldRevision();
    if (this.lastPropsPhysRev === combinedRev) {
      return;
    }

    const items = this.propItemsScratch;
    items.length = 0;
    for (let i = 0; i < this.supports.length; i++) {
      const s = this.supports[i];
      if (s.hp > 0) items.push({ kind: 'support', obj: s });
    }
    for (let i = 0; i < this.containers.length; i++) {
      const c = this.containers[i];
      if (c.hp > 0) items.push({ kind: 'container', obj: c });
    }
    for (let i = 0; i < this.armoredBlocks.length; i++) {
      const ab = this.armoredBlocks[i];
      if (ab.hp > 0) items.push({ kind: 'armored', obj: ab });
    }

    // Process lowest-to-highest across all collapsible types so multi-type stacks settle in 1 pass
    items.sort((a, b) => b.obj.y - a.obj.y);
    let anyActive = false;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const obj = item.obj;
      if (obj.hp <= 0) {
        anyActive = true;
        continue;
      }

      const prevY = obj.y;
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
            if (Math.abs(item.obj.tiltAngle) > 0.001) {
              item.obj.tiltAngle = Phaser.Math.Linear(item.obj.tiltAngle, 0, Math.min(1, dt * 14));
              anyActive = true;
            } else {
              item.obj.tiltAngle = 0;
            }
          }
        }
      } else {
        anyActive = true;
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

      if (Math.abs(obj.y - prevY) > 0.05) {
        anyActive = true;
        this.worldStructureRevision++;
      }

      if (obj.hp > 0) {
        const pDepth = Phaser.Math.Clamp(20 + (1000 - obj.y) * 0.001, 20, 21.8);
        if (item.kind === 'container') {
          item.obj.sprite.setPosition(obj.x, obj.y).setRotation(item.obj.tiltAngle).setDepth(pDepth);
          if (item.obj.shadow) {
            item.obj.shadow
              .setPosition(obj.x, obj.y + 1)
              .setRotation(item.obj.tiltAngle)
              .setDepth(pDepth - 0.0005)
              .setVisible(obj.grounded);
          }
        } else {
          obj.sprite.setPosition(obj.x, obj.y).setDepth(pDepth);
          if (obj.shadow) {
            obj.shadow
              .setPosition(obj.x, obj.y + 1)
              .setDepth(pDepth - 0.0005)
              .setVisible(obj.grounded);
          }
        }
        const barY = obj.y - obj.height - 8;
        obj.hpBg.setPosition(obj.x, barY);
        obj.hpBar.setPosition(obj.x - 25, barY);
      }
    }

    for (let i = this.supports.length - 1; i >= 0; i--) {
      if (this.supports[i].hp <= 0) {
        this.destroySupportAt(i);
        anyActive = true;
      }
    }
    for (let i = this.containers.length - 1; i >= 0; i--) {
      if (this.containers[i].hp <= 0) {
        this.destroyContainerAt(i);
        anyActive = true;
      }
    }
    for (let i = this.armoredBlocks.length - 1; i >= 0; i--) {
      if (this.armoredBlocks[i].hp <= 0) {
        this.destroyArmoredBlockAt(i);
        anyActive = true;
      }
    }

    if (!anyActive) {
      this.lastPropsPhysRev = this.getCombinedWorldRevision();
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

    const acidActive = this.acidRainRoundsLeft > 0 && this.isAcidRainAllowed();
    const windParticleDepth = this.nightMode ? 53.3 : 35;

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
      const streakTint = this.nightMode ? (acidActive ? 0xbef5b8 : 0xd0e6ff) : 0xfff2d9;
      const streakAlpha = this.nightMode ? 0.18 + strength01 * 0.24 : 0.48 + strength01 * 0.34;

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
        streakTint,
        {
          startScaleY: sy,
          endScaleY: sy * 0.65,
          startAlpha: streakAlpha,
          rotation: Math.atan2(speedY, speedX),
          depth: windParticleDepth,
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
      const dustTint = this.nightMode ? (acidActive ? 0xa4f294 : 0xc0daf8) : 0xfae9cd;
      const dustAlpha = this.nightMode ? 0.2 + strength01 * 0.22 : 0.62 + strength01 * 0.28;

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
        dustTint,
        { startAlpha: dustAlpha, depth: windParticleDepth },
      );
    }
  }

  private clearForegroundAmbientDetails(): void {
    for (let i = 0; i < this.fgBeacons.length; i++) {
      this.fgBeacons[i].core.destroy();
      this.fgBeacons[i].halo.destroy();
    }
    this.fgBeacons = [];
    this.fgVents = [];
    this.fgSparkNodes = [];
    this.lastFgAmbientRev = -1;
  }

  private buildForegroundAmbientDetails(): void {
    this.clearForegroundAmbientDetails();
    const towers = this.terrain.getTowers();
    const tunnels = this.terrain.getTunnels();
    const beaconDepth = this.nightMode ? 53.15 : 14.5;

    const addBeacon = (
      x: number,
      y: number,
      anchorX: number,
      anchorY: number,
      color: number,
      idx: number,
    ): void => {
      const halo = this.add
        .image(x, y, 'spark-dot-white')
        .setDepth(beaconDepth)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setTint(color)
        .setScale(0.85)
        .setAlpha(0.22);
      const core = this.add
        .image(x, y, 'spark-dot-white')
        .setDepth(beaconDepth + 0.02)
        .setTint(color)
        .setScale(0.28)
        .setAlpha(0.75);
      this.fgBeacons.push({
        x,
        y,
        anchorX,
        anchorY,
        color,
        phase: idx * 1.37 + 0.4,
        speed: 1.55 + (idx % 3) * 0.35,
        flickerOffset: idx * 4.13,
        alive: true,
        core,
        halo,
      });
    };

    let beaconIdx = 0;
    for (let i = 0; i < towers.length; i++) {
      const tw = towers[i];
      const topY = Math.floor(tw.baseY - tw.height);
      const towardCenter = tw.x < this.getWorldWidth() * 0.5 ? 1 : -1;

      // Subtle industrial warning beacon on tower upper shoulder
      const bx = Math.round(tw.x + towardCenter * tw.width * 0.32);
      const by = topY + 6;
      const bColor = i % 2 === 0 ? 0xffa73b : 0xff523b;
      addBeacon(bx, by, bx, topY + 14, bColor, beaconIdx++);

      // Subtle industrial steam / exhaust vent on each tower
      if (tw.style === 'smokestack') {
        this.fgVents.push({
          x: tw.x,
          y: topY - 2,
          anchorX: tw.x,
          anchorY: topY + 10,
          dirX: 0,
          timer: i * 0.45,
          interval: 0.95 + (i % 2) * 0.25,
          alive: true,
        });
      } else {
        const vx = Math.round(tw.x + towardCenter * tw.width * 0.42);
        const vy = Math.round(topY + tw.height * 0.44);
        this.fgVents.push({
          x: vx,
          y: vy,
          anchorX: Math.round(tw.x + towardCenter * tw.width * 0.2),
          anchorY: vy,
          dirX: towardCenter * 10,
          timer: 0.3 + i * 0.55,
          interval: 1.25 + (i % 3) * 0.22,
          alive: true,
        });
      }

      // Infrequent, understated micro-spark junction on weathered tower steel
      const sx = Math.round(tw.x - towardCenter * tw.width * 0.36);
      const sy = Math.round(topY + tw.height * 0.66);
      this.fgSparkNodes.push({
        x: sx,
        y: sy,
        anchorX: Math.round(tw.x - towardCenter * tw.width * 0.18),
        anchorY: sy,
        dirX: -towardCenter,
        timer: 2.2 + i * 2.7,
        interval: 5.5 + (i % 3) * 1.8,
        alive: true,
      });
    }

    // Subtle bulkhead status beacons on overpass/citadel tunnel lintels
    for (let i = 0; i < tunnels.length; i++) {
      const tun = tunnels[i];
      if (tun.kind !== 'overpass' && tun.kind !== 'citadel') continue;
      const onLeft = (tun.x0 + tun.x1) * 0.5 < this.getWorldWidth() * 0.5;
      const bx = Math.round(onLeft ? tun.x1 - 14 : tun.x0 + 14);
      const by = Math.round(tun.roofTopY + 11);
      addBeacon(bx, by, bx, by + 4, 0xffb347, beaconIdx++);
    }

    this.lastFgAmbientRev = -1;
  }

  private updateForegroundAmbientDetails(dt: number): void {
    this.fgAmbientTime += dt;
    const rev = this.getCombinedWorldRevision();
    const checkTerrain = rev !== this.lastFgAmbientRev;
    if (checkTerrain) {
      this.lastFgAmbientRev = rev;
    }

    const night = this.nightMode;
    const t = this.fgAmbientTime;

    // 1. Subtle pulsing/flickering structure warning beacons
    for (let i = 0; i < this.fgBeacons.length; i++) {
      const b = this.fgBeacons[i];
      if (!b.alive) continue;
      if (checkTerrain && !this.terrain.isSolid(b.anchorX, b.anchorY)) {
        b.alive = false;
        b.core.setVisible(false);
        b.halo.setVisible(false);
        this.spawnBurstParticles(b.x, b.y, 3, (Math.random() - 0.5) * 28, -25, true);
        continue;
      }
      const pulse = 0.5 + 0.5 * Math.sin(t * b.speed + b.phase);
      // Occasional subtle industrial electrical dip
      const flickerDip =
        Math.sin(t * 17.3 + b.flickerOffset) > 0.93 && Math.sin(t * 41.7 + b.flickerOffset) > 0.45
          ? 0.25
          : 1.0;
      const intensity = (0.38 + 0.62 * pulse) * flickerDip;
      const coreAlpha = (night ? 0.52 : 0.78) * intensity;
      const haloAlpha = (night ? 0.26 : 0.22) * intensity;
      b.core.setAlpha(coreAlpha);
      b.halo.setAlpha(haloAlpha).setScale(0.72 + 0.34 * pulse);
    }

    // 2. Understated rising steam / exhaust wisps from tower vents
    const ventDepth = night ? 53.05 : 14.2;
    const steamTint = night ? 0x6f7f96 : 0xdcd3c5;
    const steamAlpha = night ? 0.095 : 0.2;
    for (let i = 0; i < this.fgVents.length; i++) {
      const v = this.fgVents[i];
      if (!v.alive) continue;
      if (checkTerrain && !this.terrain.isSolid(v.anchorX, v.anchorY)) {
        v.alive = false;
        continue;
      }
      v.timer += dt;
      if (v.timer >= v.interval) {
        v.timer = 0;
        const windNudge = Phaser.Math.Clamp(this.windAccel * 0.32, -26, 26);
        this.spawnParticle(
          'smoke-puff',
          v.x + (Math.random() - 0.5) * 4,
          v.y,
          v.dirX + windNudge + (Math.random() - 0.5) * 6,
          -18 - Math.random() * 11,
          1.35 + Math.random() * 0.55,
          0.14 + Math.random() * 0.05,
          0.42 + Math.random() * 0.14,
          -0.02,
          steamTint,
          { startAlpha: steamAlpha, depth: ventDepth },
        );
      }
    }

    // 3. Infrequent subtle welding / loose-wire micro-sparks on weathered steel joints
    const sparkDepth = night ? 53.2 : 14.6;
    for (let i = 0; i < this.fgSparkNodes.length; i++) {
      const s = this.fgSparkNodes[i];
      if (!s.alive) continue;
      if (checkTerrain && !this.terrain.isSolid(s.anchorX, s.anchorY)) {
        s.alive = false;
        continue;
      }
      s.timer += dt;
      if (s.timer >= s.interval) {
        s.timer = 0;
        const count = 2 + (Math.random() < 0.4 ? 1 : 0);
        for (let k = 0; k < count; k++) {
          this.spawnParticle(
            'spark-dot',
            s.x,
            s.y,
            s.dirX * (16 + Math.random() * 24) + (Math.random() - 0.5) * 14,
            -12 - Math.random() * 24,
            0.32 + Math.random() * 0.22,
            0.24 + Math.random() * 0.08,
            0.05,
            0.48,
            0xffc766,
            { startAlpha: night ? 0.62 : 0.72, depth: sparkDepth },
          );
        }
      }
    }

    // 4. Gentle ambient foreground dust motes (runs even in calm wind & title screen)
    this.fgDustTimer += dt;
    if (this.fgDustTimer >= 0.68) {
      this.fgDustTimer = 0;
      const cam = this.cameras.main;
      const viewLeft = cam.worldView.x;
      const viewTop = cam.worldView.y;
      const viewW = cam.worldView.width || 1280;
      const viewH = cam.worldView.height || 720;
      const startX = viewLeft + 40 + Math.random() * Math.max(200, viewW - 80);
      const startY = viewTop + viewH * (0.28 + Math.random() * 0.55);
      const driftX = Phaser.Math.Clamp(this.windAccel * 0.42, -32, 32) + (Math.random() - 0.5) * 14;
      const driftY = -4 + (Math.random() - 0.5) * 10;
      const sc = 0.34 + Math.random() * 0.22;
      this.spawnParticle(
        'dust-mote',
        startX,
        startY,
        driftX,
        driftY,
        2.1 + Math.random() * 1.1,
        sc,
        sc * 0.6,
        0,
        night ? 0x9cb4d6 : 0xf2dfc0,
        { startAlpha: night ? 0.14 : 0.28, depth: night ? 53.1 : 14.8 },
      );
    }
  }

  private updateTankPhysics(tank: TankState, dt: number): void {
    const combinedRev = this.getCombinedWorldRevision();
    let cache = this.tankPhysCacheMap.get(tank);
    if (!cache) {
      cache = { x: NaN, y: NaN, rev: -1, targetSlope: 0 };
      this.tankPhysCacheMap.set(tank, cache);
    }
    if (
      tank.grounded &&
      tank.vy === 0 &&
      cache.rev === combinedRev &&
      cache.x === tank.x &&
      cache.y === tank.y &&
      Math.abs(tank.slopeAngle - cache.targetSlope) < 0.001
    ) {
      return;
    }

    const maxClimbUp = tank.hp > 0 ? 38 : 6;
    const support = this.terrain.querySupport(tank.x, tank.y, 44, maxClimbUp);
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
      cache.x = tank.x;
      cache.y = tank.y;
      cache.rev = combinedRev;
      cache.targetSlope = slopeAngle;
    } else {
      cache.rev = -1;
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
    const combinedRev = this.getCombinedWorldRevision();
    if (this.lastBarrelsPhysRev === combinedRev) {
      return;
    }

    let anyMoving = false;
    for (let i = 0; i < this.barrels.length; i++) {
      const b = this.barrels[i];
      const prevY = b.y;
      const support = this.terrain.querySupport(b.x, b.y, b.width * 0.45, 6);
      const cTop = this.getContainerTopUnder(b.x, b.y, b.width * 0.4);
      const groundY = cTop !== null && cTop < support.groundY ? cTop : support.groundY;
      const supported = groundY <= b.y + 3.5;

      if (supported && b.vy >= 0) {
        b.y = groundY;
        b.vy = 0;
        b.grounded = true;
      } else {
        anyMoving = true;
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
      if (Math.abs(b.y - prevY) > 0.05) {
        anyMoving = true;
      }
      const bDepth = Phaser.Math.Clamp(22 + (1000 - b.y) * 0.001, 22, 22.9);
      b.sprite.setPosition(b.x, b.y).setDepth(bDepth);
      if (b.shadow) {
        b.shadow
          .setPosition(b.x, b.y + 1)
          .setDepth(bDepth - 0.0005)
          .setVisible(b.grounded);
      }
    }

    if (!anyMoving) {
      this.lastBarrelsPhysRev = combinedRev;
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
    opts?: { startScaleY?: number; endScaleY?: number; startAlpha?: number; rotation?: number; depth?: number },
  ): void {
    const startScaleY = opts?.startScaleY ?? startScale;
    const endScaleY = opts?.endScaleY ?? endScale;
    const startAlpha = opts?.startAlpha ?? 1;
    const depth = opts?.depth ?? 35;

    let sprite = this.particlePool.pop();
    if (sprite) {
      if (sprite.texture.key !== tex) {
        sprite.setTexture(tex);
      }
      sprite
        .setVisible(true)
        .setPosition(x, y)
        .setScale(startScale, startScaleY)
        .setAlpha(startAlpha)
        .setRotation(opts?.rotation ?? 0)
        .setDepth(depth);
    } else {
      sprite = this.w(
        this.add
          .image(x, y, tex)
          .setScale(startScale, startScaleY)
          .setAlpha(startAlpha)
          .setDepth(depth),
      );
      if (opts?.rotation !== undefined) sprite.setRotation(opts.rotation);
    }

    if (tint !== undefined) sprite.setTint(tint);
    else sprite.clearTint();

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
      const sc = 0.055 + Math.random() * 0.03;
      let sprite = this.debrisPool.pop();
      if (sprite) {
        sprite
          .setVisible(true)
          .setFrame(frame)
          .setPosition(x, y)
          .setScale(sc)
          .setAlpha(1)
          .setRotation(0)
          .setDepth(36);
      } else {
        sprite = this.w(
          this.add
            .image(x, y, 'scrap-debris', frame)
            .setScale(sc)
            .setDepth(36),
        );
      }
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
    const particles = this.particles;
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        if (this.particlePool.length < 260) {
          pt.sprite.setVisible(false);
          this.particlePool.push(pt.sprite);
        } else {
          pt.sprite.destroy();
        }
        const last = particles.pop()!;
        if (i < particles.length) {
          particles[i] = last;
        }
        continue;
      }
      pt.vy += GRAVITY * pt.gravityFactor * dt;
      pt.sprite.x += pt.vx * dt;
      pt.sprite.y += pt.vy * dt;
      const t = 1 - pt.life / pt.maxLife;
      pt.sprite.setScale(
        pt.startScaleX + (pt.endScaleX - pt.startScaleX) * t,
        pt.startScaleY + (pt.endScaleY - pt.startScaleY) * t,
      );
      pt.sprite.setAlpha(pt.startAlpha * (1 - t * 0.9));
    }

    const debris = this.debris;
    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i];
      d.life -= dt;
      if (d.life <= 0 || d.sprite.y > WORLD_H + 60) {
        if (this.debrisPool.length < 80) {
          d.sprite.setVisible(false);
          this.debrisPool.push(d.sprite);
        } else {
          d.sprite.destroy();
        }
        const last = debris.pop()!;
        if (i < debris.length) {
          debris[i] = last;
        }
        continue;
      }
      d.vy += GRAVITY * dt;
      d.sprite.x += d.vx * dt;
      d.sprite.y += d.vy * dt;
      d.sprite.rotation += d.vr * dt;
      if (d.life < 0.5) {
        d.sprite.setAlpha(d.life * 2);
      }
    }
  }

  private spawnCallout(x: number, y: number, text: string, color: string): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const label = this.w(
      this.add
        .text(x, y, text, {
          fontFamily: '"ChakraPetch", sans-serif',
          fontSize: '20px',
          fontStyle: 'bold',
          color,
          resolution: dpr,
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

  private isPeekingEnemy(): boolean {
    return (
      this.screen === 'playing' &&
      this.phase === 'player_aim' &&
      !this.paused &&
      !this.isCharging &&
      (this.peekHeld || this.peekAutoTimer > 0)
    );
  }

  private cancelPeek(): void {
    this.peekHeld = false;
    this.peekAutoTimer = 0;
  }

  private updateCamera(dt: number): void {
    const cam = this.cameras.main;
    let activeProjCount = 0;
    let sumX = 0;
    let sumY = 0;
    let sumVx = 0;
    let sumVy = 0;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    for (let i = 0; i < this.projectiles.length; i++) {
      const pr = this.projectiles[i];
      if (!pr.active) continue;
      activeProjCount++;
      sumX += pr.x;
      sumY += pr.y;
      sumVx += pr.vx;
      sumVy += pr.vy;
      if (pr.x < minX) minX = pr.x;
      if (pr.x > maxX) maxX = pr.x;
      if (pr.y < minY) minY = pr.y;
    }
    const peeking = this.isPeekingEnemy();

    if (this.screen === 'title') {
      this.camTargetX = this.getWorldWidth() * 0.5;
      this.camTargetY = 560;
      this.camZoomTarget = this.baseZoom * 0.62;
    } else if (this.finalBlast) {
      this.camTargetX = Phaser.Math.Clamp(this.finalBlast.x, 420, this.getWorldWidth() - 420);
      this.camTargetY = Phaser.Math.Clamp(this.finalBlast.y - 72, 200, 680);
      this.camZoomTarget = this.baseZoom * (this.finalBlast.active ? 1.12 : 1.04);
    } else if (activeProjCount > 0) {
      const cx = sumX / activeProjCount;
      const cy = sumY / activeProjCount;
      const avx = sumVx / activeProjCount;
      const avy = sumVy / activeProjCount;

      const leadX = Phaser.Math.Clamp(avx * 0.12, -160, 160);
      const leadY = Phaser.Math.Clamp(avy * 0.08, -100, 100);
      this.camTargetX = Phaser.Math.Clamp(cx + leadX, 340, this.getWorldWidth() - 340);
      this.camTargetY = Phaser.Math.Clamp(cy + leadY, -200, 680);

      const altFactor = minY < 220 ? Phaser.Math.Clamp((220 - minY) / 600, 0, 0.22) : 0;
      const spreadFactor = activeProjCount > 1 ? Phaser.Math.Clamp((maxX - minX) / 1400, 0, 0.18) : 0;
      this.camZoomTarget = this.baseZoom * (1 - Math.max(altFactor, spreadFactor));
    } else if (this.phase === 'settling') {
      this.camTargetX = Phaser.Math.Clamp(this.lastImpactX, 420, this.getWorldWidth() - 420);
      this.camTargetY = Phaser.Math.Clamp(this.lastImpactY - 60, 200, 680);
      this.camZoomTarget = this.baseZoom;
    } else if (peeking) {
      if (this.isCampaignMode()) {
        const nearest = this.getNearestAliveEnemy();
        let peekX = this.campaignObjectiveX - 160;
        let peekY = 580;
        if (!this.campaignTerritoryEntered) {
          peekX = this.terrain.getBarrierSpec().x;
          peekY = 560;
        } else if (nearest) {
          peekX = nearest.tank.x - 160;
          peekY = nearest.tank.y - 110;
        }
        this.camTargetX = Phaser.Math.Clamp(peekX, 420, this.getWorldWidth() - 420);
        this.camTargetY = Phaser.Math.Clamp(peekY, 200, 680);
      } else {
        const oppTank = this.activePlayer === 'player' ? this.enemy : this.player;
        const offsetX = oppTank === this.enemy ? -190 : 210;
        this.camTargetX = Phaser.Math.Clamp(oppTank.x + offsetX, 420, this.getWorldWidth() - 420);
        this.camTargetY = Phaser.Math.Clamp(oppTank.y - 110, 200, 680);
      }
      this.camZoomTarget = this.baseZoom;
    } else if (
      this.phase === 'ai_turn' ||
      this.phase === 'ai_projectile' ||
      ((this.phase === 'turn_handoff' || this.phase === 'player_aim' || this.phase === 'player_projectile') &&
        this.activePlayer === 'enemy')
    ) {
      this.camTargetX = Phaser.Math.Clamp(this.enemy.x - 190, 420, this.getWorldWidth() - 420);
      this.camTargetY = Phaser.Math.Clamp(this.enemy.y - 110, 200, 680);
      this.camZoomTarget = this.baseZoom;
    } else {
      this.camTargetX = Phaser.Math.Clamp(this.player.x + 210, 420, this.getWorldWidth() - 420);
      this.camTargetY = Phaser.Math.Clamp(this.player.y - 110, 200, 680);
      this.camZoomTarget = this.baseZoom;
    }

    const lerpRate =
      activeProjCount > 0 ? Math.min(1, dt * 8.5) : peeking ? Math.min(1, dt * 6.0) : Math.min(1, dt * 4.5);
    const nextZoom = Phaser.Math.Linear(cam.zoom, this.camZoomTarget, Math.min(1, dt * 3.5));
    cam.setZoom(nextZoom);

    const curCx = cam.scrollX + cam.width * 0.5 - this.lastCamShakeX;
    const curCy = cam.scrollY + cam.height * 0.5 - this.lastCamShakeY;
    const nx = Phaser.Math.Linear(curCx, this.camTargetX, lerpRate);
    const ny = Phaser.Math.Linear(curCy, this.camTargetY, lerpRate);

    let shakeX = 0;
    let shakeY = 0;
    if (this.screen !== 'title' && this.dirShakeTimer > 0) {
      const progress = Phaser.Math.Clamp(1 - this.dirShakeTimer / Math.max(0.01, this.dirShakeDuration), 0, 1);
      const decay = Math.pow(1 - progress, 1.85);
      const osc = Math.cos(progress * Math.PI * this.dirShakeFreq);
      const perp = Math.sin(progress * Math.PI * (this.dirShakeFreq * 1.32)) * this.dirShakeCross;
      shakeX = (this.dirShakeDirX * osc - this.dirShakeDirY * perp) * this.dirShakeAmp * decay;
      shakeY = (this.dirShakeDirY * osc + this.dirShakeDirX * perp) * this.dirShakeAmp * decay;
      this.dirShakeTimer = Math.max(0, this.dirShakeTimer - dt);
      if (this.dirShakeTimer <= 0) {
        this.dirShakeAmp = 0;
      }
    } else if (this.screen === 'title' && this.dirShakeTimer > 0) {
      this.dirShakeTimer = 0;
      this.dirShakeAmp = 0;
    }

    this.lastCamShakeX = shakeX;
    this.lastCamShakeY = shakeY;
    cam.centerOn(nx + shakeX, ny + shakeY);

    // Frustum-cull off-screen 256x512 terrain chunks
    const zoom = cam.zoom || 1;
    const halfW = (cam.width / zoom) * 0.5;
    const halfH = (cam.height / zoom) * 0.5;
    const cx = cam.scrollX + cam.width * 0.5;
    const cy = cam.scrollY + cam.height * 0.5;
    this.terrain?.updateChunkCulling(cx - halfW, cy - halfH, cx + halfW, cy + halfH);
  }

  private drawAimGuide(): void {
    const show = this.screen === 'playing' && this.phase === 'player_aim';
    if (!show) {
      if (this.lastAimStaticKey !== 'hidden') {
        this.trajectoryGfx.clear();
        this.chargeRing.setVisible(false);
        this.lastAimStaticKey = 'hidden';
      }
      return;
    }

    const activeTank = this.getActiveHumanTank();
    const activeVis = this.activePlayer === 'player' ? this.playerVis : this.enemyVis;
    const activeWeapon = this.getActiveHumanWeapon();
    const weapon = WEAPONS[activeWeapon];
    const customHeHex = activeWeapon === 'he' ? this.getCustomHeShellColor(activeTank.id) : null;
    const weaponColorNum = customHeHex ? hexToNumber(customHeHex) : weapon.colorNum;
    const muzzle = this.getMuzzleWorldPos(activeTank, activeVis);

    if (!this.isCharging) {
      this.chargeRing.setVisible(false);
      const staticKey = `${Math.round(muzzle.x * 2)}:${Math.round(muzzle.y * 2)}:${Math.round(muzzle.angleRad * 500)}:${weaponColorNum}`;
      if (this.lastAimStaticKey === staticKey) {
        return;
      }
      this.lastAimStaticKey = staticKey;
      this.trajectoryGfx.clear();
      for (let i = 0; i < 5; i++) {
        const dist = (i + 1) * 16;
        const gx = muzzle.x + Math.cos(muzzle.angleRad) * dist;
        const gy = muzzle.y + Math.sin(muzzle.angleRad) * dist;
        const alpha = 0.9 - i * 0.15;
        const r = 4.2 - i * 0.45;
        this.trajectoryGfx.fillStyle(0x1b120d, alpha * 0.85);
        this.trajectoryGfx.fillCircle(gx, gy, r + 1.5);
        this.trajectoryGfx.fillStyle(weaponColorNum, alpha);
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
      activeWeapon === 'ap'
        ? 0x58d5ff
        : activeWeapon === 'acid'
          ? 0x7dff4a
          : activeWeapon === 'flare'
            ? 0xff4242
            : this.chargePower01 > 0.78 && !customHeHex
              ? 0xff4d32
              : weaponColorNum,
    );

    const chargeKey = `c:${Math.round(muzzle.x * 2)}:${Math.round(muzzle.y * 2)}:${Math.round(muzzle.angleRad * 500)}:${Math.round(this.chargePower01 * 150)}:${activeWeapon}:${Math.round(this.windAccel)}`;
    if (this.lastAimStaticKey === chargeKey) {
      return;
    }
    this.lastAimStaticKey = chargeKey;
    this.trajectoryGfx.clear();

    const power = Phaser.Math.Clamp(this.chargePower01, 0.08, 1);
    const baseSpeed = MIN_LAUNCH_SPEED + (MAX_LAUNCH_SPEED - MIN_LAUNCH_SPEED) * power;
    const speed = baseSpeed * weapon.speedMultiplier;
    let px = muzzle.x;
    let py = muzzle.y;
    let vx = Math.cos(muzzle.angleRad) * speed;
    let vy = Math.sin(muzzle.angleRad) * speed;

    const maxPreviewTime = (this.selectedWeapon === 'ap' ? 0.55 : 0.4) + power * 1.18;
    const stepDt = 0.042;
    const ptsX = this.aimPtsX;
    const ptsY = this.aimPtsY;
    const boreX = this.aimBoreX;
    const boreY = this.aimBoreY;
    let ptsLen = 1;
    let boreLen = 0;
    ptsX[0] = px;
    ptsY[0] = py;
    let hasImpact = false;
    let impactX = 0;
    let impactY = 0;
    let hasSplit = false;
    let splitX = 0;
    let splitY = 0;
    let splitVx = 0;
    let splitVy = 0;

    let penLeft = weapon.penetrationBudget;
    let inBore = false;

    for (let t = stepDt; t <= maxPreviewTime; t += stepDt) {
      const subSteps = 3;
      const subDt = stepDt / subSteps;
      let hit = false;

      if (this.selectedWeapon === 'scatter' && !hasSplit && ((t >= 0.24 && vy >= 35) || t >= 0.62)) {
        hasSplit = true;
        splitX = px;
        splitY = py;
        splitVx = vx;
        splitVy = vy;
        break;
      }

      for (let s = 0; s < subSteps; s++) {
        const prevX = px;
        const prevY = py;
        vx += this.windAccel * weapon.windFactor * subDt;
        vy += GRAVITY * weapon.gravityScale * subDt;
        px += vx * subDt;
        py += vy * subDt;

        if (px < 0 || px > this.getWorldWidth() || py > WORLD_H) {
          hit = true;
          break;
        }

        let hitObstacle = false;
        for (let i = 0; i < this.barrels.length; i++) {
          const b = this.barrels[i];
          if (Math.abs(px - b.x) <= b.width * 0.52 && Math.abs(py - (b.y - b.height * 0.5)) <= b.height * 0.52) {
            hitObstacle = true;
            break;
          }
        }
        if (hitObstacle) {
          hasImpact = true;
          impactX = px;
          impactY = py;
          hit = true;
          break;
        }

        let hitContainer = false;
        for (let i = 0; i < this.containers.length; i++) {
          const c = this.containers[i];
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
              hasImpact = true;
              impactX = px;
              impactY = py;
            }
            penLeft -= Math.hypot(px - prevX, py - prevY) * 1.4;
            if (penLeft <= 0) {
              hit = true;
              break;
            }
          } else {
            hasImpact = true;
            impactX = px;
            impactY = py;
            hit = true;
            break;
          }
        }

        let hitSupport = false;
        for (let i = 0; i < this.supports.length; i++) {
          const sup = this.supports[i];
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
              hasImpact = true;
              impactX = px;
              impactY = py;
            }
            penLeft -= Math.hypot(px - prevX, py - prevY) * 1.1;
            if (penLeft <= 0) {
              hit = true;
              break;
            }
          } else {
            hasImpact = true;
            impactX = px;
            impactY = py;
            hit = true;
            break;
          }
        }

        let hitArmored = false;
        for (let i = 0; i < this.armoredBlocks.length; i++) {
          const ab = this.armoredBlocks[i];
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
              hasImpact = true;
              impactX = px;
              impactY = py;
            }
            penLeft -= Math.hypot(px - prevX, py - prevY) * 1.05;
            if (penLeft <= 0) {
              hit = true;
              break;
            }
          } else {
            hasImpact = true;
            impactX = px;
            impactY = py;
            hit = true;
            break;
          }
        }

        let hitBarrierSeg = false;
        for (let i = 0; i < this.barrierSegments.length; i++) {
          const seg = this.barrierSegments[i];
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
              hasImpact = true;
              impactX = px;
              impactY = py;
            }
            penLeft -= Math.hypot(px - prevX, py - prevY) * 1.0;
            if (penLeft <= 0) {
              hit = true;
              break;
            }
          } else {
            hasImpact = true;
            impactX = px;
            impactY = py;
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
                hasImpact = true;
                impactX = px;
                impactY = py;
              }
              penLeft -= Math.hypot(px - prevX, py - prevY) * (mat === 4 ? 1.05 : 1.0);
              vx *= 0.992;
              vy *= 0.992;
              if (penLeft <= 0) {
                hit = true;
                break;
              }
            } else {
              hasImpact = true;
              impactX = px;
              impactY = py;
              hit = true;
              break;
            }
          }
        }
      }

      if (inBore) {
        if (boreLen < 64) {
          boreX[boreLen] = px;
          boreY[boreLen] = py;
          boreLen++;
        }
      } else if (ptsLen < 64) {
        ptsX[ptsLen] = px;
        ptsY[ptsLen] = py;
        ptsLen++;
      }
      if (hit) break;
    }

    const arcColor =
      this.selectedWeapon === 'ap'
        ? 0x58d5ff
        : this.selectedWeapon === 'acid'
          ? 0x7dff4a
          : this.selectedWeapon === 'flare'
            ? 0xff4242
            : this.selectedWeapon === 'scatter'
              ? 0xff8a4c
              : power < 0.5
                ? 0xf7cf66
                : power < 0.82
                  ? 0xff9338
                  : 0xff5238;

    const g = this.trajectoryGfx;

    // Batched 2-pass connecting curve (dark outline + colored core) instead of 80 individual strokePath calls
    if (ptsLen > 1) {
      g.lineStyle(4, 0x1b120d, 0.45);
      g.beginPath();
      g.moveTo(ptsX[0], ptsY[0]);
      for (let i = 1; i < ptsLen; i++) {
        g.lineTo(ptsX[i], ptsY[i]);
      }
      g.strokePath();

      g.lineStyle(2.2, arcColor, 0.72);
      g.beginPath();
      g.moveTo(ptsX[0], ptsY[0]);
      for (let i = 1; i < ptsLen; i++) {
        g.lineTo(ptsX[i], ptsY[i]);
      }
      g.strokePath();
    }

    // Draw trajectory beads along the predicted path
    const denom = Math.max(1, ptsLen - 1);
    for (let i = 1; i < ptsLen; i++) {
      const bx = ptsX[i];
      const by = ptsY[i];
      const frac = i / denom;
      const alpha = 0.96 - frac * 0.64;
      const radius = (this.selectedWeapon === 'ap' ? 3.8 : 4.6) - frac * 1.8;

      g.fillStyle(0x1b120d, alpha * 0.85);
      g.fillCircle(bx, by, radius + 1.4);

      g.fillStyle(i % 2 === 0 ? 0xfff5d4 : arcColor, alpha);
      g.fillCircle(bx, by, radius);
    }

    // AP bore penetration preview line through barriers/terrain
    if (this.selectedWeapon === 'ap' && boreLen > 0 && hasImpact) {
      g.lineStyle(3, 0x9cf0ff, 0.85);
      g.beginPath();
      g.moveTo(impactX, impactY);
      for (let i = 0; i < boreLen; i++) {
        g.lineTo(boreX[i], boreY[i]);
      }
      g.strokePath();

      g.fillStyle(0x58d5ff, 0.92);
      g.fillCircle(boreX[boreLen - 1], boreY[boreLen - 1], 4.5);
    }

    // Scatter spread preview rays at predicted airburst node
    if (this.selectedWeapon === 'scatter' && hasSplit) {
      g.lineStyle(3, 0x1b120d, 0.9);
      g.strokeCircle(splitX, splitY, 9);
      g.lineStyle(2, 0xffb36b, 0.95);
      g.strokeCircle(splitX, splitY, 9);

      const baseAng = Math.atan2(splitVy, splitVx);
      const baseSpd = Math.hypot(splitVx, splitVy);
      for (let bIdx = -2; bIdx <= 2; bIdx++) {
        const bAng = baseAng + bIdx * 0.105;
        const bSpd = baseSpd * (0.92 + (2 - Math.abs(bIdx)) * 0.04);
        let bx = splitX;
        let by = splitY;
        let bvx = Math.cos(bAng) * bSpd;
        let bvy = Math.sin(bAng) * bSpd;

        g.lineStyle(2, 0xff9b66, 0.72);
        g.beginPath();
        g.moveTo(bx, by);
        for (let k = 0; k < 7; k++) {
          const dtSub = 0.055;
          bvx += this.windAccel * weapon.windFactor * dtSub;
          bvy += GRAVITY * weapon.gravityScale * dtSub;
          bx += bvx * dtSub;
          by += bvy * dtSub;
          g.lineTo(bx, by);
        }
        g.strokePath();
        g.fillStyle(0xffcb85, 0.9);
        g.fillCircle(bx, by, 3.2);
      }
    }

    // Draw predicted impact reticle (plus blast-radius ring for HE / splash ring for Acid)
    if (hasImpact) {
      g.lineStyle(3, 0x1b120d, 0.85);
      g.strokeCircle(impactX, impactY, 10);
      g.lineStyle(2, arcColor, 0.95);
      g.strokeCircle(impactX, impactY, 10);

      if (this.selectedWeapon === 'he') {
        g.lineStyle(1.5, arcColor, 0.45);
        g.strokeCircle(impactX, impactY, 34);
      } else if (this.selectedWeapon === 'acid') {
        g.lineStyle(1.8, arcColor, 0.42);
        g.strokeCircle(impactX, impactY, WEAPONS.acid.splashMaxRange);
      }
    }
  }

  private syncHud(): void {
    let showSplitHint = false;
    if (this.phase === 'player_projectile') {
      for (let i = 0; i < this.projectiles.length; i++) {
        const pr = this.projectiles[i];
        if (pr.active && pr.owner === this.activePlayer && pr.shellType === 'scatter' && !pr.isBomblet && !pr.hasSplit) {
          showSplitHint = true;
          break;
        }
      }
    }

    if (this.phase !== 'player_aim' && (this.peekHeld || this.peekAutoTimer > 0)) {
      this.cancelPeek();
    }

    const canPeek = this.screen === 'playing' && this.phase === 'player_aim' && !this.paused && !this.isCharging;
    const peeking = this.isPeekingEnemy();
    let peekVisible = false;
    if (canPeek) {
      const activeTank = this.activePlayer === 'player' ? this.player : this.enemy;
      const oppTank = this.activePlayer === 'player' ? this.enemy : this.player;
      const cam = this.cameras.main;
      const wv = cam.worldView;
      const edgeMargin = 48;
      const oppOffScreen =
        wv.width > 0
          ? oppTank.x < wv.left + edgeMargin || oppTank.x > wv.right - edgeMargin
          : Math.abs(oppTank.x - activeTank.x) > 400;
      if (!peeking) {
        this.peekSide = oppTank.x >= activeTank.x ? 'right' : 'left';
      }
      peekVisible = oppOffScreen || peeking;
    }

    const peekState = this.peekStateScratch;
    peekState.visible = peekVisible;
    peekState.side = this.peekSide;
    peekState.active = peeking;

    const campaignHud = this.getCampaignHudState();
    let hudEnemyTank = this.enemy;
    if (this.isCampaignMode() && this.campaignEnemies.length > 0) {
      let sumHp = 0;
      let sumMaxHp = 0;
      for (let i = 0; i < this.campaignEnemies.length; i++) {
        sumHp += Math.max(0, this.campaignEnemies[i].hp);
        sumMaxHp += this.campaignEnemies[i].maxHp;
      }
      hudEnemyTank = { ...this.enemy, hp: sumHp, maxHp: sumMaxHp };
    }

    this.hud.updateState(
      this.screen,
      this.phase,
      this.gameMode,
      this.activePlayer,
      this.turnNumber,
      this.turnTimeLeft,
      TURN_TIME_LIMIT,
      this.player,
      hudEnemyTank,
      this.chargePower01,
      this.isCharging,
      this.stats,
      this.getWindState(),
      this.getWeatherState(),
      this.difficulty,
      this.getActiveHumanWeapon(),
      this.aiSelectedWeapon,
      showSplitHint,
      this.paused,
      this.audio.isBgmMuted(),
      this.audio.isMuted(),
      this.audio.getBgmVolume(),
      this.audio.getSfxVolume(),
      peekState,
      this.nightMode,
      campaignHud,
    );
  }

  public getDebugState(): GameDebugState {
    const firstProj = this.projectiles[0] ?? null;
    const cam = this.cameras?.main;
    const camX = cam ? Math.round(cam.scrollX + cam.width * 0.5) : Math.round(this.camTargetX);
    return {
      screen: this.screen,
      gameMode: this.gameMode,
      campaign: this.getCampaignDebugState(),
      nightMode: this.nightMode,
      lighting: this.lighting
        ? this.lighting.getDebugState()
        : {
            enabled: false,
            ambientDarkness: 0,
            acidRainDarker: false,
            totalLightsCount: 0,
            activeLightsCount: 0,
            flickeringLightsCount: 0,
            destroyedLightsCount: 0,
            shellLightsCount: 0,
            explosionLightsCount: 0,
            flaresCount: 0,
            flares: [],
            povLightActive: false,
            povLightOwner: 'none',
            lights: [],
          },
      activePlayer: this.activePlayer,
      handoffPending: this.phase === 'turn_handoff',
      phase: this.phase,
      paused: this.paused,
      muted: this.audio.isMuted(),
      bgmMuted: this.audio.isBgmMuted(),
      bgmVolume: this.audio.getBgmVolume(),
      bgmEffectiveVolume: this.audio.getEffectiveBgmVolume(),
      sfxVolume: this.audio.getSfxVolume(),
      acidRainAudio: this.audio.getAcidRainAudioState(),
      victoryFanfare: this.audio.getVictoryFanfareState(),
      defeatMarch: this.audio.getDefeatMarchState(),
      menuMarchBgm: this.audio.getMenuMarchState(),
      difficulty: this.difficulty,
      customization: { ...this.customization, p2: { ...this.customization.p2 } },
      mapVariant: this.terrain.getMapVariant(),
      mapName: this.terrain.getMapName(),
      selectedWeapon: this.getActiveHumanWeapon(),
      aiSelectedWeapon: this.aiSelectedWeapon,
      barrierIntactPct: this.terrain.getBarrierIntegrityPct(this.barrierSegments),
      armoredIntegrityPct: this.terrain.getArmoredIntegrityPct(this.armoredBlocks),
      turn: this.turnNumber,
      turnTimeLeft: Number(this.turnTimeLeft.toFixed(2)),
      turnTimeMax: TURN_TIME_LIMIT,
      wind: this.getWindState(true),
      weather: this.getWeatherState(true),
      score: Math.round(this.stats.playerDamageDealt),
      lives: Math.ceil(this.player.hp),
      isCharging: this.isCharging,
      chargePower: Number(this.chargePower01.toFixed(3)),
      isPeeking: this.isPeekingEnemy(),
      camX,
      shakeActive: this.dirShakeTimer > 0,
      shakeAmp: Number(this.dirShakeAmp.toFixed(2)),
      impactFlashCount: this.impactFlashTotal,
      lastImpactKind: this.lastImpactKind,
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
      this.hudMoveDir = 0;
      this.hudAimDir = 0;
      this.cancelPeek();
      this.splitClickQueued = false;
      this.tweens.pauseAll();
      this.anims.pauseAll();
      if (this.screen === 'playing') {
        setTouchControls(false);
      }
    } else {
      this.hitStopFrames = 0;
      this.hitStopPausedAnims = false;
      this.tweens.resumeAll();
      this.anims.resumeAll();
      if (this.screen === 'playing') {
        setTouchControls(this.phase !== 'turn_handoff');
      }
    }
    this.syncAcidRainAudio();
    if (this.hud) {
      this.syncHud();
    }
  }

  public setTestParams(
    params: Partial<{
      gameMode: GameMode;
      nightMode: boolean;
      playerHp: number;
      enemyHp: number;
      difficulty: AiDifficulty;
      windAccel: number;
      selectedWeapon: ShellType;
      mapVariant: MapVariantId;
      acidRainRoundsLeft: number;
      playerX: number;
      enemyX: number;
      tankModel: TankCustomization['tankModel'];
      mainColor: string;
      secondaryColor: string;
      shellColor: string;
      p2TankModel: TankCustomization['tankModel'];
      p2MainColor: string;
      p2SecondaryColor: string;
      p2ShellColor: string;
      unlocked: boolean;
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
    if (params.gameMode !== undefined) this.setMode(params.gameMode);
    if (params.nightMode !== undefined) this.setNightMode(params.nightMode);
    if (params.difficulty !== undefined) this.setDifficulty(params.difficulty);
    if (params.selectedWeapon !== undefined) this.selectPlayerWeapon(params.selectedWeapon);
    if (
      params.tankModel !== undefined ||
      params.mainColor !== undefined ||
      params.secondaryColor !== undefined ||
      params.shellColor !== undefined ||
      params.p2TankModel !== undefined ||
      params.p2MainColor !== undefined ||
      params.p2SecondaryColor !== undefined ||
      params.p2ShellColor !== undefined ||
      params.unlocked !== undefined
    ) {
      this.customizationTouched = true;
      this.customization = {
        ...this.customization,
        ...(params.tankModel !== undefined ? { tankModel: params.tankModel } : {}),
        ...(params.mainColor !== undefined ? { mainColor: params.mainColor } : {}),
        ...(params.secondaryColor !== undefined ? { secondaryColor: params.secondaryColor } : {}),
        ...(params.shellColor !== undefined ? { shellColor: params.shellColor } : {}),
        ...(params.unlocked !== undefined ? { unlocked: params.unlocked } : {}),
        p2: {
          ...this.customization.p2,
          ...(params.p2TankModel !== undefined ? { tankModel: params.p2TankModel } : {}),
          ...(params.p2MainColor !== undefined ? { mainColor: params.p2MainColor } : {}),
          ...(params.p2SecondaryColor !== undefined ? { secondaryColor: params.p2SecondaryColor } : {}),
          ...(params.p2ShellColor !== undefined ? { shellColor: params.p2ShellColor } : {}),
        },
      };
      this.rebuildCustomPlayerTextures();
      this.hud?.setCustomization(this.customization, false);
    }
    if (params.windAccel !== undefined) {
      this.windAccel = Phaser.Math.Clamp(params.windAccel, -WIND_ACCEL_MAX, WIND_ACCEL_MAX);
    }
    if (params.acidRainRoundsLeft !== undefined) {
      this.acidRainRoundsLeft = this.isAcidRainAllowed()
        ? Phaser.Math.Clamp(Math.round(params.acidRainRoundsLeft), 0, ACID_RAIN_MAX_ROUNDS)
        : 0;
    }
    if (params.playerX !== undefined) {
      this.player.x = Phaser.Math.Clamp(params.playerX, 80, this.getWorldWidth() - 80);
      this.player.y = this.terrain.querySupport(this.player.x, this.player.y, 44, 38).groundY;
    }
    if (params.enemyX !== undefined) {
      this.enemy.x = Phaser.Math.Clamp(params.enemyX, 80, this.getWorldWidth() - 80);
      this.enemy.y = this.terrain.querySupport(this.enemy.x, this.enemy.y, 44, 38).groundY;
    }
    if (params.playerHp !== undefined) this.player.hp = params.playerHp;
    if (params.enemyHp !== undefined) this.enemy.hp = params.enemyHp;
    if (this.player.hp <= 0 || this.enemy.hp <= 0) {
      this.triggerGameOver();
    }
    this.syncAcidRainAudio();
    this.updateAcidExposureIndicator(0);
    this.syncHud();
  }
}
