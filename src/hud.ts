import Phaser from 'phaser';
import { AiDifficulty, GameMode, MatchStats, ScreenState, ShellType, TankState, TurnPhase, WindState } from './types';
import { WEAPON_ORDER, WEAPONS } from './weapons';

export interface HudCallbacks {
  onStartGame: () => void;
  onPlayAgain: () => void;
  onSelectMode: (mode: GameMode) => void;
  onSelectDifficulty: (difficulty: AiDifficulty) => void;
  onConfirmHandoff: () => void;
  onSelectWeapon: (weapon: ShellType) => void;
  onToggleMute: () => boolean;
  onToggleBgmMute: () => boolean;
  onTogglePause: () => void;
  onResumeGame: () => void;
  onRestartMatch: () => void;
  onMainMenu: () => void;
  onFirePointerDown: () => void;
  onFirePointerUp: () => void;
  onAngleAdjust: (deltaDeg: number) => void;
}

const DIFFICULTY_INFO: Record<AiDifficulty, { label: string; sub: string; desc: string; color: number }> = {
  recruit: {
    label: 'RECRUIT',
    sub: 'EASY',
    desc: 'RECRUIT (EASY): Wide shot spread  •  Ignores wind  •  Minimal movement',
    color: 0x7cb342,
  },
  veteran: {
    label: 'VETERAN',
    sub: 'MEDIUM',
    desc: 'VETERAN (MEDIUM): Moderate accuracy  •  Partial wind read  •  Adapts',
    color: 0xe09f3e,
  },
  ace: {
    label: 'ACE',
    sub: 'HARD',
    desc: 'ACE (HARD): Full wind ballistics  •  Obstacle clearance  •  Tactical move',
    color: 0xe35442,
  },
};

export class GameHud {
  private scene: Phaser.Scene;
  private cb: HudCallbacks;

  private playerPlate!: Phaser.GameObjects.Container;
  private playerPlateBg!: Phaser.GameObjects.Graphics;
  private playerTitleText!: Phaser.GameObjects.Text;
  private playerHpFill!: Phaser.GameObjects.Rectangle;
  private playerHpText!: Phaser.GameObjects.Text;

  private enemyPlate!: Phaser.GameObjects.Container;
  private enemyPlateBg!: Phaser.GameObjects.Graphics;
  private enemyTitleText!: Phaser.GameObjects.Text;
  private enemyHpFill!: Phaser.GameObjects.Rectangle;
  private enemyHpText!: Phaser.GameObjects.Text;

  private turnBanner!: Phaser.GameObjects.Container;
  private turnBannerBg!: Phaser.GameObjects.Graphics;
  private turnLabel!: Phaser.GameObjects.Text;
  private turnSubLabel!: Phaser.GameObjects.Text;
  private turnTimerText!: Phaser.GameObjects.Text;
  private turnTimerTrough!: Phaser.GameObjects.Rectangle;
  private turnTimerFill!: Phaser.GameObjects.Rectangle;

  private windBadge!: Phaser.GameObjects.Container;
  private windBadgeBg!: Phaser.GameObjects.Graphics;
  private windArrowGfx!: Phaser.GameObjects.Graphics;
  private windSpeedText!: Phaser.GameObjects.Text;

  private bgmMuteBtn!: Phaser.GameObjects.Container;
  private bgmMuteBg!: Phaser.GameObjects.Graphics;
  private bgmMuteLabel!: Phaser.GameObjects.Text;

  private muteBtn!: Phaser.GameObjects.Container;
  private muteBg!: Phaser.GameObjects.Graphics;
  private muteLabel!: Phaser.GameObjects.Text;

  private pauseBtn!: Phaser.GameObjects.Container;
  private pauseBg!: Phaser.GameObjects.Graphics;
  private pauseLabel!: Phaser.GameObjects.Text;

  private controlBar!: Phaser.GameObjects.Container;
  private controlBg!: Phaser.GameObjects.Graphics;
  private weaponBar!: Phaser.GameObjects.Container;
  private weaponCards!: Record<
    ShellType,
    {
      container: Phaser.GameObjects.Container;
      bg: Phaser.GameObjects.Graphics;
      keyBadge: Phaser.GameObjects.Text;
      nameText: Phaser.GameObjects.Text;
      subText: Phaser.GameObjects.Text;
    }
  >;
  private angleValueText!: Phaser.GameObjects.Text;
  private angleMinusBtn!: Phaser.GameObjects.Container;
  private anglePlusBtn!: Phaser.GameObjects.Container;
  private powerFill!: Phaser.GameObjects.Rectangle;
  private powerLastMarker!: Phaser.GameObjects.Rectangle;
  private powerPctText!: Phaser.GameObjects.Text;
  private fireBtn!: Phaser.GameObjects.Container;
  private fireBtnBg!: Phaser.GameObjects.Graphics;
  private fireBtnText!: Phaser.GameObjects.Text;
  private controlsHint!: Phaser.GameObjects.Text;
  private flightPrompt!: Phaser.GameObjects.Container;
  private flightPromptBg!: Phaser.GameObjects.Graphics;
  private flightPromptText!: Phaser.GameObjects.Text;

  private handoffBackdrop!: Phaser.GameObjects.Rectangle;
  private handoffOverlay!: Phaser.GameObjects.Container;
  private handoffCard!: Phaser.GameObjects.Graphics;
  private handoffTurnSub!: Phaser.GameObjects.Text;
  private handoffHeading!: Phaser.GameObjects.Text;
  private handoffDesc!: Phaser.GameObjects.Text;
  private handoffReadyBtn!: Phaser.GameObjects.Container;
  private handoffReadyBg!: Phaser.GameObjects.Graphics;
  private handoffReadyText!: Phaser.GameObjects.Text;
  private handoffHint!: Phaser.GameObjects.Text;

  private pauseBackdrop!: Phaser.GameObjects.Rectangle;
  private pauseOverlay!: Phaser.GameObjects.Container;
  private pauseCard!: Phaser.GameObjects.Graphics;
  private pauseResumeBtn!: Phaser.GameObjects.Container;
  private pauseResumeBg!: Phaser.GameObjects.Graphics;
  private pauseRestartBtn!: Phaser.GameObjects.Container;
  private pauseRestartBg!: Phaser.GameObjects.Graphics;
  private pauseMenuBtn!: Phaser.GameObjects.Container;
  private pauseMenuBg!: Phaser.GameObjects.Graphics;

  private titleBackdrop!: Phaser.GameObjects.Rectangle;
  private titleOverlay!: Phaser.GameObjects.Container;
  private titleCard!: Phaser.GameObjects.Graphics;
  private titleHeading!: Phaser.GameObjects.Text;
  private titleSub!: Phaser.GameObjects.Text;
  private modeButtons!: Record<
    GameMode,
    {
      container: Phaser.GameObjects.Container;
      bg: Phaser.GameObjects.Graphics;
      label: Phaser.GameObjects.Text;
      sub: Phaser.GameObjects.Text;
    }
  >;
  private diffHeader!: Phaser.GameObjects.Text;
  private diffButtons!: Record<
    AiDifficulty,
    {
      container: Phaser.GameObjects.Container;
      bg: Phaser.GameObjects.Graphics;
      label: Phaser.GameObjects.Text;
      sub: Phaser.GameObjects.Text;
    }
  >;
  private diffDescText!: Phaser.GameObjects.Text;
  private p2ModeGroup!: Phaser.GameObjects.Container;
  private titlePillsText!: Phaser.GameObjects.Text;
  private startBtn!: Phaser.GameObjects.Container;
  private startBtnBg!: Phaser.GameObjects.Graphics;
  private startBtnText!: Phaser.GameObjects.Text;

  private goBackdrop!: Phaser.GameObjects.Rectangle;
  private gameOverOverlay!: Phaser.GameObjects.Container;
  private goCard!: Phaser.GameObjects.Graphics;
  private goTitle!: Phaser.GameObjects.Text;
  private goSubtitle!: Phaser.GameObjects.Text;
  private goStatsText!: Phaser.GameObjects.Text;
  private playAgainBtn!: Phaser.GameObjects.Container;
  private playAgainBg!: Phaser.GameObjects.Graphics;
  private playAgainText!: Phaser.GameObjects.Text;

  private selectedMode: GameMode = '1p';
  private selectedDifficulty: AiDifficulty = 'veteran';
  private selectedWeapon: ShellType = 'he';
  private lastShotPower: number | null = null;
  private lastPlayerActive: boolean | null = null;
  private lastEnemyActive: boolean | null = null;
  private lastBannerColor: number | null = null;
  private lastFireCharging: boolean | null = null;
  private lastPausedState: boolean | null = null;
  private lastBgmMutedState: boolean | null = null;
  private lastMasterMutedState: boolean | null = null;
  private lastHandoffOwner: 'player' | 'enemy' | null = null;
  private lastPlateMode: GameMode | null = null;
  private lastRenderedWindKey = '';

  constructor(
    scene: Phaser.Scene,
    cb: HudCallbacks,
    initialDifficulty: AiDifficulty = 'veteran',
    initialMode: GameMode = '1p',
  ) {
    this.scene = scene;
    this.cb = cb;
    this.selectedDifficulty = initialDifficulty;
    this.selectedMode = initialMode;
    this.createElements();
    this.layout(scene.scale.width, scene.scale.height);
  }

  public getRootObjects(): Phaser.GameObjects.GameObject[] {
    return [
      this.playerPlate,
      this.enemyPlate,
      this.turnBanner,
      this.windBadge,
      this.controlBar,
      this.flightPrompt,
      this.handoffBackdrop,
      this.handoffOverlay,
      this.pauseBackdrop,
      this.pauseOverlay,
      this.bgmMuteBtn,
      this.muteBtn,
      this.pauseBtn,
      this.titleBackdrop,
      this.titleOverlay,
      this.goBackdrop,
      this.gameOverOverlay,
    ];
  }

  private createElements(): void {
    const fontFamily = '"ChakraPetch", sans-serif';

    // Player Plate
    this.playerPlate = this.scene.add.container(0, 0).setDepth(100);
    this.playerPlateBg = this.scene.add.graphics();
    this.playerTitleText = this.scene.add
      .text(12, 8, 'YOU  •  IRON VANGUARD', {
        fontFamily,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#8fc2f5',
      })
      .setOrigin(0, 0);
    const pHpTrough = this.scene.add.rectangle(12, 27, 134, 14, 0x2d241e).setOrigin(0, 0);
    this.playerHpFill = this.scene.add.rectangle(13, 28, 132, 12, 0x3a82c9).setOrigin(0, 0);
    this.playerHpText = this.scene.add
      .text(204, 27, '100 / 100', {
        fontFamily,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f2eadc',
      })
      .setOrigin(1, 0);
    this.playerPlate.add([
      this.playerPlateBg,
      this.playerTitleText,
      pHpTrough,
      this.playerHpFill,
      this.playerHpText,
    ]);

    // Enemy Plate
    this.enemyPlate = this.scene.add.container(0, 0).setDepth(100);
    this.enemyPlateBg = this.scene.add.graphics();
    this.enemyTitleText = this.scene.add
      .text(12, 8, 'AI • VETERAN', {
        fontFamily,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ef8f77',
      })
      .setOrigin(0, 0);
    const eHpTrough = this.scene.add.rectangle(12, 27, 134, 14, 0x2d241e).setOrigin(0, 0);
    this.enemyHpFill = this.scene.add.rectangle(13, 28, 132, 12, 0xd94b3b).setOrigin(0, 0);
    this.enemyHpText = this.scene.add
      .text(204, 27, '100 / 100', {
        fontFamily,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f2eadc',
      })
      .setOrigin(1, 0);
    this.enemyPlate.add([
      this.enemyPlateBg,
      this.enemyTitleText,
      eHpTrough,
      this.enemyHpFill,
      this.enemyHpText,
    ]);

    // Turn Banner with integrated Turn Timer
    this.turnBanner = this.scene.add.container(0, 0).setDepth(100);
    this.turnBannerBg = this.scene.add.graphics();
    this.turnLabel = this.scene.add
      .text(0, -13, 'YOUR TURN', {
        fontFamily,
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#f6d478',
      })
      .setOrigin(0.5, 0.5);
    this.turnSubLabel = this.scene.add
      .text(-106, 8, 'TURN 1', {
        fontFamily,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#b8a99a',
      })
      .setOrigin(0, 0.5);
    this.turnTimerText = this.scene.add
      .text(106, 8, 'TIME 25s', {
        fontFamily,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#f6d478',
      })
      .setOrigin(1, 0.5);
    this.turnTimerTrough = this.scene.add.rectangle(-108, 21, 216, 5, 0x2b221c).setOrigin(0, 0);
    this.turnTimerFill = this.scene.add.rectangle(-108, 21, 216, 5, 0x5b9fe3).setOrigin(0, 0);
    this.turnBanner.add([
      this.turnBannerBg,
      this.turnLabel,
      this.turnSubLabel,
      this.turnTimerText,
      this.turnTimerTrough,
      this.turnTimerFill,
    ]);

    // Top-screen Wind Indicator Badge (centered below Turn Banner)
    this.windBadge = this.scene.add.container(0, 0).setDepth(100);
    this.windBadgeBg = this.scene.add.graphics();
    const windTag = this.scene.add
      .text(-94, 0, 'WIND', {
        fontFamily,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#a89a8d',
      })
      .setOrigin(0, 0.5);
    this.windArrowGfx = this.scene.add.graphics();
    this.windSpeedText = this.scene.add
      .text(94, 0, 'CALM', {
        fontFamily,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f2e6d4',
      })
      .setOrigin(1, 0.5);
    this.windBadge.add([this.windBadgeBg, windTag, this.windArrowGfx, this.windSpeedText]);

    // BGM-Only Mute Button
    this.bgmMuteBtn = this.scene.add.container(0, 0).setDepth(100);
    this.bgmMuteBg = this.scene.add.graphics();
    this.bgmMuteLabel = this.scene.add
      .text(0, 0, 'BGM ON', {
        fontFamily,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f6d478',
      })
      .setOrigin(0.5, 0.5);
    this.bgmMuteBtn.add([this.bgmMuteBg, this.bgmMuteLabel]);
    this.bgmMuteBtn
      .setSize(76, 32)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
        event?.stopPropagation?.();
        const bgmMuted = this.cb.onToggleBgmMute();
        this.syncBgmButton(bgmMuted);
      });

    // Master Mute Button (SFX & Master)
    this.muteBtn = this.scene.add.container(0, 0).setDepth(100);
    this.muteBg = this.scene.add.graphics();
    this.muteLabel = this.scene.add
      .text(0, 0, 'SFX ON', {
        fontFamily,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#e8dccb',
      })
      .setOrigin(0.5, 0.5);
    this.muteBtn.add([this.muteBg, this.muteLabel]);
    this.muteBtn
      .setSize(68, 32)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
        event?.stopPropagation?.();
        const muted = this.cb.onToggleMute();
        this.lastMasterMutedState = muted;
        this.muteLabel.setText(muted ? 'MUTED' : 'SFX ON');
        this.muteLabel.setColor(muted ? '#d8705e' : '#e8dccb');
        this.drawTopHudBtn(this.muteBg, 68, 32, muted ? 0x8c4a3e : 0x6f5b4a);
      });

    // Pause Button
    this.pauseBtn = this.scene.add.container(0, 0).setDepth(100);
    this.pauseBg = this.scene.add.graphics();
    this.pauseLabel = this.scene.add
      .text(0, 0, 'PAUSE', {
        fontFamily,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#e8dccb',
      })
      .setOrigin(0.5, 0.5);
    this.pauseBtn.add([this.pauseBg, this.pauseLabel]);
    this.pauseBtn
      .setSize(72, 32)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
        event?.stopPropagation?.();
        this.cb.onTogglePause();
      });

    // === BOTTOM-CENTER CONTROL BAR + WEAPON SELECTOR ===
    this.controlBar = this.scene.add.container(0, 0).setDepth(100);

    this.weaponBar = this.scene.add.container(0, -58);
    this.weaponCards = {} as GameHud['weaponCards'];
    const cardSpacing = 144;
    const halfSpan = (WEAPON_ORDER.length - 1) * 0.5;
    for (let i = 0; i < WEAPON_ORDER.length; i++) {
      const wId = WEAPON_ORDER[i];
      const spec = WEAPONS[wId];
      const cx = (i - halfSpan) * cardSpacing;
      const card = this.scene.add.container(cx, 0);
      const bg = this.scene.add.graphics();
      const keyBadge = this.scene.add
        .text(-63, 0, `[${spec.keyHint}]`, {
          fontFamily,
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#b8a99a',
        })
        .setOrigin(0, 0.5);
      const icon = this.scene.add
        .image(-33, 0, spec.textureKey)
        .setScale(0.105)
        .setOrigin(0.5, 0.5);
      const nameText = this.scene.add
        .text(-16, -7, spec.name, {
          fontFamily,
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#f2e6d4',
        })
        .setOrigin(0, 0.5);
      const subText = this.scene.add
        .text(-16, 9, spec.subtitle, {
          fontFamily,
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#a89a8d',
        })
        .setOrigin(0, 0.5);

      card.add([bg, keyBadge, icon, nameText, subText]);
      card
        .setSize(138, 42)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
          event?.stopPropagation?.();
          this.cb.onSelectWeapon(wId);
        });

      this.weaponBar.add(card);
      this.weaponCards[wId] = { container: card, bg, keyBadge, nameText, subText };
    }

    this.controlBg = this.scene.add.graphics();
    this.controlBg.fillStyle(0x1b1511, 0.9);
    this.controlBg.lineStyle(2, 0x7c6047, 1);
    this.controlBg.fillRoundedRect(-272, -30, 544, 60, 10);
    this.controlBg.strokeRoundedRect(-272, -30, 544, 60, 10);

    const angleTag = this.scene.add
      .text(-195, -14, 'BARREL', {
        fontFamily,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#a89a8d',
      })
      .setOrigin(0.5, 0.5);

    this.angleValueText = this.scene.add
      .text(-195, 6, '45°', {
        fontFamily,
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#f2e6d0',
      })
      .setOrigin(0.5, 0.5);

    this.angleMinusBtn = this.makeSmallBtn(-244, 0, '-', () => this.cb.onAngleAdjust(-2));
    this.anglePlusBtn = this.makeSmallBtn(-146, 0, '+', () => this.cb.onAngleAdjust(2));

    const pwrTag = this.scene.add
      .text(-22, -14, 'SHOT POWER', {
        fontFamily,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#a89a8d',
      })
      .setOrigin(0.5, 0.5);

    this.powerPctText = this.scene.add
      .text(68, -14, 'READY', {
        fontFamily,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f6d478',
      })
      .setOrigin(1, 0.5);

    const powerTrough = this.scene.add.rectangle(-95, -2, 166, 16, 0x2b221c).setOrigin(0, 0).setStrokeStyle(1, 0x5c4a3c);
    this.powerFill = this.scene.add.rectangle(-93, 0, 162, 12, 0xe0a836).setOrigin(0, 0).setScale(0, 1);
    this.powerLastMarker = this.scene.add.rectangle(-95, 6, 3, 18, 0xffffff, 0.9).setVisible(false);

    this.fireBtn = this.scene.add.container(166, 0);
    this.fireBtnBg = this.scene.add.graphics();
    this.drawFireBtn(false);
    this.fireBtnText = this.scene.add
      .text(0, 0, 'HOLD TO FIRE', {
        fontFamily,
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#1b130e',
      })
      .setOrigin(0.5, 0.5);
    this.fireBtn.add([this.fireBtnBg, this.fireBtnText]);
    this.fireBtn
      .setSize(134, 44)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
        event?.stopPropagation?.();
        this.cb.onFirePointerDown();
      })
      .on('pointerup', () => this.cb.onFirePointerUp())
      .on('pointerout', () => this.cb.onFirePointerUp());

    this.controlsHint = this.scene.add
      .text(0, 44, 'A/D Move  •  W/S Aim  •  1-4 Shell  •  Hold SPACE to Fire', {
        fontFamily,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#d8cbb8',
      })
      .setOrigin(0.5, 0.5)
      .setShadow(0, 2, 'rgba(0,0,0,0.85)', 3);

    this.controlBar.add([
      this.weaponBar,
      this.controlBg,
      angleTag,
      this.angleValueText,
      this.angleMinusBtn,
      this.anglePlusBtn,
      pwrTag,
      this.powerPctText,
      powerTrough,
      this.powerFill,
      this.powerLastMarker,
      this.fireBtn,
      this.controlsHint,
    ]);
    this.refreshWeaponCards(false);

    // Mid-flight scatter split prompt
    this.flightPrompt = this.scene.add.container(0, 0).setDepth(100).setVisible(false);
    this.flightPromptBg = this.scene.add.graphics();
    this.flightPromptBg.fillStyle(0x1f1611, 0.9);
    this.flightPromptBg.lineStyle(2, 0xff7b47, 1);
    this.flightPromptBg.fillRoundedRect(-176, -18, 352, 36, 8);
    this.flightPromptBg.strokeRoundedRect(-176, -18, 352, 36, 8);
    this.flightPromptText = this.scene.add
      .text(0, 0, 'PRESS SPACE OR CLICK TO SPLIT SHELL!', {
        fontFamily,
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffb088',
      })
      .setOrigin(0.5, 0.5);
    this.flightPrompt.add([this.flightPromptBg, this.flightPromptText]);

    // === 2P TURN-READY HANDOFF OVERLAY ===
    this.handoffBackdrop = this.scene.add
      .rectangle(0, 0, 1280, 720, 0x0f0b09, 0.56)
      .setOrigin(0, 0)
      .setDepth(95)
      .setVisible(false)
      .setInteractive()
      .on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
        event?.stopPropagation?.();
      });

    this.handoffOverlay = this.scene.add.container(0, 0).setDepth(191).setVisible(false);
    this.handoffCard = this.scene.add.graphics();

    this.handoffTurnSub = this.scene.add
      .text(0, -84, 'PASS & PLAY  •  TURN 1', {
        fontFamily,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#c8bba8',
        letterSpacing: 1.5,
      })
      .setOrigin(0.5, 0.5);

    this.handoffHeading = this.scene.add
      .text(0, -40, "PLAYER 1'S TURN", {
        fontFamily,
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#8fc2f5',
      })
      .setOrigin(0.5, 0.5)
      .setShadow(0, 4, 'rgba(0,0,0,0.85)', 6);

    this.handoffDesc = this.scene.add
      .text(0, 2, 'Pass controls to Player 1 (Blue Tank)  •  Timer paused', {
        fontFamily,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#dfd2c2',
      })
      .setOrigin(0.5, 0.5);

    this.handoffReadyBtn = this.scene.add.container(0, 56);
    this.handoffReadyBg = this.scene.add.graphics();
    this.drawPrimaryBtn(this.handoffReadyBg, 252, 48, false);
    this.handoffReadyText = this.scene.add
      .text(0, 0, 'READY / START TURN', {
        fontFamily,
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#1b120c',
      })
      .setOrigin(0.5, 0.5);
    this.handoffReadyBtn.add([this.handoffReadyBg, this.handoffReadyText]);
    this.handoffReadyBtn
      .setSize(252, 48)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => this.drawPrimaryBtn(this.handoffReadyBg, 252, 48, true))
      .on('pointerout', () => this.drawPrimaryBtn(this.handoffReadyBg, 252, 48, false))
      .on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
        event?.stopPropagation?.();
        this.cb.onConfirmHandoff();
      });

    this.handoffHint = this.scene.add
      .text(0, 98, 'PRESS SPACE OR ENTER TO BEGIN TURN', {
        fontFamily,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#a89a8d',
        letterSpacing: 1.2,
      })
      .setOrigin(0.5, 0.5);

    this.handoffOverlay.add([
      this.handoffCard,
      this.handoffTurnSub,
      this.handoffHeading,
      this.handoffDesc,
      this.handoffReadyBtn,
      this.handoffHint,
    ]);
    this.drawHandoffCard('player');

    // === PAUSE OVERLAY ===
    this.pauseBackdrop = this.scene.add
      .rectangle(0, 0, 1280, 720, 0x0f0b09, 0.62)
      .setOrigin(0, 0)
      .setDepth(195)
      .setVisible(false)
      .setInteractive()
      .on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
        event?.stopPropagation?.();
      });

    this.pauseOverlay = this.scene.add.container(0, 0).setDepth(196).setVisible(false);
    this.pauseCard = this.scene.add.graphics();
    this.pauseCard.fillStyle(0x1f1713, 0.95);
    this.pauseCard.lineStyle(3, 0xc7803c, 1);
    this.pauseCard.fillRoundedRect(-210, -142, 420, 284, 12);
    this.pauseCard.strokeRoundedRect(-210, -142, 420, 284, 12);
    this.pauseCard.lineStyle(1.5, 0x6f5b4a, 0.65);
    this.pauseCard.strokeRoundedRect(-202, -134, 404, 268, 9);

    const pauseHeading = this.scene.add
      .text(0, -96, 'PAUSED', {
        fontFamily,
        fontSize: '40px',
        fontStyle: 'bold',
        color: '#f2d084',
      })
      .setOrigin(0.5, 0.5)
      .setShadow(0, 4, 'rgba(0,0,0,0.85)', 6);

    const pauseSub = this.scene.add
      .text(0, -56, 'BATTLE SUSPENDED  •  ESC OR P TO RESUME', {
        fontFamily,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#c8bba8',
        letterSpacing: 1.4,
      })
      .setOrigin(0.5, 0.5);

    this.pauseResumeBtn = this.scene.add.container(0, -6);
    this.pauseResumeBg = this.scene.add.graphics();
    this.drawPrimaryBtn(this.pauseResumeBg, 224, 48, false);
    const resumeTxt = this.scene.add
      .text(0, 0, 'RESUME', {
        fontFamily,
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#1b120c',
      })
      .setOrigin(0.5, 0.5);
    this.pauseResumeBtn.add([this.pauseResumeBg, resumeTxt]);
    this.pauseResumeBtn
      .setSize(224, 48)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => this.drawPrimaryBtn(this.pauseResumeBg, 224, 48, true))
      .on('pointerout', () => this.drawPrimaryBtn(this.pauseResumeBg, 224, 48, false))
      .on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
        event?.stopPropagation?.();
        this.cb.onResumeGame();
      });

    this.pauseRestartBtn = this.scene.add.container(0, 52);
    this.pauseRestartBg = this.scene.add.graphics();
    this.drawSecondaryBtn(this.pauseRestartBg, 224, 40, false);
    const restartTxt = this.scene.add
      .text(0, 0, 'RESTART MATCH', {
        fontFamily,
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#f2e6d4',
      })
      .setOrigin(0.5, 0.5);
    this.pauseRestartBtn.add([this.pauseRestartBg, restartTxt]);
    this.pauseRestartBtn
      .setSize(224, 40)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => this.drawSecondaryBtn(this.pauseRestartBg, 224, 40, true))
      .on('pointerout', () => this.drawSecondaryBtn(this.pauseRestartBg, 224, 40, false))
      .on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
        event?.stopPropagation?.();
        this.cb.onRestartMatch();
      });

    this.pauseMenuBtn = this.scene.add.container(0, 102);
    this.pauseMenuBg = this.scene.add.graphics();
    this.drawSecondaryBtn(this.pauseMenuBg, 224, 40, false);
    const menuTxt = this.scene.add
      .text(0, 0, 'MAIN MENU', {
        fontFamily,
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#d8cbb8',
      })
      .setOrigin(0.5, 0.5);
    this.pauseMenuBtn.add([this.pauseMenuBg, menuTxt]);
    this.pauseMenuBtn
      .setSize(224, 40)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => this.drawSecondaryBtn(this.pauseMenuBg, 224, 40, true))
      .on('pointerout', () => this.drawSecondaryBtn(this.pauseMenuBg, 224, 40, false))
      .on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
        event?.stopPropagation?.();
        this.cb.onMainMenu();
      });

    this.pauseOverlay.add([
      this.pauseCard,
      pauseHeading,
      pauseSub,
      this.pauseResumeBtn,
      this.pauseRestartBtn,
      this.pauseMenuBtn,
    ]);

    // === TITLE OVERLAY ===
    this.titleBackdrop = this.scene.add.rectangle(0, 0, 1280, 720, 0x110c09, 0.45).setOrigin(0, 0).setDepth(199);
    this.titleOverlay = this.scene.add.container(0, 0).setDepth(200);
    this.titleCard = this.scene.add.graphics();
    this.titleCard.fillStyle(0x1f1713, 0.92);
    this.titleCard.lineStyle(3, 0xb87638, 1);
    this.titleCard.fillRoundedRect(-300, -198, 600, 396, 12);
    this.titleCard.strokeRoundedRect(-300, -198, 600, 396, 12);

    this.titleHeading = this.scene.add
      .text(0, -154, 'IRON ARTILLERY DUEL', {
        fontFamily,
        fontSize: '38px',
        fontStyle: 'bold',
        color: '#f2d084',
      })
      .setOrigin(0.5, 0.5)
      .setShadow(0, 4, 'rgba(0,0,0,0.85)', 6);

    this.titleSub = this.scene.add
      .text(0, -116, 'TURN-BASED SCRAP YARD TANK COMBAT', {
        fontFamily,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#c8bba8',
        letterSpacing: 1.8,
      })
      .setOrigin(0.5, 0.5);

    this.modeButtons = {} as GameHud['modeButtons'];
    const modes: { id: GameMode; label: string; sub: string; x: number }[] = [
      { id: '1p', label: '1P VS AI', sub: 'SOLO CAMPAIGN', x: -132 },
      { id: '2p', label: '2P LOCAL', sub: 'PASS & PLAY', x: 132 },
    ];
    for (const m of modes) {
      const container = this.scene.add.container(m.x, -72);
      const bg = this.scene.add.graphics();
      const label = this.scene.add
        .text(0, -7, m.label, {
          fontFamily,
          fontSize: '16px',
          fontStyle: 'bold',
          color: '#f2e6d4',
        })
        .setOrigin(0.5, 0.5);
      const sub = this.scene.add
        .text(0, 11, m.sub, {
          fontFamily,
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#b8a99a',
        })
        .setOrigin(0.5, 0.5);
      container.add([bg, label, sub]);
      container
        .setSize(248, 44)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
          event?.stopPropagation?.();
          this.setMode(m.id);
          this.cb.onSelectMode(m.id);
        });
      this.modeButtons[m.id] = { container, bg, label, sub };
    }

    this.diffHeader = this.scene.add
      .text(0, -28, 'SELECT AI OPPONENT DIFFICULTY', {
        fontFamily,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#a89a8d',
        letterSpacing: 1.5,
      })
      .setOrigin(0.5, 0.5);

    this.diffButtons = {} as GameHud['diffButtons'];
    const diffs: AiDifficulty[] = ['recruit', 'veteran', 'ace'];
    for (let i = 0; i < diffs.length; i++) {
      const diff = diffs[i];
      const info = DIFFICULTY_INFO[diff];
      const bx = (i - 1) * 172;
      const by = 10;
      const container = this.scene.add.container(bx, by);
      const bg = this.scene.add.graphics();
      const label = this.scene.add
        .text(0, -7, info.label, {
          fontFamily,
          fontSize: '16px',
          fontStyle: 'bold',
          color: '#f2e6d4',
        })
        .setOrigin(0.5, 0.5);
      const sub = this.scene.add
        .text(0, 12, info.sub, {
          fontFamily,
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#b8a99a',
        })
        .setOrigin(0.5, 0.5);
      container.add([bg, label, sub]);
      container
        .setSize(156, 48)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
          event?.stopPropagation?.();
          this.setDifficulty(diff);
          this.cb.onSelectDifficulty(diff);
        });
      this.diffButtons[diff] = { container, bg, label, sub };
    }

    this.diffDescText = this.scene.add
      .text(0, 52, DIFFICULTY_INFO[this.selectedDifficulty].desc, {
        fontFamily,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#dfd2c2',
      })
      .setOrigin(0.5, 0.5);

    // 2P Local Matchup Info Group (shown when 2P Local mode is active)
    this.p2ModeGroup = this.scene.add.container(0, 0).setVisible(false);
    const p2Header = this.scene.add
      .text(0, -28, 'LOCAL PASS-AND-PLAY MATCHUP', {
        fontFamily,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#a89a8d',
        letterSpacing: 1.5,
      })
      .setOrigin(0.5, 0.5);
    const p2CardsGfx = this.scene.add.graphics();
    p2CardsGfx.fillStyle(0x162230, 0.94);
    p2CardsGfx.lineStyle(2, 0x5b9fe3, 1);
    p2CardsGfx.fillRoundedRect(-229, -14, 206, 48, 8);
    p2CardsGfx.strokeRoundedRect(-229, -14, 206, 48, 8);

    p2CardsGfx.fillStyle(0x2d1815, 0.94);
    p2CardsGfx.lineStyle(2, 0xe46b56, 1);
    p2CardsGfx.fillRoundedRect(23, -14, 206, 48, 8);
    p2CardsGfx.strokeRoundedRect(23, -14, 206, 48, 8);

    const p2Badge1Title = this.scene.add
      .text(-126, 2, 'PLAYER 1', {
        fontFamily,
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#8fc2f5',
      })
      .setOrigin(0.5, 0.5);
    const p2Badge1Sub = this.scene.add
      .text(-126, 20, 'NAVY TANK  •  LEFT', {
        fontFamily,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#b8d4f0',
      })
      .setOrigin(0.5, 0.5);

    const p2Vs = this.scene.add
      .text(0, 10, 'VS', {
        fontFamily,
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#f2d084',
      })
      .setOrigin(0.5, 0.5);

    const p2Badge2Title = this.scene.add
      .text(126, 2, 'PLAYER 2', {
        fontFamily,
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ff9685',
      })
      .setOrigin(0.5, 0.5);
    const p2Badge2Sub = this.scene.add
      .text(126, 20, 'RED TANK  •  RIGHT', {
        fontFamily,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#f0beb6',
      })
      .setOrigin(0.5, 0.5);

    const p2Desc = this.scene.add
      .text(0, 52, 'Share this device & alternate turns  •  Timer pauses during handoff', {
        fontFamily,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#dfd2c2',
      })
      .setOrigin(0.5, 0.5);

    this.p2ModeGroup.add([
      p2Header,
      p2CardsGfx,
      p2Badge1Title,
      p2Badge1Sub,
      p2Vs,
      p2Badge2Title,
      p2Badge2Sub,
      p2Desc,
    ]);

    this.titlePillsText = this.scene.add
      .text(0, 88, 'A/D MOVE   •   W/S AIM   •   1-4 SHELL   •   HOLD SPACE FIRE', {
        fontFamily,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#e59f5c',
      })
      .setOrigin(0.5, 0.5);

    this.startBtn = this.scene.add.container(0, 144);
    this.startBtnBg = this.scene.add.graphics();
    this.drawPrimaryBtn(this.startBtnBg, 236, 50, false);
    this.startBtnText = this.scene.add
      .text(0, 0, 'START BATTLE', {
        fontFamily,
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#1b120c',
      })
      .setOrigin(0.5, 0.5);
    this.startBtn.add([this.startBtnBg, this.startBtnText]);
    this.startBtn
      .setSize(236, 50)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => this.drawPrimaryBtn(this.startBtnBg, 236, 50, true))
      .on('pointerout', () => this.drawPrimaryBtn(this.startBtnBg, 236, 50, false))
      .on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
        event?.stopPropagation?.();
        this.cb.onStartGame();
      });

    this.titleOverlay.add([
      this.titleCard,
      this.titleHeading,
      this.titleSub,
      this.modeButtons['1p'].container,
      this.modeButtons['2p'].container,
      this.diffHeader,
      this.diffButtons.recruit.container,
      this.diffButtons.veteran.container,
      this.diffButtons.ace.container,
      this.diffDescText,
      this.p2ModeGroup,
      this.titlePillsText,
      this.startBtn,
    ]);
    this.refreshModeButtons();
    this.refreshDifficultyButtons();

    // === GAME OVER OVERLAY ===
    this.goBackdrop = this.scene.add.rectangle(0, 0, 1280, 720, 0x0f0b09, 0.58).setOrigin(0, 0).setDepth(209).setVisible(false);
    this.gameOverOverlay = this.scene.add.container(0, 0).setDepth(210).setVisible(false);
    this.goCard = this.scene.add.graphics();
    this.goCard.fillStyle(0x1f1713, 0.94);
    this.goCard.lineStyle(3, 0xc7803c, 1);
    this.goCard.fillRoundedRect(-260, -128, 520, 256, 12);
    this.goCard.strokeRoundedRect(-260, -128, 520, 256, 12);

    this.goTitle = this.scene.add
      .text(0, -78, 'VICTORY', {
        fontFamily,
        fontSize: '44px',
        fontStyle: 'bold',
        color: '#f2d084',
      })
      .setOrigin(0.5, 0.5)
      .setShadow(0, 4, 'rgba(0,0,0,0.85)', 6);

    this.goSubtitle = this.scene.add
      .text(0, -34, 'ENEMY TANK SHATTERED INTO SCRAP', {
        fontFamily,
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#d4c8b8',
      })
      .setOrigin(0.5, 0.5);

    this.goStatsText = this.scene.add
      .text(0, 14, '', {
        fontFamily,
        fontSize: '15px',
        color: '#f2e6d4',
        align: 'center',
        lineSpacing: 6,
      })
      .setOrigin(0.5, 0.5);

    this.playAgainBtn = this.scene.add.container(0, 86);
    this.playAgainBg = this.scene.add.graphics();
    this.drawPrimaryBtn(this.playAgainBg, 220, 52, false);
    this.playAgainText = this.scene.add
      .text(0, 0, 'PLAY AGAIN', {
        fontFamily,
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#1b120c',
      })
      .setOrigin(0.5, 0.5);
    this.playAgainBtn.add([this.playAgainBg, this.playAgainText]);
    this.playAgainBtn
      .setSize(220, 52)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => this.drawPrimaryBtn(this.playAgainBg, 220, 52, true))
      .on('pointerout', () => this.drawPrimaryBtn(this.playAgainBg, 220, 52, false))
      .on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
        event?.stopPropagation?.();
        this.cb.onPlayAgain();
      });

    this.gameOverOverlay.add([
      this.goCard,
      this.goTitle,
      this.goSubtitle,
      this.goStatsText,
      this.playAgainBtn,
    ]);

    this.playerPlate.setScrollFactor(0, 0, true);
    this.enemyPlate.setScrollFactor(0, 0, true);
    this.turnBanner.setScrollFactor(0, 0, true);
    this.windBadge.setScrollFactor(0, 0, true);
    this.bgmMuteBtn.setScrollFactor(0, 0, true);
    this.muteBtn.setScrollFactor(0, 0, true);
    this.pauseBtn.setScrollFactor(0, 0, true);
    this.controlBar.setScrollFactor(0, 0, true);
    this.weaponBar.setScrollFactor(0, 0, true);
    for (const wId of WEAPON_ORDER) {
      this.weaponCards[wId].container.setScrollFactor(0, 0, true);
    }
    this.angleMinusBtn.setScrollFactor(0, 0, true);
    this.anglePlusBtn.setScrollFactor(0, 0, true);
    this.fireBtn.setScrollFactor(0, 0, true);
    this.flightPrompt.setScrollFactor(0, 0, true);
    this.handoffBackdrop.setScrollFactor(0, 0);
    this.handoffOverlay.setScrollFactor(0, 0, true);
    this.handoffReadyBtn.setScrollFactor(0, 0, true);
    this.pauseBackdrop.setScrollFactor(0, 0);
    this.pauseOverlay.setScrollFactor(0, 0, true);
    this.pauseResumeBtn.setScrollFactor(0, 0, true);
    this.pauseRestartBtn.setScrollFactor(0, 0, true);
    this.pauseMenuBtn.setScrollFactor(0, 0, true);
    this.titleBackdrop.setScrollFactor(0, 0);
    this.titleOverlay.setScrollFactor(0, 0, true);
    this.modeButtons['1p'].container.setScrollFactor(0, 0, true);
    this.modeButtons['2p'].container.setScrollFactor(0, 0, true);
    for (const d of diffs) {
      this.diffButtons[d].container.setScrollFactor(0, 0, true);
    }
    this.startBtn.setScrollFactor(0, 0, true);
    this.goBackdrop.setScrollFactor(0, 0);
    this.gameOverOverlay.setScrollFactor(0, 0, true);
    this.playAgainBtn.setScrollFactor(0, 0, true);
  }

  public setMode(mode: GameMode): void {
    this.selectedMode = mode;
    this.refreshModeButtons();
    this.syncPlateTitles();
  }

  public setDifficulty(difficulty: AiDifficulty): void {
    this.selectedDifficulty = difficulty;
    this.refreshDifficultyButtons();
    this.syncPlateTitles();
  }

  public setMapName(mapName: string): void {
    if (this.titleSub) {
      this.titleSub.setText(`SECTOR: ${mapName}  •  SCRAP YARD TANK COMBAT`);
    }
  }

  public setWeapon(weapon: ShellType, locked = false): void {
    this.selectedWeapon = weapon;
    this.refreshWeaponCards(locked);
  }

  private refreshWeaponCards(locked: boolean): void {
    if (!this.weaponCards) return;
    for (const wId of WEAPON_ORDER) {
      const card = this.weaponCards[wId];
      const spec = WEAPONS[wId];
      const active = wId === this.selectedWeapon;

      card.bg.clear();
      card.bg.fillStyle(active ? 0x2f241c : 0x1a1410, active ? 0.96 : 0.88);
      card.bg.lineStyle(active ? 2.5 : 1.5, active ? spec.colorNum : 0x5c4a3c, locked && !active ? 0.5 : 1);
      card.bg.fillRoundedRect(-69, -21, 138, 42, 7);
      card.bg.strokeRoundedRect(-69, -21, 138, 42, 7);

      if (active) {
        card.bg.fillStyle(spec.colorNum, 0.16);
        card.bg.fillRoundedRect(-67, -19, 134, 38, 6);
      }

      card.keyBadge.setColor(active ? spec.colorHex : '#8d7d70');
      card.nameText.setColor(active ? '#fff3dc' : '#cfc2b2');
      card.subText.setColor(active ? spec.colorHex : '#8e8073');
      card.container.setAlpha(locked && !active ? 0.55 : 1);
    }
  }

  private refreshModeButtons(): void {
    if (!this.modeButtons) return;
    const is2p = this.selectedMode === '2p';
    const modeDefs: { id: GameMode; accent: number }[] = [
      { id: '1p', accent: 0xe09f3e },
      { id: '2p', accent: 0x5b9fe3 },
    ];
    for (const m of modeDefs) {
      const btn = this.modeButtons[m.id];
      const active = m.id === this.selectedMode;
      btn.bg.clear();
      btn.bg.fillStyle(active ? m.accent : 0x2a211b, active ? 0.95 : 0.9);
      btn.bg.lineStyle(2, active ? 0xffe4a0 : 0x6f5b4a, 1);
      btn.bg.fillRoundedRect(-124, -22, 248, 44, 8);
      btn.bg.strokeRoundedRect(-124, -22, 248, 44, 8);
      btn.label.setColor(active ? '#18110b' : '#f2e6d4');
      btn.sub.setColor(active ? '#2c1d12' : '#9c8c7e');
    }

    this.diffHeader.setVisible(!is2p);
    this.diffDescText.setVisible(!is2p);
    for (const d of ['recruit', 'veteran', 'ace'] as AiDifficulty[]) {
      this.diffButtons[d].container.setVisible(!is2p);
    }
    this.p2ModeGroup.setVisible(is2p);
  }

  private refreshDifficultyButtons(): void {
    if (!this.diffButtons) return;
    const diffs: AiDifficulty[] = ['recruit', 'veteran', 'ace'];
    for (const d of diffs) {
      const btn = this.diffButtons[d];
      const info = DIFFICULTY_INFO[d];
      const active = d === this.selectedDifficulty;
      btn.bg.clear();
      btn.bg.fillStyle(active ? info.color : 0x2a211b, active ? 0.95 : 0.9);
      btn.bg.lineStyle(2, active ? 0xffe4a0 : 0x6f5b4a, 1);
      btn.bg.fillRoundedRect(-78, -24, 156, 48, 8);
      btn.bg.strokeRoundedRect(-78, -24, 156, 48, 8);
      btn.label.setColor(active ? '#18110b' : '#f2e6d4');
      btn.sub.setColor(active ? '#2c1d12' : '#9c8c7e');
    }
    this.diffDescText.setText(DIFFICULTY_INFO[this.selectedDifficulty].desc);
  }

  private syncPlateTitles(): void {
    if (!this.playerTitleText || !this.enemyTitleText) return;
    if (this.selectedMode === '2p') {
      this.playerTitleText.setText('PLAYER 1');
      this.enemyTitleText.setText('PLAYER 2');
    } else {
      this.playerTitleText.setText('YOU  •  IRON VANGUARD');
      this.enemyTitleText.setText(`AI  •  ${DIFFICULTY_INFO[this.selectedDifficulty].label}`);
    }
  }

  private drawHandoffCard(owner: 'player' | 'enemy'): void {
    if (!this.handoffCard) return;
    const borderColor = owner === 'player' ? 0x5b9fe3 : 0xe46b56;
    this.handoffCard.clear();
    this.handoffCard.fillStyle(0x1f1713, 0.96);
    this.handoffCard.lineStyle(3, borderColor, 1);
    this.handoffCard.fillRoundedRect(-236, -120, 472, 240, 12);
    this.handoffCard.strokeRoundedRect(-236, -120, 472, 240, 12);
    this.handoffCard.lineStyle(1.5, 0x6f5b4a, 0.65);
    this.handoffCard.strokeRoundedRect(-228, -112, 456, 224, 9);
  }

  private makeSmallBtn(x: number, y: number, label: string, onClick: () => void): Phaser.GameObjects.Container {
    const c = this.scene.add.container(x, y);
    const bg = this.scene.add.graphics();
    bg.fillStyle(0x3a2f28, 1);
    bg.lineStyle(2, 0x8f7458, 1);
    bg.fillRoundedRect(-14, -14, 28, 28, 5);
    bg.strokeRoundedRect(-14, -14, 28, 28, 5);
    const txt = this.scene.add
      .text(0, -1, label, {
        fontFamily: '"ChakraPetch", sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#f2e6d4',
      })
      .setOrigin(0.5, 0.5);
    c.add([bg, txt]);
    c.setSize(28, 28)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
        event?.stopPropagation?.();
        onClick();
      });
    return c;
  }

  private drawTopHudBtn(g: Phaser.GameObjects.Graphics, w: number, h: number, borderColor: number, fillColor = 0x211a16): void {
    g.clear();
    g.fillStyle(fillColor, 0.9);
    g.lineStyle(2, borderColor, 1);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, 6);
    g.strokeRoundedRect(-w / 2, -h / 2, w, h, 6);
  }

  private syncBgmButton(bgmMuted: boolean): void {
    if (this.lastBgmMutedState === bgmMuted) return;
    this.lastBgmMutedState = bgmMuted;
    this.bgmMuteLabel.setText(bgmMuted ? 'BGM OFF' : 'BGM ON');
    this.bgmMuteLabel.setColor(bgmMuted ? '#d8705e' : '#f6d478');
    this.drawTopHudBtn(this.bgmMuteBg, 76, 32, bgmMuted ? 0x8c4a3e : 0x8a6d4b);
  }

  private syncPauseButton(paused: boolean): void {
    if (this.lastPausedState === paused) return;
    this.lastPausedState = paused;
    this.pauseLabel.setText(paused ? 'RESUME' : 'PAUSE');
    this.pauseLabel.setColor(paused ? '#f6d478' : '#e8dccb');
    this.drawTopHudBtn(this.pauseBg, 72, 32, paused ? 0xe09f3e : 0x6f5b4a, paused ? 0x2b2018 : 0x211a16);
  }

  private drawPrimaryBtn(g: Phaser.GameObjects.Graphics, w: number, h: number, hover: boolean): void {
    g.clear();
    g.fillStyle(hover ? 0xf6c358 : 0xe09f3e, 1);
    g.lineStyle(3, 0x261910, 1);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, 8);
    g.strokeRoundedRect(-w / 2, -h / 2, w, h, 8);
    g.lineStyle(2, hover ? 0xffe4a0 : 0xf4c472, 0.7);
    g.strokeRoundedRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 6);
  }

  private drawSecondaryBtn(g: Phaser.GameObjects.Graphics, w: number, h: number, hover: boolean): void {
    g.clear();
    g.fillStyle(hover ? 0x3a2e25 : 0x2a211b, 0.96);
    g.lineStyle(2, hover ? 0xe09f3e : 0x7c6450, 1);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, 7);
    g.strokeRoundedRect(-w / 2, -h / 2, w, h, 7);
  }

  private drawFireBtn(charging: boolean): void {
    this.fireBtnBg.clear();
    this.fireBtnBg.fillStyle(charging ? 0xff7043 : 0xe59c38, 1);
    this.fireBtnBg.lineStyle(2, 0x261a12, 1);
    this.fireBtnBg.fillRoundedRect(-67, -22, 134, 44, 7);
    this.fireBtnBg.strokeRoundedRect(-67, -22, 134, 44, 7);
  }

  private drawPlateBg(g: Phaser.GameObjects.Graphics, w: number, h: number, borderColor: number): void {
    g.clear();
    g.fillStyle(0x1a1512, 0.88);
    g.lineStyle(2, borderColor, 1);
    g.fillRoundedRect(0, 0, w, h, 8);
    g.strokeRoundedRect(0, 0, w, h, 8);
  }

  private drawTurnBannerBox(borderColor: number): void {
    this.turnBannerBg.clear();
    this.turnBannerBg.fillStyle(0x1c1612, 0.88);
    this.turnBannerBg.lineStyle(2, borderColor, 1);
    this.turnBannerBg.fillRoundedRect(-124, -28, 248, 60, 8);
    this.turnBannerBg.strokeRoundedRect(-124, -28, 248, 60, 8);
  }

  private drawWindIndicator(wind: WindState): void {
    const key = `${wind.direction}:${wind.speedMph}`;
    if (key === this.lastRenderedWindKey) return;
    this.lastRenderedWindKey = key;

    const absMph = wind.speedMph;
    const isCalm = wind.direction === 'calm' || absMph === 0;
    const colorNum = isCalm
      ? 0x9c8c7e
      : absMph < 9
        ? 0xa9cb62
        : absMph < 17
          ? 0xf6d478
          : 0xff7043;
    const colorHex = isCalm
      ? '#b8a99a'
      : absMph < 9
        ? '#b8e06c'
        : absMph < 17
          ? '#f6d478'
          : '#ff825c';

    this.windBadgeBg.clear();
    this.windBadgeBg.fillStyle(0x1c1612, 0.9);
    this.windBadgeBg.lineStyle(2, isCalm ? 0x5c4f42 : colorNum, 0.95);
    this.windBadgeBg.fillRoundedRect(-108, -14, 216, 28, 7);
    this.windBadgeBg.strokeRoundedRect(-108, -14, 216, 28, 7);

    this.windArrowGfx.clear();
    if (isCalm) {
      this.windArrowGfx.lineStyle(2.5, 0x9c8c7e, 0.9);
      this.windArrowGfx.beginPath();
      this.windArrowGfx.moveTo(-18, 0);
      this.windArrowGfx.lineTo(14, 0);
      this.windArrowGfx.strokePath();
      this.windArrowGfx.fillStyle(0x9c8c7e, 1);
      this.windArrowGfx.fillCircle(-2, 0, 3.5);
      this.windSpeedText.setText('CALM').setColor('#b8a99a');
    } else {
      const dir = wind.direction === 'right' ? 1 : -1;
      const strength01 = Phaser.Math.Clamp(absMph / 24, 0.25, 1);
      const halfLen = 14 + Math.round(strength01 * 20); // 19..34 px half-span -> 38..68 px arrow
      const centerX = -6;
      const tailX = centerX - dir * halfLen;
      const tipX = centerX + dir * halfLen;

      // Dark outline behind arrow for high contrast
      this.windArrowGfx.lineStyle(5, 0x100c09, 0.85);
      this.windArrowGfx.beginPath();
      this.windArrowGfx.moveTo(tailX, 0);
      this.windArrowGfx.lineTo(tipX - dir * 5, 0);
      this.windArrowGfx.strokePath();

      // Colored shaft
      this.windArrowGfx.lineStyle(3, colorNum, 1);
      this.windArrowGfx.beginPath();
      this.windArrowGfx.moveTo(tailX, 0);
      this.windArrowGfx.lineTo(tipX - dir * 5, 0);
      this.windArrowGfx.strokePath();

      // Crisp triangular arrowhead
      this.windArrowGfx.fillStyle(colorNum, 1);
      this.windArrowGfx.fillTriangle(
        tipX,
        0,
        tipX - dir * 11,
        -6,
        tipX - dir * 11,
        6,
      );

      // Speed chevron ticks on tail for strong wind
      if (absMph >= 12) {
        this.windArrowGfx.lineStyle(2, colorNum, 0.85);
        this.windArrowGfx.beginPath();
        this.windArrowGfx.moveTo(tailX + dir * 4, -4);
        this.windArrowGfx.lineTo(tailX + dir * 8, 0);
        this.windArrowGfx.lineTo(tailX + dir * 4, 4);
        this.windArrowGfx.strokePath();
      }

      this.windSpeedText.setText(`${absMph} MPH`).setColor(colorHex);
    }
  }

  public layout(viewW: number, viewH: number): void {
    const pad = Math.max(12, Math.min(20, Math.round(viewW * 0.018)));
    const compact = viewW < 900 || viewH < 480;

    const playerScale = viewW < 420 ? 0.66 : viewW < 640 ? 0.74 : compact ? 0.82 : 1;
    this.playerPlate.setPosition(pad, pad);
    this.playerPlate.setScale(playerScale);

    const plateW = 216;
    const bgmW = 76;
    const muteW = 68;
    const pauseW = 72;
    const btnGap = 6;
    const clusterW = bgmW + btnGap + muteW + btnGap + pauseW;

    const btnScale = viewW < 420 ? 0.76 : viewW < 640 ? 0.84 : viewW < 760 ? 0.82 : compact ? 0.9 : 1;
    const btnY = pad + Math.round(16 * btnScale);

    this.pauseBtn.setScale(btnScale).setPosition(viewW - pad - (pauseW * 0.5) * btnScale, btnY);
    this.muteBtn.setScale(btnScale).setPosition(viewW - pad - (pauseW + btnGap + muteW * 0.5) * btnScale, btnY);
    this.bgmMuteBtn
      .setScale(btnScale)
      .setPosition(viewW - pad - (pauseW + btnGap + muteW + btnGap + bgmW * 0.5) * btnScale, btnY);

    if (this.lastBgmMutedState === null) {
      this.syncBgmButton(false);
    }
    if (this.lastPausedState === null) {
      this.syncPauseButton(false);
    }
    if (this.lastMasterMutedState === null) {
      this.lastMasterMutedState = false;
      this.drawTopHudBtn(this.muteBg, muteW, 32, 0x6f5b4a);
    }

    const scaleE = viewW < 420 ? 0.66 : viewW < 640 ? 0.74 : compact ? 0.82 : 1;
    if (viewW < 640) {
      const btnRowBottom = pad + Math.round(32 * btnScale);
      this.enemyPlate.setPosition(viewW - pad - plateW * scaleE, btnRowBottom + 6);
      const bannerY = btnRowBottom + Math.round(54 * scaleE) + 34;
      this.turnBanner.setPosition(viewW * 0.5, bannerY);
      this.turnBanner.setScale(0.84);
      this.windBadge.setPosition(viewW * 0.5, bannerY + 42);
      this.windBadge.setScale(0.84);
    } else if (viewW < 1200) {
      const btnRowBottom = pad + Math.round(32 * btnScale);
      this.enemyPlate.setPosition(viewW - pad - plateW * scaleE, btnRowBottom + 8);
      const bannerScale = compact ? 0.82 : 0.92;
      const bannerY = pad + Math.round(29 * bannerScale);
      this.turnBanner.setPosition(viewW * 0.5, bannerY);
      this.turnBanner.setScale(bannerScale);
      this.windBadge.setPosition(viewW * 0.5, bannerY + Math.round(48 * bannerScale));
      this.windBadge.setScale(bannerScale);
    } else {
      this.enemyPlate.setPosition(viewW - pad - clusterW * btnScale - 10 - plateW * scaleE, pad);
      const bannerY = pad + 29;
      this.turnBanner.setPosition(viewW * 0.5, bannerY);
      this.turnBanner.setScale(1);
      this.windBadge.setPosition(viewW * 0.5, bannerY + 50);
      this.windBadge.setScale(1);
    }
    this.enemyPlate.setScale(scaleE);

    const barScale = Phaser.Math.Clamp(Math.min((viewW - 20) / 576, viewH / 460), 0.56, 1);
    this.controlBar.setScale(barScale);
    this.controlBar.setPosition(viewW * 0.5, viewH - Math.round(58 * barScale) - 10);

    this.flightPrompt.setScale(barScale);
    this.flightPrompt.setPosition(viewW * 0.5, viewH - Math.round(34 * barScale) - 10);

    this.handoffBackdrop.setSize(viewW, viewH);
    this.pauseBackdrop.setSize(viewW, viewH);
    this.titleBackdrop.setSize(viewW, viewH);
    this.goBackdrop.setSize(viewW, viewH);

    const modalScale = Phaser.Math.Clamp(Math.min(viewW / 680, viewH / 460), 0.58, 1);
    this.handoffOverlay.setPosition(viewW * 0.5, viewH * 0.5).setScale(modalScale);
    this.pauseOverlay.setPosition(viewW * 0.5, viewH * 0.5).setScale(modalScale);
    this.titleOverlay.setPosition(viewW * 0.5, viewH * 0.5).setScale(modalScale);
    this.gameOverOverlay.setPosition(viewW * 0.5, viewH * 0.5).setScale(modalScale);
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
    difficulty: AiDifficulty,
    selectedWeapon: ShellType,
    aiWeapon: ShellType,
    showSplitHint: boolean,
    paused: boolean,
    bgmMuted: boolean,
  ): void {
    if (this.selectedMode !== gameMode) {
      this.setMode(gameMode);
    }
    if (this.selectedDifficulty !== difficulty) {
      this.setDifficulty(difficulty);
    }
    if (this.lastPlateMode !== gameMode) {
      this.lastPlateMode = gameMode;
      this.syncPlateTitles();
    }

    const showTitle = screen === 'title';
    const showGo = screen === 'gameover';
    const showPlay = screen !== 'title';
    const showPaused = screen === 'playing' && paused;
    const showHandoff = screen === 'playing' && phase === 'turn_handoff' && !paused;

    this.titleBackdrop.setVisible(showTitle);
    this.titleOverlay.setVisible(showTitle);
    this.goBackdrop.setVisible(showGo);
    this.gameOverOverlay.setVisible(showGo);
    this.handoffBackdrop.setVisible(showHandoff);
    this.handoffOverlay.setVisible(showHandoff);
    this.pauseBackdrop.setVisible(showPaused);
    this.pauseOverlay.setVisible(showPaused);
    this.playerPlate.setVisible(showPlay);
    this.enemyPlate.setVisible(showPlay);
    this.turnBanner.setVisible(showPlay);
    this.windBadge.setVisible(showPlay);
    this.bgmMuteBtn.setVisible(showPlay);
    this.muteBtn.setVisible(showPlay);
    this.pauseBtn.setVisible(screen === 'playing');
    this.controlBar.setVisible(screen === 'playing' && phase === 'player_aim' && !paused);
    this.flightPrompt.setVisible(screen === 'playing' && phase === 'player_projectile' && showSplitHint && !paused);

    this.syncBgmButton(bgmMuted);
    this.syncPauseButton(paused);

    if (showHandoff) {
      if (this.lastHandoffOwner !== activePlayer) {
        this.lastHandoffOwner = activePlayer;
        this.drawHandoffCard(activePlayer);
      }
      const isP1 = activePlayer === 'player';
      this.handoffTurnSub.setText(`PASS & PLAY  •  TURN ${turnNumber}`);
      this.handoffHeading
        .setText(isP1 ? "PLAYER 1'S TURN" : "PLAYER 2'S TURN")
        .setColor(isP1 ? '#8fc2f5' : '#ff9685');
      this.handoffDesc.setText(
        isP1
          ? 'Pass controls to Player 1 (Blue Tank)  •  Timer paused'
          : 'Pass controls to Player 2 (Red Tank)  •  Timer paused',
      );
    }

    if (showPlay) {
      const pHpRatio = Phaser.Math.Clamp(player.hp / player.maxHp, 0, 1);
      this.playerHpFill.setFillStyle(pHpRatio > 0.35 ? 0x3a82c9 : 0xd94836);
      this.playerHpFill.setScale(pHpRatio, 1);
      this.playerHpText.setText(`${Math.ceil(player.hp)} / ${player.maxHp}`);

      const eHpRatio = Phaser.Math.Clamp(enemy.hp / enemy.maxHp, 0, 1);
      this.enemyHpFill.setScale(eHpRatio, 1);
      this.enemyHpText.setText(`${Math.ceil(enemy.hp)} / ${enemy.maxHp}`);
    }

    if (showGo) {
      if (stats.mode === '2p') {
        const p1Won = stats.winner === 'player';
        this.goTitle.setFontSize(38).setText(p1Won ? 'PLAYER 1 VICTORY' : 'PLAYER 2 VICTORY').setColor('#f2d084');
        this.goSubtitle
          .setText(p1Won ? 'PLAYER 2 TANK SHATTERED INTO SCRAP' : 'PLAYER 1 TANK SHATTERED INTO SCRAP')
          .setColor(p1Won ? '#8fc2f5' : '#ff9685');
        this.goStatsText.setText(
          `Mode: 2P Local   •   Turns: ${stats.turns}\n` +
            `P1: ${stats.playerShots} Shots, ${Math.round(stats.playerDamageDealt)} Dmg   •   P2: ${stats.p2Shots} Shots, ${Math.round(stats.p2DamageDealt)} Dmg`,
        );
      } else {
        const won = stats.winner === 'player';
        const diffLabel = DIFFICULTY_INFO[stats.difficulty].label;
        this.goTitle.setFontSize(44).setText(won ? 'VICTORY' : 'DEFEAT').setColor(won ? '#f2d084' : '#e46958');
        this.goSubtitle
          .setText(won ? `AI (${diffLabel}) SHATTERED INTO SCRAP` : `DEFEATED BY ${diffLabel} AI`)
          .setColor('#d4c8b8');
        this.goStatsText.setText(
          `Difficulty: ${diffLabel}   •   Turns: ${stats.turns}   •   Shots: ${stats.playerShots}\n` +
            `Direct Hits: ${stats.playerDirectHits}   •   Damage Dealt: ${Math.round(stats.playerDamageDealt)}`,
        );
      }
      return;
    }

    if (screen !== 'playing') return;

    this.drawWindIndicator(wind);

    const playerActive =
      (phase === 'player_aim' || phase === 'player_projectile' || phase === 'turn_handoff') &&
      activePlayer === 'player';
    if (this.lastPlayerActive !== playerActive) {
      this.lastPlayerActive = playerActive;
      this.drawPlateBg(this.playerPlateBg, 216, 54, playerActive ? 0x5b9fe3 : 0x5c4f42);
    }

    const pHpRatio = Phaser.Math.Clamp(player.hp / player.maxHp, 0, 1);
    this.playerHpFill.setFillStyle(pHpRatio > 0.35 ? 0x3a82c9 : 0xd94836);
    this.playerHpFill.setScale(pHpRatio, 1);
    this.playerHpText.setText(`${Math.ceil(player.hp)} / ${player.maxHp}`);

    const enemyActive =
      phase === 'ai_turn' ||
      phase === 'ai_projectile' ||
      ((phase === 'player_aim' || phase === 'player_projectile' || phase === 'turn_handoff') &&
        activePlayer === 'enemy');
    if (this.lastEnemyActive !== enemyActive) {
      this.lastEnemyActive = enemyActive;
      this.drawPlateBg(this.enemyPlateBg, 216, 54, enemyActive ? 0xe46b56 : 0x5c4f42);
    }

    const eHpRatio = Phaser.Math.Clamp(enemy.hp / enemy.maxHp, 0, 1);
    this.enemyHpFill.setScale(eHpRatio, 1);
    this.enemyHpText.setText(`${Math.ceil(enemy.hp)} / ${enemy.maxHp}`);

    let bannerColor = 0x7c6855;
    if (phase === 'player_aim' || phase === 'turn_handoff') {
      if (gameMode === '2p') {
        const isP1 = activePlayer === 'player';
        bannerColor = phase === 'player_aim' && turnTimeLeft <= 5 ? 0xe35442 : isP1 ? 0x5b9fe3 : 0xe46b56;
        this.turnLabel
          .setText(isP1 ? "PLAYER 1'S TURN" : "PLAYER 2'S TURN")
          .setColor(isP1 ? '#a6d4ff' : '#ff9d8f');
      } else {
        bannerColor = turnTimeLeft <= 5 ? 0xe35442 : 0x5b9fe3;
        this.turnLabel.setText('YOUR TURN').setColor('#a6d4ff');
      }
    } else if (phase === 'player_projectile' || phase === 'ai_projectile') {
      bannerColor = 0xe5a245;
      this.turnLabel.setText('SHELL IN FLIGHT').setColor('#ffd480');
    } else if (phase === 'ai_turn') {
      bannerColor = 0xd95948;
      this.turnLabel.setText('ENEMY TURN').setColor('#ff9d8f');
    } else {
      this.turnLabel.setText('SETTLING').setColor('#dfd2c2');
    }
    if (this.lastBannerColor !== bannerColor) {
      this.lastBannerColor = bannerColor;
      this.drawTurnBannerBox(bannerColor);
    }

    const activeShell =
      phase === 'ai_turn' || phase === 'ai_projectile' ? WEAPONS[aiWeapon].shortTag : WEAPONS[selectedWeapon].shortTag;
    this.turnSubLabel.setText(`TURN ${turnNumber} • ${activeShell}`);

    if (phase === 'turn_handoff') {
      this.turnTimerText.setText(`READY ${Math.ceil(turnTimeLeft)}s`).setColor('#f6d478');
      this.turnTimerTrough.setVisible(true);
      this.turnTimerFill
        .setVisible(true)
        .setFillStyle(activePlayer === 'player' ? 0x5b9fe3 : 0xe46b56)
        .setScale(1, 1);
    } else if (phase === 'player_aim') {
      const timeRatio = Phaser.Math.Clamp(turnTimeLeft / Math.max(1, turnTimeMax), 0, 1);
      const timeStr = turnTimeLeft < 10 ? `${turnTimeLeft.toFixed(1)}s` : `${Math.ceil(turnTimeLeft)}s`;
      const urgent = turnTimeLeft <= 5;
      const warn = turnTimeLeft <= 10;
      const normalBarColor = gameMode === '2p' && activePlayer === 'enemy' ? 0xe46b56 : 0x5b9fe3;
      this.turnTimerText
        .setText(`TIME ${timeStr}`)
        .setColor(urgent ? '#ff644e' : warn ? '#ffae42' : '#f6d478');
      this.turnTimerTrough.setVisible(true);
      this.turnTimerFill
        .setVisible(true)
        .setFillStyle(urgent ? 0xe35442 : warn ? 0xe59c38 : normalBarColor)
        .setScale(timeRatio, 1);
    } else {
      this.turnTimerText.setText('--').setColor('#8d7f72');
      this.turnTimerTrough.setVisible(true);
      this.turnTimerFill.setVisible(false);
    }

    if (phase === 'player_aim') {
      if (this.selectedWeapon !== selectedWeapon || this.lastFireCharging !== isCharging) {
        this.setWeapon(selectedWeapon, isCharging);
      }

      const activeTank = activePlayer === 'player' ? player : enemy;
      this.angleValueText.setText(`${Math.round(activeTank.barrelAngleDeg)}°`);
      const pwr = isCharging ? chargePower01 : 0;
      const pct = Math.round(pwr * 100);
      this.powerPctText.setText(isCharging ? `${pct}%` : 'READY');

      const barColor = pwr < 0.5 ? 0xe0a836 : pwr < 0.85 ? 0xe8732c : 0xe03c2b;
      this.powerFill.setFillStyle(barColor);
      this.powerFill.setScale(pwr, 1);

      if (this.lastShotPower !== null) {
        this.powerLastMarker.setVisible(true);
        this.powerLastMarker.setPosition(-93 + 162 * this.lastShotPower, 6);
      } else {
        this.powerLastMarker.setVisible(false);
      }

      if (this.lastFireCharging !== isCharging) {
        this.lastFireCharging = isCharging;
        this.drawFireBtn(isCharging);
      }
      this.fireBtnText.setText(isCharging ? 'CHARGING...' : 'HOLD TO FIRE');
    }
  }
}
