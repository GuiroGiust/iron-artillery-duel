import Phaser from 'phaser';
import {
  applyTurretRimLighting,
  DEFAULT_CUSTOMIZATION,
  DEFAULT_P1_CUSTOMIZATION,
  DEFAULT_P2_CUSTOMIZATION,
  isSecretTankModel,
  MAIN_COLOR_SWATCHES,
  renderCustomizedShellCanvas,
  renderCustomizedTankCanvas,
  SECONDARY_COLOR_SWATCHES,
  SHELL_COLOR_SWATCHES,
  TANK_MODEL_ORDER,
  TANK_MODEL_SPECS,
} from './customization';
import {
  AiDifficulty,
  CampaignHudState,
  GameMode,
  MatchStats,
  PlayerTankCustomization,
  ScreenState,
  ShellType,
  TankCustomization,
  TankModelId,
  TankState,
  TurnPhase,
  WeatherState,
  WindState,
} from './types';
import { WEAPON_ORDER, WEAPONS } from './weapons';

export interface HudCallbacks {
  onStartGame: () => void;
  onPlayAgain: () => void;
  onSelectMode: (mode: GameMode) => void;
  onSelectNightMode: (nightMode: boolean) => void;
  onSelectDifficulty: (difficulty: AiDifficulty) => void;
  onCustomizationChanged: (custom: TankCustomization) => void;
  onConfirmHandoff: () => void;
  onSelectWeapon: (weapon: ShellType) => void;
  onToggleMute: () => boolean;
  onToggleBgmMute: () => boolean;
  onSetBgmVolume: (volume01: number, commit: boolean) => void;
  onSetSfxVolume: (volume01: number, commit: boolean) => void;
  onTogglePause: () => void;
  onResumeGame: () => void;
  onRestartMatch: () => void;
  onMainMenu: () => void;
  onFirePointerDown: () => void;
  onFirePointerUp: () => void;
  onAngleAdjust: (deltaDeg: number) => void;
  onMoveInput: (dir: -1 | 0 | 1) => void;
  onAimInput: (dir: -1 | 0 | 1) => void;
  onSplitTap?: () => void;
  onPeekStart: () => void;
  onPeekEnd: (wasQuickTap: boolean) => void;
}

const DIFFICULTY_INFO: Record<AiDifficulty, { label: string; sub: string; desc: string; colorHex: string }> = {
  recruit: {
    label: 'RECRUIT',
    sub: 'EASY',
    desc: 'RECRUIT (EASY): Wide shot spread  •  Ignores wind  •  Minimal movement',
    colorHex: '#7cb342',
  },
  veteran: {
    label: 'VETERAN',
    sub: 'MEDIUM',
    desc: 'VETERAN (MEDIUM): Moderate accuracy  •  Partial wind read  •  Adapts',
    colorHex: '#e09f3e',
  },
  ace: {
    label: 'ACE',
    sub: 'HARD',
    desc: 'ACE (HARD): Full wind ballistics  •  Obstacle clearance  •  Tactical move',
    colorHex: '#e35442',
  },
};

const WEAPON_ICON_SRC: Record<ShellType, string> = {
  he: 'assets/sprites/shell_he.png',
  scatter: 'assets/sprites/shell_scatter.png',
  ap: 'assets/sprites/shell_ap.png',
  acid: 'assets/sprites/shell_acid.png',
  flare: 'assets/sprites/shell_flare.png',
};

const SVG_ARROW_LEFT =
  '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15.5 5.5L8.5 12L15.5 18.5" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const SVG_ARROW_RIGHT =
  '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8.5 5.5L15.5 12L8.5 18.5" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const SVG_ARROW_UP =
  '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5.5 15.5L12 8.5L18.5 15.5" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const SVG_ARROW_DOWN =
  '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5.5 8.5L12 15.5L18.5 8.5" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const SVG_FULLSCREEN_ENTER =
  '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const SVG_FULLSCREEN_EXIT =
  '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

type VendorDocument = Document & {
  webkitFullscreenElement?: Element | null;
  mozFullScreenElement?: Element | null;
  msFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  mozFullScreenEnabled?: boolean;
  msFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
  mozCancelFullScreen?: () => Promise<void> | void;
  msExitFullscreen?: () => Promise<void> | void;
};

type VendorElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
  mozRequestFullScreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
};

function getFullscreenElement(): Element | null {
  const doc = document as VendorDocument;
  return (
    doc.fullscreenElement ??
    doc.webkitFullscreenElement ??
    doc.mozFullScreenElement ??
    doc.msFullscreenElement ??
    null
  );
}

export class GameHud {
  private scene: Phaser.Scene;
  private cb: HudCallbacks;
  private root: HTMLElement;

  // Top HUD
  private topBar!: HTMLElement;
  private playerPlate!: HTMLElement;
  private playerTitleEl!: HTMLElement;
  private playerHpFillEl!: HTMLElement;
  private playerHpTextEl!: HTMLElement;

  private enemyPlate!: HTMLElement;
  private enemyTitleEl!: HTMLElement;
  private enemyHpFillEl!: HTMLElement;
  private enemyHpTextEl!: HTMLElement;

  private turnBannerEl!: HTMLElement;
  private turnLabelEl!: HTMLElement;
  private turnSubEl!: HTMLElement;
  private turnTimerEl!: HTMLElement;
  private turnTimerFillEl!: HTMLElement;

  private windBadgeEl!: HTMLElement;
  private windArrowEl!: HTMLElement;
  private windSpeedEl!: HTMLElement;

  private weatherBadgeEl!: HTMLElement;
  private weatherRoundsEl!: HTMLElement;
  private objectiveBarEl!: HTMLElement;
  private objectiveTitleEl!: HTMLElement;
  private objectiveTextEl!: HTMLElement;
  private lastObjectiveKey = '';
  private tutorialHintEl!: HTMLElement;
  private tutorialHintTagEl!: HTMLElement;
  private tutorialHintTextEl!: HTMLElement;
  private lastTutorialHintKey = '';

  private bgmMuteBtn!: HTMLButtonElement;
  private muteBtn!: HTMLButtonElement;
  private pauseBtn!: HTMLButtonElement;
  private fullscreenBtn!: HTMLButtonElement;
  private titleFullscreenBtn!: HTMLButtonElement;
  private fsNoticeEl!: HTMLElement;
  private fsNoticeTimer: number | null = null;
  private lastFullscreenState: boolean | null = null;

  // Bottom HUD
  private bottomBar!: HTMLElement;
  private weaponBarEl!: HTMLElement;
  private weaponToggleBtn!: HTMLButtonElement;
  private weaponToggleIconEl!: HTMLImageElement;
  private weaponToggleTagEl!: HTMLElement;
  private weaponToggleLabelEl!: HTMLElement;
  private weaponToggleChevronEl!: HTMLElement;
  private weaponCards!: Record<
    ShellType,
    {
      btn: HTMLButtonElement;
      keyEl: HTMLElement;
      nameEl: HTMLElement;
      subEl: HTMLElement;
    }
  >;
  private angleValueEl!: HTMLElement;
  private angleMinusBtn!: HTMLButtonElement;
  private anglePlusBtn!: HTMLButtonElement;
  private powerPctEl!: HTMLElement;
  private powerFillEl!: HTMLElement;
  private powerLastMarkerEl!: HTMLElement;
  private fireBtn!: HTMLButtonElement;
  private controlsHintEl!: HTMLElement;

  // Separated Mobile Touch Controls
  private driveLeftBtn!: HTMLButtonElement;
  private driveRightBtn!: HTMLButtonElement;
  private aimDownBtn!: HTMLButtonElement;
  private aimUpBtn!: HTMLButtonElement;

  // Flight prompt
  private flightPromptEl!: HTMLButtonElement;

  // Discreet Peek-at-Enemy edge arrow button
  private peekBtn!: HTMLButtonElement;

  // Modals
  private titleBackdrop!: HTMLElement;
  private titleStageCanvas!: HTMLCanvasElement;
  private titleStageWidth = 1280;
  private titleStageHeight = 720;
  private titleSubEl!: HTMLElement;
  private modeButtons!: Record<GameMode, HTMLButtonElement>;
  private campaignBriefEl!: HTMLElement;
  private startBtn!: HTMLButtonElement;
  private lightingSectionEl!: HTMLElement;
  private dayModeBtn!: HTMLButtonElement;
  private nightModeBtn!: HTMLButtonElement;
  private diffSectionEl!: HTMLElement;
  private diffButtons!: Record<AiDifficulty, HTMLButtonElement>;
  private diffDescEl!: HTMLElement;
  private p2SectionEl!: HTMLElement;
  private p1BadgeSubEl!: HTMLElement;
  private p2BadgeSubEl!: HTMLElement;
  private titleControlsLineEl!: HTMLElement;
  private customizeBtn!: HTMLButtonElement;

  private customBackdrop!: HTMLElement;
  private customSubtitleEl!: HTMLElement;
  private customTabButtons!: Record<'p1' | 'p2', HTMLButtonElement>;
  private customPreviewCanvas!: HTMLCanvasElement;
  private customModelCountEl!: HTMLElement;
  private customModelGridEl!: HTMLElement;
  private customModelButtons!: Record<TankModelId, { btn: HTMLButtonElement; thumb: HTMLCanvasElement }>;
  private customMainValEl!: HTMLElement;
  private customSecValEl!: HTMLElement;
  private customShellValEl!: HTMLElement;
  private customMainSwatches: HTMLButtonElement[] = [];
  private customSecSwatches: HTMLButtonElement[] = [];
  private customShellSwatches: HTMLButtonElement[] = [];
  private customMainPicker!: HTMLInputElement;
  private customSecPicker!: HTMLInputElement;
  private customShellPicker!: HTMLInputElement;
  private customization: TankCustomization = {
    unlocked: DEFAULT_CUSTOMIZATION.unlocked,
    ...DEFAULT_P1_CUSTOMIZATION,
    p2: { ...DEFAULT_P2_CUSTOMIZATION },
  };
  private customTargetPlayer: 'p1' | 'p2' = 'p1';
  private customMenuOpen = false;

  private handoffBackdrop!: HTMLElement;
  private handoffCardEl!: HTMLElement;
  private handoffTurnSubEl!: HTMLElement;
  private handoffHeadingEl!: HTMLElement;
  private handoffDescEl!: HTMLElement;
  private handoffHintEl!: HTMLElement;

  private pauseBackdrop!: HTMLElement;
  private bgmVolumeSlider!: HTMLInputElement;
  private bgmVolumeValueEl!: HTMLElement;
  private sfxVolumeSlider!: HTMLInputElement;
  private sfxVolumeValueEl!: HTMLElement;

  private goBackdrop!: HTMLElement;
  private goTitleEl!: HTMLElement;
  private goSubtitleEl!: HTMLElement;
  private goStatsEl!: HTMLElement;

  // State caches to avoid redundant DOM writes
  private selectedMode: GameMode = '1p';
  private selectedNightMode = false;
  private selectedDifficulty: AiDifficulty = 'veteran';
  private selectedWeapon: ShellType = 'he';
  private lastShotPower: number | null = null;
  private lastPlayerActive: boolean | null = null;
  private lastEnemyActive: boolean | null = null;
  private lastBannerKey = '';
  private lastFireCharging: boolean | null = null;
  private lastPausedState: boolean | null = null;
  private lastBgmMutedState: boolean | null = null;
  private lastMasterMutedState: boolean | null = null;
  private lastBgmSliderKey = '';
  private lastSfxSliderKey = '';
  private lastHandoffOwner: 'player' | 'enemy' | null = null;
  private lastPlateMode: GameMode | null = null;
  private lastRenderedWindKey = '';
  private lastRenderedWeatherKey = '';
  private lastAngleStr = '';
  private lastPowerPctStr = '';
  private lastPlayerHpStr = '';
  private lastEnemyHpStr = '';
  private lastTurnSubStr = '';
  private lastTimerStr = '';
  private lastPeekVisible: boolean | null = null;
  private lastPeekSide: 'left' | 'right' | null = null;
  private lastPeekActive: boolean | null = null;
  private lastVisibilityMask = -1;
  private lastPlayerHpWidth = '';
  private lastPlayerHpLow: boolean | null = null;
  private lastEnemyHpWidth = '';
  private lastTimerColor = '';
  private lastTimerWidth = '';
  private lastTimerBgColor = '';
  private lastPowerBarColor = '';
  private lastPowerBarWidth = '';
  private lastShotMarkerVisible: boolean | null = null;
  private lastShotMarkerLeft = '';
  private lastHandoffKey = '';
  private lastGoKey = '';
  private seenTouchPointer = false;
  private isTouchLayout = false;
  private weaponBarHidden = false;

  // Active hold state for separated Drive & Aim buttons
  private activeMoveDir: -1 | 0 | 1 = 0;
  private activeAimDir: -1 | 0 | 1 = 0;
  private aimHoldTimer: number | null = null;
  private activeFirePointerId: number | null = null;
  private activePeekPointerId: number | null = null;
  private peekPressStartMs = 0;

  private pointerDetectHandler: (ev: PointerEvent) => void;
  private blurHandler: () => void;
  private fullscreenChangeHandler: () => void;

  constructor(
    scene: Phaser.Scene,
    cb: HudCallbacks,
    initialDifficulty: AiDifficulty = 'veteran',
    initialMode: GameMode = '1p',
    initialNightMode = false,
  ) {
    this.scene = scene;
    this.cb = cb;
    this.selectedDifficulty = initialDifficulty;
    this.selectedMode = initialMode;
    this.selectedNightMode = initialNightMode;

    const existingRoot = document.getElementById('hud-root');
    if (existingRoot) {
      this.root = existingRoot;
      this.root.innerHTML = '';
    } else {
      this.root = document.createElement('div');
      this.root.id = 'hud-root';
      const parent = document.getElementById('game-container') ?? document.body;
      parent.appendChild(this.root);
    }

    this.pointerDetectHandler = (ev: PointerEvent) => {
      if (ev.pointerType === 'touch' && !this.seenTouchPointer) {
        this.seenTouchPointer = true;
        const zoom = this.scene.scale.zoom || 1;
        this.layout(this.scene.scale.width * zoom, this.scene.scale.height * zoom);
      }
    };
    window.addEventListener('pointerdown', this.pointerDetectHandler, { passive: true });

    this.blurHandler = () => this.releaseAllHeldInputs();
    window.addEventListener('blur', this.blurHandler);

    this.fullscreenChangeHandler = () => this.syncFullscreenButtons();
    document.addEventListener('fullscreenchange', this.fullscreenChangeHandler);
    document.addEventListener('webkitfullscreenchange', this.fullscreenChangeHandler);
    document.addEventListener('mozfullscreenchange', this.fullscreenChangeHandler);
    document.addEventListener('MSFullscreenChange', this.fullscreenChangeHandler);

    this.buildDom();
    const initZoom = scene.scale.zoom || 1;
    this.layout(scene.scale.width * initZoom, scene.scale.height * initZoom);
  }

  public getRootObjects(): Phaser.GameObjects.GameObject[] {
    return [];
  }

  public destroy(): void {
    this.releaseAllHeldInputs();
    if (this.fsNoticeTimer !== null) {
      window.clearTimeout(this.fsNoticeTimer);
      this.fsNoticeTimer = null;
    }
    window.removeEventListener('pointerdown', this.pointerDetectHandler);
    window.removeEventListener('blur', this.blurHandler);
    document.removeEventListener('fullscreenchange', this.fullscreenChangeHandler);
    document.removeEventListener('webkitfullscreenchange', this.fullscreenChangeHandler);
    document.removeEventListener('mozfullscreenchange', this.fullscreenChangeHandler);
    document.removeEventListener('MSFullscreenChange', this.fullscreenChangeHandler);
    this.root.innerHTML = '';
  }

  private releaseAllHeldInputs(): void {
    if (this.aimHoldTimer !== null) {
      window.clearTimeout(this.aimHoldTimer);
      this.aimHoldTimer = null;
    }
    if (this.activeMoveDir !== 0) {
      this.activeMoveDir = 0;
      this.cb.onMoveInput(0);
    }
    if (this.activeAimDir !== 0) {
      this.activeAimDir = 0;
      this.cb.onAimInput(0);
    }
    if (this.activeFirePointerId !== null) {
      this.activeFirePointerId = null;
      this.cb.onFirePointerUp();
    }
    if (this.activePeekPointerId !== null) {
      this.activePeekPointerId = null;
      this.cb.onPeekEnd(false);
    }
    this.driveLeftBtn?.classList.remove('pressed');
    this.driveRightBtn?.classList.remove('pressed');
    this.aimDownBtn?.classList.remove('pressed');
    this.aimUpBtn?.classList.remove('pressed');
    this.angleMinusBtn?.classList.remove('pressed');
    this.anglePlusBtn?.classList.remove('pressed');
  }

  private el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className?: string,
    text?: string,
  ): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  private bindDriveButton(btn: HTMLButtonElement, dir: -1 | 1): void {
    let pointerId: number | null = null;
    const stop = (ev?: PointerEvent) => {
      if (pointerId === null) return;
      if (ev && ev.pointerId !== pointerId) return;
      pointerId = null;
      btn.classList.remove('pressed');
      if (this.activeMoveDir === dir) {
        this.activeMoveDir = 0;
        this.cb.onMoveInput(0);
      }
    };
    btn.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
      ev.preventDefault();
      pointerId = ev.pointerId;
      try {
        btn.setPointerCapture(ev.pointerId);
      } catch {
        // Ignore capture failure on synthetic events
      }
      btn.classList.add('pressed');
      this.activeMoveDir = dir;
      this.cb.onMoveInput(dir);
    });
    btn.addEventListener('pointerup', stop);
    btn.addEventListener('pointercancel', stop);
    btn.addEventListener('lostpointercapture', () => stop());
  }

  private bindAimButton(btn: HTMLButtonElement, dir: -1 | 1, tapStepDeg: number): void {
    let pointerId: number | null = null;
    const stop = (ev?: PointerEvent) => {
      if (pointerId === null) return;
      if (ev && ev.pointerId !== pointerId) return;
      pointerId = null;
      btn.classList.remove('pressed');
      if (this.aimHoldTimer !== null) {
        window.clearTimeout(this.aimHoldTimer);
        this.aimHoldTimer = null;
      }
      if (this.activeAimDir === dir) {
        this.activeAimDir = 0;
        this.cb.onAimInput(0);
      }
    };
    btn.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
      ev.preventDefault();
      pointerId = ev.pointerId;
      try {
        btn.setPointerCapture(ev.pointerId);
      } catch {
        // Ignore capture failure on synthetic events
      }
      btn.classList.add('pressed');
      // Immediate crisp nudge on tap
      this.cb.onAngleAdjust(dir * tapStepDeg);
      // If held, transition smoothly into continuous barrel rotation
      if (this.aimHoldTimer !== null) {
        window.clearTimeout(this.aimHoldTimer);
      }
      this.aimHoldTimer = window.setTimeout(() => {
        this.aimHoldTimer = null;
        if (pointerId !== null) {
          this.activeAimDir = dir;
          this.cb.onAimInput(dir);
        }
      }, 150);
    });
    btn.addEventListener('pointerup', stop);
    btn.addEventListener('pointercancel', stop);
    btn.addEventListener('lostpointercapture', () => stop());
  }

  private buildDom(): void {
    // === TOP HUD ===
    this.topBar = this.el('div', 'hud-top hud-hidden');

    // Player Plate
    this.playerPlate = this.el('div', 'hud-plate');
    this.playerTitleEl = this.el('div', 'hud-plate-title player', 'YOU  •  IRON VANGUARD');
    const pHpRow = this.el('div', 'hud-hp-row');
    const pTrough = this.el('div', 'hud-hp-trough');
    this.playerHpFillEl = this.el('div', 'hud-hp-fill player');
    pTrough.appendChild(this.playerHpFillEl);
    this.playerHpTextEl = this.el('div', 'hud-hp-text', '100 / 100');
    pHpRow.append(pTrough, this.playerHpTextEl);
    this.playerPlate.append(this.playerTitleEl, pHpRow);

    // Center Turn Banner + Wind Badge
    const centerCluster = this.el('div', 'hud-center');
    this.turnBannerEl = this.el('div', 'hud-turn-banner');
    this.turnLabelEl = this.el('div', 'hud-turn-label', 'YOUR TURN');
    const turnMeta = this.el('div', 'hud-turn-meta');
    this.turnSubEl = this.el('span', 'hud-turn-sub', 'TURN 1 • HE');
    this.turnTimerEl = this.el('span', 'hud-turn-timer', 'TIME 25s');
    turnMeta.append(this.turnSubEl, this.turnTimerEl);
    const timerTrough = this.el('div', 'hud-timer-trough');
    this.turnTimerFillEl = this.el('div', 'hud-timer-fill');
    timerTrough.appendChild(this.turnTimerFillEl);
    this.turnBannerEl.append(this.turnLabelEl, turnMeta, timerTrough);

    this.windBadgeEl = this.el('div', 'hud-wind-badge');
    const windTag = this.el('span', 'hud-wind-tag', 'WIND');
    this.windArrowEl = this.el('div', 'hud-wind-arrow');
    this.windSpeedEl = this.el('span', 'hud-wind-speed', 'CALM');
    this.windBadgeEl.append(windTag, this.windArrowEl, this.windSpeedEl);

    this.weatherBadgeEl = this.el('div', 'hud-weather-badge hud-hidden');
    const weatherLeft = this.el('div', 'hud-weather-left');
    const weatherIcon = this.el('span', 'hud-weather-icon');
    weatherIcon.innerHTML =
      '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" aria-hidden="true">' +
      '<path d="M5.5 3.5L3.5 9.5M10.5 2.5L8.5 8.5M15.5 4.5L13.5 10.5M7 12L5.5 16.5M12.5 12L11 16.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>' +
      '</svg>';
    const weatherLabel = this.el('span', 'hud-weather-label', 'ACID RAIN');
    weatherLeft.append(weatherIcon, weatherLabel);
    this.weatherRoundsEl = this.el('span', 'hud-weather-rounds', '2 RNDS');
    this.weatherBadgeEl.append(weatherLeft, this.weatherRoundsEl);

    this.objectiveBarEl = this.el('div', 'hud-objective-bar hud-hidden');
    this.objectiveTitleEl = this.el('div', 'hud-objective-title', 'MISSION 0  •  TUTORIAL: BREACH THE PERIMETER');
    this.objectiveTextEl = this.el('div', 'hud-objective-text', 'BREACH THE WALL & ENTER ENEMY TERRITORY');
    this.objectiveBarEl.append(this.objectiveTitleEl, this.objectiveTextEl);

    this.tutorialHintEl = this.el('div', 'hud-tutorial-hint hud-hidden');
    this.tutorialHintTagEl = this.el('div', 'hud-tutorial-tag', 'TUTORIAL 1/4  •  DIRT BARRICADE');
    this.tutorialHintTextEl = this.el(
      'div',
      'hud-tutorial-text',
      'Too steep to drive over! Blast the dirt step with Explosive [1] or Scatter [2] to climb through.',
    );
    this.tutorialHintEl.append(this.tutorialHintTagEl, this.tutorialHintTextEl);

    centerCluster.append(
      this.turnBannerEl,
      this.windBadgeEl,
      this.weatherBadgeEl,
      this.objectiveBarEl,
      this.tutorialHintEl,
    );

    // Right Cluster: Enemy Plate + Audio/Pause Buttons
    const rightCluster = this.el('div', 'hud-right');
    this.enemyPlate = this.el('div', 'hud-plate');
    this.enemyTitleEl = this.el('div', 'hud-plate-title enemy', 'AI  •  VETERAN');
    const eHpRow = this.el('div', 'hud-hp-row');
    const eTrough = this.el('div', 'hud-hp-trough');
    this.enemyHpFillEl = this.el('div', 'hud-hp-fill enemy');
    eTrough.appendChild(this.enemyHpFillEl);
    this.enemyHpTextEl = this.el('div', 'hud-hp-text', '100 / 100');
    eHpRow.append(eTrough, this.enemyHpTextEl);
    this.enemyPlate.append(this.enemyTitleEl, eHpRow);

    const utilBtns = this.el('div', 'hud-util-btns');
    this.bgmMuteBtn = this.el('button', 'hud-util-btn bgm-on', 'BGM ON');
    this.bgmMuteBtn.type = 'button';
    this.bgmMuteBtn.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
      const bgmMuted = this.cb.onToggleBgmMute();
      this.syncBgmButton(bgmMuted);
    });

    this.muteBtn = this.el('button', 'hud-util-btn', 'SFX ON');
    this.muteBtn.type = 'button';
    this.muteBtn.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
      const muted = this.cb.onToggleMute();
      this.syncMasterMuteButton(muted);
    });

    this.pauseBtn = this.el('button', 'hud-util-btn', 'PAUSE');
    this.pauseBtn.type = 'button';
    this.pauseBtn.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
      this.cb.onTogglePause();
    });

    this.fullscreenBtn = this.createFullscreenButton('hud-util-btn hud-icon-btn');

    utilBtns.append(this.bgmMuteBtn, this.muteBtn, this.pauseBtn, this.fullscreenBtn);
    rightCluster.append(this.enemyPlate, utilBtns);

    this.topBar.append(this.playerPlate, centerCluster, rightCluster);

    // === BOTTOM CONTROL BAR ===
    this.bottomBar = this.el('div', 'hud-bottom hud-hidden');

    this.weaponBarEl = this.el('div', 'weapon-bar');
    this.weaponCards = {} as GameHud['weaponCards'];
    for (const wId of WEAPON_ORDER) {
      const spec = WEAPONS[wId];
      const btn = this.el('button', 'weapon-card');
      btn.type = 'button';
      btn.dataset.weapon = wId;

      const keyEl = this.el('span', 'weapon-key', `[${spec.keyHint}]`);
      const icon = document.createElement('img');
      icon.className = 'weapon-icon';
      icon.src = WEAPON_ICON_SRC[wId];
      icon.alt = spec.name;
      icon.draggable = false;

      const textWrap = this.el('span', 'weapon-text');
      const nameEl = this.el('span', 'weapon-name', spec.name);
      const subEl = this.el('span', 'weapon-sub', spec.subtitle);
      textWrap.append(nameEl, subEl);

      btn.append(keyEl, icon, textWrap);
      btn.addEventListener('pointerdown', (ev) => {
        ev.stopPropagation();
        this.cb.onSelectWeapon(wId);
      });

      this.weaponBarEl.appendChild(btn);
      this.weaponCards[wId] = { btn, keyEl, nameEl, subEl };
    }

    const bottomMain = this.el('div', 'hud-bottom-main');

    // LEFT MOBILE TOUCH GROUP: DRIVE ONLY (Left / Right)
    const driveGroup = this.el('div', 'touch-pad-group touch-drive-group');
    driveGroup.appendChild(this.el('div', 'touch-pad-label', 'DRIVE'));
    const driveRow = this.el('div', 'touch-pad-row');
    this.driveLeftBtn = this.el('button', 'touch-action-btn');
    this.driveLeftBtn.type = 'button';
    this.driveLeftBtn.setAttribute('aria-label', 'Drive Left');
    this.driveLeftBtn.innerHTML = SVG_ARROW_LEFT;
    this.driveRightBtn = this.el('button', 'touch-action-btn');
    this.driveRightBtn.type = 'button';
    this.driveRightBtn.setAttribute('aria-label', 'Drive Right');
    this.driveRightBtn.innerHTML = SVG_ARROW_RIGHT;
    this.bindDriveButton(this.driveLeftBtn, -1);
    this.bindDriveButton(this.driveRightBtn, 1);
    driveRow.append(this.driveLeftBtn, this.driveRightBtn);
    driveGroup.appendChild(driveRow);

    // CENTER CONTROL DOCK (Barrel readout, Shot Power, Hold to Fire)
    const controlDock = this.el('div', 'control-dock');

    const barrelSection = this.el('div', 'barrel-section');
    this.angleMinusBtn = this.el('button', 'step-btn', '−');
    this.angleMinusBtn.type = 'button';
    this.angleMinusBtn.setAttribute('aria-label', 'Lower Barrel');
    this.bindAimButton(this.angleMinusBtn, -1, 2);

    const barrelReadout = this.el('div', 'barrel-readout');
    barrelReadout.appendChild(this.el('div', 'dock-label', 'BARREL'));
    this.angleValueEl = this.el('div', 'barrel-value', '45°');
    barrelReadout.appendChild(this.angleValueEl);

    this.anglePlusBtn = this.el('button', 'step-btn', '+');
    this.anglePlusBtn.type = 'button';
    this.anglePlusBtn.setAttribute('aria-label', 'Raise Barrel');
    this.bindAimButton(this.anglePlusBtn, 1, 2);

    barrelSection.append(this.angleMinusBtn, barrelReadout, this.anglePlusBtn);

    const powerSection = this.el('div', 'power-section');
    const powerHeader = this.el('div', 'power-header');
    powerHeader.appendChild(this.el('span', 'dock-label', 'SHOT POWER'));
    this.powerPctEl = this.el('span', 'power-pct', 'READY');
    powerHeader.appendChild(this.powerPctEl);

    const powerTrough = this.el('div', 'power-trough');
    this.powerFillEl = this.el('div', 'power-fill');
    this.powerLastMarkerEl = this.el('div', 'power-last-marker hud-hidden');
    powerTrough.append(this.powerFillEl, this.powerLastMarkerEl);
    powerSection.append(powerHeader, powerTrough);

    this.fireBtn = this.el('button', 'fire-btn', 'HOLD TO FIRE');
    this.fireBtn.type = 'button';
    const releaseFire = (ev?: PointerEvent) => {
      if (this.activeFirePointerId === null) return;
      if (ev && ev.pointerId !== this.activeFirePointerId) return;
      this.activeFirePointerId = null;
      this.cb.onFirePointerUp();
    };
    this.fireBtn.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
      ev.preventDefault();
      this.activeFirePointerId = ev.pointerId;
      try {
        this.fireBtn.setPointerCapture(ev.pointerId);
      } catch {
        // Ignore capture failure on synthetic events
      }
      this.cb.onFirePointerDown();
    });
    this.fireBtn.addEventListener('pointerup', releaseFire);
    this.fireBtn.addEventListener('pointercancel', releaseFire);
    this.fireBtn.addEventListener('lostpointercapture', () => releaseFire());

    controlDock.append(barrelSection, powerSection, this.fireBtn);

    // COMPACT WEAPON DRAWER TOGGLE BUTTON (hides/unhides bullet types)
    this.weaponToggleBtn = this.el('button', 'weapon-toggle-btn');
    this.weaponToggleBtn.type = 'button';
    const toggleTop = this.el('span', 'weapon-toggle-top');
    this.weaponToggleIconEl = document.createElement('img');
    this.weaponToggleIconEl.className = 'weapon-toggle-icon';
    this.weaponToggleIconEl.src = WEAPON_ICON_SRC[this.selectedWeapon];
    this.weaponToggleIconEl.alt = '';
    this.weaponToggleIconEl.draggable = false;
    this.weaponToggleTagEl = this.el('span', 'weapon-toggle-tag', WEAPONS[this.selectedWeapon].shortTag);
    toggleTop.append(this.weaponToggleIconEl, this.weaponToggleTagEl);

    const toggleAction = this.el('span', 'weapon-toggle-action');
    this.weaponToggleLabelEl = this.el('span', 'weapon-toggle-label', 'HIDE');
    this.weaponToggleChevronEl = this.el('span', 'weapon-toggle-chevron');
    this.weaponToggleChevronEl.innerHTML = SVG_ARROW_DOWN;
    toggleAction.append(this.weaponToggleLabelEl, this.weaponToggleChevronEl);

    this.weaponToggleBtn.append(toggleTop, toggleAction);
    this.weaponToggleBtn.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
    });
    this.weaponToggleBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.toggleWeaponBar();
    });

    // RIGHT MOBILE TOUCH GROUP: AIM ONLY (Down / Up), physically separated from DRIVE
    const aimGroup = this.el('div', 'touch-pad-group touch-aim-group');
    aimGroup.appendChild(this.el('div', 'touch-pad-label', 'AIM'));
    const aimRow = this.el('div', 'touch-pad-row');
    this.aimDownBtn = this.el('button', 'touch-action-btn');
    this.aimDownBtn.type = 'button';
    this.aimDownBtn.setAttribute('aria-label', 'Aim Down');
    this.aimDownBtn.innerHTML = SVG_ARROW_DOWN;
    this.aimUpBtn = this.el('button', 'touch-action-btn');
    this.aimUpBtn.type = 'button';
    this.aimUpBtn.setAttribute('aria-label', 'Aim Up');
    this.aimUpBtn.innerHTML = SVG_ARROW_UP;
    this.bindAimButton(this.aimDownBtn, -1, 1);
    this.bindAimButton(this.aimUpBtn, 1, 1);
    aimRow.append(this.aimDownBtn, this.aimUpBtn);
    aimGroup.appendChild(aimRow);

    bottomMain.append(driveGroup, controlDock, this.weaponToggleBtn, aimGroup);

    this.controlsHintEl = this.el(
      'div',
      'controls-hint',
      'A/D Move  •  W/S Aim  •  1-4 Shell  •  Hold SPACE to Fire',
    );

    this.bottomBar.append(this.weaponBarEl, bottomMain, this.controlsHintEl);

    // === FLIGHT PROMPT ===
    this.flightPromptEl = this.el('button', 'flight-prompt hud-hidden', 'PRESS SPACE OR CLICK TO SPLIT SHELL!');
    this.flightPromptEl.type = 'button';
    this.flightPromptEl.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
      this.cb.onSplitTap?.();
    });

    // === DISCREET PEEK-AT-ENEMY EDGE ARROW ===
    this.peekBtn = this.el('button', 'peek-enemy-btn peek-right hud-hidden');
    this.peekBtn.type = 'button';
    this.peekBtn.setAttribute('aria-label', 'Peek at enemy');
    this.peekBtn.title = 'Hold or click to peek at enemy';
    this.peekBtn.innerHTML = SVG_ARROW_RIGHT;
    const endPeek = (ev: PointerEvent | undefined, allowQuickTap: boolean) => {
      if (this.activePeekPointerId === null) return;
      if (ev && ev.pointerId !== this.activePeekPointerId) return;
      this.activePeekPointerId = null;
      const heldMs = performance.now() - this.peekPressStartMs;
      this.cb.onPeekEnd(allowQuickTap && heldMs < 240);
    };
    this.peekBtn.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
      ev.preventDefault();
      this.activePeekPointerId = ev.pointerId;
      this.peekPressStartMs = performance.now();
      try {
        this.peekBtn.setPointerCapture(ev.pointerId);
      } catch {
        // Ignore capture failure on synthetic events
      }
      this.cb.onPeekStart();
    });
    this.peekBtn.addEventListener('pointerup', (ev) => endPeek(ev, true));
    this.peekBtn.addEventListener('pointercancel', (ev) => endPeek(ev, false));
    this.peekBtn.addEventListener('lostpointercapture', () => endPeek(undefined, false));

    // === DEDICATED MAIN MENU SCREEN ===
    this.titleBackdrop = this.el('div', 'title-screen');

    this.titleStageCanvas = document.createElement('canvas');
    this.titleStageCanvas.className = 'title-stage-canvas';
    this.titleStageCanvas.setAttribute('aria-hidden', 'true');
    this.titleBackdrop.appendChild(this.titleStageCanvas);

    const titleHeader = this.el('header', 'title-header');
    titleHeader.appendChild(this.el('h1', 'title-hero', 'IRON ARTILLERY DUEL'));
    titleHeader.appendChild(this.el('div', 'title-hero-rule'));
    this.titleSubEl = this.el('div', 'title-hero-sub', 'TURN-BASED SCRAP YARD TANK COMBAT');
    titleHeader.appendChild(this.titleSubEl);
    this.titleBackdrop.appendChild(titleHeader);

    const titleCenterWrap = this.el('div', 'title-center-wrap');
    const titleCard = this.el('div', 'title-center-panel');

    const modeGrid = this.el('div', 'mode-grid');
    this.modeButtons = {} as GameHud['modeButtons'];
    const modeDefs: { id: GameMode; title: string; sub: string }[] = [
      { id: '1p', title: '1P VS AI', sub: 'SKIRMISH DUEL' },
      { id: 'campaign', title: 'CAMPAIGN', sub: 'MISSION 0' },
      { id: '2p', title: '2P LOCAL', sub: 'PASS & PLAY' },
    ];
    for (const m of modeDefs) {
      const btn = this.el('button', 'choice-btn');
      btn.type = 'button';
      btn.dataset.mode = m.id;
      btn.append(this.el('span', 'choice-title', m.title), this.el('span', 'choice-sub', m.sub));
      btn.addEventListener('pointerdown', (ev) => {
        ev.stopPropagation();
        this.setMode(m.id);
        this.cb.onSelectMode(m.id);
      });
      modeGrid.appendChild(btn);
      this.modeButtons[m.id] = btn;
    }
    titleCard.appendChild(modeGrid);

    this.campaignBriefEl = this.el('div', 'campaign-brief-box hud-hidden');
    this.campaignBriefEl.append(
      this.el('div', 'campaign-brief-head', 'MISSION 0 — TUTORIAL: BREACH THE PERIMETER'),
      this.el('div', 'campaign-brief-meta', 'DAYTIME  •  RECRUIT AI  •  NO TURN TIMER  •  NO ACID RAIN'),
      this.el(
        'div',
        'campaign-brief-body',
        'Hands-on training mission: learn each shell & structure, breach the perimeter wall, and reach extraction.',
      ),
    );
    titleCard.appendChild(this.campaignBriefEl);

    const lightingGrid = this.el('div', 'lighting-grid');
    this.lightingSectionEl = lightingGrid;
    this.dayModeBtn = this.el('button', 'choice-btn');
    this.dayModeBtn.type = 'button';
    this.dayModeBtn.append(
      this.el('span', 'choice-title', 'DAY BATTLE'),
      this.el('span', 'choice-sub', 'FULL VISIBILITY'),
    );
    this.dayModeBtn.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
      if (this.selectedMode === 'campaign') return;
      this.setNightMode(false);
      this.cb.onSelectNightMode(false);
    });

    this.nightModeBtn = this.el('button', 'choice-btn');
    this.nightModeBtn.type = 'button';
    this.nightModeBtn.append(
      this.el('span', 'choice-title', 'NIGHT BATTLE'),
      this.el('span', 'choice-sub', 'DARKNESS & SPOTLIGHTS'),
    );
    this.nightModeBtn.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
      if (this.selectedMode === 'campaign') return;
      this.setNightMode(true);
      this.cb.onSelectNightMode(true);
    });

    lightingGrid.append(this.dayModeBtn, this.nightModeBtn);
    titleCard.appendChild(lightingGrid);

    this.diffSectionEl = this.el('div');
    this.diffSectionEl.appendChild(this.el('div', 'modal-section-label', 'SELECT AI OPPONENT DIFFICULTY'));
    const diffGrid = this.el('div', 'diff-grid');
    this.diffButtons = {} as GameHud['diffButtons'];
    for (const diff of ['recruit', 'veteran', 'ace'] as AiDifficulty[]) {
      const info = DIFFICULTY_INFO[diff];
      const btn = this.el('button', 'choice-btn');
      btn.type = 'button';
      btn.append(this.el('span', 'choice-title', info.label), this.el('span', 'choice-sub', info.sub));
      btn.addEventListener('pointerdown', (ev) => {
        ev.stopPropagation();
        if (this.selectedMode === 'campaign') return;
        this.setDifficulty(diff);
        this.cb.onSelectDifficulty(diff);
      });
      diffGrid.appendChild(btn);
      this.diffButtons[diff] = btn;
    }
    this.diffDescEl = this.el('div', 'modal-desc', DIFFICULTY_INFO[this.selectedDifficulty].desc);
    this.diffSectionEl.append(diffGrid, this.diffDescEl);
    titleCard.appendChild(this.diffSectionEl);

    this.p2SectionEl = this.el('div', 'hud-hidden');
    this.p2SectionEl.appendChild(this.el('div', 'modal-section-label', 'LOCAL PASS-AND-PLAY MATCHUP'));
    const p2Row = this.el('div', 'p2-matchup-row');
    const p1Badge = this.el('div', 'p2-badge');
    this.p1BadgeSubEl = this.el('div', 'p2-badge-sub', 'VANGUARD  •  LEFT');
    p1Badge.append(this.el('div', 'p2-badge-title', 'PLAYER 1'), this.p1BadgeSubEl);
    const p2Vs = this.el('div', 'p2-vs', 'VS');
    const p2Badge = this.el('div', 'p2-badge p2');
    this.p2BadgeSubEl = this.el('div', 'p2-badge-sub', 'BASTION  •  RIGHT');
    p2Badge.append(this.el('div', 'p2-badge-title', 'PLAYER 2'), this.p2BadgeSubEl);
    p2Row.append(p1Badge, p2Vs, p2Badge);
    this.p2SectionEl.append(
      p2Row,
      this.el('div', 'modal-desc', 'Share this device & alternate turns  •  Timer pauses during handoff'),
    );
    titleCard.appendChild(this.p2SectionEl);

    const ctaRow = this.el('div', 'title-cta-row');
    this.startBtn = this.el('button', 'primary-btn', 'START BATTLE');
    this.startBtn.type = 'button';
    this.startBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.cb.onStartGame();
    });

    this.customizeBtn = this.el('button', 'customize-unlock-btn', 'CUSTOMIZE');
    this.customizeBtn.type = 'button';
    this.customizeBtn.setAttribute('aria-label', 'Open Tank Customization Menu');
    this.customizeBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.openCustomization();
    });

    ctaRow.append(this.startBtn, this.customizeBtn);
    titleCard.appendChild(ctaRow);

    this.titleControlsLineEl = this.el(
      'div',
      'modal-controls-line',
      'A/D MOVE   •   W/S AIM   •   1-4 SHELL   •   HOLD SPACE FIRE',
    );
    titleCard.appendChild(this.titleControlsLineEl);

    titleCenterWrap.appendChild(titleCard);
    this.titleBackdrop.appendChild(titleCenterWrap);
    this.titleBackdrop.appendChild(this.el('div', 'title-bottom-spacer'));

    // === TANK CUSTOMIZATION OVERLAY (P1 & P2 LOCAL) ===
    this.customBackdrop = this.el('div', 'hud-modal-backdrop custom-bg hud-hidden');
    const customCard = this.el('div', 'hud-modal-card custom-modal-card');
    this.customSubtitleEl = this.el('div', 'modal-sub', 'PLAYER 1 ARMOURY  •  LIVE PREVIEW');
    customCard.append(this.el('h2', 'modal-title', 'TANK CUSTOMIZATION'), this.customSubtitleEl);

    // P1 / P2 Target Selector Tabs
    const customTabs = this.el('div', 'custom-player-tabs');
    const p1TabBtn = this.el('button', 'custom-player-tab active-p1', 'PLAYER 1');
    p1TabBtn.type = 'button';
    p1TabBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.setCustomTargetPlayer('p1');
    });
    const p2TabBtn = this.el('button', 'custom-player-tab', 'PLAYER 2 (2P LOCAL)');
    p2TabBtn.type = 'button';
    p2TabBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.setCustomTargetPlayer('p2');
    });
    customTabs.append(p1TabBtn, p2TabBtn);
    this.customTabButtons = { p1: p1TabBtn, p2: p2TabBtn };
    customCard.appendChild(customTabs);

    const previewStage = this.el('div', 'custom-preview-stage');
    this.customPreviewCanvas = document.createElement('canvas');
    this.customPreviewCanvas.className = 'custom-preview-canvas';
    this.customPreviewCanvas.width = 580;
    this.customPreviewCanvas.height = 118;
    previewStage.appendChild(this.customPreviewCanvas);
    customCard.appendChild(previewStage);

    // Tank Model Selector (Vanguard & Bastion by default; Ironclad & Viper last and hidden until unlocked)
    const modelSection = this.el('div', 'custom-section');
    const modelHeader = this.el('div', 'custom-section-header');
    this.customModelCountEl = this.el('span', 'custom-section-val', '2 CHASSIS');
    modelHeader.append(this.el('span', 'custom-section-title', 'TANK MODEL'), this.customModelCountEl);
    this.customModelGridEl = this.el('div', 'custom-model-grid two-cols');
    this.customModelButtons = {} as GameHud['customModelButtons'];
    for (const mId of TANK_MODEL_ORDER) {
      const spec = TANK_MODEL_SPECS[mId];
      const btn = this.el('button', 'custom-model-btn');
      btn.type = 'button';
      btn.dataset.model = mId;

      const thumb = document.createElement('canvas');
      thumb.className = 'custom-model-thumb';
      thumb.width = 160;
      thumb.height = 74;

      const nameEl = this.el('span', 'custom-model-name', spec.name);
      const roleEl = this.el('span', 'custom-model-role', spec.role);
      btn.append(thumb, nameEl, roleEl);
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (!this.customization.unlocked && isSecretTankModel(mId)) return;
        this.applyCustomizationEdit({ tankModel: mId });
      });
      this.customModelGridEl.appendChild(btn);
      this.customModelButtons[mId] = { btn, thumb };
    }
    modelSection.append(modelHeader, this.customModelGridEl);
    customCard.appendChild(modelSection);

    // Helper to build a color swatch + native color picker section
    const buildColorSection = (
      title: string,
      swatches: { name: string; hex: string }[],
      targetField: 'mainColor' | 'secondaryColor' | 'shellColor',
      ariaLabel: string,
    ): { section: HTMLElement; valEl: HTMLElement; buttons: HTMLButtonElement[]; picker: HTMLInputElement } => {
      const section = this.el('div', 'custom-section');
      const header = this.el('div', 'custom-section-header');
      const valEl = this.el('span', 'custom-section-val', '');
      header.append(this.el('span', 'custom-section-title', title), valEl);

      const row = this.el('div', 'custom-swatch-row');
      const buttons: HTMLButtonElement[] = [];
      for (const sw of swatches) {
        const sBtn = this.el('button', 'custom-swatch-btn');
        sBtn.type = 'button';
        sBtn.dataset.hex = sw.hex.toLowerCase();
        sBtn.style.backgroundColor = sw.hex;
        sBtn.title = sw.name;
        sBtn.setAttribute('aria-label', `${ariaLabel}: ${sw.name}`);
        sBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          this.applyCustomizationEdit({ [targetField]: sw.hex.toLowerCase() });
        });
        row.appendChild(sBtn);
        buttons.push(sBtn);
      }

      const pickerWrap = this.el('label', 'custom-picker-wrap');
      const picker = document.createElement('input');
      picker.type = 'color';
      picker.className = 'custom-color-input';
      picker.setAttribute('aria-label', `Custom ${ariaLabel}`);
      picker.addEventListener('pointerdown', (ev) => ev.stopPropagation());
      picker.addEventListener('input', (ev) => {
        ev.stopPropagation();
        this.applyCustomizationEdit({ [targetField]: picker.value.toLowerCase() });
      });
      pickerWrap.append(picker, this.el('span', 'custom-picker-label', 'CUSTOM'));
      row.appendChild(pickerWrap);

      section.append(header, row);
      return { section, valEl, buttons, picker };
    };

    const mainSec = buildColorSection('TANK MAIN COLOUR', MAIN_COLOR_SWATCHES, 'mainColor', 'Main Tank Colour');
    this.customMainValEl = mainSec.valEl;
    this.customMainSwatches = mainSec.buttons;
    this.customMainPicker = mainSec.picker;

    const secSec = buildColorSection('TANK SECONDARY COLOUR', SECONDARY_COLOR_SWATCHES, 'secondaryColor', 'Secondary Tank Colour');
    this.customSecValEl = secSec.valEl;
    this.customSecSwatches = secSec.buttons;
    this.customSecPicker = secSec.picker;

    const shellSec = buildColorSection('EXPLOSIVE SHELL COLOUR', SHELL_COLOR_SWATCHES, 'shellColor', 'Explosive Shell Colour');
    this.customShellValEl = shellSec.valEl;
    this.customShellSwatches = shellSec.buttons;
    this.customShellPicker = shellSec.picker;

    customCard.append(mainSec.section, secSec.section, shellSec.section);

    const customFooter = this.el('div', 'custom-footer-row');
    const resetBtn = this.el('button', 'secondary-btn', 'RESET TO DEFAULT');
    resetBtn.type = 'button';
    resetBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const defaults = this.customTargetPlayer === 'p1' ? DEFAULT_P1_CUSTOMIZATION : DEFAULT_P2_CUSTOMIZATION;
      this.applyCustomizationEdit({ ...defaults });
    });

    const backBtn = this.el('button', 'customize-unlock-btn', 'BACK TO MENU');
    backBtn.type = 'button';
    backBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.closeCustomization();
    });

    customFooter.append(resetBtn, backBtn);
    customCard.appendChild(customFooter);
    this.customBackdrop.appendChild(customCard);

    // === 2P TURN HANDOFF OVERLAY ===
    this.handoffBackdrop = this.el('div', 'hud-modal-backdrop hud-hidden');
    this.handoffCardEl = this.el('div', 'hud-modal-card compact handoff-p1');
    this.handoffTurnSubEl = this.el('div', 'modal-sub', 'PASS & PLAY  •  TURN 1');
    this.handoffHeadingEl = this.el('h2', 'modal-title', "PLAYER 1'S TURN");
    this.handoffHeadingEl.style.marginTop = '10px';
    this.handoffHeadingEl.style.fontSize = '32px';
    this.handoffDescEl = this.el('div', 'modal-desc', 'Pass controls to Player 1 (Blue Tank)  •  Timer paused');
    const handoffBtn = this.el('button', 'primary-btn', 'READY / START TURN');
    handoffBtn.type = 'button';
    handoffBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.cb.onConfirmHandoff();
    });
    this.handoffHintEl = this.el('div', 'modal-hint', 'PRESS SPACE OR ENTER TO BEGIN TURN');
    this.handoffCardEl.append(
      this.handoffTurnSubEl,
      this.handoffHeadingEl,
      this.handoffDescEl,
      handoffBtn,
      this.handoffHintEl,
    );
    this.handoffBackdrop.appendChild(this.handoffCardEl);

    // === PAUSE OVERLAY ===
    this.pauseBackdrop = this.el('div', 'hud-modal-backdrop pause-bg hud-hidden');
    const pauseCard = this.el('div', 'hud-modal-card compact');
    pauseCard.append(
      this.el('h2', 'modal-title', 'PAUSED'),
      this.el('div', 'modal-sub', 'BATTLE SUSPENDED  •  ESC OR P TO RESUME'),
    );

    const audioPanel = this.el('div', 'pause-audio-panel');

    const bgmRow = this.el('div', 'volume-row');
    const bgmHeader = this.el('div', 'volume-row-header');
    const bgmLabel = this.el('label', 'volume-label', 'BGM VOLUME');
    bgmLabel.htmlFor = 'pause-bgm-slider';
    this.bgmVolumeValueEl = this.el('span', 'volume-value', '80%');
    bgmHeader.append(bgmLabel, this.bgmVolumeValueEl);

    this.bgmVolumeSlider = document.createElement('input');
    this.bgmVolumeSlider.id = 'pause-bgm-slider';
    this.bgmVolumeSlider.type = 'range';
    this.bgmVolumeSlider.className = 'volume-slider';
    this.bgmVolumeSlider.min = '0';
    this.bgmVolumeSlider.max = '100';
    this.bgmVolumeSlider.step = '1';
    this.bgmVolumeSlider.value = '80';
    this.bgmVolumeSlider.style.setProperty('--vol-pct', '80%');
    this.bgmVolumeSlider.setAttribute('aria-label', 'BGM Volume');
    this.bgmVolumeSlider.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    this.bgmVolumeSlider.addEventListener('input', (ev) => {
      ev.stopPropagation();
      const val01 = Number(this.bgmVolumeSlider.value) / 100;
      this.cb.onSetBgmVolume(val01, false);
    });
    this.bgmVolumeSlider.addEventListener('change', (ev) => {
      ev.stopPropagation();
      const val01 = Number(this.bgmVolumeSlider.value) / 100;
      this.cb.onSetBgmVolume(val01, true);
    });
    bgmRow.append(bgmHeader, this.bgmVolumeSlider);

    const sfxRow = this.el('div', 'volume-row');
    const sfxHeader = this.el('div', 'volume-row-header');
    const sfxLabel = this.el('label', 'volume-label', 'SFX VOLUME');
    sfxLabel.htmlFor = 'pause-sfx-slider';
    this.sfxVolumeValueEl = this.el('span', 'volume-value', '50%');
    sfxHeader.append(sfxLabel, this.sfxVolumeValueEl);

    this.sfxVolumeSlider = document.createElement('input');
    this.sfxVolumeSlider.id = 'pause-sfx-slider';
    this.sfxVolumeSlider.type = 'range';
    this.sfxVolumeSlider.className = 'volume-slider';
    this.sfxVolumeSlider.min = '0';
    this.sfxVolumeSlider.max = '100';
    this.sfxVolumeSlider.step = '1';
    this.sfxVolumeSlider.value = '50';
    this.sfxVolumeSlider.style.setProperty('--vol-pct', '50%');
    this.sfxVolumeSlider.setAttribute('aria-label', 'SFX Volume');
    this.sfxVolumeSlider.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    this.sfxVolumeSlider.addEventListener('input', (ev) => {
      ev.stopPropagation();
      const val01 = Number(this.sfxVolumeSlider.value) / 100;
      this.cb.onSetSfxVolume(val01, false);
    });
    this.sfxVolumeSlider.addEventListener('change', (ev) => {
      ev.stopPropagation();
      const val01 = Number(this.sfxVolumeSlider.value) / 100;
      this.cb.onSetSfxVolume(val01, true);
    });
    sfxRow.append(sfxHeader, this.sfxVolumeSlider);

    audioPanel.append(bgmRow, sfxRow);
    pauseCard.appendChild(audioPanel);

    const pauseBtns = this.el('div', 'modal-btn-stack');
    const resumeBtn = this.el('button', 'primary-btn', 'RESUME');
    resumeBtn.type = 'button';
    resumeBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.cb.onResumeGame();
    });
    const restartBtn = this.el('button', 'secondary-btn', 'RESTART MATCH');
    restartBtn.type = 'button';
    restartBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.cb.onRestartMatch();
    });
    const menuBtn = this.el('button', 'secondary-btn', 'MAIN MENU');
    menuBtn.type = 'button';
    menuBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.cb.onMainMenu();
    });
    pauseBtns.append(resumeBtn, restartBtn, menuBtn);
    pauseCard.appendChild(pauseBtns);
    this.pauseBackdrop.appendChild(pauseCard);

    // === GAME OVER OVERLAY ===
    this.goBackdrop = this.el('div', 'hud-modal-backdrop go-bg hud-hidden');
    const goCard = this.el('div', 'hud-modal-card go-modal-card');
    this.goTitleEl = this.el('h2', 'modal-title', 'VICTORY');
    this.goSubtitleEl = this.el('div', 'modal-sub', 'ENEMY TANK SHATTERED INTO SCRAP');
    this.goStatsEl = this.el('div', 'go-stats', '');
    const goBtns = this.el('div', 'modal-btn-stack');
    const playAgainBtn = this.el('button', 'primary-btn', 'PLAY AGAIN');
    playAgainBtn.type = 'button';
    playAgainBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.cb.onPlayAgain();
    });
    const goMenuBtn = this.el('button', 'secondary-btn', 'MAIN MENU');
    goMenuBtn.type = 'button';
    goMenuBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.cb.onMainMenu();
    });
    goBtns.append(playAgainBtn, goMenuBtn);
    goCard.append(this.goTitleEl, this.goSubtitleEl, this.goStatsEl, goBtns);
    this.goBackdrop.appendChild(goCard);

    this.titleFullscreenBtn = this.createFullscreenButton('hud-util-btn hud-icon-btn hud-fs-floating');
    this.fsNoticeEl = this.el('div', 'hud-fs-notice', '');
    this.fsNoticeEl.setAttribute('role', 'status');
    this.fsNoticeEl.setAttribute('aria-live', 'polite');

    this.root.append(
      this.topBar,
      this.bottomBar,
      this.flightPromptEl,
      this.peekBtn,
      this.titleBackdrop,
      this.customBackdrop,
      this.handoffBackdrop,
      this.pauseBackdrop,
      this.goBackdrop,
      this.titleFullscreenBtn,
      this.fsNoticeEl,
    );

    this.refreshModeButtons();
    this.refreshNightButtons();
    this.refreshDifficultyButtons();
    this.refreshCustomizationUi(false);
    this.refreshWeaponCards(false);
    this.syncBgmButton(false);
    this.syncMasterMuteButton(false);
    this.syncPauseButton(false);
    this.syncFullscreenButtons(true);
  }

  public setCustomization(custom: TankCustomization, animateUnlock = false): void {
    const wasUnlocked = this.customization.unlocked;
    this.customization = {
      ...custom,
      p2: { ...custom.p2 },
    };
    this.refreshCustomizationUi(animateUnlock && !wasUnlocked && custom.unlocked);
    this.refreshWeaponCards(false);
    this.renderTitleStage();
  }

  public isCustomizationOpen(): boolean {
    return this.customMenuOpen;
  }

  public openCustomization(): void {
    this.customMenuOpen = true;
    this.titleBackdrop.classList.add('hud-hidden');
    this.customBackdrop.classList.remove('hud-hidden');
    this.refreshCustomizationUi(false);
  }

  public closeCustomization(): void {
    if (!this.customMenuOpen) return;
    this.customMenuOpen = false;
    this.customBackdrop.classList.add('hud-hidden');
    this.titleBackdrop.classList.remove('hud-hidden');
    this.renderTitleStage();
  }

  private setCustomTargetPlayer(target: 'p1' | 'p2'): void {
    if (this.customTargetPlayer === target) return;
    this.customTargetPlayer = target;
    this.refreshCustomizationUi(false);
  }

  private getActiveCustomProfile(): PlayerTankCustomization {
    return this.customTargetPlayer === 'p1' ? this.customization : this.customization.p2;
  }

  private applyCustomizationEdit(patch: Partial<PlayerTankCustomization>): void {
    if (this.customTargetPlayer === 'p1') {
      this.customization = {
        ...this.customization,
        ...patch,
        p2: { ...this.customization.p2 },
      };
    } else {
      this.customization = {
        ...this.customization,
        p2: {
          ...this.customization.p2,
          ...patch,
        },
      };
    }
    this.refreshCustomizationUi(false);
    this.refreshWeaponCards(false);
    this.renderTitleStage();
    this.cb.onCustomizationChanged({
      ...this.customization,
      p2: { ...this.customization.p2 },
    });
  }

  private getTankSpriteSources(): {
    vanguard: HTMLImageElement | HTMLCanvasElement | null;
    ironclad: HTMLImageElement | HTMLCanvasElement | null;
    bastion: HTMLImageElement | HTMLCanvasElement | null;
    viper: HTMLImageElement | HTMLCanvasElement | null;
    barrel: HTMLImageElement | HTMLCanvasElement | null;
    shellHe: HTMLImageElement | HTMLCanvasElement | null;
  } {
    const getSrc = (key: string): HTMLImageElement | HTMLCanvasElement | null => {
      if (!this.scene?.textures?.exists(key)) return null;
      const img = this.scene.textures.get(key).getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined;
      return img ?? null;
    };
    return {
      vanguard: getSrc('player-hull'),
      ironclad: getSrc('enemy-hull'),
      bastion: getSrc('bastion-hull'),
      viper: getSrc('viper-hull'),
      barrel: getSrc('gun-barrel'),
      shellHe: getSrc('shell-he'),
    };
  }

  private refreshCustomizationUi(animateUnlock: boolean): void {
    if (!this.customizeBtn) return;
    const unlocked = this.customization.unlocked;
    // CUSTOMIZE button is always available from the beginning
    this.customizeBtn.classList.remove('hud-hidden');
    if (animateUnlock && unlocked) {
      this.customizeBtn.classList.remove('just-unlocked');
      // Force reflow so keyframe animation replays cleanly
      void this.customizeBtn.offsetWidth;
      this.customizeBtn.classList.add('just-unlocked');
    }

    // Update 2P matchup chassis labels on title screen
    if (this.p1BadgeSubEl) {
      this.p1BadgeSubEl.textContent = `${TANK_MODEL_SPECS[this.customization.tankModel].name}  •  LEFT`;
    }
    if (this.p2BadgeSubEl) {
      this.p2BadgeSubEl.textContent = `${TANK_MODEL_SPECS[this.customization.p2.tankModel].name}  •  RIGHT`;
    }

    const isP1 = this.customTargetPlayer === 'p1';
    const activeProfile = this.getActiveCustomProfile();

    if (this.customSubtitleEl) {
      this.customSubtitleEl.textContent = isP1
        ? 'PLAYER 1 ARMOURY  •  LIVE PREVIEW'
        : 'PLAYER 2 ARMOURY (2P LOCAL)  •  LIVE PREVIEW';
    }
    if (this.customTabButtons) {
      this.customTabButtons.p1.classList.toggle('active-p1', isP1);
      this.customTabButtons.p1.classList.remove('active-p2');
      this.customTabButtons.p2.classList.toggle('active-p2', !isP1);
      this.customTabButtons.p2.classList.remove('active-p1');
    }

    if (this.customModelCountEl) {
      this.customModelCountEl.textContent = unlocked ? '4 CHASSIS' : '2 CHASSIS';
    }
    if (this.customModelGridEl) {
      this.customModelGridEl.classList.toggle('two-cols', !unlocked);
    }

    for (const mId of TANK_MODEL_ORDER) {
      const entry = this.customModelButtons?.[mId];
      if (entry) {
        const hidden = !unlocked && isSecretTankModel(mId);
        entry.btn.classList.toggle('hud-hidden', hidden);
        entry.btn.classList.toggle('selected', activeProfile.tankModel === mId);
      }
    }

    if (this.customMainValEl) {
      this.customMainValEl.textContent = activeProfile.mainColor.toUpperCase();
      this.customMainPicker.value = activeProfile.mainColor;
      for (const b of this.customMainSwatches) {
        b.classList.toggle('selected', b.dataset.hex === activeProfile.mainColor.toLowerCase());
      }
    }
    if (this.customSecValEl) {
      this.customSecValEl.textContent = activeProfile.secondaryColor.toUpperCase();
      this.customSecPicker.value = activeProfile.secondaryColor;
      for (const b of this.customSecSwatches) {
        b.classList.toggle('selected', b.dataset.hex === activeProfile.secondaryColor.toLowerCase());
      }
    }
    if (this.customShellValEl) {
      this.customShellValEl.textContent = activeProfile.shellColor.toUpperCase();
      this.customShellPicker.value = activeProfile.shellColor;
      for (const b of this.customShellSwatches) {
        b.classList.toggle('selected', b.dataset.hex === activeProfile.shellColor.toLowerCase());
      }
    }

    if (this.customMenuOpen) {
      this.renderModelThumbnails();
      this.renderCustomizationPreview();
    }
  }

  private renderModelThumbnails(): void {
    const sources = this.getTankSpriteSources();
    const activeProfile = this.getActiveCustomProfile();
    const scratch = document.createElement('canvas');
    scratch.width = 512;
    scratch.height = 256;
    const sctx = scratch.getContext('2d');
    if (!sctx) return;

    for (const mId of TANK_MODEL_ORDER) {
      if (!this.customization.unlocked && isSecretTankModel(mId)) continue;
      const entry = this.customModelButtons?.[mId];
      if (!entry) continue;
      const tctx = entry.thumb.getContext('2d');
      if (!tctx) continue;

      renderCustomizedTankCanvas(
        sctx,
        {
          tankModel: mId,
          mainColor: activeProfile.mainColor,
          secondaryColor: activeProfile.secondaryColor,
        },
        sources,
      );

      tctx.clearRect(0, 0, entry.thumb.width, entry.thumb.height);
      // Crop tightly around the tank silhouette (x: 68..444, y: 58..254)
      tctx.drawImage(scratch, 68, 58, 376, 196, 6, 3, entry.thumb.width - 12, entry.thumb.height - 6);
    }
  }

  private renderCustomizationPreview(): void {
    if (!this.customPreviewCanvas) return;
    const ctx = this.customPreviewCanvas.getContext('2d');
    if (!ctx) return;

    const activeProfile = this.getActiveCustomProfile();
    const isP1 = this.customTargetPlayer === 'p1';
    const w = this.customPreviewCanvas.width;
    const h = this.customPreviewCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle ground horizon & scrapyard grid ticks
    const groundY = Math.round(h * 0.82);
    ctx.fillStyle = '#3d3026';
    ctx.fillRect(0, groundY, w, 2);
    ctx.fillStyle = 'rgba(255, 224, 170, 0.08)';
    for (let gx = 24; gx < w; gx += 44) {
      ctx.fillRect(gx, groundY + 4, 20, 2);
    }

    const sources = this.getTankSpriteSources();
    const spec = TANK_MODEL_SPECS[activeProfile.tankModel];

    // 1. Render customized tank hull into 512x256 scratch
    const hullCanvas = document.createElement('canvas');
    hullCanvas.width = 512;
    hullCanvas.height = 256;
    const hctx = hullCanvas.getContext('2d');
    if (hctx) {
      renderCustomizedTankCanvas(hctx, activeProfile, sources);
      applyTurretRimLighting(hctx, activeProfile.tankModel);
    }

    const scale = 0.44;
    const tankCenterX = Math.round(w * 0.34);
    const drawW = 512 * scale;
    const drawH = 256 * scale;
    const drawX = tankCenterX - drawW * 0.5;
    const drawY = groundY - drawH * spec.hullOriginY;

    // Ground contact shadow
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.beginPath();
    ctx.ellipse(tankCenterX, groundY + 1, 76, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Gun barrel behind turret
    const pivotX = drawX + spec.turretPivotX * scale;
    const pivotY = drawY + spec.turretPivotY * scale;
    const barrelAngle = -0.34;
    if (sources.barrel) {
      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(barrelAngle);
      const bScale = 0.34;
      const bw = (sources.barrel.width || 256) * bScale;
      const bh = (sources.barrel.height || 64) * bScale;
      ctx.drawImage(sources.barrel, -28 * bScale, -bh * 0.5, bw, bh);
      ctx.restore();
    }

    // Tank hull
    ctx.drawImage(hullCanvas, drawX, drawY, drawW, drawH);

    // 2. Render customized Explosive shell preview flying to the right with glow & trail
    const shellX = Math.round(w * 0.74);
    const shellY = Math.round(h * 0.42);
    const shellHex = activeProfile.shellColor;

    // Soft colored radial glow behind shell
    ctx.save();
    const glow = ctx.createRadialGradient(shellX, shellY, 4, shellX, shellY, 54);
    glow.addColorStop(0, `${shellHex}aa`);
    glow.addColorStop(0.5, `${shellHex}38`);
    glow.addColorStop(1, `${shellHex}00`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(shellX, shellY, 54, 0, Math.PI * 2);
    ctx.fill();

    // Trail embers behind shell
    for (let i = 1; i <= 5; i++) {
      const tx = shellX - i * 16;
      const ty = shellY + i * 2.5;
      const r = Math.max(2, 6.5 - i * 0.9);
      ctx.globalAlpha = 0.75 - i * 0.12;
      ctx.fillStyle = shellHex;
      ctx.beginPath();
      ctx.arc(tx, ty, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (sources.shellHe) {
      const sCanvas = document.createElement('canvas');
      sCanvas.width = sources.shellHe.width || 256;
      sCanvas.height = sources.shellHe.height || 128;
      const sctx = sCanvas.getContext('2d');
      if (sctx) {
        renderCustomizedShellCanvas(sctx, sources.shellHe, shellHex);
        const sw = 72;
        const sh = sw * (sCanvas.height / sCanvas.width);
        ctx.translate(shellX, shellY);
        ctx.rotate(-0.14);
        ctx.drawImage(sCanvas, -sw * 0.5, -sh * 0.5, sw, sh);
      }
    }
    ctx.restore();

    // Subtle label badges inside preview
    ctx.save();
    ctx.font = '700 10.5px ChakraPetch, sans-serif';
    ctx.fillStyle = isP1 ? '#8fc2f5' : '#ff9d8f';
    ctx.textAlign = 'left';
    ctx.fillText(`${isP1 ? 'P1' : 'P2'} CHASSIS: ${spec.name}`, 12, 18);
    ctx.textAlign = 'right';
    ctx.fillStyle = shellHex;
    ctx.fillText(`${isP1 ? 'P1' : 'P2'} HE SHELL`, w - 12, 18);
    ctx.restore();
  }

  public renderTitleStage(): void {
    if (!this.titleStageCanvas) return;
    const w = Math.max(320, Math.round(this.titleStageWidth || window.innerWidth || 1280));
    const h = Math.max(240, Math.round(this.titleStageHeight || window.innerHeight || 720));
    const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2);
    const backingW = Math.round(w * dpr);
    const backingH = Math.round(h * dpr);

    if (this.titleStageCanvas.width !== backingW || this.titleStageCanvas.height !== backingH) {
      this.titleStageCanvas.width = backingW;
      this.titleStageCanvas.height = backingH;
    }

    const ctx = this.titleStageCanvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const getTex = (key: string): HTMLImageElement | HTMLCanvasElement | null => {
      if (!this.scene?.textures?.exists(key)) return null;
      const img = this.scene.textures.get(key).getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined;
      return img ?? null;
    };

    const isNight = this.selectedNightMode;
    const isPortrait = w <= 680 && h > w;
    const isShortLandscape = h <= 460 && !isPortrait;

    // 1. Cinematic full-bleed sky base gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    if (isNight) {
      skyGrad.addColorStop(0, '#050912');
      skyGrad.addColorStop(0.38, '#0c1527');
      skyGrad.addColorStop(0.72, '#142138');
      skyGrad.addColorStop(1, '#090d16');
    } else {
      skyGrad.addColorStop(0, '#231c17');
      skyGrad.addColorStop(0.28, '#46382b');
      skyGrad.addColorStop(0.62, '#7d6346');
      skyGrad.addColorStop(0.84, '#5a432f');
      skyGrad.addColorStop(1, '#1c1510');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Painted industrial sky, clouds & distant silhouettes
    const bgImg = getTex('scrapyard-bg');
    if (bgImg && bgImg.width > 0 && bgImg.height > 0) {
      const bgScale = Math.max((h * 1.06) / bgImg.height, w / bgImg.width);
      const drawBgW = bgImg.width * bgScale;
      const drawBgH = bgImg.height * bgScale;
      const bgY = Math.min(0, h - drawBgH * 0.96);

      ctx.save();
      ctx.globalAlpha = isNight ? 0.36 : 0.84;
      const startX = -((drawBgW - w) * 0.5);
      for (let x = startX; x < w; x += drawBgW - 1) {
        ctx.drawImage(bgImg, x, bgY, drawBgW, drawBgH);
      }
      ctx.restore();
    }

    // 3. Distant industrial cranes & gantries (softened back for poster depth)
    const midImg = getTex('scrapyard-mid');
    if (midImg && midImg.width > 0 && midImg.height > 0) {
      const targetMidH = Phaser.Math.Clamp(h * (isPortrait ? 0.44 : 0.62), 200, 500);
      const midScale = targetMidH / midImg.height;
      const tileW = Math.max(1, Math.round(midImg.width * midScale));
      const drawMidY = h - targetMidH;

      ctx.save();
      ctx.globalAlpha = isNight ? 0.45 : 0.68;
      const centerOffset = ((w * 0.5) % tileW) - tileW;
      for (let x = centerOffset; x < w + tileW; x += tileW - 1) {
        ctx.drawImage(midImg, x, drawMidY, tileW, targetMidH);
      }
      ctx.restore();
    }

    // 4. Dramatic movie-poster color grading, stars (night), & volumetric light shafts
    if (isNight) {
      const nightWash = ctx.createLinearGradient(0, 0, 0, h);
      nightWash.addColorStop(0, 'rgba(5, 10, 22, 0.72)');
      nightWash.addColorStop(0.55, 'rgba(11, 20, 38, 0.48)');
      nightWash.addColorStop(1, 'rgba(6, 9, 16, 0.84)');
      ctx.fillStyle = nightWash;
      ctx.fillRect(0, 0, w, h);

      // Subtle starfield in upper sky
      ctx.fillStyle = 'rgba(214, 232, 255, 0.5)';
      const starSeeds = [
        [0.07, 0.11], [0.15, 0.19], [0.22, 0.08], [0.31, 0.15], [0.42, 0.09],
        [0.58, 0.1], [0.69, 0.07], [0.78, 0.18], [0.86, 0.11], [0.93, 0.16],
        [0.11, 0.28], [0.89, 0.27],
      ];
      for (let i = 0; i < starSeeds.length; i++) {
        const [sx, sy] = starSeeds[i];
        ctx.beginPath();
        ctx.arc(w * sx, h * sy, i % 3 === 0 ? 1.5 : 1.0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const duskWash = ctx.createLinearGradient(0, 0, 0, h);
      duskWash.addColorStop(0, 'rgba(26, 19, 14, 0.56)');
      duskWash.addColorStop(0.42, 'rgba(72, 49, 29, 0.14)');
      duskWash.addColorStop(1, 'rgba(14, 10, 8, 0.76)');
      ctx.fillStyle = duskWash;
      ctx.fillRect(0, 0, w, h);
    }

    // Classic theatrical split rim-glow: cool steel-blue left vs warm amber-crimson right
    const leftGlow = ctx.createRadialGradient(
      w * 0.12,
      h * (isPortrait ? 0.86 : 0.62),
      16,
      w * 0.12,
      h * (isPortrait ? 0.86 : 0.62),
      Math.max(w * 0.44, h * 0.52),
    );
    leftGlow.addColorStop(0, isNight ? 'rgba(78, 152, 240, 0.36)' : 'rgba(92, 162, 232, 0.28)');
    leftGlow.addColorStop(0.5, isNight ? 'rgba(46, 98, 178, 0.14)' : 'rgba(66, 112, 164, 0.1)');
    leftGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = leftGlow;
    ctx.fillRect(0, 0, w, h);

    const rightGlow = ctx.createRadialGradient(
      w * 0.88,
      h * (isPortrait ? 0.86 : 0.62),
      16,
      w * 0.88,
      h * (isPortrait ? 0.86 : 0.62),
      Math.max(w * 0.44, h * 0.52),
    );
    rightGlow.addColorStop(0, isNight ? 'rgba(238, 104, 62, 0.34)' : 'rgba(244, 134, 66, 0.32)');
    rightGlow.addColorStop(0.5, isNight ? 'rgba(182, 68, 42, 0.14)' : 'rgba(198, 92, 44, 0.12)');
    rightGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = rightGlow;
    ctx.fillRect(0, 0, w, h);

    // Subtle diagonal volumetric light shafts converging behind the title
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const drawLightShaft = (x0: number, y0: number, x1: number, y1: number, spread: number, color: string): void => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1 - spread, y1);
      ctx.lineTo(x1 + spread, y1);
      ctx.closePath();
      ctx.fill();
    };
    drawLightShaft(
      w * 0.04,
      h * 0.92,
      w * 0.42,
      h * 0.04,
      w * 0.11,
      isNight ? 'rgba(110, 174, 255, 0.12)' : 'rgba(248, 206, 136, 0.12)',
    );
    drawLightShaft(
      w * 0.96,
      h * 0.92,
      w * 0.58,
      h * 0.04,
      w * 0.11,
      isNight ? 'rgba(255, 146, 94, 0.11)' : 'rgba(255, 178, 104, 0.13)',
    );
    ctx.restore();

    // Clean central negative-space vertical shadow channel so title & buttons read effortlessly
    const centerShadow = ctx.createRadialGradient(
      w * 0.5,
      h * 0.52,
      Math.min(w, h) * 0.05,
      w * 0.5,
      h * 0.52,
      Math.max(w * 0.36, h * 0.52),
    );
    centerShadow.addColorStop(0, isNight ? 'rgba(6, 10, 18, 0.58)' : 'rgba(18, 13, 10, 0.52)');
    centerShadow.addColorStop(0.65, isNight ? 'rgba(6, 10, 18, 0.24)' : 'rgba(18, 13, 10, 0.2)');
    centerShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = centerShadow;
    ctx.fillRect(0, 0, w, h);

    // 5. Dramatic Movie-Poster Hero Tanks framing Left & Right edges (no floating boxes or terrain)
    const leftPoster = getTex('poster-tank-left');
    const rightPoster = getTex('poster-tank-right');

    const drawPosterTank = (
      img: HTMLImageElement | HTMLCanvasElement | null,
      side: 'left' | 'right',
      srcBox: { sx: number; sy: number; sw: number; sh: number },
    ): void => {
      if (!img || img.width <= 0 || img.height <= 0) return;

      const aspect = srcBox.sw / srcBox.sh;
      let targetW: number;
      let drawX: number;
      let drawY: number;

      if (isPortrait) {
        // Portrait phone: oversized hero tanks looming from bottom-left and bottom-right corners
        targetW = Math.round(w * 0.64);
        const targetH = Math.round(targetW / aspect);
        drawY = Math.round(h - targetH * 0.88);
        drawX = side === 'left' ? Math.round(-targetW * 0.26) : Math.round(w - targetW * 0.74);
      } else if (isShortLandscape) {
        // Landscape phone (e.g. 844x390): bold side-framing with wide clear middle lane
        targetW = Math.round(Math.min(w * 0.36, h * 0.92 * aspect));
        const targetH = Math.round(targetW / aspect);
        drawY = Math.round(h - targetH * 0.84);
        drawX = side === 'left' ? Math.round(-targetW * 0.24) : Math.round(w - targetW * 0.76);
      } else {
        // Desktop / tablet: iconic oversized movie-poster tank framing bleeding off left & right edges
        targetW = Math.round(Math.min(w * 0.42, h * 0.78 * aspect));
        const targetH = Math.round(targetW / aspect);
        drawY = Math.round(h - targetH * 0.86);
        drawX = side === 'left' ? Math.round(-targetW * 0.22) : Math.round(w - targetW * 0.78);
      }

      const targetH = Math.round(targetW / aspect);

      // Subtle colored rim-light aura hugging the tank silhouette
      const auraX = side === 'left' ? drawX + targetW * 0.55 : drawX + targetW * 0.45;
      const auraY = drawY + targetH * 0.48;
      const aura = ctx.createRadialGradient(auraX, auraY, targetW * 0.08, auraX, auraY, targetW * 0.62);
      if (side === 'left') {
        aura.addColorStop(0, isNight ? 'rgba(92, 166, 255, 0.28)' : 'rgba(104, 172, 240, 0.22)');
      } else {
        aura.addColorStop(0, isNight ? 'rgba(255, 114, 72, 0.28)' : 'rgba(248, 128, 72, 0.24)');
      }
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(auraX - targetW * 0.65, auraY - targetW * 0.65, targetW * 1.3, targetW * 1.3);

      // Draw hero tank artwork with cinematic shadow depth
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
      ctx.shadowBlur = isPortrait ? 20 : 32;
      ctx.shadowOffsetX = side === 'left' ? 10 : -10;
      ctx.shadowOffsetY = 14;
      if (isNight) {
        ctx.filter = 'brightness(0.84) contrast(1.08) saturate(0.92)';
      } else {
        ctx.filter = 'contrast(1.05) saturate(1.04)';
      }
      ctx.drawImage(img, srcBox.sx, srcBox.sy, srcBox.sw, srcBox.sh, drawX, drawY, targetW, targetH);
      ctx.restore();
    };

    // Crop tightly around each 1024x1024 tank artwork
    drawPosterTank(leftPoster, 'left', { sx: 118, sy: 422, sw: 784, sh: 598 });
    drawPosterTank(rightPoster, 'right', { sx: 118, sy: 428, sw: 786, sh: 592 });

    // 6. Soft cinematic smoke haze along the bottom edge so tanks anchor organically into the poster
    const bottomSmoke = ctx.createLinearGradient(0, h * 0.72, 0, h);
    if (isNight) {
      bottomSmoke.addColorStop(0, 'rgba(6, 9, 16, 0)');
      bottomSmoke.addColorStop(0.62, 'rgba(7, 11, 20, 0.56)');
      bottomSmoke.addColorStop(1, 'rgba(4, 7, 13, 0.92)');
    } else {
      bottomSmoke.addColorStop(0, 'rgba(22, 16, 12, 0)');
      bottomSmoke.addColorStop(0.62, 'rgba(20, 14, 10, 0.52)');
      bottomSmoke.addColorStop(1, 'rgba(12, 9, 7, 0.9)');
    }
    ctx.fillStyle = bottomSmoke;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);

    // 7. Subtle drifting glowing sparks / embers near the left & right edges (clear of center buttons)
    ctx.save();
    const embers: [number, number, number, number][] = [
      [0.08, 0.78, 2.2, 0.75], [0.14, 0.64, 1.6, 0.62], [0.19, 0.84, 1.8, 0.7],
      [0.24, 0.56, 1.4, 0.52], [0.06, 0.52, 1.5, 0.48], [0.17, 0.43, 1.3, 0.42],
      [0.92, 0.76, 2.4, 0.82], [0.85, 0.61, 1.8, 0.68], [0.81, 0.85, 2.0, 0.74],
      [0.76, 0.53, 1.5, 0.56], [0.94, 0.49, 1.6, 0.5], [0.84, 0.41, 1.4, 0.44],
    ];
    for (const [ex, ey, er, ea] of embers) {
      const px = w * ex;
      const py = h * ey;
      const isLeftSide = ex < 0.5;
      const glow = ctx.createRadialGradient(px, py, 0.5, px, py, er * 3.8);
      if (isLeftSide && isNight) {
        glow.addColorStop(0, `rgba(176, 224, 255, ${ea})`);
        glow.addColorStop(0.45, `rgba(98, 174, 255, ${ea * 0.45})`);
      } else {
        glow.addColorStop(0, `rgba(255, 234, 168, ${ea})`);
        glow.addColorStop(0.45, `rgba(248, 132, 54, ${ea * 0.5})`);
      }
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, er * 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 8. Perimeter movie-poster vignette + subtle metallic frame rule
    const vig = ctx.createRadialGradient(
      w * 0.5,
      h * 0.46,
      Math.min(w, h) * 0.3,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.78,
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, isNight ? 'rgba(3, 6, 12, 0.58)' : 'rgba(14, 9, 6, 0.52)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    if (!isShortLandscape) {
      const inset = isPortrait ? 10 : 14;
      ctx.strokeStyle = isNight ? 'rgba(130, 170, 224, 0.16)' : 'rgba(242, 208, 132, 0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(inset + 0.5, inset + 0.5, w - inset * 2 - 1, h - inset * 2 - 1);
    }

    ctx.restore();
  }

  public setMode(mode: GameMode): void {
    this.selectedMode = mode;
    this.refreshModeButtons();
    this.syncPlateTitles();
    this.renderTitleStage();
  }

  public setNightMode(nightMode: boolean): void {
    this.selectedNightMode = nightMode;
    this.refreshNightButtons();
    this.refreshWeaponCards(false);
    this.syncControlsHintText();
    this.renderTitleStage();
  }

  private refreshNightButtons(): void {
    if (!this.dayModeBtn || !this.nightModeBtn) return;
    const isNight = this.selectedNightMode;
    this.dayModeBtn.classList.toggle('selected', !isNight);
    this.dayModeBtn.style.background = !isNight ? '#e09f3e' : 'rgba(42, 33, 27, 0.92)';
    this.nightModeBtn.classList.toggle('night-selected', isNight);
    this.nightModeBtn.classList.remove('selected');
    this.nightModeBtn.style.background = isNight ? '' : 'rgba(42, 33, 27, 0.92)';
  }

  public setDifficulty(difficulty: AiDifficulty): void {
    this.selectedDifficulty = difficulty;
    this.refreshDifficultyButtons();
    this.syncPlateTitles();
    this.renderTitleStage();
  }

  public setMapName(mapName: string): void {
    if (this.titleSubEl) {
      this.titleSubEl.textContent = `SECTOR: ${mapName}  •  SCRAP YARD TANK COMBAT`;
    }
  }

  public setWeapon(weapon: ShellType, locked = false): void {
    this.selectedWeapon = weapon;
    this.refreshWeaponCards(locked);
  }

  public setWeaponBarHidden(hidden: boolean): void {
    this.weaponBarHidden = hidden;
    this.refreshWeaponToggle();
  }

  public toggleWeaponBar(): void {
    this.setWeaponBarHidden(!this.weaponBarHidden);
  }

  private refreshWeaponToggle(): void {
    if (!this.weaponToggleBtn || !this.weaponBarEl) return;
    const spec = WEAPONS[this.selectedWeapon];
    const hidden = this.weaponBarHidden;

    this.weaponBarEl.classList.toggle('hud-hidden', hidden);
    this.weaponToggleBtn.classList.toggle('collapsed', hidden);
    this.weaponToggleBtn.setAttribute('aria-expanded', hidden ? 'false' : 'true');
    const actionText = hidden ? 'Show bullet types' : 'Hide bullet types';
    this.weaponToggleBtn.setAttribute('aria-label', actionText);
    this.weaponToggleBtn.title = actionText;

    const iconSrc = WEAPON_ICON_SRC[this.selectedWeapon];
    if (this.weaponToggleIconEl.getAttribute('src') !== iconSrc) {
      this.weaponToggleIconEl.src = iconSrc;
    }
    this.weaponToggleTagEl.textContent = spec.shortTag;
    this.weaponToggleTagEl.style.color = spec.colorHex;
    this.weaponToggleLabelEl.textContent = hidden ? 'SHELLS' : 'HIDE';
    this.weaponToggleChevronEl.innerHTML = hidden ? SVG_ARROW_UP : SVG_ARROW_DOWN;
    this.weaponToggleBtn.style.borderColor = hidden ? spec.colorHex : '#7c6047';
  }

  private refreshWeaponCards(locked: boolean): void {
    this.weaponBarEl?.classList.toggle('has-five', this.selectedNightMode);
    for (const wId of WEAPON_ORDER) {
      const card = this.weaponCards[wId];
      const spec = WEAPONS[wId];
      const active = wId === this.selectedWeapon;
      const hidden = wId === 'flare' && !this.selectedNightMode;

      card.btn.classList.toggle('hud-hidden', hidden);
      card.btn.classList.toggle('active', active);
      card.btn.classList.toggle('locked', locked && !active);
      card.btn.style.borderColor = active ? spec.colorHex : '#5c4a3c';
      card.btn.style.background = active
        ? `linear-gradient(180deg, ${spec.colorHex}26 0%, rgba(47, 36, 28, 0.96) 100%)`
        : 'rgba(26, 20, 16, 0.92)';
      card.keyEl.style.color = active ? spec.colorHex : '#8d7d70';
      card.subEl.style.color = active ? spec.colorHex : '#8e8073';
    }
    this.refreshWeaponToggle();
  }

  private refreshModeButtons(): void {
    const is2p = this.selectedMode === '2p';
    const isCampaign = this.selectedMode === 'campaign';
    const colors: Record<GameMode, string> = { '1p': '#e09f3e', campaign: '#7cb342', '2p': '#5b9fe3' };
    for (const id of ['1p', 'campaign', '2p'] as GameMode[]) {
      const btn = this.modeButtons[id];
      const active = id === this.selectedMode;
      btn.classList.toggle('selected', active);
      btn.style.background = active ? colors[id] : 'rgba(42, 33, 27, 0.92)';
    }
    this.campaignBriefEl?.classList.toggle('hud-hidden', !isCampaign);
    this.lightingSectionEl?.classList.toggle('hud-hidden', isCampaign);
    this.diffSectionEl.classList.toggle('hud-hidden', is2p || isCampaign);
    this.p2SectionEl.classList.toggle('hud-hidden', !is2p);
    if (this.startBtn) {
      this.startBtn.textContent = isCampaign ? 'START MISSION 0' : 'START BATTLE';
    }
  }

  private refreshDifficultyButtons(): void {
    for (const d of ['recruit', 'veteran', 'ace'] as AiDifficulty[]) {
      const btn = this.diffButtons[d];
      const active = d === this.selectedDifficulty;
      btn.classList.toggle('selected', active);
      btn.style.background = active ? DIFFICULTY_INFO[d].colorHex : 'rgba(42, 33, 27, 0.92)';
    }
    this.diffDescEl.textContent = DIFFICULTY_INFO[this.selectedDifficulty].desc;
  }

  private syncPlateTitles(): void {
    if (this.selectedMode === '2p') {
      this.playerTitleEl.textContent = 'PLAYER 1';
      this.enemyTitleEl.textContent = 'PLAYER 2';
    } else if (this.selectedMode === 'campaign') {
      this.playerTitleEl.textContent = 'YOU  •  IRON VANGUARD';
      this.enemyTitleEl.textContent = 'DEFENDERS';
    } else {
      this.playerTitleEl.textContent = 'YOU  •  IRON VANGUARD';
      this.enemyTitleEl.textContent = `AI  •  ${DIFFICULTY_INFO[this.selectedDifficulty].label}`;
    }
  }

  private syncBgmButton(bgmMuted: boolean): void {
    if (this.lastBgmMutedState === bgmMuted) return;
    this.lastBgmMutedState = bgmMuted;
    this.bgmMuteBtn.textContent = bgmMuted ? 'BGM OFF' : 'BGM ON';
    this.bgmMuteBtn.classList.toggle('bgm-on', !bgmMuted);
    this.bgmMuteBtn.classList.toggle('muted', bgmMuted);
  }

  private syncMasterMuteButton(muted: boolean): void {
    if (this.lastMasterMutedState === muted) return;
    this.lastMasterMutedState = muted;
    this.muteBtn.textContent = muted ? 'MUTED' : 'SFX ON';
    this.muteBtn.classList.toggle('muted', muted);
  }

  private syncPauseButton(paused: boolean): void {
    if (this.lastPausedState === paused) return;
    this.lastPausedState = paused;
    this.pauseBtn.textContent = paused ? 'RESUME' : 'PAUSE';
    this.pauseBtn.classList.toggle('paused-active', paused);
  }

  private createFullscreenButton(className: string): HTMLButtonElement {
    const btn = this.el('button', className);
    btn.type = 'button';
    btn.setAttribute('data-action', 'toggle-fullscreen');
    btn.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
    });
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      void this.toggleFullscreen();
    });
    return btn;
  }

  private async toggleFullscreen(): Promise<void> {
    const doc = document as VendorDocument;
    const rootEl = document.documentElement as VendorElement;

    try {
      if (getFullscreenElement()) {
        const exitFn =
          doc.exitFullscreen?.bind(doc) ??
          doc.webkitExitFullscreen?.bind(doc) ??
          doc.mozCancelFullScreen?.bind(doc) ??
          doc.msExitFullscreen?.bind(doc);
        if (!exitFn) {
          this.showFullscreenNotice('Fullscreen unavailable in this browser');
          return;
        }
        await Promise.resolve(exitFn());
      } else {
        const requestFn =
          rootEl.requestFullscreen?.bind(rootEl) ??
          rootEl.webkitRequestFullscreen?.bind(rootEl) ??
          rootEl.mozRequestFullScreen?.bind(rootEl) ??
          rootEl.msRequestFullscreen?.bind(rootEl);
        const explicitlyDisabled =
          doc.fullscreenEnabled === false &&
          doc.webkitFullscreenEnabled !== true &&
          doc.mozFullScreenEnabled !== true &&
          doc.msFullscreenEnabled !== true;
        if (!requestFn || explicitlyDisabled) {
          this.showFullscreenNotice('Fullscreen unavailable in this browser');
          return;
        }
        await Promise.resolve(requestFn());
      }
      this.syncFullscreenButtons();
    } catch {
      this.showFullscreenNotice('Fullscreen unavailable in this browser');
      this.syncFullscreenButtons();
    }
  }

  private syncFullscreenButtons(force = false): void {
    const isFs = Boolean(getFullscreenElement());
    if (!force && this.lastFullscreenState === isFs) return;
    this.lastFullscreenState = isFs;

    const iconHtml = isFs ? SVG_FULLSCREEN_EXIT : SVG_FULLSCREEN_ENTER;
    const label = isFs ? 'Exit fullscreen' : 'Enter fullscreen';
    const pressed = isFs ? 'true' : 'false';

    for (const btn of [this.fullscreenBtn, this.titleFullscreenBtn]) {
      if (!btn) continue;
      btn.innerHTML = iconHtml;
      btn.title = label;
      btn.setAttribute('aria-label', label);
      btn.setAttribute('aria-pressed', pressed);
      btn.classList.toggle('fullscreen-active', isFs);
    }
  }

  private showFullscreenNotice(message: string): void {
    if (!this.fsNoticeEl) return;
    this.fsNoticeEl.textContent = message;
    this.fsNoticeEl.classList.add('visible');
    if (this.fsNoticeTimer !== null) {
      window.clearTimeout(this.fsNoticeTimer);
    }
    this.fsNoticeTimer = window.setTimeout(() => {
      this.fsNoticeTimer = null;
      this.fsNoticeEl?.classList.remove('visible');
    }, 2200);
  }

  private syncVolumeSliders(
    bgmVolume: number,
    sfxVolume: number,
    bgmMuted: boolean,
    masterMuted: boolean,
  ): void {
    const bgmPct = Math.round(Phaser.Math.Clamp(bgmVolume, 0, 1) * 100);
    const bgmIsMuted = bgmMuted || masterMuted;
    const bgmKey = `${bgmPct}:${bgmIsMuted ? '1' : '0'}`;
    if (this.lastBgmSliderKey !== bgmKey) {
      this.lastBgmSliderKey = bgmKey;
      this.bgmVolumeSlider.value = String(bgmPct);
      this.bgmVolumeSlider.style.setProperty('--vol-pct', `${bgmPct}%`);
      this.bgmVolumeSlider.classList.toggle('is-muted', bgmIsMuted);
      this.bgmVolumeValueEl.textContent = bgmIsMuted ? `${bgmPct}% • MUTED` : `${bgmPct}%`;
      this.bgmVolumeValueEl.classList.toggle('muted-val', bgmIsMuted);
    }

    const sfxPct = Math.round(Phaser.Math.Clamp(sfxVolume, 0, 1) * 100);
    const sfxKey = `${sfxPct}:${masterMuted ? '1' : '0'}`;
    if (this.lastSfxSliderKey !== sfxKey) {
      this.lastSfxSliderKey = sfxKey;
      this.sfxVolumeSlider.value = String(sfxPct);
      this.sfxVolumeSlider.style.setProperty('--vol-pct', `${sfxPct}%`);
      this.sfxVolumeSlider.classList.toggle('is-muted', masterMuted);
      this.sfxVolumeValueEl.textContent = masterMuted ? `${sfxPct}% • MUTED` : `${sfxPct}%`;
      this.sfxVolumeValueEl.classList.toggle('muted-val', masterMuted);
    }
  }

  private renderWindIndicator(wind: WindState): void {
    const key = `${wind.direction}:${wind.speedMph}`;
    if (key === this.lastRenderedWindKey) return;
    this.lastRenderedWindKey = key;

    const absMph = wind.speedMph;
    const isCalm = wind.direction === 'calm' || absMph === 0;
    const colorHex = isCalm
      ? '#b8a99a'
      : absMph < 9
        ? '#b8e06c'
        : absMph < 17
          ? '#f6d478'
          : '#ff825c';

    this.windBadgeEl.style.borderColor = isCalm ? '#5c4f42' : colorHex;
    this.windSpeedEl.style.color = colorHex;

    if (isCalm) {
      this.windSpeedEl.textContent = 'CALM';
      this.windArrowEl.innerHTML =
        '<svg viewBox="0 0 80 18" width="76" height="16" aria-hidden="true">' +
        '<line x1="22" y1="9" x2="58" y2="9" stroke="#9c8c7e" stroke-width="2.5" stroke-linecap="round"/>' +
        '<circle cx="40" cy="9" r="3.5" fill="#9c8c7e"/>' +
        '</svg>';
    } else {
      this.windSpeedEl.textContent = `${absMph} MPH`;
      const dir = wind.direction === 'right' ? 1 : -1;
      const strength01 = Phaser.Math.Clamp(absMph / 24, 0.25, 1);
      const halfLen = 14 + Math.round(strength01 * 20);
      const cx = 40;
      const tailX = cx - dir * halfLen;
      const tipX = cx + dir * halfLen;
      const shaftEndX = tipX - dir * 5;
      const headBaseX = tipX - dir * 11;
      const chevron =
        absMph >= 12
          ? `<polyline points="${tailX + dir * 4},5 ${tailX + dir * 8},9 ${tailX + dir * 4},13" fill="none" stroke="${colorHex}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
          : '';
      this.windArrowEl.innerHTML =
        `<svg viewBox="0 0 80 18" width="76" height="16" aria-hidden="true">` +
        `<line x1="${tailX}" y1="9" x2="${shaftEndX}" y2="9" stroke="#100c09" stroke-width="5" stroke-linecap="round"/>` +
        `<line x1="${tailX}" y1="9" x2="${shaftEndX}" y2="9" stroke="${colorHex}" stroke-width="3" stroke-linecap="round"/>` +
        `<polygon points="${tipX},9 ${headBaseX},3 ${headBaseX},15" fill="${colorHex}"/>` +
        chevron +
        `</svg>`;
    }
  }

  private renderWeatherIndicator(weather: WeatherState): void {
    const key = `${weather.acidRainActive ? '1' : '0'}:${weather.acidRainRoundsLeft}`;
    if (key === this.lastRenderedWeatherKey) return;
    this.lastRenderedWeatherKey = key;

    const active = weather.acidRainActive && weather.acidRainRoundsLeft > 0;
    this.weatherBadgeEl.classList.toggle('hud-hidden', !active);
    if (active) {
      this.weatherRoundsEl.textContent =
        weather.acidRainRoundsLeft === 1 ? '1 RND' : `${weather.acidRainRoundsLeft} RNDS`;
    }
  }

  private syncControlsHintText(): void {
    const shellRange = this.selectedNightMode ? '1-5' : '1-4';
    if (this.controlsHintEl) {
      this.controlsHintEl.textContent = `A/D Move  •  W/S Aim  •  ${shellRange} Shell  •  Hold SPACE to Fire`;
    }
    if (this.titleControlsLineEl) {
      if (this.isTouchLayout) {
        this.titleControlsLineEl.textContent = 'LEFT: DRIVE   •   RIGHT: AIM   •   CENTER: SHELL & HOLD FIRE';
      } else {
        this.titleControlsLineEl.textContent = `A/D MOVE   •   W/S AIM   •   ${shellRange} SHELL   •   HOLD SPACE FIRE`;
      }
    }
  }

  public layout(viewW: number, viewH: number): void {
    this.titleStageWidth = Math.max(320, Math.round(viewW));
    this.titleStageHeight = Math.max(240, Math.round(viewH));
    const coarsePointer =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;
    const mobileViewport = viewH <= 460 || viewW <= 680;
    this.isTouchLayout = this.seenTouchPointer || coarsePointer || mobileViewport;
    this.root.classList.toggle('is-touch', this.isTouchLayout);

    this.syncControlsHintText();
    if (this.isTouchLayout) {
      this.flightPromptEl.textContent = 'TAP SCREEN TO SPLIT SHELL!';
      this.handoffHintEl.textContent = 'TAP READY TO BEGIN TURN';
    } else {
      this.flightPromptEl.textContent = 'PRESS SPACE OR CLICK TO SPLIT SHELL!';
      this.handoffHintEl.textContent = 'PRESS SPACE OR ENTER TO BEGIN TURN';
    }
    this.renderTitleStage();
  }

  public setLastShotPower(power01: number | null): void {
    this.lastShotPower = power01;
  }

  public updateState(
    screen: ScreenState,
    phase: TurnPhase,
    gameMode: GameMode,
    activePlayer: 'player' | 'enemy',
    turnNumber: number,
    turnTimeLeft: number,
    turnTimeMax: number,
    player: TankState,
    enemy: TankState,
    chargePower01: number,
    isCharging: boolean,
    stats: MatchStats,
    wind: WindState,
    weather: WeatherState,
    difficulty: AiDifficulty,
    selectedWeapon: ShellType,
    aiWeapon: ShellType,
    showSplitHint: boolean,
    paused: boolean,
    bgmMuted: boolean,
    muted: boolean,
    bgmVolume: number,
    sfxVolume: number,
    peekState: { visible: boolean; side: 'left' | 'right'; active: boolean },
    nightMode: boolean,
    campaignState: CampaignHudState | null = null,
  ): void {
    if (this.selectedMode !== gameMode) {
      this.setMode(gameMode);
    }
    if (this.selectedNightMode !== nightMode) {
      this.setNightMode(nightMode);
    }
    if (this.selectedDifficulty !== difficulty) {
      this.setDifficulty(difficulty);
    }
    if (this.lastPlateMode !== gameMode) {
      this.lastPlateMode = gameMode;
      this.syncPlateTitles();
    }

    if (screen !== 'title' && this.customMenuOpen) {
      this.customMenuOpen = false;
    }

    const showTitle = screen === 'title' && !this.customMenuOpen;
    const showCustom = screen === 'title' && this.customMenuOpen;
    const showGo = screen === 'gameover';
    const showPlay = screen !== 'title';
    const showPaused = screen === 'playing' && paused;
    const showHandoff = screen === 'playing' && phase === 'turn_handoff' && !paused;
    const showControlBar = screen === 'playing' && phase === 'player_aim' && !paused;
    const showFlightPrompt = screen === 'playing' && phase === 'player_projectile' && showSplitHint && !paused;

    if (!showControlBar && (this.activeMoveDir !== 0 || this.activeAimDir !== 0 || this.activePeekPointerId !== null)) {
      this.releaseAllHeldInputs();
    }

    const visMask =
      (showTitle ? 1 : 0) |
      (showCustom ? 2 : 0) |
      (showGo ? 4 : 0) |
      (showHandoff ? 8 : 0) |
      (showPaused ? 16 : 0) |
      (showPlay ? 32 : 0) |
      (screen === 'playing' ? 64 : 0) |
      (showControlBar ? 128 : 0) |
      (showFlightPrompt ? 256 : 0);

    if (this.lastVisibilityMask !== visMask) {
      this.lastVisibilityMask = visMask;
      this.titleBackdrop.classList.toggle('hud-hidden', !showTitle);
      if (showTitle) {
        this.renderTitleStage();
      }
      this.customBackdrop.classList.toggle('hud-hidden', !showCustom);
      this.goBackdrop.classList.toggle('hud-hidden', !showGo);
      this.handoffBackdrop.classList.toggle('hud-hidden', !showHandoff);
      this.pauseBackdrop.classList.toggle('hud-hidden', !showPaused);
      this.topBar.classList.toggle('hud-hidden', !showPlay);
      this.titleFullscreenBtn.classList.toggle('hud-hidden', showPlay);
      this.pauseBtn.classList.toggle('hud-hidden', screen !== 'playing');
      this.bottomBar.classList.toggle('hud-hidden', !showControlBar);
      this.flightPromptEl.classList.toggle('hud-hidden', !showFlightPrompt);
    }

    // Campaign Objective Banner
    const showObj = showPlay && Boolean(campaignState?.active);
    const objKey = showObj
      ? `1:${campaignState!.missionId}:${campaignState!.missionTitle}:${campaignState!.objectiveText}:${campaignState!.territoryEntered ? '1' : '0'}`
      : '0';
    if (this.lastObjectiveKey !== objKey) {
      this.lastObjectiveKey = objKey;
      this.objectiveBarEl.classList.toggle('hud-hidden', !showObj);
      if (showObj && campaignState) {
        this.objectiveTitleEl.textContent = `MISSION ${campaignState.missionId}  •  ${campaignState.missionTitle}`;
        this.objectiveTextEl.textContent = campaignState.objectiveText;
        this.objectiveBarEl.classList.toggle('territory-entered', campaignState.territoryEntered);
      }
    }

    // Contextual Tutorial Hint Banner (Mission 0 approach)
    const hint = showObj ? (campaignState?.tutorialHint ?? null) : null;
    const hintKey = hint ? `1:${hint.id}:${hint.accent}:${hint.tag}:${hint.text}` : '0';
    if (this.lastTutorialHintKey !== hintKey) {
      this.lastTutorialHintKey = hintKey;
      this.tutorialHintEl.classList.toggle('hud-hidden', !hint);
      if (hint) {
        this.tutorialHintTagEl.textContent = hint.tag;
        this.tutorialHintTextEl.textContent = hint.text;
        this.tutorialHintEl.classList.toggle('accent-cyan', hint.accent === 'cyan');
        this.tutorialHintEl.classList.toggle('accent-acid', hint.accent === 'acid');
        this.tutorialHintEl.classList.toggle('accent-alert', hint.accent === 'alert');
      }
    }

    if (this.lastPeekVisible !== peekState.visible) {
      this.lastPeekVisible = peekState.visible;
      this.peekBtn.classList.toggle('hud-hidden', !peekState.visible);
    }
    if (peekState.visible) {
      if (this.lastPeekSide !== peekState.side) {
        this.lastPeekSide = peekState.side;
        this.peekBtn.classList.toggle('peek-right', peekState.side === 'right');
        this.peekBtn.classList.toggle('peek-left', peekState.side === 'left');
        this.peekBtn.innerHTML = peekState.side === 'right' ? SVG_ARROW_RIGHT : SVG_ARROW_LEFT;
        this.peekBtn.setAttribute(
          'aria-label',
          peekState.side === 'right' ? 'Peek ahead to the right' : 'Peek back to the left',
        );
      }
      if (this.lastPeekActive !== peekState.active) {
        this.lastPeekActive = peekState.active;
        this.peekBtn.classList.toggle('peeking', peekState.active);
      }
    } else if (this.lastPeekActive) {
      this.lastPeekActive = false;
      this.peekBtn.classList.remove('peeking');
    }

    this.syncBgmButton(bgmMuted);
    this.syncMasterMuteButton(muted);
    this.syncPauseButton(paused);
    this.syncVolumeSliders(bgmVolume, sfxVolume, bgmMuted, muted);

    if (showHandoff) {
      if (this.lastHandoffOwner !== activePlayer) {
        this.lastHandoffOwner = activePlayer;
        this.handoffCardEl.classList.toggle('handoff-p1', activePlayer === 'player');
        this.handoffCardEl.classList.toggle('handoff-p2', activePlayer === 'enemy');
      }
      const handoffKey = `${activePlayer}:${turnNumber}`;
      if (this.lastHandoffKey !== handoffKey) {
        this.lastHandoffKey = handoffKey;
        const isP1 = activePlayer === 'player';
        this.handoffTurnSubEl.textContent = `PASS & PLAY  •  TURN ${turnNumber}`;
        this.handoffHeadingEl.textContent = isP1 ? "PLAYER 1'S TURN" : "PLAYER 2'S TURN";
        this.handoffHeadingEl.style.color = isP1 ? '#8fc2f5' : '#ff9685';
        this.handoffDescEl.textContent = isP1
          ? 'Pass controls to Player 1 (Blue Tank)  •  Timer paused'
          : 'Pass controls to Player 2 (Red Tank)  •  Timer paused';
      }
    }

    if (showPlay) {
      const pHpRatio = Phaser.Math.Clamp(player.hp / player.maxHp, 0, 1);
      const pHpStr = `${Math.ceil(player.hp)} / ${player.maxHp}`;
      if (this.lastPlayerHpStr !== pHpStr) {
        this.lastPlayerHpStr = pHpStr;
        this.playerHpTextEl.textContent = pHpStr;
      }
      const pHpWidth = `${(pHpRatio * 100).toFixed(1)}%`;
      if (this.lastPlayerHpWidth !== pHpWidth) {
        this.lastPlayerHpWidth = pHpWidth;
        this.playerHpFillEl.style.width = pHpWidth;
      }
      const pLow = pHpRatio <= 0.35;
      if (this.lastPlayerHpLow !== pLow) {
        this.lastPlayerHpLow = pLow;
        this.playerHpFillEl.classList.toggle('low', pLow);
      }

      if (campaignState?.active) {
        this.enemyTitleEl.textContent = `DEFENDERS  •  ${campaignState.enemiesAlive}/${campaignState.enemiesTotal}`;
      }
      const eHpRatio = Phaser.Math.Clamp(enemy.hp / enemy.maxHp, 0, 1);
      const eHpStr = `${Math.ceil(enemy.hp)} / ${enemy.maxHp}`;
      if (this.lastEnemyHpStr !== eHpStr) {
        this.lastEnemyHpStr = eHpStr;
        this.enemyHpTextEl.textContent = eHpStr;
      }
      const eHpWidth = `${(eHpRatio * 100).toFixed(1)}%`;
      if (this.lastEnemyHpWidth !== eHpWidth) {
        this.lastEnemyHpWidth = eHpWidth;
        this.enemyHpFillEl.style.width = eHpWidth;
      }
    }

    if (showGo) {
      const goBannerKey = '#e09f3e|GAME OVER|#f2d084';
      if (this.lastBannerKey !== goBannerKey) {
        this.lastBannerKey = goBannerKey;
        this.turnBannerEl.style.borderColor = '#e09f3e';
        this.turnLabelEl.textContent = campaignState?.active ? 'MISSION END' : 'GAME OVER';
        this.turnLabelEl.style.color = '#f2d084';
      }
      if (this.lastTimerStr !== '--') {
        this.lastTimerStr = '--';
        this.turnTimerEl.textContent = '--';
      }
      if (this.lastTimerWidth !== '0%') {
        this.lastTimerWidth = '0%';
        this.turnTimerFillEl.style.width = '0%';
      }

      const p1HpRem = Math.max(0, Math.ceil(player.hp));
      const p2HpRem = Math.max(0, Math.ceil(enemy.hp));
      const campKey = campaignState?.active
        ? `:${campaignState.missionId}:${campaignState.enemiesAlive}/${campaignState.enemiesTotal}:${campaignState.objectiveReached ? 1 : 0}`
        : '';
      const goKey = `${stats.mode}:${stats.nightMode}:${stats.winner}:${stats.turns}:${stats.playerShots}:${stats.playerDirectHits}:${Math.round(stats.playerDamageDealt)}:${stats.p2Shots}:${stats.p2DirectHits}:${Math.round(stats.p2DamageDealt)}:${p1HpRem}:${p2HpRem}:${stats.difficulty}${campKey}`;
      if (this.lastGoKey !== goKey) {
        this.lastGoKey = goKey;
        const is2p = stats.mode === '2p';
        const isCampaign = stats.mode === 'campaign';
        const diffLabel = DIFFICULTY_INFO[stats.difficulty].label;
        const p1Won = stats.winner === 'player';
        const p2Won = stats.winner === 'enemy';

        const missionId = campaignState?.missionId ?? 0;

        if (isCampaign) {
          this.goTitleEl.textContent = p1Won ? `MISSION ${missionId} COMPLETE` : 'MISSION FAILED';
          this.goTitleEl.style.color = p1Won ? '#a9e667' : '#e46958';
          this.goSubtitleEl.textContent = p1Won
            ? 'PERIMETER BREACHED  •  EXTRACTION ZONE REACHED'
            : 'YOUR TANK WAS DESTROYED IN ENEMY TERRITORY';
          this.goSubtitleEl.style.color = '#d4c8b8';
        } else if (is2p) {
          this.goTitleEl.textContent = p1Won ? 'PLAYER 1 VICTORY' : 'PLAYER 2 VICTORY';
          this.goTitleEl.style.color = '#f2d084';
          this.goSubtitleEl.textContent = p1Won
            ? 'PLAYER 2 TANK SHATTERED INTO SCRAP'
            : 'PLAYER 1 TANK SHATTERED INTO SCRAP';
          this.goSubtitleEl.style.color = p1Won ? '#8fc2f5' : '#ff9685';
        } else {
          this.goTitleEl.textContent = p1Won ? 'VICTORY' : 'DEFEAT';
          this.goTitleEl.style.color = p1Won ? '#f2d084' : '#e46958';
          this.goSubtitleEl.textContent = p1Won
            ? `AI (${diffLabel}) SHATTERED INTO SCRAP`
            : `DEFEATED BY ${diffLabel} AI`;
          this.goSubtitleEl.style.color = '#d4c8b8';
        }

        const p1Acc = stats.playerShots > 0 ? `${Math.round((stats.playerDirectHits / stats.playerShots) * 100)}%` : '—';
        const p2Acc = stats.p2Shots > 0 ? `${Math.round((stats.p2DirectHits / stats.p2Shots) * 100)}%` : '—';
        const modeLabel = isCampaign
          ? `CAMPAIGN M${missionId} (${diffLabel})`
          : is2p
            ? '2P LOCAL'
            : `1P VS AI (${diffLabel})`;
        const timeLabel = stats.nightMode ? 'NIGHT BATTLE' : 'DAY BATTLE';
        const rightColLabel = isCampaign ? 'DEFENDERS' : is2p ? 'PLAYER 2' : `AI (${diffLabel})`;

        this.goStatsEl.innerHTML = '';

        const metaStrip = this.el('div', 'go-meta-strip', `${modeLabel}  •  ${timeLabel}  •  ${stats.turns} TURNS`);
        const table = this.el('table', 'go-stats-table');
        const thead = document.createElement('thead');
        const headRow = document.createElement('tr');
        const thStat = this.el('th', 'col-stat', 'STAT');
        const thP1 = this.el('th', `col-p1${p1Won ? ' winner-col' : ''}`, p1Won ? '★ PLAYER 1' : 'PLAYER 1');
        const thP2 = this.el('th', `col-p2${p2Won ? ' winner-col' : ''}`, p2Won ? `★ ${rightColLabel}` : rightColLabel);
        headRow.append(thStat, thP1, thP2);
        thead.appendChild(headRow);

        const tbody = document.createElement('tbody');
        const enemyArmorLabel =
          isCampaign && campaignState
            ? `${campaignState.enemiesAlive} / ${campaignState.enemiesTotal} UP`
            : `${p2HpRem} / ${enemy.maxHp}`;
        const rows: [string, string, string][] = [
          ['Shots Fired', String(stats.playerShots), String(stats.p2Shots)],
          ['Direct Hits', String(stats.playerDirectHits), String(stats.p2DirectHits)],
          ['Accuracy', p1Acc, p2Acc],
          ['Damage Dealt', String(Math.round(stats.playerDamageDealt)), String(Math.round(stats.p2DamageDealt))],
          ['Armor Left', `${p1HpRem} / ${player.maxHp}`, enemyArmorLabel],
        ];
        for (const [label, v1, v2] of rows) {
          const tr = document.createElement('tr');
          tr.append(
            this.el('td', 'col-stat', label),
            this.el('td', `col-p1${p1Won ? ' winner-col' : ''}`, v1),
            this.el('td', `col-p2${p2Won ? ' winner-col' : ''}`, v2),
          );
          tbody.appendChild(tr);
        }

        table.append(thead, tbody);
        this.goStatsEl.append(metaStrip, table);
      }
      return;
    }

    if (screen !== 'playing') return;

    this.renderWindIndicator(wind);
    this.renderWeatherIndicator(weather);

    const playerActive =
      (phase === 'player_aim' || phase === 'player_projectile' || phase === 'turn_handoff') &&
      activePlayer === 'player';
    if (this.lastPlayerActive !== playerActive) {
      this.lastPlayerActive = playerActive;
      this.playerPlate.classList.toggle('active-player', playerActive);
    }

    const enemyActive =
      phase === 'ai_turn' ||
      phase === 'ai_projectile' ||
      ((phase === 'player_aim' || phase === 'player_projectile' || phase === 'turn_handoff') &&
        activePlayer === 'enemy');
    if (this.lastEnemyActive !== enemyActive) {
      this.lastEnemyActive = enemyActive;
      this.enemyPlate.classList.toggle('active-enemy', enemyActive);
    }

    const noTimer = Boolean(campaignState?.noTurnTimer);
    const isRoundFinished =
      phase === 'gameover' ||
      (phase === 'settling' &&
        (player.hp <= 0 || (!campaignState?.active && enemy.hp <= 0) || Boolean(campaignState?.objectiveReached)));
    let bannerColor = isRoundFinished ? '#e09f3e' : '#7c6855';
    let bannerTitle = isRoundFinished ? 'GAME OVER' : 'SETTLING';
    let bannerTextColor = isRoundFinished ? '#f2d084' : '#dfd2c2';
    if (phase === 'player_aim' || phase === 'turn_handoff') {
      if (gameMode === '2p') {
        const isP1 = activePlayer === 'player';
        bannerColor = phase === 'player_aim' && turnTimeLeft <= 5 ? '#e35442' : isP1 ? '#5b9fe3' : '#e46b56';
        bannerTitle = isP1 ? "PLAYER 1'S TURN" : "PLAYER 2'S TURN";
        bannerTextColor = isP1 ? '#a6d4ff' : '#ff9d8f';
      } else {
        bannerColor = !noTimer && turnTimeLeft <= 5 ? '#e35442' : '#5b9fe3';
        bannerTitle = 'YOUR TURN';
        bannerTextColor = '#a6d4ff';
      }
    } else if (phase === 'player_projectile' || phase === 'ai_projectile') {
      bannerColor = '#e5a245';
      bannerTitle = 'SHELL IN FLIGHT';
      bannerTextColor = '#ffd480';
    } else if (phase === 'ai_turn') {
      bannerColor = '#d95948';
      bannerTitle = 'ENEMY TURN';
      bannerTextColor = '#ff9d8f';
    }

    const bannerKey = `${bannerColor}|${bannerTitle}|${bannerTextColor}`;
    if (this.lastBannerKey !== bannerKey) {
      this.lastBannerKey = bannerKey;
      this.turnBannerEl.style.borderColor = bannerColor;
      this.turnLabelEl.textContent = bannerTitle;
      this.turnLabelEl.style.color = bannerTextColor;
    }

    const activeShell =
      phase === 'ai_turn' || phase === 'ai_projectile' ? WEAPONS[aiWeapon].shortTag : WEAPONS[selectedWeapon].shortTag;
    const turnSubStr = nightMode ? `TURN ${turnNumber} • ${activeShell} • NIGHT` : `TURN ${turnNumber} • ${activeShell}`;
    if (this.lastTurnSubStr !== turnSubStr) {
      this.lastTurnSubStr = turnSubStr;
      this.turnSubEl.textContent = turnSubStr;
    }

    let nextTimerColor: string;
    let nextTimerWidth: string;
    let nextTimerBgColor: string | null = null;

    if (phase === 'turn_handoff') {
      const timerStr = `READY ${Math.ceil(turnTimeLeft)}s`;
      if (this.lastTimerStr !== timerStr) {
        this.lastTimerStr = timerStr;
        this.turnTimerEl.textContent = timerStr;
      }
      nextTimerColor = '#f6d478';
      nextTimerWidth = '100%';
      nextTimerBgColor = activePlayer === 'player' ? '#5b9fe3' : '#e46b56';
    } else if (phase === 'player_aim' && noTimer) {
      if (this.lastTimerStr !== 'NO LIMIT') {
        this.lastTimerStr = 'NO LIMIT';
        this.turnTimerEl.textContent = 'NO LIMIT';
      }
      nextTimerColor = '#a9e667';
      nextTimerWidth = '100%';
      nextTimerBgColor = '#7cb342';
    } else if (phase === 'player_aim') {
      const timeRatio = Phaser.Math.Clamp(turnTimeLeft / Math.max(1, turnTimeMax), 0, 1);
      const timeStr = turnTimeLeft < 10 ? `${turnTimeLeft.toFixed(1)}s` : `${Math.ceil(turnTimeLeft)}s`;
      const urgent = turnTimeLeft <= 5;
      const warn = turnTimeLeft <= 10;
      const normalBarColor = gameMode === '2p' && activePlayer === 'enemy' ? '#e46b56' : '#5b9fe3';
      const timerLabel = `TIME ${timeStr}`;
      if (this.lastTimerStr !== timerLabel) {
        this.lastTimerStr = timerLabel;
        this.turnTimerEl.textContent = timerLabel;
      }
      nextTimerColor = urgent ? '#ff644e' : warn ? '#ffae42' : '#f6d478';
      // Quantize to 0.5% steps so the bar animates smoothly without triggering layout 60x/sec
      nextTimerWidth = `${(Math.round(timeRatio * 200) * 0.5).toFixed(1)}%`;
      nextTimerBgColor = urgent ? '#e35442' : warn ? '#e59c38' : normalBarColor;
    } else {
      if (this.lastTimerStr !== '--') {
        this.lastTimerStr = '--';
        this.turnTimerEl.textContent = '--';
      }
      nextTimerColor = '#8d7f72';
      nextTimerWidth = '0%';
    }

    if (this.lastTimerColor !== nextTimerColor) {
      this.lastTimerColor = nextTimerColor;
      this.turnTimerEl.style.color = nextTimerColor;
    }
    if (this.lastTimerWidth !== nextTimerWidth) {
      this.lastTimerWidth = nextTimerWidth;
      this.turnTimerFillEl.style.width = nextTimerWidth;
    }
    if (nextTimerBgColor !== null && this.lastTimerBgColor !== nextTimerBgColor) {
      this.lastTimerBgColor = nextTimerBgColor;
      this.turnTimerFillEl.style.backgroundColor = nextTimerBgColor;
    }

    if (phase === 'player_aim') {
      if (this.selectedWeapon !== selectedWeapon || this.lastFireCharging !== isCharging) {
        this.setWeapon(selectedWeapon, isCharging);
      }

      const activeTank = activePlayer === 'player' ? player : enemy;
      const angleStr = `${Math.round(activeTank.barrelAngleDeg)}°`;
      if (this.lastAngleStr !== angleStr) {
        this.lastAngleStr = angleStr;
        this.angleValueEl.textContent = angleStr;
      }

      const pwr = isCharging ? chargePower01 : 0;
      const pctStr = isCharging ? `${Math.round(pwr * 100)}%` : 'READY';
      if (this.lastPowerPctStr !== pctStr) {
        this.lastPowerPctStr = pctStr;
        this.powerPctEl.textContent = pctStr;
      }

      const barColor = pwr < 0.5 ? '#e0a836' : pwr < 0.85 ? '#e8732c' : '#e03c2b';
      if (this.lastPowerBarColor !== barColor) {
        this.lastPowerBarColor = barColor;
        this.powerFillEl.style.backgroundColor = barColor;
      }
      const barWidth = `${(pwr * 100).toFixed(1)}%`;
      if (this.lastPowerBarWidth !== barWidth) {
        this.lastPowerBarWidth = barWidth;
        this.powerFillEl.style.width = barWidth;
      }

      const showMarker = this.lastShotPower !== null;
      if (this.lastShotMarkerVisible !== showMarker) {
        this.lastShotMarkerVisible = showMarker;
        this.powerLastMarkerEl.classList.toggle('hud-hidden', !showMarker);
      }
      if (showMarker) {
        const markerLeft = `${(this.lastShotPower! * 100).toFixed(1)}%`;
        if (this.lastShotMarkerLeft !== markerLeft) {
          this.lastShotMarkerLeft = markerLeft;
          this.powerLastMarkerEl.style.left = markerLeft;
        }
      }

      if (this.lastFireCharging !== isCharging) {
        this.lastFireCharging = isCharging;
        this.fireBtn.classList.toggle('charging', isCharging);
        this.fireBtn.textContent = isCharging ? 'CHARGING...' : 'HOLD TO FIRE';
      }
    }
  }
}
