export type ScreenState = 'title' | 'playing' | 'gameover';

export type GameMode = '1p' | 'campaign' | '2p';

export type AiDifficulty = 'recruit' | 'veteran' | 'ace';

export type ShellType = 'he' | 'scatter' | 'ap' | 'acid' | 'flare';

export type MapVariantId = 'scrap_canyon' | 'twin_gantries' | 'armored_citadel' | 'sunken_depot' | 'campaign_m0';

export interface CampaignMissionConfig {
  missionId: number;
  title: string;
  mapVariant: MapVariantId;
  isNight: boolean;
  difficulty: AiDifficulty;
  noTurnTimer: boolean;
  noAcidRain: boolean;
}

export type TankModelId = 'vanguard' | 'ironclad' | 'bastion' | 'viper';

export interface PlayerTankCustomization {
  mainColor: string;
  secondaryColor: string;
  tankModel: TankModelId;
  shellColor: string;
}

export interface TankCustomization extends PlayerTankCustomization {
  unlocked: boolean;
  p2: PlayerTankCustomization;
}

export type TurnPhase =
  | 'title'
  | 'turn_handoff'
  | 'player_aim'
  | 'player_projectile'
  | 'ai_turn'
  | 'ai_projectile'
  | 'settling'
  | 'gameover';

export interface TankState {
  id: 'player' | 'enemy';
  name: string;
  x: number;
  y: number;
  vy: number;
  grounded: boolean;
  slopeAngle: number;
  barrelAngleDeg: number; // Elevation angle above horizontal (0..85)
  hp: number;
  maxHp: number;
  facing: 1 | -1;
  smokeTimer: number;
  fallStartY: number;
}

export interface BarrelObstacle {
  id: number;
  x: number;
  y: number;
  vy: number;
  grounded: boolean;
  width: number;
  height: number;
  sprite: Phaser.GameObjects.Image;
  shadow?: Phaser.GameObjects.Image;
}

export interface SupportBlock {
  id: number;
  x: number;
  y: number;
  vy: number;
  grounded: boolean;
  fallStartY: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  sprite: Phaser.GameObjects.Image;
  shadow?: Phaser.GameObjects.Image;
  hpBg: Phaser.GameObjects.Rectangle;
  hpBar: Phaser.GameObjects.Rectangle;
}

export interface ContainerBlock {
  id: number;
  x: number;
  y: number;
  vy: number;
  grounded: boolean;
  fallStartY: number;
  tiltAngle: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  variant: 'rust' | 'slate';
  sprite: Phaser.GameObjects.Image;
  shadow?: Phaser.GameObjects.Image;
  hpBg: Phaser.GameObjects.Rectangle;
  hpBar: Phaser.GameObjects.Rectangle;
}

export interface ArmoredBlockEntity {
  id: number;
  x: number;
  y: number;
  vy: number;
  grounded: boolean;
  fallStartY: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  style: 'bunker' | 'shield' | 'cap';
  sprite: Phaser.GameObjects.Image;
  shadow?: Phaser.GameObjects.Image;
  hpBg: Phaser.GameObjects.Rectangle;
  hpBar: Phaser.GameObjects.Rectangle;
}

export interface BarrierSegment {
  id: number;
  level: number;
  x: number;
  y: number;
  vy: number;
  grounded: boolean;
  fallStartY: number;
  width: number;
  baseWidth: number;
  height: number;
  hp: number;
  maxHp: number;
  sprite: Phaser.GameObjects.Image;
  shadow?: Phaser.GameObjects.Image;
  hpBg: Phaser.GameObjects.Rectangle;
  hpBar: Phaser.GameObjects.Rectangle;
}

export interface ProjectileState {
  active: boolean;
  owner: 'player' | 'enemy';
  shellType: ShellType;
  isBomblet: boolean;
  hasSplit: boolean;
  penetrationLeft: number;
  boredDistance: number;
  inSolid: boolean;
  piercedContainers: number[];
  piercedSupports: number[];
  piercedArmoredBlocks: number[];
  piercedBarrierSegments: number[];
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  ricochetCount: number;
  ricochetCooldown: number;
  trailTimer: number;
  sprite: Phaser.GameObjects.Image;
}

export interface MatchStats {
  mode: GameMode;
  nightMode: boolean;
  turns: number;
  playerShots: number;
  playerDirectHits: number;
  playerDamageDealt: number;
  p2Shots: number;
  p2DirectHits: number;
  p2DamageDealt: number;
  winner: 'player' | 'enemy' | null;
  difficulty: AiDifficulty;
}

export type ScenarioLightStatus = 'active' | 'flickering' | 'destroyed';

export interface ScenarioLightDebug {
  id: number;
  kind: 'tower' | 'tunnel';
  x: number;
  y: number;
  status: ScenarioLightStatus;
}

export interface FlareDebugState {
  id: number;
  x: number;
  y: number;
  roundsLeft: number;
  grounded: boolean;
}

export interface NightLightingDebugState {
  enabled: boolean;
  ambientDarkness: number;
  acidRainDarker: boolean;
  totalLightsCount: number;
  activeLightsCount: number;
  flickeringLightsCount: number;
  destroyedLightsCount: number;
  shellLightsCount: number;
  explosionLightsCount: number;
  flaresCount: number;
  flares: FlareDebugState[];
  povLightActive: boolean;
  povLightOwner: 'player' | 'enemy' | 'both' | 'none';
  lights: ScenarioLightDebug[];
}

export interface WindState {
  accel: number; // px/s^2 horizontal acceleration (+ right, - left)
  speedMph: number;
  direction: 'left' | 'right' | 'calm';
}

export interface WeatherState {
  type: 'clear' | 'acid_rain';
  acidRainActive: boolean;
  acidRainRoundsLeft: number;
  acidRainMaxRounds: number;
  playerExposed: boolean;
  enemyExposed: boolean;
  activeExposureWarning: boolean;
  exposureBadgeVisible?: boolean;
  exposureBadgeTimeLeft?: number;
  playerHighlightAlpha?: number;
  enemyHighlightAlpha?: number;
}

export interface AcidRainAudioState {
  active: boolean;
  playing: boolean;
  volume: number;
  targetVolume: number;
  sizzleCount: number;
  lastSizzleKind: 'none' | 'metal' | 'tank' | 'damage';
}

export interface TutorialHintState {
  id: string;
  tag: string;
  text: string;
  accent: 'amber' | 'cyan' | 'acid' | 'alert';
}

export interface CampaignHudState {
  active: boolean;
  missionId: number;
  missionTitle: string;
  objectiveText: string;
  territoryEntered: boolean;
  objectiveReached: boolean;
  enemiesAlive: number;
  enemiesTotal: number;
  noTurnTimer: boolean;
  noAcidRain: boolean;
  tutorialHint?: TutorialHintState | null;
}

export interface CampaignEnemyDebug {
  name: string;
  x: number;
  y: number;
  hp: number;
  alive: boolean;
  canSeePlayer: boolean;
  skipReason: string;
}

export interface CampaignDebugState {
  missionId: number;
  missionTitle: string;
  isNight: boolean;
  difficulty: AiDifficulty;
  worldWidth: number;
  territoryX: number;
  territoryEntered: boolean;
  objectiveX: number;
  objectiveReached: boolean;
  noTurnTimer: boolean;
  noAcidRain: boolean;
  enemiesAlive: number;
  enemiesTotal: number;
  enemies: CampaignEnemyDebug[];
  tutorialHint?: TutorialHintState | null;
}

export interface GameDebugState {
  screen: ScreenState;
  gameMode: GameMode;
  campaign?: CampaignDebugState | null;
  nightMode: boolean;
  lighting: NightLightingDebugState;
  activePlayer: 'player' | 'enemy';
  handoffPending: boolean;
  phase: TurnPhase;
  paused: boolean;
  muted: boolean;
  bgmMuted: boolean;
  bgmVolume: number;
  bgmEffectiveVolume: number;
  sfxVolume: number;
  acidRainAudio: AcidRainAudioState;
  victoryFanfare?: {
    active: boolean;
    phase: 'idle' | 'intro' | 'loop';
    loopCount: number;
    volume: number;
    trumpetActive?: boolean;
    trumpetNotesTriggered?: number;
    trumpetVolumeScale?: number;
  };
  defeatMarch?: {
    active: boolean;
    phase?: 'idle' | 'call' | 'silence';
    loopCount: number;
    volume: number;
    trumpetActive?: boolean;
    trumpetNotesTriggered?: number;
  };
  menuMarchBgm?: {
    active: boolean;
    volume: number;
  };
  difficulty: AiDifficulty;
  customization: TankCustomization;
  mapVariant: MapVariantId;
  mapName: string;
  selectedWeapon: ShellType;
  aiSelectedWeapon: ShellType;
  barrierIntactPct: number;
  armoredIntegrityPct: number;
  turn: number;
  turnTimeLeft: number;
  turnTimeMax: number;
  wind: WindState;
  weather: WeatherState;
  score: number;
  lives: number;
  isCharging: boolean;
  chargePower: number;
  isPeeking: boolean;
  camX: number;
  shakeActive: boolean;
  shakeAmp: number;
  impactFlashCount: number;
  lastImpactKind: 'none' | 'direct_tank' | 'heavy_cover' | 'terrain';
  containersCount: number;
  supportsCount: number;
  armoredBlocksCount: number;
  barrierSegmentsCount: number;
  barrelsCount: number;
  projectilesCount: number;
  containers: {
    id: number;
    x: number;
    y: number;
    hp: number;
    grounded: boolean;
  }[];
  supports: {
    id: number;
    x: number;
    y: number;
    hp: number;
    grounded: boolean;
  }[];
  armoredBlocks: {
    id: number;
    x: number;
    y: number;
    hp: number;
    style: string;
    grounded: boolean;
  }[];
  barrierSegments: {
    id: number;
    level: number;
    x: number;
    y: number;
    hp: number;
    grounded: boolean;
  }[];
  barrels: {
    id: number;
    x: number;
    y: number;
    groundY: number;
    elevationAboveGround: number;
    grounded: boolean;
  }[];
  player: {
    x: number;
    y: number;
    hp: number;
    angle: number;
    grounded: boolean;
  };
  enemy: {
    x: number;
    y: number;
    hp: number;
    angle: number;
    grounded: boolean;
  };
  projectile: {
    active: boolean;
    shellType: ShellType;
    isBomblet: boolean;
    x: number;
    y: number;
    vx: number;
    vy: number;
    ricochets: number;
  } | null;
}

export interface GameHandle {
  state: GameDebugState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setTestParams?(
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
      tankModel: TankModelId;
      mainColor: string;
      secondaryColor: string;
      shellColor: string;
      p2TankModel: TankModelId;
      p2MainColor: string;
      p2SecondaryColor: string;
      p2ShellColor: string;
      unlocked: boolean;
    }>,
  ): void;
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: {
        get<T = unknown>(key: string, defaultValue?: T): Promise<T | null>;
        set<T>(key: string, value: T): Promise<T>;
      };
      gamepad?: {
        setControls(controls: {
          dpad?: true | 'arrows' | 'wasd';
          a?: true | string | { label: string; key: string };
          b?: true | string | { label: string; key: string };
          x?: true | string | { label: string; key: string };
          y?: true | string | { label: string; key: string };
        } | null): void;
      };
      multiplayer?: unknown;
    };
  }
}
