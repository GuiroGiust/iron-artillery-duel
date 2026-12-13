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

  private bgmMuteBtn!: HTMLButtonElement;
  private muteBtn!: HTMLButtonElement;
  private pauseBtn!: HTMLButtonElement;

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
  private titleSubEl!: HTMLElement;
  private modeButtons!: Record<GameMode, HTMLButtonElement>;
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
        this.layout(this.scene.scale.width, this.scene.scale.height);
      }
    };
    window.addEventListener('pointerdown', this.pointerDetectHandler, { passive: true });

    this.blurHandler = () => this.releaseAllHeldInputs();
    window.addEventListener('blur', this.blurHandler);

    this.buildDom();
    this.layout(scene.scale.width, scene.scale.height);
  }

  public getRootObjects(): Phaser.GameObjects.GameObject[] {
    return [];
  }

  public destroy(): void {
    this.releaseAllHeldInputs();
    window.removeEventListener('pointerdown', this.pointerDetectHandler);
    window.removeEventListener('blur', this.blurHandler);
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

    centerCluster.append(this.turnBannerEl, this.windBadgeEl, this.weatherBadgeEl);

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

    utilBtns.append(this.bgmMuteBtn, this.muteBtn, this.pauseBtn);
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

    // === TITLE OVERLAY ===
    this.titleBackdrop = this.el('div', 'hud-modal-backdrop title-bg');
    const titleCard = this.el('div', 'hud-modal-card');
    titleCard.appendChild(this.el('h1', 'modal-title', 'IRON ARTILLERY DUEL'));
    this.titleSubEl = this.el('div', 'modal-sub', 'TURN-BASED SCRAP YARD TANK COMBAT');
    titleCard.appendChild(this.titleSubEl);

    const modeGrid = this.el('div', 'mode-grid');
    this.modeButtons = {} as GameHud['modeButtons'];
    const modeDefs: { id: GameMode; title: string; sub: string }[] = [
      { id: '1p', title: '1P VS AI', sub: 'SOLO CAMPAIGN' },
      { id: '2p', title: '2P LOCAL', sub: 'PASS & PLAY' },
    ];
    for (const m of modeDefs) {
      const btn = this.el('button', 'choice-btn');
      btn.type = 'button';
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

    const lightingGrid = this.el('div', 'lighting-grid');
    this.dayModeBtn = this.el('button', 'choice-btn');
    this.dayModeBtn.type = 'button';
    this.dayModeBtn.append(
      this.el('span', 'choice-title', 'DAY BATTLE'),
      this.el('span', 'choice-sub', 'FULL VISIBILITY'),
    );
    this.dayModeBtn.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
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

    this.titleControlsLineEl = this.el(
      'div',
      'modal-controls-line',
      'A/D MOVE   •   W/S AIM   •   1-4 SHELL   •   HOLD SPACE FIRE',
    );
    titleCard.appendChild(this.titleControlsLineEl);

    const ctaRow = this.el('div', 'title-cta-row');
    const startBtn = this.el('button', 'primary-btn', 'START BATTLE');
    startBtn.type = 'button';
    startBtn.addEventListener('click', (ev) => {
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

    ctaRow.append(startBtn, this.customizeBtn);
    titleCard.appendChild(ctaRow);
    this.titleBackdrop.appendChild(titleCard);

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
    this.bgmVolumeValueEl = this.el('span', 'volume-value', '50%');
    bgmHeader.append(bgmLabel, this.bgmVolumeValueEl);

    this.bgmVolumeSlider = document.createElement('input');
    this.bgmVolumeSlider.id = 'pause-bgm-slider';
    this.bgmVolumeSlider.type = 'range';
    this.bgmVolumeSlider.className = 'volume-slider';
    this.bgmVolumeSlider.min = '0';
    this.bgmVolumeSlider.max = '100';
    this.bgmVolumeSlider.step = '1';
    this.bgmVolumeSlider.value = '50';
    this.bgmVolumeSlider.style.setProperty('--vol-pct', '50%');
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
    this.sfxVolumeValueEl = this.el('span', 'volume-value', '100%');
    sfxHeader.append(sfxLabel, this.sfxVolumeValueEl);

    this.sfxVolumeSlider = document.createElement('input');
    this.sfxVolumeSlider.id = 'pause-sfx-slider';
    this.sfxVolumeSlider.type = 'range';
    this.sfxVolumeSlider.className = 'volume-slider';
    this.sfxVolumeSlider.min = '0';
    this.sfxVolumeSlider.max = '100';
    this.sfxVolumeSlider.step = '1';
    this.sfxVolumeSlider.value = '100';
    this.sfxVolumeSlider.style.setProperty('--vol-pct', '100%');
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
    const goCard = this.el('div', 'hud-modal-card compact');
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
    );

    this.refreshModeButtons();
    this.refreshNightButtons();
    this.refreshDifficultyButtons();
    this.refreshCustomizationUi(false);
    this.refreshWeaponCards(false);
    this.syncBgmButton(false);
    this.syncMasterMuteButton(false);
    this.syncPauseButton(false);
  }

  public setCustomization(custom: TankCustomization, animateUnlock = false): void {
    const wasUnlocked = this.customization.unlocked;
    this.customization = {
      ...custom,
      p2: { ...custom.p2 },
    };
    this.refreshCustomizationUi(animateUnlock && !wasUnlocked && custom.unlocked);
    this.refreshWeaponCards(false);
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

  public setMode(mode: GameMode): void {
    this.selectedMode = mode;
    this.refreshModeButtons();
    this.syncPlateTitles();
  }

  public setNightMode(nightMode: boolean): void {
    this.selectedNightMode = nightMode;
    this.refreshNightButtons();
    this.refreshWeaponCards(false);
    this.syncControlsHintText();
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
    const colors: Record<GameMode, string> = { '1p': '#e09f3e', '2p': '#5b9fe3' };
    for (const id of ['1p', '2p'] as GameMode[]) {
      const btn = this.modeButtons[id];
      const active = id === this.selectedMode;
      btn.classList.toggle('selected', active);
      btn.style.background = active ? colors[id] : 'rgba(42, 33, 27, 0.92)';
    }
    this.diffSectionEl.classList.toggle('hud-hidden', is2p);
    this.p2SectionEl.classList.toggle('hud-hidden', !is2p);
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
      this.customBackdrop.classList.toggle('hud-hidden', !showCustom);
      this.goBackdrop.classList.toggle('hud-hidden', !showGo);
      this.handoffBackdrop.classList.toggle('hud-hidden', !showHandoff);
      this.pauseBackdrop.classList.toggle('hud-hidden', !showPaused);
      this.topBar.classList.toggle('hud-hidden', !showPlay);
      this.pauseBtn.classList.toggle('hud-hidden', screen !== 'playing');
      this.bottomBar.classList.toggle('hud-hidden', !showControlBar);
      this.flightPromptEl.classList.toggle('hud-hidden', !showFlightPrompt);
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
          peekState.side === 'right' ? 'Peek at enemy to the right' : 'Peek at enemy to the left',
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
      const goKey = `${stats.mode}:${stats.nightMode}:${stats.winner}:${stats.turns}:${stats.playerShots}:${Math.round(stats.playerDamageDealt)}:${stats.p2Shots}:${Math.round(stats.p2DamageDealt)}:${stats.difficulty}`;
      if (this.lastGoKey !== goKey) {
        this.lastGoKey = goKey;
        const battleTimeTag = stats.nightMode ? '   •   Night Battle' : '';
        if (stats.mode === '2p') {
          const p1Won = stats.winner === 'player';
          this.goTitleEl.textContent = p1Won ? 'PLAYER 1 VICTORY' : 'PLAYER 2 VICTORY';
          this.goTitleEl.style.color = '#f2d084';
          this.goSubtitleEl.textContent = p1Won
            ? 'PLAYER 2 TANK SHATTERED INTO SCRAP'
            : 'PLAYER 1 TANK SHATTERED INTO SCRAP';
          this.goSubtitleEl.style.color = p1Won ? '#8fc2f5' : '#ff9685';
          this.goStatsEl.textContent =
            `Mode: 2P Local${battleTimeTag}   •   Turns: ${stats.turns}\n` +
            `P1: ${stats.playerShots} Shots, ${Math.round(stats.playerDamageDealt)} Dmg   •   P2: ${stats.p2Shots} Shots, ${Math.round(stats.p2DamageDealt)} Dmg`;
        } else {
          const won = stats.winner === 'player';
          const diffLabel = DIFFICULTY_INFO[stats.difficulty].label;
          this.goTitleEl.textContent = won ? 'VICTORY' : 'DEFEAT';
          this.goTitleEl.style.color = won ? '#f2d084' : '#e46958';
          this.goSubtitleEl.textContent = won
            ? `AI (${diffLabel}) SHATTERED INTO SCRAP`
            : `DEFEATED BY ${diffLabel} AI`;
          this.goSubtitleEl.style.color = '#d4c8b8';
          this.goStatsEl.textContent =
            `Difficulty: ${diffLabel}${battleTimeTag}   •   Turns: ${stats.turns}   •   Shots: ${stats.playerShots}\n` +
            `Direct Hits: ${stats.playerDirectHits}   •   Damage Dealt: ${Math.round(stats.playerDamageDealt)}`;
        }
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

    let bannerColor = '#7c6855';
    let bannerTitle = 'SETTLING';
    let bannerTextColor = '#dfd2c2';
    if (phase === 'player_aim' || phase === 'turn_handoff') {
      if (gameMode === '2p') {
        const isP1 = activePlayer === 'player';
        bannerColor = phase === 'player_aim' && turnTimeLeft <= 5 ? '#e35442' : isP1 ? '#5b9fe3' : '#e46b56';
        bannerTitle = isP1 ? "PLAYER 1'S TURN" : "PLAYER 2'S TURN";
        bannerTextColor = isP1 ? '#a6d4ff' : '#ff9d8f';
      } else {
        bannerColor = turnTimeLeft <= 5 ? '#e35442' : '#5b9fe3';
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
