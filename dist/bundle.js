(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // ../tmp/pf-build-phaser-shim-8Yk5EQ/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-8Yk5EQ/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser4 = __toESM(require_phaser_global_shim());

  // src/scenes/BattleScene.ts
  var import_phaser3 = __toESM(require_phaser_global_shim());

  // src/audio.ts
  var AudioController = class {
    scene;
    muted = false;
    unlocked = false;
    ambience;
    engineSound;
    lastClickTime = 0;
    constructor(scene) {
      this.scene = scene;
    }
    isMuted() {
      return this.muted;
    }
    setMuted(muted) {
      this.muted = muted;
      this.scene.sound.mute = muted;
      if (muted) {
        this.stopEngine();
      }
    }
    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }
    unlockAndStartAmbience() {
      if (this.unlocked) {
        if (this.ambience && !this.ambience.isPlaying && !this.muted) {
          this.ambience.play({ loop: true, volume: 0.34 });
        }
        return;
      }
      this.unlocked = true;
      try {
        const mgr = this.scene.sound;
        if (mgr && "context" in mgr && mgr.context && mgr.context.state === "suspended") {
          void mgr.context.resume();
        }
      } catch {
      }
      if (this.scene.cache.audio.exists("ambience")) {
        if (!this.ambience) {
          this.ambience = this.scene.sound.add("ambience", { loop: true, volume: 0.34 });
        }
        if (!this.ambience.isPlaying) {
          this.ambience.play({ loop: true, volume: 0.34 });
        }
      }
    }
    playSfx(key, volume = 0.7, rate = 1) {
      if (this.muted || !this.unlocked) return;
      if (!this.scene.cache.audio.exists(key)) return;
      this.scene.sound.play(key, { volume, rate });
    }
    playTurretClick(nowMs) {
      if (this.muted || !this.unlocked) return;
      if (nowMs - this.lastClickTime < 75) return;
      this.lastClickTime = nowMs;
      this.playSfx("turret_click", 0.28, 0.94 + Math.random() * 0.14);
    }
    setEngineMoving(moving) {
      if (!this.unlocked || this.muted) {
        this.stopEngine();
        return;
      }
      if (moving) {
        if (!this.engineSound && this.scene.cache.audio.exists("engine_loop")) {
          this.engineSound = this.scene.sound.add("engine_loop", { loop: true, volume: 0.32 });
        }
        if (this.engineSound && !this.engineSound.isPlaying) {
          this.engineSound.play({ loop: true, volume: 0.32 });
        }
      } else {
        this.stopEngine();
      }
    }
    stopEngine() {
      if (this.engineSound && this.engineSound.isPlaying) {
        this.engineSound.stop();
      }
    }
    destroy() {
      this.stopEngine();
      if (this.ambience) {
        this.ambience.stop();
        this.ambience.destroy();
        this.ambience = void 0;
      }
    }
  };

  // src/hud.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/weapons.ts
  var WEAPON_ORDER = ["he", "scatter", "ap", "acid"];
  var WEAPONS = {
    he: {
      id: "he",
      keyHint: "1",
      name: "EXPLOSIVE",
      shortTag: "HE",
      subtitle: "LARGE CRATER",
      textureKey: "shell-he",
      colorHex: "#f6b94e",
      colorNum: 16169294,
      spriteScale: 0.145,
      speedMultiplier: 1,
      gravityScale: 1,
      windFactor: 1,
      craterRadius: 64,
      directDamage: 36,
      directRadius: 32,
      splashMaxRange: 96,
      minSplashDamage: 10,
      maxSplashDamage: 30,
      containerMaxRange: 84,
      containerDirectDmg: 60,
      containerNearDmg: 38,
      containerEdgeDmg: 16,
      penetrationBudget: 0,
      boreRadius: 0,
      bombletCount: 0
    },
    scatter: {
      id: "scatter",
      keyHint: "2",
      name: "SCATTER",
      shortTag: "SCT",
      subtitle: "5x AIRBURST",
      textureKey: "shell-scatter",
      colorHex: "#ff7b47",
      colorNum: 16743239,
      spriteScale: 0.145,
      speedMultiplier: 0.98,
      gravityScale: 1,
      windFactor: 1,
      craterRadius: 30,
      directDamage: 14,
      directRadius: 24,
      splashMaxRange: 48,
      minSplashDamage: 5,
      maxSplashDamage: 11,
      containerMaxRange: 48,
      containerDirectDmg: 28,
      containerNearDmg: 20,
      containerEdgeDmg: 10,
      penetrationBudget: 0,
      boreRadius: 0,
      bombletCount: 5
    },
    ap: {
      id: "ap",
      keyHint: "3",
      name: "PIERCING",
      shortTag: "AP",
      subtitle: "WALL BORE",
      textureKey: "shell-ap",
      colorHex: "#58d5ff",
      colorNum: 5821951,
      spriteScale: 0.165,
      speedMultiplier: 1.38,
      gravityScale: 0.78,
      windFactor: 0.35,
      craterRadius: 28,
      directDamage: 52,
      directRadius: 30,
      splashMaxRange: 46,
      minSplashDamage: 8,
      maxSplashDamage: 18,
      containerMaxRange: 38,
      containerDirectDmg: 58,
      containerNearDmg: 24,
      containerEdgeDmg: 10,
      penetrationBudget: 168,
      boreRadius: 17,
      bombletCount: 0
    },
    acid: {
      id: "acid",
      keyHint: "4",
      name: "ACID",
      shortTag: "ACD",
      subtitle: "MELT SPLASH",
      textureKey: "shell-acid",
      colorHex: "#7dff4a",
      colorNum: 8257354,
      spriteScale: 0.15,
      speedMultiplier: 1,
      gravityScale: 1,
      windFactor: 1,
      craterRadius: 20,
      directDamage: 26,
      directRadius: 24,
      splashMaxRange: 115,
      minSplashDamage: 12,
      maxSplashDamage: 26,
      containerMaxRange: 105,
      containerDirectDmg: 42,
      containerNearDmg: 32,
      containerEdgeDmg: 18,
      penetrationBudget: 0,
      boreRadius: 0,
      bombletCount: 0
    }
  };

  // src/hud.ts
  var DIFFICULTY_INFO = {
    recruit: {
      label: "RECRUIT",
      sub: "EASY",
      desc: "RECRUIT (EASY): Wide shot spread  \u2022  Ignores wind  \u2022  Minimal movement",
      color: 8172354
    },
    veteran: {
      label: "VETERAN",
      sub: "MEDIUM",
      desc: "VETERAN (MEDIUM): Moderate accuracy  \u2022  Partial wind read  \u2022  Adapts",
      color: 14720830
    },
    ace: {
      label: "ACE",
      sub: "HARD",
      desc: "ACE (HARD): Full wind ballistics  \u2022  Obstacle clearance  \u2022  Tactical move",
      color: 14898242
    }
  };
  var GameHud = class {
    scene;
    cb;
    playerPlate;
    playerPlateBg;
    playerHpFill;
    playerHpText;
    enemyPlate;
    enemyPlateBg;
    enemyTitleText;
    enemyHpFill;
    enemyHpText;
    turnBanner;
    turnBannerBg;
    turnLabel;
    turnSubLabel;
    turnTimerText;
    turnTimerTrough;
    turnTimerFill;
    windBadge;
    windBadgeBg;
    windArrowGfx;
    windSpeedText;
    muteBtn;
    muteBg;
    muteLabel;
    controlBar;
    controlBg;
    weaponBar;
    weaponCards;
    angleValueText;
    angleMinusBtn;
    anglePlusBtn;
    powerFill;
    powerLastMarker;
    powerPctText;
    fireBtn;
    fireBtnBg;
    fireBtnText;
    controlsHint;
    flightPrompt;
    flightPromptBg;
    flightPromptText;
    titleBackdrop;
    titleOverlay;
    titleCard;
    titleHeading;
    titleSub;
    diffButtons;
    diffDescText;
    titlePillsText;
    startBtn;
    startBtnBg;
    startBtnText;
    goBackdrop;
    gameOverOverlay;
    goCard;
    goTitle;
    goSubtitle;
    goStatsText;
    playAgainBtn;
    playAgainBg;
    playAgainText;
    selectedDifficulty = "veteran";
    selectedWeapon = "he";
    lastShotPower = null;
    lastPlayerActive = null;
    lastEnemyActive = null;
    lastBannerColor = null;
    lastFireCharging = null;
    lastRenderedWindKey = "";
    constructor(scene, cb, initialDifficulty = "veteran") {
      this.scene = scene;
      this.cb = cb;
      this.selectedDifficulty = initialDifficulty;
      this.createElements();
      this.layout(scene.scale.width, scene.scale.height);
    }
    getRootObjects() {
      return [
        this.playerPlate,
        this.enemyPlate,
        this.turnBanner,
        this.windBadge,
        this.muteBtn,
        this.controlBar,
        this.flightPrompt,
        this.titleBackdrop,
        this.titleOverlay,
        this.goBackdrop,
        this.gameOverOverlay
      ];
    }
    createElements() {
      const fontFamily = '"ChakraPetch", sans-serif';
      this.playerPlate = this.scene.add.container(0, 0).setDepth(100);
      this.playerPlateBg = this.scene.add.graphics();
      const pTitle = this.scene.add.text(12, 8, "YOU  \u2022  IRON VANGUARD", {
        fontFamily,
        fontSize: "13px",
        fontStyle: "bold",
        color: "#8fc2f5"
      }).setOrigin(0, 0);
      const pHpTrough = this.scene.add.rectangle(12, 27, 134, 14, 2958366).setOrigin(0, 0);
      this.playerHpFill = this.scene.add.rectangle(13, 28, 132, 12, 3834569).setOrigin(0, 0);
      this.playerHpText = this.scene.add.text(204, 27, "100 / 100", {
        fontFamily,
        fontSize: "12px",
        fontStyle: "bold",
        color: "#f2eadc"
      }).setOrigin(1, 0);
      this.playerPlate.add([
        this.playerPlateBg,
        pTitle,
        pHpTrough,
        this.playerHpFill,
        this.playerHpText
      ]);
      this.enemyPlate = this.scene.add.container(0, 0).setDepth(100);
      this.enemyPlateBg = this.scene.add.graphics();
      this.enemyTitleText = this.scene.add.text(12, 8, "AI \u2022 VETERAN", {
        fontFamily,
        fontSize: "13px",
        fontStyle: "bold",
        color: "#ef8f77"
      }).setOrigin(0, 0);
      const eHpTrough = this.scene.add.rectangle(12, 27, 134, 14, 2958366).setOrigin(0, 0);
      this.enemyHpFill = this.scene.add.rectangle(13, 28, 132, 12, 14240571).setOrigin(0, 0);
      this.enemyHpText = this.scene.add.text(204, 27, "100 / 100", {
        fontFamily,
        fontSize: "12px",
        fontStyle: "bold",
        color: "#f2eadc"
      }).setOrigin(1, 0);
      this.enemyPlate.add([
        this.enemyPlateBg,
        this.enemyTitleText,
        eHpTrough,
        this.enemyHpFill,
        this.enemyHpText
      ]);
      this.turnBanner = this.scene.add.container(0, 0).setDepth(100);
      this.turnBannerBg = this.scene.add.graphics();
      this.turnLabel = this.scene.add.text(0, -13, "YOUR TURN", {
        fontFamily,
        fontSize: "17px",
        fontStyle: "bold",
        color: "#f6d478"
      }).setOrigin(0.5, 0.5);
      this.turnSubLabel = this.scene.add.text(-106, 8, "TURN 1", {
        fontFamily,
        fontSize: "12px",
        fontStyle: "bold",
        color: "#b8a99a"
      }).setOrigin(0, 0.5);
      this.turnTimerText = this.scene.add.text(106, 8, "TIME 25s", {
        fontFamily,
        fontSize: "13px",
        fontStyle: "bold",
        color: "#f6d478"
      }).setOrigin(1, 0.5);
      this.turnTimerTrough = this.scene.add.rectangle(-108, 21, 216, 5, 2826780).setOrigin(0, 0);
      this.turnTimerFill = this.scene.add.rectangle(-108, 21, 216, 5, 6004707).setOrigin(0, 0);
      this.turnBanner.add([
        this.turnBannerBg,
        this.turnLabel,
        this.turnSubLabel,
        this.turnTimerText,
        this.turnTimerTrough,
        this.turnTimerFill
      ]);
      this.windBadge = this.scene.add.container(0, 0).setDepth(100);
      this.windBadgeBg = this.scene.add.graphics();
      const windTag = this.scene.add.text(-94, 0, "WIND", {
        fontFamily,
        fontSize: "11px",
        fontStyle: "bold",
        color: "#a89a8d"
      }).setOrigin(0, 0.5);
      this.windArrowGfx = this.scene.add.graphics();
      this.windSpeedText = this.scene.add.text(94, 0, "CALM", {
        fontFamily,
        fontSize: "12px",
        fontStyle: "bold",
        color: "#f2e6d4"
      }).setOrigin(1, 0.5);
      this.windBadge.add([this.windBadgeBg, windTag, this.windArrowGfx, this.windSpeedText]);
      this.muteBtn = this.scene.add.container(0, 0).setDepth(100);
      this.muteBg = this.scene.add.graphics();
      this.muteLabel = this.scene.add.text(0, 0, "SFX ON", {
        fontFamily,
        fontSize: "12px",
        fontStyle: "bold",
        color: "#e8dccb"
      }).setOrigin(0.5, 0.5);
      this.muteBtn.add([this.muteBg, this.muteLabel]);
      this.muteBtn.setSize(68, 32).setInteractive({ useHandCursor: true }).on("pointerdown", () => {
        const muted = this.cb.onToggleMute();
        this.muteLabel.setText(muted ? "MUTED" : "SFX ON");
        this.muteLabel.setColor(muted ? "#d8705e" : "#e8dccb");
      });
      this.controlBar = this.scene.add.container(0, 0).setDepth(100);
      this.weaponBar = this.scene.add.container(0, -58);
      this.weaponCards = {};
      const cardSpacing = 144;
      const halfSpan = (WEAPON_ORDER.length - 1) * 0.5;
      for (let i = 0; i < WEAPON_ORDER.length; i++) {
        const wId = WEAPON_ORDER[i];
        const spec = WEAPONS[wId];
        const cx = (i - halfSpan) * cardSpacing;
        const card = this.scene.add.container(cx, 0);
        const bg = this.scene.add.graphics();
        const keyBadge = this.scene.add.text(-63, 0, `[${spec.keyHint}]`, {
          fontFamily,
          fontSize: "11px",
          fontStyle: "bold",
          color: "#b8a99a"
        }).setOrigin(0, 0.5);
        const icon = this.scene.add.image(-33, 0, spec.textureKey).setScale(0.105).setOrigin(0.5, 0.5);
        const nameText = this.scene.add.text(-16, -7, spec.name, {
          fontFamily,
          fontSize: "12px",
          fontStyle: "bold",
          color: "#f2e6d4"
        }).setOrigin(0, 0.5);
        const subText = this.scene.add.text(-16, 9, spec.subtitle, {
          fontFamily,
          fontSize: "9px",
          fontStyle: "bold",
          color: "#a89a8d"
        }).setOrigin(0, 0.5);
        card.add([bg, keyBadge, icon, nameText, subText]);
        card.setSize(138, 42).setInteractive({ useHandCursor: true }).on("pointerdown", () => {
          this.cb.onSelectWeapon(wId);
        });
        this.weaponBar.add(card);
        this.weaponCards[wId] = { container: card, bg, keyBadge, nameText, subText };
      }
      this.controlBg = this.scene.add.graphics();
      this.controlBg.fillStyle(1774865, 0.9);
      this.controlBg.lineStyle(2, 8151111, 1);
      this.controlBg.fillRoundedRect(-272, -30, 544, 60, 10);
      this.controlBg.strokeRoundedRect(-272, -30, 544, 60, 10);
      const angleTag = this.scene.add.text(-195, -14, "BARREL", {
        fontFamily,
        fontSize: "11px",
        fontStyle: "bold",
        color: "#a89a8d"
      }).setOrigin(0.5, 0.5);
      this.angleValueText = this.scene.add.text(-195, 6, "45\xB0", {
        fontFamily,
        fontSize: "20px",
        fontStyle: "bold",
        color: "#f2e6d0"
      }).setOrigin(0.5, 0.5);
      this.angleMinusBtn = this.makeSmallBtn(-244, 0, "-", () => this.cb.onAngleAdjust(-2));
      this.anglePlusBtn = this.makeSmallBtn(-146, 0, "+", () => this.cb.onAngleAdjust(2));
      const pwrTag = this.scene.add.text(-22, -14, "SHOT POWER", {
        fontFamily,
        fontSize: "11px",
        fontStyle: "bold",
        color: "#a89a8d"
      }).setOrigin(0.5, 0.5);
      this.powerPctText = this.scene.add.text(68, -14, "READY", {
        fontFamily,
        fontSize: "12px",
        fontStyle: "bold",
        color: "#f6d478"
      }).setOrigin(1, 0.5);
      const powerTrough = this.scene.add.rectangle(-95, -2, 166, 16, 2826780).setOrigin(0, 0).setStrokeStyle(1, 6048316);
      this.powerFill = this.scene.add.rectangle(-93, 0, 162, 12, 14723126).setOrigin(0, 0).setScale(0, 1);
      this.powerLastMarker = this.scene.add.rectangle(-95, 6, 3, 18, 16777215, 0.9).setVisible(false);
      this.fireBtn = this.scene.add.container(166, 0);
      this.fireBtnBg = this.scene.add.graphics();
      this.drawFireBtn(false);
      this.fireBtnText = this.scene.add.text(0, 0, "HOLD TO FIRE", {
        fontFamily,
        fontSize: "15px",
        fontStyle: "bold",
        color: "#1b130e"
      }).setOrigin(0.5, 0.5);
      this.fireBtn.add([this.fireBtnBg, this.fireBtnText]);
      this.fireBtn.setSize(134, 44).setInteractive({ useHandCursor: true }).on("pointerdown", () => this.cb.onFirePointerDown()).on("pointerup", () => this.cb.onFirePointerUp()).on("pointerout", () => this.cb.onFirePointerUp());
      this.controlsHint = this.scene.add.text(0, 44, "A/D Move  \u2022  W/S Aim  \u2022  1-4 Shell  \u2022  Hold SPACE to Fire", {
        fontFamily,
        fontSize: "12px",
        fontStyle: "bold",
        color: "#d8cbb8"
      }).setOrigin(0.5, 0.5).setShadow(0, 2, "rgba(0,0,0,0.85)", 3);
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
        this.controlsHint
      ]);
      this.refreshWeaponCards(false);
      this.flightPrompt = this.scene.add.container(0, 0).setDepth(100).setVisible(false);
      this.flightPromptBg = this.scene.add.graphics();
      this.flightPromptBg.fillStyle(2037265, 0.9);
      this.flightPromptBg.lineStyle(2, 16743239, 1);
      this.flightPromptBg.fillRoundedRect(-176, -18, 352, 36, 8);
      this.flightPromptBg.strokeRoundedRect(-176, -18, 352, 36, 8);
      this.flightPromptText = this.scene.add.text(0, 0, "PRESS SPACE OR CLICK TO SPLIT SHELL!", {
        fontFamily,
        fontSize: "14px",
        fontStyle: "bold",
        color: "#ffb088"
      }).setOrigin(0.5, 0.5);
      this.flightPrompt.add([this.flightPromptBg, this.flightPromptText]);
      this.titleBackdrop = this.scene.add.rectangle(0, 0, 1280, 720, 1117193, 0.45).setOrigin(0, 0).setDepth(199);
      this.titleOverlay = this.scene.add.container(0, 0).setDepth(200);
      this.titleCard = this.scene.add.graphics();
      this.titleCard.fillStyle(2037523, 0.92);
      this.titleCard.lineStyle(3, 12088888, 1);
      this.titleCard.fillRoundedRect(-296, -166, 592, 332, 12);
      this.titleCard.strokeRoundedRect(-296, -166, 592, 332, 12);
      this.titleHeading = this.scene.add.text(0, -118, "IRON ARTILLERY DUEL", {
        fontFamily,
        fontSize: "40px",
        fontStyle: "bold",
        color: "#f2d084"
      }).setOrigin(0.5, 0.5).setShadow(0, 4, "rgba(0,0,0,0.85)", 6);
      this.titleSub = this.scene.add.text(0, -78, "TURN-BASED SCRAP YARD TANK COMBAT", {
        fontFamily,
        fontSize: "14px",
        fontStyle: "bold",
        color: "#c8bba8",
        letterSpacing: 2
      }).setOrigin(0.5, 0.5);
      const diffHeader = this.scene.add.text(0, -44, "SELECT AI OPPONENT DIFFICULTY", {
        fontFamily,
        fontSize: "12px",
        fontStyle: "bold",
        color: "#a89a8d",
        letterSpacing: 1.5
      }).setOrigin(0.5, 0.5);
      this.diffButtons = {};
      const diffs = ["recruit", "veteran", "ace"];
      for (let i = 0; i < diffs.length; i++) {
        const diff = diffs[i];
        const info = DIFFICULTY_INFO[diff];
        const bx = (i - 1) * 172;
        const by = -6;
        const container = this.scene.add.container(bx, by);
        const bg = this.scene.add.graphics();
        const label = this.scene.add.text(0, -7, info.label, {
          fontFamily,
          fontSize: "16px",
          fontStyle: "bold",
          color: "#f2e6d4"
        }).setOrigin(0.5, 0.5);
        const sub = this.scene.add.text(0, 12, info.sub, {
          fontFamily,
          fontSize: "11px",
          fontStyle: "bold",
          color: "#b8a99a"
        }).setOrigin(0.5, 0.5);
        container.add([bg, label, sub]);
        container.setSize(156, 48).setInteractive({ useHandCursor: true }).on("pointerdown", () => {
          this.setDifficulty(diff);
          this.cb.onSelectDifficulty(diff);
        });
        this.diffButtons[diff] = { container, bg, label, sub };
      }
      this.diffDescText = this.scene.add.text(0, 34, DIFFICULTY_INFO[this.selectedDifficulty].desc, {
        fontFamily,
        fontSize: "12px",
        fontStyle: "bold",
        color: "#dfd2c2"
      }).setOrigin(0.5, 0.5);
      this.titlePillsText = this.scene.add.text(0, 64, "A/D MOVE   \u2022   W/S AIM   \u2022   1-4 SHELL   \u2022   HOLD SPACE FIRE", {
        fontFamily,
        fontSize: "13px",
        fontStyle: "bold",
        color: "#e59f5c"
      }).setOrigin(0.5, 0.5);
      this.startBtn = this.scene.add.container(0, 118);
      this.startBtnBg = this.scene.add.graphics();
      this.drawPrimaryBtn(this.startBtnBg, 224, 50, false);
      this.startBtnText = this.scene.add.text(0, 0, "START BATTLE", {
        fontFamily,
        fontSize: "20px",
        fontStyle: "bold",
        color: "#1b120c"
      }).setOrigin(0.5, 0.5);
      this.startBtn.add([this.startBtnBg, this.startBtnText]);
      this.startBtn.setSize(224, 50).setInteractive({ useHandCursor: true }).on("pointerover", () => this.drawPrimaryBtn(this.startBtnBg, 224, 50, true)).on("pointerout", () => this.drawPrimaryBtn(this.startBtnBg, 224, 50, false)).on("pointerdown", () => this.cb.onStartGame());
      this.titleOverlay.add([
        this.titleCard,
        this.titleHeading,
        this.titleSub,
        diffHeader,
        this.diffButtons.recruit.container,
        this.diffButtons.veteran.container,
        this.diffButtons.ace.container,
        this.diffDescText,
        this.titlePillsText,
        this.startBtn
      ]);
      this.refreshDifficultyButtons();
      this.goBackdrop = this.scene.add.rectangle(0, 0, 1280, 720, 985865, 0.58).setOrigin(0, 0).setDepth(209).setVisible(false);
      this.gameOverOverlay = this.scene.add.container(0, 0).setDepth(210).setVisible(false);
      this.goCard = this.scene.add.graphics();
      this.goCard.fillStyle(2037523, 0.94);
      this.goCard.lineStyle(3, 13074492, 1);
      this.goCard.fillRoundedRect(-260, -128, 520, 256, 12);
      this.goCard.strokeRoundedRect(-260, -128, 520, 256, 12);
      this.goTitle = this.scene.add.text(0, -78, "VICTORY", {
        fontFamily,
        fontSize: "44px",
        fontStyle: "bold",
        color: "#f2d084"
      }).setOrigin(0.5, 0.5).setShadow(0, 4, "rgba(0,0,0,0.85)", 6);
      this.goSubtitle = this.scene.add.text(0, -34, "ENEMY TANK SHATTERED INTO SCRAP", {
        fontFamily,
        fontSize: "15px",
        fontStyle: "bold",
        color: "#d4c8b8"
      }).setOrigin(0.5, 0.5);
      this.goStatsText = this.scene.add.text(0, 14, "", {
        fontFamily,
        fontSize: "15px",
        color: "#f2e6d4",
        align: "center",
        lineSpacing: 6
      }).setOrigin(0.5, 0.5);
      this.playAgainBtn = this.scene.add.container(0, 86);
      this.playAgainBg = this.scene.add.graphics();
      this.drawPrimaryBtn(this.playAgainBg, 220, 52, false);
      this.playAgainText = this.scene.add.text(0, 0, "PLAY AGAIN", {
        fontFamily,
        fontSize: "20px",
        fontStyle: "bold",
        color: "#1b120c"
      }).setOrigin(0.5, 0.5);
      this.playAgainBtn.add([this.playAgainBg, this.playAgainText]);
      this.playAgainBtn.setSize(220, 52).setInteractive({ useHandCursor: true }).on("pointerover", () => this.drawPrimaryBtn(this.playAgainBg, 220, 52, true)).on("pointerout", () => this.drawPrimaryBtn(this.playAgainBg, 220, 52, false)).on("pointerdown", () => this.cb.onPlayAgain());
      this.gameOverOverlay.add([
        this.goCard,
        this.goTitle,
        this.goSubtitle,
        this.goStatsText,
        this.playAgainBtn
      ]);
      this.playerPlate.setScrollFactor(0, 0, true);
      this.enemyPlate.setScrollFactor(0, 0, true);
      this.turnBanner.setScrollFactor(0, 0, true);
      this.windBadge.setScrollFactor(0, 0, true);
      this.muteBtn.setScrollFactor(0, 0, true);
      this.controlBar.setScrollFactor(0, 0, true);
      this.weaponBar.setScrollFactor(0, 0, true);
      for (const wId of WEAPON_ORDER) {
        this.weaponCards[wId].container.setScrollFactor(0, 0, true);
      }
      this.angleMinusBtn.setScrollFactor(0, 0, true);
      this.anglePlusBtn.setScrollFactor(0, 0, true);
      this.fireBtn.setScrollFactor(0, 0, true);
      this.flightPrompt.setScrollFactor(0, 0, true);
      this.titleBackdrop.setScrollFactor(0, 0);
      this.titleOverlay.setScrollFactor(0, 0, true);
      for (const d of diffs) {
        this.diffButtons[d].container.setScrollFactor(0, 0, true);
      }
      this.startBtn.setScrollFactor(0, 0, true);
      this.goBackdrop.setScrollFactor(0, 0);
      this.gameOverOverlay.setScrollFactor(0, 0, true);
      this.playAgainBtn.setScrollFactor(0, 0, true);
    }
    setDifficulty(difficulty) {
      this.selectedDifficulty = difficulty;
      this.refreshDifficultyButtons();
    }
    setMapName(mapName) {
      if (this.titleSub) {
        this.titleSub.setText(`SECTOR: ${mapName}  \u2022  SCRAP YARD TANK COMBAT`);
      }
    }
    setWeapon(weapon, locked = false) {
      this.selectedWeapon = weapon;
      this.refreshWeaponCards(locked);
    }
    refreshWeaponCards(locked) {
      if (!this.weaponCards) return;
      for (const wId of WEAPON_ORDER) {
        const card = this.weaponCards[wId];
        const spec = WEAPONS[wId];
        const active = wId === this.selectedWeapon;
        card.bg.clear();
        card.bg.fillStyle(active ? 3089436 : 1709072, active ? 0.96 : 0.88);
        card.bg.lineStyle(active ? 2.5 : 1.5, active ? spec.colorNum : 6048316, locked && !active ? 0.5 : 1);
        card.bg.fillRoundedRect(-69, -21, 138, 42, 7);
        card.bg.strokeRoundedRect(-69, -21, 138, 42, 7);
        if (active) {
          card.bg.fillStyle(spec.colorNum, 0.16);
          card.bg.fillRoundedRect(-67, -19, 134, 38, 6);
        }
        card.keyBadge.setColor(active ? spec.colorHex : "#8d7d70");
        card.nameText.setColor(active ? "#fff3dc" : "#cfc2b2");
        card.subText.setColor(active ? spec.colorHex : "#8e8073");
        card.container.setAlpha(locked && !active ? 0.55 : 1);
      }
    }
    refreshDifficultyButtons() {
      if (!this.diffButtons) return;
      const diffs = ["recruit", "veteran", "ace"];
      for (const d of diffs) {
        const btn = this.diffButtons[d];
        const info = DIFFICULTY_INFO[d];
        const active = d === this.selectedDifficulty;
        btn.bg.clear();
        btn.bg.fillStyle(active ? info.color : 2760987, active ? 0.95 : 0.9);
        btn.bg.lineStyle(2, active ? 16770208 : 7297866, 1);
        btn.bg.fillRoundedRect(-78, -24, 156, 48, 8);
        btn.bg.strokeRoundedRect(-78, -24, 156, 48, 8);
        btn.label.setColor(active ? "#18110b" : "#f2e6d4");
        btn.sub.setColor(active ? "#2c1d12" : "#9c8c7e");
      }
      this.diffDescText.setText(DIFFICULTY_INFO[this.selectedDifficulty].desc);
      this.enemyTitleText.setText(`AI  \u2022  ${DIFFICULTY_INFO[this.selectedDifficulty].label}`);
    }
    makeSmallBtn(x, y, label, onClick) {
      const c = this.scene.add.container(x, y);
      const bg = this.scene.add.graphics();
      bg.fillStyle(3813160, 1);
      bg.lineStyle(2, 9401432, 1);
      bg.fillRoundedRect(-14, -14, 28, 28, 5);
      bg.strokeRoundedRect(-14, -14, 28, 28, 5);
      const txt = this.scene.add.text(0, -1, label, {
        fontFamily: '"ChakraPetch", sans-serif',
        fontSize: "18px",
        fontStyle: "bold",
        color: "#f2e6d4"
      }).setOrigin(0.5, 0.5);
      c.add([bg, txt]);
      c.setSize(28, 28).setInteractive({ useHandCursor: true }).on("pointerdown", onClick);
      return c;
    }
    drawPrimaryBtn(g, w, h, hover) {
      g.clear();
      g.fillStyle(hover ? 16171864 : 14720830, 1);
      g.lineStyle(3, 2496784, 1);
      g.fillRoundedRect(-w / 2, -h / 2, w, h, 8);
      g.strokeRoundedRect(-w / 2, -h / 2, w, h, 8);
      g.lineStyle(2, hover ? 16770208 : 16041074, 0.7);
      g.strokeRoundedRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 6);
    }
    drawFireBtn(charging) {
      this.fireBtnBg.clear();
      this.fireBtnBg.fillStyle(charging ? 16740419 : 15047736, 1);
      this.fireBtnBg.lineStyle(2, 2497042, 1);
      this.fireBtnBg.fillRoundedRect(-67, -22, 134, 44, 7);
      this.fireBtnBg.strokeRoundedRect(-67, -22, 134, 44, 7);
    }
    drawPlateBg(g, w, h, borderColor) {
      g.clear();
      g.fillStyle(1709330, 0.88);
      g.lineStyle(2, borderColor, 1);
      g.fillRoundedRect(0, 0, w, h, 8);
      g.strokeRoundedRect(0, 0, w, h, 8);
    }
    drawTurnBannerBox(borderColor) {
      this.turnBannerBg.clear();
      this.turnBannerBg.fillStyle(1840658, 0.88);
      this.turnBannerBg.lineStyle(2, borderColor, 1);
      this.turnBannerBg.fillRoundedRect(-124, -28, 248, 60, 8);
      this.turnBannerBg.strokeRoundedRect(-124, -28, 248, 60, 8);
    }
    drawWindIndicator(wind) {
      const key = `${wind.direction}:${wind.speedMph}`;
      if (key === this.lastRenderedWindKey) return;
      this.lastRenderedWindKey = key;
      const absMph = wind.speedMph;
      const isCalm = wind.direction === "calm" || absMph === 0;
      const colorNum = isCalm ? 10259582 : absMph < 9 ? 11127650 : absMph < 17 ? 16176248 : 16740419;
      const colorHex = isCalm ? "#b8a99a" : absMph < 9 ? "#b8e06c" : absMph < 17 ? "#f6d478" : "#ff825c";
      this.windBadgeBg.clear();
      this.windBadgeBg.fillStyle(1840658, 0.9);
      this.windBadgeBg.lineStyle(2, isCalm ? 6049602 : colorNum, 0.95);
      this.windBadgeBg.fillRoundedRect(-108, -14, 216, 28, 7);
      this.windBadgeBg.strokeRoundedRect(-108, -14, 216, 28, 7);
      this.windArrowGfx.clear();
      if (isCalm) {
        this.windArrowGfx.lineStyle(2.5, 10259582, 0.9);
        this.windArrowGfx.beginPath();
        this.windArrowGfx.moveTo(-18, 0);
        this.windArrowGfx.lineTo(14, 0);
        this.windArrowGfx.strokePath();
        this.windArrowGfx.fillStyle(10259582, 1);
        this.windArrowGfx.fillCircle(-2, 0, 3.5);
        this.windSpeedText.setText("CALM").setColor("#b8a99a");
      } else {
        const dir = wind.direction === "right" ? 1 : -1;
        const strength01 = import_phaser.default.Math.Clamp(absMph / 24, 0.25, 1);
        const halfLen = 14 + Math.round(strength01 * 20);
        const centerX = -6;
        const tailX = centerX - dir * halfLen;
        const tipX = centerX + dir * halfLen;
        this.windArrowGfx.lineStyle(5, 1051657, 0.85);
        this.windArrowGfx.beginPath();
        this.windArrowGfx.moveTo(tailX, 0);
        this.windArrowGfx.lineTo(tipX - dir * 5, 0);
        this.windArrowGfx.strokePath();
        this.windArrowGfx.lineStyle(3, colorNum, 1);
        this.windArrowGfx.beginPath();
        this.windArrowGfx.moveTo(tailX, 0);
        this.windArrowGfx.lineTo(tipX - dir * 5, 0);
        this.windArrowGfx.strokePath();
        this.windArrowGfx.fillStyle(colorNum, 1);
        this.windArrowGfx.fillTriangle(
          tipX,
          0,
          tipX - dir * 11,
          -6,
          tipX - dir * 11,
          6
        );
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
    layout(viewW, viewH) {
      const pad = Math.max(12, Math.min(20, Math.round(viewW * 0.018)));
      const compact = viewW < 900 || viewH < 480;
      this.playerPlate.setPosition(pad, pad);
      this.playerPlate.setScale(compact ? 0.82 : 1);
      const plateW = 216;
      const muteW = 68;
      const scaleE = compact ? 0.82 : 1;
      this.muteBtn.setPosition(viewW - pad - muteW / 2, pad + 18);
      this.muteBg.clear();
      this.muteBg.fillStyle(2169366, 0.88);
      this.muteBg.lineStyle(2, 7297866, 1);
      this.muteBg.fillRoundedRect(-muteW / 2, -16, muteW, 32, 6);
      this.muteBg.strokeRoundedRect(-muteW / 2, -16, muteW, 32, 6);
      if (viewW < 640) {
        this.enemyPlate.setPosition(viewW - pad - plateW * scaleE, pad + 42);
        this.turnBanner.setPosition(viewW * 0.5, pad + 96);
        this.turnBanner.setScale(0.86);
        this.windBadge.setPosition(viewW * 0.5, pad + 140);
        this.windBadge.setScale(0.86);
      } else {
        this.enemyPlate.setPosition(viewW - pad - muteW - 10 - plateW * scaleE, pad);
        const bannerScale = compact ? 0.82 : 1;
        const bannerY = pad + (compact ? 25 : 29);
        this.turnBanner.setPosition(viewW * 0.5, bannerY);
        this.turnBanner.setScale(bannerScale);
        this.windBadge.setPosition(viewW * 0.5, bannerY + (compact ? 42 : 50));
        this.windBadge.setScale(bannerScale);
      }
      this.enemyPlate.setScale(scaleE);
      const barScale = import_phaser.default.Math.Clamp(Math.min((viewW - 20) / 576, viewH / 460), 0.56, 1);
      this.controlBar.setScale(barScale);
      this.controlBar.setPosition(viewW * 0.5, viewH - Math.round(58 * barScale) - 10);
      this.flightPrompt.setScale(barScale);
      this.flightPrompt.setPosition(viewW * 0.5, viewH - Math.round(34 * barScale) - 10);
      this.titleBackdrop.setSize(viewW, viewH);
      this.goBackdrop.setSize(viewW, viewH);
      const modalScale = import_phaser.default.Math.Clamp(Math.min(viewW / 680, viewH / 420), 0.58, 1);
      this.titleOverlay.setPosition(viewW * 0.5, viewH * 0.5).setScale(modalScale);
      this.gameOverOverlay.setPosition(viewW * 0.5, viewH * 0.5).setScale(modalScale);
    }
    setLastShotPower(power01) {
      this.lastShotPower = power01;
    }
    updateState(screen, phase, turnNumber, turnTimeLeft, turnTimeMax, player, enemy, chargePower01, isCharging, stats, wind, difficulty, selectedWeapon, aiWeapon, showSplitHint) {
      if (this.selectedDifficulty !== difficulty) {
        this.setDifficulty(difficulty);
      }
      const showTitle = screen === "title";
      const showGo = screen === "gameover";
      const showPlay = screen !== "title";
      this.titleBackdrop.setVisible(showTitle);
      this.titleOverlay.setVisible(showTitle);
      this.goBackdrop.setVisible(showGo);
      this.gameOverOverlay.setVisible(showGo);
      this.playerPlate.setVisible(showPlay);
      this.enemyPlate.setVisible(showPlay);
      this.turnBanner.setVisible(showPlay);
      this.windBadge.setVisible(showPlay);
      this.muteBtn.setVisible(showPlay);
      this.controlBar.setVisible(screen === "playing" && phase === "player_aim");
      this.flightPrompt.setVisible(screen === "playing" && phase === "player_projectile" && showSplitHint);
      if (showGo) {
        const won = stats.winner === "player";
        const diffLabel = DIFFICULTY_INFO[stats.difficulty].label;
        this.goTitle.setText(won ? "VICTORY" : "DEFEAT");
        this.goTitle.setColor(won ? "#f2d084" : "#e46958");
        this.goSubtitle.setText(
          won ? `AI (${diffLabel}) SHATTERED INTO SCRAP` : `DEFEATED BY ${diffLabel} AI`
        );
        this.goStatsText.setText(
          `Difficulty: ${diffLabel}   \u2022   Turns: ${stats.turns}   \u2022   Shots: ${stats.playerShots}
Direct Hits: ${stats.playerDirectHits}   \u2022   Damage Dealt: ${Math.round(stats.playerDamageDealt)}`
        );
        return;
      }
      if (screen !== "playing") return;
      this.drawWindIndicator(wind);
      const playerActive = phase === "player_aim" || phase === "player_projectile";
      if (this.lastPlayerActive !== playerActive) {
        this.lastPlayerActive = playerActive;
        this.drawPlateBg(this.playerPlateBg, 216, 54, playerActive ? 6004707 : 6049602);
      }
      const pHpRatio = import_phaser.default.Math.Clamp(player.hp / player.maxHp, 0, 1);
      this.playerHpFill.setFillStyle(pHpRatio > 0.35 ? 3834569 : 14239798);
      this.playerHpFill.setScale(pHpRatio, 1);
      this.playerHpText.setText(`${Math.ceil(player.hp)} / ${player.maxHp}`);
      const enemyActive = phase === "ai_turn" || phase === "ai_projectile";
      if (this.lastEnemyActive !== enemyActive) {
        this.lastEnemyActive = enemyActive;
        this.drawPlateBg(this.enemyPlateBg, 216, 54, enemyActive ? 14969686 : 6049602);
      }
      const eHpRatio = import_phaser.default.Math.Clamp(enemy.hp / enemy.maxHp, 0, 1);
      this.enemyHpFill.setScale(eHpRatio, 1);
      this.enemyHpText.setText(`${Math.ceil(enemy.hp)} / ${enemy.maxHp}`);
      let bannerColor = 8153173;
      if (phase === "player_aim") {
        bannerColor = turnTimeLeft <= 5 ? 14898242 : 6004707;
        this.turnLabel.setText("YOUR TURN").setColor("#a6d4ff");
      } else if (phase === "player_projectile" || phase === "ai_projectile") {
        bannerColor = 15049285;
        this.turnLabel.setText("SHELL IN FLIGHT").setColor("#ffd480");
      } else if (phase === "ai_turn") {
        bannerColor = 14244168;
        this.turnLabel.setText("ENEMY TURN").setColor("#ff9d8f");
      } else {
        this.turnLabel.setText("SETTLING").setColor("#dfd2c2");
      }
      if (this.lastBannerColor !== bannerColor) {
        this.lastBannerColor = bannerColor;
        this.drawTurnBannerBox(bannerColor);
      }
      const activeShell = phase === "ai_turn" || phase === "ai_projectile" ? WEAPONS[aiWeapon].shortTag : WEAPONS[selectedWeapon].shortTag;
      this.turnSubLabel.setText(`TURN ${turnNumber} \u2022 ${activeShell}`);
      if (phase === "player_aim") {
        const timeRatio = import_phaser.default.Math.Clamp(turnTimeLeft / Math.max(1, turnTimeMax), 0, 1);
        const timeStr = turnTimeLeft < 10 ? `${turnTimeLeft.toFixed(1)}s` : `${Math.ceil(turnTimeLeft)}s`;
        const urgent = turnTimeLeft <= 5;
        const warn = turnTimeLeft <= 10;
        this.turnTimerText.setText(`TIME ${timeStr}`).setColor(urgent ? "#ff644e" : warn ? "#ffae42" : "#f6d478");
        this.turnTimerTrough.setVisible(true);
        this.turnTimerFill.setVisible(true).setFillStyle(urgent ? 14898242 : warn ? 15047736 : 6004707).setScale(timeRatio, 1);
      } else {
        this.turnTimerText.setText("--").setColor("#8d7f72");
        this.turnTimerTrough.setVisible(true);
        this.turnTimerFill.setVisible(false);
      }
      if (phase === "player_aim") {
        if (this.selectedWeapon !== selectedWeapon || this.lastFireCharging !== isCharging) {
          this.setWeapon(selectedWeapon, isCharging);
        }
        this.angleValueText.setText(`${Math.round(player.barrelAngleDeg)}\xB0`);
        const pwr = isCharging ? chargePower01 : 0;
        const pct = Math.round(pwr * 100);
        this.powerPctText.setText(isCharging ? `${pct}%` : "READY");
        const barColor = pwr < 0.5 ? 14723126 : pwr < 0.85 ? 15233836 : 14695467;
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
        this.fireBtnText.setText(isCharging ? "CHARGING..." : "HOLD TO FIRE");
      }
    }
  };

  // src/platform.ts
  var memoryFallback = /* @__PURE__ */ new Map();
  var DEFAULT_STATS = {
    wins: 0,
    losses: 0,
    bestTurns: null
  };
  function setTouchControls(active) {
    try {
      if (!window.pillowfort?.gamepad?.setControls) return;
      if (active) {
        window.pillowfort.gamepad.setControls({
          dpad: "arrows",
          a: { label: "FIRE", key: "Space" }
        });
      } else {
        window.pillowfort.gamepad.setControls(null);
      }
    } catch {
    }
  }
  async function loadSavedStats() {
    try {
      if (window.pillowfort?.storage?.get) {
        const data = await Promise.race([
          window.pillowfort.storage.get("iron_duel_stats", DEFAULT_STATS),
          new Promise((resolve) => setTimeout(() => resolve(DEFAULT_STATS), 400))
        ]);
        return data ?? DEFAULT_STATS;
      }
    } catch {
    }
    try {
      const raw = window.localStorage.getItem("iron_duel_stats");
      if (raw) {
        return { ...DEFAULT_STATS, ...JSON.parse(raw) };
      }
    } catch {
      const mem = memoryFallback.get("iron_duel_stats");
      if (mem) return mem;
    }
    return { ...DEFAULT_STATS };
  }
  async function saveStats(stats) {
    memoryFallback.set("iron_duel_stats", stats);
    try {
      if (window.pillowfort?.storage?.set) {
        await window.pillowfort.storage.set("iron_duel_stats", stats);
        return;
      }
    } catch {
    }
    try {
      window.localStorage.setItem("iron_duel_stats", JSON.stringify(stats));
    } catch {
    }
  }

  // src/terrain.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());
  var WORLD_W = 2048;
  var WORLD_H = 1024;
  var BEDROCK_Y = 946;
  var GRAVITY = 520;
  var MIN_LAUNCH_SPEED = 260;
  var MAX_LAUNCH_SPEED = 1120;
  var MAP_VARIANTS = [
    { id: "scrap_canyon", name: "SCRAP CANYON" },
    { id: "twin_gantries", name: "TWIN GANTRIES" },
    { id: "armored_citadel", name: "ARMORED CITADEL" },
    { id: "sunken_depot", name: "SUNKEN DEPOT" }
  ];
  function getMapVariantName(id) {
    return MAP_VARIANTS.find((v) => v.id === id)?.name ?? "SCRAP CANYON";
  }
  var DestructibleTerrain = class {
    scene;
    mask;
    canvasTex;
    sprite;
    tunnelBgGfx;
    initialHeights;
    towers = [];
    armoredBlocks = [];
    tunnels = [];
    barrier;
    barrelSpots = [];
    supportSpecs = [];
    containerSpecs = [];
    playerSpawnX = 210;
    enemySpawnX = 1838;
    variantId = "scrap_canyon";
    seedOffset = 0;
    tilePixels = null;
    tileW = 0;
    tileH = 0;
    undergroundCanvas = null;
    undergroundPixels = null;
    constructor(scene) {
      this.scene = scene;
      this.mask = new Uint8Array(WORLD_W * WORLD_H);
      this.initialHeights = new Float32Array(WORLD_W);
    }
    build(seedOffset = 0, variantOverride) {
      this.seedOffset = seedOffset;
      this.variantId = variantOverride ?? MAP_VARIANTS[Math.abs(seedOffset) % MAP_VARIANTS.length].id;
      this.generateLayout(seedOffset, this.variantId);
      this.populateMaskFromLayout();
      if (this.scene.textures.exists("destructible-terrain")) {
        this.canvasTex = this.scene.textures.get("destructible-terrain");
      } else {
        this.canvasTex = this.scene.textures.createCanvas("destructible-terrain", WORLD_W, WORLD_H);
      }
      this.renderInitialCanvas();
      this.renderTunnelBackdrop();
      if (this.sprite) {
        this.sprite.destroy();
      }
      this.sprite = this.scene.add.image(0, 0, "destructible-terrain").setOrigin(0, 0).setDepth(10);
      return {
        terrainSprite: this.sprite,
        tunnelBg: this.tunnelBgGfx
      };
    }
    getMapVariant() {
      return this.variantId;
    }
    getMapName() {
      return getMapVariantName(this.variantId);
    }
    getPlayerSpawnX() {
      return this.playerSpawnX;
    }
    getEnemySpawnX() {
      return this.enemySpawnX;
    }
    getBarrelSpots() {
      return this.barrelSpots;
    }
    getSupportSpecs() {
      return this.supportSpecs;
    }
    getContainerSpecs() {
      return this.containerSpecs;
    }
    getArmoredBlockSpecs() {
      return this.armoredBlocks;
    }
    getBarrierSpec() {
      return this.barrier;
    }
    generateLayout(seedOffset, variant) {
      this.towers = [];
      this.armoredBlocks = [];
      this.tunnels = [];
      this.barrelSpots = [];
      this.supportSpecs = [];
      this.containerSpecs = [];
      if (variant === "twin_gantries") {
        this.buildTwinGantries(seedOffset);
      } else if (variant === "armored_citadel") {
        this.buildArmoredCitadel(seedOffset);
      } else if (variant === "sunken_depot") {
        this.buildSunkenDepot(seedOffset);
      } else {
        this.buildScrapCanyon(seedOffset);
      }
    }
    initRollingGround(baseY, seedOffset, amp1 = 22, amp2 = 12) {
      const p1 = 0.7 + seedOffset * 1.13;
      const p2 = 1.9 + seedOffset * 0.71;
      for (let x = 0; x < WORLD_W; x++) {
        const nx = x / WORLD_W;
        const h = baseY - Math.sin(nx * Math.PI * 2 + p1) * amp1 - Math.sin(nx * Math.PI * 5 + p2) * amp2 - Math.cos(nx * Math.PI * 11 + p1 * 0.5) * 5;
        this.initialHeights[x] = import_phaser2.default.Math.Clamp(Math.round(h), 580, BEDROCK_Y - 110);
      }
    }
    buildScrapCanyon(seedOffset) {
      const jitter = Math.round(Math.sin(seedOffset * 1.7) * 10);
      this.initRollingGround(688, seedOffset, 22, 12);
      this.playerSpawnX = 210;
      this.enemySpawnX = 1838;
      this.flattenGroundSpan(80, 315, 688, 56);
      this.flattenGroundSpan(1733, 1968, 688, 56);
      const leftTunX0 = 385 + jitter;
      const leftTunX1 = leftTunX0 + 165;
      const leftFloor = 688;
      this.flattenGroundSpan(leftTunX0 - 34, leftTunX1 + 34, leftFloor, 36);
      const midTunX0 = 845;
      const midTunX1 = 1203;
      const midFloor = 724;
      const midRamp = 68;
      this.carveGroundDipWithRamps(midTunX0, midTunX1, midFloor, midRamp);
      const rightTunX0 = 1498 - jitter;
      const rightTunX1 = rightTunX0 + 165;
      const rightFloor = 688;
      this.flattenGroundSpan(rightTunX0 - 34, rightTunX1 + 34, rightFloor, 36);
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
          kind: "overpass",
          rampWidth: 0
        },
        {
          x0: midTunX0,
          x1: midTunX1,
          floorY: midFloor,
          ceilingY: midFloor - 120,
          archRise: 12,
          roofTopY: midFloor - 174,
          // 550 (thinner ~38-42px roof with level terraces)
          kind: "citadel",
          rampWidth: midRamp
        },
        {
          x0: rightTunX0,
          x1: rightTunX1,
          floorY: rightFloor,
          ceilingY: rightFloor - 114,
          archRise: 12,
          roofTopY: rightFloor - 168,
          kind: "overpass",
          rampWidth: 0
        }
      ];
      this.barrier = {
        x: 1024,
        width: 112,
        baseWidth: 132,
        baseY: midFloor,
        topY: 414,
        levels: 4
      };
      const leftDeckY = this.tunnels[0].roofTopY;
      const rightDeckY = this.tunnels[2].roofTopY;
      this.towers = [
        {
          x: Math.round((leftTunX0 + leftTunX1) * 0.5) - 10,
          width: 62,
          baseY: leftDeckY,
          height: 185,
          style: "smokestack"
        },
        {
          x: Math.round((rightTunX0 + rightTunX1) * 0.5) + 10,
          width: 76,
          baseY: rightDeckY,
          height: 210,
          style: "gantry"
        }
      ];
      this.supportSpecs = [
        { x: pileLeftX - 50, tier: 0, width: 96, height: 60 },
        { x: pileLeftX + 50, tier: 0, width: 96, height: 60 },
        { x: pileRightX - 50, tier: 0, width: 96, height: 60 },
        { x: pileRightX + 50, tier: 0, width: 96, height: 60 }
      ];
      this.containerSpecs = [
        // Left courtyard stepped stack (outer 2-tier at 594, inner 1-tier at 636)
        { x: pileLeftX - 50, tier: 0, variant: "rust" },
        { x: pileLeftX + 50, tier: 0, variant: "slate" },
        { x: pileLeftX - 50, tier: 1, variant: "slate" },
        // Right courtyard stepped stack (inner 1-tier at 636, outer 2-tier at 594)
        { x: pileRightX - 50, tier: 0, variant: "slate" },
        { x: pileRightX + 50, tier: 0, variant: "rust" },
        { x: pileRightX + 50, tier: 1, variant: "slate" },
        // Extra collapsible containers stacked directly on the thinner central tunnel roof wings
        { x: 906, tier: 0, variant: "rust", startY: 220 },
        { x: 1142, tier: 0, variant: "slate", startY: 220 }
      ];
      this.armoredBlocks = [
        { x: 906, y: 518, width: 60, height: 64, style: "bunker", tier: 1, startY: 220 },
        { x: 1142, y: 518, width: 60, height: 64, style: "bunker", tier: 1, startY: 220 },
        { x: 1024, y: 414, width: 112, height: 28, style: "cap", tier: 2, onBarrier: true }
      ];
      this.barrelSpots = [
        { x: pileLeftX + 50, startY: 200 },
        // Pair 1: y = 636
        { x: pileRightX - 50, startY: 200 },
        { x: pileLeftX - 50, startY: 200 },
        // Pair 2: y = 594
        { x: pileRightX + 50, startY: 200 },
        { x: leftTunX0 + 132, startY: 200 },
        // Pair 3: y = 520
        { x: rightTunX0 + 34, startY: 200 },
        { x: 906, startY: 200 },
        // Pair 4: y = 454 (atop central roof armor)
        { x: 1142, startY: 200 }
      ];
    }
    buildTwinGantries(seedOffset) {
      const jitter = Math.round(Math.cos(seedOffset * 1.9) * 8);
      this.initRollingGround(684, seedOffset, 18, 10);
      this.playerSpawnX = 196;
      this.enemySpawnX = 1852;
      this.flattenGroundSpan(70, 298, 666, 44);
      this.flattenGroundSpan(1750, 1978, 666, 44);
      const leftTunX0 = 335 + jitter;
      const leftTunX1 = leftTunX0 + 170;
      const leftFloor = 674;
      this.flattenGroundSpan(leftTunX0 - 28, leftTunX1 + 28, leftFloor, 34);
      const midTunX0 = 876;
      const midTunX1 = 1172;
      const midFloor = 718;
      const midRamp = 58;
      const rightTunX0 = 1543 - jitter;
      const rightTunX1 = rightTunX0 + 170;
      const rightFloor = 674;
      this.flattenGroundSpan(rightTunX0 - 28, rightTunX1 + 28, rightFloor, 34);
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
          kind: "overpass",
          rampWidth: 0
        },
        {
          x0: midTunX0,
          x1: midTunX1,
          floorY: midFloor,
          ceilingY: midFloor - 116,
          archRise: 12,
          roofTopY: midFloor - 170,
          // 548 (thinner ~38-44px roof with terraced wings)
          kind: "citadel",
          rampWidth: midRamp
        },
        {
          x0: rightTunX0,
          x1: rightTunX1,
          floorY: rightFloor,
          ceilingY: rightFloor - 116,
          archRise: 12,
          roofTopY: rightFloor - 172,
          kind: "overpass",
          rampWidth: 0
        }
      ];
      this.barrier = {
        x: 1024,
        width: 104,
        baseWidth: 126,
        baseY: midFloor,
        topY: 374,
        levels: 4
      };
      this.towers = [
        {
          x: Math.round((leftTunX0 + leftTunX1) * 0.5) - 6,
          width: 82,
          baseY: this.tunnels[0].roofTopY,
          height: 242,
          style: "gantry"
        },
        {
          x: Math.round((rightTunX0 + rightTunX1) * 0.5) + 6,
          width: 82,
          baseY: this.tunnels[2].roofTopY,
          height: 242,
          style: "gantry"
        }
      ];
      this.supportSpecs = [
        { x: 660, tier: 0, width: 96, height: 62 },
        { x: 760, tier: 0, width: 96, height: 62 },
        { x: 1288, tier: 0, width: 96, height: 62 },
        { x: 1388, tier: 0, width: 96, height: 62 },
        { x: 922, tier: 0, width: 88, height: 48, startY: 220 },
        { x: 1126, tier: 0, width: 88, height: 48, startY: 220 }
      ];
      this.containerSpecs = [
        { x: 660, tier: 0, variant: "rust" },
        { x: 760, tier: 0, variant: "slate" },
        { x: 710, tier: 1, variant: "slate" },
        { x: 1288, tier: 0, variant: "slate" },
        { x: 1388, tier: 0, variant: "rust" },
        { x: 1338, tier: 1, variant: "rust" },
        // Containers stacked atop central tunnel roof supports
        { x: 922, tier: 0, variant: "slate", startY: 220 },
        { x: 1126, tier: 0, variant: "rust", startY: 220 }
      ];
      this.armoredBlocks = [
        { x: 560, y: 716, width: 48, height: 108, style: "shield", tier: 0, startY: 540 },
        { x: 1488, y: 716, width: 48, height: 108, style: "shield", tier: 0, startY: 540 },
        { x: 922, y: 468, width: 58, height: 46, style: "bunker", tier: 1, startY: 220 },
        { x: 1126, y: 468, width: 58, height: 46, style: "bunker", tier: 1, startY: 220 },
        { x: 1024, y: 374, width: 106, height: 28, style: "cap", tier: 2, onBarrier: true }
      ];
      this.barrelSpots = [
        { x: 560, startY: 200 },
        // Pair 1: y = 608 (atop forward armored shields)
        { x: 1488, startY: 200 },
        { x: 710, startY: 200 },
        // Pair 2: y = 570 (atop courtyard pyramids)
        { x: 1338, startY: 200 },
        { x: leftTunX1 - 24, startY: 200 },
        // Pair 3: y = 502 (atop outer overpass roofs)
        { x: rightTunX0 + 24, startY: 200 },
        { x: 922, startY: 200 },
        // Pair 4: y = 422 (atop central roof armored blocks)
        { x: 1126, startY: 200 }
      ];
    }
    buildArmoredCitadel(seedOffset) {
      const jitter = Math.round(Math.sin(seedOffset * 2.1) * 8);
      this.initRollingGround(704, seedOffset, 16, 8);
      this.playerSpawnX = 205;
      this.enemySpawnX = 1843;
      this.flattenGroundSpan(80, 315, 706, 48);
      this.flattenGroundSpan(1733, 1968, 706, 48);
      const leftTunX0 = 385 + jitter;
      const leftTunX1 = leftTunX0 + 165;
      const leftFloor = 702;
      this.flattenGroundSpan(leftTunX0 - 30, leftTunX1 + 30, leftFloor, 34);
      const midTunX0 = 808;
      const midTunX1 = 1240;
      const midFloor = 720;
      const midRamp = 72;
      this.carveGroundDipWithRamps(midTunX0, midTunX1, midFloor, midRamp);
      const rightTunX0 = 1498 - jitter;
      const rightTunX1 = rightTunX0 + 165;
      const rightFloor = 702;
      this.flattenGroundSpan(rightTunX0 - 30, rightTunX1 + 30, rightFloor, 34);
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
          kind: "overpass",
          rampWidth: 0
        },
        {
          x0: midTunX0,
          x1: midTunX1,
          floorY: midFloor,
          ceilingY: midFloor - 118,
          archRise: 12,
          roofTopY: midFloor - 172,
          // 548 (thinner ~40-42px roof)
          kind: "citadel",
          rampWidth: midRamp
        },
        {
          x0: rightTunX0,
          x1: rightTunX1,
          floorY: rightFloor,
          ceilingY: rightFloor - 114,
          archRise: 12,
          roofTopY: rightFloor - 166,
          kind: "overpass",
          rampWidth: 0
        }
      ];
      this.barrier = {
        x: 1024,
        width: 108,
        baseWidth: 132,
        baseY: midFloor,
        topY: 360,
        levels: 4
      };
      this.towers = [
        {
          x: Math.round((leftTunX0 + leftTunX1) * 0.5) - 8,
          width: 66,
          baseY: this.tunnels[0].roofTopY,
          height: 204,
          style: "smokestack"
        },
        {
          x: Math.round((rightTunX0 + rightTunX1) * 0.5) + 8,
          width: 66,
          baseY: this.tunnels[2].roofTopY,
          height: 204,
          style: "smokestack"
        }
      ];
      this.supportSpecs = [
        { x: 646, tier: 0, width: 96, height: 60, startY: 420 },
        { x: 1402, tier: 0, width: 96, height: 60, startY: 420 },
        { x: 866, tier: 0, width: 90, height: 54, startY: 220 },
        { x: 1182, tier: 0, width: 90, height: 54, startY: 220 }
      ];
      this.containerSpecs = [
        { x: 646, tier: 0, variant: "rust", startY: 420 },
        { x: 646, tier: 1, variant: "slate", startY: 420 },
        { x: 1402, tier: 0, variant: "slate", startY: 420 },
        { x: 1402, tier: 1, variant: "rust", startY: 420 },
        // 2-tier container stacks on the thinner citadel roof wings (keeping same overall height)
        { x: 866, tier: 0, variant: "slate", startY: 220 },
        { x: 866, tier: 1, variant: "rust", startY: 220 },
        { x: 1182, tier: 0, variant: "rust", startY: 220 },
        { x: 1182, tier: 1, variant: "slate", startY: 220 }
      ];
      this.armoredBlocks = [
        { x: 946, y: 552, width: 42, height: 92, style: "bunker", tier: 0, startY: 220 },
        { x: 946, y: 460, width: 42, height: 92, style: "bunker", tier: 1, startY: 220 },
        { x: 1102, y: 552, width: 42, height: 92, style: "bunker", tier: 0, startY: 220 },
        { x: 1102, y: 460, width: 42, height: 92, style: "bunker", tier: 1, startY: 220 },
        { x: 1024, y: 360, width: 108, height: 32, style: "cap", tier: 2, onBarrier: true }
      ];
      this.barrelSpots = [
        { x: 646, startY: 200 },
        // Pair 1: y = 612 (courtyard stacks)
        { x: 1402, startY: 200 },
        { x: leftTunX1 - 24, startY: 200 },
        // Pair 2: y = 536 (outer overpass roofs)
        { x: rightTunX0 + 24, startY: 200 },
        { x: 866, startY: 200 },
        // Pair 3: y = 420 (citadel wing 2-tier stacks)
        { x: 1182, startY: 200 },
        { x: 946, startY: 200 },
        // Pair 4: y = 368 (atop flanking armored towers)
        { x: 1102, startY: 200 }
      ];
    }
    buildSunkenDepot(seedOffset) {
      const jitter = Math.round(Math.cos(seedOffset * 2.3) * 8);
      this.initRollingGround(658, seedOffset, 14, 8);
      this.playerSpawnX = 200;
      this.enemySpawnX = 1848;
      this.flattenGroundSpan(70, 310, 656, 44);
      this.flattenGroundSpan(1738, 1978, 656, 44);
      const leftTunX0 = 355 + jitter;
      const leftTunX1 = leftTunX0 + 160;
      const leftFloor = 662;
      this.flattenGroundSpan(leftTunX0 - 28, leftTunX1 + 24, leftFloor, 30);
      const rightTunX0 = 1533 - jitter;
      const rightTunX1 = rightTunX0 + 160;
      const rightFloor = 662;
      this.flattenGroundSpan(rightTunX0 - 24, rightTunX1 + 28, rightFloor, 30);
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
          roofTopY: leftFloor - 168,
          // 494
          kind: "overpass",
          rampWidth: 0
        },
        {
          x0: midTunX0,
          x1: midTunX1,
          floorY: pitFloor,
          ceilingY: pitFloor - 118,
          archRise: 12,
          roofTopY: pitFloor - 172,
          // 574 (thinner ~40-44px roof)
          kind: "citadel",
          rampWidth: 0
        },
        {
          x0: rightTunX0,
          x1: rightTunX1,
          floorY: rightFloor,
          ceilingY: rightFloor - 114,
          archRise: 12,
          roofTopY: rightFloor - 168,
          // 494
          kind: "overpass",
          rampWidth: 0
        }
      ];
      this.barrier = {
        x: 1024,
        width: 108,
        baseWidth: 132,
        baseY: pitFloor,
        topY: 394,
        levels: 4
      };
      this.towers = [
        {
          x: Math.round((leftTunX0 + leftTunX1) * 0.5) - 6,
          width: 72,
          baseY: this.tunnels[0].roofTopY,
          height: 190,
          style: "watchtower"
        },
        {
          x: Math.round((rightTunX0 + rightTunX1) * 0.5) + 6,
          width: 80,
          baseY: this.tunnels[2].roofTopY,
          height: 224,
          style: "gantry"
        }
      ];
      this.supportSpecs = [
        { x: 644, tier: 0, width: 96, height: 68 },
        { x: 744, tier: 0, width: 96, height: 68 },
        { x: 1304, tier: 0, width: 96, height: 68 },
        { x: 1404, tier: 0, width: 96, height: 68 }
      ];
      this.containerSpecs = [
        // Sunken pit outer 2-tier stacks (top 594) and inner 1-tier stacks (top 636)
        { x: 644, tier: 0, variant: "rust" },
        { x: 744, tier: 0, variant: "slate" },
        { x: 644, tier: 1, variant: "slate" },
        { x: 1304, tier: 0, variant: "slate" },
        { x: 1404, tier: 0, variant: "rust" },
        { x: 1404, tier: 1, variant: "slate" },
        // Containers perched on the thinner central bunker roof supporting the armored parapets
        { x: 898, tier: 0, variant: "rust", startY: 220 },
        { x: 1150, tier: 0, variant: "slate", startY: 220 }
      ];
      this.armoredBlocks = [
        { x: 898, y: 542, width: 58, height: 96, style: "shield", tier: 1, startY: 220 },
        { x: 1150, y: 542, width: 58, height: 96, style: "shield", tier: 1, startY: 220 },
        { x: 1024, y: 394, width: 108, height: 28, style: "cap", tier: 2, onBarrier: true }
      ];
      this.barrelSpots = [
        { x: 744, startY: 200 },
        // Pair 1: y = 636 (inner pit 1-tier)
        { x: 1304, startY: 200 },
        { x: 644, startY: 200 },
        // Pair 2: y = 594 (outer pit 2-tier)
        { x: 1404, startY: 200 },
        { x: leftTunX1 - 22, startY: 200 },
        // Pair 3: y = 494 (outer loading docks)
        { x: rightTunX0 + 22, startY: 200 },
        { x: 898, startY: 200 },
        // Pair 4: y = 446 (atop central roof armored parapets)
        { x: 1150, startY: 200 }
      ];
    }
    flattenGroundSpan(x0, x1, targetY, feather = 48) {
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
        this.initialHeights[x] = Math.round(import_phaser2.default.Math.Linear(this.initialHeights[x], targetY, t));
      }
    }
    carveGroundDipWithRamps(x0, x1, floorY, rampW) {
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
        this.initialHeights[x] = Math.round(import_phaser2.default.Math.Linear(this.initialHeights[x], floorY, t));
      }
    }
    getTunnelRoofProfileY(tun, x) {
      if (tun.kind === "overpass") {
        const edgeDist = Math.min(x - tun.x0, tun.x1 - x);
        const bevel = edgeDist < 16 ? (16 - edgeDist) * 0.55 : 0;
        return tun.roofTopY + bevel;
      }
      if (tun.kind === "citadel") {
        const nx2 = import_phaser2.default.Math.Clamp((x - tun.x0) / Math.max(1, tun.x1 - tun.x0), 0, 1);
        if (nx2 < 0.05) {
          return Math.round(import_phaser2.default.Math.Linear(tun.ceilingY - 12, tun.roofTopY + 10, nx2 / 0.05));
        }
        if (nx2 > 0.95) {
          return Math.round(import_phaser2.default.Math.Linear(tun.ceilingY - 12, tun.roofTopY + 10, (1 - nx2) / 0.05));
        }
        if (nx2 < 0.28 || nx2 > 0.72) {
          return tun.roofTopY + 10;
        }
        if (nx2 < 0.34) {
          return Math.round(import_phaser2.default.Math.Linear(tun.roofTopY + 10, tun.roofTopY, (nx2 - 0.28) / 0.06));
        }
        if (nx2 > 0.66) {
          return Math.round(import_phaser2.default.Math.Linear(tun.roofTopY + 10, tun.roofTopY, (0.72 - nx2) / 0.06));
        }
        return tun.roofTopY;
      }
      const nx = import_phaser2.default.Math.Clamp((x - tun.x0) / Math.max(1, tun.x1 - tun.x0), 0, 1);
      const dome = Math.sin(nx * Math.PI);
      const shoulder = Math.pow(dome, 0.35);
      return Math.round(import_phaser2.default.Math.Linear(tun.ceilingY - 12, tun.roofTopY, shoulder));
    }
    getTunnelCeilingY(tun, x) {
      const nx = import_phaser2.default.Math.Clamp((x - tun.x0) / Math.max(1, tun.x1 - tun.x0), 0, 1);
      const arch = Math.sin(nx * Math.PI) * tun.archRise;
      return Math.round(tun.ceilingY - arch);
    }
    populateMaskFromLayout() {
      this.mask.fill(0);
      for (let x = 0; x < WORLD_W; x++) {
        const topY = Math.floor(this.initialHeights[x]);
        for (let y = topY; y < BEDROCK_Y; y++) {
          this.mask[y * WORLD_W + x] = 1;
        }
        for (let y = BEDROCK_Y; y < WORLD_H; y++) {
          this.mask[y * WORLD_W + x] = 2;
        }
      }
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
      for (const tw of this.towers) {
        const x0 = Math.max(0, Math.floor(tw.x - tw.width * 0.5));
        const x1 = Math.min(WORLD_W - 1, Math.ceil(tw.x + tw.width * 0.5));
        const topY = Math.max(24, Math.floor(tw.baseY - tw.height));
        const botY = Math.min(BEDROCK_Y - 1, Math.ceil(tw.baseY + 8));
        for (let y = topY; y <= botY; y++) {
          const vNorm = (y - topY) / Math.max(1, tw.height);
          let inset = 0;
          if (tw.style === "smokestack") {
            if (vNorm < 0.08) inset = 0;
            else if (vNorm < 0.65) inset = Math.round((1 - vNorm / 0.65) * 9 + 4);
          } else if (tw.style === "gantry") {
            if (vNorm < 0.14) inset = 0;
            else if (vNorm < 0.52) inset = 9;
            else if (vNorm < 0.6) inset = 1;
            else inset = 5;
          } else if (tw.style === "watchtower") {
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
    createSeededRng(seed) {
      let s = (Math.imul(seed | 0, 1597334677) ^ 2654435769) >>> 0;
      if (s === 0) s = 1831565813;
      return () => {
        s = s + 1831565813 >>> 0;
        let t = Math.imul(s ^ s >>> 15, 1 | s);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }
    buildUndergroundBackdrop(tileSrc, pattern) {
      if (!this.undergroundCanvas) {
        this.undergroundCanvas = document.createElement("canvas");
        this.undergroundCanvas.width = WORLD_W;
        this.undergroundCanvas.height = WORLD_H;
      }
      const uctx = this.undergroundCanvas.getContext("2d");
      const rand = this.createSeededRng(this.seedOffset + 17);
      uctx.fillStyle = "#3d2a1e";
      uctx.fillRect(0, 0, WORLD_W, WORLD_H);
      if (pattern) {
        uctx.save();
        uctx.globalAlpha = 0.48;
        uctx.fillStyle = pattern;
        uctx.fillRect(0, 380, WORLD_W, WORLD_H - 380);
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
      const strataColors = [
        "rgba(92, 56, 36, 0.30)",
        "rgba(44, 31, 24, 0.36)",
        "rgba(108, 69, 41, 0.24)",
        "rgba(50, 44, 42, 0.32)",
        "rgba(32, 23, 18, 0.40)"
      ];
      for (let s = 0; s < 5; s++) {
        const baseY = 540 + s * 78 + (rand() - 0.5) * 26;
        const thick = 48 + rand() * 54;
        const phase = rand() * Math.PI * 2;
        const freq = 28e-4 + rand() * 3e-3;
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
        uctx.fillStyle = p % 2 === 0 ? "rgba(84, 52, 33, 0.22)" : "rgba(26, 18, 14, 0.26)";
        uctx.fill();
        uctx.restore();
      }
      const rockCount = 24;
      for (let i = 0; i < rockCount; i++) {
        const rx = 55 + i / rockCount * (WORLD_W - 110) + (rand() - 0.5) * 68;
        const ry = 736 + rand() * (BEDROCK_Y - 768);
        const rw = 32 + rand() * 54;
        const rh = 18 + rand() * 30;
        const rot = (rand() - 0.5) * 0.55;
        const verts = 6 + Math.floor(rand() * 3);
        const pts = [];
        for (let v = 0; v < verts; v++) {
          const ang = v / verts * Math.PI * 2;
          const radScale = 0.72 + rand() * 0.36;
          pts.push({
            x: Math.cos(ang) * rw * radScale,
            y: Math.sin(ang) * rh * radScale
          });
        }
        uctx.save();
        uctx.translate(rx, ry);
        uctx.rotate(rot);
        uctx.globalAlpha = 0.84;
        uctx.beginPath();
        pts.forEach((pt, idx) => idx === 0 ? uctx.moveTo(pt.x + 2, pt.y + 4) : uctx.lineTo(pt.x + 2, pt.y + 4));
        uctx.closePath();
        uctx.fillStyle = "rgba(14, 10, 8, 0.45)";
        uctx.fill();
        uctx.beginPath();
        pts.forEach((pt, idx) => idx === 0 ? uctx.moveTo(pt.x, pt.y) : uctx.lineTo(pt.x, pt.y));
        uctx.closePath();
        const tone = i % 3;
        uctx.fillStyle = tone === 0 ? "#49413b" : tone === 1 ? "#3e3a38" : "#52453b";
        uctx.fill();
        uctx.save();
        uctx.clip();
        uctx.fillStyle = "rgba(156, 138, 120, 0.19)";
        uctx.beginPath();
        uctx.moveTo(-rw * 1.2, -rh * 1.2);
        uctx.lineTo(rw * 1.2, -rh * 1.2);
        uctx.lineTo(rw * 0.35, -rh * 0.05);
        uctx.lineTo(-rw * 0.8, rh * 0.25);
        uctx.closePath();
        uctx.fill();
        uctx.fillStyle = "rgba(16, 12, 10, 0.30)";
        uctx.beginPath();
        uctx.moveTo(-rw * 1.1, rh * 0.25);
        uctx.lineTo(rw * 1.2, -rh * 0.1);
        uctx.lineTo(rw * 1.2, rh * 1.2);
        uctx.lineTo(-rw * 1.1, rh * 1.2);
        uctx.closePath();
        uctx.fill();
        uctx.strokeStyle = "rgba(22, 17, 14, 0.45)";
        uctx.lineWidth = 1.4;
        uctx.beginPath();
        uctx.moveTo(-rw * 0.35, -rh * 0.18);
        uctx.lineTo(rw * 0.05, rh * 0.08);
        uctx.lineTo(rw * 0.38, -rh * 0.05);
        uctx.stroke();
        uctx.restore();
        uctx.strokeStyle = "rgba(22, 16, 13, 0.52)";
        uctx.lineWidth = 1.8;
        uctx.stroke();
        uctx.restore();
      }
      const pipeCount = 9;
      for (let i = 0; i < pipeCount; i++) {
        const px = 95 + i / pipeCount * (WORLD_W - 190) + (rand() - 0.5) * 65;
        const py = 752 + rand() * (BEDROCK_Y - 782);
        const len = 84 + rand() * 114;
        const diam = 13 + rand() * 10;
        const angle = (rand() - 0.5) * 0.26;
        uctx.save();
        uctx.translate(px, py);
        uctx.rotate(angle);
        uctx.globalAlpha = 0.82;
        uctx.fillStyle = "rgba(12, 9, 7, 0.5)";
        uctx.fillRect(-len * 0.5 - 3, -diam * 0.5 + 3, len + 6, diam + 4);
        const pGrad = uctx.createLinearGradient(0, -diam * 0.5, 0, diam * 0.5);
        if (i % 2 === 0) {
          pGrad.addColorStop(0, "#6e7378");
          pGrad.addColorStop(0.28, "#51565c");
          pGrad.addColorStop(0.75, "#313438");
          pGrad.addColorStop(1, "#1d1e20");
        } else {
          pGrad.addColorStop(0, "#7d5238");
          pGrad.addColorStop(0.28, "#5f3d29");
          pGrad.addColorStop(0.75, "#3a261b");
          pGrad.addColorStop(1, "#201510");
        }
        uctx.fillStyle = pGrad;
        uctx.fillRect(-len * 0.5, -diam * 0.5, len, diam);
        uctx.strokeStyle = "rgba(20, 15, 12, 0.55)";
        uctx.lineWidth = 1.6;
        uctx.strokeRect(-len * 0.5, -diam * 0.5, len, diam);
        for (const fx of [-len * 0.45, 0, len * 0.42]) {
          uctx.fillStyle = "#4a433f";
          uctx.fillRect(fx - 4, -diam * 0.66, 8, diam * 1.32);
          uctx.strokeRect(fx - 4, -diam * 0.66, 8, diam * 1.32);
        }
        uctx.fillStyle = "rgba(46, 31, 22, 0.82)";
        uctx.beginPath();
        uctx.ellipse(-len * 0.46, 0, 16, diam * 0.85, 0, 0, Math.PI * 2);
        uctx.ellipse(len * 0.46, 2, 18, diam * 0.85, 0, 0, Math.PI * 2);
        uctx.fill();
        uctx.restore();
      }
      for (let i = 0; i < 6; i++) {
        const gx = 130 + i / 6 * (WORLD_W - 260) + (rand() - 0.5) * 90;
        const gy = 780 + rand() * (BEDROCK_Y - 815);
        const rad = 20 + rand() * 16;
        uctx.save();
        uctx.translate(gx, gy);
        uctx.rotate(rand() * Math.PI);
        uctx.globalAlpha = 0.72;
        uctx.fillStyle = "rgba(56, 48, 44, 0.75)";
        uctx.strokeStyle = "rgba(20, 15, 12, 0.5)";
        uctx.lineWidth = 1.6;
        const teeth = 10;
        uctx.beginPath();
        for (let t = 0; t < teeth * 2; t++) {
          const a = t / (teeth * 2) * Math.PI * 2;
          const r = t % 2 === 0 ? rad : rad * 0.78;
          if (t === 0) uctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else uctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        uctx.closePath();
        uctx.fill();
        uctx.stroke();
        uctx.beginPath();
        uctx.arc(0, 0, rad * 0.34, 0, Math.PI * 2);
        uctx.fillStyle = "#2d2119";
        uctx.fill();
        uctx.stroke();
        uctx.restore();
      }
      const depthGrad = uctx.createLinearGradient(0, 560, 0, BEDROCK_Y);
      depthGrad.addColorStop(0, "rgba(42, 27, 18, 0.06)");
      depthGrad.addColorStop(0.45, "rgba(22, 15, 11, 0.28)");
      depthGrad.addColorStop(0.8, "rgba(13, 10, 10, 0.54)");
      depthGrad.addColorStop(1, "rgba(7, 6, 7, 0.76)");
      uctx.fillStyle = depthGrad;
      uctx.fillRect(0, 560, WORLD_W, BEDROCK_Y - 560);
      this.undergroundPixels = uctx.getImageData(0, 0, WORLD_W, WORLD_H).data;
      return this.undergroundCanvas;
    }
    renderInitialCanvas() {
      const ctx = this.canvasTex.getContext();
      ctx.clearRect(0, 0, WORLD_W, WORLD_H);
      const tileTex = this.scene.textures.get("terrain-tile");
      const tileSrc = tileTex?.getSourceImage();
      const pattern = tileSrc ? ctx.createPattern(tileSrc, "repeat") : null;
      if (tileSrc && !this.tilePixels) {
        const tw = tileSrc.naturalWidth || tileSrc.width || 0;
        const th = tileSrc.naturalHeight || tileSrc.height || 0;
        if (tw > 0 && th > 0) {
          const tmp = document.createElement("canvas");
          tmp.width = tw;
          tmp.height = th;
          const tctx = tmp.getContext("2d");
          if (tctx) {
            tctx.drawImage(tileSrc, 0, 0, tw, th);
            this.tilePixels = tctx.getImageData(0, 0, tw, th).data;
            this.tileW = tw;
            this.tileH = th;
          }
        }
      }
      const underground = this.buildUndergroundBackdrop(tileSrc, pattern);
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
      ctx.beginPath();
      ctx.moveTo(0, this.initialHeights[0] + 8);
      for (let x = 0; x < WORLD_W; x += 4) {
        ctx.lineTo(x, this.initialHeights[x] + 8);
      }
      ctx.lineWidth = 14;
      ctx.strokeStyle = "rgba(148, 82, 38, 0.58)";
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, this.initialHeights[0] + 2.5);
      for (let x = 0; x < WORLD_W; x += 2) {
        ctx.lineTo(x, this.initialHeights[x] + 2.5);
      }
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = "#e2a45c";
      ctx.stroke();
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(0, this.initialHeights[0]);
      for (let x = 0; x < WORLD_W; x += 2) {
        ctx.lineTo(x, this.initialHeights[x]);
      }
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#1b120d";
      ctx.stroke();
      for (const tun of this.tunnels) {
        this.drawTunnelRoof(ctx, tun, pattern);
      }
      for (const tw of this.towers) {
        this.drawTower(ctx, tw, pattern);
      }
      ctx.fillStyle = "#25292e";
      ctx.fillRect(0, BEDROCK_Y, WORLD_W, WORLD_H - BEDROCK_Y);
      ctx.fillStyle = "#181a1d";
      ctx.fillRect(0, BEDROCK_Y + 16, WORLD_W, WORLD_H - BEDROCK_Y - 16);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, BEDROCK_Y + 5, WORLD_W, 11);
      ctx.clip();
      ctx.fillStyle = "#c47d1b";
      ctx.fillRect(0, BEDROCK_Y + 5, WORLD_W, 11);
      ctx.fillStyle = "#221f1c";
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
      ctx.fillStyle = "#d3dde6";
      ctx.fillRect(0, BEDROCK_Y + 2, WORLD_W, 2.5);
      ctx.fillStyle = "#7e8b98";
      ctx.fillRect(0, BEDROCK_Y + 4.5, WORLD_W, 1.5);
      ctx.fillStyle = "#0e0c0a";
      ctx.fillRect(0, BEDROCK_Y, WORLD_W, 2);
      this.canvasTex.refresh();
    }
    drawTunnelRoof(ctx, tun, pattern) {
      const b = this.barrier;
      const bLeft = Math.floor(b.x - b.width * 0.5) - 1;
      const bRight = Math.ceil(b.x + b.width * 0.5) + 1;
      const spans = tun.x0 < bLeft && tun.x1 > bRight ? [
        { x0: tun.x0, x1: bLeft },
        { x0: bRight, x1: tun.x1 }
      ] : [{ x0: tun.x0, x1: tun.x1 }];
      for (const span of spans) {
        this.drawTunnelRoofSpan(ctx, tun, span.x0, span.x1, pattern);
      }
    }
    drawTunnelRoofSpan(ctx, tun, spanX0, spanX1, pattern) {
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
      if (this.undergroundCanvas && tun.kind !== "overpass") {
        ctx.drawImage(this.undergroundCanvas, 0, 0);
      } else if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(spanX0, tun.roofTopY - 10, spanX1 - spanX0, tun.ceilingY - tun.roofTopY + 30);
      } else {
        ctx.fillStyle = "#3d2c22";
        ctx.fillRect(spanX0, tun.roofTopY - 10, spanX1 - spanX0, tun.ceilingY - tun.roofTopY + 30);
      }
      if (tun.kind === "overpass") {
        ctx.fillStyle = "rgba(42, 37, 34, 0.45)";
        ctx.fillRect(spanX0, tun.roofTopY, spanX1 - spanX0, tun.ceilingY - tun.roofTopY + 10);
        ctx.fillStyle = "rgba(156, 94, 48, 0.55)";
        ctx.fillRect(spanX0, tun.roofTopY, spanX1 - spanX0, 12);
        ctx.beginPath();
        for (let x = spanX0; x <= spanX1; x += 2) {
          const ty = this.getTunnelRoofProfileY(tun, x) + 2.5;
          if (x === spanX0) ctx.moveTo(x, ty);
          else ctx.lineTo(x, ty);
        }
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#bccad6";
        ctx.stroke();
        ctx.strokeStyle = "rgba(20, 15, 12, 0.55)";
        ctx.lineWidth = 2;
        for (let rx = spanX0 + 28; rx < spanX1 - 14; rx += 36) {
          ctx.beginPath();
          ctx.moveTo(rx, tun.roofTopY + 10);
          ctx.lineTo(rx, tun.ceilingY);
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        for (let x = spanX0; x <= spanX1; x += 4) {
          const ty = this.getTunnelRoofProfileY(tun, x) + 8;
          if (x === spanX0) ctx.moveTo(x, ty);
          else ctx.lineTo(x, ty);
        }
        ctx.lineWidth = 14;
        ctx.strokeStyle = tun.kind === "citadel" ? "rgba(92, 96, 102, 0.72)" : "rgba(148, 82, 38, 0.60)";
        ctx.stroke();
        ctx.beginPath();
        for (let x = spanX0; x <= spanX1; x += 2) {
          const ty = this.getTunnelRoofProfileY(tun, x) + 2.5;
          if (x === spanX0) ctx.moveTo(x, ty);
          else ctx.lineTo(x, ty);
        }
        ctx.lineWidth = 3;
        ctx.strokeStyle = tun.kind === "citadel" ? "#b8c5d1" : "#e2a45c";
        ctx.stroke();
      }
      ctx.beginPath();
      for (let x = spanX0; x <= spanX1; x += 4) {
        const by = this.getTunnelCeilingY(tun, x) - 6;
        if (x === spanX0) ctx.moveTo(x, by);
        else ctx.lineTo(x, by);
      }
      ctx.lineWidth = 14;
      ctx.strokeStyle = "rgba(22, 18, 16, 0.88)";
      ctx.stroke();
      ctx.fillStyle = "#8b735b";
      for (let rx = spanX0 + 14; rx < spanX1 - 10; rx += 22) {
        const ry = this.getTunnelCeilingY(tun, rx) - 7;
        ctx.beginPath();
        ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = "#1b120d";
      ctx.stroke();
      ctx.restore();
    }
    drawTower(ctx, tw, pattern) {
      const x0 = Math.floor(tw.x - tw.width * 0.5);
      const x1 = Math.ceil(tw.x + tw.width * 0.5);
      const topY = Math.floor(tw.baseY - tw.height);
      const botY = Math.ceil(tw.baseY + 8);
      const buildPoly = () => {
        ctx.beginPath();
        if (tw.style === "smokestack") {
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
        } else if (tw.style === "gantry") {
          const capH = Math.round(tw.height * 0.14);
          const midTop = topY + Math.round(tw.height * 0.52);
          const midBot = topY + Math.round(tw.height * 0.6);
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
        } else if (tw.style === "watchtower") {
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
      ctx.fillStyle = "#47362b";
      ctx.fillRect(x0, topY, tw.width, tw.height + 10);
      ctx.fillStyle = "rgba(116, 66, 36, 0.28)";
      for (let wy = topY + 18; wy < botY; wy += 44) {
        ctx.fillRect(x0, wy, tw.width, 16);
      }
      const sideGrad = ctx.createLinearGradient(x0, 0, x1, 0);
      sideGrad.addColorStop(0, "rgba(175, 118, 72, 0.34)");
      sideGrad.addColorStop(0.25, "rgba(65, 52, 44, 0.35)");
      sideGrad.addColorStop(0.8, "rgba(35, 28, 24, 0.48)");
      sideGrad.addColorStop(1, "rgba(16, 12, 10, 0.72)");
      ctx.fillStyle = sideGrad;
      ctx.fillRect(x0, topY, tw.width, tw.height + 10);
      ctx.strokeStyle = "rgba(20, 14, 11, 0.65)";
      ctx.lineWidth = 2;
      for (let py = topY + 34; py < botY - 8; py += 38) {
        ctx.beginPath();
        ctx.moveTo(x0, py);
        ctx.lineTo(x1, py);
        ctx.stroke();
        if (tw.style === "gantry" && py + 38 < botY) {
          ctx.strokeStyle = "rgba(22, 17, 14, 0.55)";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(x0 + 10, py + 2);
          ctx.lineTo(x1 - 10, py + 36);
          ctx.moveTo(x1 - 10, py + 2);
          ctx.lineTo(x0 + 10, py + 36);
          ctx.stroke();
          ctx.strokeStyle = "rgba(20, 14, 11, 0.65)";
          ctx.lineWidth = 2;
        }
        ctx.fillStyle = "rgba(168, 134, 102, 0.65)";
        for (let rx = x0 + 10; rx <= x1 - 10; rx += 14) {
          ctx.beginPath();
          ctx.arc(rx, py + 6, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = "rgba(25, 20, 17, 0.45)";
      ctx.fillRect(tw.x - 4, topY + 14, 8, tw.height - 16);
      if (tw.style !== "bunker") {
        const bands = tw.style === "gantry" ? [0.11, 0.54] : [0.14];
        for (const bFrac of bands) {
          const bandY = topY + Math.round(tw.height * bFrac);
          ctx.fillStyle = "#b97722";
          ctx.fillRect(x0, bandY, tw.width, 9);
          ctx.fillStyle = "#241c17";
          for (let hx = x0 - 12; hx < x1 + 12; hx += 16) {
            ctx.beginPath();
            ctx.moveTo(hx, bandY + 9);
            ctx.lineTo(hx + 7, bandY);
            ctx.lineTo(hx + 12, bandY);
            ctx.lineTo(hx + 5, bandY + 9);
            ctx.closePath();
            ctx.fill();
          }
        }
      }
      ctx.fillStyle = "rgba(164, 96, 48, 0.65)";
      ctx.fillRect(x0, topY, tw.width, 7);
      ctx.restore();
      buildPoly();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "#1b120d";
      ctx.stroke();
      ctx.restore();
    }
    renderTunnelBackdrop() {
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
        g.fillStyle(2169108, 0.62);
        g.fillRect(x0 + 8, topY, x1 - x0 - 16, botY - topY);
        const span = tun.x1 - tun.x0;
        const pillarCount = span > 260 ? 4 : 2;
        for (let i = 0; i < pillarCount; i++) {
          const px = pillarCount === 2 ? i === 0 ? tun.x0 + 16 : tun.x1 - 28 : tun.x0 + 20 + i * (span - 52) / (pillarCount - 1);
          g.fillStyle(2958109, 0.85);
          g.fillRect(px, topY, 12, botY - topY);
          g.lineStyle(2, 1446158, 0.85);
          g.strokeRect(px, topY, 12, botY - topY);
          g.lineStyle(4, 3681059, 0.85);
          g.beginPath();
          g.moveTo(px + 6, topY + 28);
          g.lineTo(px + (i === 0 ? 28 : -16), topY + 4);
          g.strokePath();
        }
      }
    }
    getMaterialAt(x, y) {
      const ix = Math.round(x);
      const iy = Math.round(y);
      if (ix < 0 || ix >= WORLD_W || iy < 0) return 0;
      if (iy >= WORLD_H) return 2;
      return this.mask[iy * WORLD_W + ix];
    }
    isSolid(x, y) {
      return this.getMaterialAt(x, y) !== 0;
    }
    getBarrierIntegrityPct(segments = []) {
      if (segments.length === 0) return 0;
      const totalMax = segments.reduce((acc, s) => acc + s.maxHp, 0);
      if (totalMax <= 0) return 0;
      const totalHp = segments.reduce((acc, s) => acc + Math.max(0, s.hp), 0);
      return Math.round(import_phaser2.default.Math.Clamp(totalHp / totalMax * 100, 0, 100));
    }
    getArmoredIntegrityPct(blocks = []) {
      if (this.armoredBlocks.length === 0) return 100;
      if (blocks.length === 0) return 0;
      const totalMax = this.armoredBlocks.length * 95;
      const totalHp = blocks.reduce((acc, b) => acc + Math.max(0, b.hp), 0);
      return Math.round(import_phaser2.default.Math.Clamp(totalHp / totalMax * 100, 0, 100));
    }
    isBarrierBreached(segments = []) {
      if (!this.barrier) return false;
      const expectedLevels = this.barrier.levels ?? 4;
      const aliveLevels = segments.filter((s) => s.hp > 0).length;
      return aliveLevels < expectedLevels;
    }
    getInitialHeight(x) {
      const ix = import_phaser2.default.Math.Clamp(Math.round(x), 0, WORLD_W - 1);
      return this.initialHeights[ix];
    }
    /**
     * Finds the highest solid surface at or below `fromY` (scanning downward from `fromY`).
     */
    findSurfaceBelow(x, fromY) {
      const ix = import_phaser2.default.Math.Clamp(Math.round(x), 0, WORLD_W - 1);
      const startY = import_phaser2.default.Math.Clamp(Math.floor(fromY), 0, WORLD_H - 1);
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
    sampleWalkableColumn(colX, footY, maxClimbUp) {
      const scanStart = Math.max(0, Math.floor(footY - maxClimbUp));
      let y = scanStart;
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
          return null;
        }
      }
      for (; y < WORLD_H; y++) {
        if (this.mask[y * WORLD_W + colX] !== 0) {
          return y;
        }
      }
      return BEDROCK_Y;
    }
    medianOrMin(vals) {
      if (vals.length === 0) return null;
      if (vals.length === 1) return vals[0];
      const sorted = [...vals].sort((a, b) => a - b);
      if (sorted.length === 2) return Math.min(sorted[0], sorted[1]);
      return sorted[Math.floor(sorted.length / 2)];
    }
    /**
     * Queries ground support across a horizontal tread span centered at `centerX`,
     * using 7-point multi-probe sampling so 1px jagged lips don't pop the tank
     * and treads pitch smoothly into and out of craters.
     * Returns `{ supported, groundY, slopeAngle }`.
     */
    querySupport(centerX, footY, halfSpan, maxClimbUp = 38) {
      const offsets = [-0.72, -0.48, -0.24, 0, 0.24, 0.48, 0.72];
      const samples = new Array(offsets.length);
      const valid = [];
      for (let i = 0; i < offsets.length; i++) {
        const colX = import_phaser2.default.Math.Clamp(Math.round(centerX + halfSpan * offsets[i]), 0, WORLD_W - 1);
        const y = this.sampleWalkableColumn(colX, footY, maxClimbUp);
        samples[i] = y;
        if (y !== null) valid.push(y);
      }
      const midX = import_phaser2.default.Math.Clamp(Math.round(centerX), 0, WORLD_W - 1);
      if (valid.length === 0) {
        const fallbackY = this.findSurfaceBelow(midX, footY);
        return {
          supported: fallbackY <= footY + 4,
          groundY: fallbackY,
          slopeAngle: 0
        };
      }
      const leftVals = [];
      for (let i = 0; i <= 2; i++) {
        if (samples[i] !== null) leftVals.push(samples[i]);
      }
      const midVals = [];
      for (let i = 2; i <= 4; i++) {
        if (samples[i] !== null) midVals.push(samples[i]);
      }
      const rightVals = [];
      for (let i = 4; i <= 6; i++) {
        if (samples[i] !== null) rightVals.push(samples[i]);
      }
      const leftY = this.medianOrMin(leftVals);
      const midY = this.medianOrMin(midVals);
      const rightY = this.medianOrMin(rightVals);
      let supportY;
      if (leftY !== null && rightY !== null) {
        const chordY = (leftY + rightY) * 0.5;
        supportY = midY !== null ? Math.min(chordY, midY + 2) : chordY;
      } else {
        supportY = Math.min(...valid);
      }
      const supported = supportY <= footY + 4;
      let slopeAngle = 0;
      const spanDist = Math.max(1, halfSpan * 0.96);
      if (leftY !== null && rightY !== null) {
        slopeAngle = Math.atan2(rightY - leftY, spanDist);
      } else if (leftY !== null && midY !== null) {
        slopeAngle = Math.atan2(midY - leftY, spanDist * 0.5);
      } else if (midY !== null && rightY !== null) {
        slopeAngle = Math.atan2(rightY - midY, spanDist * 0.5);
      }
      slopeAngle = import_phaser2.default.Math.Clamp(slopeAngle, -0.54, 0.54);
      return { supported, groundY: supportY, slopeAngle };
    }
    /**
     * Checks whether a tank at `footY` moving horizontally toward `nextX` in direction `moveDir`
     * can step up any crater slope and has enough vertical headroom to fit through tunnels/archways.
     */
    canTankMove(nextX, moveDir, footY, maxStepPx = 28) {
      const centerCol = import_phaser2.default.Math.Clamp(Math.round(nextX), 8, WORLD_W - 9);
      const innerCol = import_phaser2.default.Math.Clamp(Math.round(nextX + moveDir * 13), 8, WORLD_W - 9);
      const outerCol = import_phaser2.default.Math.Clamp(Math.round(nextX + moveDir * 24), 8, WORLD_W - 9);
      const gyCenter = this.sampleWalkableColumn(centerCol, footY, maxStepPx);
      if (gyCenter === null || footY - gyCenter > maxStepPx) {
        return false;
      }
      const gyInner = this.sampleWalkableColumn(innerCol, footY, maxStepPx + 18);
      if (gyInner === null) {
        return false;
      }
      if (gyCenter - gyInner > 26) {
        return false;
      }
      const gyOuter = this.sampleWalkableColumn(outerCol, footY, maxStepPx + 34);
      if (gyOuter === null) {
        return false;
      }
      if (gyCenter - gyOuter > 46) {
        return false;
      }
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
          return false;
        }
      }
      return true;
    }
    carveCrater(cx, cy, radius, shellType = "he") {
      const isAcid = shellType === "acid";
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
      const oldMask = new Uint8Array(boxW * boxH);
      for (let ly = 0; ly < boxH; ly++) {
        const rowOff = (y0 + ly) * WORLD_W + x0;
        oldMask.set(this.mask.subarray(rowOff, rowOff + boxW), ly * boxW);
      }
      const phase = (cx * 0.13 + cy * 0.07) % (Math.PI * 2);
      const smoothRadius = (angle) => radius + Math.sin(angle * 3 + phase) * 1.4 + Math.cos(angle * 5 - phase) * 0.8;
      let touchedArmored = false;
      let carvedArmored = 0;
      let carvedNormal = 0;
      for (let y = y0; y <= y1; y++) {
        const dy = y - cy;
        for (let x = x0; x <= x1; x++) {
          const dx = x - cx;
          const distSq = dx * dx + dy * dy;
          const mat = this.mask[y * WORLD_W + x];
          if (mat === 0 || mat === 2) continue;
          if (isAcid) {
            if (mat === 1) {
              const ang2 = Math.atan2(dy, dx);
              const jitter = 1 + Math.sin(ang2 * 4 + phase) * 0.07 + Math.cos(ang2 * 7 - phase) * 0.04;
              const flare = dy < 0 ? Math.min(radius * 0.25, -dy * 0.24) : 0;
              const acidRx = (Math.max(12, radius) + flare) * jitter;
              const acidRy = Math.max(8, radius * 0.65) * jitter;
              if (dx * dx / (acidRx * acidRx) + dy * dy / (acidRy * acidRy) <= 1) {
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
            const armorR = effR * (shellType === "ap" ? 0.85 : 0.36);
            if (distSq <= armorR * armorR) {
              this.mask[y * WORLD_W + x] = 0;
              carvedArmored++;
            }
          } else if (mat === 1 && dy < 0) {
            const flare = Math.min(radius * 0.35, -dy * 0.32);
            const rx = effR + flare;
            if (dx * dx / (rx * rx) + dy * dy / (effR * effR) <= 1) {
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
      if (carvedNormal > 0 && boxW >= 6 && boxH >= 6) {
        let bufA = new Uint8Array(boxW * boxH);
        let bufB = new Uint8Array(boxW * boxH);
        for (let ly = 0; ly < boxH; ly++) {
          const rowOff = (y0 + ly) * WORLD_W + x0;
          bufA.set(this.mask.subarray(rowOff, rowOff + boxW), ly * boxW);
        }
        bufB.set(bufA);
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
                    if (v === 1 && Math.abs(ox) <= 1 && Math.abs(oy) <= 1) {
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
        const surfY = new Float32Array(boxW);
        const origSurfY = new Float32Array(boxW);
        const locked = new Uint8Array(boxW);
        for (let lx = 0; lx < boxW; lx++) {
          const gx = x0 + lx;
          if (lx <= 1 || lx >= boxW - 2) {
            locked[lx] = 1;
          }
          if (y0 > 0 && this.mask[(y0 - 1) * WORLD_W + gx] !== 0) {
            locked[lx] = 1;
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
        const smoothBuf = new Float32Array(surfY);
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
          surfY.set(smoothBuf);
        }
        for (let lx = 2; lx < boxW - 2; lx++) {
          if (locked[lx]) continue;
          const gx = x0 + lx;
          const origY = Math.round(origSurfY[lx]);
          const newY = import_phaser2.default.Math.Clamp(Math.round(surfY[lx]), y0, y1 + 1);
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
      const ctx = this.canvasTex.getContext();
      const img = ctx.getImageData(x0, y0, boxW, boxH);
      const data = img.data;
      const MAX_CHAMFER = 24;
      const airDist = new Uint8Array(boxW * boxH);
      const carvedDist = new Uint8Array(boxW * boxH);
      airDist.fill(MAX_CHAMFER);
      carvedDist.fill(MAX_CHAMFER);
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
          const p = idx * 4;
          const mat = this.mask[rowMask + lx];
          if (mat === 0) {
            data[p + 3] = 0;
            continue;
          }
          const gx = x0 + lx;
          if (data[p + 3] === 0) {
            const [ur, ug, ub] = this.sampleUndergroundRgb(gx, gy);
            data[p] = ur;
            data[p + 1] = ug;
            data[p + 2] = ub;
            data[p + 3] = 255;
          }
          if (isAcid) {
            const distToImpact = Math.hypot(gx - cx, gy - cy);
            if (distToImpact <= stainR) {
              const ad = airDist[idx];
              if (ad <= 18) {
                const falloff = import_phaser2.default.Math.Clamp(1 - distToImpact / stainR, 0, 1);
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
                const hr = shellType === "ap" ? 140 : 206;
                const hg = shellType === "ap" ? 210 : 218;
                const hb = shellType === "ap" ? 240 : 230;
                data[p] = Math.round(data[p] * 0.35 + hr * 0.65);
                data[p + 1] = Math.round(data[p + 1] * 0.35 + hg * 0.65);
                data[p + 2] = Math.round(data[p + 2] * 0.35 + hb * 0.65);
              } else if (ad <= 4) {
                data[p] = Math.min(255, Math.round(data[p] * 0.55 + (shellType === "ap" ? 28 : 65)));
                data[p + 1] = Math.min(255, Math.round(data[p + 1] * 0.52 + (shellType === "ap" ? 68 : 26)));
                data[p + 2] = Math.min(255, Math.round(data[p + 2] * 0.5 + (shellType === "ap" ? 95 : 8)));
              } else if (cd <= 12) {
                data[p] = Math.round(data[p] * 0.72 + 22 * 0.28);
                data[p + 1] = Math.round(data[p + 1] * 0.72 + 18 * 0.28);
                data[p + 2] = Math.round(data[p + 2] * 0.72 + 16 * 0.28);
              }
            } else {
              if (ad <= 2) {
                data[p] = Math.round(data[p] * 0.16 + 27 * 0.84);
                data[p + 1] = Math.round(data[p + 1] * 0.16 + 18 * 0.84);
                data[p + 2] = Math.round(data[p + 2] * 0.16 + 13 * 0.84);
              } else if (ad <= 6 && topFacing) {
                const hr = mat === 3 ? 230 : 228;
                const hg = mat === 3 ? 184 : 162;
                const hb = mat === 3 ? 112 : 90;
                data[p] = Math.round(data[p] * 0.28 + hr * 0.72);
                data[p + 1] = Math.round(data[p + 1] * 0.28 + hg * 0.72);
                data[p + 2] = Math.round(data[p + 2] * 0.28 + hb * 0.72);
              } else if (ad <= 8) {
                data[p] = Math.round(data[p] * 0.58 + 118 * 0.42);
                data[p + 1] = Math.round(data[p + 1] * 0.58 + 46 * 0.42);
                data[p + 2] = Math.round(data[p + 2] * 0.58 + 18 * 0.42);
              } else if (ad <= 18) {
                const t = (1 - (ad - 8) / 10) * 0.34;
                data[p] = Math.round(data[p] * (1 - t) + 22 * t);
                data[p + 1] = Math.round(data[p + 1] * (1 - t) + 14 * t);
                data[p + 2] = Math.round(data[p + 2] * (1 - t) + 10 * t);
              }
            }
          }
        }
      }
      ctx.putImageData(img, x0, y0);
      this.canvasTex.refresh();
      return { touchedArmored, carvedArmored, carvedNormal };
    }
    /**
     * Actively smooths and flattens terrain edges, crater rims, and small faults
     * starting at the tank's leading edge (under and just ahead of the treads in `moveDir`),
     * while preserving tall walls/towers, barriers, armored blocks, and tunnel ceilings.
     */
    smoothTerrainUnderTreads(centerX, footY, halfSpan = 44, moveDir = 0) {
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
      const surfY = new Float32Array(boxW);
      const origY = new Int32Array(boxW);
      const hasSurf = new Uint8Array(boxW);
      const locked = new Uint8Array(boxW);
      const maxDelta = new Float32Array(boxW);
      const probeY = import_phaser2.default.Math.Clamp(Math.round(footY - 4), 0, BEDROCK_Y - 1);
      const climbMinY = Math.max(0, Math.floor(footY - maxClimbUp));
      const dropMaxY = Math.min(BEDROCK_Y - 1, Math.ceil(footY + maxDropDown));
      for (let lx = 0; lx < boxW; lx++) {
        const gx = x0 + lx;
        if (lx < 4 || lx >= boxW - 4) {
          locked[lx] = 1;
        }
        let colY = null;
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
            maxDelta[lx] = import_phaser2.default.Math.Linear(3, 28, (d + 12) / 18);
          } else if (d > halfSpan + 32) {
            const t = import_phaser2.default.Math.Clamp(1 - (d - (halfSpan + 32)) / 12, 0, 1);
            maxDelta[lx] = Math.max(2, 28 * t);
          } else {
            maxDelta[lx] = 3;
          }
        } else {
          maxDelta[lx] = 6;
        }
      }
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
      const MAX_SLOPE = 0.64;
      const smoothBuf = new Float32Array(surfY);
      for (let iter = 0; iter < 28; iter++) {
        for (let lx = 4; lx < boxW - 5; lx++) {
          if (locked[lx] || locked[lx + 1]) continue;
          if (moveDir !== 0) {
            const d0 = (x0 + lx - centerX) * moveDir;
            if (d0 < -10) continue;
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
            surfY[lx] = import_phaser2.default.Math.Clamp(surfY[lx], origY[lx] - maxDelta[lx], origY[lx] + maxDelta[lx]);
            surfY[lx + 1] = import_phaser2.default.Math.Clamp(
              surfY[lx + 1],
              origY[lx + 1] - maxDelta[lx + 1],
              origY[lx + 1] + maxDelta[lx + 1]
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
            smoothBuf[lx] = import_phaser2.default.Math.Clamp(avg, origY[lx] - maxDelta[lx], origY[lx] + maxDelta[lx]);
          }
          surfY.set(smoothBuf);
        }
      }
      for (let pass = 0; pass < 3; pass++) {
        for (let lx = 4; lx < boxW - 4; lx++) {
          if (locked[lx] || locked[lx - 1] || locked[lx + 1]) {
            smoothBuf[lx] = surfY[lx];
            continue;
          }
          const avg = surfY[lx - 1] * 0.25 + surfY[lx] * 0.5 + surfY[lx + 1] * 0.25;
          smoothBuf[lx] = import_phaser2.default.Math.Clamp(avg, origY[lx] - maxDelta[lx], origY[lx] + maxDelta[lx]);
        }
        surfY.set(smoothBuf);
      }
      const colChanged = new Uint8Array(boxW);
      const colMinY = new Int32Array(boxW);
      const colMaxY = new Int32Array(boxW);
      colMinY.fill(y1);
      colMaxY.fill(y0);
      let anyChanged = false;
      for (let lx = 4; lx < boxW - 4; lx++) {
        if (locked[lx] || !hasSurf[lx]) continue;
        const gx = x0 + lx;
        const oldS = origY[lx];
        const newS = import_phaser2.default.Math.Clamp(Math.round(surfY[lx]), y0 + 2, y1 - 2);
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
        if (colChanged[lx]) {
          let pocketEnd = newS + 1;
          while (pocketEnd <= Math.min(y1 - 1, newS + 10) && this.mask[pocketEnd * WORLD_W + gx] === 0) {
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
      const refreshCol = new Uint8Array(boxW);
      const refreshMinY = new Int32Array(boxW);
      const refreshMaxY = new Int32Array(boxW);
      refreshMinY.fill(y1);
      refreshMaxY.fill(y0);
      for (let lx = 0; lx < boxW; lx++) {
        if (!colChanged[lx]) continue;
        for (let ox = Math.max(0, lx - 4); ox <= Math.min(boxW - 1, lx + 4); ox++) {
          refreshCol[ox] = 1;
          refreshMinY[ox] = Math.min(refreshMinY[ox], colMinY[lx]);
          refreshMaxY[ox] = Math.max(refreshMaxY[ox], colMaxY[lx]);
        }
      }
      const ctx = this.canvasTex.getContext();
      const img = ctx.getImageData(x0, y0, boxW, boxH);
      const data = img.data;
      const MAX_CHAMFER = 24;
      const airDist = new Uint8Array(boxW * boxH);
      airDist.fill(MAX_CHAMFER);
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
          const p = idx * 4;
          const mat = this.mask[rowMask + lx];
          if (mat === 0) {
            data[p + 3] = 0;
            continue;
          }
          if (mat !== 1) continue;
          const ad = airDist[idx];
          const wasTransparent = data[p + 3] === 0;
          const inBand = refreshCol[lx] && (ad <= 10 || gy >= refreshMinY[lx] && gy <= refreshMaxY[lx]);
          if (wasTransparent || inBand) {
            const gx = x0 + lx;
            const [ur, ug, ub] = this.sampleUndergroundRgb(gx, gy);
            data[p] = ur;
            data[p + 1] = ug;
            data[p + 2] = ub;
            data[p + 3] = 255;
            if (ad <= 2) {
              data[p] = Math.round(data[p] * 0.16 + 27 * 0.84);
              data[p + 1] = Math.round(data[p + 1] * 0.16 + 18 * 0.84);
              data[p + 2] = Math.round(data[p + 2] * 0.16 + 13 * 0.84);
            } else if (ad <= 6 && this.isTopFacingSurface(gx, gy)) {
              data[p] = Math.round(data[p] * 0.25 + 226 * 0.75);
              data[p + 1] = Math.round(data[p + 1] * 0.25 + 164 * 0.75);
              data[p + 2] = Math.round(data[p + 2] * 0.25 + 92 * 0.75);
            } else if (ad <= 10) {
              data[p] = Math.round(data[p] * 0.76 + 148 * 0.24);
              data[p + 1] = Math.round(data[p + 1] * 0.76 + 82 * 0.24);
              data[p + 2] = Math.round(data[p + 2] * 0.76 + 38 * 0.24);
            }
          }
        }
      }
      ctx.putImageData(img, x0, y0);
      this.canvasTex.refresh();
      return true;
    }
    sampleUndergroundRgb(gx, gy) {
      if (this.undergroundPixels && gx >= 0 && gx < WORLD_W && gy >= 0 && gy < WORLD_H) {
        const p = (gy * WORLD_W + gx) * 4;
        return [this.undergroundPixels[p], this.undergroundPixels[p + 1], this.undergroundPixels[p + 2]];
      }
      let r = 58;
      let g = 41;
      let b = 31;
      if (this.tilePixels && this.tileW > 0 && this.tileH > 0) {
        const tx = (gx % this.tileW + this.tileW) % this.tileW;
        const ty = (gy % this.tileH + this.tileH) % this.tileH;
        const tp = (ty * this.tileW + tx) * 4;
        r = this.tilePixels[tp];
        g = this.tilePixels[tp + 1];
        b = this.tilePixels[tp + 2];
      }
      const depthT = import_phaser2.default.Math.Clamp((gy - 560) / Math.max(1, BEDROCK_Y - 560), 0, 1);
      const shade = 1 - depthT * 0.58;
      return [Math.round(r * shade), Math.round(g * shade), Math.round(b * shade)];
    }
    isTopFacingSurface(gx, gy) {
      for (let dy = 1; dy <= 4; dy++) {
        const sy = gy - dy;
        if (sy < 0) return true;
        if (this.mask[sy * WORLD_W + gx] === 0) return true;
      }
      return false;
    }
    propagateChamferDist(distArr, boxW, boxH) {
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
    carveBoreSegment(x0, y0, x1, y1, radius, refreshCanvas = true) {
      const minX = Math.max(0, Math.floor(Math.min(x0, x1) - radius - 3));
      const maxX = Math.min(WORLD_W - 1, Math.ceil(Math.max(x0, x1) + radius + 3));
      const minY = Math.max(0, Math.floor(Math.min(y0, y1) - radius - 3));
      const maxY = Math.min(BEDROCK_Y - 1, Math.ceil(Math.max(y0, y1) + radius + 3));
      const segDx = x1 - x0;
      const segDy = y1 - y0;
      const segLenSq = Math.max(1e-4, segDx * segDx + segDy * segDy);
      const rSq = radius * radius;
      let carvedCount = 0;
      let hitBarrier = false;
      let hitArmored = false;
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const idx = y * WORLD_W + x;
          const mat = this.mask[idx];
          if (mat === 0 || mat === 2) continue;
          const t = import_phaser2.default.Math.Clamp(((x - x0) * segDx + (y - y0) * segDy) / segLenSq, 0, 1);
          const cx = x0 + segDx * t;
          const cy = y0 + segDy * t;
          const dx = x - cx;
          const dy = y - cy;
          if (dx * dx + dy * dy <= rSq) {
            if (mat === 3) hitBarrier = true;
            if (mat === 4) hitArmored = true;
            this.mask[idx] = 0;
            carvedCount++;
          }
        }
      }
      if (carvedCount > 0) {
        const ctx = this.canvasTex.getContext();
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, WORLD_W, BEDROCK_Y);
        ctx.clip();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.globalCompositeOperation = "source-atop";
        ctx.strokeStyle = "rgba(18, 12, 9, 0.72)";
        ctx.lineWidth = (radius + 6) * 2;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        ctx.strokeStyle = "rgba(72, 196, 240, 0.45)";
        ctx.lineWidth = (radius + 2.5) * 2;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        ctx.globalCompositeOperation = "destination-out";
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = radius * 2;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        ctx.restore();
        if (refreshCanvas) {
          this.canvasTex.refresh();
        }
      }
      return { carvedCount, hitBarrier, hitArmored };
    }
    /**
     * Samples ground support beneath a wide rectangular container/support using median of 3 probes
     * so blasting out most of the ground under it causes it to drop into the crater.
     */
    queryContainerGroundSupport(centerX, footY, width) {
      const xL = import_phaser2.default.Math.Clamp(Math.round(centerX - width * 0.34), 0, WORLD_W - 1);
      const xM = import_phaser2.default.Math.Clamp(Math.round(centerX), 0, WORLD_W - 1);
      const xR = import_phaser2.default.Math.Clamp(Math.round(centerX + width * 0.34), 0, WORLD_W - 1);
      const yL = this.sampleWalkableColumn(xL, footY, 6) ?? this.findSurfaceBelow(xL, footY);
      const yM = this.sampleWalkableColumn(xM, footY, 6) ?? this.findSurfaceBelow(xM, footY);
      const yR = this.sampleWalkableColumn(xR, footY, 6) ?? this.findSurfaceBelow(xR, footY);
      const sorted = [yL, yM, yR].sort((a, b) => a - b);
      const groundY = sorted[1];
      return {
        supported: groundY <= footY + 3.5,
        groundY
      };
    }
    /**
     * Evaluates candidate firing arcs from (shooterX, shooterY) to (targetX, targetY)
     * accounting for weapon ballistics, wind, terrain, center barrier segments, armored blocks, barrels, containers, and supports.
     */
    evaluateAiShot(shooterX, shooterY, targetX, targetY, barrels, containers, assumedWindAccel, candidateAngles, avoidObstacles, shellType = "he", supports = [], armoredBlocks = [], barrierSegments = []) {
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
      for (const deg of candidateAngles) {
        const rad = import_phaser2.default.Math.DegToRad(deg);
        const startX = shooterX + dir * Math.cos(rad) * muzzleDist;
        const startY = shooterY - 26 - Math.sin(rad) * muzzleDist;
        const relX = dir * (targetX - startX);
        const relY = targetY - 18 - startY;
        if (relX <= 12) continue;
        const tanT = Math.tan(rad);
        const wAlong = dir * wEff;
        const denomT = 0.5 * (gEff + wAlong * tanT);
        const numT = relX * tanT + relY;
        if (denomT <= 8 || numT <= 8) continue;
        const tEst = Math.sqrt(numT / denomT);
        const cosT = Math.cos(rad);
        const v = (relX - 0.5 * wAlong * tEst * tEst) / (cosT * tEst);
        if (!Number.isFinite(v) || v < minV || v > maxV) continue;
        let sx = startX;
        let sy = startY;
        let vx = dir * v * Math.cos(rad);
        let vy = -v * Math.sin(rad);
        const stepDt = 0.016;
        const subSteps = 3;
        const subDt = stepDt / subSteps;
        let hitDist = 9999;
        let impactDist = 9999;
        let blockedEarly = false;
        let piercedBarrier = false;
        let piercedArmor = false;
        let containersHit = 0;
        let supportsHit = 0;
        let barrelsHit = 0;
        let penLeft = weapon.penetrationBudget;
        const piercedC = /* @__PURE__ */ new Set();
        const piercedS = /* @__PURE__ */ new Set();
        const piercedA = /* @__PURE__ */ new Set();
        const piercedB = /* @__PURE__ */ new Set();
        let didSplit = false;
        for (let t = 0; t < 6.5; t += stepDt) {
          if (shellType === "scatter" && !didSplit && (t >= 0.24 && vy >= 35 || t >= 0.62)) {
            didSplit = true;
            const baseAng = Math.atan2(vy, vx);
            const baseSpd = Math.hypot(vx, vy);
            let minBombDist = 9999;
            let bombSplashHits = 0;
            const hitContainerIds = /* @__PURE__ */ new Set();
            const hitSupportIds = /* @__PURE__ */ new Set();
            for (let bIdx = -2; bIdx <= 2; bIdx++) {
              const bAng = baseAng + bIdx * 0.105;
              const bSpd = baseSpd * (0.92 + (2 - Math.abs(bIdx)) * 0.04);
              let bx = sx;
              let by = sy;
              let bvx = Math.cos(bAng) * bSpd;
              let bvy = Math.sin(bAng) * bSpd;
              let bClosest = 9999;
              for (let bt = 0; bt < 3.5; bt += 0.025) {
                bvx += wEff * 0.025;
                bvy += gEff * 0.025;
                bx += bvx * 0.025;
                by += bvy * 0.025;
                const d = Math.hypot(bx - targetX, by - (targetY - 20));
                if (d < bClosest) bClosest = d;
                if (bx < 0 || bx > WORLD_W || by > WORLD_H) break;
                let stopped = false;
                for (const c of containers) {
                  if (c.hp <= 0) continue;
                  if (Math.abs(bx - c.x) <= c.width * 0.5 && by >= c.y - c.height && by <= c.y) {
                    hitContainerIds.add(c.id);
                    stopped = true;
                    break;
                  }
                }
                if (!stopped) {
                  for (const sup of supports) {
                    if (sup.hp <= 0) continue;
                    if (Math.abs(bx - sup.x) <= sup.width * 0.5 && by >= sup.y - sup.height && by <= sup.y) {
                      hitSupportIds.add(sup.id);
                      stopped = true;
                      break;
                    }
                  }
                }
                if (!stopped) {
                  for (const ab of armoredBlocks) {
                    if (ab.hp <= 0) continue;
                    if (Math.abs(bx - ab.x) <= ab.width * 0.5 && by >= ab.y - ab.height && by <= ab.y) {
                      stopped = true;
                      break;
                    }
                  }
                }
                if (!stopped) {
                  for (const seg of barrierSegments) {
                    if (seg.hp <= 0) continue;
                    if (Math.abs(bx - seg.x) <= seg.width * 0.5 && by >= seg.y - seg.height && by <= seg.y) {
                      stopped = true;
                      break;
                    }
                  }
                }
                if (!stopped && by >= 0 && this.isSolid(bx, by)) {
                  stopped = true;
                }
                if (stopped) {
                  if (Math.hypot(bx - targetX, by - (targetY - 20)) <= 48) {
                    bombSplashHits++;
                  }
                  break;
                }
              }
              if (bClosest < minBombDist) minBombDist = bClosest;
            }
            hitDist = minBombDist;
            impactDist = minBombDist;
            containersHit = hitContainerIds.size;
            supportsHit = hitSupportIds.size;
            if (bombSplashHits === 0 && minBombDist > 75) {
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
            const distToTarget = Math.hypot(sx - targetX, sy - (targetY - 20));
            if (distToTarget < hitDist) hitDist = distToTarget;
            if (avoidObstacles) {
              for (const b of barrels) {
                if (Math.abs(sx - b.x) < b.width * 0.52 && Math.abs(sy - (b.y - b.height * 0.5)) < b.height * 0.52) {
                  barrelsHit++;
                  impactDist = distToTarget;
                  if (shellType !== "acid" || distToTarget > weapon.splashMaxRange) {
                    blockedEarly = true;
                  }
                  terminated = true;
                  break;
                }
              }
              if (terminated) break;
              for (const c of containers) {
                if (c.hp <= 0) continue;
                if (Math.abs(sx - c.x) <= c.width * 0.5 && sy >= c.y - c.height && sy <= c.y) {
                  if (shellType === "ap" && penLeft > 0) {
                    if (!piercedC.has(c.id)) {
                      piercedC.add(c.id);
                      containersHit++;
                      penLeft -= 40;
                      vx *= 0.88;
                      vy *= 0.88;
                    }
                    if (penLeft <= 0) {
                      impactDist = distToTarget;
                      blockedEarly = true;
                      terminated = true;
                      break;
                    }
                  } else {
                    containersHit++;
                    impactDist = distToTarget;
                    if (shellType !== "acid" || distToTarget > weapon.splashMaxRange * 0.9) {
                      blockedEarly = true;
                    }
                    terminated = true;
                    break;
                  }
                }
              }
              if (terminated) break;
              for (const sup of supports) {
                if (sup.hp <= 0) continue;
                if (Math.abs(sx - sup.x) <= sup.width * 0.5 && sy >= sup.y - sup.height && sy <= sup.y) {
                  if (shellType === "ap" && penLeft > 0) {
                    if (!piercedS.has(sup.id)) {
                      piercedS.add(sup.id);
                      supportsHit++;
                      penLeft -= 28;
                      vx *= 0.92;
                      vy *= 0.92;
                    }
                    if (penLeft <= 0) {
                      impactDist = distToTarget;
                      blockedEarly = true;
                      terminated = true;
                      break;
                    }
                  } else {
                    supportsHit++;
                    impactDist = distToTarget;
                    if (shellType !== "acid" || distToTarget > weapon.splashMaxRange * 0.9) {
                      blockedEarly = true;
                    }
                    terminated = true;
                    break;
                  }
                }
              }
              if (terminated) break;
              for (const ab of armoredBlocks) {
                if (ab.hp <= 0) continue;
                if (Math.abs(sx - ab.x) <= ab.width * 0.5 && sy >= ab.y - ab.height && sy <= ab.y) {
                  if (shellType === "ap" && penLeft > 0) {
                    piercedArmor = true;
                    if (!piercedA.has(ab.id)) {
                      piercedA.add(ab.id);
                      penLeft -= Math.min(82, Math.max(36, ab.width * 1.05));
                      vx *= 0.9;
                      vy *= 0.9;
                    }
                    if (penLeft <= 0) {
                      impactDist = distToTarget;
                      if (distToTarget > 72) blockedEarly = true;
                      terminated = true;
                      break;
                    }
                  } else {
                    impactDist = distToTarget;
                    const clearThresh = shellType === "acid" ? weapon.splashMaxRange * 0.9 : 72;
                    if (distToTarget > clearThresh) blockedEarly = true;
                    terminated = true;
                    break;
                  }
                }
              }
              if (terminated) break;
              for (const seg of barrierSegments) {
                if (seg.hp <= 0) continue;
                if (Math.abs(sx - seg.x) <= seg.width * 0.5 && sy >= seg.y - seg.height && sy <= seg.y) {
                  if (shellType === "ap" && penLeft > 0) {
                    piercedBarrier = true;
                    if (!piercedB.has(seg.id)) {
                      piercedB.add(seg.id);
                      penLeft -= Math.min(95, seg.width * 0.85);
                      vx *= 0.9;
                      vy *= 0.9;
                    }
                    if (penLeft <= 0) {
                      impactDist = distToTarget;
                      if (distToTarget > 72) blockedEarly = true;
                      terminated = true;
                      break;
                    }
                  } else {
                    impactDist = distToTarget;
                    const clearThresh = shellType === "acid" ? weapon.splashMaxRange * 0.9 : 72;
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
                if (shellType === "ap" && mat !== 2 && penLeft > 0) {
                  if (mat === 3) piercedBarrier = true;
                  if (mat === 4) piercedArmor = true;
                  const stepDist = Math.hypot(sx - prevX, sy - prevY);
                  penLeft -= stepDist * (mat === 4 ? 1.05 : mat === 3 ? 1 : 0.95);
                  vx *= 0.992;
                  vy *= 0.992;
                  if (penLeft <= 0) {
                    impactDist = distToTarget;
                    if (distToTarget > 72) blockedEarly = true;
                    terminated = true;
                    break;
                  }
                } else {
                  impactDist = distToTarget;
                  const clearThresh = shellType === "acid" ? weapon.splashMaxRange * 0.9 : 72;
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
        const penalty = blockedEarly ? 360 : 0;
        const preferredAngle = shellType === "ap" ? 20 : 52;
        const effectiveDist = shellType === "acid" ? Math.min(hitDist, impactDist) : hitDist;
        const score = effectiveDist + penalty + Math.abs(deg - preferredAngle) * 0.16;
        if (score < bestScore) {
          bestScore = score;
          bestAngle = deg;
          bestPower = import_phaser2.default.Math.Clamp((v - minV) / (maxV - minV), 0.08, 1);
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
        bestAngle = shellType === "ap" ? 28 : 56;
        bestPower = import_phaser2.default.Math.Clamp((approxV - minV) / (maxV - minV), 0.25, 0.95);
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
        impactDist: bestImpactDist
      };
    }
    /**
     * Selects the smartest weapon & shot parameters for the AI based on battlefield state.
     */
    chooseAiWeaponAndShot(shooterX, shooterY, targetX, targetY, barrels, containers, turnNumber, difficulty, windAccel, supports = [], armoredBlocks = [], barrierSegments = []) {
      if (difficulty === "recruit") {
        const roll = Math.random();
        const weapon = roll < 0.34 ? "he" : roll < 0.6 ? "scatter" : roll < 0.8 ? "ap" : "acid";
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
          barrierSegments
        );
        return { weapon, ...shot };
      }
      const assumedWind = difficulty === "veteran" ? windAccel * 0.55 : windAccel;
      const heAngles = difficulty === "veteran" ? [28, 36, 44, 52, 60, 68, 76] : [20, 26, 32, 38, 44, 50, 56, 62, 68, 74, 79];
      const apAngles = difficulty === "veteran" ? [8, 14, 20, 26, 34, 42] : [6, 10, 14, 18, 22, 26, 30, 36, 42];
      const scatterAngles = difficulty === "veteran" ? [38, 46, 54, 62, 70, 76] : [34, 40, 46, 52, 58, 64, 70, 76];
      const acidAngles = difficulty === "veteran" ? [28, 36, 44, 52, 60, 68, 76] : [20, 28, 36, 44, 52, 60, 68, 76];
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
        "he",
        supports,
        armoredBlocks,
        barrierSegments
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
        "ap",
        supports,
        armoredBlocks,
        barrierSegments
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
        "scatter",
        supports,
        armoredBlocks,
        barrierSegments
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
        "acid",
        supports,
        armoredBlocks,
        barrierSegments
      );
      const barrierIntact = this.getBarrierIntegrityPct(barrierSegments) > 65;
      const strongWind = Math.abs(windAccel) > 45;
      let heUtility = heEval.bestScore;
      let apUtility = apEval.bestScore;
      let scatterUtility = scatterEval.bestScore;
      let acidUtility = acidEval.bestScore;
      if ((apEval.piercedBarrier || apEval.piercedArmor) && !apEval.blocked) {
        apUtility -= 28;
      } else if (barrierIntact && apEval.piercedBarrier || apEval.piercedArmor) {
        apUtility -= 16;
      }
      if (strongWind) {
        apUtility -= 14;
      }
      if (scatterEval.containersHit >= 2 || scatterEval.supportsHit >= 1 || containers.length >= 4 && !scatterEval.blocked) {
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
      let acidBarrelTarget = null;
      if (heEval.blocked && apEval.blocked && barrels.length > 0) {
        const candidateBarrels = barrels.filter((b) => b.x < shooterX - 180 && b.x > targetX - 80).sort((a, b) => a.y - b.y);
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
            "acid",
            supports,
            armoredBlocks,
            barrierSegments
          );
          if (!bEval.blocked) {
            const meltScore = 150 + bEval.bestScore * 0.2;
            if (meltScore < acidUtility) {
              acidUtility = meltScore;
              acidBarrelTarget = { x: brl.x, y: brl.y - brl.height * 0.4 };
            }
            break;
          }
        }
      }
      if (!heEval.blocked) {
        heUtility -= 8;
      }
      const options = [
        { weapon: "he", utility: heUtility },
        { weapon: "ap", utility: apUtility },
        { weapon: "scatter", utility: scatterUtility },
        { weapon: "acid", utility: acidUtility }
      ];
      options.sort((a, b) => a.utility - b.utility);
      let chosenWeapon = options[0].weapon;
      if (difficulty === "veteran" && Math.random() < 0.24) {
        chosenWeapon = options[1].weapon;
      }
      const aimX = chosenWeapon === "acid" && acidBarrelTarget ? acidBarrelTarget.x : targetX;
      const aimY = chosenWeapon === "acid" && acidBarrelTarget ? acidBarrelTarget.y : targetY;
      const finalShot = this.computeAiShot(
        shooterX,
        shooterY,
        aimX,
        aimY,
        chosenWeapon === "acid" && acidBarrelTarget ? barrels.filter((b) => Math.abs(b.x - acidBarrelTarget.x) > 4) : barrels,
        containers,
        turnNumber,
        difficulty,
        windAccel,
        chosenWeapon,
        supports,
        armoredBlocks,
        barrierSegments
      );
      return { weapon: chosenWeapon, ...finalShot };
    }
    /**
     * Computes a difficulty-scaled ballistic angle & power for the AI tank.
     */
    computeAiShot(shooterX, shooterY, targetX, targetY, barrels, containers, turnNumber, difficulty, windAccel, shellType = "he", supports = [], armoredBlocks = [], barrierSegments = []) {
      let assumedWind = 0;
      let candidates;
      let avoidObstacles = true;
      let angleSpread = 3.5;
      let powerSpread = 0.05;
      if (difficulty === "recruit") {
        assumedWind = 0;
        candidates = shellType === "ap" ? [14, 22, 30, 40] : [36, 46, 56, 66, 74];
        avoidObstacles = false;
        angleSpread = 7.2;
        powerSpread = 0.095;
      } else if (difficulty === "veteran") {
        assumedWind = windAccel * 0.55;
        candidates = shellType === "ap" ? [8, 14, 20, 26, 34, 42] : shellType === "scatter" ? [38, 46, 54, 62, 70, 76] : [26, 34, 42, 50, 58, 66, 74, 78];
        avoidObstacles = true;
        const tightness = Math.max(0.55, 1 - turnNumber * 0.06);
        angleSpread = 3.1 * tightness;
        powerSpread = 0.044 * tightness;
      } else {
        assumedWind = windAccel;
        candidates = shellType === "ap" ? [6, 10, 14, 18, 22, 26, 30, 34, 38, 44] : shellType === "scatter" ? [32, 38, 44, 50, 56, 62, 68, 74, 78] : [16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 68, 72, 76, 80];
        avoidObstacles = true;
        const tightness = Math.max(0.6, 1 - turnNumber * 0.04);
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
        barrierSegments
      );
      const angleJitter = (Math.random() * 2 - 1) * angleSpread;
      const powerJitter = (Math.random() * 2 - 1) * powerSpread;
      return {
        angleDeg: import_phaser2.default.Math.Clamp(Math.round(sol.angleDeg + angleJitter), 4, 82),
        power01: import_phaser2.default.Math.Clamp(sol.power01 + powerJitter, 0.1, 0.99),
        blocked: sol.blocked
      };
    }
  };

  // src/scenes/BattleScene.ts
  var TANK_SCALE = 0.32;
  var BARREL_SCALE = 0.25;
  var BARREL_MUZZLE_LEN = 56;
  var TANK_MOVE_SPEED = 125;
  var BARREL_AIM_SPEED = 48;
  var TURN_TIME_LIMIT = 25;
  var CONTAINER_SCALE = 0.19;
  var CONTAINER_WIDTH = 94;
  var CONTAINER_HEIGHT = 42;
  var CONTAINER_MAX_HP = 55;
  var SUPPORT_DEFAULT_WIDTH = 96;
  var SUPPORT_DEFAULT_HEIGHT = 66;
  var SUPPORT_MAX_HP = 34;
  var SUPPORT_TEX_BODY_W = 360;
  var SUPPORT_TEX_BODY_H = 248;
  var ARMORED_BLOCK_MAX_HP = 95;
  var BARRIER_SEG_MAX_HP = 85;
  var WIND_ACCEL_MAX = 105;
  var BattleScene = class extends import_phaser3.default.Scene {
    audio;
    terrain;
    hud;
    uiCamera;
    uiLayer;
    screen = "title";
    phase = "title";
    difficulty = "veteran";
    selectedWeapon = "he";
    aiSelectedWeapon = "he";
    turnNumber = 1;
    turnTimeLeft = TURN_TIME_LIMIT;
    roundSeed = Math.floor(Math.random() * 1e3);
    currentVariant = MAP_VARIANTS[Math.floor(Math.random() * MAP_VARIANTS.length)].id;
    paused = false;
    windAccel = 0;
    dustTimer = 0;
    windStreakTimer = 0;
    barrierBreachAnnounced = false;
    bgSkyRect;
    bgFar;
    bgMid;
    bgHaze;
    trajectoryGfx;
    chargeRing;
    player;
    enemy;
    playerVis;
    enemyVis;
    barrels = [];
    supports = [];
    containers = [];
    armoredBlocks = [];
    barrierSegments = [];
    projectiles = [];
    debris = [];
    particles = [];
    isCharging = false;
    chargePower01 = 0;
    chargeDir = 1;
    pointerFiring = false;
    spaceWasDown = false;
    splitClickQueued = false;
    angleAdjustQueue = 0;
    aiThinkTimer = 0;
    aiStage = "wait";
    aiMoveDir = 0;
    aiMoveTimeLeft = 0;
    aiTargetAngle = 48;
    aiTargetPower = 0.65;
    aiChargeProgress = 0;
    enemyLastHp = 100;
    aiWasBlockedLastTurn = false;
    settleTimer = 0;
    pendingNextTurn = "enemy";
    lastImpactX = 1024;
    lastImpactY = 580;
    camTargetX = 1024;
    camTargetY = 580;
    camZoomTarget = 1;
    baseZoom = 1;
    stats = {
      turns: 1,
      playerShots: 0,
      playerDirectHits: 0,
      playerDamageDealt: 0,
      winner: null,
      difficulty: "veteran"
    };
    keys;
    resizeHandler;
    enterKeyHandler;
    diffKeyHandler;
    constructor() {
      super({ key: "BattleScene" });
    }
    pickRandomVariant(exclude) {
      const pool = exclude ? MAP_VARIANTS.filter((v) => v.id !== exclude) : MAP_VARIANTS;
      const picked = pool[Math.floor(Math.random() * pool.length)] ?? MAP_VARIANTS[0];
      return picked.id;
    }
    init() {
      this.screen = "title";
      this.phase = "title";
      this.selectedWeapon = "he";
      this.aiSelectedWeapon = "he";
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
      this.aiStage = "wait";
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
        difficulty: this.difficulty
      };
    }
    preload() {
      this.load.image("scrapyard-bg", "assets/backgrounds/scrapyard_bg.png");
      this.load.image("scrapyard-mid", "assets/backgrounds/scrapyard_mid.png");
      this.load.image("terrain-tile", "assets/sprites/terrain_tile.png");
      this.load.image("player-hull", "assets/sprites/player_tank_hull.png");
      this.load.image("enemy-hull", "assets/sprites/enemy_tank_hull.png");
      this.load.image("gun-barrel", "assets/sprites/gun_barrel.png");
      this.load.image("steel-barrel", "assets/sprites/steel_barrel.png");
      this.load.image("cannon-shell", "assets/sprites/cannon_shell.png");
      this.load.image("shell-he", "assets/sprites/shell_he.png");
      this.load.image("shell-scatter", "assets/sprites/shell_scatter.png");
      this.load.image("shell-ap", "assets/sprites/shell_ap.png");
      this.load.image("shell-acid", "assets/sprites/shell_acid.png");
      this.load.image("center-barrier", "assets/sprites/center_barrier.png");
      this.load.image("armored-plate", "assets/sprites/armored_plate.png");
      this.load.image("collapsible-support", "assets/sprites/collapsible_support.png");
      this.load.image("container-rust", "assets/sprites/container_rust.png");
      this.load.image("container-slate", "assets/sprites/container_slate.png");
      this.load.spritesheet("explosion-anim", "assets/sprites/explosion_anim_8x4.png", {
        frameWidth: 512,
        frameHeight: 512
      });
      this.load.spritesheet("scrap-debris", "assets/sprites/scrap_debris_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
      this.load.audio("ambience", "assets/audio/ambience.mp3");
      this.load.audio("cannon_fire", "assets/audio/cannon_fire.wav");
      this.load.audio("explosion", "assets/audio/explosion.wav");
      this.load.audio("acid_splash", "assets/audio/acid_splash.wav");
      this.load.audio("acid_melt", "assets/audio/acid_melt.wav");
      this.load.audio("ricochet", "assets/audio/ricochet.wav");
      this.load.audio("turret_click", "assets/audio/turret_click.wav");
      this.load.audio("engine_loop", "assets/audio/engine_loop.wav");
      this.load.audio("tank_land", "assets/audio/tank_land.wav");
      this.load.audio("tank_shatter", "assets/audio/tank_shatter.wav");
      this.load.audio("victory", "assets/audio/victory.wav");
      this.load.audio("defeat", "assets/audio/defeat.wav");
    }
    create() {
      this.ensureProceduralVfxTextures();
      if (!this.anims.exists("explode")) {
        this.anims.create({
          key: "explode",
          frames: this.anims.generateFrameNumbers("explosion-anim", { start: 0, end: 16 }),
          frameRate: 24,
          repeat: 0
        });
      }
      this.audio = new AudioController(this);
      this.terrain = new DestructibleTerrain(this);
      this.bgSkyRect = this.add.rectangle(0, 0, 4e3, 3e3, 7498847).setOrigin(0.5, 0.5).setScrollFactor(0).setDepth(0);
      this.bgFar = [
        this.add.image(-1024, 420, "scrapyard-bg").setOrigin(0, 0.5).setScrollFactor(0.18, 0.25).setDepth(1),
        this.add.image(1024, 420, "scrapyard-bg").setOrigin(0, 0.5).setScrollFactor(0.18, 0.25).setDepth(1)
      ];
      this.bgHaze = this.add.image(0, 0, "atmo-haze").setOrigin(0.5, 0.5).setScrollFactor(0).setDepth(1.5);
      this.bgMid = [
        this.add.image(-1024, 520, "scrapyard-mid").setOrigin(0, 0.5).setScrollFactor(0.45, 0.45).setDepth(2),
        this.add.image(1024, 520, "scrapyard-mid").setOrigin(0, 0.5).setScrollFactor(0.45, 0.45).setDepth(2)
      ];
      this.trajectoryGfx = this.add.graphics().setDepth(38);
      this.chargeRing = this.add.image(0, 0, "spark-dot").setDepth(37).setVisible(false);
      this.setupBattlefield();
      this.hud = new GameHud(
        this,
        {
          onStartGame: () => this.startGame(),
          onPlayAgain: () => this.restartMatch(),
          onSelectDifficulty: (diff) => {
            this.difficulty = diff;
            this.stats.difficulty = diff;
            this.audio.unlockAndStartAmbience();
            this.audio.playSfx("turret_click", 0.4, 1);
          },
          onSelectWeapon: (weapon) => this.selectPlayerWeapon(weapon),
          onToggleMute: () => this.audio.toggleMute(),
          onFirePointerDown: () => {
            if (this.phase === "player_aim") {
              this.audio.unlockAndStartAmbience();
              this.pointerFiring = true;
            }
          },
          onFirePointerUp: () => {
            if (this.pointerFiring) {
              this.pointerFiring = false;
              if (this.phase === "player_aim" && this.isCharging) {
                this.fireCurrentPlayerShot();
              }
            }
          },
          onAngleAdjust: (deltaDeg) => {
            if (this.phase === "player_aim" && !this.isCharging) {
              this.audio.unlockAndStartAmbience();
              this.angleAdjustQueue += deltaDeg;
            }
          }
        },
        this.difficulty
      );
      this.hud.setMapName(this.terrain.getMapName());
      const kb = this.input.keyboard;
      this.keys = {
        left: kb.addKey(import_phaser3.default.Input.Keyboard.KeyCodes.LEFT),
        right: kb.addKey(import_phaser3.default.Input.Keyboard.KeyCodes.RIGHT),
        up: kb.addKey(import_phaser3.default.Input.Keyboard.KeyCodes.UP),
        down: kb.addKey(import_phaser3.default.Input.Keyboard.KeyCodes.DOWN),
        a: kb.addKey(import_phaser3.default.Input.Keyboard.KeyCodes.A),
        d: kb.addKey(import_phaser3.default.Input.Keyboard.KeyCodes.D),
        w: kb.addKey(import_phaser3.default.Input.Keyboard.KeyCodes.W),
        s: kb.addKey(import_phaser3.default.Input.Keyboard.KeyCodes.S),
        space: kb.addKey(import_phaser3.default.Input.Keyboard.KeyCodes.SPACE),
        enter: kb.addKey(import_phaser3.default.Input.Keyboard.KeyCodes.ENTER)
      };
      this.enterKeyHandler = () => {
        if (this.screen === "title") {
          this.startGame();
        } else if (this.screen === "gameover") {
          this.restartMatch();
        }
      };
      kb.on("keydown-ENTER", this.enterKeyHandler);
      this.diffKeyHandler = (ev) => {
        if (this.screen === "title") {
          if (ev.key === "1") this.setDifficulty("recruit");
          else if (ev.key === "2") this.setDifficulty("veteran");
          else if (ev.key === "3") this.setDifficulty("ace");
        } else if (this.screen === "playing" && this.phase === "player_aim" && !this.isCharging) {
          if (ev.key === "1") this.selectPlayerWeapon("he");
          else if (ev.key === "2") this.selectPlayerWeapon("scatter");
          else if (ev.key === "3") this.selectPlayerWeapon("ap");
          else if (ev.key === "4") this.selectPlayerWeapon("acid");
        }
      };
      kb.on("keydown", this.diffKeyHandler);
      this.input.on("pointerdown", () => {
        if (this.screen === "playing" && this.phase === "player_projectile") {
          this.splitClickQueued = true;
        }
      });
      this.input.once("pointerdown", () => this.audio.unlockAndStartAmbience());
      kb.once("keydown", () => this.audio.unlockAndStartAmbience());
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
      this.resizeHandler = (size) => {
        this.uiCamera.setSize(size.width, size.height);
        this.updateCameraScale(size.width, size.height);
        this.hud.layout(size.width, size.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
        if (this.enterKeyHandler && this.input.keyboard) {
          this.input.keyboard.off("keydown-ENTER", this.enterKeyHandler);
        }
        if (this.diffKeyHandler && this.input.keyboard) {
          this.input.keyboard.off("keydown", this.diffKeyHandler);
        }
        setTouchControls(false);
        this.audio.destroy();
      });
      setTouchControls(false);
      this.syncHud();
    }
    selectPlayerWeapon(weapon) {
      if (this.phase !== "player_aim" || this.isCharging) return;
      if (this.selectedWeapon === weapon) return;
      this.selectedWeapon = weapon;
      this.hud.setWeapon(weapon, false);
      this.audio.unlockAndStartAmbience();
      this.audio.playSfx(
        "turret_click",
        0.45,
        weapon === "ap" ? 1.2 : weapon === "acid" ? 1.12 : weapon === "scatter" ? 1.05 : 0.9
      );
    }
    setDifficulty(diff) {
      this.difficulty = diff;
      this.stats.difficulty = diff;
      this.hud.setDifficulty(diff);
      this.audio.unlockAndStartAmbience();
      this.audio.playSfx("turret_click", 0.4, 1);
    }
    w(obj) {
      if (this.uiCamera) {
        this.uiCamera.ignore(obj);
      }
      return obj;
    }
    ensureProceduralVfxTextures() {
      if (!this.textures.exists("smoke-puff")) {
        const c = this.textures.createCanvas("smoke-puff", 32, 32);
        const ctx = c.getContext();
        const g = ctx.createRadialGradient(16, 16, 2, 16, 16, 15);
        g.addColorStop(0, "rgba(32, 28, 26, 0.95)");
        g.addColorStop(0.55, "rgba(54, 47, 43, 0.72)");
        g.addColorStop(1, "rgba(54, 47, 43, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 32, 32);
        c.refresh();
      }
      if (!this.textures.exists("spark-dot")) {
        const c = this.textures.createCanvas("spark-dot", 16, 16);
        const ctx = c.getContext();
        const g = ctx.createRadialGradient(8, 8, 1, 8, 8, 7);
        g.addColorStop(0, "rgba(255, 248, 190, 1)");
        g.addColorStop(0.45, "rgba(255, 160, 48, 0.95)");
        g.addColorStop(1, "rgba(255, 90, 15, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 16, 16);
        c.refresh();
      }
      if (!this.textures.exists("acid-drop")) {
        const c = this.textures.createCanvas("acid-drop", 16, 16);
        const ctx = c.getContext();
        const g = ctx.createRadialGradient(8, 8, 1, 8, 8, 7.5);
        g.addColorStop(0, "rgba(224, 255, 180, 1)");
        g.addColorStop(0.45, "rgba(125, 255, 74, 0.96)");
        g.addColorStop(1, "rgba(42, 168, 22, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 16, 16);
        c.refresh();
      }
      if (!this.textures.exists("acid-ring")) {
        const c = this.textures.createCanvas("acid-ring", 128, 128);
        const ctx = c.getContext();
        const g = ctx.createRadialGradient(64, 64, 18, 64, 64, 62);
        g.addColorStop(0, "rgba(125, 255, 74, 0)");
        g.addColorStop(0.55, "rgba(125, 255, 74, 0.32)");
        g.addColorStop(0.84, "rgba(170, 255, 110, 0.85)");
        g.addColorStop(1, "rgba(54, 180, 28, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(64, 64, 62, 0, Math.PI * 2);
        ctx.fill();
        c.refresh();
      }
      if (!this.textures.exists("dust-mote")) {
        const c = this.textures.createCanvas("dust-mote", 14, 14);
        const ctx = c.getContext();
        const g = ctx.createRadialGradient(7, 7, 1, 7, 7, 6.5);
        g.addColorStop(0, "rgba(255, 244, 220, 0.98)");
        g.addColorStop(0.5, "rgba(244, 220, 182, 0.72)");
        g.addColorStop(1, "rgba(244, 220, 182, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 14, 14);
        c.refresh();
      }
      if (!this.textures.exists("wind-streak")) {
        const c = this.textures.createCanvas("wind-streak", 64, 12);
        const ctx = c.getContext();
        const hg = ctx.createLinearGradient(0, 6, 64, 6);
        hg.addColorStop(0, "rgba(255, 244, 220, 0)");
        hg.addColorStop(0.35, "rgba(255, 244, 220, 0.75)");
        hg.addColorStop(0.75, "rgba(255, 248, 232, 0.95)");
        hg.addColorStop(1, "rgba(255, 248, 232, 0)");
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.ellipse(32, 6, 30, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        c.refresh();
      }
      if (!this.textures.exists("atmo-haze")) {
        const c = this.textures.createCanvas("atmo-haze", 16, 512);
        const ctx = c.getContext();
        const hg = ctx.createLinearGradient(0, 0, 0, 512);
        hg.addColorStop(0, "rgba(176, 158, 136, 0)");
        hg.addColorStop(0.38, "rgba(176, 158, 136, 0.05)");
        hg.addColorStop(0.66, "rgba(172, 154, 132, 0.12)");
        hg.addColorStop(1, "rgba(164, 146, 126, 0.18)");
        ctx.fillStyle = hg;
        ctx.fillRect(0, 0, 16, 512);
        c.refresh();
      }
    }
    updateCameraScale(viewW, viewH) {
      const wRatio = viewW / 1280;
      const hRatio = viewH / 720;
      this.baseZoom = import_phaser3.default.Math.Clamp(Math.min(wRatio * 1.05, hRatio * 1.12), 0.62, 1.18);
      this.bgSkyRect.setPosition(viewW * 0.5, viewH * 0.5);
      this.bgHaze.setPosition(viewW * 0.5, viewH * 0.5).setDisplaySize(Math.max(4e3, viewW * 2.5), Math.max(2e3, viewH * 2.5));
    }
    setupBattlefield() {
      const built = this.terrain.build(this.roundSeed, this.currentVariant);
      this.w(built.tunnelBg);
      this.w(built.terrainSprite);
      const pX = this.terrain.getPlayerSpawnX();
      const pY = this.terrain.findSurfaceBelow(pX, 300);
      this.player = {
        id: "player",
        name: "IRON VANGUARD",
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
        fallStartY: pY
      };
      const eX = this.terrain.getEnemySpawnX();
      const eY = this.terrain.findSurfaceBelow(eX, 300);
      this.enemy = {
        id: "enemy",
        name: "RUST REAPER",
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
        fallStartY: eY
      };
      this.playerVis = this.createTankVisual(this.player, "player-hull");
      this.enemyVis = this.createTankVisual(this.enemy, "enemy-hull");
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
          this.add.image(bSpec.x, segBot, texKey).setOrigin(0.5, 1).setDepth(19)
        );
        const hpBg = this.w(
          this.add.rectangle(bSpec.x, segBot - segH - 8, 56, 6, 1314829, 0.85).setStrokeStyle(1, 6048831, 0.9).setDepth(39).setVisible(false)
        );
        const hpBar = this.w(
          this.add.rectangle(bSpec.x - 27, segBot - segH - 8, 54, 4, 15244092, 1).setOrigin(0, 0.5).setDepth(40).setVisible(false)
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
          hpBar
        });
      }
      const spawnEntries = [];
      this.terrain.getSupportSpecs().forEach((spec, idx) => {
        spawnEntries.push({ kind: "support", tier: spec.tier ?? 0, idx, spec });
      });
      this.terrain.getContainerSpecs().forEach((spec, idx) => {
        spawnEntries.push({ kind: "container", tier: spec.tier ?? 0, idx, spec });
      });
      this.terrain.getArmoredBlockSpecs().forEach((spec, idx) => {
        spawnEntries.push({ kind: "armored", tier: spec.tier ?? 0, idx, spec });
      });
      const kindRank = { support: 0, container: 1, armored: 2 };
      spawnEntries.sort((a, b) => a.tier - b.tier || kindRank[a.kind] - kindRank[b.kind] || a.idx - b.idx);
      const findHighestStackedSurface = (cx, width, groundY) => {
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
        if (entry.kind === "support") {
          const sp = entry.spec;
          const sw = sp.width ?? SUPPORT_DEFAULT_WIDTH;
          const sh = sp.height ?? SUPPORT_DEFAULT_HEIGHT;
          const groundY = this.terrain.queryContainerGroundSupport(sp.x, sp.startY ?? 360, sw).groundY;
          const y = findHighestStackedSurface(sp.x, sw, groundY);
          const sprite = this.w(
            this.add.image(sp.x, y, "collapsible-support").setOrigin(0.5, 252 / 256).setScale(sw / SUPPORT_TEX_BODY_W, sh / SUPPORT_TEX_BODY_H).setDepth(20)
          );
          const hpBg = this.w(
            this.add.rectangle(sp.x, y - sh - 8, 52, 6, 1314829, 0.85).setStrokeStyle(1, 6048831, 0.9).setDepth(39).setVisible(false)
          );
          const hpBar = this.w(
            this.add.rectangle(sp.x - 25, y - sh - 8, 50, 4, 15905860, 1).setOrigin(0, 0.5).setDepth(40).setVisible(false)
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
            hpBar
          });
        } else if (entry.kind === "container") {
          const sp = entry.spec;
          const texKey = sp.variant === "rust" ? "container-rust" : "container-slate";
          const groundY = this.terrain.queryContainerGroundSupport(sp.x, sp.startY ?? 360, CONTAINER_WIDTH).groundY;
          const y = findHighestStackedSurface(sp.x, CONTAINER_WIDTH, groundY);
          const sprite = this.w(
            this.add.image(sp.x, y, texKey).setOrigin(0.5, 250 / 256).setScale(CONTAINER_SCALE).setDepth(21)
          );
          const hpBg = this.w(
            this.add.rectangle(sp.x, y - CONTAINER_HEIGHT - 8, 52, 6, 1314829, 0.85).setStrokeStyle(1, 6048831, 0.9).setDepth(39).setVisible(false)
          );
          const hpBar = this.w(
            this.add.rectangle(sp.x - 25, y - CONTAINER_HEIGHT - 8, 50, 4, 15047736, 1).setOrigin(0, 0.5).setDepth(40).setVisible(false)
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
            hpBar
          });
        } else {
          const sp = entry.spec;
          let y;
          if (sp.onBarrier && this.barrierSegments.length > 0) {
            y = Math.min(...this.barrierSegments.map((seg) => seg.y - seg.height));
          } else {
            const groundY = this.terrain.queryContainerGroundSupport(sp.x, sp.startY ?? 220, sp.width).groundY;
            y = findHighestStackedSurface(sp.x, sp.width, groundY);
          }
          const texKey = `armored-block-${entry.idx}`;
          this.createArmoredBlockTexture(texKey, sp.width, sp.height);
          const sprite = this.w(
            this.add.image(sp.x, y, texKey).setOrigin(0.5, 1).setDepth(21.5)
          );
          const hpBg = this.w(
            this.add.rectangle(sp.x, y - sp.height - 8, 52, 6, 1314829, 0.85).setStrokeStyle(1, 6048831, 0.9).setDepth(39).setVisible(false)
          );
          const hpBar = this.w(
            this.add.rectangle(sp.x - 25, y - sp.height - 8, 50, 4, 10269897, 1).setOrigin(0, 0.5).setDepth(40).setVisible(false)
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
            hpBar
          });
        }
      }
      const barrelSpots = this.terrain.getBarrelSpots();
      for (let i = 0; i < barrelSpots.length; i++) {
        const bx = barrelSpots[i].x;
        let by = this.terrain.findSurfaceBelow(bx, barrelSpots[i].startY);
        const propTop = this.getContainerTopUnder(bx, barrelSpots[i].startY, 16);
        if (propTop !== null && propTop < by) {
          by = propTop;
        }
        const sprite = this.w(
          this.add.image(bx, by, "steel-barrel").setOrigin(0.5, 252 / 256).setScale(0.21).setDepth(22)
        );
        this.barrels.push({
          id: i,
          x: bx,
          y: by,
          vy: 0,
          grounded: true,
          width: 34,
          height: 52,
          sprite
        });
      }
      if (this.hud) {
        this.hud.setMapName(this.terrain.getMapName());
      }
      this.syncTankVisuals(this.player, this.playerVis);
      this.syncTankVisuals(this.enemy, this.enemyVis);
    }
    createBarrierSegmentTexture(key, width, baseWidth, height, level, totalLevels) {
      if (this.textures.exists(key)) {
        this.textures.remove(key);
      }
      const texW = level === 0 ? baseWidth : width;
      const tex = this.textures.createCanvas(key, texW, height);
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
      const barrierTex = this.textures.get("center-barrier");
      const barrierSrc = barrierTex?.getSourceImage();
      if (barrierSrc) {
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
        ctx.fillStyle = "#735036";
        ctx.fillRect(0, 0, texW, height);
      }
      ctx.fillStyle = "rgba(28, 22, 18, 0.78)";
      ctx.fillRect(x0, 0, width, 6);
      ctx.fillRect(x0, height - 5, width, 5);
      ctx.fillStyle = "#8b735b";
      for (let rx = x0 + 12; rx < x1 - 8; rx += 20) {
        ctx.beginPath();
        ctx.arc(rx, 3, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (level === 0) {
        const baseGrad = ctx.createLinearGradient(0, height - 24, 0, height);
        baseGrad.addColorStop(0, "rgba(18, 12, 8, 0)");
        baseGrad.addColorStop(1, "rgba(12, 8, 6, 0.58)");
        ctx.fillStyle = baseGrad;
        ctx.fillRect(0, height - 24, texW, 24);
      }
      ctx.restore();
      buildPath();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#1b120d";
      ctx.stroke();
      tex.refresh();
    }
    createArmoredBlockTexture(key, width, height) {
      if (this.textures.exists(key)) {
        this.textures.remove(key);
      }
      const tex = this.textures.createCanvas(key, width, height);
      const ctx = tex.getContext();
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.clip();
      const armorTex = this.textures.get("armored-plate");
      const armorSrc = armorTex?.getSourceImage();
      if (armorSrc) {
        const modH = Math.min(height, Math.max(36, Math.round(width * 0.95)));
        for (let py = 0; py < height; py += modH) {
          const drawH = Math.min(modH, height - py);
          ctx.drawImage(armorSrc, 5, 21, 246, 230, 0, py, width, drawH);
        }
      } else {
        ctx.fillStyle = "#3f4750";
        ctx.fillRect(0, 0, width, height);
      }
      const grad = ctx.createLinearGradient(0, 0, width, 0);
      grad.addColorStop(0, "rgba(205, 222, 240, 0.18)");
      grad.addColorStop(0.5, "rgba(30, 36, 44, 0.05)");
      grad.addColorStop(1, "rgba(10, 12, 16, 0.42)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      const stripeH = Math.min(8, Math.max(5, Math.floor(height * 0.16)));
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, stripeH);
      ctx.clip();
      ctx.fillStyle = "#d48d20";
      ctx.fillRect(0, 0, width, stripeH);
      ctx.fillStyle = "#1d1c1a";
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
      ctx.strokeStyle = "#12151a";
      ctx.strokeRect(1.5, 1.5, width - 3, height - 3);
      tex.refresh();
    }
    createTankVisual(tank, hullKey) {
      const hullOriginY = tank.id === "player" ? 250 / 256 : 252 / 256;
      const hull = this.w(
        this.add.image(tank.x, tank.y, hullKey).setOrigin(0.5, hullOriginY).setScale(TANK_SCALE).setDepth(26)
      );
      const barrel = this.w(
        this.add.image(tank.x, tank.y, "gun-barrel").setOrigin(28 / 256, 0.5).setScale(BARREL_SCALE).setDepth(25)
      );
      if (tank.facing === -1) {
        barrel.setFlipY(true);
      }
      const hpBg = this.w(
        this.add.rectangle(tank.x, tank.y - 68, 56, 8, 1314829, 0.85).setStrokeStyle(1, 6048831, 0.9).setDepth(40)
      );
      const hpBar = this.w(
        this.add.rectangle(tank.x - 27, tank.y - 68, 54, 6, tank.id === "player" ? 5084379 : 14898242, 1).setOrigin(0, 0.5).setDepth(41)
      );
      return { hull, barrel, hpBg, hpBar };
    }
    syncTankVisuals(tank, vis) {
      const alive = tank.hp > 0;
      vis.hull.setVisible(alive);
      vis.barrel.setVisible(alive);
      vis.hpBg.setVisible(alive && this.screen === "playing");
      vis.hpBar.setVisible(alive && this.screen === "playing");
      if (!alive) return;
      vis.hull.setPosition(tank.x, tank.y);
      vis.hull.setRotation(tank.slopeAngle);
      const localDx = tank.id === "player" ? (294 - 256) * TANK_SCALE : (212 - 256) * TANK_SCALE;
      const localDy = tank.id === "player" ? (120 - 250) * TANK_SCALE : (108 - 252) * TANK_SCALE;
      const cosS = Math.cos(tank.slopeAngle);
      const sinS = Math.sin(tank.slopeAngle);
      const pivotX = tank.x + localDx * cosS - localDy * sinS;
      const pivotY = tank.y + localDx * sinS + localDy * cosS;
      vis.barrel.setPosition(pivotX, pivotY);
      vis.barrel.setRotation(this.getBarrelWorldRadians(tank));
      const barW = 54;
      const barY = tank.y - 65;
      vis.hpBg.setPosition(tank.x, barY);
      vis.hpBar.setPosition(tank.x - barW * 0.5, barY);
      const ratio = import_phaser3.default.Math.Clamp(tank.hp / tank.maxHp, 0, 1);
      vis.hpBar.setScale(ratio, 1);
    }
    getBarrelWorldRadians(tank) {
      const elevRad = import_phaser3.default.Math.DegToRad(tank.barrelAngleDeg);
      if (tank.facing === 1) {
        return -elevRad + tank.slopeAngle * 0.45;
      }
      return Math.PI + elevRad + tank.slopeAngle * 0.45;
    }
    getMuzzleWorldPos(tank, vis) {
      const angleRad = this.getBarrelWorldRadians(tank);
      return {
        x: vis.barrel.x + Math.cos(angleRad) * BARREL_MUZZLE_LEN,
        y: vis.barrel.y + Math.sin(angleRad) * BARREL_MUZZLE_LEN,
        angleRad
      };
    }
    startGame() {
      if (this.screen === "playing") return;
      this.audio.unlockAndStartAmbience();
      this.screen = "playing";
      this.phase = "player_aim";
      this.turnNumber = 1;
      this.turnTimeLeft = TURN_TIME_LIMIT;
      this.stats.difficulty = this.difficulty;
      this.enemyLastHp = this.enemy.hp;
      this.aiWasBlockedLastTurn = false;
      this.rollWind(true);
      this.hud.setLastShotPower(null);
      this.spawnCallout(this.player.x + 175, this.player.y - 122, `SECTOR: ${this.terrain.getMapName()}`, "#f2d084");
      setTouchControls(true);
      this.syncHud();
    }
    clearDynamicObjects() {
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
    restartMatch(variantOverride) {
      this.roundSeed += 1 + Math.floor(Math.random() * 97);
      this.currentVariant = variantOverride ?? this.pickRandomVariant(this.currentVariant);
      this.audio.stopEngine();
      this.clearDynamicObjects();
      this.init();
      this.setupBattlefield();
      this.startGame();
    }
    getWindState() {
      const absAccel = Math.abs(this.windAccel);
      if (absAccel < 4) {
        return { accel: 0, speedMph: 0, direction: "calm" };
      }
      return {
        accel: this.windAccel,
        speedMph: Math.max(1, Math.round(absAccel / 4.35)),
        direction: this.windAccel > 0 ? "right" : "left"
      };
    }
    rollWind(isInitial) {
      if (isInitial) {
        let w = (Math.random() * 2 - 1) * 78;
        if (Math.abs(w) < 10) w = Math.random() < 0.25 ? 0 : Math.random() < 0.5 ? -22 : 22;
        this.windAccel = Math.round(w);
      } else {
        const flip = Math.random() < 0.28 ? -0.65 : 1;
        const delta = (Math.random() * 2 - 1) * 48;
        let next = this.windAccel * flip + delta;
        if (Math.abs(next) < 8) next = 0;
        this.windAccel = Math.round(import_phaser3.default.Math.Clamp(next, -WIND_ACCEL_MAX, WIND_ACCEL_MAX));
      }
    }
    update(time, delta) {
      if (this.paused) return;
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt, time);
      this.updateCamera(dt);
      this.drawAimGuide();
      this.syncTankVisuals(this.player, this.playerVis);
      this.syncTankVisuals(this.enemy, this.enemyVis);
      this.syncHud();
    }
    stepSimulation(dt, nowMs = performance.now()) {
      this.updateBarrierPhysics(dt);
      this.updateCollapsiblePropsPhysics(dt);
      this.updateTankPhysics(this.player, dt);
      this.updateTankPhysics(this.enemy, dt);
      this.updateBarrelPhysics(dt);
      this.updateTankDamageVfx(this.player, dt);
      this.updateTankDamageVfx(this.enemy, dt);
      this.updateAmbientWindVfx(dt);
      this.updateDebrisAndParticles(dt);
      if (this.screen !== "playing") {
        return;
      }
      if (this.phase === "player_aim") {
        this.updatePlayerTurn(dt, nowMs);
      } else if (this.phase === "player_projectile" || this.phase === "ai_projectile") {
        this.updateProjectiles(dt);
      } else if (this.phase === "ai_turn") {
        this.updateAiTurn(dt, nowMs);
      } else if (this.phase === "settling") {
        this.settleTimer -= dt;
        const allSettled = this.player.grounded && this.enemy.grounded && this.areContainersGrounded() || this.settleTimer < -2.4;
        if (this.settleTimer <= 0 && allSettled) {
          if (this.player.hp <= 0 || this.enemy.hp <= 0) {
            this.triggerGameOver();
          } else if (this.pendingNextTurn === "enemy") {
            this.beginAiTurn();
          } else {
            this.beginPlayerTurn();
          }
        }
      }
    }
    areContainersGrounded() {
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
    readGamepadInput() {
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
      }
      return { moveX, aimY, fireHeld };
    }
    updatePlayerTurn(dt, nowMs) {
      this.splitClickQueued = false;
      this.turnTimeLeft = Math.max(0, this.turnTimeLeft - dt);
      if (this.turnTimeLeft <= 0) {
        this.expirePlayerTurn();
        return;
      }
      const gp = this.readGamepadInput();
      const fireDown = this.keys.space.isDown || this.pointerFiring || gp.fireHeld;
      if (fireDown && !this.isCharging) {
        this.isCharging = true;
        this.chargePower01 = 0.08;
        this.chargeDir = 1;
        this.audio.setEngineMoving(false);
      }
      if (this.isCharging) {
        if (fireDown) {
          this.chargePower01 += this.chargeDir * dt * 0.75;
          if (this.chargePower01 >= 1) {
            this.chargePower01 = 1;
            this.chargeDir = -1;
          } else if (this.chargePower01 <= 0.12 && this.chargeDir === -1) {
            this.chargePower01 = 0.12;
            this.chargeDir = 1;
          }
          this.spaceWasDown = true;
          return;
        } else {
          this.spaceWasDown = false;
          this.fireCurrentPlayerShot();
          return;
        }
      }
      this.spaceWasDown = fireDown;
      let moveDir = 0;
      if (this.keys.left.isDown || this.keys.a.isDown || gp.moveX < 0) moveDir -= 1;
      if (this.keys.right.isDown || this.keys.d.isDown || gp.moveX > 0) moveDir += 1;
      let moving = false;
      if (moveDir !== 0) {
        const supportNow = this.terrain.querySupport(this.player.x, this.player.y, 44, 38);
        const nearGround = this.player.grounded || Math.abs(supportNow.groundY - this.player.y) <= 18;
        if (nearGround) {
          moving = this.tryMoveTankHoriz(this.player, moveDir, TANK_MOVE_SPEED, dt, 70, WORLD_W - 70);
        }
      }
      this.audio.setEngineMoving(moving);
      let aimDir = 0;
      if (this.keys.up.isDown || this.keys.w.isDown || gp.aimY > 0) aimDir += 1;
      if (this.keys.down.isDown || this.keys.s.isDown || gp.aimY < 0) aimDir -= 1;
      if (aimDir !== 0 || this.angleAdjustQueue !== 0) {
        const prevAngle = Math.round(this.player.barrelAngleDeg);
        this.player.barrelAngleDeg = import_phaser3.default.Math.Clamp(
          this.player.barrelAngleDeg + aimDir * BARREL_AIM_SPEED * dt + this.angleAdjustQueue,
          -5,
          85
        );
        this.angleAdjustQueue = 0;
        if (Math.round(this.player.barrelAngleDeg) !== prevAngle) {
          this.audio.playTurretClick(nowMs);
        }
      }
    }
    tryMoveTankHoriz(tank, moveDir, speed, dt, minX, maxX) {
      const totalStep = moveDir * speed * dt;
      const clampedTarget = import_phaser3.default.Math.Clamp(tank.x + totalStep, minX, maxX);
      const delta = clampedTarget - tank.x;
      if (Math.abs(delta) < 0.01) return false;
      const smoothAtTank = () => {
        const probeX = import_phaser3.default.Math.Clamp(tank.x + moveDir * 2, minX, maxX);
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
              "dust-mote",
              tank.x + moveDir * 36 + (Math.random() - 0.5) * 10,
              tank.y - 3,
              -moveDir * (18 + Math.random() * 24),
              -16 - Math.random() * 22,
              0.38,
              0.55,
              0.95,
              0.35,
              12558458,
              { startAlpha: 0.55 }
            );
          }
        }
        return changed;
      };
      smoothAtTank();
      const subSteps = Math.max(1, Math.ceil(Math.abs(delta) / 2));
      const subStep = delta / subSteps;
      let movedTotal = 0;
      for (let i = 0; i < subSteps; i++) {
        const nextX = import_phaser3.default.Math.Clamp(tank.x + subStep, minX, maxX);
        if (this.hitsObstacleHoriz(tank.x, nextX, tank.y, 44)) {
          break;
        }
        if (!this.terrain.canTankMove(nextX, moveDir, tank.y)) {
          if (smoothAtTank() && this.terrain.canTankMove(nextX, moveDir, tank.y)) {
          } else {
            break;
          }
        }
        movedTotal += Math.abs(nextX - tank.x);
        tank.x = nextX;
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
    expirePlayerTurn() {
      this.isCharging = false;
      this.chargePower01 = 0;
      this.pointerFiring = false;
      this.spaceWasDown = false;
      this.splitClickQueued = false;
      this.angleAdjustQueue = 0;
      this.audio.setEngineMoving(false);
      this.lastImpactX = this.player.x;
      this.lastImpactY = this.player.y - 60;
      this.spawnCallout(this.player.x, this.player.y - 78, "TIME'S UP!", "#ff7a59");
      this.pendingNextTurn = "enemy";
      this.settleTimer = 0.55;
      this.phase = "settling";
    }
    hitsObstacleHoriz(curX, nextX, y, tankHalfW) {
      for (const b of this.barrels) {
        if (Math.abs(nextX - b.x) < tankHalfW + b.width * 0.42 && Math.abs(nextX - b.x) < Math.abs(curX - b.x) && Math.abs(y - b.y) < 38) {
          return true;
        }
      }
      for (const s of this.supports) {
        if (s.hp <= 0) continue;
        if (Math.abs(nextX - s.x) < tankHalfW + s.width * 0.46 && Math.abs(nextX - s.x) < Math.abs(curX - s.x) && y > s.y - s.height + 6 && y - 40 < s.y) {
          return true;
        }
      }
      for (const c of this.containers) {
        if (c.hp <= 0) continue;
        if (Math.abs(nextX - c.x) < tankHalfW + c.width * 0.46 && Math.abs(nextX - c.x) < Math.abs(curX - c.x) && y > c.y - c.height + 6 && y - 40 < c.y) {
          return true;
        }
      }
      for (const ab of this.armoredBlocks) {
        if (ab.hp <= 0) continue;
        if (Math.abs(nextX - ab.x) < tankHalfW + ab.width * 0.46 && Math.abs(nextX - ab.x) < Math.abs(curX - ab.x) && y > ab.y - ab.height + 6 && y - 40 < ab.y) {
          return true;
        }
      }
      for (const seg of this.barrierSegments) {
        if (seg.hp <= 0) continue;
        if (Math.abs(nextX - seg.x) < tankHalfW + seg.width * 0.46 && Math.abs(nextX - seg.x) < Math.abs(curX - seg.x) && y > seg.y - seg.height + 6 && y - 40 < seg.y) {
          return true;
        }
      }
      return false;
    }
    fireCurrentPlayerShot() {
      const power = import_phaser3.default.Math.Clamp(this.chargePower01, 0.08, 1);
      this.isCharging = false;
      this.pointerFiring = false;
      this.splitClickQueued = false;
      this.audio.setEngineMoving(false);
      this.hud.setLastShotPower(power);
      this.stats.playerShots += 1;
      this.launchProjectile(this.player, this.playerVis, power, this.selectedWeapon);
      this.phase = "player_projectile";
    }
    getAiMinSafeX() {
      const b = this.terrain.getBarrierSpec();
      return Math.max(1150, b.x + b.baseWidth * 0.5 + 75);
    }
    beginAiTurn() {
      this.phase = "ai_turn";
      this.aiStage = "wait";
      this.aiThinkTimer = this.difficulty === "recruit" ? 0.72 : this.difficulty === "ace" ? 0.42 : 0.55;
      const tookDamage = this.enemy.hp < this.enemyLastHp;
      this.enemyLastHp = this.enemy.hp;
      const minAiX = this.getAiMinSafeX();
      if (this.difficulty === "recruit") {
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
      if (this.difficulty === "veteran") {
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
        "he",
        this.supports,
        this.armoredBlocks,
        this.barrierSegments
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
        "ap",
        this.supports,
        this.armoredBlocks,
        this.barrierSegments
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
        "acid",
        this.supports,
        this.armoredBlocks,
        this.barrierSegments
      );
      const offsets = [-110, -60, 60, 110];
      let bestOffset = 0;
      let bestPosScore = Math.min(evalCurrHe.bestScore, evalCurrAp.bestScore, evalCurrAcid.bestScore) + (tookDamage ? 22 : 0);
      for (const off of offsets) {
        const testX = import_phaser3.default.Math.Clamp(this.enemy.x + off, minAiX, WORLD_W - 100);
        if (Math.abs(testX - this.enemy.x) < 25) continue;
        const dir = Math.sign(testX - this.enemy.x);
        if (!this.terrain.canTankMove(this.enemy.x + dir * 24, dir, this.enemy.y) || this.hitsObstacleHoriz(this.enemy.x, testX, this.enemy.y, 44)) {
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
          "he",
          this.supports,
          this.armoredBlocks,
          this.barrierSegments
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
          "ap",
          this.supports,
          this.armoredBlocks,
          this.barrierSegments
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
          "acid",
          this.supports,
          this.armoredBlocks,
          this.barrierSegments
        );
        const score = Math.min(evalHe.bestScore, evalAp.bestScore, evalAcid.bestScore);
        if (score + 6 < bestPosScore) {
          bestPosScore = score;
          bestOffset = testX - this.enemy.x;
        }
      }
      if (Math.abs(bestOffset) >= 25) {
        this.aiMoveDir = bestOffset > 0 ? 1 : -1;
        this.aiMoveTimeLeft = import_phaser3.default.Math.Clamp(Math.abs(bestOffset) / (TANK_MOVE_SPEED * 0.85), 0.25, 0.95);
      } else if (tookDamage) {
        this.aiMoveDir = this.enemy.x > 1680 ? -1 : 1;
        this.aiMoveTimeLeft = 0.45;
      } else {
        this.aiMoveDir = 0;
        this.aiMoveTimeLeft = 0;
      }
    }
    beginPlayerTurn() {
      this.turnNumber += 1;
      this.stats.turns = this.turnNumber;
      this.turnTimeLeft = TURN_TIME_LIMIT;
      this.isCharging = false;
      this.chargePower01 = 0;
      this.splitClickQueued = false;
      this.rollWind(false);
      this.phase = "player_aim";
    }
    computeAndStoreAiShot() {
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
        this.barrierSegments
      );
      this.aiSelectedWeapon = sol.weapon;
      this.aiTargetAngle = sol.angleDeg;
      this.aiTargetPower = sol.power01;
      this.aiWasBlockedLastTurn = sol.blocked;
      const spec = WEAPONS[this.aiSelectedWeapon];
      this.spawnCallout(this.enemy.x, this.enemy.y - 84, `AI: ${spec.name}`, spec.colorHex);
    }
    updateAiTurn(dt, nowMs) {
      if (this.aiStage === "wait") {
        this.aiThinkTimer -= dt;
        if (this.aiThinkTimer <= 0) {
          this.aiStage = this.aiMoveTimeLeft > 0 ? "move" : "aim";
          if (this.aiStage === "aim") {
            this.computeAndStoreAiShot();
          }
        }
        return;
      }
      if (this.aiStage === "move") {
        this.aiMoveTimeLeft -= dt;
        const moved = this.aiMoveDir !== 0 && this.tryMoveTankHoriz(
          this.enemy,
          this.aiMoveDir,
          TANK_MOVE_SPEED * 0.85,
          dt,
          this.getAiMinSafeX() - 40,
          WORLD_W - 80
        );
        if (moved) {
          this.audio.setEngineMoving(true);
        } else {
          this.aiMoveTimeLeft = 0;
        }
        if (this.aiMoveTimeLeft <= 0) {
          this.audio.setEngineMoving(false);
          this.computeAndStoreAiShot();
          this.aiStage = "aim";
        }
        return;
      }
      if (this.aiStage === "aim") {
        const diff = this.aiTargetAngle - this.enemy.barrelAngleDeg;
        const step = BARREL_AIM_SPEED * dt;
        if (Math.abs(diff) <= step) {
          this.enemy.barrelAngleDeg = this.aiTargetAngle;
          this.aiStage = "charge";
          this.aiChargeProgress = 0;
        } else {
          this.enemy.barrelAngleDeg += Math.sign(diff) * step;
          this.audio.playTurretClick(nowMs);
        }
        return;
      }
      if (this.aiStage === "charge") {
        this.aiChargeProgress += dt * 1.15;
        if (this.aiChargeProgress >= 0.72) {
          this.launchProjectile(this.enemy, this.enemyVis, this.aiTargetPower, this.aiSelectedWeapon);
          this.phase = "ai_projectile";
        }
      }
    }
    launchProjectile(tank, vis, power01, shellType) {
      const weapon = WEAPONS[shellType];
      const muzzle = this.getMuzzleWorldPos(tank, vis);
      const baseSpeed = MIN_LAUNCH_SPEED + (MAX_LAUNCH_SPEED - MIN_LAUNCH_SPEED) * power01;
      const speed = baseSpeed * weapon.speedMultiplier;
      const vx = Math.cos(muzzle.angleRad) * speed;
      const vy = Math.sin(muzzle.angleRad) * speed;
      const sprite = this.w(
        this.add.image(muzzle.x, muzzle.y, weapon.textureKey).setScale(weapon.spriteScale).setRotation(muzzle.angleRad).setDepth(32)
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
        sprite
      });
      this.audio.playSfx(
        "cannon_fire",
        0.78,
        shellType === "ap" ? 1.18 : shellType === "acid" ? 1.08 : shellType === "scatter" ? 1.05 : 0.96
      );
      this.cameras.main.shake(shellType === "ap" ? 150 : 120, shellType === "ap" ? 5e-3 : 4e-3);
      this.spawnBurstParticles(muzzle.x, muzzle.y, 12, Math.cos(muzzle.angleRad) * 180, Math.sin(muzzle.angleRad) * 180, true);
    }
    splitScatterShell(parent) {
      const baseAngle = Math.atan2(parent.vy, parent.vx);
      const baseSpeed = Math.hypot(parent.vx, parent.vy);
      const count = WEAPONS.scatter.bombletCount;
      const half = (count - 1) * 0.5;
      this.audio.playSfx("explosion", 0.48, 1.45);
      this.spawnBurstParticles(parent.x, parent.y, 14, parent.vx * 0.25, parent.vy * 0.25, true);
      this.spawnCallout(parent.x, parent.y - 26, "AIRBURST!", "#ff9b66");
      for (let i = 0; i < count; i++) {
        const offset = i - half;
        const bAngle = baseAngle + offset * 0.105;
        const bSpeed = baseSpeed * (0.92 + (half - Math.abs(offset)) * 0.04);
        const bvx = Math.cos(bAngle) * bSpeed;
        const bvy = Math.sin(bAngle) * bSpeed;
        const sprite = this.w(
          this.add.image(parent.x, parent.y, "shell-scatter").setScale(0.095).setTint(16755285).setRotation(bAngle).setDepth(32)
        );
        this.projectiles.push({
          active: true,
          owner: parent.owner,
          shellType: "scatter",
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
          sprite
        });
      }
      parent.active = false;
      parent.sprite.destroy();
    }
    updateProjectiles(dt) {
      if (this.projectiles.length === 0) return;
      const gp = this.readGamepadInput();
      const spaceDown = this.keys.space.isDown || gp.fireHeld;
      const spaceJustPressed = spaceDown && !this.spaceWasDown;
      this.spaceWasDown = spaceDown;
      const manualSplitRequested = spaceJustPressed || this.splitClickQueued;
      this.splitClickQueued = false;
      let turnOwner = this.phase === "player_projectile" ? "player" : "enemy";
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
        if (p.shellType === "scatter" && !p.isBomblet && !p.hasSplit) {
          const canManualSplit = p.owner === "player" && p.age >= 0.14 && manualSplitRequested;
          const autoApexSplit = p.age >= 0.24 && p.vy >= 35 || p.age >= 0.62;
          if (canManualSplit || autoApexSplit) {
            this.splitScatterShell(p);
            this.projectiles.splice(i, 1);
            continue;
          }
        }
        p.trailTimer += dt;
        const trailInterval = p.shellType === "ap" ? 0.015 : p.shellType === "acid" ? 0.018 : p.isBomblet ? 0.032 : 0.024;
        if (p.trailTimer >= trailInterval) {
          p.trailTimer = 0;
          if (p.shellType === "ap") {
            this.spawnParticle("spark-dot", p.x, p.y, -p.vx * 0.04, -p.vy * 0.04, 0.28, 0.55, 0.08, 0, 7070463);
          } else if (p.shellType === "acid") {
            this.spawnParticle(
              "acid-drop",
              p.x + (Math.random() - 0.5) * 6,
              p.y + (Math.random() - 0.5) * 6,
              -p.vx * 0.05 + (Math.random() - 0.5) * 24,
              -p.vy * 0.05 + 14 + Math.random() * 20,
              0.34,
              0.65,
              0.12,
              0.35,
              8257354
            );
            if (Math.random() < 0.5) {
              this.spawnParticle("smoke-puff", p.x, p.y, (Math.random() - 0.5) * 16, -14, 0.36, 0.28, 0.65, -0.05, 5093422);
            }
          } else {
            this.spawnParticle(
              "smoke-puff",
              p.x,
              p.y,
              (Math.random() - 0.5) * 18,
              -12 - Math.random() * 14,
              p.isBomblet ? 0.34 : 0.45,
              p.isBomblet ? 0.24 : 0.35,
              p.isBomblet ? 0.55 : 0.85,
              0,
              p.isBomblet ? 10255208 : 9076082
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
          if (p.x < -90 || p.x > WORLD_W + 90 || p.y > WORLD_H + 60) {
            if (this.projectiles.length === 1) {
              this.lastImpactX = import_phaser3.default.Math.Clamp(p.x, 200, WORLD_W - 200);
              this.lastImpactY = import_phaser3.default.Math.Clamp(p.y, 160, 680);
              this.spawnCallout(
                import_phaser3.default.Math.Clamp(p.x, 80, WORLD_W - 80),
                import_phaser3.default.Math.Clamp(p.y, 120, WORLD_H - 120),
                "SHOT LOST",
                "#d8c3a5"
              );
            }
            p.active = false;
            p.sprite.destroy();
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          }
          if (p.shellType === "acid") {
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
          const hitContainer = this.checkContainerCollision(p);
          if (hitContainer) {
            if (p.shellType === "ap" && p.penetrationLeft > 0) {
              if (!p.piercedContainers.includes(hitContainer.id)) {
                p.piercedContainers.push(hitContainer.id);
                this.damageSingleContainer(hitContainer, weapon.containerDirectDmg, p.x, p.y);
                p.penetrationLeft -= 40;
                p.vx *= 0.88;
                p.vy *= 0.88;
                this.audio.playSfx("ricochet", 0.55, 1.35);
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
          const hitSupport = this.checkSupportCollision(p);
          if (hitSupport) {
            if (p.shellType === "ap" && p.penetrationLeft > 0) {
              if (!p.piercedSupports.includes(hitSupport.id)) {
                p.piercedSupports.push(hitSupport.id);
                this.damageSingleSupport(hitSupport, weapon.containerDirectDmg, p.x, p.y);
                p.penetrationLeft -= 28;
                p.vx *= 0.92;
                p.vy *= 0.92;
                this.audio.playSfx("ricochet", 0.5, 1.4);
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
          const hitArmored = this.checkArmoredBlockCollision(p);
          if (hitArmored) {
            if (p.shellType === "ap" && p.penetrationLeft > 0) {
              if (!p.piercedArmoredBlocks.includes(hitArmored.id)) {
                p.piercedArmoredBlocks.push(hitArmored.id);
                this.damageSingleArmoredBlock(hitArmored, Math.round(weapon.containerDirectDmg * 1.18), p.x, p.y);
                p.penetrationLeft -= Math.min(82, Math.max(36, hitArmored.width * 1.05));
                p.vx *= 0.9;
                p.vy *= 0.9;
                this.audio.playSfx("ricochet", 0.65, 0.8);
                this.spawnBurstParticles(p.x, p.y, 12, -p.vx * 0.15, -p.vy * 0.15, true);
                this.spawnCallout(p.x, p.y - 34, "ARMOR BREACH!", "#58d5ff");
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
          const hitBarrierSeg = this.checkBarrierSegmentCollision(p);
          if (hitBarrierSeg) {
            if (p.shellType === "ap" && p.penetrationLeft > 0) {
              if (!p.piercedBarrierSegments.includes(hitBarrierSeg.id)) {
                p.piercedBarrierSegments.push(hitBarrierSeg.id);
                this.damageSingleBarrierSegment(hitBarrierSeg, 62, p.x, p.y);
                p.penetrationLeft -= Math.min(95, hitBarrierSeg.width * 0.85);
                p.vx *= 0.9;
                p.vy *= 0.9;
                this.audio.playSfx("ricochet", 0.65, 0.86);
                this.spawnBurstParticles(p.x, p.y, 12, -p.vx * 0.15, -p.vy * 0.15, true);
                this.spawnCallout(p.x, p.y - 34, "PIERCING!", "#58d5ff");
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
          if (p.y >= 0) {
            const spd = Math.hypot(p.vx, p.vy) || 1;
            const nx = p.vx / spd;
            const ny = p.vy / spd;
            const probeX = p.shellType === "ap" ? p.x + nx * (weapon.boreRadius + 1) : p.x;
            const probeY = p.shellType === "ap" ? p.y + ny * (weapon.boreRadius + 1) : p.y;
            const mat = this.terrain.getMaterialAt(probeX, probeY);
            if (mat !== 0) {
              if (p.shellType === "ap" && mat !== 2 && p.penetrationLeft > 0) {
                const stepDist = Math.hypot(p.x - prevX, p.y - prevY);
                const boreRes = this.terrain.carveBoreSegment(prevX, prevY, p.x, p.y, weapon.boreRadius, true);
                if (!p.inSolid) {
                  p.inSolid = true;
                  this.audio.playSfx("ricochet", 0.65, boreRes.hitArmored ? 0.8 : boreRes.hitBarrier ? 0.86 : 1.15);
                  this.spawnBurstParticles(probeX, probeY, 12, -p.vx * 0.15, -p.vy * 0.15, true);
                  if (boreRes.hitArmored && p.boredDistance < 8) {
                    this.spawnCallout(probeX, probeY - 34, "ARMOR BREACH!", "#58d5ff");
                  } else if (boreRes.hitBarrier && p.boredDistance < 6) {
                    this.spawnCallout(probeX, probeY - 34, "PIERCING!", "#58d5ff");
                  }
                } else if (Math.random() < 0.35) {
                  this.spawnParticle("spark-dot", p.x, p.y, -p.vx * 0.15, -p.vy * 0.15, 0.25, 0.65, 0.1, 0.4, 8053503);
                }
                p.penetrationLeft -= stepDist * (mat === 4 ? 1.05 : mat === 3 ? 1 : 0.95);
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
        this.spawnCallout(b.x, b.topY - 20, "BARRIER BREACHED!", "#58d5ff");
      }
      if (this.projectiles.length === 0) {
        this.endProjectileTurn(turnOwner === "player" ? "enemy" : "player");
      }
    }
    checkArmoredBlockCollision(p) {
      for (const ab of this.armoredBlocks) {
        if (ab.hp <= 0) continue;
        if (Math.abs(p.x - ab.x) <= ab.width * 0.5 && p.y >= ab.y - ab.height && p.y <= ab.y) {
          return ab;
        }
      }
      return null;
    }
    checkBarrierSegmentCollision(p) {
      for (const seg of this.barrierSegments) {
        if (seg.hp <= 0) continue;
        if (Math.abs(p.x - seg.x) <= seg.width * 0.5 && p.y >= seg.y - seg.height && p.y <= seg.y) {
          return seg;
        }
      }
      return null;
    }
    checkSupportCollision(p) {
      for (const s of this.supports) {
        if (s.hp <= 0) continue;
        if (Math.abs(p.x - s.x) <= s.width * 0.5 && p.y >= s.y - s.height && p.y <= s.y) {
          return s;
        }
      }
      return null;
    }
    checkContainerCollision(p) {
      for (const c of this.containers) {
        if (c.hp <= 0) continue;
        if (Math.abs(p.x - c.x) <= c.width * 0.5 && p.y >= c.y - c.height && p.y <= c.y) {
          return c;
        }
      }
      return null;
    }
    checkBarrelCollision(p) {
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
    applyBarrelRicochet(p, b) {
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
      const deflect = import_phaser3.default.Math.DegToRad((Math.random() > 0.5 ? 1 : -1) * (7 + Math.random() * 11));
      const newAngle = Math.atan2(rvy, rvx) + deflect;
      p.vx = Math.cos(newAngle) * speed;
      p.vy = Math.sin(newAngle) * speed;
      p.x += nx * 10;
      p.y += ny * 10;
      p.ricochetCount += 1;
      p.ricochetCooldown = 0.08;
      this.audio.playSfx("ricochet", 0.8, 0.94 + Math.random() * 0.16);
      this.spawnBurstParticles(p.x, p.y, 14, nx * 160, ny * 160, true);
      this.spawnCallout(b.x, b.y - b.height - 16, "RICOCHET!", "#ffd166");
      this.tweens.add({
        targets: b.sprite,
        angle: nx * 9,
        duration: 90,
        yoyo: true,
        ease: "Sine.easeOut"
      });
    }
    checkTankHit(p, tank) {
      if (tank.hp <= 0) return false;
      if (tank.id === p.owner && p.age < 0.14) return false;
      const cx = tank.x;
      const cy = tank.y - 22;
      return Math.abs(p.x - cx) <= 44 && Math.abs(p.y - cy) <= 24;
    }
    detonateProjectile(p, x, y, directTank, hitReinforcedSurface = false, directBarrel = null, directArmored = null) {
      const weapon = WEAPONS[p.shellType];
      const isAcid = p.shellType === "acid";
      const craterRadius = p.shellType === "scatter" && !p.isBomblet ? 40 : weapon.craterRadius;
      this.lastImpactX = import_phaser3.default.Math.Clamp(x, 260, WORLD_W - 260);
      this.lastImpactY = import_phaser3.default.Math.Clamp(y, 160, 680);
      const craterRes = this.terrain.carveCrater(x, y, craterRadius, p.shellType);
      if (isAcid) {
        const outerRing = this.w(
          this.add.image(x, y, "acid-ring").setScale(0.22).setAlpha(0.96).setDepth(45)
        );
        this.tweens.add({
          targets: outerRing,
          scale: weapon.splashMaxRange * 2 / 128,
          alpha: 0,
          duration: 420,
          ease: "Cubic.easeOut",
          onComplete: () => outerRing.destroy()
        });
        const innerSplash = this.w(
          this.add.image(x, y, "acid-drop").setScale(3.6).setAlpha(0.95).setTint(11075424).setDepth(45)
        );
        this.tweens.add({
          targets: innerSplash,
          scale: 7.2,
          alpha: 0,
          duration: 280,
          ease: "Quad.easeOut",
          onComplete: () => innerSplash.destroy()
        });
        this.audio.playSfx("acid_splash", 0.85, 0.94 + Math.random() * 0.12);
        this.cameras.main.shake(150, 5e-3);
        this.spawnAcidSplashParticles(x, y, 36, false);
        this.applyAcidBarrelMelt(x, y, weapon.splashMaxRange, directBarrel);
      } else {
        const boomScale = p.isBomblet ? 0.24 : p.shellType === "he" ? 0.44 : 0.3;
        const boom = this.w(this.add.sprite(x, y, "explosion-anim").setScale(boomScale).setDepth(45));
        if (p.shellType === "ap") boom.setTint(10284799);
        boom.play("explode");
        boom.once("animationcomplete", () => boom.destroy());
        this.audio.playSfx("explosion", p.isBomblet ? 0.52 : 0.85, p.isBomblet ? 1.28 : 1);
        if (hitReinforcedSurface || craterRes.touchedArmored) {
          this.audio.playSfx("ricochet", 0.48, directArmored || craterRes.touchedArmored ? 0.7 : 0.78);
        }
        if ((directArmored || craterRes.touchedArmored) && p.shellType !== "ap" && !p.isBomblet) {
          this.spawnCallout(x, y - 36, "ARMOR RESIST!", "#b8d0e8");
          this.spawnBurstParticles(x, y, 10, 0, -170, true);
        }
        this.cameras.main.shake(p.isBomblet ? 120 : 220, p.isBomblet ? 45e-4 : 9e-3);
        this.spawnBurstParticles(x, y, p.isBomblet ? 10 : 22, 0, -140, true);
        this.spawnScrapDebris(x, y, p.isBomblet ? 3 : 7, p.isBomblet ? 190 : 260);
      }
      this.applySplashDamage(this.player, x, y, p.owner, p.shellType, directTank === this.player);
      this.applySplashDamage(this.enemy, x, y, p.owner, p.shellType, directTank === this.enemy);
      this.applySupportSplashDamage(x, y, p.shellType);
      this.applyContainerSplashDamage(x, y, p.shellType);
      this.applyArmoredBlockSplashDamage(x, y, p.shellType, directArmored);
      this.applyBarrierSegmentSplashDamage(x, y, p.shellType);
    }
    applyAcidBarrelMelt(bx, by, splashRange, directBarrel) {
      let meltedCount = 0;
      for (let i = this.barrels.length - 1; i >= 0; i--) {
        const b = this.barrels[i];
        const clampedX = import_phaser3.default.Math.Clamp(bx, b.x - b.width * 0.5, b.x + b.width * 0.5);
        const clampedY = import_phaser3.default.Math.Clamp(by, b.y - b.height, b.y);
        const dist = Math.hypot(bx - clampedX, by - clampedY);
        if (b === directBarrel || dist <= splashRange) {
          this.meltBarrelAt(i);
          meltedCount++;
        }
      }
      if (meltedCount > 0) {
        this.audio.playSfx("acid_melt", 0.82, 0.94 + Math.random() * 0.12);
      }
    }
    meltBarrelAt(index) {
      const b = this.barrels[index];
      const cx = b.x;
      const cy = b.y - b.height * 0.5;
      const spr = b.sprite;
      this.barrels.splice(index, 1);
      this.spawnAcidSplashParticles(cx, cy, 22, true);
      this.spawnCallout(cx, b.y - b.height - 18, "BARREL MELTED!", "#7dff4a");
      spr.setTint(8978253);
      this.tweens.add({
        targets: spr,
        scaleY: 0.02,
        scaleX: 0.28,
        alpha: 0,
        duration: 240,
        ease: "Quad.easeIn",
        onComplete: () => spr.destroy()
      });
    }
    spawnAcidSplashParticles(x, y, count, meltingMetal) {
      for (let i = 0; i < count; i++) {
        const ang = -Math.PI * (0.05 + Math.random() * 0.9) + (Math.random() - 0.5) * 0.6;
        const spd = 65 + Math.random() * 210;
        const isFume = i % 3 === 0;
        const isSlag = meltingMetal && i % 5 === 0;
        this.spawnParticle(
          isFume ? "smoke-puff" : "acid-drop",
          x + (Math.random() - 0.5) * 18,
          y + (Math.random() - 0.5) * 18,
          Math.cos(ang) * spd,
          Math.sin(ang) * spd - (isFume ? 45 : 30),
          isFume ? 0.55 + Math.random() * 0.35 : 0.42 + Math.random() * 0.32,
          isFume ? 0.45 : 0.95,
          isFume ? 1.35 : 0.18,
          isFume ? -0.18 : 0.85,
          isSlag ? 3095338 : isFume ? 5688370 : i % 2 === 0 ? 10223444 : 6021160
        );
      }
    }
    hasCollapsibleAbove(x, topY, width, excludeObj) {
      return this.containers.some(
        (other) => other !== excludeObj && other.hp > 0 && other.y <= topY + 10 && Math.abs(other.x - x) < (width + other.width) * 0.44
      ) || this.supports.some(
        (other) => other !== excludeObj && other.hp > 0 && other.y <= topY + 10 && Math.abs(other.x - x) < (width + other.width) * 0.44
      ) || this.armoredBlocks.some(
        (other) => other !== excludeObj && other.hp > 0 && other.y <= topY + 10 && Math.abs(other.x - x) < (width + other.width) * 0.44
      ) || this.barrierSegments.some(
        (other) => other !== excludeObj && other.hp > 0 && other.y <= topY + 10 && Math.abs(other.x - x) < (width + other.width) * 0.44
      );
    }
    damageSingleSupport(s, dmg, bx, by) {
      const idx = this.supports.indexOf(s);
      if (idx === -1 || s.hp <= 0) return;
      s.hp = Math.max(0, s.hp - dmg);
      if (s.hp <= 0) {
        const hadAbove = this.hasCollapsibleAbove(s.x, s.y - s.height, s.width, s);
        this.destroySupportAt(idx);
        if (hadAbove) {
          this.spawnCallout(bx, by - 64, "SUPPORT COLLAPSED!", "#ffae42");
        }
      } else {
        const ratio = import_phaser3.default.Math.Clamp(s.hp / s.maxHp, 0, 1);
        s.sprite.setTint(ratio < 0.5 ? 10258552 : 13154474);
        s.hpBg.setVisible(true);
        s.hpBar.setVisible(true).setScale(ratio, 1);
      }
    }
    applySupportSplashDamage(bx, by, shellType) {
      const weapon = WEAPONS[shellType];
      const maxRange = weapon.containerMaxRange;
      let triggeredCollapse = false;
      for (let i = this.supports.length - 1; i >= 0; i--) {
        const s = this.supports[i];
        if (s.hp <= 0) continue;
        const clampedX = import_phaser3.default.Math.Clamp(bx, s.x - s.width * 0.5, s.x + s.width * 0.5);
        const clampedY = import_phaser3.default.Math.Clamp(by, s.y - s.height, s.y);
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
          const ratio = import_phaser3.default.Math.Clamp(s.hp / s.maxHp, 0, 1);
          s.sprite.setTint(ratio < 0.5 ? 10258552 : 13154474);
          s.hpBg.setVisible(true);
          s.hpBar.setVisible(true).setScale(ratio, 1);
        }
      }
      if (triggeredCollapse) {
        this.spawnCallout(bx, by - 64, "SUPPORT COLLAPSED!", "#ffae42");
      }
    }
    destroySupportAt(index) {
      const s = this.supports[index];
      const cx = s.x;
      const cy = s.y - s.height * 0.5;
      this.audio.playSfx("tank_shatter", 0.45, 1.32);
      this.spawnScrapDebris(cx, cy, 8, 280);
      this.spawnBurstParticles(cx, cy, 14, 0, -120, true);
      s.sprite.destroy();
      s.hpBg.destroy();
      s.hpBar.destroy();
      this.supports.splice(index, 1);
    }
    damageSingleContainer(c, dmg, bx, by) {
      const idx = this.containers.indexOf(c);
      if (idx === -1 || c.hp <= 0) return;
      c.hp = Math.max(0, c.hp - dmg);
      if (c.hp <= 0) {
        const hadAbove = this.hasCollapsibleAbove(c.x, c.y - c.height, c.width, c);
        this.destroyContainerAt(idx);
        if (hadAbove) {
          this.spawnCallout(bx, by - 64, "COLLAPSE!", "#ffae42");
        }
      } else {
        const ratio = import_phaser3.default.Math.Clamp(c.hp / c.maxHp, 0, 1);
        c.sprite.setTint(ratio < 0.5 ? 10258552 : 13154474);
        c.hpBg.setVisible(true);
        c.hpBar.setVisible(true).setScale(ratio, 1);
      }
    }
    applyContainerSplashDamage(bx, by, shellType) {
      const weapon = WEAPONS[shellType];
      const maxRange = weapon.containerMaxRange;
      let triggeredCollapse = false;
      for (let i = this.containers.length - 1; i >= 0; i--) {
        const c = this.containers[i];
        if (c.hp <= 0) continue;
        const clampedX = import_phaser3.default.Math.Clamp(bx, c.x - c.width * 0.5, c.x + c.width * 0.5);
        const clampedY = import_phaser3.default.Math.Clamp(by, c.y - c.height, c.y);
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
          const ratio = import_phaser3.default.Math.Clamp(c.hp / c.maxHp, 0, 1);
          c.sprite.setTint(ratio < 0.5 ? 10258552 : 13154474);
          c.hpBg.setVisible(true);
          c.hpBar.setVisible(true).setScale(ratio, 1);
        }
      }
      if (triggeredCollapse) {
        this.spawnCallout(bx, by - 64, "COLLAPSE!", "#ffae42");
      }
    }
    destroyContainerAt(index) {
      const c = this.containers[index];
      const cx = c.x;
      const cy = c.y - c.height * 0.5;
      this.audio.playSfx("tank_shatter", 0.5, 1.18);
      this.spawnScrapDebris(cx, cy, 10, 310);
      this.spawnBurstParticles(cx, cy, 16, 0, -130, true);
      c.sprite.destroy();
      c.hpBg.destroy();
      c.hpBar.destroy();
      this.containers.splice(index, 1);
    }
    damageSingleArmoredBlock(ab, dmg, bx, by) {
      const idx = this.armoredBlocks.indexOf(ab);
      if (idx === -1 || ab.hp <= 0) return;
      ab.hp = Math.max(0, ab.hp - dmg);
      if (ab.hp <= 0) {
        const hadAbove = this.hasCollapsibleAbove(ab.x, ab.y - ab.height, ab.width, ab);
        this.destroyArmoredBlockAt(idx);
        if (hadAbove) {
          this.spawnCallout(bx, by - 64, "ARMOR COLLAPSE!", "#9cb4c9");
        }
      } else {
        const ratio = import_phaser3.default.Math.Clamp(ab.hp / ab.maxHp, 0, 1);
        ab.sprite.setTint(ratio < 0.5 ? 10258552 : 13154474);
        ab.hpBg.setVisible(true);
        ab.hpBar.setVisible(true).setScale(ratio, 1);
      }
    }
    applyArmoredBlockSplashDamage(bx, by, shellType, directArmored = null) {
      const weapon = WEAPONS[shellType];
      const maxRange = weapon.containerMaxRange;
      const armorMult = shellType === "ap" ? 1.18 : shellType === "acid" ? 0.48 : 0.56;
      let triggeredCollapse = false;
      for (let i = this.armoredBlocks.length - 1; i >= 0; i--) {
        const ab = this.armoredBlocks[i];
        if (ab.hp <= 0) continue;
        const clampedX = import_phaser3.default.Math.Clamp(bx, ab.x - ab.width * 0.5, ab.x + ab.width * 0.5);
        const clampedY = import_phaser3.default.Math.Clamp(by, ab.y - ab.height, ab.y);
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
          const ratio = import_phaser3.default.Math.Clamp(ab.hp / ab.maxHp, 0, 1);
          ab.sprite.setTint(ratio < 0.5 ? 10258552 : 13154474);
          ab.hpBg.setVisible(true);
          ab.hpBar.setVisible(true).setScale(ratio, 1);
        }
      }
      if (triggeredCollapse) {
        this.spawnCallout(bx, by - 64, "ARMOR COLLAPSE!", "#9cb4c9");
      }
    }
    destroyArmoredBlockAt(index) {
      const ab = this.armoredBlocks[index];
      const cx = ab.x;
      const cy = ab.y - ab.height * 0.5;
      this.audio.playSfx("tank_shatter", 0.55, 0.96);
      this.spawnScrapDebris(cx, cy, 12, 320);
      this.spawnBurstParticles(cx, cy, 18, 0, -140, true);
      ab.sprite.destroy();
      ab.hpBg.destroy();
      ab.hpBar.destroy();
      this.armoredBlocks.splice(index, 1);
    }
    damageSingleBarrierSegment(seg, dmg, bx, by) {
      const idx = this.barrierSegments.indexOf(seg);
      if (idx === -1 || seg.hp <= 0) return;
      seg.hp = Math.max(0, seg.hp - dmg);
      if (seg.hp <= 0) {
        const hadAbove = this.hasCollapsibleAbove(seg.x, seg.y - seg.height, seg.width, seg);
        this.destroyBarrierSegmentAt(idx);
        if (hadAbove) {
          this.spawnCallout(bx, by - 64, "PILLAR COLLAPSE!", "#ffae42");
        }
      } else {
        const ratio = import_phaser3.default.Math.Clamp(seg.hp / seg.maxHp, 0, 1);
        seg.sprite.setTint(ratio < 0.5 ? 10258552 : 13154474);
        seg.hpBg.setVisible(true);
        seg.hpBar.setVisible(true).setScale(ratio, 1);
      }
    }
    applyBarrierSegmentSplashDamage(bx, by, shellType) {
      const weapon = WEAPONS[shellType];
      const maxRange = weapon.containerMaxRange;
      const mult = shellType === "acid" ? 0.65 : 1;
      let triggeredCollapse = false;
      for (let i = this.barrierSegments.length - 1; i >= 0; i--) {
        const seg = this.barrierSegments[i];
        if (seg.hp <= 0) continue;
        const clampedX = import_phaser3.default.Math.Clamp(bx, seg.x - seg.width * 0.5, seg.x + seg.width * 0.5);
        const clampedY = import_phaser3.default.Math.Clamp(by, seg.y - seg.height, seg.y);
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
          const ratio = import_phaser3.default.Math.Clamp(seg.hp / seg.maxHp, 0, 1);
          seg.sprite.setTint(ratio < 0.5 ? 10258552 : 13154474);
          seg.hpBg.setVisible(true);
          seg.hpBar.setVisible(true).setScale(ratio, 1);
        }
      }
      if (triggeredCollapse) {
        this.spawnCallout(bx, by - 64, "PILLAR COLLAPSE!", "#ffae42");
      }
    }
    destroyBarrierSegmentAt(index) {
      const seg = this.barrierSegments[index];
      const cx = seg.x;
      const cy = seg.y - seg.height * 0.5;
      this.audio.playSfx("tank_shatter", 0.62, 0.9);
      this.spawnScrapDebris(cx, cy, 14, 340);
      this.spawnBurstParticles(cx, cy, 20, 0, -150, true);
      seg.sprite.destroy();
      seg.hpBg.destroy();
      seg.hpBar.destroy();
      this.barrierSegments.splice(index, 1);
    }
    applySplashDamage(tank, bx, by, shooter, shellType, isDirectHullHit) {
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
      if (shooter === "player" && tank.id === "enemy") {
        this.stats.playerDamageDealt += dmg;
        if (direct) this.stats.playerDirectHits += 1;
      }
      const label = shellType === "acid" ? direct ? `ACID SPLASH! -${dmg}` : `ACID -${dmg}` : direct && shellType === "ap" ? `ARMOR PIERCED! -${dmg}` : direct ? `DIRECT HIT! -${dmg}` : `-${dmg}`;
      const color = shellType === "acid" ? "#7dff4a" : shellType === "ap" && direct ? "#58d5ff" : direct ? "#ff7043" : "#ffd166";
      this.spawnCallout(tank.x, tank.y - 78, label, color);
      if (tank.hp <= 0) {
        this.shatterTank(tank);
      }
    }
    shatterTank(tank) {
      this.audio.playSfx("tank_shatter", 0.92);
      this.cameras.main.shake(420, 0.016);
      const bigBoom = this.w(this.add.sprite(tank.x, tank.y - 24, "explosion-anim").setScale(0.62).setDepth(48));
      bigBoom.play("explode");
      bigBoom.once("animationcomplete", () => bigBoom.destroy());
      this.spawnScrapDebris(tank.x, tank.y - 18, 18, 420);
      this.spawnBurstParticles(tank.x, tank.y - 20, 32, 0, -180, true);
    }
    endProjectileTurn(nextTurn) {
      for (const pr of this.projectiles) {
        pr.sprite.destroy();
      }
      this.projectiles = [];
      this.pendingNextTurn = nextTurn;
      this.settleTimer = 0.65;
      this.phase = "settling";
    }
    triggerGameOver() {
      this.phase = "gameover";
      this.screen = "gameover";
      this.audio.stopEngine();
      setTouchControls(false);
      const playerWon = this.enemy.hp <= 0 && this.player.hp > 0;
      this.stats.winner = playerWon ? "player" : "enemy";
      this.audio.playSfx(playerWon ? "victory" : "defeat", 0.8);
      void loadSavedStats().then((saved) => {
        const next = {
          wins: saved.wins + (playerWon ? 1 : 0),
          losses: saved.losses + (playerWon ? 0 : 1),
          bestTurns: playerWon && (saved.bestTurns === null || this.turnNumber < saved.bestTurns) ? this.turnNumber : saved.bestTurns
        };
        return saveStats(next);
      });
    }
    getContainerTopUnder(x, footY, halfW) {
      let bestTop = null;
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
    updateBarrierPhysics(dt) {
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
    updateCollapsiblePropsPhysics(dt) {
      const items = [];
      for (const s of this.supports) {
        if (s.hp > 0) items.push({ kind: "support", obj: s });
      }
      for (const c of this.containers) {
        if (c.hp > 0) items.push({ kind: "container", obj: c });
      }
      for (const ab of this.armoredBlocks) {
        if (ab.hp > 0) items.push({ kind: "armored", obj: ab });
      }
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
            if (item.kind === "container") {
              item.obj.tiltAngle = 0;
              if (fallDist > 16) this.handleContainerSlam(item.obj, fallDist);
            } else if (item.kind === "armored") {
              if (fallDist > 20) this.handleHeavyBlockSlam(item.obj, fallDist, 0.18, 22);
            } else {
              if (fallDist > 20) this.handleHeavyBlockSlam(item.obj, fallDist, 0.45, 14);
            }
          } else {
            obj.y = supportY;
            obj.vy = 0;
            if (item.kind === "container") {
              item.obj.tiltAngle = import_phaser3.default.Math.Linear(item.obj.tiltAngle, 0, Math.min(1, dt * 14));
            }
          }
        } else {
          if (obj.grounded) {
            obj.grounded = false;
            obj.fallStartY = obj.y;
          }
          obj.vy += GRAVITY * dt;
          obj.y += obj.vy * dt;
          if (item.kind === "container") {
            const targetTilt = (item.obj.id % 2 === 0 ? 1 : -1) * 0.05;
            item.obj.tiltAngle = import_phaser3.default.Math.Linear(item.obj.tiltAngle, targetTilt, Math.min(1, dt * 5));
          }
          if (obj.y >= supportY && obj.vy > 0) {
            obj.y = supportY;
            const fallDist = obj.y - obj.fallStartY;
            obj.grounded = true;
            obj.vy = 0;
            if (item.kind === "container") {
              item.obj.tiltAngle = 0;
              if (fallDist > 16) this.handleContainerSlam(item.obj, fallDist);
            } else if (item.kind === "armored") {
              if (fallDist > 20) this.handleHeavyBlockSlam(item.obj, fallDist, 0.18, 22);
            } else {
              if (fallDist > 20) this.handleHeavyBlockSlam(item.obj, fallDist, 0.45, 14);
            }
          }
          if (obj.y > BEDROCK_Y) {
            obj.y = BEDROCK_Y;
            obj.grounded = true;
            obj.vy = 0;
            if (item.kind === "container") item.obj.tiltAngle = 0;
          }
        }
        if (obj.hp > 0) {
          if (item.kind === "container") {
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
    handleHeavyBlockSlam(blk, fallDist, dmgFactor, crushDmg) {
      this.audio.playSfx("tank_land", 0.68, 0.72);
      this.cameras.main.shake(110, 45e-4);
      this.spawnBurstParticles(blk.x, blk.y, 12, 0, -55, true);
      if (fallDist > 24) {
        const slamDmg = Math.min(30, Math.round(fallDist * dmgFactor));
        blk.hp = Math.max(0, blk.hp - slamDmg);
        if (blk.hp > 0) {
          const ratio = import_phaser3.default.Math.Clamp(blk.hp / blk.maxHp, 0, 1);
          blk.sprite.setTint(ratio < 0.5 ? 10258552 : 13154474);
          blk.hpBg.setVisible(true);
          blk.hpBar.setVisible(true).setScale(ratio, 1);
        }
        for (const tank of [this.player, this.enemy]) {
          if (tank.hp > 0 && Math.abs(tank.x - blk.x) < blk.width * 0.5 + 24 && Math.abs(tank.y - blk.y) < 42) {
            tank.hp = Math.max(0, tank.hp - crushDmg);
            this.spawnCallout(tank.x, tank.y - 78, `CRUSHED! -${crushDmg}`, "#ff7043");
            if (tank.hp <= 0) {
              this.shatterTank(tank);
            }
          }
        }
      }
    }
    handleContainerSlam(c, fallDist) {
      this.audio.playSfx("tank_land", 0.65, 0.78);
      this.cameras.main.shake(95, 38e-4);
      this.spawnBurstParticles(c.x, c.y, 12, 0, -55, true);
      if (fallDist > 26) {
        const slamDmg = Math.min(34, Math.round(fallDist * 0.24));
        c.hp = Math.max(0, c.hp - slamDmg);
        if (c.hp > 0) {
          const ratio = import_phaser3.default.Math.Clamp(c.hp / c.maxHp, 0, 1);
          c.sprite.setTint(ratio < 0.5 ? 10258552 : 13154474);
          c.hpBg.setVisible(true);
          c.hpBar.setVisible(true).setScale(ratio, 1);
        }
        for (const tank of [this.player, this.enemy]) {
          if (tank.hp > 0 && Math.abs(tank.x - c.x) < c.width * 0.5 + 24 && Math.abs(tank.y - c.y) < 38) {
            const crushDmg = 18;
            tank.hp = Math.max(0, tank.hp - crushDmg);
            this.spawnCallout(tank.x, tank.y - 78, `CRUSHED! -${crushDmg}`, "#ff7043");
            if (tank.hp <= 0) {
              this.shatterTank(tank);
            }
          }
        }
      }
    }
    updateAmbientWindVfx(dt) {
      const absW = Math.abs(this.windAccel);
      if (absW < 4 || this.screen !== "playing") return;
      const strength01 = import_phaser3.default.Math.Clamp(absW / WIND_ACCEL_MAX, 0.12, 1);
      const cam = this.cameras.main;
      const viewLeft = cam.worldView.x;
      const viewTop = cam.worldView.y;
      const viewW = cam.worldView.width || 1280;
      const viewH = cam.worldView.height || 720;
      const dir = this.windAccel > 0 ? 1 : -1;
      const streakInterval = import_phaser3.default.Math.Clamp(0.15 - strength01 * 0.105, 0.04, 0.15);
      this.windStreakTimer += dt;
      if (this.windStreakTimer >= streakInterval) {
        this.windStreakTimer = 0;
        const startX = dir > 0 ? viewLeft - 40 + Math.random() * viewW * 0.72 : viewLeft + viewW * 0.28 + Math.random() * (viewW * 0.72 + 40);
        const startY = viewTop + 35 + Math.random() * Math.max(220, viewH * 0.72);
        const speedX = this.windAccel * 3.6 + dir * (90 + strength01 * 90);
        const speedY = (Math.random() - 0.5) * 20;
        const sx = 0.75 + strength01 * 1.15;
        const sy = 0.7 + strength01 * 0.35;
        this.spawnParticle(
          "wind-streak",
          startX,
          startY,
          speedX,
          speedY,
          0.55 + Math.random() * 0.45,
          sx,
          sx * 0.8,
          0,
          16773849,
          {
            startScaleY: sy,
            endScaleY: sy * 0.65,
            startAlpha: 0.48 + strength01 * 0.34,
            rotation: Math.atan2(speedY, speedX)
          }
        );
      }
      const dustInterval = import_phaser3.default.Math.Clamp(0.18 - strength01 * 0.12, 0.055, 0.18);
      this.dustTimer += dt;
      if (this.dustTimer >= dustInterval) {
        this.dustTimer = 0;
        const startX = dir > 0 ? viewLeft + Math.random() * viewW * 0.65 : viewLeft + viewW * (0.35 + Math.random() * 0.65);
        const startY = viewTop + 45 + Math.random() * Math.max(220, viewH - 150);
        const speedX = this.windAccel * 2.9 + dir * (55 + strength01 * 45);
        const sc = 0.65 + Math.random() * 0.5;
        this.spawnParticle(
          "dust-mote",
          startX,
          startY,
          speedX,
          (Math.random() - 0.5) * 22,
          0.95 + Math.random() * 0.7,
          sc,
          sc * 0.55,
          0,
          16443853,
          { startAlpha: 0.62 + strength01 * 0.28 }
        );
      }
    }
    updateTankPhysics(tank, dt) {
      if (tank.hp <= 0) return;
      const support = this.terrain.querySupport(tank.x, tank.y, 44, 38);
      const cTop = this.getContainerTopUnder(tank.x, tank.y, 34);
      const groundY = cTop !== null && cTop < support.groundY ? cTop : support.groundY;
      const slopeAngle = cTop !== null && cTop < support.groundY ? 0 : support.slopeAngle;
      const supported = groundY <= tank.y + 4;
      if (supported && tank.vy >= 0) {
        if (!tank.grounded) {
          const fallDist = tank.y - tank.fallStartY;
          tank.grounded = true;
          tank.vy = 0;
          if (fallDist > 26) {
            this.audio.playSfx("tank_land", 0.72);
            this.cameras.main.shake(100, 3e-3);
            this.spawnBurstParticles(tank.x, tank.y, 10, 0, -60, false);
          }
        }
        tank.y = groundY;
        tank.slopeAngle = import_phaser3.default.Math.Linear(tank.slopeAngle, slopeAngle, Math.min(1, dt * 14));
      } else {
        if (tank.grounded) {
          tank.grounded = false;
          tank.fallStartY = tank.y;
        }
        tank.vy += GRAVITY * dt;
        tank.y += tank.vy * dt;
        tank.slopeAngle = import_phaser3.default.Math.Linear(tank.slopeAngle, 0, Math.min(1, dt * 5));
        const land = this.terrain.querySupport(tank.x, tank.y, 44, 4);
        const landCTop = this.getContainerTopUnder(tank.x, tank.y, 34);
        const landY = landCTop !== null && landCTop < land.groundY ? landCTop : land.groundY;
        if (landY <= tank.y + 3.5 && tank.vy > 0) {
          tank.y = landY;
          const fallDist = tank.y - tank.fallStartY;
          tank.grounded = true;
          tank.vy = 0;
          if (fallDist > 26) {
            this.audio.playSfx("tank_land", 0.72);
            this.cameras.main.shake(100, 3e-3);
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
    updateBarrelPhysics(dt) {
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
    updateTankDamageVfx(tank, dt) {
      if (tank.hp <= 0 || tank.hp > 68) return;
      const severe = tank.hp <= 36;
      const interval = severe ? 0.075 : 0.19;
      tank.smokeTimer += dt;
      if (tank.smokeTimer >= interval) {
        tank.smokeTimer = 0;
        const sx = tank.x + (Math.random() - 0.5) * 28;
        const sy = tank.y - 34;
        this.spawnParticle(
          "smoke-puff",
          sx,
          sy,
          (Math.random() - 0.5) * 22,
          -45 - Math.random() * 30,
          severe ? 0.85 : 0.65,
          severe ? 0.55 : 0.4,
          severe ? 1.45 : 1.05,
          -0.12,
          2235674
        );
        if (severe && Math.random() < 0.65) {
          this.spawnParticle(
            "spark-dot",
            sx,
            sy + 4,
            (Math.random() - 0.5) * 90,
            -65 - Math.random() * 70,
            0.35,
            0.6,
            0.1,
            0.6,
            16758861
          );
        }
      }
    }
    spawnParticle(tex, x, y, vx, vy, maxLife, startScale, endScale, gravityFactor, tint, opts) {
      const startScaleY = opts?.startScaleY ?? startScale;
      const endScaleY = opts?.endScaleY ?? endScale;
      const startAlpha = opts?.startAlpha ?? 1;
      const sprite = this.w(
        this.add.image(x, y, tex).setScale(startScale, startScaleY).setAlpha(startAlpha).setDepth(35)
      );
      if (opts?.rotation !== void 0) sprite.setRotation(opts.rotation);
      if (tint !== void 0) sprite.setTint(tint);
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
        gravityFactor
      });
    }
    spawnBurstParticles(x, y, count, biasVx, biasVy, withSparks) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 210;
        const isSpark = withSparks && i % 2 === 0;
        this.spawnParticle(
          isSpark ? "spark-dot" : "smoke-puff",
          x + (Math.random() - 0.5) * 14,
          y + (Math.random() - 0.5) * 14,
          Math.cos(ang) * spd + biasVx * 0.4,
          Math.sin(ang) * spd + biasVy * 0.4,
          isSpark ? 0.35 + Math.random() * 0.3 : 0.45 + Math.random() * 0.35,
          isSpark ? 0.85 : 0.6,
          isSpark ? 0.1 : 1.5,
          isSpark ? 0.75 : -0.1,
          isSpark ? 16756280 : 3813933
        );
      }
    }
    spawnScrapDebris(x, y, count, maxSpeed) {
      for (let i = 0; i < count; i++) {
        const frame = i % 4;
        const ang = -Math.PI * (0.15 + Math.random() * 0.7);
        const spd = 120 + Math.random() * maxSpeed;
        const sprite = this.w(
          this.add.image(x, y, "scrap-debris", frame).setScale(0.055 + Math.random() * 0.03).setDepth(36)
        );
        this.debris.push({
          sprite,
          vx: Math.cos(ang) * spd + (Math.random() - 0.5) * 90,
          vy: Math.sin(ang) * spd - 60,
          vr: (Math.random() - 0.5) * 10,
          life: 1.6 + Math.random() * 0.7,
          maxLife: 2.2
        });
      }
    }
    updateDebrisAndParticles(dt) {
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
          import_phaser3.default.Math.Linear(pt.startScaleX, pt.endScaleX, t),
          import_phaser3.default.Math.Linear(pt.startScaleY, pt.endScaleY, t)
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
    spawnCallout(x, y, text, color) {
      const label = this.w(
        this.add.text(x, y, text, {
          fontFamily: '"ChakraPetch", sans-serif',
          fontSize: "20px",
          fontStyle: "bold",
          color
        }).setOrigin(0.5, 0.5).setShadow(0, 2, "rgba(0,0,0,0.9)", 4).setDepth(60)
      );
      this.tweens.add({
        targets: label,
        y: y - 42,
        alpha: 0,
        duration: 1050,
        ease: "Cubic.easeOut",
        onComplete: () => label.destroy()
      });
    }
    updateCamera(dt) {
      const cam = this.cameras.main;
      const activeProjs = this.projectiles.filter((pr) => pr.active);
      if (this.screen === "title") {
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
        const leadX = import_phaser3.default.Math.Clamp(avx * 0.12, -160, 160);
        const leadY = import_phaser3.default.Math.Clamp(avy * 0.08, -100, 100);
        this.camTargetX = import_phaser3.default.Math.Clamp(cx + leadX, 340, WORLD_W - 340);
        this.camTargetY = import_phaser3.default.Math.Clamp(cy + leadY, -200, 680);
        const altFactor = minY < 220 ? import_phaser3.default.Math.Clamp((220 - minY) / 600, 0, 0.22) : 0;
        const spreadFactor = n > 1 ? import_phaser3.default.Math.Clamp((maxX - minX) / 1400, 0, 0.18) : 0;
        this.camZoomTarget = this.baseZoom * (1 - Math.max(altFactor, spreadFactor));
      } else if (this.phase === "settling") {
        this.camTargetX = import_phaser3.default.Math.Clamp(this.lastImpactX, 420, WORLD_W - 420);
        this.camTargetY = import_phaser3.default.Math.Clamp(this.lastImpactY - 60, 200, 680);
        this.camZoomTarget = this.baseZoom;
      } else if (this.phase === "ai_turn" || this.phase === "ai_projectile") {
        this.camTargetX = import_phaser3.default.Math.Clamp(this.enemy.x - 190, 420, WORLD_W - 420);
        this.camTargetY = import_phaser3.default.Math.Clamp(this.enemy.y - 110, 200, 680);
        this.camZoomTarget = this.baseZoom;
      } else {
        this.camTargetX = import_phaser3.default.Math.Clamp(this.player.x + 210, 420, WORLD_W - 420);
        this.camTargetY = import_phaser3.default.Math.Clamp(this.player.y - 110, 200, 680);
        this.camZoomTarget = this.baseZoom;
      }
      const lerpRate = activeProjs.length > 0 ? Math.min(1, dt * 8.5) : Math.min(1, dt * 4.5);
      const nextZoom = import_phaser3.default.Math.Linear(cam.zoom, this.camZoomTarget, Math.min(1, dt * 3.5));
      cam.setZoom(nextZoom);
      const curCx = cam.scrollX + cam.width * 0.5;
      const curCy = cam.scrollY + cam.height * 0.5;
      const nx = import_phaser3.default.Math.Linear(curCx, this.camTargetX, lerpRate);
      const ny = import_phaser3.default.Math.Linear(curCy, this.camTargetY, lerpRate);
      cam.centerOn(nx, ny);
    }
    drawAimGuide() {
      this.trajectoryGfx.clear();
      const show = this.screen === "playing" && this.phase === "player_aim";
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
          this.trajectoryGfx.fillStyle(1774093, alpha * 0.85);
          this.trajectoryGfx.fillCircle(gx, gy, r + 1.5);
          this.trajectoryGfx.fillStyle(weapon.colorNum, alpha);
          this.trajectoryGfx.fillCircle(gx, gy, r);
        }
        return;
      }
      this.chargeRing.setVisible(true);
      this.chargeRing.setPosition(muzzle.x, muzzle.y);
      this.chargeRing.setScale(1 + this.chargePower01 * 1.7);
      this.chargeRing.setAlpha(0.55 + this.chargePower01 * 0.4);
      this.chargeRing.setTint(
        this.selectedWeapon === "ap" ? 5821951 : this.selectedWeapon === "acid" ? 8257354 : this.chargePower01 > 0.78 ? 16731442 : weapon.colorNum
      );
      const power = import_phaser3.default.Math.Clamp(this.chargePower01, 0.08, 1);
      const baseSpeed = MIN_LAUNCH_SPEED + (MAX_LAUNCH_SPEED - MIN_LAUNCH_SPEED) * power;
      const speed = baseSpeed * weapon.speedMultiplier;
      let px = muzzle.x;
      let py = muzzle.y;
      let vx = Math.cos(muzzle.angleRad) * speed;
      let vy = Math.sin(muzzle.angleRad) * speed;
      const maxPreviewTime = (this.selectedWeapon === "ap" ? 0.55 : 0.4) + power * 1.18;
      const stepDt = 0.042;
      const points = [{ x: px, y: py }];
      const borePoints = [];
      let impactPoint = null;
      let splitPoint = null;
      let penLeft = weapon.penetrationBudget;
      let inBore = false;
      for (let t = stepDt; t <= maxPreviewTime; t += stepDt) {
        const subSteps = 3;
        const subDt = stepDt / subSteps;
        let hit = false;
        if (this.selectedWeapon === "scatter" && !splitPoint && (t >= 0.24 && vy >= 35 || t >= 0.62)) {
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
            if (this.selectedWeapon === "ap" && penLeft > 0) {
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
            if (this.selectedWeapon === "ap" && penLeft > 0) {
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
            if (this.selectedWeapon === "ap" && penLeft > 0) {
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
            if (this.selectedWeapon === "ap" && penLeft > 0) {
              if (!inBore) {
                inBore = true;
                impactPoint = { x: px, y: py };
              }
              penLeft -= Math.hypot(px - prevX, py - prevY) * 1;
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
              if (this.selectedWeapon === "ap" && mat !== 2 && penLeft > 0) {
                if (!inBore) {
                  inBore = true;
                  impactPoint = { x: px, y: py };
                }
                penLeft -= Math.hypot(px - prevX, py - prevY) * (mat === 4 ? 1.05 : 1);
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
      const arcColor = this.selectedWeapon === "ap" ? 5821951 : this.selectedWeapon === "acid" ? 8257354 : this.selectedWeapon === "scatter" ? 16747084 : power < 0.5 ? 16240486 : power < 0.82 ? 16749368 : 16732728;
      for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[i];
        const p1 = points[i + 1];
        const frac = i / Math.max(1, points.length - 1);
        const segAlpha = (1 - frac * 0.68) * 0.82;
        this.trajectoryGfx.lineStyle(4, 1774093, segAlpha * 0.65);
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
      for (let i = 1; i < points.length; i++) {
        const pt = points[i];
        const frac = i / Math.max(1, points.length - 1);
        const alpha = 0.96 - frac * 0.64;
        const radius = (this.selectedWeapon === "ap" ? 3.8 : 4.6) - frac * 1.8;
        this.trajectoryGfx.fillStyle(1774093, alpha * 0.85);
        this.trajectoryGfx.fillCircle(pt.x, pt.y, radius + 1.4);
        this.trajectoryGfx.fillStyle(i % 2 === 0 ? 16774612 : arcColor, alpha);
        this.trajectoryGfx.fillCircle(pt.x, pt.y, radius);
      }
      if (this.selectedWeapon === "ap" && borePoints.length > 0 && impactPoint) {
        this.trajectoryGfx.lineStyle(3, 10285311, 0.85);
        this.trajectoryGfx.beginPath();
        this.trajectoryGfx.moveTo(impactPoint.x, impactPoint.y);
        for (const bp of borePoints) {
          this.trajectoryGfx.lineTo(bp.x, bp.y);
        }
        this.trajectoryGfx.strokePath();
        const lastBp = borePoints[borePoints.length - 1];
        this.trajectoryGfx.fillStyle(5821951, 0.92);
        this.trajectoryGfx.fillCircle(lastBp.x, lastBp.y, 4.5);
      }
      if (this.selectedWeapon === "scatter" && splitPoint) {
        this.trajectoryGfx.lineStyle(3, 1774093, 0.9);
        this.trajectoryGfx.strokeCircle(splitPoint.x, splitPoint.y, 9);
        this.trajectoryGfx.lineStyle(2, 16757611, 0.95);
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
          this.trajectoryGfx.lineStyle(2, 16751462, 0.72);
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
          this.trajectoryGfx.fillStyle(16763781, 0.9);
          this.trajectoryGfx.fillCircle(bx, by, 3.2);
        }
      }
      if (impactPoint) {
        this.trajectoryGfx.lineStyle(3, 1774093, 0.85);
        this.trajectoryGfx.strokeCircle(impactPoint.x, impactPoint.y, 10);
        this.trajectoryGfx.lineStyle(2, arcColor, 0.95);
        this.trajectoryGfx.strokeCircle(impactPoint.x, impactPoint.y, 10);
        if (this.selectedWeapon === "he") {
          this.trajectoryGfx.lineStyle(1.5, arcColor, 0.45);
          this.trajectoryGfx.strokeCircle(impactPoint.x, impactPoint.y, 34);
        } else if (this.selectedWeapon === "acid") {
          this.trajectoryGfx.lineStyle(1.8, arcColor, 0.42);
          this.trajectoryGfx.strokeCircle(impactPoint.x, impactPoint.y, WEAPONS.acid.splashMaxRange);
        }
      }
    }
    syncHud() {
      const showSplitHint = this.phase === "player_projectile" && this.projectiles.some((pr) => pr.active && pr.owner === "player" && pr.shellType === "scatter" && !pr.isBomblet && !pr.hasSplit);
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
        showSplitHint
      );
    }
    getDebugState() {
      const firstProj = this.projectiles[0] ?? null;
      return {
        screen: this.screen,
        phase: this.phase,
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
          grounded: c.grounded
        })),
        supports: this.supports.map((s) => ({
          id: s.id,
          x: Math.round(s.x),
          y: Math.round(s.y),
          hp: s.hp,
          grounded: s.grounded
        })),
        armoredBlocks: this.armoredBlocks.map((ab) => ({
          id: ab.id,
          x: Math.round(ab.x),
          y: Math.round(ab.y),
          hp: ab.hp,
          style: ab.style,
          grounded: ab.grounded
        })),
        barrierSegments: this.barrierSegments.map((seg) => ({
          id: seg.id,
          level: seg.level,
          x: Math.round(seg.x),
          y: Math.round(seg.y),
          hp: seg.hp,
          grounded: seg.grounded
        })),
        barrels: this.barrels.map((b) => {
          const groundY = Math.round(this.terrain.getInitialHeight(b.x));
          return {
            id: b.id,
            x: Math.round(b.x),
            y: Math.round(b.y),
            groundY,
            elevationAboveGround: Math.round(groundY - b.y),
            grounded: b.grounded
          };
        }),
        player: {
          x: Math.round(this.player.x),
          y: Math.round(this.player.y),
          hp: Math.ceil(this.player.hp),
          angle: Math.round(this.player.barrelAngleDeg),
          grounded: this.player.grounded
        },
        enemy: {
          x: Math.round(this.enemy.x),
          y: Math.round(this.enemy.y),
          hp: Math.ceil(this.enemy.hp),
          angle: Math.round(this.enemy.barrelAngleDeg),
          grounded: this.enemy.grounded
        },
        projectile: firstProj ? {
          active: firstProj.active,
          shellType: firstProj.shellType,
          isBomblet: firstProj.isBomblet,
          x: Math.round(firstProj.x),
          y: Math.round(firstProj.y),
          vx: Math.round(firstProj.vx),
          vy: Math.round(firstProj.vy),
          ricochets: firstProj.ricochetCount
        } : null
      };
    }
    setPaused(p) {
      this.paused = p;
    }
    setTestParams(params) {
      if (params.mapVariant !== void 0 && params.mapVariant !== this.currentVariant) {
        if (this.screen === "playing") {
          this.restartMatch(params.mapVariant);
        } else {
          this.currentVariant = params.mapVariant;
          this.clearDynamicObjects();
          this.init();
          this.setupBattlefield();
        }
      }
      if (params.difficulty !== void 0) this.setDifficulty(params.difficulty);
      if (params.selectedWeapon !== void 0) this.selectPlayerWeapon(params.selectedWeapon);
      if (params.windAccel !== void 0) {
        this.windAccel = import_phaser3.default.Math.Clamp(params.windAccel, -WIND_ACCEL_MAX, WIND_ACCEL_MAX);
      }
      if (params.playerHp !== void 0) this.player.hp = params.playerHp;
      if (params.enemyHp !== void 0) this.enemy.hp = params.enemyHp;
      if (this.player.hp <= 0 || this.enemy.hp <= 0) {
        this.triggerGameOver();
      }
      this.syncHud();
    }
  };

  // src/main.ts
  async function boot() {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600))
      ]);
    } catch {
    }
    const battleScene = new BattleScene();
    const game = new import_phaser4.default.Game({
      type: import_phaser4.default.CANVAS,
      parent: "game-container",
      width: window.innerWidth || 1280,
      height: window.innerHeight || 720,
      backgroundColor: "#201914",
      scale: {
        mode: import_phaser4.default.Scale.RESIZE,
        autoCenter: import_phaser4.default.Scale.CENTER_BOTH
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [battleScene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      get state() {
        return battleScene.getDebugState();
      },
      sim(seconds) {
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
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLThZazVFUS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvQmF0dGxlU2NlbmUudHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9odWQudHMiLCAiLi4vc3JjL3dlYXBvbnMudHMiLCAiLi4vc3JjL3BsYXRmb3JtLnRzIiwgIi4uL3NyYy90ZXJyYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEJhdHRsZVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvQmF0dGxlU2NlbmUnO1xuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICB0cnkge1xuICAgIGF3YWl0IFByb21pc2UucmFjZShbXG4gICAgICBkb2N1bWVudC5mb250cy5yZWFkeSxcbiAgICAgIG5ldyBQcm9taXNlKChyZXNvbHZlKSA9PiBzZXRUaW1lb3V0KHJlc29sdmUsIDYwMCkpLFxuICAgIF0pO1xuICB9IGNhdGNoIHtcbiAgICAvLyBQcm9jZWVkIGV2ZW4gaWYgZm9udCByZWFkaW5lc3MgcmVqZWN0c1xuICB9XG5cbiAgY29uc3QgYmF0dGxlU2NlbmUgPSBuZXcgQmF0dGxlU2NlbmUoKTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQ0FOVkFTLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGggfHwgMTI4MCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCB8fCA3MjAsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzIwMTkxNCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuQ0VOVEVSX0JPVEgsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbYmF0dGxlU2NlbmVdLFxuICB9KTtcblxuICAvLyBXZWJHTCBjb250ZXh0IGxvc3Mgc2FmZXR5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBiYXR0bGVTY2VuZS5nZXREZWJ1Z1N0YXRlKCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwID0gMSAvIDYwO1xuICAgICAgY29uc3QgY291bnQgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgLyBzdGVwKSk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgICAgYmF0dGxlU2NlbmUuc3RlcFNpbXVsYXRpb24oc3RlcCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGJhdHRsZVNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGJhdHRsZVNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSxcbiAgICBzZXRUZXN0UGFyYW1zKHBhcmFtcykge1xuICAgICAgYmF0dGxlU2NlbmUuc2V0VGVzdFBhcmFtcyhwYXJhbXMpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEF1ZGlvQ29udHJvbGxlciB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IEdhbWVIdWQgfSBmcm9tICcuLi9odWQnO1xuaW1wb3J0IHsgbG9hZFNhdmVkU3RhdHMsIHNhdmVTdGF0cywgc2V0VG91Y2hDb250cm9scyB9IGZyb20gJy4uL3BsYXRmb3JtJztcbmltcG9ydCB7XG4gIEJFRFJPQ0tfWSxcbiAgRGVzdHJ1Y3RpYmxlVGVycmFpbixcbiAgR1JBVklUWSxcbiAgTUFQX1ZBUklBTlRTLFxuICBNQVhfTEFVTkNIX1NQRUVELFxuICBNSU5fTEFVTkNIX1NQRUVELFxuICBXT1JMRF9ILFxuICBXT1JMRF9XLFxufSBmcm9tICcuLi90ZXJyYWluJztcbmltcG9ydCB7XG4gIEFpRGlmZmljdWx0eSxcbiAgQXJtb3JlZEJsb2NrRW50aXR5LFxuICBCYXJyZWxPYnN0YWNsZSxcbiAgQmFycmllclNlZ21lbnQsXG4gIENvbnRhaW5lckJsb2NrLFxuICBHYW1lRGVidWdTdGF0ZSxcbiAgTWFwVmFyaWFudElkLFxuICBNYXRjaFN0YXRzLFxuICBQcm9qZWN0aWxlU3RhdGUsXG4gIFNjcmVlblN0YXRlLFxuICBTaGVsbFR5cGUsXG4gIFN1cHBvcnRCbG9jayxcbiAgVGFua1N0YXRlLFxuICBUdXJuUGhhc2UsXG4gIFdpbmRTdGF0ZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgV0VBUE9OUyB9IGZyb20gJy4uL3dlYXBvbnMnO1xuXG5jb25zdCBUQU5LX1NDQUxFID0gMC4zMjtcbmNvbnN0IEJBUlJFTF9TQ0FMRSA9IDAuMjU7XG5jb25zdCBCQVJSRUxfTVVaWkxFX0xFTiA9IDU2O1xuY29uc3QgVEFOS19NT1ZFX1NQRUVEID0gMTI1O1xuY29uc3QgQkFSUkVMX0FJTV9TUEVFRCA9IDQ4OyAvLyBkZWcvc1xuY29uc3QgVFVSTl9USU1FX0xJTUlUID0gMjU7IC8vIHNlY29uZHMgcGVyIHR1cm5cblxuY29uc3QgQ09OVEFJTkVSX1NDQUxFID0gMC4xOTtcbmNvbnN0IENPTlRBSU5FUl9XSURUSCA9IDk0O1xuY29uc3QgQ09OVEFJTkVSX0hFSUdIVCA9IDQyO1xuY29uc3QgQ09OVEFJTkVSX01BWF9IUCA9IDU1O1xuXG5jb25zdCBTVVBQT1JUX0RFRkFVTFRfV0lEVEggPSA5NjtcbmNvbnN0IFNVUFBPUlRfREVGQVVMVF9IRUlHSFQgPSA2NjtcbmNvbnN0IFNVUFBPUlRfTUFYX0hQID0gMzQ7XG5jb25zdCBTVVBQT1JUX1RFWF9CT0RZX1cgPSAzNjA7XG5jb25zdCBTVVBQT1JUX1RFWF9CT0RZX0ggPSAyNDg7XG5cbmNvbnN0IEFSTU9SRURfQkxPQ0tfTUFYX0hQID0gOTU7XG5jb25zdCBCQVJSSUVSX1NFR19NQVhfSFAgPSA4NTtcblxuY29uc3QgV0lORF9BQ0NFTF9NQVggPSAxMDU7IC8vIHB4L3NeMiAofjI0IE1QSClcblxuaW50ZXJmYWNlIERlYnJpc1BpZWNlIHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHZyOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgUGFydGljbGVEb3Qge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIHN0YXJ0U2NhbGVYOiBudW1iZXI7XG4gIGVuZFNjYWxlWDogbnVtYmVyO1xuICBzdGFydFNjYWxlWTogbnVtYmVyO1xuICBlbmRTY2FsZVk6IG51bWJlcjtcbiAgc3RhcnRBbHBoYTogbnVtYmVyO1xuICBncmF2aXR5RmFjdG9yOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBUYW5rVmlzdWFsIHtcbiAgaHVsbDogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBiYXJyZWw6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgaHBCZzogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgaHBCYXI6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG59XG5cbmV4cG9ydCBjbGFzcyBCYXR0bGVTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYXVkaW8hOiBBdWRpb0NvbnRyb2xsZXI7XG4gIHByaXZhdGUgdGVycmFpbiE6IERlc3RydWN0aWJsZVRlcnJhaW47XG4gIHByaXZhdGUgaHVkITogR2FtZUh1ZDtcbiAgcHJpdmF0ZSB1aUNhbWVyYSE6IFBoYXNlci5DYW1lcmFzLlNjZW5lMkQuQ2FtZXJhO1xuICBwcml2YXRlIHVpTGF5ZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuTGF5ZXI7XG5cbiAgcHJpdmF0ZSBzY3JlZW46IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwaGFzZTogVHVyblBoYXNlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBkaWZmaWN1bHR5OiBBaURpZmZpY3VsdHkgPSAndmV0ZXJhbic7XG4gIHByaXZhdGUgc2VsZWN0ZWRXZWFwb246IFNoZWxsVHlwZSA9ICdoZSc7XG4gIHByaXZhdGUgYWlTZWxlY3RlZFdlYXBvbjogU2hlbGxUeXBlID0gJ2hlJztcbiAgcHJpdmF0ZSB0dXJuTnVtYmVyID0gMTtcbiAgcHJpdmF0ZSB0dXJuVGltZUxlZnQgPSBUVVJOX1RJTUVfTElNSVQ7XG4gIHByaXZhdGUgcm91bmRTZWVkID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogMTAwMCk7XG4gIHByaXZhdGUgY3VycmVudFZhcmlhbnQ6IE1hcFZhcmlhbnRJZCA9IE1BUF9WQVJJQU5UU1tNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBNQVBfVkFSSUFOVFMubGVuZ3RoKV0uaWQ7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSB3aW5kQWNjZWwgPSAwO1xuICBwcml2YXRlIGR1c3RUaW1lciA9IDA7XG4gIHByaXZhdGUgd2luZFN0cmVha1RpbWVyID0gMDtcbiAgcHJpdmF0ZSBiYXJyaWVyQnJlYWNoQW5ub3VuY2VkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBiZ1NreVJlY3QhOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBwcml2YXRlIGJnRmFyITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlW107XG4gIHByaXZhdGUgYmdNaWQhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2VbXTtcbiAgcHJpdmF0ZSBiZ0hhemUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgdHJhamVjdG9yeUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBjaGFyZ2VSaW5nITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuXG4gIHByaXZhdGUgcGxheWVyITogVGFua1N0YXRlO1xuICBwcml2YXRlIGVuZW15ITogVGFua1N0YXRlO1xuICBwcml2YXRlIHBsYXllclZpcyE6IFRhbmtWaXN1YWw7XG4gIHByaXZhdGUgZW5lbXlWaXMhOiBUYW5rVmlzdWFsO1xuXG4gIHByaXZhdGUgYmFycmVsczogQmFycmVsT2JzdGFjbGVbXSA9IFtdO1xuICBwcml2YXRlIHN1cHBvcnRzOiBTdXBwb3J0QmxvY2tbXSA9IFtdO1xuICBwcml2YXRlIGNvbnRhaW5lcnM6IENvbnRhaW5lckJsb2NrW10gPSBbXTtcbiAgcHJpdmF0ZSBhcm1vcmVkQmxvY2tzOiBBcm1vcmVkQmxvY2tFbnRpdHlbXSA9IFtdO1xuICBwcml2YXRlIGJhcnJpZXJTZWdtZW50czogQmFycmllclNlZ21lbnRbXSA9IFtdO1xuICBwcml2YXRlIHByb2plY3RpbGVzOiBQcm9qZWN0aWxlU3RhdGVbXSA9IFtdO1xuICBwcml2YXRlIGRlYnJpczogRGVicmlzUGllY2VbXSA9IFtdO1xuICBwcml2YXRlIHBhcnRpY2xlczogUGFydGljbGVEb3RbXSA9IFtdO1xuXG4gIHByaXZhdGUgaXNDaGFyZ2luZyA9IGZhbHNlO1xuICBwcml2YXRlIGNoYXJnZVBvd2VyMDEgPSAwO1xuICBwcml2YXRlIGNoYXJnZURpcjogMSB8IC0xID0gMTtcbiAgcHJpdmF0ZSBwb2ludGVyRmlyaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgc3BhY2VXYXNEb3duID0gZmFsc2U7XG4gIHByaXZhdGUgc3BsaXRDbGlja1F1ZXVlZCA9IGZhbHNlO1xuICBwcml2YXRlIGFuZ2xlQWRqdXN0UXVldWUgPSAwO1xuXG4gIHByaXZhdGUgYWlUaGlua1RpbWVyID0gMDtcbiAgcHJpdmF0ZSBhaVN0YWdlOiAnd2FpdCcgfCAnbW92ZScgfCAnYWltJyB8ICdjaGFyZ2UnID0gJ3dhaXQnO1xuICBwcml2YXRlIGFpTW92ZURpcjogLTEgfCAwIHwgMSA9IDA7XG4gIHByaXZhdGUgYWlNb3ZlVGltZUxlZnQgPSAwO1xuICBwcml2YXRlIGFpVGFyZ2V0QW5nbGUgPSA0ODtcbiAgcHJpdmF0ZSBhaVRhcmdldFBvd2VyID0gMC42NTtcbiAgcHJpdmF0ZSBhaUNoYXJnZVByb2dyZXNzID0gMDtcbiAgcHJpdmF0ZSBlbmVteUxhc3RIcCA9IDEwMDtcbiAgcHJpdmF0ZSBhaVdhc0Jsb2NrZWRMYXN0VHVybiA9IGZhbHNlO1xuXG4gIHByaXZhdGUgc2V0dGxlVGltZXIgPSAwO1xuICBwcml2YXRlIHBlbmRpbmdOZXh0VHVybjogJ3BsYXllcicgfCAnZW5lbXknID0gJ2VuZW15JztcbiAgcHJpdmF0ZSBsYXN0SW1wYWN0WCA9IDEwMjQ7XG4gIHByaXZhdGUgbGFzdEltcGFjdFkgPSA1ODA7XG4gIHByaXZhdGUgY2FtVGFyZ2V0WCA9IDEwMjQ7XG4gIHByaXZhdGUgY2FtVGFyZ2V0WSA9IDU4MDtcbiAgcHJpdmF0ZSBjYW1ab29tVGFyZ2V0ID0gMTtcbiAgcHJpdmF0ZSBiYXNlWm9vbSA9IDE7XG5cbiAgcHJpdmF0ZSBzdGF0czogTWF0Y2hTdGF0cyA9IHtcbiAgICB0dXJuczogMSxcbiAgICBwbGF5ZXJTaG90czogMCxcbiAgICBwbGF5ZXJEaXJlY3RIaXRzOiAwLFxuICAgIHBsYXllckRhbWFnZURlYWx0OiAwLFxuICAgIHdpbm5lcjogbnVsbCxcbiAgICBkaWZmaWN1bHR5OiAndmV0ZXJhbicsXG4gIH07XG5cbiAgcHJpdmF0ZSBrZXlzIToge1xuICAgIGxlZnQ6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgcmlnaHQ6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgdXA6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgZG93bjogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBhOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIGQ6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgdzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBzOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIHNwYWNlOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIGVudGVyOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICB9O1xuXG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBlbnRlcktleUhhbmRsZXI/OiAoKSA9PiB2b2lkO1xuICBwcml2YXRlIGRpZmZLZXlIYW5kbGVyPzogKGV2OiBLZXlib2FyZEV2ZW50KSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnQmF0dGxlU2NlbmUnIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBwaWNrUmFuZG9tVmFyaWFudChleGNsdWRlPzogTWFwVmFyaWFudElkKTogTWFwVmFyaWFudElkIHtcbiAgICBjb25zdCBwb29sID0gZXhjbHVkZSA/IE1BUF9WQVJJQU5UUy5maWx0ZXIoKHYpID0+IHYuaWQgIT09IGV4Y2x1ZGUpIDogTUFQX1ZBUklBTlRTO1xuICAgIGNvbnN0IHBpY2tlZCA9IHBvb2xbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogcG9vbC5sZW5ndGgpXSA/PyBNQVBfVkFSSUFOVFNbMF07XG4gICAgcmV0dXJuIHBpY2tlZC5pZDtcbiAgfVxuXG4gIHB1YmxpYyBpbml0KCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICB0aGlzLnBoYXNlID0gJ3RpdGxlJztcbiAgICB0aGlzLnNlbGVjdGVkV2VhcG9uID0gJ2hlJztcbiAgICB0aGlzLmFpU2VsZWN0ZWRXZWFwb24gPSAnaGUnO1xuICAgIHRoaXMudHVybk51bWJlciA9IDE7XG4gICAgdGhpcy50dXJuVGltZUxlZnQgPSBUVVJOX1RJTUVfTElNSVQ7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLndpbmRBY2NlbCA9IDA7XG4gICAgdGhpcy5kdXN0VGltZXIgPSAwO1xuICAgIHRoaXMud2luZFN0cmVha1RpbWVyID0gMDtcbiAgICB0aGlzLmJhcnJpZXJCcmVhY2hBbm5vdW5jZWQgPSBmYWxzZTtcbiAgICB0aGlzLmlzQ2hhcmdpbmcgPSBmYWxzZTtcbiAgICB0aGlzLmNoYXJnZVBvd2VyMDEgPSAwO1xuICAgIHRoaXMuY2hhcmdlRGlyID0gMTtcbiAgICB0aGlzLnBvaW50ZXJGaXJpbmcgPSBmYWxzZTtcbiAgICB0aGlzLnNwYWNlV2FzRG93biA9IGZhbHNlO1xuICAgIHRoaXMuc3BsaXRDbGlja1F1ZXVlZCA9IGZhbHNlO1xuICAgIHRoaXMuYW5nbGVBZGp1c3RRdWV1ZSA9IDA7XG4gICAgdGhpcy5wcm9qZWN0aWxlcyA9IFtdO1xuICAgIHRoaXMuYmFycmVscyA9IFtdO1xuICAgIHRoaXMuc3VwcG9ydHMgPSBbXTtcbiAgICB0aGlzLmNvbnRhaW5lcnMgPSBbXTtcbiAgICB0aGlzLmFybW9yZWRCbG9ja3MgPSBbXTtcbiAgICB0aGlzLmJhcnJpZXJTZWdtZW50cyA9IFtdO1xuICAgIHRoaXMuZGVicmlzID0gW107XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLmVuZW15TGFzdEhwID0gMTAwO1xuICAgIHRoaXMuYWlXYXNCbG9ja2VkTGFzdFR1cm4gPSBmYWxzZTtcbiAgICB0aGlzLmFpVGhpbmtUaW1lciA9IDA7XG4gICAgdGhpcy5haVN0YWdlID0gJ3dhaXQnO1xuICAgIHRoaXMuYWlNb3ZlRGlyID0gMDtcbiAgICB0aGlzLmFpTW92ZVRpbWVMZWZ0ID0gMDtcbiAgICB0aGlzLmFpQ2hhcmdlUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMubGFzdEltcGFjdFggPSAxMDI0O1xuICAgIHRoaXMubGFzdEltcGFjdFkgPSA1ODA7XG4gICAgdGhpcy5zdGF0cyA9IHtcbiAgICAgIHR1cm5zOiAxLFxuICAgICAgcGxheWVyU2hvdHM6IDAsXG4gICAgICBwbGF5ZXJEaXJlY3RIaXRzOiAwLFxuICAgICAgcGxheWVyRGFtYWdlRGVhbHQ6IDAsXG4gICAgICB3aW5uZXI6IG51bGwsXG4gICAgICBkaWZmaWN1bHR5OiB0aGlzLmRpZmZpY3VsdHksXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc2NyYXB5YXJkLWJnJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9zY3JhcHlhcmRfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzY3JhcHlhcmQtbWlkJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9zY3JhcHlhcmRfbWlkLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndGVycmFpbi10aWxlJywgJ2Fzc2V0cy9zcHJpdGVzL3RlcnJhaW5fdGlsZS5wbmcnKTtcblxuICAgIHRoaXMubG9hZC5pbWFnZSgncGxheWVyLWh1bGwnLCAnYXNzZXRzL3Nwcml0ZXMvcGxheWVyX3RhbmtfaHVsbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2VuZW15LWh1bGwnLCAnYXNzZXRzL3Nwcml0ZXMvZW5lbXlfdGFua19odWxsLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZ3VuLWJhcnJlbCcsICdhc3NldHMvc3ByaXRlcy9ndW5fYmFycmVsLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc3RlZWwtYmFycmVsJywgJ2Fzc2V0cy9zcHJpdGVzL3N0ZWVsX2JhcnJlbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Nhbm5vbi1zaGVsbCcsICdhc3NldHMvc3ByaXRlcy9jYW5ub25fc2hlbGwucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzaGVsbC1oZScsICdhc3NldHMvc3ByaXRlcy9zaGVsbF9oZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3NoZWxsLXNjYXR0ZXInLCAnYXNzZXRzL3Nwcml0ZXMvc2hlbGxfc2NhdHRlci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3NoZWxsLWFwJywgJ2Fzc2V0cy9zcHJpdGVzL3NoZWxsX2FwLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc2hlbGwtYWNpZCcsICdhc3NldHMvc3ByaXRlcy9zaGVsbF9hY2lkLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2VudGVyLWJhcnJpZXInLCAnYXNzZXRzL3Nwcml0ZXMvY2VudGVyX2JhcnJpZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdhcm1vcmVkLXBsYXRlJywgJ2Fzc2V0cy9zcHJpdGVzL2FybW9yZWRfcGxhdGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjb2xsYXBzaWJsZS1zdXBwb3J0JywgJ2Fzc2V0cy9zcHJpdGVzL2NvbGxhcHNpYmxlX3N1cHBvcnQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjb250YWluZXItcnVzdCcsICdhc3NldHMvc3ByaXRlcy9jb250YWluZXJfcnVzdC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NvbnRhaW5lci1zbGF0ZScsICdhc3NldHMvc3ByaXRlcy9jb250YWluZXJfc2xhdGUucG5nJyk7XG5cbiAgICB0aGlzLmxvYWQuc3ByaXRlc2hlZXQoJ2V4cGxvc2lvbi1hbmltJywgJ2Fzc2V0cy9zcHJpdGVzL2V4cGxvc2lvbl9hbmltXzh4NC5wbmcnLCB7XG4gICAgICBmcmFtZVdpZHRoOiA1MTIsXG4gICAgICBmcmFtZUhlaWdodDogNTEyLFxuICAgIH0pO1xuICAgIHRoaXMubG9hZC5zcHJpdGVzaGVldCgnc2NyYXAtZGVicmlzJywgJ2Fzc2V0cy9zcHJpdGVzL3NjcmFwX2RlYnJpc180eDEucG5nJywge1xuICAgICAgZnJhbWVXaWR0aDogNTEyLFxuICAgICAgZnJhbWVIZWlnaHQ6IDUxMixcbiAgICB9KTtcblxuICAgIHRoaXMubG9hZC5hdWRpbygnYW1iaWVuY2UnLCAnYXNzZXRzL2F1ZGlvL2FtYmllbmNlLm1wMycpO1xuICAgIHRoaXMubG9hZC5hdWRpbygnY2Fubm9uX2ZpcmUnLCAnYXNzZXRzL2F1ZGlvL2Nhbm5vbl9maXJlLndhdicpO1xuICAgIHRoaXMubG9hZC5hdWRpbygnZXhwbG9zaW9uJywgJ2Fzc2V0cy9hdWRpby9leHBsb3Npb24ud2F2Jyk7XG4gICAgdGhpcy5sb2FkLmF1ZGlvKCdhY2lkX3NwbGFzaCcsICdhc3NldHMvYXVkaW8vYWNpZF9zcGxhc2gud2F2Jyk7XG4gICAgdGhpcy5sb2FkLmF1ZGlvKCdhY2lkX21lbHQnLCAnYXNzZXRzL2F1ZGlvL2FjaWRfbWVsdC53YXYnKTtcbiAgICB0aGlzLmxvYWQuYXVkaW8oJ3JpY29jaGV0JywgJ2Fzc2V0cy9hdWRpby9yaWNvY2hldC53YXYnKTtcbiAgICB0aGlzLmxvYWQuYXVkaW8oJ3R1cnJldF9jbGljaycsICdhc3NldHMvYXVkaW8vdHVycmV0X2NsaWNrLndhdicpO1xuICAgIHRoaXMubG9hZC5hdWRpbygnZW5naW5lX2xvb3AnLCAnYXNzZXRzL2F1ZGlvL2VuZ2luZV9sb29wLndhdicpO1xuICAgIHRoaXMubG9hZC5hdWRpbygndGFua19sYW5kJywgJ2Fzc2V0cy9hdWRpby90YW5rX2xhbmQud2F2Jyk7XG4gICAgdGhpcy5sb2FkLmF1ZGlvKCd0YW5rX3NoYXR0ZXInLCAnYXNzZXRzL2F1ZGlvL3Rhbmtfc2hhdHRlci53YXYnKTtcbiAgICB0aGlzLmxvYWQuYXVkaW8oJ3ZpY3RvcnknLCAnYXNzZXRzL2F1ZGlvL3ZpY3Rvcnkud2F2Jyk7XG4gICAgdGhpcy5sb2FkLmF1ZGlvKCdkZWZlYXQnLCAnYXNzZXRzL2F1ZGlvL2RlZmVhdC53YXYnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5lbnN1cmVQcm9jZWR1cmFsVmZ4VGV4dHVyZXMoKTtcbiAgICBpZiAoIXRoaXMuYW5pbXMuZXhpc3RzKCdleHBsb2RlJykpIHtcbiAgICAgIHRoaXMuYW5pbXMuY3JlYXRlKHtcbiAgICAgICAga2V5OiAnZXhwbG9kZScsXG4gICAgICAgIGZyYW1lczogdGhpcy5hbmltcy5nZW5lcmF0ZUZyYW1lTnVtYmVycygnZXhwbG9zaW9uLWFuaW0nLCB7IHN0YXJ0OiAwLCBlbmQ6IDE2IH0pLFxuICAgICAgICBmcmFtZVJhdGU6IDI0LFxuICAgICAgICByZXBlYXQ6IDAsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmF1ZGlvID0gbmV3IEF1ZGlvQ29udHJvbGxlcih0aGlzKTtcbiAgICB0aGlzLnRlcnJhaW4gPSBuZXcgRGVzdHJ1Y3RpYmxlVGVycmFpbih0aGlzKTtcblxuICAgIC8vIEJhY2tncm91bmQgbGF5ZXJzXG4gICAgdGhpcy5iZ1NreVJlY3QgPSB0aGlzLmFkZFxuICAgICAgLnJlY3RhbmdsZSgwLCAwLCA0MDAwLCAzMDAwLCAweDcyNmM1ZilcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0U2Nyb2xsRmFjdG9yKDApXG4gICAgICAuc2V0RGVwdGgoMCk7XG5cbiAgICB0aGlzLmJnRmFyID0gW1xuICAgICAgdGhpcy5hZGQuaW1hZ2UoLTEwMjQsIDQyMCwgJ3NjcmFweWFyZC1iZycpLnNldE9yaWdpbigwLCAwLjUpLnNldFNjcm9sbEZhY3RvcigwLjE4LCAwLjI1KS5zZXREZXB0aCgxKSxcbiAgICAgIHRoaXMuYWRkLmltYWdlKDEwMjQsIDQyMCwgJ3NjcmFweWFyZC1iZycpLnNldE9yaWdpbigwLCAwLjUpLnNldFNjcm9sbEZhY3RvcigwLjE4LCAwLjI1KS5zZXREZXB0aCgxKSxcbiAgICBdO1xuXG4gICAgdGhpcy5iZ0hhemUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdhdG1vLWhhemUnKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXRTY3JvbGxGYWN0b3IoMClcbiAgICAgIC5zZXREZXB0aCgxLjUpO1xuXG4gICAgdGhpcy5iZ01pZCA9IFtcbiAgICAgIHRoaXMuYWRkLmltYWdlKC0xMDI0LCA1MjAsICdzY3JhcHlhcmQtbWlkJykuc2V0T3JpZ2luKDAsIDAuNSkuc2V0U2Nyb2xsRmFjdG9yKDAuNDUsIDAuNDUpLnNldERlcHRoKDIpLFxuICAgICAgdGhpcy5hZGQuaW1hZ2UoMTAyNCwgNTIwLCAnc2NyYXB5YXJkLW1pZCcpLnNldE9yaWdpbigwLCAwLjUpLnNldFNjcm9sbEZhY3RvcigwLjQ1LCAwLjQ1KS5zZXREZXB0aCgyKSxcbiAgICBdO1xuXG4gICAgdGhpcy50cmFqZWN0b3J5R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgzOCk7XG4gICAgdGhpcy5jaGFyZ2VSaW5nID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3NwYXJrLWRvdCcpLnNldERlcHRoKDM3KS5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIFNldHVwIG1hdGNoIGJhdHRsZWZpZWxkICh2aXNpYmxlIGJlaGluZCBUaXRsZSBvdmVybGF5KVxuICAgIHRoaXMuc2V0dXBCYXR0bGVmaWVsZCgpO1xuXG4gICAgLy8gU2V0dXAgSFVEXG4gICAgdGhpcy5odWQgPSBuZXcgR2FtZUh1ZChcbiAgICAgIHRoaXMsXG4gICAgICB7XG4gICAgICAgIG9uU3RhcnRHYW1lOiAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpLFxuICAgICAgICBvblBsYXlBZ2FpbjogKCkgPT4gdGhpcy5yZXN0YXJ0TWF0Y2goKSxcbiAgICAgICAgb25TZWxlY3REaWZmaWN1bHR5OiAoZGlmZikgPT4ge1xuICAgICAgICAgIHRoaXMuZGlmZmljdWx0eSA9IGRpZmY7XG4gICAgICAgICAgdGhpcy5zdGF0cy5kaWZmaWN1bHR5ID0gZGlmZjtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QW1iaWVuY2UoKTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3R1cnJldF9jbGljaycsIDAuNCwgMS4wKTtcbiAgICAgICAgfSxcbiAgICAgICAgb25TZWxlY3RXZWFwb246ICh3ZWFwb24pID0+IHRoaXMuc2VsZWN0UGxheWVyV2VhcG9uKHdlYXBvbiksXG4gICAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdGhpcy5hdWRpby50b2dnbGVNdXRlKCksXG4gICAgICAgIG9uRmlyZVBvaW50ZXJEb3duOiAoKSA9PiB7XG4gICAgICAgICAgaWYgKHRoaXMucGhhc2UgPT09ICdwbGF5ZXJfYWltJykge1xuICAgICAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEFtYmllbmNlKCk7XG4gICAgICAgICAgICB0aGlzLnBvaW50ZXJGaXJpbmcgPSB0cnVlO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgb25GaXJlUG9pbnRlclVwOiAoKSA9PiB7XG4gICAgICAgICAgaWYgKHRoaXMucG9pbnRlckZpcmluZykge1xuICAgICAgICAgICAgdGhpcy5wb2ludGVyRmlyaW5nID0gZmFsc2U7XG4gICAgICAgICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3BsYXllcl9haW0nICYmIHRoaXMuaXNDaGFyZ2luZykge1xuICAgICAgICAgICAgICB0aGlzLmZpcmVDdXJyZW50UGxheWVyU2hvdCgpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgb25BbmdsZUFkanVzdDogKGRlbHRhRGVnOiBudW1iZXIpID0+IHtcbiAgICAgICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3BsYXllcl9haW0nICYmICF0aGlzLmlzQ2hhcmdpbmcpIHtcbiAgICAgICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRBbWJpZW5jZSgpO1xuICAgICAgICAgICAgdGhpcy5hbmdsZUFkanVzdFF1ZXVlICs9IGRlbHRhRGVnO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB0aGlzLmRpZmZpY3VsdHksXG4gICAgKTtcbiAgICB0aGlzLmh1ZC5zZXRNYXBOYW1lKHRoaXMudGVycmFpbi5nZXRNYXBOYW1lKCkpO1xuXG4gICAgLy8gS2V5Ym9hcmQgYmluZGluZ3NcbiAgICBjb25zdCBrYiA9IHRoaXMuaW5wdXQua2V5Ym9hcmQhO1xuICAgIHRoaXMua2V5cyA9IHtcbiAgICAgIGxlZnQ6IGtiLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuTEVGVCksXG4gICAgICByaWdodDoga2IuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5SSUdIVCksXG4gICAgICB1cDoga2IuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5VUCksXG4gICAgICBkb3duOiBrYi5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkRPV04pLFxuICAgICAgYToga2IuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5BKSxcbiAgICAgIGQ6IGtiLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRCksXG4gICAgICB3OiBrYi5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlcpLFxuICAgICAgczoga2IuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5TKSxcbiAgICAgIHNwYWNlOiBrYi5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlNQQUNFKSxcbiAgICAgIGVudGVyOiBrYi5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkVOVEVSKSxcbiAgICB9O1xuXG4gICAgdGhpcy5lbnRlcktleUhhbmRsZXIgPSAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgdGhpcy5zdGFydEdhbWUoKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgICAgdGhpcy5yZXN0YXJ0TWF0Y2goKTtcbiAgICAgIH1cbiAgICB9O1xuICAgIGtiLm9uKCdrZXlkb3duLUVOVEVSJywgdGhpcy5lbnRlcktleUhhbmRsZXIpO1xuXG4gICAgdGhpcy5kaWZmS2V5SGFuZGxlciA9IChldjogS2V5Ym9hcmRFdmVudCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIGlmIChldi5rZXkgPT09ICcxJykgdGhpcy5zZXREaWZmaWN1bHR5KCdyZWNydWl0Jyk7XG4gICAgICAgIGVsc2UgaWYgKGV2LmtleSA9PT0gJzInKSB0aGlzLnNldERpZmZpY3VsdHkoJ3ZldGVyYW4nKTtcbiAgICAgICAgZWxzZSBpZiAoZXYua2V5ID09PSAnMycpIHRoaXMuc2V0RGlmZmljdWx0eSgnYWNlJyk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5waGFzZSA9PT0gJ3BsYXllcl9haW0nICYmICF0aGlzLmlzQ2hhcmdpbmcpIHtcbiAgICAgICAgaWYgKGV2LmtleSA9PT0gJzEnKSB0aGlzLnNlbGVjdFBsYXllcldlYXBvbignaGUnKTtcbiAgICAgICAgZWxzZSBpZiAoZXYua2V5ID09PSAnMicpIHRoaXMuc2VsZWN0UGxheWVyV2VhcG9uKCdzY2F0dGVyJyk7XG4gICAgICAgIGVsc2UgaWYgKGV2LmtleSA9PT0gJzMnKSB0aGlzLnNlbGVjdFBsYXllcldlYXBvbignYXAnKTtcbiAgICAgICAgZWxzZSBpZiAoZXYua2V5ID09PSAnNCcpIHRoaXMuc2VsZWN0UGxheWVyV2VhcG9uKCdhY2lkJyk7XG4gICAgICB9XG4gICAgfTtcbiAgICBrYi5vbigna2V5ZG93bicsIHRoaXMuZGlmZktleUhhbmRsZXIpO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLnBoYXNlID09PSAncGxheWVyX3Byb2plY3RpbGUnKSB7XG4gICAgICAgIHRoaXMuc3BsaXRDbGlja1F1ZXVlZCA9IHRydWU7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBVbmxvY2sgYXVkaW8gb24gZmlyc3QgcG9pbnRlciBvciBrZXkgaW50ZXJhY3Rpb25cbiAgICB0aGlzLmlucHV0Lm9uY2UoJ3BvaW50ZXJkb3duJywgKCkgPT4gdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEFtYmllbmNlKCkpO1xuICAgIGtiLm9uY2UoJ2tleWRvd24nLCAoKSA9PiB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QW1iaWVuY2UoKSk7XG5cbiAgICAvLyBDYW1lcmEgc2V0dXA6IG1haW4gY2FtZXJhIHJlbmRlcnMgd29ybGQgb25seTsgZGVkaWNhdGVkIHVpQ2FtZXJhIHJlbmRlcnMgSFVEIGF0IDE6MSBzY2FsZVxuICAgIHRoaXMudWlMYXllciA9IHRoaXMuYWRkLmxheWVyKHRoaXMuaHVkLmdldFJvb3RPYmplY3RzKCkpLnNldERlcHRoKDEwMCk7XG4gICAgdGhpcy51aUNhbWVyYSA9IHRoaXMuY2FtZXJhcy5hZGQoMCwgMCwgdGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLmlnbm9yZSh0aGlzLnVpTGF5ZXIpO1xuICAgIGZvciAoY29uc3QgY2hpbGQgb2YgdGhpcy5jaGlsZHJlbi5saXN0KSB7XG4gICAgICBpZiAoY2hpbGQgIT09IHRoaXMudWlMYXllcikge1xuICAgICAgICB0aGlzLnVpQ2FtZXJhLmlnbm9yZShjaGlsZCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2V0Qm91bmRzKDAsIC00ODAsIFdPUkxEX1csIFdPUkxEX0ggKyA0ODApO1xuICAgIHRoaXMudXBkYXRlQ2FtZXJhU2NhbGUodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMuY2FtVGFyZ2V0WCA9IFdPUkxEX1cgKiAwLjU7XG4gICAgdGhpcy5jYW1UYXJnZXRZID0gNTYwO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLmNlbnRlck9uKHRoaXMuY2FtVGFyZ2V0WCwgdGhpcy5jYW1UYXJnZXRZKTtcblxuICAgIHRoaXMucmVzaXplSGFuZGxlciA9IChzaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLnVpQ2FtZXJhLnNldFNpemUoc2l6ZS53aWR0aCwgc2l6ZS5oZWlnaHQpO1xuICAgICAgdGhpcy51cGRhdGVDYW1lcmFTY2FsZShzaXplLndpZHRoLCBzaXplLmhlaWdodCk7XG4gICAgICB0aGlzLmh1ZC5sYXlvdXQoc2l6ZS53aWR0aCwgc2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmVudGVyS2V5SGFuZGxlciAmJiB0aGlzLmlucHV0LmtleWJvYXJkKSB7XG4gICAgICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQub2ZmKCdrZXlkb3duLUVOVEVSJywgdGhpcy5lbnRlcktleUhhbmRsZXIpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuZGlmZktleUhhbmRsZXIgJiYgdGhpcy5pbnB1dC5rZXlib2FyZCkge1xuICAgICAgICB0aGlzLmlucHV0LmtleWJvYXJkLm9mZigna2V5ZG93bicsIHRoaXMuZGlmZktleUhhbmRsZXIpO1xuICAgICAgfVxuICAgICAgc2V0VG91Y2hDb250cm9scyhmYWxzZSk7XG4gICAgICB0aGlzLmF1ZGlvLmRlc3Ryb3koKTtcbiAgICB9KTtcblxuICAgIHNldFRvdWNoQ29udHJvbHMoZmFsc2UpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZWxlY3RQbGF5ZXJXZWFwb24od2VhcG9uOiBTaGVsbFR5cGUpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ3BsYXllcl9haW0nIHx8IHRoaXMuaXNDaGFyZ2luZykgcmV0dXJuO1xuICAgIGlmICh0aGlzLnNlbGVjdGVkV2VhcG9uID09PSB3ZWFwb24pIHJldHVybjtcbiAgICB0aGlzLnNlbGVjdGVkV2VhcG9uID0gd2VhcG9uO1xuICAgIHRoaXMuaHVkLnNldFdlYXBvbih3ZWFwb24sIGZhbHNlKTtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QW1iaWVuY2UoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoXG4gICAgICAndHVycmV0X2NsaWNrJyxcbiAgICAgIDAuNDUsXG4gICAgICB3ZWFwb24gPT09ICdhcCcgPyAxLjIgOiB3ZWFwb24gPT09ICdhY2lkJyA/IDEuMTIgOiB3ZWFwb24gPT09ICdzY2F0dGVyJyA/IDEuMDUgOiAwLjksXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0RGlmZmljdWx0eShkaWZmOiBBaURpZmZpY3VsdHkpOiB2b2lkIHtcbiAgICB0aGlzLmRpZmZpY3VsdHkgPSBkaWZmO1xuICAgIHRoaXMuc3RhdHMuZGlmZmljdWx0eSA9IGRpZmY7XG4gICAgdGhpcy5odWQuc2V0RGlmZmljdWx0eShkaWZmKTtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QW1iaWVuY2UoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3R1cnJldF9jbGljaycsIDAuNCwgMS4wKTtcbiAgfVxuXG4gIHByaXZhdGUgdzxUIGV4dGVuZHMgUGhhc2VyLkdhbWVPYmplY3RzLkdhbWVPYmplY3Q+KG9iajogVCk6IFQge1xuICAgIGlmICh0aGlzLnVpQ2FtZXJhKSB7XG4gICAgICB0aGlzLnVpQ2FtZXJhLmlnbm9yZShvYmopO1xuICAgIH1cbiAgICByZXR1cm4gb2JqO1xuICB9XG5cbiAgcHJpdmF0ZSBlbnN1cmVQcm9jZWR1cmFsVmZ4VGV4dHVyZXMoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnc21va2UtcHVmZicpKSB7XG4gICAgICBjb25zdCBjID0gdGhpcy50ZXh0dXJlcy5jcmVhdGVDYW52YXMoJ3Ntb2tlLXB1ZmYnLCAzMiwgMzIpITtcbiAgICAgIGNvbnN0IGN0eCA9IGMuZ2V0Q29udGV4dCgpO1xuICAgICAgY29uc3QgZyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgxNiwgMTYsIDIsIDE2LCAxNiwgMTUpO1xuICAgICAgZy5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMzIsIDI4LCAyNiwgMC45NSknKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDAuNTUsICdyZ2JhKDU0LCA0NywgNDMsIDAuNzIpJyk7XG4gICAgICBnLmFkZENvbG9yU3RvcCgxLCAncmdiYSg1NCwgNDcsIDQzLCAwKScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGc7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgMzIsIDMyKTtcbiAgICAgIGMucmVmcmVzaCgpO1xuICAgIH1cblxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ3NwYXJrLWRvdCcpKSB7XG4gICAgICBjb25zdCBjID0gdGhpcy50ZXh0dXJlcy5jcmVhdGVDYW52YXMoJ3NwYXJrLWRvdCcsIDE2LCAxNikhO1xuICAgICAgY29uc3QgY3R4ID0gYy5nZXRDb250ZXh0KCk7XG4gICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDgsIDgsIDEsIDgsIDgsIDcpO1xuICAgICAgZy5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjU1LCAyNDgsIDE5MCwgMSknKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDAuNDUsICdyZ2JhKDI1NSwgMTYwLCA0OCwgMC45NSknKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI1NSwgOTAsIDE1LCAwKScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGc7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgMTYsIDE2KTtcbiAgICAgIGMucmVmcmVzaCgpO1xuICAgIH1cblxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2FjaWQtZHJvcCcpKSB7XG4gICAgICBjb25zdCBjID0gdGhpcy50ZXh0dXJlcy5jcmVhdGVDYW52YXMoJ2FjaWQtZHJvcCcsIDE2LCAxNikhO1xuICAgICAgY29uc3QgY3R4ID0gYy5nZXRDb250ZXh0KCk7XG4gICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDgsIDgsIDEsIDgsIDgsIDcuNSk7XG4gICAgICBnLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyMjQsIDI1NSwgMTgwLCAxKScpO1xuICAgICAgZy5hZGRDb2xvclN0b3AoMC40NSwgJ3JnYmEoMTI1LCAyNTUsIDc0LCAwLjk2KScpO1xuICAgICAgZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNDIsIDE2OCwgMjIsIDApJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZztcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCAxNiwgMTYpO1xuICAgICAgYy5yZWZyZXNoKCk7XG4gICAgfVxuXG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnYWNpZC1yaW5nJykpIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLnRleHR1cmVzLmNyZWF0ZUNhbnZhcygnYWNpZC1yaW5nJywgMTI4LCAxMjgpITtcbiAgICAgIGNvbnN0IGN0eCA9IGMuZ2V0Q29udGV4dCgpO1xuICAgICAgY29uc3QgZyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCg2NCwgNjQsIDE4LCA2NCwgNjQsIDYyKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDEyNSwgMjU1LCA3NCwgMCknKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDAuNTUsICdyZ2JhKDEyNSwgMjU1LCA3NCwgMC4zMiknKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDAuODQsICdyZ2JhKDE3MCwgMjU1LCAxMTAsIDAuODUpJyk7XG4gICAgICBnLmFkZENvbG9yU3RvcCgxLCAncmdiYSg1NCwgMTgwLCAyOCwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyg2NCwgNjQsIDYyLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgYy5yZWZyZXNoKCk7XG4gICAgfVxuXG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnZHVzdC1tb3RlJykpIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLnRleHR1cmVzLmNyZWF0ZUNhbnZhcygnZHVzdC1tb3RlJywgMTQsIDE0KSE7XG4gICAgICBjb25zdCBjdHggPSBjLmdldENvbnRleHQoKTtcbiAgICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoNywgNywgMSwgNywgNywgNi41KTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NSwgMjQ0LCAyMjAsIDAuOTgpJyk7XG4gICAgICBnLmFkZENvbG9yU3RvcCgwLjUsICdyZ2JhKDI0NCwgMjIwLCAxODIsIDAuNzIpJyk7XG4gICAgICBnLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyNDQsIDIyMCwgMTgyLCAwKScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGc7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgMTQsIDE0KTtcbiAgICAgIGMucmVmcmVzaCgpO1xuICAgIH1cblxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ3dpbmQtc3RyZWFrJykpIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLnRleHR1cmVzLmNyZWF0ZUNhbnZhcygnd2luZC1zdHJlYWsnLCA2NCwgMTIpITtcbiAgICAgIGNvbnN0IGN0eCA9IGMuZ2V0Q29udGV4dCgpO1xuICAgICAgY29uc3QgaGcgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgNiwgNjQsIDYpO1xuICAgICAgaGcuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NSwgMjQ0LCAyMjAsIDApJyk7XG4gICAgICBoZy5hZGRDb2xvclN0b3AoMC4zNSwgJ3JnYmEoMjU1LCAyNDQsIDIyMCwgMC43NSknKTtcbiAgICAgIGhnLmFkZENvbG9yU3RvcCgwLjc1LCAncmdiYSgyNTUsIDI0OCwgMjMyLCAwLjk1KScpO1xuICAgICAgaGcuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI1NSwgMjQ4LCAyMzIsIDApJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaGc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguZWxsaXBzZSgzMiwgNiwgMzAsIDMuMiwgMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGMucmVmcmVzaCgpO1xuICAgIH1cblxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2F0bW8taGF6ZScpKSB7XG4gICAgICBjb25zdCBjID0gdGhpcy50ZXh0dXJlcy5jcmVhdGVDYW52YXMoJ2F0bW8taGF6ZScsIDE2LCA1MTIpITtcbiAgICAgIGNvbnN0IGN0eCA9IGMuZ2V0Q29udGV4dCgpO1xuICAgICAgY29uc3QgaGcgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgMCwgMCwgNTEyKTtcbiAgICAgIGhnLmFkZENvbG9yU3RvcCgwLCAncmdiYSgxNzYsIDE1OCwgMTM2LCAwKScpO1xuICAgICAgaGcuYWRkQ29sb3JTdG9wKDAuMzgsICdyZ2JhKDE3NiwgMTU4LCAxMzYsIDAuMDUpJyk7XG4gICAgICBoZy5hZGRDb2xvclN0b3AoMC42NiwgJ3JnYmEoMTcyLCAxNTQsIDEzMiwgMC4xMiknKTtcbiAgICAgIGhnLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxNjQsIDE0NiwgMTI2LCAwLjE4KScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGhnO1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIDE2LCA1MTIpO1xuICAgICAgYy5yZWZyZXNoKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDYW1lcmFTY2FsZSh2aWV3VzogbnVtYmVyLCB2aWV3SDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgd1JhdGlvID0gdmlld1cgLyAxMjgwO1xuICAgIGNvbnN0IGhSYXRpbyA9IHZpZXdIIC8gNzIwO1xuICAgIHRoaXMuYmFzZVpvb20gPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLm1pbih3UmF0aW8gKiAxLjA1LCBoUmF0aW8gKiAxLjEyKSwgMC42MiwgMS4xOCk7XG4gICAgdGhpcy5iZ1NreVJlY3Quc2V0UG9zaXRpb24odmlld1cgKiAwLjUsIHZpZXdIICogMC41KTtcbiAgICB0aGlzLmJnSGF6ZVxuICAgICAgLnNldFBvc2l0aW9uKHZpZXdXICogMC41LCB2aWV3SCAqIDAuNSlcbiAgICAgIC5zZXREaXNwbGF5U2l6ZShNYXRoLm1heCg0MDAwLCB2aWV3VyAqIDIuNSksIE1hdGgubWF4KDIwMDAsIHZpZXdIICogMi41KSk7XG4gIH1cblxuICBwcml2YXRlIHNldHVwQmF0dGxlZmllbGQoKTogdm9pZCB7XG4gICAgY29uc3QgYnVpbHQgPSB0aGlzLnRlcnJhaW4uYnVpbGQodGhpcy5yb3VuZFNlZWQsIHRoaXMuY3VycmVudFZhcmlhbnQpO1xuICAgIHRoaXMudyhidWlsdC50dW5uZWxCZyk7XG4gICAgdGhpcy53KGJ1aWx0LnRlcnJhaW5TcHJpdGUpO1xuXG4gICAgY29uc3QgcFggPSB0aGlzLnRlcnJhaW4uZ2V0UGxheWVyU3Bhd25YKCk7XG4gICAgY29uc3QgcFkgPSB0aGlzLnRlcnJhaW4uZmluZFN1cmZhY2VCZWxvdyhwWCwgMzAwKTtcbiAgICB0aGlzLnBsYXllciA9IHtcbiAgICAgIGlkOiAncGxheWVyJyxcbiAgICAgIG5hbWU6ICdJUk9OIFZBTkdVQVJEJyxcbiAgICAgIHg6IHBYLFxuICAgICAgeTogcFksXG4gICAgICB2eTogMCxcbiAgICAgIGdyb3VuZGVkOiB0cnVlLFxuICAgICAgc2xvcGVBbmdsZTogMCxcbiAgICAgIGJhcnJlbEFuZ2xlRGVnOiA0MixcbiAgICAgIGhwOiAxMDAsXG4gICAgICBtYXhIcDogMTAwLFxuICAgICAgZmFjaW5nOiAxLFxuICAgICAgc21va2VUaW1lcjogMCxcbiAgICAgIGZhbGxTdGFydFk6IHBZLFxuICAgIH07XG5cbiAgICBjb25zdCBlWCA9IHRoaXMudGVycmFpbi5nZXRFbmVteVNwYXduWCgpO1xuICAgIGNvbnN0IGVZID0gdGhpcy50ZXJyYWluLmZpbmRTdXJmYWNlQmVsb3coZVgsIDMwMCk7XG4gICAgdGhpcy5lbmVteSA9IHtcbiAgICAgIGlkOiAnZW5lbXknLFxuICAgICAgbmFtZTogJ1JVU1QgUkVBUEVSJyxcbiAgICAgIHg6IGVYLFxuICAgICAgeTogZVksXG4gICAgICB2eTogMCxcbiAgICAgIGdyb3VuZGVkOiB0cnVlLFxuICAgICAgc2xvcGVBbmdsZTogMCxcbiAgICAgIGJhcnJlbEFuZ2xlRGVnOiA0NixcbiAgICAgIGhwOiAxMDAsXG4gICAgICBtYXhIcDogMTAwLFxuICAgICAgZmFjaW5nOiAtMSxcbiAgICAgIHNtb2tlVGltZXI6IDAsXG4gICAgICBmYWxsU3RhcnRZOiBlWSxcbiAgICB9O1xuXG4gICAgdGhpcy5wbGF5ZXJWaXMgPSB0aGlzLmNyZWF0ZVRhbmtWaXN1YWwodGhpcy5wbGF5ZXIsICdwbGF5ZXItaHVsbCcpO1xuICAgIHRoaXMuZW5lbXlWaXMgPSB0aGlzLmNyZWF0ZVRhbmtWaXN1YWwodGhpcy5lbmVteSwgJ2VuZW15LWh1bGwnKTtcblxuICAgIC8vIDEuIFBsYWNlIGNlbnRyYWwgYmFycmllciBwaWxsYXIgc3BsaXQgaW50byBjb2xsYXBzaWJsZSBkZXN0cnVjdGlibGUgbGV2ZWxzIChib3R0b20tdG8tdG9wKVxuICAgIGNvbnN0IGJTcGVjID0gdGhpcy50ZXJyYWluLmdldEJhcnJpZXJTcGVjKCk7XG4gICAgY29uc3QgbGV2ZWxzID0gYlNwZWMubGV2ZWxzID8/IDQ7XG4gICAgY29uc3QgdG90YWxCYXJyaWVySCA9IE1hdGgubWF4KDgwLCBiU3BlYy5iYXNlWSAtIGJTcGVjLnRvcFkpO1xuICAgIGNvbnN0IG5vbWluYWxTZWdIID0gTWF0aC5yb3VuZCh0b3RhbEJhcnJpZXJIIC8gbGV2ZWxzKTtcbiAgICBmb3IgKGxldCBsdmwgPSAwOyBsdmwgPCBsZXZlbHM7IGx2bCsrKSB7XG4gICAgICBjb25zdCBzZWdCb3QgPSBiU3BlYy5iYXNlWSAtIGx2bCAqIG5vbWluYWxTZWdIO1xuICAgICAgY29uc3Qgc2VnVG9wID0gbHZsID09PSBsZXZlbHMgLSAxID8gYlNwZWMudG9wWSA6IGJTcGVjLmJhc2VZIC0gKGx2bCArIDEpICogbm9taW5hbFNlZ0g7XG4gICAgICBjb25zdCBzZWdIID0gTWF0aC5tYXgoMjQsIHNlZ0JvdCAtIHNlZ1RvcCk7XG4gICAgICBjb25zdCB0ZXhLZXkgPSBgYmFycmllci1zZWctJHtsdmx9YDtcbiAgICAgIHRoaXMuY3JlYXRlQmFycmllclNlZ21lbnRUZXh0dXJlKHRleEtleSwgYlNwZWMud2lkdGgsIGJTcGVjLmJhc2VXaWR0aCwgc2VnSCwgbHZsLCBsZXZlbHMpO1xuXG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLncoXG4gICAgICAgIHRoaXMuYWRkLmltYWdlKGJTcGVjLngsIHNlZ0JvdCwgdGV4S2V5KS5zZXRPcmlnaW4oMC41LCAxKS5zZXREZXB0aCgxOSksXG4gICAgICApO1xuXG4gICAgICBjb25zdCBocEJnID0gdGhpcy53KFxuICAgICAgICB0aGlzLmFkZFxuICAgICAgICAgIC5yZWN0YW5nbGUoYlNwZWMueCwgc2VnQm90IC0gc2VnSCAtIDgsIDU2LCA2LCAweDE0MTAwZCwgMC44NSlcbiAgICAgICAgICAuc2V0U3Ryb2tlU3R5bGUoMSwgMHg1YzRjM2YsIDAuOSlcbiAgICAgICAgICAuc2V0RGVwdGgoMzkpXG4gICAgICAgICAgLnNldFZpc2libGUoZmFsc2UpLFxuICAgICAgKTtcbiAgICAgIGNvbnN0IGhwQmFyID0gdGhpcy53KFxuICAgICAgICB0aGlzLmFkZFxuICAgICAgICAgIC5yZWN0YW5nbGUoYlNwZWMueCAtIDI3LCBzZWdCb3QgLSBzZWdIIC0gOCwgNTQsIDQsIDB4ZTg5YjNjLCAxKVxuICAgICAgICAgIC5zZXRPcmlnaW4oMCwgMC41KVxuICAgICAgICAgIC5zZXREZXB0aCg0MClcbiAgICAgICAgICAuc2V0VmlzaWJsZShmYWxzZSksXG4gICAgICApO1xuXG4gICAgICB0aGlzLmJhcnJpZXJTZWdtZW50cy5wdXNoKHtcbiAgICAgICAgaWQ6IGx2bCxcbiAgICAgICAgbGV2ZWw6IGx2bCxcbiAgICAgICAgeDogYlNwZWMueCxcbiAgICAgICAgeTogc2VnQm90LFxuICAgICAgICB2eTogMCxcbiAgICAgICAgZ3JvdW5kZWQ6IHRydWUsXG4gICAgICAgIGZhbGxTdGFydFk6IHNlZ0JvdCxcbiAgICAgICAgd2lkdGg6IGJTcGVjLndpZHRoLFxuICAgICAgICBiYXNlV2lkdGg6IGx2bCA9PT0gMCA/IGJTcGVjLmJhc2VXaWR0aCA6IGJTcGVjLndpZHRoLFxuICAgICAgICBoZWlnaHQ6IHNlZ0gsXG4gICAgICAgIGhwOiBCQVJSSUVSX1NFR19NQVhfSFAsXG4gICAgICAgIG1heEhwOiBCQVJSSUVSX1NFR19NQVhfSFAsXG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAgaHBCZyxcbiAgICAgICAgaHBCYXIsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyAyLiBQbGFjZSBjb2xsYXBzaWJsZSBzdXBwb3J0cywgY29udGFpbmVycywgYW5kIGFybW9yZWQgYmxvY2tzIGluIHVuaWZpZWQgdGllciBvcmRlciAoMCAtPiAxIC0+IDIpXG4gICAgdHlwZSBTcGF3bkVudHJ5ID1cbiAgICAgIHwgeyBraW5kOiAnc3VwcG9ydCc7IHRpZXI6IG51bWJlcjsgaWR4OiBudW1iZXI7IHNwZWM6IFJldHVyblR5cGU8RGVzdHJ1Y3RpYmxlVGVycmFpblsnZ2V0U3VwcG9ydFNwZWNzJ10+W251bWJlcl0gfVxuICAgICAgfCB7IGtpbmQ6ICdjb250YWluZXInOyB0aWVyOiBudW1iZXI7IGlkeDogbnVtYmVyOyBzcGVjOiBSZXR1cm5UeXBlPERlc3RydWN0aWJsZVRlcnJhaW5bJ2dldENvbnRhaW5lclNwZWNzJ10+W251bWJlcl0gfVxuICAgICAgfCB7IGtpbmQ6ICdhcm1vcmVkJzsgdGllcjogbnVtYmVyOyBpZHg6IG51bWJlcjsgc3BlYzogUmV0dXJuVHlwZTxEZXN0cnVjdGlibGVUZXJyYWluWydnZXRBcm1vcmVkQmxvY2tTcGVjcyddPltudW1iZXJdIH07XG5cbiAgICBjb25zdCBzcGF3bkVudHJpZXM6IFNwYXduRW50cnlbXSA9IFtdO1xuICAgIHRoaXMudGVycmFpbi5nZXRTdXBwb3J0U3BlY3MoKS5mb3JFYWNoKChzcGVjLCBpZHgpID0+IHtcbiAgICAgIHNwYXduRW50cmllcy5wdXNoKHsga2luZDogJ3N1cHBvcnQnLCB0aWVyOiBzcGVjLnRpZXIgPz8gMCwgaWR4LCBzcGVjIH0pO1xuICAgIH0pO1xuICAgIHRoaXMudGVycmFpbi5nZXRDb250YWluZXJTcGVjcygpLmZvckVhY2goKHNwZWMsIGlkeCkgPT4ge1xuICAgICAgc3Bhd25FbnRyaWVzLnB1c2goeyBraW5kOiAnY29udGFpbmVyJywgdGllcjogc3BlYy50aWVyID8/IDAsIGlkeCwgc3BlYyB9KTtcbiAgICB9KTtcbiAgICB0aGlzLnRlcnJhaW4uZ2V0QXJtb3JlZEJsb2NrU3BlY3MoKS5mb3JFYWNoKChzcGVjLCBpZHgpID0+IHtcbiAgICAgIHNwYXduRW50cmllcy5wdXNoKHsga2luZDogJ2FybW9yZWQnLCB0aWVyOiBzcGVjLnRpZXIgPz8gMCwgaWR4LCBzcGVjIH0pO1xuICAgIH0pO1xuXG4gICAgY29uc3Qga2luZFJhbmsgPSB7IHN1cHBvcnQ6IDAsIGNvbnRhaW5lcjogMSwgYXJtb3JlZDogMiB9O1xuICAgIHNwYXduRW50cmllcy5zb3J0KChhLCBiKSA9PiBhLnRpZXIgLSBiLnRpZXIgfHwga2luZFJhbmtbYS5raW5kXSAtIGtpbmRSYW5rW2Iua2luZF0gfHwgYS5pZHggLSBiLmlkeCk7XG5cbiAgICBjb25zdCBmaW5kSGlnaGVzdFN0YWNrZWRTdXJmYWNlID0gKGN4OiBudW1iZXIsIHdpZHRoOiBudW1iZXIsIGdyb3VuZFk6IG51bWJlcik6IG51bWJlciA9PiB7XG4gICAgICBsZXQgeSA9IGdyb3VuZFk7XG4gICAgICBmb3IgKGNvbnN0IHN1cCBvZiB0aGlzLnN1cHBvcnRzKSB7XG4gICAgICAgIGlmIChNYXRoLmFicyhjeCAtIHN1cC54KSA8ICh3aWR0aCArIHN1cC53aWR0aCkgKiAwLjQ0KSB7XG4gICAgICAgICAgeSA9IE1hdGgubWluKHksIHN1cC55IC0gc3VwLmhlaWdodCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGZvciAoY29uc3QgZXhpc3Rpbmcgb2YgdGhpcy5jb250YWluZXJzKSB7XG4gICAgICAgIGlmIChNYXRoLmFicyhjeCAtIGV4aXN0aW5nLngpIDwgKHdpZHRoICsgZXhpc3Rpbmcud2lkdGgpICogMC40NCkge1xuICAgICAgICAgIHkgPSBNYXRoLm1pbih5LCBleGlzdGluZy55IC0gZXhpc3RpbmcuaGVpZ2h0KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgZm9yIChjb25zdCBhYiBvZiB0aGlzLmFybW9yZWRCbG9ja3MpIHtcbiAgICAgICAgaWYgKE1hdGguYWJzKGN4IC0gYWIueCkgPCAod2lkdGggKyBhYi53aWR0aCkgKiAwLjQ0KSB7XG4gICAgICAgICAgeSA9IE1hdGgubWluKHksIGFiLnkgLSBhYi5oZWlnaHQpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICByZXR1cm4geTtcbiAgICB9O1xuXG4gICAgZm9yIChjb25zdCBlbnRyeSBvZiBzcGF3bkVudHJpZXMpIHtcbiAgICAgIGlmIChlbnRyeS5raW5kID09PSAnc3VwcG9ydCcpIHtcbiAgICAgICAgY29uc3Qgc3AgPSBlbnRyeS5zcGVjO1xuICAgICAgICBjb25zdCBzdyA9IHNwLndpZHRoID8/IFNVUFBPUlRfREVGQVVMVF9XSURUSDtcbiAgICAgICAgY29uc3Qgc2ggPSBzcC5oZWlnaHQgPz8gU1VQUE9SVF9ERUZBVUxUX0hFSUdIVDtcbiAgICAgICAgY29uc3QgZ3JvdW5kWSA9IHRoaXMudGVycmFpbi5xdWVyeUNvbnRhaW5lckdyb3VuZFN1cHBvcnQoc3AueCwgc3Auc3RhcnRZID8/IDM2MCwgc3cpLmdyb3VuZFk7XG4gICAgICAgIGNvbnN0IHkgPSBmaW5kSGlnaGVzdFN0YWNrZWRTdXJmYWNlKHNwLngsIHN3LCBncm91bmRZKTtcblxuICAgICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLncoXG4gICAgICAgICAgdGhpcy5hZGRcbiAgICAgICAgICAgIC5pbWFnZShzcC54LCB5LCAnY29sbGFwc2libGUtc3VwcG9ydCcpXG4gICAgICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMjUyIC8gMjU2KVxuICAgICAgICAgICAgLnNldFNjYWxlKHN3IC8gU1VQUE9SVF9URVhfQk9EWV9XLCBzaCAvIFNVUFBPUlRfVEVYX0JPRFlfSClcbiAgICAgICAgICAgIC5zZXREZXB0aCgyMCksXG4gICAgICAgICk7XG5cbiAgICAgICAgY29uc3QgaHBCZyA9IHRoaXMudyhcbiAgICAgICAgICB0aGlzLmFkZFxuICAgICAgICAgICAgLnJlY3RhbmdsZShzcC54LCB5IC0gc2ggLSA4LCA1MiwgNiwgMHgxNDEwMGQsIDAuODUpXG4gICAgICAgICAgICAuc2V0U3Ryb2tlU3R5bGUoMSwgMHg1YzRjM2YsIDAuOSlcbiAgICAgICAgICAgIC5zZXREZXB0aCgzOSlcbiAgICAgICAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKSxcbiAgICAgICAgKTtcbiAgICAgICAgY29uc3QgaHBCYXIgPSB0aGlzLncoXG4gICAgICAgICAgdGhpcy5hZGRcbiAgICAgICAgICAgIC5yZWN0YW5nbGUoc3AueCAtIDI1LCB5IC0gc2ggLSA4LCA1MCwgNCwgMHhmMmI0NDQsIDEpXG4gICAgICAgICAgICAuc2V0T3JpZ2luKDAsIDAuNSlcbiAgICAgICAgICAgIC5zZXREZXB0aCg0MClcbiAgICAgICAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKSxcbiAgICAgICAgKTtcblxuICAgICAgICB0aGlzLnN1cHBvcnRzLnB1c2goe1xuICAgICAgICAgIGlkOiBlbnRyeS5pZHgsXG4gICAgICAgICAgeDogc3AueCxcbiAgICAgICAgICB5LFxuICAgICAgICAgIHZ5OiAwLFxuICAgICAgICAgIGdyb3VuZGVkOiB0cnVlLFxuICAgICAgICAgIGZhbGxTdGFydFk6IHksXG4gICAgICAgICAgd2lkdGg6IHN3LFxuICAgICAgICAgIGhlaWdodDogc2gsXG4gICAgICAgICAgaHA6IFNVUFBPUlRfTUFYX0hQLFxuICAgICAgICAgIG1heEhwOiBTVVBQT1JUX01BWF9IUCxcbiAgICAgICAgICBzcHJpdGUsXG4gICAgICAgICAgaHBCZyxcbiAgICAgICAgICBocEJhcixcbiAgICAgICAgfSk7XG4gICAgICB9IGVsc2UgaWYgKGVudHJ5LmtpbmQgPT09ICdjb250YWluZXInKSB7XG4gICAgICAgIGNvbnN0IHNwID0gZW50cnkuc3BlYztcbiAgICAgICAgY29uc3QgdGV4S2V5ID0gc3AudmFyaWFudCA9PT0gJ3J1c3QnID8gJ2NvbnRhaW5lci1ydXN0JyA6ICdjb250YWluZXItc2xhdGUnO1xuICAgICAgICBjb25zdCBncm91bmRZID0gdGhpcy50ZXJyYWluLnF1ZXJ5Q29udGFpbmVyR3JvdW5kU3VwcG9ydChzcC54LCBzcC5zdGFydFkgPz8gMzYwLCBDT05UQUlORVJfV0lEVEgpLmdyb3VuZFk7XG4gICAgICAgIGNvbnN0IHkgPSBmaW5kSGlnaGVzdFN0YWNrZWRTdXJmYWNlKHNwLngsIENPTlRBSU5FUl9XSURUSCwgZ3JvdW5kWSk7XG5cbiAgICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy53KFxuICAgICAgICAgIHRoaXMuYWRkXG4gICAgICAgICAgICAuaW1hZ2Uoc3AueCwgeSwgdGV4S2V5KVxuICAgICAgICAgICAgLnNldE9yaWdpbigwLjUsIDI1MCAvIDI1NilcbiAgICAgICAgICAgIC5zZXRTY2FsZShDT05UQUlORVJfU0NBTEUpXG4gICAgICAgICAgICAuc2V0RGVwdGgoMjEpLFxuICAgICAgICApO1xuXG4gICAgICAgIGNvbnN0IGhwQmcgPSB0aGlzLncoXG4gICAgICAgICAgdGhpcy5hZGRcbiAgICAgICAgICAgIC5yZWN0YW5nbGUoc3AueCwgeSAtIENPTlRBSU5FUl9IRUlHSFQgLSA4LCA1MiwgNiwgMHgxNDEwMGQsIDAuODUpXG4gICAgICAgICAgICAuc2V0U3Ryb2tlU3R5bGUoMSwgMHg1YzRjM2YsIDAuOSlcbiAgICAgICAgICAgIC5zZXREZXB0aCgzOSlcbiAgICAgICAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKSxcbiAgICAgICAgKTtcbiAgICAgICAgY29uc3QgaHBCYXIgPSB0aGlzLncoXG4gICAgICAgICAgdGhpcy5hZGRcbiAgICAgICAgICAgIC5yZWN0YW5nbGUoc3AueCAtIDI1LCB5IC0gQ09OVEFJTkVSX0hFSUdIVCAtIDgsIDUwLCA0LCAweGU1OWMzOCwgMSlcbiAgICAgICAgICAgIC5zZXRPcmlnaW4oMCwgMC41KVxuICAgICAgICAgICAgLnNldERlcHRoKDQwKVxuICAgICAgICAgICAgLnNldFZpc2libGUoZmFsc2UpLFxuICAgICAgICApO1xuXG4gICAgICAgIHRoaXMuY29udGFpbmVycy5wdXNoKHtcbiAgICAgICAgICBpZDogZW50cnkuaWR4LFxuICAgICAgICAgIHg6IHNwLngsXG4gICAgICAgICAgeSxcbiAgICAgICAgICB2eTogMCxcbiAgICAgICAgICBncm91bmRlZDogdHJ1ZSxcbiAgICAgICAgICBmYWxsU3RhcnRZOiB5LFxuICAgICAgICAgIHRpbHRBbmdsZTogMCxcbiAgICAgICAgICB3aWR0aDogQ09OVEFJTkVSX1dJRFRILFxuICAgICAgICAgIGhlaWdodDogQ09OVEFJTkVSX0hFSUdIVCxcbiAgICAgICAgICBocDogQ09OVEFJTkVSX01BWF9IUCxcbiAgICAgICAgICBtYXhIcDogQ09OVEFJTkVSX01BWF9IUCxcbiAgICAgICAgICB2YXJpYW50OiBzcC52YXJpYW50LFxuICAgICAgICAgIHNwcml0ZSxcbiAgICAgICAgICBocEJnLFxuICAgICAgICAgIGhwQmFyLFxuICAgICAgICB9KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IHNwID0gZW50cnkuc3BlYztcbiAgICAgICAgbGV0IHk6IG51bWJlcjtcbiAgICAgICAgaWYgKHNwLm9uQmFycmllciAmJiB0aGlzLmJhcnJpZXJTZWdtZW50cy5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgeSA9IE1hdGgubWluKC4uLnRoaXMuYmFycmllclNlZ21lbnRzLm1hcCgoc2VnKSA9PiBzZWcueSAtIHNlZy5oZWlnaHQpKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBjb25zdCBncm91bmRZID0gdGhpcy50ZXJyYWluLnF1ZXJ5Q29udGFpbmVyR3JvdW5kU3VwcG9ydChzcC54LCBzcC5zdGFydFkgPz8gMjIwLCBzcC53aWR0aCkuZ3JvdW5kWTtcbiAgICAgICAgICB5ID0gZmluZEhpZ2hlc3RTdGFja2VkU3VyZmFjZShzcC54LCBzcC53aWR0aCwgZ3JvdW5kWSk7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCB0ZXhLZXkgPSBgYXJtb3JlZC1ibG9jay0ke2VudHJ5LmlkeH1gO1xuICAgICAgICB0aGlzLmNyZWF0ZUFybW9yZWRCbG9ja1RleHR1cmUodGV4S2V5LCBzcC53aWR0aCwgc3AuaGVpZ2h0KTtcblxuICAgICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLncoXG4gICAgICAgICAgdGhpcy5hZGQuaW1hZ2Uoc3AueCwgeSwgdGV4S2V5KS5zZXRPcmlnaW4oMC41LCAxKS5zZXREZXB0aCgyMS41KSxcbiAgICAgICAgKTtcblxuICAgICAgICBjb25zdCBocEJnID0gdGhpcy53KFxuICAgICAgICAgIHRoaXMuYWRkXG4gICAgICAgICAgICAucmVjdGFuZ2xlKHNwLngsIHkgLSBzcC5oZWlnaHQgLSA4LCA1MiwgNiwgMHgxNDEwMGQsIDAuODUpXG4gICAgICAgICAgICAuc2V0U3Ryb2tlU3R5bGUoMSwgMHg1YzRjM2YsIDAuOSlcbiAgICAgICAgICAgIC5zZXREZXB0aCgzOSlcbiAgICAgICAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKSxcbiAgICAgICAgKTtcbiAgICAgICAgY29uc3QgaHBCYXIgPSB0aGlzLncoXG4gICAgICAgICAgdGhpcy5hZGRcbiAgICAgICAgICAgIC5yZWN0YW5nbGUoc3AueCAtIDI1LCB5IC0gc3AuaGVpZ2h0IC0gOCwgNTAsIDQsIDB4OWNiNGM5LCAxKVxuICAgICAgICAgICAgLnNldE9yaWdpbigwLCAwLjUpXG4gICAgICAgICAgICAuc2V0RGVwdGgoNDApXG4gICAgICAgICAgICAuc2V0VmlzaWJsZShmYWxzZSksXG4gICAgICAgICk7XG5cbiAgICAgICAgdGhpcy5hcm1vcmVkQmxvY2tzLnB1c2goe1xuICAgICAgICAgIGlkOiBlbnRyeS5pZHgsXG4gICAgICAgICAgeDogc3AueCxcbiAgICAgICAgICB5LFxuICAgICAgICAgIHZ5OiAwLFxuICAgICAgICAgIGdyb3VuZGVkOiB0cnVlLFxuICAgICAgICAgIGZhbGxTdGFydFk6IHksXG4gICAgICAgICAgd2lkdGg6IHNwLndpZHRoLFxuICAgICAgICAgIGhlaWdodDogc3AuaGVpZ2h0LFxuICAgICAgICAgIGhwOiBBUk1PUkVEX0JMT0NLX01BWF9IUCxcbiAgICAgICAgICBtYXhIcDogQVJNT1JFRF9CTE9DS19NQVhfSFAsXG4gICAgICAgICAgc3R5bGU6IHNwLnN0eWxlLFxuICAgICAgICAgIHNwcml0ZSxcbiAgICAgICAgICBocEJnLFxuICAgICAgICAgIGhwQmFyLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAzLiBQbGFjZSBoZWF2eSBzdGVlbCBkcnVtcyBhY3Jvc3MgdGFjdGljYWwgc2NyYXAgeWFyZCBzcG90cyAoY2FuIHJlc3Qgb24gdGVycmFpbiwgc3VwcG9ydHMsIGNvbnRhaW5lcnMsIG9yIGFybW9yKVxuICAgIGNvbnN0IGJhcnJlbFNwb3RzID0gdGhpcy50ZXJyYWluLmdldEJhcnJlbFNwb3RzKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBiYXJyZWxTcG90cy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgYnggPSBiYXJyZWxTcG90c1tpXS54O1xuICAgICAgbGV0IGJ5ID0gdGhpcy50ZXJyYWluLmZpbmRTdXJmYWNlQmVsb3coYngsIGJhcnJlbFNwb3RzW2ldLnN0YXJ0WSk7XG4gICAgICBjb25zdCBwcm9wVG9wID0gdGhpcy5nZXRDb250YWluZXJUb3BVbmRlcihieCwgYmFycmVsU3BvdHNbaV0uc3RhcnRZLCAxNik7XG4gICAgICBpZiAocHJvcFRvcCAhPT0gbnVsbCAmJiBwcm9wVG9wIDwgYnkpIHtcbiAgICAgICAgYnkgPSBwcm9wVG9wO1xuICAgICAgfVxuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy53KFxuICAgICAgICB0aGlzLmFkZFxuICAgICAgICAgIC5pbWFnZShieCwgYnksICdzdGVlbC1iYXJyZWwnKVxuICAgICAgICAgIC5zZXRPcmlnaW4oMC41LCAyNTIgLyAyNTYpXG4gICAgICAgICAgLnNldFNjYWxlKDAuMjEpXG4gICAgICAgICAgLnNldERlcHRoKDIyKSxcbiAgICAgICk7XG5cbiAgICAgIHRoaXMuYmFycmVscy5wdXNoKHtcbiAgICAgICAgaWQ6IGksXG4gICAgICAgIHg6IGJ4LFxuICAgICAgICB5OiBieSxcbiAgICAgICAgdnk6IDAsXG4gICAgICAgIGdyb3VuZGVkOiB0cnVlLFxuICAgICAgICB3aWR0aDogMzQsXG4gICAgICAgIGhlaWdodDogNTIsXG4gICAgICAgIHNwcml0ZSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmh1ZCkge1xuICAgICAgdGhpcy5odWQuc2V0TWFwTmFtZSh0aGlzLnRlcnJhaW4uZ2V0TWFwTmFtZSgpKTtcbiAgICB9XG5cbiAgICB0aGlzLnN5bmNUYW5rVmlzdWFscyh0aGlzLnBsYXllciwgdGhpcy5wbGF5ZXJWaXMpO1xuICAgIHRoaXMuc3luY1RhbmtWaXN1YWxzKHRoaXMuZW5lbXksIHRoaXMuZW5lbXlWaXMpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVCYXJyaWVyU2VnbWVudFRleHR1cmUoXG4gICAga2V5OiBzdHJpbmcsXG4gICAgd2lkdGg6IG51bWJlcixcbiAgICBiYXNlV2lkdGg6IG51bWJlcixcbiAgICBoZWlnaHQ6IG51bWJlcixcbiAgICBsZXZlbDogbnVtYmVyLFxuICAgIHRvdGFsTGV2ZWxzOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGlmICh0aGlzLnRleHR1cmVzLmV4aXN0cyhrZXkpKSB7XG4gICAgICB0aGlzLnRleHR1cmVzLnJlbW92ZShrZXkpO1xuICAgIH1cbiAgICBjb25zdCB0ZXhXID0gbGV2ZWwgPT09IDAgPyBiYXNlV2lkdGggOiB3aWR0aDtcbiAgICBjb25zdCB0ZXggPSB0aGlzLnRleHR1cmVzLmNyZWF0ZUNhbnZhcyhrZXksIHRleFcsIGhlaWdodCkhO1xuICAgIGNvbnN0IGN0eCA9IHRleC5nZXRDb250ZXh0KCk7XG5cbiAgICBjb25zdCBieDAgPSAwO1xuICAgIGNvbnN0IGJ4MSA9IHRleFc7XG4gICAgY29uc3QgeDAgPSBNYXRoLmZsb29yKCh0ZXhXIC0gd2lkdGgpICogMC41KTtcbiAgICBjb25zdCB4MSA9IHgwICsgd2lkdGg7XG4gICAgY29uc3QgZmxhbmdlWSA9IGxldmVsID09PSAwID8gTWF0aC5tYXgoOCwgaGVpZ2h0IC0gMjYpIDogaGVpZ2h0O1xuXG4gICAgY29uc3QgYnVpbGRQYXRoID0gKCkgPT4ge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4MCArIDEuNSwgMS41KTtcbiAgICAgIGN0eC5saW5lVG8oeDEgLSAxLjUsIDEuNSk7XG4gICAgICBpZiAobGV2ZWwgPT09IDAgJiYgYmFzZVdpZHRoID4gd2lkdGgpIHtcbiAgICAgICAgY3R4LmxpbmVUbyh4MSAtIDEuNSwgZmxhbmdlWSk7XG4gICAgICAgIGN0eC5saW5lVG8oYngxIC0gMS41LCBmbGFuZ2VZKTtcbiAgICAgICAgY3R4LmxpbmVUbyhieDEgLSAxLjUsIGhlaWdodCAtIDEuNSk7XG4gICAgICAgIGN0eC5saW5lVG8oYngwICsgMS41LCBoZWlnaHQgLSAxLjUpO1xuICAgICAgICBjdHgubGluZVRvKGJ4MCArIDEuNSwgZmxhbmdlWSk7XG4gICAgICAgIGN0eC5saW5lVG8oeDAgKyAxLjUsIGZsYW5nZVkpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY3R4LmxpbmVUbyh4MSAtIDEuNSwgaGVpZ2h0IC0gMS41KTtcbiAgICAgICAgY3R4LmxpbmVUbyh4MCArIDEuNSwgaGVpZ2h0IC0gMS41KTtcbiAgICAgIH1cbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICB9O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBidWlsZFBhdGgoKTtcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgY29uc3QgYmFycmllclRleCA9IHRoaXMudGV4dHVyZXMuZ2V0KCdjZW50ZXItYmFycmllcicpO1xuICAgIGNvbnN0IGJhcnJpZXJTcmMgPSBiYXJyaWVyVGV4Py5nZXRTb3VyY2VJbWFnZSgpIGFzIEhUTUxJbWFnZUVsZW1lbnQgfCBIVE1MQ2FudmFzRWxlbWVudCB8IHVuZGVmaW5lZDtcbiAgICBpZiAoYmFycmllclNyYykge1xuICAgICAgLy8gTWFwIGVhY2ggbGV2ZWwgZnJvbSBib3R0b20gKDApIHRvIHRvcCAodG90YWxMZXZlbHMgLSAxKSB0byBpdHMgbWF0Y2hpbmcgc2xpY2Ugb2YgY2VudGVyX2JhcnJpZXIucG5nXG4gICAgICBjb25zdCBzcmNYID0gNzk7XG4gICAgICBjb25zdCBzcmNXID0gMzUzO1xuICAgICAgY29uc3Qgc3JjVG90YWxZID0gNTtcbiAgICAgIGNvbnN0IHNyY1RvdGFsSCA9IDUwMztcbiAgICAgIGNvbnN0IHNsaWNlRnJhYyA9IDEgLyB0b3RhbExldmVscztcbiAgICAgIGNvbnN0IHRvcEZyYWMgPSAodG90YWxMZXZlbHMgLSAxIC0gbGV2ZWwpICogc2xpY2VGcmFjO1xuICAgICAgY29uc3Qgc3kgPSBzcmNUb3RhbFkgKyBNYXRoLnJvdW5kKHRvcEZyYWMgKiBzcmNUb3RhbEgpO1xuICAgICAgY29uc3Qgc2ggPSBNYXRoLm1heCgyMCwgTWF0aC5yb3VuZChzbGljZUZyYWMgKiBzcmNUb3RhbEgpKTtcbiAgICAgIGN0eC5kcmF3SW1hZ2UoYmFycmllclNyYywgc3JjWCwgc3ksIHNyY1csIHNoLCAtMiwgMCwgdGV4VyArIDQsIGhlaWdodCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzczNTAzNic7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGV4VywgaGVpZ2h0KTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgbW9kdWxhciBzdGVlbCBiZWFtIGRpdmlkZXIgdHJpbSBhdCBib3R0b20vdG9wIG9mIGVhY2ggbGV2ZWxcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjgsIDIyLCAxOCwgMC43OCknO1xuICAgIGN0eC5maWxsUmVjdCh4MCwgMCwgd2lkdGgsIDYpO1xuICAgIGN0eC5maWxsUmVjdCh4MCwgaGVpZ2h0IC0gNSwgd2lkdGgsIDUpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzhiNzM1Yic7XG4gICAgZm9yIChsZXQgcnggPSB4MCArIDEyOyByeCA8IHgxIC0gODsgcnggKz0gMjApIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocngsIDMsIDEuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICBpZiAobGV2ZWwgPT09IDApIHtcbiAgICAgIGNvbnN0IGJhc2VHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIGhlaWdodCAtIDI0LCAwLCBoZWlnaHQpO1xuICAgICAgYmFzZUdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDE4LCAxMiwgOCwgMCknKTtcbiAgICAgIGJhc2VHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxMiwgOCwgNiwgMC41OCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBiYXNlR3JhZDtcbiAgICAgIGN0eC5maWxsUmVjdCgwLCBoZWlnaHQgLSAyNCwgdGV4VywgMjQpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICBidWlsZFBhdGgoKTtcbiAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzFiMTIwZCc7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgdGV4LnJlZnJlc2goKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlQXJtb3JlZEJsb2NrVGV4dHVyZShrZXk6IHN0cmluZywgd2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy50ZXh0dXJlcy5leGlzdHMoa2V5KSkge1xuICAgICAgdGhpcy50ZXh0dXJlcy5yZW1vdmUoa2V5KTtcbiAgICB9XG4gICAgY29uc3QgdGV4ID0gdGhpcy50ZXh0dXJlcy5jcmVhdGVDYW52YXMoa2V5LCB3aWR0aCwgaGVpZ2h0KSE7XG4gICAgY29uc3QgY3R4ID0gdGV4LmdldENvbnRleHQoKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yZWN0KDAsIDAsIHdpZHRoLCBoZWlnaHQpO1xuICAgIGN0eC5jbGlwKCk7XG5cbiAgICBjb25zdCBhcm1vclRleCA9IHRoaXMudGV4dHVyZXMuZ2V0KCdhcm1vcmVkLXBsYXRlJyk7XG4gICAgY29uc3QgYXJtb3JTcmMgPSBhcm1vclRleD8uZ2V0U291cmNlSW1hZ2UoKSBhcyBIVE1MSW1hZ2VFbGVtZW50IHwgSFRNTENhbnZhc0VsZW1lbnQgfCB1bmRlZmluZWQ7XG4gICAgaWYgKGFybW9yU3JjKSB7XG4gICAgICBjb25zdCBtb2RIID0gTWF0aC5taW4oaGVpZ2h0LCBNYXRoLm1heCgzNiwgTWF0aC5yb3VuZCh3aWR0aCAqIDAuOTUpKSk7XG4gICAgICBmb3IgKGxldCBweSA9IDA7IHB5IDwgaGVpZ2h0OyBweSArPSBtb2RIKSB7XG4gICAgICAgIGNvbnN0IGRyYXdIID0gTWF0aC5taW4obW9kSCwgaGVpZ2h0IC0gcHkpO1xuICAgICAgICBjdHguZHJhd0ltYWdlKGFybW9yU3JjLCA1LCAyMSwgMjQ2LCAyMzAsIDAsIHB5LCB3aWR0aCwgZHJhd0gpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMzZjQ3NTAnO1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIHdpZHRoLCBoZWlnaHQpO1xuICAgIH1cblxuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgMCwgd2lkdGgsIDApO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDIwNSwgMjIyLCAyNDAsIDAuMTgpJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMC41LCAncmdiYSgzMCwgMzYsIDQ0LCAwLjA1KScpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDEwLCAxMiwgMTYsIDAuNDIpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHdpZHRoLCBoZWlnaHQpO1xuXG4gICAgY29uc3Qgc3RyaXBlSCA9IE1hdGgubWluKDgsIE1hdGgubWF4KDUsIE1hdGguZmxvb3IoaGVpZ2h0ICogMC4xNikpKTtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucmVjdCgwLCAwLCB3aWR0aCwgc3RyaXBlSCk7XG4gICAgY3R4LmNsaXAoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNkNDhkMjAnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3aWR0aCwgc3RyaXBlSCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMWQxYzFhJztcbiAgICBmb3IgKGxldCBoeCA9IC0xNjsgaHggPCB3aWR0aCArIDE2OyBoeCArPSAxNCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhoeCwgc3RyaXBlSCk7XG4gICAgICBjdHgubGluZVRvKGh4ICsgNiwgMCk7XG4gICAgICBjdHgubGluZVRvKGh4ICsgMTEsIDApO1xuICAgICAgY3R4LmxpbmVUbyhoeCArIDUsIHN0cmlwZUgpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzEyMTUxYSc7XG4gICAgY3R4LnN0cm9rZVJlY3QoMS41LCAxLjUsIHdpZHRoIC0gMywgaGVpZ2h0IC0gMyk7XG4gICAgdGV4LnJlZnJlc2goKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlVGFua1Zpc3VhbCh0YW5rOiBUYW5rU3RhdGUsIGh1bGxLZXk6IHN0cmluZyk6IFRhbmtWaXN1YWwge1xuICAgIGNvbnN0IGh1bGxPcmlnaW5ZID0gdGFuay5pZCA9PT0gJ3BsYXllcicgPyAyNTAgLyAyNTYgOiAyNTIgLyAyNTY7XG4gICAgY29uc3QgaHVsbCA9IHRoaXMudyhcbiAgICAgIHRoaXMuYWRkLmltYWdlKHRhbmsueCwgdGFuay55LCBodWxsS2V5KS5zZXRPcmlnaW4oMC41LCBodWxsT3JpZ2luWSkuc2V0U2NhbGUoVEFOS19TQ0FMRSkuc2V0RGVwdGgoMjYpLFxuICAgICk7XG5cbiAgICBjb25zdCBiYXJyZWwgPSB0aGlzLncoXG4gICAgICB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UodGFuay54LCB0YW5rLnksICdndW4tYmFycmVsJylcbiAgICAgICAgLnNldE9yaWdpbigyOCAvIDI1NiwgMC41KVxuICAgICAgICAuc2V0U2NhbGUoQkFSUkVMX1NDQUxFKVxuICAgICAgICAuc2V0RGVwdGgoMjUpLFxuICAgICk7XG4gICAgaWYgKHRhbmsuZmFjaW5nID09PSAtMSkge1xuICAgICAgYmFycmVsLnNldEZsaXBZKHRydWUpO1xuICAgIH1cblxuICAgIGNvbnN0IGhwQmcgPSB0aGlzLncoXG4gICAgICB0aGlzLmFkZC5yZWN0YW5nbGUodGFuay54LCB0YW5rLnkgLSA2OCwgNTYsIDgsIDB4MTQxMDBkLCAwLjg1KS5zZXRTdHJva2VTdHlsZSgxLCAweDVjNGMzZiwgMC45KS5zZXREZXB0aCg0MCksXG4gICAgKTtcbiAgICBjb25zdCBocEJhciA9IHRoaXMudyhcbiAgICAgIHRoaXMuYWRkXG4gICAgICAgIC5yZWN0YW5nbGUodGFuay54IC0gMjcsIHRhbmsueSAtIDY4LCA1NCwgNiwgdGFuay5pZCA9PT0gJ3BsYXllcicgPyAweDRkOTRkYiA6IDB4ZTM1NDQyLCAxKVxuICAgICAgICAuc2V0T3JpZ2luKDAsIDAuNSlcbiAgICAgICAgLnNldERlcHRoKDQxKSxcbiAgICApO1xuXG4gICAgcmV0dXJuIHsgaHVsbCwgYmFycmVsLCBocEJnLCBocEJhciB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jVGFua1Zpc3VhbHModGFuazogVGFua1N0YXRlLCB2aXM6IFRhbmtWaXN1YWwpOiB2b2lkIHtcbiAgICBjb25zdCBhbGl2ZSA9IHRhbmsuaHAgPiAwO1xuICAgIHZpcy5odWxsLnNldFZpc2libGUoYWxpdmUpO1xuICAgIHZpcy5iYXJyZWwuc2V0VmlzaWJsZShhbGl2ZSk7XG4gICAgdmlzLmhwQmcuc2V0VmlzaWJsZShhbGl2ZSAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKTtcbiAgICB2aXMuaHBCYXIuc2V0VmlzaWJsZShhbGl2ZSAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKTtcbiAgICBpZiAoIWFsaXZlKSByZXR1cm47XG5cbiAgICB2aXMuaHVsbC5zZXRQb3NpdGlvbih0YW5rLngsIHRhbmsueSk7XG4gICAgdmlzLmh1bGwuc2V0Um90YXRpb24odGFuay5zbG9wZUFuZ2xlKTtcblxuICAgIC8vIFR1cnJldCBwaXZvdCBvZmZzZXQgaW4gbG9jYWwgaHVsbCBzcGFjZVxuICAgIGNvbnN0IGxvY2FsRHggPSB0YW5rLmlkID09PSAncGxheWVyJyA/ICgyOTQgLSAyNTYpICogVEFOS19TQ0FMRSA6ICgyMTIgLSAyNTYpICogVEFOS19TQ0FMRTtcbiAgICBjb25zdCBsb2NhbER5ID0gdGFuay5pZCA9PT0gJ3BsYXllcicgPyAoMTIwIC0gMjUwKSAqIFRBTktfU0NBTEUgOiAoMTA4IC0gMjUyKSAqIFRBTktfU0NBTEU7XG5cbiAgICBjb25zdCBjb3NTID0gTWF0aC5jb3ModGFuay5zbG9wZUFuZ2xlKTtcbiAgICBjb25zdCBzaW5TID0gTWF0aC5zaW4odGFuay5zbG9wZUFuZ2xlKTtcbiAgICBjb25zdCBwaXZvdFggPSB0YW5rLnggKyBsb2NhbER4ICogY29zUyAtIGxvY2FsRHkgKiBzaW5TO1xuICAgIGNvbnN0IHBpdm90WSA9IHRhbmsueSArIGxvY2FsRHggKiBzaW5TICsgbG9jYWxEeSAqIGNvc1M7XG5cbiAgICB2aXMuYmFycmVsLnNldFBvc2l0aW9uKHBpdm90WCwgcGl2b3RZKTtcbiAgICB2aXMuYmFycmVsLnNldFJvdGF0aW9uKHRoaXMuZ2V0QmFycmVsV29ybGRSYWRpYW5zKHRhbmspKTtcblxuICAgIC8vIEluLXdvcmxkIGZsb2F0aW5nIEhQIGJhclxuICAgIGNvbnN0IGJhclcgPSA1NDtcbiAgICBjb25zdCBiYXJZID0gdGFuay55IC0gNjU7XG4gICAgdmlzLmhwQmcuc2V0UG9zaXRpb24odGFuay54LCBiYXJZKTtcbiAgICB2aXMuaHBCYXIuc2V0UG9zaXRpb24odGFuay54IC0gYmFyVyAqIDAuNSwgYmFyWSk7XG4gICAgY29uc3QgcmF0aW8gPSBQaGFzZXIuTWF0aC5DbGFtcCh0YW5rLmhwIC8gdGFuay5tYXhIcCwgMCwgMSk7XG4gICAgdmlzLmhwQmFyLnNldFNjYWxlKHJhdGlvLCAxKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0QmFycmVsV29ybGRSYWRpYW5zKHRhbms6IFRhbmtTdGF0ZSk6IG51bWJlciB7XG4gICAgY29uc3QgZWxldlJhZCA9IFBoYXNlci5NYXRoLkRlZ1RvUmFkKHRhbmsuYmFycmVsQW5nbGVEZWcpO1xuICAgIGlmICh0YW5rLmZhY2luZyA9PT0gMSkge1xuICAgICAgcmV0dXJuIC1lbGV2UmFkICsgdGFuay5zbG9wZUFuZ2xlICogMC40NTtcbiAgICB9XG4gICAgcmV0dXJuIE1hdGguUEkgKyBlbGV2UmFkICsgdGFuay5zbG9wZUFuZ2xlICogMC40NTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0TXV6emxlV29ybGRQb3ModGFuazogVGFua1N0YXRlLCB2aXM6IFRhbmtWaXN1YWwpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyBhbmdsZVJhZDogbnVtYmVyIH0ge1xuICAgIGNvbnN0IGFuZ2xlUmFkID0gdGhpcy5nZXRCYXJyZWxXb3JsZFJhZGlhbnModGFuayk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHZpcy5iYXJyZWwueCArIE1hdGguY29zKGFuZ2xlUmFkKSAqIEJBUlJFTF9NVVpaTEVfTEVOLFxuICAgICAgeTogdmlzLmJhcnJlbC55ICsgTWF0aC5zaW4oYW5nbGVSYWQpICogQkFSUkVMX01VWlpMRV9MRU4sXG4gICAgICBhbmdsZVJhZCxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRBbWJpZW5jZSgpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMucGhhc2UgPSAncGxheWVyX2FpbSc7XG4gICAgdGhpcy50dXJuTnVtYmVyID0gMTtcbiAgICB0aGlzLnR1cm5UaW1lTGVmdCA9IFRVUk5fVElNRV9MSU1JVDtcbiAgICB0aGlzLnN0YXRzLmRpZmZpY3VsdHkgPSB0aGlzLmRpZmZpY3VsdHk7XG4gICAgdGhpcy5lbmVteUxhc3RIcCA9IHRoaXMuZW5lbXkuaHA7XG4gICAgdGhpcy5haVdhc0Jsb2NrZWRMYXN0VHVybiA9IGZhbHNlO1xuICAgIHRoaXMucm9sbFdpbmQodHJ1ZSk7XG4gICAgdGhpcy5odWQuc2V0TGFzdFNob3RQb3dlcihudWxsKTtcbiAgICB0aGlzLnNwYXduQ2FsbG91dCh0aGlzLnBsYXllci54ICsgMTc1LCB0aGlzLnBsYXllci55IC0gMTIyLCBgU0VDVE9SOiAke3RoaXMudGVycmFpbi5nZXRNYXBOYW1lKCl9YCwgJyNmMmQwODQnKTtcbiAgICBzZXRUb3VjaENvbnRyb2xzKHRydWUpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckR5bmFtaWNPYmplY3RzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgcHIgb2YgdGhpcy5wcm9qZWN0aWxlcykge1xuICAgICAgcHIuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5wcm9qZWN0aWxlcyA9IFtdO1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJhcnJlbHMpIGIuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICB0aGlzLmJhcnJlbHMgPSBbXTtcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zdXBwb3J0cykge1xuICAgICAgcy5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgcy5ocEJnLmRlc3Ryb3koKTtcbiAgICAgIHMuaHBCYXIuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLnN1cHBvcnRzID0gW107XG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY29udGFpbmVycykge1xuICAgICAgYy5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgYy5ocEJnLmRlc3Ryb3koKTtcbiAgICAgIGMuaHBCYXIuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLmNvbnRhaW5lcnMgPSBbXTtcbiAgICBmb3IgKGNvbnN0IGFiIG9mIHRoaXMuYXJtb3JlZEJsb2Nrcykge1xuICAgICAgYWIuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgIGFiLmhwQmcuZGVzdHJveSgpO1xuICAgICAgYWIuaHBCYXIuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLmFybW9yZWRCbG9ja3MgPSBbXTtcbiAgICBmb3IgKGNvbnN0IHNlZyBvZiB0aGlzLmJhcnJpZXJTZWdtZW50cykge1xuICAgICAgc2VnLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICBzZWcuaHBCZy5kZXN0cm95KCk7XG4gICAgICBzZWcuaHBCYXIuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLmJhcnJpZXJTZWdtZW50cyA9IFtdO1xuICAgIGZvciAoY29uc3QgZCBvZiB0aGlzLmRlYnJpcykgZC5zcHJpdGUuZGVzdHJveSgpO1xuICAgIHRoaXMuZGVicmlzID0gW107XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSBwLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLnBsYXllclZpcy5odWxsLmRlc3Ryb3koKTtcbiAgICB0aGlzLnBsYXllclZpcy5iYXJyZWwuZGVzdHJveSgpO1xuICAgIHRoaXMucGxheWVyVmlzLmhwQmcuZGVzdHJveSgpO1xuICAgIHRoaXMucGxheWVyVmlzLmhwQmFyLmRlc3Ryb3koKTtcbiAgICB0aGlzLmVuZW15VmlzLmh1bGwuZGVzdHJveSgpO1xuICAgIHRoaXMuZW5lbXlWaXMuYmFycmVsLmRlc3Ryb3koKTtcbiAgICB0aGlzLmVuZW15VmlzLmhwQmcuZGVzdHJveSgpO1xuICAgIHRoaXMuZW5lbXlWaXMuaHBCYXIuZGVzdHJveSgpO1xuICB9XG5cbiAgcHVibGljIHJlc3RhcnRNYXRjaCh2YXJpYW50T3ZlcnJpZGU/OiBNYXBWYXJpYW50SWQpOiB2b2lkIHtcbiAgICB0aGlzLnJvdW5kU2VlZCArPSAxICsgTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogOTcpO1xuICAgIHRoaXMuY3VycmVudFZhcmlhbnQgPSB2YXJpYW50T3ZlcnJpZGUgPz8gdGhpcy5waWNrUmFuZG9tVmFyaWFudCh0aGlzLmN1cnJlbnRWYXJpYW50KTtcbiAgICB0aGlzLmF1ZGlvLnN0b3BFbmdpbmUoKTtcblxuICAgIHRoaXMuY2xlYXJEeW5hbWljT2JqZWN0cygpO1xuXG4gICAgdGhpcy5pbml0KCk7XG4gICAgdGhpcy5zZXR1cEJhdHRsZWZpZWxkKCk7XG4gICAgdGhpcy5zdGFydEdhbWUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0V2luZFN0YXRlKCk6IFdpbmRTdGF0ZSB7XG4gICAgY29uc3QgYWJzQWNjZWwgPSBNYXRoLmFicyh0aGlzLndpbmRBY2NlbCk7XG4gICAgaWYgKGFic0FjY2VsIDwgNCkge1xuICAgICAgcmV0dXJuIHsgYWNjZWw6IDAsIHNwZWVkTXBoOiAwLCBkaXJlY3Rpb246ICdjYWxtJyB9O1xuICAgIH1cbiAgICByZXR1cm4ge1xuICAgICAgYWNjZWw6IHRoaXMud2luZEFjY2VsLFxuICAgICAgc3BlZWRNcGg6IE1hdGgubWF4KDEsIE1hdGgucm91bmQoYWJzQWNjZWwgLyA0LjM1KSksXG4gICAgICBkaXJlY3Rpb246IHRoaXMud2luZEFjY2VsID4gMCA/ICdyaWdodCcgOiAnbGVmdCcsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcm9sbFdpbmQoaXNJbml0aWFsOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKGlzSW5pdGlhbCkge1xuICAgICAgbGV0IHcgPSAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIDc4O1xuICAgICAgaWYgKE1hdGguYWJzKHcpIDwgMTApIHcgPSBNYXRoLnJhbmRvbSgpIDwgMC4yNSA/IDAgOiAoTWF0aC5yYW5kb20oKSA8IDAuNSA/IC0yMiA6IDIyKTtcbiAgICAgIHRoaXMud2luZEFjY2VsID0gTWF0aC5yb3VuZCh3KTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gU2hpZnQgd2luZCBlYWNoIHR1cm46IG1vZGVyYXRlIGRyaWZ0IHdpdGggb2NjYXNpb25hbCBndXN0IHJldmVyc2FsXG4gICAgICBjb25zdCBmbGlwID0gTWF0aC5yYW5kb20oKSA8IDAuMjggPyAtMC42NSA6IDE7XG4gICAgICBjb25zdCBkZWx0YSA9IChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogNDg7XG4gICAgICBsZXQgbmV4dCA9IHRoaXMud2luZEFjY2VsICogZmxpcCArIGRlbHRhO1xuICAgICAgaWYgKE1hdGguYWJzKG5leHQpIDwgOCkgbmV4dCA9IDA7XG4gICAgICB0aGlzLndpbmRBY2NlbCA9IE1hdGgucm91bmQoUGhhc2VyLk1hdGguQ2xhbXAobmV4dCwgLVdJTkRfQUNDRUxfTUFYLCBXSU5EX0FDQ0VMX01BWCkpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUodGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQsIHRpbWUpO1xuICAgIHRoaXMudXBkYXRlQ2FtZXJhKGR0KTtcbiAgICB0aGlzLmRyYXdBaW1HdWlkZSgpO1xuICAgIHRoaXMuc3luY1RhbmtWaXN1YWxzKHRoaXMucGxheWVyLCB0aGlzLnBsYXllclZpcyk7XG4gICAgdGhpcy5zeW5jVGFua1Zpc3VhbHModGhpcy5lbmVteSwgdGhpcy5lbmVteVZpcyk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlciwgbm93TXMgPSBwZXJmb3JtYW5jZS5ub3coKSk6IHZvaWQge1xuICAgIC8vIDEuIFVwZGF0ZSBzZWdtZW50ZWQgY2VudHJhbCBwaWxsYXIsIGNvbGxhcHNpYmxlIHByb3BzIChzdXBwb3J0cy9jb250YWluZXJzL2FybW9yZWQgYmxvY2tzKSwgdGFua3MsIGFuZCBiYXJyZWxzXG4gICAgdGhpcy51cGRhdGVCYXJyaWVyUGh5c2ljcyhkdCk7XG4gICAgdGhpcy51cGRhdGVDb2xsYXBzaWJsZVByb3BzUGh5c2ljcyhkdCk7XG4gICAgdGhpcy51cGRhdGVUYW5rUGh5c2ljcyh0aGlzLnBsYXllciwgZHQpO1xuICAgIHRoaXMudXBkYXRlVGFua1BoeXNpY3ModGhpcy5lbmVteSwgZHQpO1xuICAgIHRoaXMudXBkYXRlQmFycmVsUGh5c2ljcyhkdCk7XG5cbiAgICAvLyAyLiBEYW1hZ2VkIHRhbmsgJiBjb250YWluZXIgc21va2Uvc3BhcmsgdmVudHMgKyBhbWJpZW50IHdpbmQgZHVzdFxuICAgIHRoaXMudXBkYXRlVGFua0RhbWFnZVZmeCh0aGlzLnBsYXllciwgZHQpO1xuICAgIHRoaXMudXBkYXRlVGFua0RhbWFnZVZmeCh0aGlzLmVuZW15LCBkdCk7XG4gICAgdGhpcy51cGRhdGVBbWJpZW50V2luZFZmeChkdCk7XG5cbiAgICAvLyAzLiBEZWJyaXMgJiBzcGFyay9zbW9rZSBwYXJ0aWNsZXNcbiAgICB0aGlzLnVwZGF0ZURlYnJpc0FuZFBhcnRpY2xlcyhkdCk7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIDQuIFBoYXNlIGxvZ2ljXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdwbGF5ZXJfYWltJykge1xuICAgICAgdGhpcy51cGRhdGVQbGF5ZXJUdXJuKGR0LCBub3dNcyk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAncGxheWVyX3Byb2plY3RpbGUnIHx8IHRoaXMucGhhc2UgPT09ICdhaV9wcm9qZWN0aWxlJykge1xuICAgICAgdGhpcy51cGRhdGVQcm9qZWN0aWxlcyhkdCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnYWlfdHVybicpIHtcbiAgICAgIHRoaXMudXBkYXRlQWlUdXJuKGR0LCBub3dNcyk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnc2V0dGxpbmcnKSB7XG4gICAgICB0aGlzLnNldHRsZVRpbWVyIC09IGR0O1xuICAgICAgY29uc3QgYWxsU2V0dGxlZCA9XG4gICAgICAgICh0aGlzLnBsYXllci5ncm91bmRlZCAmJiB0aGlzLmVuZW15Lmdyb3VuZGVkICYmIHRoaXMuYXJlQ29udGFpbmVyc0dyb3VuZGVkKCkpIHx8XG4gICAgICAgIHRoaXMuc2V0dGxlVGltZXIgPCAtMi40O1xuICAgICAgaWYgKHRoaXMuc2V0dGxlVGltZXIgPD0gMCAmJiBhbGxTZXR0bGVkKSB7XG4gICAgICAgIGlmICh0aGlzLnBsYXllci5ocCA8PSAwIHx8IHRoaXMuZW5lbXkuaHAgPD0gMCkge1xuICAgICAgICAgIHRoaXMudHJpZ2dlckdhbWVPdmVyKCk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5wZW5kaW5nTmV4dFR1cm4gPT09ICdlbmVteScpIHtcbiAgICAgICAgICB0aGlzLmJlZ2luQWlUdXJuKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5iZWdpblBsYXllclR1cm4oKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYXJlQ29udGFpbmVyc0dyb3VuZGVkKCk6IGJvb2xlYW4ge1xuICAgIGZvciAoY29uc3Qgc2VnIG9mIHRoaXMuYmFycmllclNlZ21lbnRzKSB7XG4gICAgICBpZiAoc2VnLmhwID4gMCAmJiAhc2VnLmdyb3VuZGVkKSByZXR1cm4gZmFsc2U7XG4gICAgfVxuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnN1cHBvcnRzKSB7XG4gICAgICBpZiAocy5ocCA+IDAgJiYgIXMuZ3JvdW5kZWQpIHJldHVybiBmYWxzZTtcbiAgICB9XG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY29udGFpbmVycykge1xuICAgICAgaWYgKGMuaHAgPiAwICYmICFjLmdyb3VuZGVkKSByZXR1cm4gZmFsc2U7XG4gICAgfVxuICAgIGZvciAoY29uc3QgYWIgb2YgdGhpcy5hcm1vcmVkQmxvY2tzKSB7XG4gICAgICBpZiAoYWIuaHAgPiAwICYmICFhYi5ncm91bmRlZCkgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5iYXJyZWxzKSB7XG4gICAgICBpZiAoIWIuZ3JvdW5kZWQpIHJldHVybiBmYWxzZTtcbiAgICB9XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwcml2YXRlIHJlYWRHYW1lcGFkSW5wdXQoKTogeyBtb3ZlWDogbnVtYmVyOyBhaW1ZOiBudW1iZXI7IGZpcmVIZWxkOiBib29sZWFuIH0ge1xuICAgIGxldCBtb3ZlWCA9IDA7XG4gICAgbGV0IGFpbVkgPSAwO1xuICAgIGxldCBmaXJlSGVsZCA9IGZhbHNlO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzID8gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCkgOiBbXTtcbiAgICAgIGZvciAoY29uc3QgcGFkIG9mIHBhZHMpIHtcbiAgICAgICAgaWYgKCFwYWQpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBheDAgPSBwYWQuYXhlc1swXSA/PyAwO1xuICAgICAgICBjb25zdCBheDEgPSBwYWQuYXhlc1sxXSA/PyAwO1xuICAgICAgICBpZiAoTWF0aC5hYnMoYXgwKSA+IDAuMjUpIG1vdmVYID0gTWF0aC5zaWduKGF4MCk7XG4gICAgICAgIGlmIChNYXRoLmFicyhheDEpID4gMC4yNSkgYWltWSA9IC1NYXRoLnNpZ24oYXgxKTtcbiAgICAgICAgaWYgKHBhZC5idXR0b25zWzE0XT8ucHJlc3NlZCkgbW92ZVggPSAtMTtcbiAgICAgICAgaWYgKHBhZC5idXR0b25zWzE1XT8ucHJlc3NlZCkgbW92ZVggPSAxO1xuICAgICAgICBpZiAocGFkLmJ1dHRvbnNbMTJdPy5wcmVzc2VkKSBhaW1ZID0gMTtcbiAgICAgICAgaWYgKHBhZC5idXR0b25zWzEzXT8ucHJlc3NlZCkgYWltWSA9IC0xO1xuICAgICAgICBpZiAocGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQgfHwgcGFkLmJ1dHRvbnNbN10/LnByZXNzZWQpIGZpcmVIZWxkID0gdHJ1ZTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBnYW1lcGFkIGFjY2VzcyByZXN0cmljdGlvbnNcbiAgICB9XG4gICAgcmV0dXJuIHsgbW92ZVgsIGFpbVksIGZpcmVIZWxkIH07XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVBsYXllclR1cm4oZHQ6IG51bWJlciwgbm93TXM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3BsaXRDbGlja1F1ZXVlZCA9IGZhbHNlO1xuXG4gICAgLy8gVHVybiBjb3VudGRvd24gdGltZXJcbiAgICB0aGlzLnR1cm5UaW1lTGVmdCA9IE1hdGgubWF4KDAsIHRoaXMudHVyblRpbWVMZWZ0IC0gZHQpO1xuICAgIGlmICh0aGlzLnR1cm5UaW1lTGVmdCA8PSAwKSB7XG4gICAgICB0aGlzLmV4cGlyZVBsYXllclR1cm4oKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBncCA9IHRoaXMucmVhZEdhbWVwYWRJbnB1dCgpO1xuICAgIGNvbnN0IGZpcmVEb3duID0gdGhpcy5rZXlzLnNwYWNlLmlzRG93biB8fCB0aGlzLnBvaW50ZXJGaXJpbmcgfHwgZ3AuZmlyZUhlbGQ7XG5cbiAgICAvLyBTdGFydCAvIHN1c3RhaW4gY2hhcmdlXG4gICAgaWYgKGZpcmVEb3duICYmICF0aGlzLmlzQ2hhcmdpbmcpIHtcbiAgICAgIHRoaXMuaXNDaGFyZ2luZyA9IHRydWU7XG4gICAgICB0aGlzLmNoYXJnZVBvd2VyMDEgPSAwLjA4O1xuICAgICAgdGhpcy5jaGFyZ2VEaXIgPSAxO1xuICAgICAgdGhpcy5hdWRpby5zZXRFbmdpbmVNb3ZpbmcoZmFsc2UpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmlzQ2hhcmdpbmcpIHtcbiAgICAgIGlmIChmaXJlRG93bikge1xuICAgICAgICAvLyBDbGltYiBwb3dlciBzbW9vdGhseSAwLjA4IC0+IDEuMCBvdmVyIH4xLjI1cywgb3NjaWxsYXRpbmcgbmVhciB0b3AgaWYgaGVsZCBsb25nXG4gICAgICAgIHRoaXMuY2hhcmdlUG93ZXIwMSArPSB0aGlzLmNoYXJnZURpciAqIGR0ICogMC43NTtcbiAgICAgICAgaWYgKHRoaXMuY2hhcmdlUG93ZXIwMSA+PSAxLjApIHtcbiAgICAgICAgICB0aGlzLmNoYXJnZVBvd2VyMDEgPSAxLjA7XG4gICAgICAgICAgdGhpcy5jaGFyZ2VEaXIgPSAtMTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLmNoYXJnZVBvd2VyMDEgPD0gMC4xMiAmJiB0aGlzLmNoYXJnZURpciA9PT0gLTEpIHtcbiAgICAgICAgICB0aGlzLmNoYXJnZVBvd2VyMDEgPSAwLjEyO1xuICAgICAgICAgIHRoaXMuY2hhcmdlRGlyID0gMTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnNwYWNlV2FzRG93biA9IHRydWU7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFJlbGVhc2VkISBMYXVuY2ggYnVsbGV0IGFuZCBlbmQgcGxheWVyJ3MgdHVybiBpbW1lZGlhdGVseVxuICAgICAgICB0aGlzLnNwYWNlV2FzRG93biA9IGZhbHNlO1xuICAgICAgICB0aGlzLmZpcmVDdXJyZW50UGxheWVyU2hvdCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5zcGFjZVdhc0Rvd24gPSBmaXJlRG93bjtcblxuICAgIC8vIERyaXZpbmcgd2l0aGluIHR1cm4gdGltZSBjb25zdHJhaW50IChzdXBwb3J0aW5nIHR1bm5lbHMsIGJhcnJlbHMsIGJhcnJpZXIgJiBjb250YWluZXJzKVxuICAgIGxldCBtb3ZlRGlyOiAtMSB8IDAgfCAxID0gMDtcbiAgICBpZiAodGhpcy5rZXlzLmxlZnQuaXNEb3duIHx8IHRoaXMua2V5cy5hLmlzRG93biB8fCBncC5tb3ZlWCA8IDApIG1vdmVEaXIgLT0gMTtcbiAgICBpZiAodGhpcy5rZXlzLnJpZ2h0LmlzRG93biB8fCB0aGlzLmtleXMuZC5pc0Rvd24gfHwgZ3AubW92ZVggPiAwKSBtb3ZlRGlyICs9IDE7XG5cbiAgICBsZXQgbW92aW5nID0gZmFsc2U7XG4gICAgaWYgKG1vdmVEaXIgIT09IDApIHtcbiAgICAgIGNvbnN0IHN1cHBvcnROb3cgPSB0aGlzLnRlcnJhaW4ucXVlcnlTdXBwb3J0KHRoaXMucGxheWVyLngsIHRoaXMucGxheWVyLnksIDQ0LCAzOCk7XG4gICAgICBjb25zdCBuZWFyR3JvdW5kID0gdGhpcy5wbGF5ZXIuZ3JvdW5kZWQgfHwgTWF0aC5hYnMoc3VwcG9ydE5vdy5ncm91bmRZIC0gdGhpcy5wbGF5ZXIueSkgPD0gMTg7XG4gICAgICBpZiAobmVhckdyb3VuZCkge1xuICAgICAgICBtb3ZpbmcgPSB0aGlzLnRyeU1vdmVUYW5rSG9yaXoodGhpcy5wbGF5ZXIsIG1vdmVEaXIgYXMgLTEgfCAxLCBUQU5LX01PVkVfU1BFRUQsIGR0LCA3MCwgV09STERfVyAtIDcwKTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5hdWRpby5zZXRFbmdpbmVNb3ZpbmcobW92aW5nKTtcblxuICAgIC8vIEJhcnJlbCBlbGV2YXRpb25cbiAgICBsZXQgYWltRGlyID0gMDtcbiAgICBpZiAodGhpcy5rZXlzLnVwLmlzRG93biB8fCB0aGlzLmtleXMudy5pc0Rvd24gfHwgZ3AuYWltWSA+IDApIGFpbURpciArPSAxO1xuICAgIGlmICh0aGlzLmtleXMuZG93bi5pc0Rvd24gfHwgdGhpcy5rZXlzLnMuaXNEb3duIHx8IGdwLmFpbVkgPCAwKSBhaW1EaXIgLT0gMTtcblxuICAgIGlmIChhaW1EaXIgIT09IDAgfHwgdGhpcy5hbmdsZUFkanVzdFF1ZXVlICE9PSAwKSB7XG4gICAgICBjb25zdCBwcmV2QW5nbGUgPSBNYXRoLnJvdW5kKHRoaXMucGxheWVyLmJhcnJlbEFuZ2xlRGVnKTtcbiAgICAgIHRoaXMucGxheWVyLmJhcnJlbEFuZ2xlRGVnID0gUGhhc2VyLk1hdGguQ2xhbXAoXG4gICAgICAgIHRoaXMucGxheWVyLmJhcnJlbEFuZ2xlRGVnICsgYWltRGlyICogQkFSUkVMX0FJTV9TUEVFRCAqIGR0ICsgdGhpcy5hbmdsZUFkanVzdFF1ZXVlLFxuICAgICAgICAtNSxcbiAgICAgICAgODUsXG4gICAgICApO1xuICAgICAgdGhpcy5hbmdsZUFkanVzdFF1ZXVlID0gMDtcbiAgICAgIGlmIChNYXRoLnJvdW5kKHRoaXMucGxheWVyLmJhcnJlbEFuZ2xlRGVnKSAhPT0gcHJldkFuZ2xlKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVR1cnJldENsaWNrKG5vd01zKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyeU1vdmVUYW5rSG9yaXooXG4gICAgdGFuazogVGFua1N0YXRlLFxuICAgIG1vdmVEaXI6IC0xIHwgMSxcbiAgICBzcGVlZDogbnVtYmVyLFxuICAgIGR0OiBudW1iZXIsXG4gICAgbWluWDogbnVtYmVyLFxuICAgIG1heFg6IG51bWJlcixcbiAgKTogYm9vbGVhbiB7XG4gICAgY29uc3QgdG90YWxTdGVwID0gbW92ZURpciAqIHNwZWVkICogZHQ7XG4gICAgY29uc3QgY2xhbXBlZFRhcmdldCA9IFBoYXNlci5NYXRoLkNsYW1wKHRhbmsueCArIHRvdGFsU3RlcCwgbWluWCwgbWF4WCk7XG4gICAgY29uc3QgZGVsdGEgPSBjbGFtcGVkVGFyZ2V0IC0gdGFuay54O1xuICAgIGlmIChNYXRoLmFicyhkZWx0YSkgPCAwLjAxKSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCBzbW9vdGhBdFRhbmsgPSAoKTogYm9vbGVhbiA9PiB7XG4gICAgICBjb25zdCBwcm9iZVggPSBQaGFzZXIuTWF0aC5DbGFtcCh0YW5rLnggKyBtb3ZlRGlyICogMiwgbWluWCwgbWF4WCk7XG4gICAgICBpZiAodGhpcy5oaXRzT2JzdGFjbGVIb3Jpeih0YW5rLngsIHByb2JlWCwgdGFuay55LCA0NCkpIHtcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgfVxuICAgICAgY29uc3Qgc3VwQ2hlY2sgPSB0aGlzLnRlcnJhaW4ucXVlcnlTdXBwb3J0KHRhbmsueCwgdGFuay55LCA0NCwgMzgpO1xuICAgICAgY29uc3QgY1RvcENoZWNrID0gdGhpcy5nZXRDb250YWluZXJUb3BVbmRlcih0YW5rLngsIHRhbmsueSwgMzQpO1xuICAgICAgaWYgKGNUb3BDaGVjayAhPT0gbnVsbCAmJiBzdXBDaGVjay5ncm91bmRZID4gY1RvcENoZWNrICsgNikge1xuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICB9XG4gICAgICBjb25zdCBjaGFuZ2VkID0gdGhpcy50ZXJyYWluLnNtb290aFRlcnJhaW5VbmRlclRyZWFkcyh0YW5rLngsIHRhbmsueSwgNDQsIG1vdmVEaXIpO1xuICAgICAgaWYgKGNoYW5nZWQpIHtcbiAgICAgICAgY29uc3QgcG9zdFN1cCA9IHRoaXMudGVycmFpbi5xdWVyeVN1cHBvcnQodGFuay54LCB0YW5rLnksIDQ0LCAzOCk7XG4gICAgICAgIGlmIChwb3N0U3VwLmdyb3VuZFkgPD0gdGFuay55ICsgNikge1xuICAgICAgICAgIHRhbmsueSA9IHBvc3RTdXAuZ3JvdW5kWTtcbiAgICAgICAgICB0YW5rLmdyb3VuZGVkID0gdHJ1ZTtcbiAgICAgICAgICB0YW5rLnZ5ID0gMDtcbiAgICAgICAgfVxuICAgICAgICBpZiAoTWF0aC5yYW5kb20oKSA8IDAuNDUpIHtcbiAgICAgICAgICB0aGlzLnNwYXduUGFydGljbGUoXG4gICAgICAgICAgICAnZHVzdC1tb3RlJyxcbiAgICAgICAgICAgIHRhbmsueCArIG1vdmVEaXIgKiAzNiArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDEwLFxuICAgICAgICAgICAgdGFuay55IC0gMyxcbiAgICAgICAgICAgIC1tb3ZlRGlyICogKDE4ICsgTWF0aC5yYW5kb20oKSAqIDI0KSxcbiAgICAgICAgICAgIC0xNiAtIE1hdGgucmFuZG9tKCkgKiAyMixcbiAgICAgICAgICAgIDAuMzgsXG4gICAgICAgICAgICAwLjU1LFxuICAgICAgICAgICAgMC45NSxcbiAgICAgICAgICAgIDAuMzUsXG4gICAgICAgICAgICAweGJmYTA3YSxcbiAgICAgICAgICAgIHsgc3RhcnRBbHBoYTogMC41NSB9LFxuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHJldHVybiBjaGFuZ2VkO1xuICAgIH07XG5cbiAgICAvLyBBY3RpdmVseSBzbW9vdGgvZmxhdHRlbiBjcmF0ZXIgcmltcyBhbmQgc21hbGwgdGVycmFpbiBmYXVsdHMgc3RhcnRpbmcgYXQgdGhlIHRhbmsncyBsZWFkaW5nIGVkZ2VcbiAgICBzbW9vdGhBdFRhbmsoKTtcblxuICAgIGNvbnN0IHN1YlN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKE1hdGguYWJzKGRlbHRhKSAvIDIpKTtcbiAgICBjb25zdCBzdWJTdGVwID0gZGVsdGEgLyBzdWJTdGVwcztcbiAgICBsZXQgbW92ZWRUb3RhbCA9IDA7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN1YlN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IG5leHRYID0gUGhhc2VyLk1hdGguQ2xhbXAodGFuay54ICsgc3ViU3RlcCwgbWluWCwgbWF4WCk7XG4gICAgICBpZiAodGhpcy5oaXRzT2JzdGFjbGVIb3Jpeih0YW5rLngsIG5leHRYLCB0YW5rLnksIDQ0KSkge1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGlmICghdGhpcy50ZXJyYWluLmNhblRhbmtNb3ZlKG5leHRYLCBtb3ZlRGlyLCB0YW5rLnkpKSB7XG4gICAgICAgIGlmIChzbW9vdGhBdFRhbmsoKSAmJiB0aGlzLnRlcnJhaW4uY2FuVGFua01vdmUobmV4dFgsIG1vdmVEaXIsIHRhbmsueSkpIHtcbiAgICAgICAgICAvLyBTbW9vdGhlZCBlZGdlIGNsZWFyZWQgdGhlIGJsb2NrYWdlOyBwcm9jZWVkXG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIG1vdmVkVG90YWwgKz0gTWF0aC5hYnMobmV4dFggLSB0YW5rLngpO1xuICAgICAgdGFuay54ID0gbmV4dFg7XG5cbiAgICAgIC8vIEltbWVkaWF0ZWx5IHRyYWNrIHVwd2FyZC9kb3dud2FyZCBzbG9wZSBzbyBzdWJzZXF1ZW50IHN1Yi1zdGVwcyBjbGltYiBzbW9vdGhseVxuICAgICAgY29uc3Qgc3VwID0gdGhpcy50ZXJyYWluLnF1ZXJ5U3VwcG9ydCh0YW5rLngsIHRhbmsueSwgNDQsIDM4KTtcbiAgICAgIGNvbnN0IGNUb3AgPSB0aGlzLmdldENvbnRhaW5lclRvcFVuZGVyKHRhbmsueCwgdGFuay55LCAzNCk7XG4gICAgICBjb25zdCBncm91bmRZID0gY1RvcCAhPT0gbnVsbCAmJiBjVG9wIDwgc3VwLmdyb3VuZFkgPyBjVG9wIDogc3VwLmdyb3VuZFk7XG4gICAgICBpZiAoZ3JvdW5kWSA8PSB0YW5rLnkgKyA0KSB7XG4gICAgICAgIHRhbmsueSA9IGdyb3VuZFk7XG4gICAgICAgIHRhbmsuZ3JvdW5kZWQgPSB0cnVlO1xuICAgICAgICB0YW5rLnZ5ID0gMDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAobW92ZWRUb3RhbCA+IDAuMDUpIHtcbiAgICAgIGlmIChzdWJTdGVwcyA+IDEpIHtcbiAgICAgICAgc21vb3RoQXRUYW5rKCk7XG4gICAgICB9XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICBwcml2YXRlIGV4cGlyZVBsYXllclR1cm4oKTogdm9pZCB7XG4gICAgdGhpcy5pc0NoYXJnaW5nID0gZmFsc2U7XG4gICAgdGhpcy5jaGFyZ2VQb3dlcjAxID0gMDtcbiAgICB0aGlzLnBvaW50ZXJGaXJpbmcgPSBmYWxzZTtcbiAgICB0aGlzLnNwYWNlV2FzRG93biA9IGZhbHNlO1xuICAgIHRoaXMuc3BsaXRDbGlja1F1ZXVlZCA9IGZhbHNlO1xuICAgIHRoaXMuYW5nbGVBZGp1c3RRdWV1ZSA9IDA7XG4gICAgdGhpcy5hdWRpby5zZXRFbmdpbmVNb3ZpbmcoZmFsc2UpO1xuXG4gICAgdGhpcy5sYXN0SW1wYWN0WCA9IHRoaXMucGxheWVyLng7XG4gICAgdGhpcy5sYXN0SW1wYWN0WSA9IHRoaXMucGxheWVyLnkgLSA2MDtcbiAgICB0aGlzLnNwYXduQ2FsbG91dCh0aGlzLnBsYXllci54LCB0aGlzLnBsYXllci55IC0gNzgsIFwiVElNRSdTIFVQIVwiLCAnI2ZmN2E1OScpO1xuICAgIHRoaXMucGVuZGluZ05leHRUdXJuID0gJ2VuZW15JztcbiAgICB0aGlzLnNldHRsZVRpbWVyID0gMC41NTtcbiAgICB0aGlzLnBoYXNlID0gJ3NldHRsaW5nJztcbiAgfVxuXG4gIHByaXZhdGUgaGl0c09ic3RhY2xlSG9yaXooY3VyWDogbnVtYmVyLCBuZXh0WDogbnVtYmVyLCB5OiBudW1iZXIsIHRhbmtIYWxmVzogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYmFycmVscykge1xuICAgICAgaWYgKFxuICAgICAgICBNYXRoLmFicyhuZXh0WCAtIGIueCkgPCB0YW5rSGFsZlcgKyBiLndpZHRoICogMC40MiAmJlxuICAgICAgICBNYXRoLmFicyhuZXh0WCAtIGIueCkgPCBNYXRoLmFicyhjdXJYIC0gYi54KSAmJlxuICAgICAgICBNYXRoLmFicyh5IC0gYi55KSA8IDM4XG4gICAgICApIHtcbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICB9XG4gICAgfVxuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnN1cHBvcnRzKSB7XG4gICAgICBpZiAocy5ocCA8PSAwKSBjb250aW51ZTtcbiAgICAgIGlmIChcbiAgICAgICAgTWF0aC5hYnMobmV4dFggLSBzLngpIDwgdGFua0hhbGZXICsgcy53aWR0aCAqIDAuNDYgJiZcbiAgICAgICAgTWF0aC5hYnMobmV4dFggLSBzLngpIDwgTWF0aC5hYnMoY3VyWCAtIHMueCkgJiZcbiAgICAgICAgeSA+IHMueSAtIHMuaGVpZ2h0ICsgNiAmJlxuICAgICAgICB5IC0gNDAgPCBzLnlcbiAgICAgICkge1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgIH1cbiAgICB9XG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY29udGFpbmVycykge1xuICAgICAgaWYgKGMuaHAgPD0gMCkgY29udGludWU7XG4gICAgICBpZiAoXG4gICAgICAgIE1hdGguYWJzKG5leHRYIC0gYy54KSA8IHRhbmtIYWxmVyArIGMud2lkdGggKiAwLjQ2ICYmXG4gICAgICAgIE1hdGguYWJzKG5leHRYIC0gYy54KSA8IE1hdGguYWJzKGN1clggLSBjLngpICYmXG4gICAgICAgIHkgPiBjLnkgLSBjLmhlaWdodCArIDYgJiZcbiAgICAgICAgeSAtIDQwIDwgYy55XG4gICAgICApIHtcbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICB9XG4gICAgfVxuICAgIGZvciAoY29uc3QgYWIgb2YgdGhpcy5hcm1vcmVkQmxvY2tzKSB7XG4gICAgICBpZiAoYWIuaHAgPD0gMCkgY29udGludWU7XG4gICAgICBpZiAoXG4gICAgICAgIE1hdGguYWJzKG5leHRYIC0gYWIueCkgPCB0YW5rSGFsZlcgKyBhYi53aWR0aCAqIDAuNDYgJiZcbiAgICAgICAgTWF0aC5hYnMobmV4dFggLSBhYi54KSA8IE1hdGguYWJzKGN1clggLSBhYi54KSAmJlxuICAgICAgICB5ID4gYWIueSAtIGFiLmhlaWdodCArIDYgJiZcbiAgICAgICAgeSAtIDQwIDwgYWIueVxuICAgICAgKSB7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgfVxuICAgIH1cbiAgICBmb3IgKGNvbnN0IHNlZyBvZiB0aGlzLmJhcnJpZXJTZWdtZW50cykge1xuICAgICAgaWYgKHNlZy5ocCA8PSAwKSBjb250aW51ZTtcbiAgICAgIGlmIChcbiAgICAgICAgTWF0aC5hYnMobmV4dFggLSBzZWcueCkgPCB0YW5rSGFsZlcgKyBzZWcud2lkdGggKiAwLjQ2ICYmXG4gICAgICAgIE1hdGguYWJzKG5leHRYIC0gc2VnLngpIDwgTWF0aC5hYnMoY3VyWCAtIHNlZy54KSAmJlxuICAgICAgICB5ID4gc2VnLnkgLSBzZWcuaGVpZ2h0ICsgNiAmJlxuICAgICAgICB5IC0gNDAgPCBzZWcueVxuICAgICAgKSB7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICBwcml2YXRlIGZpcmVDdXJyZW50UGxheWVyU2hvdCgpOiB2b2lkIHtcbiAgICBjb25zdCBwb3dlciA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuY2hhcmdlUG93ZXIwMSwgMC4wOCwgMSk7XG4gICAgdGhpcy5pc0NoYXJnaW5nID0gZmFsc2U7XG4gICAgdGhpcy5wb2ludGVyRmlyaW5nID0gZmFsc2U7XG4gICAgdGhpcy5zcGxpdENsaWNrUXVldWVkID0gZmFsc2U7XG4gICAgdGhpcy5hdWRpby5zZXRFbmdpbmVNb3ZpbmcoZmFsc2UpO1xuICAgIHRoaXMuaHVkLnNldExhc3RTaG90UG93ZXIocG93ZXIpO1xuICAgIHRoaXMuc3RhdHMucGxheWVyU2hvdHMgKz0gMTtcblxuICAgIHRoaXMubGF1bmNoUHJvamVjdGlsZSh0aGlzLnBsYXllciwgdGhpcy5wbGF5ZXJWaXMsIHBvd2VyLCB0aGlzLnNlbGVjdGVkV2VhcG9uKTtcbiAgICB0aGlzLnBoYXNlID0gJ3BsYXllcl9wcm9qZWN0aWxlJztcbiAgfVxuXG4gIHByaXZhdGUgZ2V0QWlNaW5TYWZlWCgpOiBudW1iZXIge1xuICAgIGNvbnN0IGIgPSB0aGlzLnRlcnJhaW4uZ2V0QmFycmllclNwZWMoKTtcbiAgICByZXR1cm4gTWF0aC5tYXgoMTE1MCwgYi54ICsgYi5iYXNlV2lkdGggKiAwLjUgKyA3NSk7XG4gIH1cblxuICBwcml2YXRlIGJlZ2luQWlUdXJuKCk6IHZvaWQge1xuICAgIHRoaXMucGhhc2UgPSAnYWlfdHVybic7XG4gICAgdGhpcy5haVN0YWdlID0gJ3dhaXQnO1xuICAgIHRoaXMuYWlUaGlua1RpbWVyID0gdGhpcy5kaWZmaWN1bHR5ID09PSAncmVjcnVpdCcgPyAwLjcyIDogdGhpcy5kaWZmaWN1bHR5ID09PSAnYWNlJyA/IDAuNDIgOiAwLjU1O1xuICAgIGNvbnN0IHRvb2tEYW1hZ2UgPSB0aGlzLmVuZW15LmhwIDwgdGhpcy5lbmVteUxhc3RIcDtcbiAgICB0aGlzLmVuZW15TGFzdEhwID0gdGhpcy5lbmVteS5ocDtcbiAgICBjb25zdCBtaW5BaVggPSB0aGlzLmdldEFpTWluU2FmZVgoKTtcblxuICAgIGlmICh0aGlzLmRpZmZpY3VsdHkgPT09ICdyZWNydWl0Jykge1xuICAgICAgaWYgKHRoaXMuZW5lbXkueCA+IFdPUkxEX1cgLSAxNDApIHtcbiAgICAgICAgdGhpcy5haU1vdmVEaXIgPSAtMTtcbiAgICAgICAgdGhpcy5haU1vdmVUaW1lTGVmdCA9IDAuMzU7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuZW5lbXkueCA8IG1pbkFpWCArIDYwKSB7XG4gICAgICAgIHRoaXMuYWlNb3ZlRGlyID0gMTtcbiAgICAgICAgdGhpcy5haU1vdmVUaW1lTGVmdCA9IDAuMzU7XG4gICAgICB9IGVsc2UgaWYgKE1hdGgucmFuZG9tKCkgPCAwLjIyKSB7XG4gICAgICAgIHRoaXMuYWlNb3ZlRGlyID0gTWF0aC5yYW5kb20oKSA8IDAuNSA/IC0xIDogMTtcbiAgICAgICAgdGhpcy5haU1vdmVUaW1lTGVmdCA9IDAuMjI7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmFpTW92ZURpciA9IDA7XG4gICAgICAgIHRoaXMuYWlNb3ZlVGltZUxlZnQgPSAwO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmRpZmZpY3VsdHkgPT09ICd2ZXRlcmFuJykge1xuICAgICAgaWYgKHRoaXMuZW5lbXkueCA+IFdPUkxEX1cgLSAxMzUpIHtcbiAgICAgICAgdGhpcy5haU1vdmVEaXIgPSAtMTtcbiAgICAgICAgdGhpcy5haU1vdmVUaW1lTGVmdCA9IDAuNDU7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuZW5lbXkueCA8IG1pbkFpWCArIDMwKSB7XG4gICAgICAgIHRoaXMuYWlNb3ZlRGlyID0gMTtcbiAgICAgICAgdGhpcy5haU1vdmVUaW1lTGVmdCA9IDAuNDU7XG4gICAgICB9IGVsc2UgaWYgKHRvb2tEYW1hZ2UgfHwgdGhpcy5haVdhc0Jsb2NrZWRMYXN0VHVybikge1xuICAgICAgICB0aGlzLmFpTW92ZURpciA9IHRoaXMuZW5lbXkueCA+IDE3MDAgPyAtMSA6IE1hdGgucmFuZG9tKCkgPCAwLjUgPyAtMSA6IDE7XG4gICAgICAgIHRoaXMuYWlNb3ZlVGltZUxlZnQgPSAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuMztcbiAgICAgIH0gZWxzZSBpZiAoTWF0aC5yYW5kb20oKSA8IDAuNCkge1xuICAgICAgICB0aGlzLmFpTW92ZURpciA9IE1hdGgucmFuZG9tKCkgPCAwLjUgPyAtMSA6IDE7XG4gICAgICAgIHRoaXMuYWlNb3ZlVGltZUxlZnQgPSAwLjI4ICsgTWF0aC5yYW5kb20oKSAqIDAuMjU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmFpTW92ZURpciA9IDA7XG4gICAgICAgIHRoaXMuYWlNb3ZlVGltZUxlZnQgPSAwO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIEFjZTogZXZhbHVhdGVzIGNhbmRpZGF0ZSBuZWFyYnkgcG9zaXRpb25zIGFjcm9zcyBIRSwgQVAsIGFuZCBBY2lkIHNpZ2h0bGluZXMgJiBldmFkZXMgYWZ0ZXIgdGFraW5nIGhpdHNcbiAgICBjb25zdCBhY2VBbmdsZXMgPSBbMTQsIDIyLCAzMiwgNDIsIDUyLCA2MiwgNzIsIDc4XTtcbiAgICBjb25zdCBldmFsQ3VyckhlID0gdGhpcy50ZXJyYWluLmV2YWx1YXRlQWlTaG90KFxuICAgICAgdGhpcy5lbmVteS54LFxuICAgICAgdGhpcy5lbmVteS55LFxuICAgICAgdGhpcy5wbGF5ZXIueCxcbiAgICAgIHRoaXMucGxheWVyLnksXG4gICAgICB0aGlzLmJhcnJlbHMsXG4gICAgICB0aGlzLmNvbnRhaW5lcnMsXG4gICAgICB0aGlzLndpbmRBY2NlbCxcbiAgICAgIGFjZUFuZ2xlcyxcbiAgICAgIHRydWUsXG4gICAgICAnaGUnLFxuICAgICAgdGhpcy5zdXBwb3J0cyxcbiAgICAgIHRoaXMuYXJtb3JlZEJsb2NrcyxcbiAgICAgIHRoaXMuYmFycmllclNlZ21lbnRzLFxuICAgICk7XG4gICAgY29uc3QgZXZhbEN1cnJBcCA9IHRoaXMudGVycmFpbi5ldmFsdWF0ZUFpU2hvdChcbiAgICAgIHRoaXMuZW5lbXkueCxcbiAgICAgIHRoaXMuZW5lbXkueSxcbiAgICAgIHRoaXMucGxheWVyLngsXG4gICAgICB0aGlzLnBsYXllci55LFxuICAgICAgdGhpcy5iYXJyZWxzLFxuICAgICAgdGhpcy5jb250YWluZXJzLFxuICAgICAgdGhpcy53aW5kQWNjZWwsXG4gICAgICBbOCwgMTQsIDIwLCAyOCwgMzZdLFxuICAgICAgdHJ1ZSxcbiAgICAgICdhcCcsXG4gICAgICB0aGlzLnN1cHBvcnRzLFxuICAgICAgdGhpcy5hcm1vcmVkQmxvY2tzLFxuICAgICAgdGhpcy5iYXJyaWVyU2VnbWVudHMsXG4gICAgKTtcbiAgICBjb25zdCBldmFsQ3VyckFjaWQgPSB0aGlzLnRlcnJhaW4uZXZhbHVhdGVBaVNob3QoXG4gICAgICB0aGlzLmVuZW15LngsXG4gICAgICB0aGlzLmVuZW15LnksXG4gICAgICB0aGlzLnBsYXllci54LFxuICAgICAgdGhpcy5wbGF5ZXIueSxcbiAgICAgIHRoaXMuYmFycmVscyxcbiAgICAgIHRoaXMuY29udGFpbmVycyxcbiAgICAgIHRoaXMud2luZEFjY2VsLFxuICAgICAgYWNlQW5nbGVzLFxuICAgICAgdHJ1ZSxcbiAgICAgICdhY2lkJyxcbiAgICAgIHRoaXMuc3VwcG9ydHMsXG4gICAgICB0aGlzLmFybW9yZWRCbG9ja3MsXG4gICAgICB0aGlzLmJhcnJpZXJTZWdtZW50cyxcbiAgICApO1xuXG4gICAgY29uc3Qgb2Zmc2V0cyA9IFstMTEwLCAtNjAsIDYwLCAxMTBdO1xuICAgIGxldCBiZXN0T2Zmc2V0ID0gMDtcbiAgICBsZXQgYmVzdFBvc1Njb3JlID1cbiAgICAgIE1hdGgubWluKGV2YWxDdXJySGUuYmVzdFNjb3JlLCBldmFsQ3VyckFwLmJlc3RTY29yZSwgZXZhbEN1cnJBY2lkLmJlc3RTY29yZSkgKyAodG9va0RhbWFnZSA/IDIyIDogMCk7XG5cbiAgICBmb3IgKGNvbnN0IG9mZiBvZiBvZmZzZXRzKSB7XG4gICAgICBjb25zdCB0ZXN0WCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuZW5lbXkueCArIG9mZiwgbWluQWlYLCBXT1JMRF9XIC0gMTAwKTtcbiAgICAgIGlmIChNYXRoLmFicyh0ZXN0WCAtIHRoaXMuZW5lbXkueCkgPCAyNSkgY29udGludWU7XG4gICAgICBjb25zdCBkaXIgPSBNYXRoLnNpZ24odGVzdFggLSB0aGlzLmVuZW15LngpO1xuICAgICAgaWYgKFxuICAgICAgICAhdGhpcy50ZXJyYWluLmNhblRhbmtNb3ZlKHRoaXMuZW5lbXkueCArIGRpciAqIDI0LCBkaXIsIHRoaXMuZW5lbXkueSkgfHxcbiAgICAgICAgdGhpcy5oaXRzT2JzdGFjbGVIb3Jpeih0aGlzLmVuZW15LngsIHRlc3RYLCB0aGlzLmVuZW15LnksIDQ0KVxuICAgICAgKSB7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgY29uc3QgdGVzdFkgPSB0aGlzLnRlcnJhaW4uZmluZFN1cmZhY2VCZWxvdyh0ZXN0WCwgdGhpcy5lbmVteS55IC0gMjQpO1xuICAgICAgaWYgKE1hdGguYWJzKHRlc3RZIC0gdGhpcy5lbmVteS55KSA+IDQwKSBjb250aW51ZTtcblxuICAgICAgY29uc3QgZXZhbEhlID0gdGhpcy50ZXJyYWluLmV2YWx1YXRlQWlTaG90KFxuICAgICAgICB0ZXN0WCxcbiAgICAgICAgdGVzdFksXG4gICAgICAgIHRoaXMucGxheWVyLngsXG4gICAgICAgIHRoaXMucGxheWVyLnksXG4gICAgICAgIHRoaXMuYmFycmVscyxcbiAgICAgICAgdGhpcy5jb250YWluZXJzLFxuICAgICAgICB0aGlzLndpbmRBY2NlbCxcbiAgICAgICAgYWNlQW5nbGVzLFxuICAgICAgICB0cnVlLFxuICAgICAgICAnaGUnLFxuICAgICAgICB0aGlzLnN1cHBvcnRzLFxuICAgICAgICB0aGlzLmFybW9yZWRCbG9ja3MsXG4gICAgICAgIHRoaXMuYmFycmllclNlZ21lbnRzLFxuICAgICAgKTtcbiAgICAgIGNvbnN0IGV2YWxBcCA9IHRoaXMudGVycmFpbi5ldmFsdWF0ZUFpU2hvdChcbiAgICAgICAgdGVzdFgsXG4gICAgICAgIHRlc3RZLFxuICAgICAgICB0aGlzLnBsYXllci54LFxuICAgICAgICB0aGlzLnBsYXllci55LFxuICAgICAgICB0aGlzLmJhcnJlbHMsXG4gICAgICAgIHRoaXMuY29udGFpbmVycyxcbiAgICAgICAgdGhpcy53aW5kQWNjZWwsXG4gICAgICAgIFs4LCAxNCwgMjAsIDI4LCAzNl0sXG4gICAgICAgIHRydWUsXG4gICAgICAgICdhcCcsXG4gICAgICAgIHRoaXMuc3VwcG9ydHMsXG4gICAgICAgIHRoaXMuYXJtb3JlZEJsb2NrcyxcbiAgICAgICAgdGhpcy5iYXJyaWVyU2VnbWVudHMsXG4gICAgICApO1xuICAgICAgY29uc3QgZXZhbEFjaWQgPSB0aGlzLnRlcnJhaW4uZXZhbHVhdGVBaVNob3QoXG4gICAgICAgIHRlc3RYLFxuICAgICAgICB0ZXN0WSxcbiAgICAgICAgdGhpcy5wbGF5ZXIueCxcbiAgICAgICAgdGhpcy5wbGF5ZXIueSxcbiAgICAgICAgdGhpcy5iYXJyZWxzLFxuICAgICAgICB0aGlzLmNvbnRhaW5lcnMsXG4gICAgICAgIHRoaXMud2luZEFjY2VsLFxuICAgICAgICBhY2VBbmdsZXMsXG4gICAgICAgIHRydWUsXG4gICAgICAgICdhY2lkJyxcbiAgICAgICAgdGhpcy5zdXBwb3J0cyxcbiAgICAgICAgdGhpcy5hcm1vcmVkQmxvY2tzLFxuICAgICAgICB0aGlzLmJhcnJpZXJTZWdtZW50cyxcbiAgICAgICk7XG4gICAgICBjb25zdCBzY29yZSA9IE1hdGgubWluKGV2YWxIZS5iZXN0U2NvcmUsIGV2YWxBcC5iZXN0U2NvcmUsIGV2YWxBY2lkLmJlc3RTY29yZSk7XG4gICAgICBpZiAoc2NvcmUgKyA2IDwgYmVzdFBvc1Njb3JlKSB7XG4gICAgICAgIGJlc3RQb3NTY29yZSA9IHNjb3JlO1xuICAgICAgICBiZXN0T2Zmc2V0ID0gdGVzdFggLSB0aGlzLmVuZW15Lng7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKE1hdGguYWJzKGJlc3RPZmZzZXQpID49IDI1KSB7XG4gICAgICB0aGlzLmFpTW92ZURpciA9IGJlc3RPZmZzZXQgPiAwID8gMSA6IC0xO1xuICAgICAgdGhpcy5haU1vdmVUaW1lTGVmdCA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGguYWJzKGJlc3RPZmZzZXQpIC8gKFRBTktfTU9WRV9TUEVFRCAqIDAuODUpLCAwLjI1LCAwLjk1KTtcbiAgICB9IGVsc2UgaWYgKHRvb2tEYW1hZ2UpIHtcbiAgICAgIHRoaXMuYWlNb3ZlRGlyID0gdGhpcy5lbmVteS54ID4gMTY4MCA/IC0xIDogMTtcbiAgICAgIHRoaXMuYWlNb3ZlVGltZUxlZnQgPSAwLjQ1O1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFpTW92ZURpciA9IDA7XG4gICAgICB0aGlzLmFpTW92ZVRpbWVMZWZ0ID0gMDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJlZ2luUGxheWVyVHVybigpOiB2b2lkIHtcbiAgICB0aGlzLnR1cm5OdW1iZXIgKz0gMTtcbiAgICB0aGlzLnN0YXRzLnR1cm5zID0gdGhpcy50dXJuTnVtYmVyO1xuICAgIHRoaXMudHVyblRpbWVMZWZ0ID0gVFVSTl9USU1FX0xJTUlUO1xuICAgIHRoaXMuaXNDaGFyZ2luZyA9IGZhbHNlO1xuICAgIHRoaXMuY2hhcmdlUG93ZXIwMSA9IDA7XG4gICAgdGhpcy5zcGxpdENsaWNrUXVldWVkID0gZmFsc2U7XG4gICAgdGhpcy5yb2xsV2luZChmYWxzZSk7XG4gICAgdGhpcy5waGFzZSA9ICdwbGF5ZXJfYWltJztcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZUFuZFN0b3JlQWlTaG90KCk6IHZvaWQge1xuICAgIGNvbnN0IHNvbCA9IHRoaXMudGVycmFpbi5jaG9vc2VBaVdlYXBvbkFuZFNob3QoXG4gICAgICB0aGlzLmVuZW15LngsXG4gICAgICB0aGlzLmVuZW15LnksXG4gICAgICB0aGlzLnBsYXllci54LFxuICAgICAgdGhpcy5wbGF5ZXIueSxcbiAgICAgIHRoaXMuYmFycmVscyxcbiAgICAgIHRoaXMuY29udGFpbmVycyxcbiAgICAgIHRoaXMudHVybk51bWJlcixcbiAgICAgIHRoaXMuZGlmZmljdWx0eSxcbiAgICAgIHRoaXMud2luZEFjY2VsLFxuICAgICAgdGhpcy5zdXBwb3J0cyxcbiAgICAgIHRoaXMuYXJtb3JlZEJsb2NrcyxcbiAgICAgIHRoaXMuYmFycmllclNlZ21lbnRzLFxuICAgICk7XG4gICAgdGhpcy5haVNlbGVjdGVkV2VhcG9uID0gc29sLndlYXBvbjtcbiAgICB0aGlzLmFpVGFyZ2V0QW5nbGUgPSBzb2wuYW5nbGVEZWc7XG4gICAgdGhpcy5haVRhcmdldFBvd2VyID0gc29sLnBvd2VyMDE7XG4gICAgdGhpcy5haVdhc0Jsb2NrZWRMYXN0VHVybiA9IHNvbC5ibG9ja2VkO1xuXG4gICAgY29uc3Qgc3BlYyA9IFdFQVBPTlNbdGhpcy5haVNlbGVjdGVkV2VhcG9uXTtcbiAgICB0aGlzLnNwYXduQ2FsbG91dCh0aGlzLmVuZW15LngsIHRoaXMuZW5lbXkueSAtIDg0LCBgQUk6ICR7c3BlYy5uYW1lfWAsIHNwZWMuY29sb3JIZXgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVBaVR1cm4oZHQ6IG51bWJlciwgbm93TXM6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmFpU3RhZ2UgPT09ICd3YWl0Jykge1xuICAgICAgdGhpcy5haVRoaW5rVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5haVRoaW5rVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLmFpU3RhZ2UgPSB0aGlzLmFpTW92ZVRpbWVMZWZ0ID4gMCA/ICdtb3ZlJyA6ICdhaW0nO1xuICAgICAgICBpZiAodGhpcy5haVN0YWdlID09PSAnYWltJykge1xuICAgICAgICAgIHRoaXMuY29tcHV0ZUFuZFN0b3JlQWlTaG90KCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5haVN0YWdlID09PSAnbW92ZScpIHtcbiAgICAgIHRoaXMuYWlNb3ZlVGltZUxlZnQgLT0gZHQ7XG4gICAgICBjb25zdCBtb3ZlZCA9XG4gICAgICAgIHRoaXMuYWlNb3ZlRGlyICE9PSAwICYmXG4gICAgICAgIHRoaXMudHJ5TW92ZVRhbmtIb3JpeihcbiAgICAgICAgICB0aGlzLmVuZW15LFxuICAgICAgICAgIHRoaXMuYWlNb3ZlRGlyLFxuICAgICAgICAgIFRBTktfTU9WRV9TUEVFRCAqIDAuODUsXG4gICAgICAgICAgZHQsXG4gICAgICAgICAgdGhpcy5nZXRBaU1pblNhZmVYKCkgLSA0MCxcbiAgICAgICAgICBXT1JMRF9XIC0gODAsXG4gICAgICAgICk7XG4gICAgICBpZiAobW92ZWQpIHtcbiAgICAgICAgdGhpcy5hdWRpby5zZXRFbmdpbmVNb3ZpbmcodHJ1ZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmFpTW92ZVRpbWVMZWZ0ID0gMDtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuYWlNb3ZlVGltZUxlZnQgPD0gMCkge1xuICAgICAgICB0aGlzLmF1ZGlvLnNldEVuZ2luZU1vdmluZyhmYWxzZSk7XG4gICAgICAgIHRoaXMuY29tcHV0ZUFuZFN0b3JlQWlTaG90KCk7XG4gICAgICAgIHRoaXMuYWlTdGFnZSA9ICdhaW0nO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmFpU3RhZ2UgPT09ICdhaW0nKSB7XG4gICAgICBjb25zdCBkaWZmID0gdGhpcy5haVRhcmdldEFuZ2xlIC0gdGhpcy5lbmVteS5iYXJyZWxBbmdsZURlZztcbiAgICAgIGNvbnN0IHN0ZXAgPSBCQVJSRUxfQUlNX1NQRUVEICogZHQ7XG4gICAgICBpZiAoTWF0aC5hYnMoZGlmZikgPD0gc3RlcCkge1xuICAgICAgICB0aGlzLmVuZW15LmJhcnJlbEFuZ2xlRGVnID0gdGhpcy5haVRhcmdldEFuZ2xlO1xuICAgICAgICB0aGlzLmFpU3RhZ2UgPSAnY2hhcmdlJztcbiAgICAgICAgdGhpcy5haUNoYXJnZVByb2dyZXNzID0gMDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZW5lbXkuYmFycmVsQW5nbGVEZWcgKz0gTWF0aC5zaWduKGRpZmYpICogc3RlcDtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5VHVycmV0Q2xpY2sobm93TXMpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmFpU3RhZ2UgPT09ICdjaGFyZ2UnKSB7XG4gICAgICB0aGlzLmFpQ2hhcmdlUHJvZ3Jlc3MgKz0gZHQgKiAxLjE1O1xuICAgICAgaWYgKHRoaXMuYWlDaGFyZ2VQcm9ncmVzcyA+PSAwLjcyKSB7XG4gICAgICAgIHRoaXMubGF1bmNoUHJvamVjdGlsZSh0aGlzLmVuZW15LCB0aGlzLmVuZW15VmlzLCB0aGlzLmFpVGFyZ2V0UG93ZXIsIHRoaXMuYWlTZWxlY3RlZFdlYXBvbik7XG4gICAgICAgIHRoaXMucGhhc2UgPSAnYWlfcHJvamVjdGlsZSc7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBsYXVuY2hQcm9qZWN0aWxlKHRhbms6IFRhbmtTdGF0ZSwgdmlzOiBUYW5rVmlzdWFsLCBwb3dlcjAxOiBudW1iZXIsIHNoZWxsVHlwZTogU2hlbGxUeXBlKTogdm9pZCB7XG4gICAgY29uc3Qgd2VhcG9uID0gV0VBUE9OU1tzaGVsbFR5cGVdO1xuICAgIGNvbnN0IG11enpsZSA9IHRoaXMuZ2V0TXV6emxlV29ybGRQb3ModGFuaywgdmlzKTtcbiAgICBjb25zdCBiYXNlU3BlZWQgPSBNSU5fTEFVTkNIX1NQRUVEICsgKE1BWF9MQVVOQ0hfU1BFRUQgLSBNSU5fTEFVTkNIX1NQRUVEKSAqIHBvd2VyMDE7XG4gICAgY29uc3Qgc3BlZWQgPSBiYXNlU3BlZWQgKiB3ZWFwb24uc3BlZWRNdWx0aXBsaWVyO1xuICAgIGNvbnN0IHZ4ID0gTWF0aC5jb3MobXV6emxlLmFuZ2xlUmFkKSAqIHNwZWVkO1xuICAgIGNvbnN0IHZ5ID0gTWF0aC5zaW4obXV6emxlLmFuZ2xlUmFkKSAqIHNwZWVkO1xuXG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy53KFxuICAgICAgdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKG11enpsZS54LCBtdXp6bGUueSwgd2VhcG9uLnRleHR1cmVLZXkpXG4gICAgICAgIC5zZXRTY2FsZSh3ZWFwb24uc3ByaXRlU2NhbGUpXG4gICAgICAgIC5zZXRSb3RhdGlvbihtdXp6bGUuYW5nbGVSYWQpXG4gICAgICAgIC5zZXREZXB0aCgzMiksXG4gICAgKTtcblxuICAgIHRoaXMucHJvamVjdGlsZXMucHVzaCh7XG4gICAgICBhY3RpdmU6IHRydWUsXG4gICAgICBvd25lcjogdGFuay5pZCxcbiAgICAgIHNoZWxsVHlwZSxcbiAgICAgIGlzQm9tYmxldDogZmFsc2UsXG4gICAgICBoYXNTcGxpdDogZmFsc2UsXG4gICAgICBwZW5ldHJhdGlvbkxlZnQ6IHdlYXBvbi5wZW5ldHJhdGlvbkJ1ZGdldCxcbiAgICAgIGJvcmVkRGlzdGFuY2U6IDAsXG4gICAgICBpblNvbGlkOiBmYWxzZSxcbiAgICAgIHBpZXJjZWRDb250YWluZXJzOiBbXSxcbiAgICAgIHBpZXJjZWRTdXBwb3J0czogW10sXG4gICAgICBwaWVyY2VkQXJtb3JlZEJsb2NrczogW10sXG4gICAgICBwaWVyY2VkQmFycmllclNlZ21lbnRzOiBbXSxcbiAgICAgIHg6IG11enpsZS54LFxuICAgICAgeTogbXV6emxlLnksXG4gICAgICB2eCxcbiAgICAgIHZ5LFxuICAgICAgYWdlOiAwLFxuICAgICAgcmljb2NoZXRDb3VudDogMCxcbiAgICAgIHJpY29jaGV0Q29vbGRvd246IDAsXG4gICAgICB0cmFpbFRpbWVyOiAwLFxuICAgICAgc3ByaXRlLFxuICAgIH0pO1xuXG4gICAgLy8gTXV6emxlIGJsYXN0IHNwYXJrcyAmIHNvdW5kXG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KFxuICAgICAgJ2Nhbm5vbl9maXJlJyxcbiAgICAgIDAuNzgsXG4gICAgICBzaGVsbFR5cGUgPT09ICdhcCcgPyAxLjE4IDogc2hlbGxUeXBlID09PSAnYWNpZCcgPyAxLjA4IDogc2hlbGxUeXBlID09PSAnc2NhdHRlcicgPyAxLjA1IDogMC45NixcbiAgICApO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKHNoZWxsVHlwZSA9PT0gJ2FwJyA/IDE1MCA6IDEyMCwgc2hlbGxUeXBlID09PSAnYXAnID8gMC4wMDUgOiAwLjAwNCk7XG4gICAgdGhpcy5zcGF3bkJ1cnN0UGFydGljbGVzKG11enpsZS54LCBtdXp6bGUueSwgMTIsIE1hdGguY29zKG11enpsZS5hbmdsZVJhZCkgKiAxODAsIE1hdGguc2luKG11enpsZS5hbmdsZVJhZCkgKiAxODAsIHRydWUpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGxpdFNjYXR0ZXJTaGVsbChwYXJlbnQ6IFByb2plY3RpbGVTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGJhc2VBbmdsZSA9IE1hdGguYXRhbjIocGFyZW50LnZ5LCBwYXJlbnQudngpO1xuICAgIGNvbnN0IGJhc2VTcGVlZCA9IE1hdGguaHlwb3QocGFyZW50LnZ4LCBwYXJlbnQudnkpO1xuICAgIGNvbnN0IGNvdW50ID0gV0VBUE9OUy5zY2F0dGVyLmJvbWJsZXRDb3VudDtcbiAgICBjb25zdCBoYWxmID0gKGNvdW50IC0gMSkgKiAwLjU7XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2V4cGxvc2lvbicsIDAuNDgsIDEuNDUpO1xuICAgIHRoaXMuc3Bhd25CdXJzdFBhcnRpY2xlcyhwYXJlbnQueCwgcGFyZW50LnksIDE0LCBwYXJlbnQudnggKiAwLjI1LCBwYXJlbnQudnkgKiAwLjI1LCB0cnVlKTtcbiAgICB0aGlzLnNwYXduQ2FsbG91dChwYXJlbnQueCwgcGFyZW50LnkgLSAyNiwgJ0FJUkJVUlNUIScsICcjZmY5YjY2Jyk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IG9mZnNldCA9IGkgLSBoYWxmO1xuICAgICAgY29uc3QgYkFuZ2xlID0gYmFzZUFuZ2xlICsgb2Zmc2V0ICogMC4xMDU7XG4gICAgICBjb25zdCBiU3BlZWQgPSBiYXNlU3BlZWQgKiAoMC45MiArIChoYWxmIC0gTWF0aC5hYnMob2Zmc2V0KSkgKiAwLjA0KTtcbiAgICAgIGNvbnN0IGJ2eCA9IE1hdGguY29zKGJBbmdsZSkgKiBiU3BlZWQ7XG4gICAgICBjb25zdCBidnkgPSBNYXRoLnNpbihiQW5nbGUpICogYlNwZWVkO1xuXG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLncoXG4gICAgICAgIHRoaXMuYWRkXG4gICAgICAgICAgLmltYWdlKHBhcmVudC54LCBwYXJlbnQueSwgJ3NoZWxsLXNjYXR0ZXInKVxuICAgICAgICAgIC5zZXRTY2FsZSgwLjA5NSlcbiAgICAgICAgICAuc2V0VGludCgweGZmYWE1NSlcbiAgICAgICAgICAuc2V0Um90YXRpb24oYkFuZ2xlKVxuICAgICAgICAgIC5zZXREZXB0aCgzMiksXG4gICAgICApO1xuXG4gICAgICB0aGlzLnByb2plY3RpbGVzLnB1c2goe1xuICAgICAgICBhY3RpdmU6IHRydWUsXG4gICAgICAgIG93bmVyOiBwYXJlbnQub3duZXIsXG4gICAgICAgIHNoZWxsVHlwZTogJ3NjYXR0ZXInLFxuICAgICAgICBpc0JvbWJsZXQ6IHRydWUsXG4gICAgICAgIGhhc1NwbGl0OiB0cnVlLFxuICAgICAgICBwZW5ldHJhdGlvbkxlZnQ6IDAsXG4gICAgICAgIGJvcmVkRGlzdGFuY2U6IDAsXG4gICAgICAgIGluU29saWQ6IGZhbHNlLFxuICAgICAgICBwaWVyY2VkQ29udGFpbmVyczogW10sXG4gICAgICAgIHBpZXJjZWRTdXBwb3J0czogW10sXG4gICAgICAgIHBpZXJjZWRBcm1vcmVkQmxvY2tzOiBbXSxcbiAgICAgICAgcGllcmNlZEJhcnJpZXJTZWdtZW50czogW10sXG4gICAgICAgIHg6IHBhcmVudC54LFxuICAgICAgICB5OiBwYXJlbnQueSxcbiAgICAgICAgdng6IGJ2eCxcbiAgICAgICAgdnk6IGJ2eSxcbiAgICAgICAgYWdlOiBwYXJlbnQuYWdlLFxuICAgICAgICByaWNvY2hldENvdW50OiBwYXJlbnQucmljb2NoZXRDb3VudCxcbiAgICAgICAgcmljb2NoZXRDb29sZG93bjogMC4wNCxcbiAgICAgICAgdHJhaWxUaW1lcjogMCxcbiAgICAgICAgc3ByaXRlLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgcGFyZW50LmFjdGl2ZSA9IGZhbHNlO1xuICAgIHBhcmVudC5zcHJpdGUuZGVzdHJveSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQcm9qZWN0aWxlcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucHJvamVjdGlsZXMubGVuZ3RoID09PSAwKSByZXR1cm47XG5cbiAgICBjb25zdCBncCA9IHRoaXMucmVhZEdhbWVwYWRJbnB1dCgpO1xuICAgIGNvbnN0IHNwYWNlRG93biA9IHRoaXMua2V5cy5zcGFjZS5pc0Rvd24gfHwgZ3AuZmlyZUhlbGQ7XG4gICAgY29uc3Qgc3BhY2VKdXN0UHJlc3NlZCA9IHNwYWNlRG93biAmJiAhdGhpcy5zcGFjZVdhc0Rvd247XG4gICAgdGhpcy5zcGFjZVdhc0Rvd24gPSBzcGFjZURvd247XG4gICAgY29uc3QgbWFudWFsU3BsaXRSZXF1ZXN0ZWQgPSBzcGFjZUp1c3RQcmVzc2VkIHx8IHRoaXMuc3BsaXRDbGlja1F1ZXVlZDtcbiAgICB0aGlzLnNwbGl0Q2xpY2tRdWV1ZWQgPSBmYWxzZTtcblxuICAgIGxldCB0dXJuT3duZXI6ICdwbGF5ZXInIHwgJ2VuZW15JyA9IHRoaXMucGhhc2UgPT09ICdwbGF5ZXJfcHJvamVjdGlsZScgPyAncGxheWVyJyA6ICdlbmVteSc7XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5wcm9qZWN0aWxlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucHJvamVjdGlsZXNbaV07XG4gICAgICBpZiAoIXAuYWN0aXZlKSB7XG4gICAgICAgIHAuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5wcm9qZWN0aWxlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICB0dXJuT3duZXIgPSBwLm93bmVyO1xuICAgICAgY29uc3Qgd2VhcG9uID0gV0VBUE9OU1twLnNoZWxsVHlwZV07XG5cbiAgICAgIHAuYWdlICs9IGR0O1xuICAgICAgcC5yaWNvY2hldENvb2xkb3duID0gTWF0aC5tYXgoMCwgcC5yaWNvY2hldENvb2xkb3duIC0gZHQpO1xuXG4gICAgICAvLyBTY2F0dGVyIG1pZC1haXIgc3BsaXQgdHJpZ2dlciAobWFudWFsIFNwYWNlL2NsaWNrIG9yIG5lYXIgYXBleClcbiAgICAgIGlmIChwLnNoZWxsVHlwZSA9PT0gJ3NjYXR0ZXInICYmICFwLmlzQm9tYmxldCAmJiAhcC5oYXNTcGxpdCkge1xuICAgICAgICBjb25zdCBjYW5NYW51YWxTcGxpdCA9IHAub3duZXIgPT09ICdwbGF5ZXInICYmIHAuYWdlID49IDAuMTQgJiYgbWFudWFsU3BsaXRSZXF1ZXN0ZWQ7XG4gICAgICAgIGNvbnN0IGF1dG9BcGV4U3BsaXQgPSAocC5hZ2UgPj0gMC4yNCAmJiBwLnZ5ID49IDM1KSB8fCBwLmFnZSA+PSAwLjYyO1xuICAgICAgICBpZiAoY2FuTWFudWFsU3BsaXQgfHwgYXV0b0FwZXhTcGxpdCkge1xuICAgICAgICAgIHRoaXMuc3BsaXRTY2F0dGVyU2hlbGwocCk7XG4gICAgICAgICAgdGhpcy5wcm9qZWN0aWxlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gRW1pdCB0cmFpbCBiZWhpbmQgZmx5aW5nIHNoZWxsXG4gICAgICBwLnRyYWlsVGltZXIgKz0gZHQ7XG4gICAgICBjb25zdCB0cmFpbEludGVydmFsID0gcC5zaGVsbFR5cGUgPT09ICdhcCcgPyAwLjAxNSA6IHAuc2hlbGxUeXBlID09PSAnYWNpZCcgPyAwLjAxOCA6IHAuaXNCb21ibGV0ID8gMC4wMzIgOiAwLjAyNDtcbiAgICAgIGlmIChwLnRyYWlsVGltZXIgPj0gdHJhaWxJbnRlcnZhbCkge1xuICAgICAgICBwLnRyYWlsVGltZXIgPSAwO1xuICAgICAgICBpZiAocC5zaGVsbFR5cGUgPT09ICdhcCcpIHtcbiAgICAgICAgICB0aGlzLnNwYXduUGFydGljbGUoJ3NwYXJrLWRvdCcsIHAueCwgcC55LCAtcC52eCAqIDAuMDQsIC1wLnZ5ICogMC4wNCwgMC4yOCwgMC41NSwgMC4wOCwgMCwgMHg2YmUyZmYpO1xuICAgICAgICB9IGVsc2UgaWYgKHAuc2hlbGxUeXBlID09PSAnYWNpZCcpIHtcbiAgICAgICAgICB0aGlzLnNwYXduUGFydGljbGUoXG4gICAgICAgICAgICAnYWNpZC1kcm9wJyxcbiAgICAgICAgICAgIHAueCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDYsXG4gICAgICAgICAgICBwLnkgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA2LFxuICAgICAgICAgICAgLXAudnggKiAwLjA1ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjQsXG4gICAgICAgICAgICAtcC52eSAqIDAuMDUgKyAxNCArIE1hdGgucmFuZG9tKCkgKiAyMCxcbiAgICAgICAgICAgIDAuMzQsXG4gICAgICAgICAgICAwLjY1LFxuICAgICAgICAgICAgMC4xMixcbiAgICAgICAgICAgIDAuMzUsXG4gICAgICAgICAgICAweDdkZmY0YSxcbiAgICAgICAgICApO1xuICAgICAgICAgIGlmIChNYXRoLnJhbmRvbSgpIDwgMC41KSB7XG4gICAgICAgICAgICB0aGlzLnNwYXduUGFydGljbGUoJ3Ntb2tlLXB1ZmYnLCBwLngsIHAueSwgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTYsIC0xNCwgMC4zNiwgMC4yOCwgMC42NSwgLTAuMDUsIDB4NGRiODJlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5zcGF3blBhcnRpY2xlKFxuICAgICAgICAgICAgJ3Ntb2tlLXB1ZmYnLFxuICAgICAgICAgICAgcC54LFxuICAgICAgICAgICAgcC55LFxuICAgICAgICAgICAgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTgsXG4gICAgICAgICAgICAtMTIgLSBNYXRoLnJhbmRvbSgpICogMTQsXG4gICAgICAgICAgICBwLmlzQm9tYmxldCA/IDAuMzQgOiAwLjQ1LFxuICAgICAgICAgICAgcC5pc0JvbWJsZXQgPyAwLjI0IDogMC4zNSxcbiAgICAgICAgICAgIHAuaXNCb21ibGV0ID8gMC41NSA6IDAuODUsXG4gICAgICAgICAgICAwLFxuICAgICAgICAgICAgcC5pc0JvbWJsZXQgPyAweDljN2I2OCA6IDB4OGE3ZDcyLFxuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgY29uc3Qgc3ViU3RlcHMgPSA1O1xuICAgICAgY29uc3Qgc3ViRHQgPSBkdCAvIHN1YlN0ZXBzO1xuICAgICAgbGV0IHJlbW92ZWQgPSBmYWxzZTtcblxuICAgICAgZm9yIChsZXQgcyA9IDA7IHMgPCBzdWJTdGVwczsgcysrKSB7XG4gICAgICAgIGNvbnN0IHByZXZYID0gcC54O1xuICAgICAgICBjb25zdCBwcmV2WSA9IHAueTtcbiAgICAgICAgcC52eCArPSB0aGlzLndpbmRBY2NlbCAqIHdlYXBvbi53aW5kRmFjdG9yICogc3ViRHQ7XG4gICAgICAgIHAudnkgKz0gR1JBVklUWSAqIHdlYXBvbi5ncmF2aXR5U2NhbGUgKiBzdWJEdDtcbiAgICAgICAgcC54ICs9IHAudnggKiBzdWJEdDtcbiAgICAgICAgcC55ICs9IHAudnkgKiBzdWJEdDtcblxuICAgICAgICAvLyAxLiBPdXQgb2YgaG9yaXpvbnRhbC9ib3R0b20gYm91bmRzIC0+IHZhbmlzaCBpbnRvIHNwYWNlXG4gICAgICAgIGlmIChwLnggPCAtOTAgfHwgcC54ID4gV09STERfVyArIDkwIHx8IHAueSA+IFdPUkxEX0ggKyA2MCkge1xuICAgICAgICAgIGlmICh0aGlzLnByb2plY3RpbGVzLmxlbmd0aCA9PT0gMSkge1xuICAgICAgICAgICAgdGhpcy5sYXN0SW1wYWN0WCA9IFBoYXNlci5NYXRoLkNsYW1wKHAueCwgMjAwLCBXT1JMRF9XIC0gMjAwKTtcbiAgICAgICAgICAgIHRoaXMubGFzdEltcGFjdFkgPSBQaGFzZXIuTWF0aC5DbGFtcChwLnksIDE2MCwgNjgwKTtcbiAgICAgICAgICAgIHRoaXMuc3Bhd25DYWxsb3V0KFxuICAgICAgICAgICAgICBQaGFzZXIuTWF0aC5DbGFtcChwLngsIDgwLCBXT1JMRF9XIC0gODApLFxuICAgICAgICAgICAgICBQaGFzZXIuTWF0aC5DbGFtcChwLnksIDEyMCwgV09STERfSCAtIDEyMCksXG4gICAgICAgICAgICAgICdTSE9UIExPU1QnLFxuICAgICAgICAgICAgICAnI2Q4YzNhNScsXG4gICAgICAgICAgICApO1xuICAgICAgICAgIH1cbiAgICAgICAgICBwLmFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICAgIHAuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgICB0aGlzLnByb2plY3RpbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICByZW1vdmVkID0gdHJ1ZTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIDIuIEhlYXZ5IHN0ZWVsIGJhcnJlbCByaWNvY2hldCAoQWNpZCBzaGVsbCBkZXRvbmF0ZXMgYW5kIG1lbHRzIGJhcnJlbHMgaW5zdGVhZCBvZiByaWNvY2hldGluZylcbiAgICAgICAgaWYgKHAuc2hlbGxUeXBlID09PSAnYWNpZCcpIHtcbiAgICAgICAgICBjb25zdCBoaXRCYXJyZWwgPSB0aGlzLmNoZWNrQmFycmVsQ29sbGlzaW9uKHApO1xuICAgICAgICAgIGlmIChoaXRCYXJyZWwpIHtcbiAgICAgICAgICAgIHRoaXMuZGV0b25hdGVQcm9qZWN0aWxlKHAsIHAueCwgcC55LCBudWxsLCBmYWxzZSwgaGl0QmFycmVsKTtcbiAgICAgICAgICAgIHAuYWN0aXZlID0gZmFsc2U7XG4gICAgICAgICAgICBwLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgICAgICB0aGlzLnByb2plY3RpbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICAgIHJlbW92ZWQgPSB0cnVlO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2UgaWYgKHAucmljb2NoZXRDb29sZG93biA8PSAwICYmIHAucmljb2NoZXRDb3VudCA8IDUpIHtcbiAgICAgICAgICBjb25zdCBoaXRCYXJyZWwgPSB0aGlzLmNoZWNrQmFycmVsQ29sbGlzaW9uKHApO1xuICAgICAgICAgIGlmIChoaXRCYXJyZWwpIHtcbiAgICAgICAgICAgIHRoaXMuYXBwbHlCYXJyZWxSaWNvY2hldChwLCBoaXRCYXJyZWwpO1xuICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gMy4gRGlyZWN0IHRhbmsgaHVsbCBjaGVja1xuICAgICAgICBjb25zdCBoaXRQbGF5ZXIgPSB0aGlzLmNoZWNrVGFua0hpdChwLCB0aGlzLnBsYXllcik7XG4gICAgICAgIGNvbnN0IGhpdEVuZW15ID0gdGhpcy5jaGVja1RhbmtIaXQocCwgdGhpcy5lbmVteSk7XG4gICAgICAgIGlmIChoaXRQbGF5ZXIgfHwgaGl0RW5lbXkpIHtcbiAgICAgICAgICB0aGlzLmRldG9uYXRlUHJvamVjdGlsZShwLCBwLngsIHAueSwgaGl0UGxheWVyID8gdGhpcy5wbGF5ZXIgOiB0aGlzLmVuZW15KTtcbiAgICAgICAgICBwLmFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICAgIHAuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgICB0aGlzLnByb2plY3RpbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICByZW1vdmVkID0gdHJ1ZTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIDQuIENvbGxhcHNpYmxlIHNoaXBwaW5nIGNvbnRhaW5lciBjb2xsaXNpb25cbiAgICAgICAgY29uc3QgaGl0Q29udGFpbmVyID0gdGhpcy5jaGVja0NvbnRhaW5lckNvbGxpc2lvbihwKTtcbiAgICAgICAgaWYgKGhpdENvbnRhaW5lcikge1xuICAgICAgICAgIGlmIChwLnNoZWxsVHlwZSA9PT0gJ2FwJyAmJiBwLnBlbmV0cmF0aW9uTGVmdCA+IDApIHtcbiAgICAgICAgICAgIGlmICghcC5waWVyY2VkQ29udGFpbmVycy5pbmNsdWRlcyhoaXRDb250YWluZXIuaWQpKSB7XG4gICAgICAgICAgICAgIHAucGllcmNlZENvbnRhaW5lcnMucHVzaChoaXRDb250YWluZXIuaWQpO1xuICAgICAgICAgICAgICB0aGlzLmRhbWFnZVNpbmdsZUNvbnRhaW5lcihoaXRDb250YWluZXIsIHdlYXBvbi5jb250YWluZXJEaXJlY3REbWcsIHAueCwgcC55KTtcbiAgICAgICAgICAgICAgcC5wZW5ldHJhdGlvbkxlZnQgLT0gNDA7XG4gICAgICAgICAgICAgIHAudnggKj0gMC44ODtcbiAgICAgICAgICAgICAgcC52eSAqPSAwLjg4O1xuICAgICAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3JpY29jaGV0JywgMC41NSwgMS4zNSk7XG4gICAgICAgICAgICAgIHRoaXMuc3Bhd25CdXJzdFBhcnRpY2xlcyhwLngsIHAueSwgMTAsIHAudnggKiAwLjIsIHAudnkgKiAwLjIsIHRydWUpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKHAucGVuZXRyYXRpb25MZWZ0IDw9IDApIHtcbiAgICAgICAgICAgICAgdGhpcy5kZXRvbmF0ZVByb2plY3RpbGUocCwgcC54LCBwLnksIG51bGwpO1xuICAgICAgICAgICAgICBwLmFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICAgICAgICBwLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgICAgICAgIHRoaXMucHJvamVjdGlsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgICAgICByZW1vdmVkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHRoaXMuZGV0b25hdGVQcm9qZWN0aWxlKHAsIHAueCwgcC55LCBudWxsKTtcbiAgICAgICAgICAgIHAuYWN0aXZlID0gZmFsc2U7XG4gICAgICAgICAgICBwLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgICAgICB0aGlzLnByb2plY3RpbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICAgIHJlbW92ZWQgPSB0cnVlO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gNGIuIENvbGxhcHNpYmxlIHN1cHBvcnQgdHJlc3RsZSBjb2xsaXNpb25cbiAgICAgICAgY29uc3QgaGl0U3VwcG9ydCA9IHRoaXMuY2hlY2tTdXBwb3J0Q29sbGlzaW9uKHApO1xuICAgICAgICBpZiAoaGl0U3VwcG9ydCkge1xuICAgICAgICAgIGlmIChwLnNoZWxsVHlwZSA9PT0gJ2FwJyAmJiBwLnBlbmV0cmF0aW9uTGVmdCA+IDApIHtcbiAgICAgICAgICAgIGlmICghcC5waWVyY2VkU3VwcG9ydHMuaW5jbHVkZXMoaGl0U3VwcG9ydC5pZCkpIHtcbiAgICAgICAgICAgICAgcC5waWVyY2VkU3VwcG9ydHMucHVzaChoaXRTdXBwb3J0LmlkKTtcbiAgICAgICAgICAgICAgdGhpcy5kYW1hZ2VTaW5nbGVTdXBwb3J0KGhpdFN1cHBvcnQsIHdlYXBvbi5jb250YWluZXJEaXJlY3REbWcsIHAueCwgcC55KTtcbiAgICAgICAgICAgICAgcC5wZW5ldHJhdGlvbkxlZnQgLT0gMjg7XG4gICAgICAgICAgICAgIHAudnggKj0gMC45MjtcbiAgICAgICAgICAgICAgcC52eSAqPSAwLjkyO1xuICAgICAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3JpY29jaGV0JywgMC41LCAxLjQpO1xuICAgICAgICAgICAgICB0aGlzLnNwYXduQnVyc3RQYXJ0aWNsZXMocC54LCBwLnksIDgsIHAudnggKiAwLjIsIHAudnkgKiAwLjIsIHRydWUpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKHAucGVuZXRyYXRpb25MZWZ0IDw9IDApIHtcbiAgICAgICAgICAgICAgdGhpcy5kZXRvbmF0ZVByb2plY3RpbGUocCwgcC54LCBwLnksIG51bGwpO1xuICAgICAgICAgICAgICBwLmFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICAgICAgICBwLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgICAgICAgIHRoaXMucHJvamVjdGlsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgICAgICByZW1vdmVkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHRoaXMuZGV0b25hdGVQcm9qZWN0aWxlKHAsIHAueCwgcC55LCBudWxsKTtcbiAgICAgICAgICAgIHAuYWN0aXZlID0gZmFsc2U7XG4gICAgICAgICAgICBwLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgICAgICB0aGlzLnByb2plY3RpbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICAgIHJlbW92ZWQgPSB0cnVlO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gNGMuIENvbGxhcHNpYmxlIGFybW9yZWQgZm9ydGlmaWNhdGlvbiBibG9jayBjb2xsaXNpb25cbiAgICAgICAgY29uc3QgaGl0QXJtb3JlZCA9IHRoaXMuY2hlY2tBcm1vcmVkQmxvY2tDb2xsaXNpb24ocCk7XG4gICAgICAgIGlmIChoaXRBcm1vcmVkKSB7XG4gICAgICAgICAgaWYgKHAuc2hlbGxUeXBlID09PSAnYXAnICYmIHAucGVuZXRyYXRpb25MZWZ0ID4gMCkge1xuICAgICAgICAgICAgaWYgKCFwLnBpZXJjZWRBcm1vcmVkQmxvY2tzLmluY2x1ZGVzKGhpdEFybW9yZWQuaWQpKSB7XG4gICAgICAgICAgICAgIHAucGllcmNlZEFybW9yZWRCbG9ja3MucHVzaChoaXRBcm1vcmVkLmlkKTtcbiAgICAgICAgICAgICAgdGhpcy5kYW1hZ2VTaW5nbGVBcm1vcmVkQmxvY2soaGl0QXJtb3JlZCwgTWF0aC5yb3VuZCh3ZWFwb24uY29udGFpbmVyRGlyZWN0RG1nICogMS4xOCksIHAueCwgcC55KTtcbiAgICAgICAgICAgICAgcC5wZW5ldHJhdGlvbkxlZnQgLT0gTWF0aC5taW4oODIsIE1hdGgubWF4KDM2LCBoaXRBcm1vcmVkLndpZHRoICogMS4wNSkpO1xuICAgICAgICAgICAgICBwLnZ4ICo9IDAuOTtcbiAgICAgICAgICAgICAgcC52eSAqPSAwLjk7XG4gICAgICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncmljb2NoZXQnLCAwLjY1LCAwLjgpO1xuICAgICAgICAgICAgICB0aGlzLnNwYXduQnVyc3RQYXJ0aWNsZXMocC54LCBwLnksIDEyLCAtcC52eCAqIDAuMTUsIC1wLnZ5ICogMC4xNSwgdHJ1ZSk7XG4gICAgICAgICAgICAgIHRoaXMuc3Bhd25DYWxsb3V0KHAueCwgcC55IC0gMzQsICdBUk1PUiBCUkVBQ0ghJywgJyM1OGQ1ZmYnKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChwLnBlbmV0cmF0aW9uTGVmdCA8PSAwKSB7XG4gICAgICAgICAgICAgIHRoaXMuZGV0b25hdGVQcm9qZWN0aWxlKHAsIHAueCwgcC55LCBudWxsLCB0cnVlLCBudWxsLCBoaXRBcm1vcmVkKTtcbiAgICAgICAgICAgICAgcC5hY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgICAgICAgcC5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICAgICAgICB0aGlzLnByb2plY3RpbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICAgICAgcmVtb3ZlZCA9IHRydWU7XG4gICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLmRldG9uYXRlUHJvamVjdGlsZShwLCBwLngsIHAueSwgbnVsbCwgdHJ1ZSwgbnVsbCwgaGl0QXJtb3JlZCk7XG4gICAgICAgICAgICBwLmFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICAgICAgcC5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICAgICAgdGhpcy5wcm9qZWN0aWxlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgICAgICByZW1vdmVkID0gdHJ1ZTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIDRkLiBTZWdtZW50ZWQgY2VudHJhbCBwaWxsYXIgbGV2ZWwgY29sbGlzaW9uXG4gICAgICAgIGNvbnN0IGhpdEJhcnJpZXJTZWcgPSB0aGlzLmNoZWNrQmFycmllclNlZ21lbnRDb2xsaXNpb24ocCk7XG4gICAgICAgIGlmIChoaXRCYXJyaWVyU2VnKSB7XG4gICAgICAgICAgaWYgKHAuc2hlbGxUeXBlID09PSAnYXAnICYmIHAucGVuZXRyYXRpb25MZWZ0ID4gMCkge1xuICAgICAgICAgICAgaWYgKCFwLnBpZXJjZWRCYXJyaWVyU2VnbWVudHMuaW5jbHVkZXMoaGl0QmFycmllclNlZy5pZCkpIHtcbiAgICAgICAgICAgICAgcC5waWVyY2VkQmFycmllclNlZ21lbnRzLnB1c2goaGl0QmFycmllclNlZy5pZCk7XG4gICAgICAgICAgICAgIHRoaXMuZGFtYWdlU2luZ2xlQmFycmllclNlZ21lbnQoaGl0QmFycmllclNlZywgNjIsIHAueCwgcC55KTtcbiAgICAgICAgICAgICAgcC5wZW5ldHJhdGlvbkxlZnQgLT0gTWF0aC5taW4oOTUsIGhpdEJhcnJpZXJTZWcud2lkdGggKiAwLjg1KTtcbiAgICAgICAgICAgICAgcC52eCAqPSAwLjk7XG4gICAgICAgICAgICAgIHAudnkgKj0gMC45O1xuICAgICAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3JpY29jaGV0JywgMC42NSwgMC44Nik7XG4gICAgICAgICAgICAgIHRoaXMuc3Bhd25CdXJzdFBhcnRpY2xlcyhwLngsIHAueSwgMTIsIC1wLnZ4ICogMC4xNSwgLXAudnkgKiAwLjE1LCB0cnVlKTtcbiAgICAgICAgICAgICAgdGhpcy5zcGF3bkNhbGxvdXQocC54LCBwLnkgLSAzNCwgJ1BJRVJDSU5HIScsICcjNThkNWZmJyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAocC5wZW5ldHJhdGlvbkxlZnQgPD0gMCkge1xuICAgICAgICAgICAgICB0aGlzLmRldG9uYXRlUHJvamVjdGlsZShwLCBwLngsIHAueSwgbnVsbCwgdHJ1ZSk7XG4gICAgICAgICAgICAgIHAuYWN0aXZlID0gZmFsc2U7XG4gICAgICAgICAgICAgIHAuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgICAgICAgdGhpcy5wcm9qZWN0aWxlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgICAgICAgIHJlbW92ZWQgPSB0cnVlO1xuICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdGhpcy5kZXRvbmF0ZVByb2plY3RpbGUocCwgcC54LCBwLnksIG51bGwsIHRydWUpO1xuICAgICAgICAgICAgcC5hY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgICAgIHAuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgICAgIHRoaXMucHJvamVjdGlsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgICAgcmVtb3ZlZCA9IHRydWU7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyA1LiBEZXN0cnVjdGlibGUgdGVycmFpbiBjb2xsaXNpb25cbiAgICAgICAgaWYgKHAueSA+PSAwKSB7XG4gICAgICAgICAgY29uc3Qgc3BkID0gTWF0aC5oeXBvdChwLnZ4LCBwLnZ5KSB8fCAxO1xuICAgICAgICAgIGNvbnN0IG54ID0gcC52eCAvIHNwZDtcbiAgICAgICAgICBjb25zdCBueSA9IHAudnkgLyBzcGQ7XG4gICAgICAgICAgY29uc3QgcHJvYmVYID0gcC5zaGVsbFR5cGUgPT09ICdhcCcgPyBwLnggKyBueCAqICh3ZWFwb24uYm9yZVJhZGl1cyArIDEpIDogcC54O1xuICAgICAgICAgIGNvbnN0IHByb2JlWSA9IHAuc2hlbGxUeXBlID09PSAnYXAnID8gcC55ICsgbnkgKiAod2VhcG9uLmJvcmVSYWRpdXMgKyAxKSA6IHAueTtcbiAgICAgICAgICBjb25zdCBtYXQgPSB0aGlzLnRlcnJhaW4uZ2V0TWF0ZXJpYWxBdChwcm9iZVgsIHByb2JlWSk7XG5cbiAgICAgICAgICBpZiAobWF0ICE9PSAwKSB7XG4gICAgICAgICAgICBpZiAocC5zaGVsbFR5cGUgPT09ICdhcCcgJiYgbWF0ICE9PSAyICYmIHAucGVuZXRyYXRpb25MZWZ0ID4gMCkge1xuICAgICAgICAgICAgICBjb25zdCBzdGVwRGlzdCA9IE1hdGguaHlwb3QocC54IC0gcHJldlgsIHAueSAtIHByZXZZKTtcbiAgICAgICAgICAgICAgY29uc3QgYm9yZVJlcyA9IHRoaXMudGVycmFpbi5jYXJ2ZUJvcmVTZWdtZW50KHByZXZYLCBwcmV2WSwgcC54LCBwLnksIHdlYXBvbi5ib3JlUmFkaXVzLCB0cnVlKTtcbiAgICAgICAgICAgICAgaWYgKCFwLmluU29saWQpIHtcbiAgICAgICAgICAgICAgICBwLmluU29saWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncmljb2NoZXQnLCAwLjY1LCBib3JlUmVzLmhpdEFybW9yZWQgPyAwLjggOiBib3JlUmVzLmhpdEJhcnJpZXIgPyAwLjg2IDogMS4xNSk7XG4gICAgICAgICAgICAgICAgdGhpcy5zcGF3bkJ1cnN0UGFydGljbGVzKHByb2JlWCwgcHJvYmVZLCAxMiwgLXAudnggKiAwLjE1LCAtcC52eSAqIDAuMTUsIHRydWUpO1xuICAgICAgICAgICAgICAgIGlmIChib3JlUmVzLmhpdEFybW9yZWQgJiYgcC5ib3JlZERpc3RhbmNlIDwgOCkge1xuICAgICAgICAgICAgICAgICAgdGhpcy5zcGF3bkNhbGxvdXQocHJvYmVYLCBwcm9iZVkgLSAzNCwgJ0FSTU9SIEJSRUFDSCEnLCAnIzU4ZDVmZicpO1xuICAgICAgICAgICAgICAgIH0gZWxzZSBpZiAoYm9yZVJlcy5oaXRCYXJyaWVyICYmIHAuYm9yZWREaXN0YW5jZSA8IDYpIHtcbiAgICAgICAgICAgICAgICAgIHRoaXMuc3Bhd25DYWxsb3V0KHByb2JlWCwgcHJvYmVZIC0gMzQsICdQSUVSQ0lORyEnLCAnIzU4ZDVmZicpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgfSBlbHNlIGlmIChNYXRoLnJhbmRvbSgpIDwgMC4zNSkge1xuICAgICAgICAgICAgICAgIHRoaXMuc3Bhd25QYXJ0aWNsZSgnc3BhcmstZG90JywgcC54LCBwLnksIC1wLnZ4ICogMC4xNSwgLXAudnkgKiAwLjE1LCAwLjI1LCAwLjY1LCAwLjEsIDAuNCwgMHg3YWUyZmYpO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgIHAucGVuZXRyYXRpb25MZWZ0IC09IHN0ZXBEaXN0ICogKG1hdCA9PT0gNCA/IDEuMDUgOiBtYXQgPT09IDMgPyAxLjAgOiAwLjk1KTtcbiAgICAgICAgICAgICAgcC5ib3JlZERpc3RhbmNlICs9IHN0ZXBEaXN0O1xuICAgICAgICAgICAgICBwLnZ4ICo9IDAuOTkyO1xuICAgICAgICAgICAgICBwLnZ5ICo9IDAuOTkyO1xuXG4gICAgICAgICAgICAgIGlmIChwLnBlbmV0cmF0aW9uTGVmdCA8PSAwKSB7XG4gICAgICAgICAgICAgICAgdGhpcy5kZXRvbmF0ZVByb2plY3RpbGUocCwgcHJvYmVYLCBwcm9iZVksIG51bGwpO1xuICAgICAgICAgICAgICAgIHAuYWN0aXZlID0gZmFsc2U7XG4gICAgICAgICAgICAgICAgcC5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICAgICAgICAgIHRoaXMucHJvamVjdGlsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgICAgICAgIHJlbW92ZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICB0aGlzLmRldG9uYXRlUHJvamVjdGlsZShwLCBwcm9iZVgsIHByb2JlWSwgbnVsbCwgbWF0ID09PSAzIHx8IG1hdCA9PT0gNCk7XG4gICAgICAgICAgICAgIHAuYWN0aXZlID0gZmFsc2U7XG4gICAgICAgICAgICAgIHAuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgICAgICAgdGhpcy5wcm9qZWN0aWxlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgICAgICAgIHJlbW92ZWQgPSB0cnVlO1xuICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9IGVsc2UgaWYgKHAuaW5Tb2xpZCkge1xuICAgICAgICAgICAgcC5pblNvbGlkID0gZmFsc2U7XG4gICAgICAgICAgICB0aGlzLnNwYXduQnVyc3RQYXJ0aWNsZXMocC54LCBwLnksIDEwLCBwLnZ4ICogMC4yLCBwLnZ5ICogMC4yLCB0cnVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKCFyZW1vdmVkICYmIHAuYWN0aXZlKSB7XG4gICAgICAgIHAuc3ByaXRlLnNldFBvc2l0aW9uKHAueCwgcC55KTtcbiAgICAgICAgcC5zcHJpdGUuc2V0Um90YXRpb24oTWF0aC5hdGFuMihwLnZ5LCBwLnZ4KSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKCF0aGlzLmJhcnJpZXJCcmVhY2hBbm5vdW5jZWQgJiYgdGhpcy50ZXJyYWluLmlzQmFycmllckJyZWFjaGVkKHRoaXMuYmFycmllclNlZ21lbnRzKSkge1xuICAgICAgdGhpcy5iYXJyaWVyQnJlYWNoQW5ub3VuY2VkID0gdHJ1ZTtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLnRlcnJhaW4uZ2V0QmFycmllclNwZWMoKTtcbiAgICAgIHRoaXMuc3Bhd25DYWxsb3V0KGIueCwgYi50b3BZIC0gMjAsICdCQVJSSUVSIEJSRUFDSEVEIScsICcjNThkNWZmJyk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucHJvamVjdGlsZXMubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLmVuZFByb2plY3RpbGVUdXJuKHR1cm5Pd25lciA9PT0gJ3BsYXllcicgPyAnZW5lbXknIDogJ3BsYXllcicpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tBcm1vcmVkQmxvY2tDb2xsaXNpb24ocDogUHJvamVjdGlsZVN0YXRlKTogQXJtb3JlZEJsb2NrRW50aXR5IHwgbnVsbCB7XG4gICAgZm9yIChjb25zdCBhYiBvZiB0aGlzLmFybW9yZWRCbG9ja3MpIHtcbiAgICAgIGlmIChhYi5ocCA8PSAwKSBjb250aW51ZTtcbiAgICAgIGlmIChcbiAgICAgICAgTWF0aC5hYnMocC54IC0gYWIueCkgPD0gYWIud2lkdGggKiAwLjUgJiZcbiAgICAgICAgcC55ID49IGFiLnkgLSBhYi5oZWlnaHQgJiZcbiAgICAgICAgcC55IDw9IGFiLnlcbiAgICAgICkge1xuICAgICAgICByZXR1cm4gYWI7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja0JhcnJpZXJTZWdtZW50Q29sbGlzaW9uKHA6IFByb2plY3RpbGVTdGF0ZSk6IEJhcnJpZXJTZWdtZW50IHwgbnVsbCB7XG4gICAgZm9yIChjb25zdCBzZWcgb2YgdGhpcy5iYXJyaWVyU2VnbWVudHMpIHtcbiAgICAgIGlmIChzZWcuaHAgPD0gMCkgY29udGludWU7XG4gICAgICBpZiAoXG4gICAgICAgIE1hdGguYWJzKHAueCAtIHNlZy54KSA8PSBzZWcud2lkdGggKiAwLjUgJiZcbiAgICAgICAgcC55ID49IHNlZy55IC0gc2VnLmhlaWdodCAmJlxuICAgICAgICBwLnkgPD0gc2VnLnlcbiAgICAgICkge1xuICAgICAgICByZXR1cm4gc2VnO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tTdXBwb3J0Q29sbGlzaW9uKHA6IFByb2plY3RpbGVTdGF0ZSk6IFN1cHBvcnRCbG9jayB8IG51bGwge1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnN1cHBvcnRzKSB7XG4gICAgICBpZiAocy5ocCA8PSAwKSBjb250aW51ZTtcbiAgICAgIGlmIChcbiAgICAgICAgTWF0aC5hYnMocC54IC0gcy54KSA8PSBzLndpZHRoICogMC41ICYmXG4gICAgICAgIHAueSA+PSBzLnkgLSBzLmhlaWdodCAmJlxuICAgICAgICBwLnkgPD0gcy55XG4gICAgICApIHtcbiAgICAgICAgcmV0dXJuIHM7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja0NvbnRhaW5lckNvbGxpc2lvbihwOiBQcm9qZWN0aWxlU3RhdGUpOiBDb250YWluZXJCbG9jayB8IG51bGwge1xuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNvbnRhaW5lcnMpIHtcbiAgICAgIGlmIChjLmhwIDw9IDApIGNvbnRpbnVlO1xuICAgICAgaWYgKFxuICAgICAgICBNYXRoLmFicyhwLnggLSBjLngpIDw9IGMud2lkdGggKiAwLjUgJiZcbiAgICAgICAgcC55ID49IGMueSAtIGMuaGVpZ2h0ICYmXG4gICAgICAgIHAueSA8PSBjLnlcbiAgICAgICkge1xuICAgICAgICByZXR1cm4gYztcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIGNoZWNrQmFycmVsQ29sbGlzaW9uKHA6IFByb2plY3RpbGVTdGF0ZSk6IEJhcnJlbE9ic3RhY2xlIHwgbnVsbCB7XG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYmFycmVscykge1xuICAgICAgY29uc3QgY3ggPSBiLng7XG4gICAgICBjb25zdCBjeSA9IGIueSAtIGIuaGVpZ2h0ICogMC41O1xuICAgICAgY29uc3QgaGFsZlcgPSBiLndpZHRoICogMC41MjtcbiAgICAgIGNvbnN0IGhhbGZIID0gYi5oZWlnaHQgKiAwLjUyO1xuICAgICAgaWYgKE1hdGguYWJzKHAueCAtIGN4KSA8PSBoYWxmVyAmJiBNYXRoLmFicyhwLnkgLSBjeSkgPD0gaGFsZkgpIHtcbiAgICAgICAgcmV0dXJuIGI7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseUJhcnJlbFJpY29jaGV0KHA6IFByb2plY3RpbGVTdGF0ZSwgYjogQmFycmVsT2JzdGFjbGUpOiB2b2lkIHtcbiAgICBjb25zdCBjeCA9IGIueDtcbiAgICBjb25zdCBjeSA9IGIueSAtIGIuaGVpZ2h0ICogMC41O1xuICAgIGNvbnN0IGR4ID0gKHAueCAtIGN4KSAvIChiLndpZHRoICogMC41KTtcbiAgICBjb25zdCBkeSA9IChwLnkgLSBjeSkgLyAoYi5oZWlnaHQgKiAwLjUpO1xuXG4gICAgbGV0IG54ID0gMDtcbiAgICBsZXQgbnkgPSAwO1xuICAgIGlmIChNYXRoLmFicyhkeCkgPiBNYXRoLmFicyhkeSkpIHtcbiAgICAgIG54ID0gTWF0aC5zaWduKGR4KSB8fCAxO1xuICAgIH0gZWxzZSB7XG4gICAgICBueSA9IE1hdGguc2lnbihkeSkgfHwgLTE7XG4gICAgfVxuXG4gICAgY29uc3QgZG90ID0gcC52eCAqIG54ICsgcC52eSAqIG55O1xuICAgIGNvbnN0IHJ2eCA9IHAudnggLSAyICogZG90ICogbng7XG4gICAgY29uc3QgcnZ5ID0gcC52eSAtIDIgKiBkb3QgKiBueTtcblxuICAgIGNvbnN0IHNwZWVkID0gTWF0aC5oeXBvdChydngsIHJ2eSkgKiAwLjg2O1xuICAgIGNvbnN0IGRlZmxlY3QgPSBQaGFzZXIuTWF0aC5EZWdUb1JhZCgoTWF0aC5yYW5kb20oKSA+IDAuNSA/IDEgOiAtMSkgKiAoNyArIE1hdGgucmFuZG9tKCkgKiAxMSkpO1xuICAgIGNvbnN0IG5ld0FuZ2xlID0gTWF0aC5hdGFuMihydnksIHJ2eCkgKyBkZWZsZWN0O1xuXG4gICAgcC52eCA9IE1hdGguY29zKG5ld0FuZ2xlKSAqIHNwZWVkO1xuICAgIHAudnkgPSBNYXRoLnNpbihuZXdBbmdsZSkgKiBzcGVlZDtcbiAgICBwLnggKz0gbnggKiAxMDtcbiAgICBwLnkgKz0gbnkgKiAxMDtcbiAgICBwLnJpY29jaGV0Q291bnQgKz0gMTtcbiAgICBwLnJpY29jaGV0Q29vbGRvd24gPSAwLjA4O1xuXG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdyaWNvY2hldCcsIDAuOCwgMC45NCArIE1hdGgucmFuZG9tKCkgKiAwLjE2KTtcbiAgICB0aGlzLnNwYXduQnVyc3RQYXJ0aWNsZXMocC54LCBwLnksIDE0LCBueCAqIDE2MCwgbnkgKiAxNjAsIHRydWUpO1xuICAgIHRoaXMuc3Bhd25DYWxsb3V0KGIueCwgYi55IC0gYi5oZWlnaHQgLSAxNiwgJ1JJQ09DSEVUIScsICcjZmZkMTY2Jyk7XG5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogYi5zcHJpdGUsXG4gICAgICBhbmdsZTogbnggKiA5LFxuICAgICAgZHVyYXRpb246IDkwLFxuICAgICAgeW95bzogdHJ1ZSxcbiAgICAgIGVhc2U6ICdTaW5lLmVhc2VPdXQnLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja1RhbmtIaXQocDogUHJvamVjdGlsZVN0YXRlLCB0YW5rOiBUYW5rU3RhdGUpOiBib29sZWFuIHtcbiAgICBpZiAodGFuay5ocCA8PSAwKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKHRhbmsuaWQgPT09IHAub3duZXIgJiYgcC5hZ2UgPCAwLjE0KSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCBjeCA9IHRhbmsueDtcbiAgICBjb25zdCBjeSA9IHRhbmsueSAtIDIyO1xuICAgIHJldHVybiBNYXRoLmFicyhwLnggLSBjeCkgPD0gNDQgJiYgTWF0aC5hYnMocC55IC0gY3kpIDw9IDI0O1xuICB9XG5cbiAgcHJpdmF0ZSBkZXRvbmF0ZVByb2plY3RpbGUoXG4gICAgcDogUHJvamVjdGlsZVN0YXRlLFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgZGlyZWN0VGFuazogVGFua1N0YXRlIHwgbnVsbCxcbiAgICBoaXRSZWluZm9yY2VkU3VyZmFjZSA9IGZhbHNlLFxuICAgIGRpcmVjdEJhcnJlbDogQmFycmVsT2JzdGFjbGUgfCBudWxsID0gbnVsbCxcbiAgICBkaXJlY3RBcm1vcmVkOiBBcm1vcmVkQmxvY2tFbnRpdHkgfCBudWxsID0gbnVsbCxcbiAgKTogdm9pZCB7XG4gICAgY29uc3Qgd2VhcG9uID0gV0VBUE9OU1twLnNoZWxsVHlwZV07XG4gICAgY29uc3QgaXNBY2lkID0gcC5zaGVsbFR5cGUgPT09ICdhY2lkJztcbiAgICBjb25zdCBjcmF0ZXJSYWRpdXMgPSBwLnNoZWxsVHlwZSA9PT0gJ3NjYXR0ZXInICYmICFwLmlzQm9tYmxldCA/IDQwIDogd2VhcG9uLmNyYXRlclJhZGl1cztcblxuICAgIHRoaXMubGFzdEltcGFjdFggPSBQaGFzZXIuTWF0aC5DbGFtcCh4LCAyNjAsIFdPUkxEX1cgLSAyNjApO1xuICAgIHRoaXMubGFzdEltcGFjdFkgPSBQaGFzZXIuTWF0aC5DbGFtcCh5LCAxNjAsIDY4MCk7XG5cbiAgICAvLyAxLiBDYXJ2ZSB0ZXJyYWluIGNyYXRlciAoQWNpZCBjYXVzZXMgbWluaW1hbCBzdXJmYWNlIGRlbnQgKyBzdGFpbilcbiAgICBjb25zdCBjcmF0ZXJSZXMgPSB0aGlzLnRlcnJhaW4uY2FydmVDcmF0ZXIoeCwgeSwgY3JhdGVyUmFkaXVzLCBwLnNoZWxsVHlwZSk7XG5cbiAgICBpZiAoaXNBY2lkKSB7XG4gICAgICAvLyAyYS4gVG94aWMgZ3JlZW4gYWNpZCBzcGxhc2ggVkZYICYgYXVkaW8gKHB1cmUgZ3JlZW4gY2hlbWljYWwgYnVyc3QsIG5vIGZpZXJ5IG9yYW5nZSlcbiAgICAgIGNvbnN0IG91dGVyUmluZyA9IHRoaXMudyhcbiAgICAgICAgdGhpcy5hZGQuaW1hZ2UoeCwgeSwgJ2FjaWQtcmluZycpLnNldFNjYWxlKDAuMjIpLnNldEFscGhhKDAuOTYpLnNldERlcHRoKDQ1KSxcbiAgICAgICk7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBvdXRlclJpbmcsXG4gICAgICAgIHNjYWxlOiAod2VhcG9uLnNwbGFzaE1heFJhbmdlICogMikgLyAxMjgsXG4gICAgICAgIGFscGhhOiAwLFxuICAgICAgICBkdXJhdGlvbjogNDIwLFxuICAgICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICAgIG9uQ29tcGxldGU6ICgpID0+IG91dGVyUmluZy5kZXN0cm95KCksXG4gICAgICB9KTtcblxuICAgICAgY29uc3QgaW5uZXJTcGxhc2ggPSB0aGlzLncoXG4gICAgICAgIHRoaXMuYWRkLmltYWdlKHgsIHksICdhY2lkLWRyb3AnKS5zZXRTY2FsZSgzLjYpLnNldEFscGhhKDAuOTUpLnNldFRpbnQoMHhhOGZmNjApLnNldERlcHRoKDQ1KSxcbiAgICAgICk7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBpbm5lclNwbGFzaCxcbiAgICAgICAgc2NhbGU6IDcuMixcbiAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgIGR1cmF0aW9uOiAyODAsXG4gICAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiBpbm5lclNwbGFzaC5kZXN0cm95KCksXG4gICAgICB9KTtcblxuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdhY2lkX3NwbGFzaCcsIDAuODUsIDAuOTQgKyBNYXRoLnJhbmRvbSgpICogMC4xMik7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxNTAsIDAuMDA1KTtcbiAgICAgIHRoaXMuc3Bhd25BY2lkU3BsYXNoUGFydGljbGVzKHgsIHksIDM2LCBmYWxzZSk7XG5cbiAgICAgIC8vIE1lbHQgYW55IG1ldGFsIGJhcnJlbHMgaGl0IGRpcmVjdGx5IG9yIGNhdWdodCB3aXRoaW4gYWNpZCBzcGxhc2ggcmFkaXVzXG4gICAgICB0aGlzLmFwcGx5QWNpZEJhcnJlbE1lbHQoeCwgeSwgd2VhcG9uLnNwbGFzaE1heFJhbmdlLCBkaXJlY3RCYXJyZWwpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyAyYi4gU3RhbmRhcmQgZXhwbG9zaW9uIGFuaW1hdGlvbiAmIHNvdW5kICYgc2hha2VcbiAgICAgIGNvbnN0IGJvb21TY2FsZSA9IHAuaXNCb21ibGV0ID8gMC4yNCA6IHAuc2hlbGxUeXBlID09PSAnaGUnID8gMC40NCA6IDAuMztcbiAgICAgIGNvbnN0IGJvb20gPSB0aGlzLncodGhpcy5hZGQuc3ByaXRlKHgsIHksICdleHBsb3Npb24tYW5pbScpLnNldFNjYWxlKGJvb21TY2FsZSkuc2V0RGVwdGgoNDUpKTtcbiAgICAgIGlmIChwLnNoZWxsVHlwZSA9PT0gJ2FwJykgYm9vbS5zZXRUaW50KDB4OWNlZWZmKTtcbiAgICAgIGJvb20ucGxheSgnZXhwbG9kZScpO1xuICAgICAgYm9vbS5vbmNlKCdhbmltYXRpb25jb21wbGV0ZScsICgpID0+IGJvb20uZGVzdHJveSgpKTtcblxuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdleHBsb3Npb24nLCBwLmlzQm9tYmxldCA/IDAuNTIgOiAwLjg1LCBwLmlzQm9tYmxldCA/IDEuMjggOiAxLjApO1xuICAgICAgaWYgKGhpdFJlaW5mb3JjZWRTdXJmYWNlIHx8IGNyYXRlclJlcy50b3VjaGVkQXJtb3JlZCkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3JpY29jaGV0JywgMC40OCwgZGlyZWN0QXJtb3JlZCB8fCBjcmF0ZXJSZXMudG91Y2hlZEFybW9yZWQgPyAwLjcgOiAwLjc4KTtcbiAgICAgIH1cbiAgICAgIGlmICgoZGlyZWN0QXJtb3JlZCB8fCBjcmF0ZXJSZXMudG91Y2hlZEFybW9yZWQpICYmIHAuc2hlbGxUeXBlICE9PSAnYXAnICYmICFwLmlzQm9tYmxldCkge1xuICAgICAgICB0aGlzLnNwYXduQ2FsbG91dCh4LCB5IC0gMzYsICdBUk1PUiBSRVNJU1QhJywgJyNiOGQwZTgnKTtcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0UGFydGljbGVzKHgsIHksIDEwLCAwLCAtMTcwLCB0cnVlKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKHAuaXNCb21ibGV0ID8gMTIwIDogMjIwLCBwLmlzQm9tYmxldCA/IDAuMDA0NSA6IDAuMDA5KTtcblxuICAgICAgLy8gRmx5aW5nIHNjcmFwIGNodW5rcyBhbmQgc3BhcmtzXG4gICAgICB0aGlzLnNwYXduQnVyc3RQYXJ0aWNsZXMoeCwgeSwgcC5pc0JvbWJsZXQgPyAxMCA6IDIyLCAwLCAtMTQwLCB0cnVlKTtcbiAgICAgIHRoaXMuc3Bhd25TY3JhcERlYnJpcyh4LCB5LCBwLmlzQm9tYmxldCA/IDMgOiA3LCBwLmlzQm9tYmxldCA/IDE5MCA6IDI2MCk7XG4gICAgfVxuXG4gICAgLy8gMy4gQXBwbHkgYmxhc3Qvc3BsYXNoIGRhbWFnZSB0byB0YW5rcywgY29sbGFwc2libGUgc3VwcG9ydHMsIGNvbnRhaW5lcnMsIGFybW9yZWQgYmxvY2tzLCBhbmQgY2VudHJhbCBwaWxsYXIgbGV2ZWxzXG4gICAgdGhpcy5hcHBseVNwbGFzaERhbWFnZSh0aGlzLnBsYXllciwgeCwgeSwgcC5vd25lciwgcC5zaGVsbFR5cGUsIGRpcmVjdFRhbmsgPT09IHRoaXMucGxheWVyKTtcbiAgICB0aGlzLmFwcGx5U3BsYXNoRGFtYWdlKHRoaXMuZW5lbXksIHgsIHksIHAub3duZXIsIHAuc2hlbGxUeXBlLCBkaXJlY3RUYW5rID09PSB0aGlzLmVuZW15KTtcbiAgICB0aGlzLmFwcGx5U3VwcG9ydFNwbGFzaERhbWFnZSh4LCB5LCBwLnNoZWxsVHlwZSk7XG4gICAgdGhpcy5hcHBseUNvbnRhaW5lclNwbGFzaERhbWFnZSh4LCB5LCBwLnNoZWxsVHlwZSk7XG4gICAgdGhpcy5hcHBseUFybW9yZWRCbG9ja1NwbGFzaERhbWFnZSh4LCB5LCBwLnNoZWxsVHlwZSwgZGlyZWN0QXJtb3JlZCk7XG4gICAgdGhpcy5hcHBseUJhcnJpZXJTZWdtZW50U3BsYXNoRGFtYWdlKHgsIHksIHAuc2hlbGxUeXBlKTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlBY2lkQmFycmVsTWVsdChcbiAgICBieDogbnVtYmVyLFxuICAgIGJ5OiBudW1iZXIsXG4gICAgc3BsYXNoUmFuZ2U6IG51bWJlcixcbiAgICBkaXJlY3RCYXJyZWw6IEJhcnJlbE9ic3RhY2xlIHwgbnVsbCxcbiAgKTogdm9pZCB7XG4gICAgbGV0IG1lbHRlZENvdW50ID0gMDtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5iYXJyZWxzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBiID0gdGhpcy5iYXJyZWxzW2ldO1xuICAgICAgY29uc3QgY2xhbXBlZFggPSBQaGFzZXIuTWF0aC5DbGFtcChieCwgYi54IC0gYi53aWR0aCAqIDAuNSwgYi54ICsgYi53aWR0aCAqIDAuNSk7XG4gICAgICBjb25zdCBjbGFtcGVkWSA9IFBoYXNlci5NYXRoLkNsYW1wKGJ5LCBiLnkgLSBiLmhlaWdodCwgYi55KTtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGJ4IC0gY2xhbXBlZFgsIGJ5IC0gY2xhbXBlZFkpO1xuICAgICAgaWYgKGIgPT09IGRpcmVjdEJhcnJlbCB8fCBkaXN0IDw9IHNwbGFzaFJhbmdlKSB7XG4gICAgICAgIHRoaXMubWVsdEJhcnJlbEF0KGkpO1xuICAgICAgICBtZWx0ZWRDb3VudCsrO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAobWVsdGVkQ291bnQgPiAwKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2FjaWRfbWVsdCcsIDAuODIsIDAuOTQgKyBNYXRoLnJhbmRvbSgpICogMC4xMik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBtZWx0QmFycmVsQXQoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGIgPSB0aGlzLmJhcnJlbHNbaW5kZXhdO1xuICAgIGNvbnN0IGN4ID0gYi54O1xuICAgIGNvbnN0IGN5ID0gYi55IC0gYi5oZWlnaHQgKiAwLjU7XG4gICAgY29uc3Qgc3ByID0gYi5zcHJpdGU7XG4gICAgdGhpcy5iYXJyZWxzLnNwbGljZShpbmRleCwgMSk7XG5cbiAgICB0aGlzLnNwYXduQWNpZFNwbGFzaFBhcnRpY2xlcyhjeCwgY3ksIDIyLCB0cnVlKTtcbiAgICB0aGlzLnNwYXduQ2FsbG91dChjeCwgYi55IC0gYi5oZWlnaHQgLSAxOCwgJ0JBUlJFTCBNRUxURUQhJywgJyM3ZGZmNGEnKTtcblxuICAgIHNwci5zZXRUaW50KDB4ODhmZjRkKTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogc3ByLFxuICAgICAgc2NhbGVZOiAwLjAyLFxuICAgICAgc2NhbGVYOiAwLjI4LFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkdXJhdGlvbjogMjQwLFxuICAgICAgZWFzZTogJ1F1YWQuZWFzZUluJyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHNwci5kZXN0cm95KCksXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQWNpZFNwbGFzaFBhcnRpY2xlcyh4OiBudW1iZXIsIHk6IG51bWJlciwgY291bnQ6IG51bWJlciwgbWVsdGluZ01ldGFsOiBib29sZWFuKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSAtTWF0aC5QSSAqICgwLjA1ICsgTWF0aC5yYW5kb20oKSAqIDAuOSkgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjY7XG4gICAgICBjb25zdCBzcGQgPSA2NSArIE1hdGgucmFuZG9tKCkgKiAyMTA7XG4gICAgICBjb25zdCBpc0Z1bWUgPSBpICUgMyA9PT0gMDtcbiAgICAgIGNvbnN0IGlzU2xhZyA9IG1lbHRpbmdNZXRhbCAmJiBpICUgNSA9PT0gMDtcbiAgICAgIHRoaXMuc3Bhd25QYXJ0aWNsZShcbiAgICAgICAgaXNGdW1lID8gJ3Ntb2tlLXB1ZmYnIDogJ2FjaWQtZHJvcCcsXG4gICAgICAgIHggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxOCxcbiAgICAgICAgeSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE4LFxuICAgICAgICBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICBNYXRoLnNpbihhbmcpICogc3BkIC0gKGlzRnVtZSA/IDQ1IDogMzApLFxuICAgICAgICBpc0Z1bWUgPyAwLjU1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUgOiAwLjQyICsgTWF0aC5yYW5kb20oKSAqIDAuMzIsXG4gICAgICAgIGlzRnVtZSA/IDAuNDUgOiAwLjk1LFxuICAgICAgICBpc0Z1bWUgPyAxLjM1IDogMC4xOCxcbiAgICAgICAgaXNGdW1lID8gLTAuMTggOiAwLjg1LFxuICAgICAgICBpc1NsYWcgPyAweDJmM2IyYSA6IGlzRnVtZSA/IDB4NTZjYzMyIDogaSAlIDIgPT09IDAgPyAweDliZmY1NCA6IDB4NWJlMDI4LFxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhc0NvbGxhcHNpYmxlQWJvdmUoeDogbnVtYmVyLCB0b3BZOiBudW1iZXIsIHdpZHRoOiBudW1iZXIsIGV4Y2x1ZGVPYmo/OiB1bmtub3duKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIChcbiAgICAgIHRoaXMuY29udGFpbmVycy5zb21lKFxuICAgICAgICAob3RoZXIpID0+XG4gICAgICAgICAgb3RoZXIgIT09IGV4Y2x1ZGVPYmogJiZcbiAgICAgICAgICBvdGhlci5ocCA+IDAgJiZcbiAgICAgICAgICBvdGhlci55IDw9IHRvcFkgKyAxMCAmJlxuICAgICAgICAgIE1hdGguYWJzKG90aGVyLnggLSB4KSA8ICh3aWR0aCArIG90aGVyLndpZHRoKSAqIDAuNDQsXG4gICAgICApIHx8XG4gICAgICB0aGlzLnN1cHBvcnRzLnNvbWUoXG4gICAgICAgIChvdGhlcikgPT5cbiAgICAgICAgICBvdGhlciAhPT0gZXhjbHVkZU9iaiAmJlxuICAgICAgICAgIG90aGVyLmhwID4gMCAmJlxuICAgICAgICAgIG90aGVyLnkgPD0gdG9wWSArIDEwICYmXG4gICAgICAgICAgTWF0aC5hYnMob3RoZXIueCAtIHgpIDwgKHdpZHRoICsgb3RoZXIud2lkdGgpICogMC40NCxcbiAgICAgICkgfHxcbiAgICAgIHRoaXMuYXJtb3JlZEJsb2Nrcy5zb21lKFxuICAgICAgICAob3RoZXIpID0+XG4gICAgICAgICAgb3RoZXIgIT09IGV4Y2x1ZGVPYmogJiZcbiAgICAgICAgICBvdGhlci5ocCA+IDAgJiZcbiAgICAgICAgICBvdGhlci55IDw9IHRvcFkgKyAxMCAmJlxuICAgICAgICAgIE1hdGguYWJzKG90aGVyLnggLSB4KSA8ICh3aWR0aCArIG90aGVyLndpZHRoKSAqIDAuNDQsXG4gICAgICApIHx8XG4gICAgICB0aGlzLmJhcnJpZXJTZWdtZW50cy5zb21lKFxuICAgICAgICAob3RoZXIpID0+XG4gICAgICAgICAgb3RoZXIgIT09IGV4Y2x1ZGVPYmogJiZcbiAgICAgICAgICBvdGhlci5ocCA+IDAgJiZcbiAgICAgICAgICBvdGhlci55IDw9IHRvcFkgKyAxMCAmJlxuICAgICAgICAgIE1hdGguYWJzKG90aGVyLnggLSB4KSA8ICh3aWR0aCArIG90aGVyLndpZHRoKSAqIDAuNDQsXG4gICAgICApXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgZGFtYWdlU2luZ2xlU3VwcG9ydChzOiBTdXBwb3J0QmxvY2ssIGRtZzogbnVtYmVyLCBieDogbnVtYmVyLCBieTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgaWR4ID0gdGhpcy5zdXBwb3J0cy5pbmRleE9mKHMpO1xuICAgIGlmIChpZHggPT09IC0xIHx8IHMuaHAgPD0gMCkgcmV0dXJuO1xuXG4gICAgcy5ocCA9IE1hdGgubWF4KDAsIHMuaHAgLSBkbWcpO1xuICAgIGlmIChzLmhwIDw9IDApIHtcbiAgICAgIGNvbnN0IGhhZEFib3ZlID0gdGhpcy5oYXNDb2xsYXBzaWJsZUFib3ZlKHMueCwgcy55IC0gcy5oZWlnaHQsIHMud2lkdGgsIHMpO1xuICAgICAgdGhpcy5kZXN0cm95U3VwcG9ydEF0KGlkeCk7XG4gICAgICBpZiAoaGFkQWJvdmUpIHtcbiAgICAgICAgdGhpcy5zcGF3bkNhbGxvdXQoYngsIGJ5IC0gNjQsICdTVVBQT1JUIENPTExBUFNFRCEnLCAnI2ZmYWU0MicpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCByYXRpbyA9IFBoYXNlci5NYXRoLkNsYW1wKHMuaHAgLyBzLm1heEhwLCAwLCAxKTtcbiAgICAgIHMuc3ByaXRlLnNldFRpbnQocmF0aW8gPCAwLjUgPyAweDljODg3OCA6IDB4YzhiOGFhKTtcbiAgICAgIHMuaHBCZy5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgcy5ocEJhci5zZXRWaXNpYmxlKHRydWUpLnNldFNjYWxlKHJhdGlvLCAxKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFwcGx5U3VwcG9ydFNwbGFzaERhbWFnZShieDogbnVtYmVyLCBieTogbnVtYmVyLCBzaGVsbFR5cGU6IFNoZWxsVHlwZSk6IHZvaWQge1xuICAgIGNvbnN0IHdlYXBvbiA9IFdFQVBPTlNbc2hlbGxUeXBlXTtcbiAgICBjb25zdCBtYXhSYW5nZSA9IHdlYXBvbi5jb250YWluZXJNYXhSYW5nZTtcbiAgICBsZXQgdHJpZ2dlcmVkQ29sbGFwc2UgPSBmYWxzZTtcblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnN1cHBvcnRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zdXBwb3J0c1tpXTtcbiAgICAgIGlmIChzLmhwIDw9IDApIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBjbGFtcGVkWCA9IFBoYXNlci5NYXRoLkNsYW1wKGJ4LCBzLnggLSBzLndpZHRoICogMC41LCBzLnggKyBzLndpZHRoICogMC41KTtcbiAgICAgIGNvbnN0IGNsYW1wZWRZID0gUGhhc2VyLk1hdGguQ2xhbXAoYnksIHMueSAtIHMuaGVpZ2h0LCBzLnkpO1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoYnggLSBjbGFtcGVkWCwgYnkgLSBjbGFtcGVkWSk7XG4gICAgICBpZiAoZGlzdCA+IG1heFJhbmdlKSBjb250aW51ZTtcblxuICAgICAgbGV0IGRtZyA9IDA7XG4gICAgICBpZiAoZGlzdCA8PSAxMikge1xuICAgICAgICBkbWcgPSB3ZWFwb24uY29udGFpbmVyRGlyZWN0RG1nO1xuICAgICAgfSBlbHNlIGlmIChkaXN0IDw9IDMwKSB7XG4gICAgICAgIGRtZyA9IHdlYXBvbi5jb250YWluZXJOZWFyRG1nO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgdCA9IDEgLSAoZGlzdCAtIDMwKSAvIE1hdGgubWF4KDEsIG1heFJhbmdlIC0gMzApO1xuICAgICAgICBkbWcgPSBNYXRoLm1heCh3ZWFwb24uY29udGFpbmVyRWRnZURtZywgTWF0aC5yb3VuZCh3ZWFwb24uY29udGFpbmVyRWRnZURtZyArIHQgKiAxNCkpO1xuICAgICAgfVxuXG4gICAgICBzLmhwID0gTWF0aC5tYXgoMCwgcy5ocCAtIGRtZyk7XG4gICAgICBpZiAocy5ocCA8PSAwKSB7XG4gICAgICAgIGlmICh0aGlzLmhhc0NvbGxhcHNpYmxlQWJvdmUocy54LCBzLnkgLSBzLmhlaWdodCwgcy53aWR0aCwgcykpIHRyaWdnZXJlZENvbGxhcHNlID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5kZXN0cm95U3VwcG9ydEF0KGkpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgcmF0aW8gPSBQaGFzZXIuTWF0aC5DbGFtcChzLmhwIC8gcy5tYXhIcCwgMCwgMSk7XG4gICAgICAgIHMuc3ByaXRlLnNldFRpbnQocmF0aW8gPCAwLjUgPyAweDljODg3OCA6IDB4YzhiOGFhKTtcbiAgICAgICAgcy5ocEJnLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICAgIHMuaHBCYXIuc2V0VmlzaWJsZSh0cnVlKS5zZXRTY2FsZShyYXRpbywgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRyaWdnZXJlZENvbGxhcHNlKSB7XG4gICAgICB0aGlzLnNwYXduQ2FsbG91dChieCwgYnkgLSA2NCwgJ1NVUFBPUlQgQ09MTEFQU0VEIScsICcjZmZhZTQyJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkZXN0cm95U3VwcG9ydEF0KGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdXBwb3J0c1tpbmRleF07XG4gICAgY29uc3QgY3ggPSBzLng7XG4gICAgY29uc3QgY3kgPSBzLnkgLSBzLmhlaWdodCAqIDAuNTtcblxuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndGFua19zaGF0dGVyJywgMC40NSwgMS4zMik7XG4gICAgdGhpcy5zcGF3blNjcmFwRGVicmlzKGN4LCBjeSwgOCwgMjgwKTtcbiAgICB0aGlzLnNwYXduQnVyc3RQYXJ0aWNsZXMoY3gsIGN5LCAxNCwgMCwgLTEyMCwgdHJ1ZSk7XG5cbiAgICBzLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgcy5ocEJnLmRlc3Ryb3koKTtcbiAgICBzLmhwQmFyLmRlc3Ryb3koKTtcbiAgICB0aGlzLnN1cHBvcnRzLnNwbGljZShpbmRleCwgMSk7XG4gIH1cblxuICBwcml2YXRlIGRhbWFnZVNpbmdsZUNvbnRhaW5lcihjOiBDb250YWluZXJCbG9jaywgZG1nOiBudW1iZXIsIGJ4OiBudW1iZXIsIGJ5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBpZHggPSB0aGlzLmNvbnRhaW5lcnMuaW5kZXhPZihjKTtcbiAgICBpZiAoaWR4ID09PSAtMSB8fCBjLmhwIDw9IDApIHJldHVybjtcblxuICAgIGMuaHAgPSBNYXRoLm1heCgwLCBjLmhwIC0gZG1nKTtcbiAgICBpZiAoYy5ocCA8PSAwKSB7XG4gICAgICBjb25zdCBoYWRBYm92ZSA9IHRoaXMuaGFzQ29sbGFwc2libGVBYm92ZShjLngsIGMueSAtIGMuaGVpZ2h0LCBjLndpZHRoLCBjKTtcbiAgICAgIHRoaXMuZGVzdHJveUNvbnRhaW5lckF0KGlkeCk7XG4gICAgICBpZiAoaGFkQWJvdmUpIHtcbiAgICAgICAgdGhpcy5zcGF3bkNhbGxvdXQoYngsIGJ5IC0gNjQsICdDT0xMQVBTRSEnLCAnI2ZmYWU0MicpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCByYXRpbyA9IFBoYXNlci5NYXRoLkNsYW1wKGMuaHAgLyBjLm1heEhwLCAwLCAxKTtcbiAgICAgIGMuc3ByaXRlLnNldFRpbnQocmF0aW8gPCAwLjUgPyAweDljODg3OCA6IDB4YzhiOGFhKTtcbiAgICAgIGMuaHBCZy5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgYy5ocEJhci5zZXRWaXNpYmxlKHRydWUpLnNldFNjYWxlKHJhdGlvLCAxKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFwcGx5Q29udGFpbmVyU3BsYXNoRGFtYWdlKGJ4OiBudW1iZXIsIGJ5OiBudW1iZXIsIHNoZWxsVHlwZTogU2hlbGxUeXBlKTogdm9pZCB7XG4gICAgY29uc3Qgd2VhcG9uID0gV0VBUE9OU1tzaGVsbFR5cGVdO1xuICAgIGNvbnN0IG1heFJhbmdlID0gd2VhcG9uLmNvbnRhaW5lck1heFJhbmdlO1xuICAgIGxldCB0cmlnZ2VyZWRDb2xsYXBzZSA9IGZhbHNlO1xuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuY29udGFpbmVycy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYyA9IHRoaXMuY29udGFpbmVyc1tpXTtcbiAgICAgIGlmIChjLmhwIDw9IDApIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBjbGFtcGVkWCA9IFBoYXNlci5NYXRoLkNsYW1wKGJ4LCBjLnggLSBjLndpZHRoICogMC41LCBjLnggKyBjLndpZHRoICogMC41KTtcbiAgICAgIGNvbnN0IGNsYW1wZWRZID0gUGhhc2VyLk1hdGguQ2xhbXAoYnksIGMueSAtIGMuaGVpZ2h0LCBjLnkpO1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoYnggLSBjbGFtcGVkWCwgYnkgLSBjbGFtcGVkWSk7XG4gICAgICBpZiAoZGlzdCA+IG1heFJhbmdlKSBjb250aW51ZTtcblxuICAgICAgbGV0IGRtZyA9IDA7XG4gICAgICBpZiAoZGlzdCA8PSAxMCkge1xuICAgICAgICBkbWcgPSB3ZWFwb24uY29udGFpbmVyRGlyZWN0RG1nO1xuICAgICAgfSBlbHNlIGlmIChkaXN0IDw9IDI2KSB7XG4gICAgICAgIGRtZyA9IHdlYXBvbi5jb250YWluZXJOZWFyRG1nO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgdCA9IDEgLSAoZGlzdCAtIDI2KSAvIE1hdGgubWF4KDEsIG1heFJhbmdlIC0gMjYpO1xuICAgICAgICBkbWcgPSBNYXRoLm1heCh3ZWFwb24uY29udGFpbmVyRWRnZURtZywgTWF0aC5yb3VuZCh3ZWFwb24uY29udGFpbmVyRWRnZURtZyArIHQgKiAxNCkpO1xuICAgICAgfVxuXG4gICAgICBjLmhwID0gTWF0aC5tYXgoMCwgYy5ocCAtIGRtZyk7XG4gICAgICBpZiAoYy5ocCA8PSAwKSB7XG4gICAgICAgIGlmICh0aGlzLmhhc0NvbGxhcHNpYmxlQWJvdmUoYy54LCBjLnkgLSBjLmhlaWdodCwgYy53aWR0aCwgYykpIHRyaWdnZXJlZENvbGxhcHNlID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5kZXN0cm95Q29udGFpbmVyQXQoaSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCByYXRpbyA9IFBoYXNlci5NYXRoLkNsYW1wKGMuaHAgLyBjLm1heEhwLCAwLCAxKTtcbiAgICAgICAgYy5zcHJpdGUuc2V0VGludChyYXRpbyA8IDAuNSA/IDB4OWM4ODc4IDogMHhjOGI4YWEpO1xuICAgICAgICBjLmhwQmcuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgICAgYy5ocEJhci5zZXRWaXNpYmxlKHRydWUpLnNldFNjYWxlKHJhdGlvLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodHJpZ2dlcmVkQ29sbGFwc2UpIHtcbiAgICAgIHRoaXMuc3Bhd25DYWxsb3V0KGJ4LCBieSAtIDY0LCAnQ09MTEFQU0UhJywgJyNmZmFlNDInKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRlc3Ryb3lDb250YWluZXJBdChpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYyA9IHRoaXMuY29udGFpbmVyc1tpbmRleF07XG4gICAgY29uc3QgY3ggPSBjLng7XG4gICAgY29uc3QgY3kgPSBjLnkgLSBjLmhlaWdodCAqIDAuNTtcblxuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndGFua19zaGF0dGVyJywgMC41LCAxLjE4KTtcbiAgICB0aGlzLnNwYXduU2NyYXBEZWJyaXMoY3gsIGN5LCAxMCwgMzEwKTtcbiAgICB0aGlzLnNwYXduQnVyc3RQYXJ0aWNsZXMoY3gsIGN5LCAxNiwgMCwgLTEzMCwgdHJ1ZSk7XG5cbiAgICBjLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgYy5ocEJnLmRlc3Ryb3koKTtcbiAgICBjLmhwQmFyLmRlc3Ryb3koKTtcbiAgICB0aGlzLmNvbnRhaW5lcnMuc3BsaWNlKGluZGV4LCAxKTtcbiAgfVxuXG4gIHByaXZhdGUgZGFtYWdlU2luZ2xlQXJtb3JlZEJsb2NrKGFiOiBBcm1vcmVkQmxvY2tFbnRpdHksIGRtZzogbnVtYmVyLCBieDogbnVtYmVyLCBieTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgaWR4ID0gdGhpcy5hcm1vcmVkQmxvY2tzLmluZGV4T2YoYWIpO1xuICAgIGlmIChpZHggPT09IC0xIHx8IGFiLmhwIDw9IDApIHJldHVybjtcblxuICAgIGFiLmhwID0gTWF0aC5tYXgoMCwgYWIuaHAgLSBkbWcpO1xuICAgIGlmIChhYi5ocCA8PSAwKSB7XG4gICAgICBjb25zdCBoYWRBYm92ZSA9IHRoaXMuaGFzQ29sbGFwc2libGVBYm92ZShhYi54LCBhYi55IC0gYWIuaGVpZ2h0LCBhYi53aWR0aCwgYWIpO1xuICAgICAgdGhpcy5kZXN0cm95QXJtb3JlZEJsb2NrQXQoaWR4KTtcbiAgICAgIGlmIChoYWRBYm92ZSkge1xuICAgICAgICB0aGlzLnNwYXduQ2FsbG91dChieCwgYnkgLSA2NCwgJ0FSTU9SIENPTExBUFNFIScsICcjOWNiNGM5Jyk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHJhdGlvID0gUGhhc2VyLk1hdGguQ2xhbXAoYWIuaHAgLyBhYi5tYXhIcCwgMCwgMSk7XG4gICAgICBhYi5zcHJpdGUuc2V0VGludChyYXRpbyA8IDAuNSA/IDB4OWM4ODc4IDogMHhjOGI4YWEpO1xuICAgICAgYWIuaHBCZy5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgYWIuaHBCYXIuc2V0VmlzaWJsZSh0cnVlKS5zZXRTY2FsZShyYXRpbywgMSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhcHBseUFybW9yZWRCbG9ja1NwbGFzaERhbWFnZShcbiAgICBieDogbnVtYmVyLFxuICAgIGJ5OiBudW1iZXIsXG4gICAgc2hlbGxUeXBlOiBTaGVsbFR5cGUsXG4gICAgZGlyZWN0QXJtb3JlZDogQXJtb3JlZEJsb2NrRW50aXR5IHwgbnVsbCA9IG51bGwsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHdlYXBvbiA9IFdFQVBPTlNbc2hlbGxUeXBlXTtcbiAgICBjb25zdCBtYXhSYW5nZSA9IHdlYXBvbi5jb250YWluZXJNYXhSYW5nZTtcbiAgICBjb25zdCBhcm1vck11bHQgPSBzaGVsbFR5cGUgPT09ICdhcCcgPyAxLjE4IDogc2hlbGxUeXBlID09PSAnYWNpZCcgPyAwLjQ4IDogMC41NjtcbiAgICBsZXQgdHJpZ2dlcmVkQ29sbGFwc2UgPSBmYWxzZTtcblxuICAgIGZvciAobGV0IGkgPSB0aGlzLmFybW9yZWRCbG9ja3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGFiID0gdGhpcy5hcm1vcmVkQmxvY2tzW2ldO1xuICAgICAgaWYgKGFiLmhwIDw9IDApIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBjbGFtcGVkWCA9IFBoYXNlci5NYXRoLkNsYW1wKGJ4LCBhYi54IC0gYWIud2lkdGggKiAwLjUsIGFiLnggKyBhYi53aWR0aCAqIDAuNSk7XG4gICAgICBjb25zdCBjbGFtcGVkWSA9IFBoYXNlci5NYXRoLkNsYW1wKGJ5LCBhYi55IC0gYWIuaGVpZ2h0LCBhYi55KTtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGJ4IC0gY2xhbXBlZFgsIGJ5IC0gY2xhbXBlZFkpO1xuICAgICAgaWYgKGFiICE9PSBkaXJlY3RBcm1vcmVkICYmIGRpc3QgPiBtYXhSYW5nZSkgY29udGludWU7XG5cbiAgICAgIGxldCBiYXNlRG1nID0gMDtcbiAgICAgIGlmIChhYiA9PT0gZGlyZWN0QXJtb3JlZCB8fCBkaXN0IDw9IDEyKSB7XG4gICAgICAgIGJhc2VEbWcgPSB3ZWFwb24uY29udGFpbmVyRGlyZWN0RG1nO1xuICAgICAgfSBlbHNlIGlmIChkaXN0IDw9IDI4KSB7XG4gICAgICAgIGJhc2VEbWcgPSB3ZWFwb24uY29udGFpbmVyTmVhckRtZztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IHQgPSAxIC0gKGRpc3QgLSAyOCkgLyBNYXRoLm1heCgxLCBtYXhSYW5nZSAtIDI4KTtcbiAgICAgICAgYmFzZURtZyA9IE1hdGgubWF4KHdlYXBvbi5jb250YWluZXJFZGdlRG1nLCBNYXRoLnJvdW5kKHdlYXBvbi5jb250YWluZXJFZGdlRG1nICsgdCAqIDE0KSk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGRtZyA9IE1hdGgubWF4KDQsIE1hdGgucm91bmQoYmFzZURtZyAqIGFybW9yTXVsdCkpO1xuICAgICAgYWIuaHAgPSBNYXRoLm1heCgwLCBhYi5ocCAtIGRtZyk7XG4gICAgICBpZiAoYWIuaHAgPD0gMCkge1xuICAgICAgICBpZiAodGhpcy5oYXNDb2xsYXBzaWJsZUFib3ZlKGFiLngsIGFiLnkgLSBhYi5oZWlnaHQsIGFiLndpZHRoLCBhYikpIHRyaWdnZXJlZENvbGxhcHNlID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5kZXN0cm95QXJtb3JlZEJsb2NrQXQoaSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCByYXRpbyA9IFBoYXNlci5NYXRoLkNsYW1wKGFiLmhwIC8gYWIubWF4SHAsIDAsIDEpO1xuICAgICAgICBhYi5zcHJpdGUuc2V0VGludChyYXRpbyA8IDAuNSA/IDB4OWM4ODc4IDogMHhjOGI4YWEpO1xuICAgICAgICBhYi5ocEJnLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICAgIGFiLmhwQmFyLnNldFZpc2libGUodHJ1ZSkuc2V0U2NhbGUocmF0aW8sIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0cmlnZ2VyZWRDb2xsYXBzZSkge1xuICAgICAgdGhpcy5zcGF3bkNhbGxvdXQoYngsIGJ5IC0gNjQsICdBUk1PUiBDT0xMQVBTRSEnLCAnIzljYjRjOScpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZGVzdHJveUFybW9yZWRCbG9ja0F0KGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBhYiA9IHRoaXMuYXJtb3JlZEJsb2Nrc1tpbmRleF07XG4gICAgY29uc3QgY3ggPSBhYi54O1xuICAgIGNvbnN0IGN5ID0gYWIueSAtIGFiLmhlaWdodCAqIDAuNTtcblxuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndGFua19zaGF0dGVyJywgMC41NSwgMC45Nik7XG4gICAgdGhpcy5zcGF3blNjcmFwRGVicmlzKGN4LCBjeSwgMTIsIDMyMCk7XG4gICAgdGhpcy5zcGF3bkJ1cnN0UGFydGljbGVzKGN4LCBjeSwgMTgsIDAsIC0xNDAsIHRydWUpO1xuXG4gICAgYWIuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICBhYi5ocEJnLmRlc3Ryb3koKTtcbiAgICBhYi5ocEJhci5kZXN0cm95KCk7XG4gICAgdGhpcy5hcm1vcmVkQmxvY2tzLnNwbGljZShpbmRleCwgMSk7XG4gIH1cblxuICBwcml2YXRlIGRhbWFnZVNpbmdsZUJhcnJpZXJTZWdtZW50KHNlZzogQmFycmllclNlZ21lbnQsIGRtZzogbnVtYmVyLCBieDogbnVtYmVyLCBieTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgaWR4ID0gdGhpcy5iYXJyaWVyU2VnbWVudHMuaW5kZXhPZihzZWcpO1xuICAgIGlmIChpZHggPT09IC0xIHx8IHNlZy5ocCA8PSAwKSByZXR1cm47XG5cbiAgICBzZWcuaHAgPSBNYXRoLm1heCgwLCBzZWcuaHAgLSBkbWcpO1xuICAgIGlmIChzZWcuaHAgPD0gMCkge1xuICAgICAgY29uc3QgaGFkQWJvdmUgPSB0aGlzLmhhc0NvbGxhcHNpYmxlQWJvdmUoc2VnLngsIHNlZy55IC0gc2VnLmhlaWdodCwgc2VnLndpZHRoLCBzZWcpO1xuICAgICAgdGhpcy5kZXN0cm95QmFycmllclNlZ21lbnRBdChpZHgpO1xuICAgICAgaWYgKGhhZEFib3ZlKSB7XG4gICAgICAgIHRoaXMuc3Bhd25DYWxsb3V0KGJ4LCBieSAtIDY0LCAnUElMTEFSIENPTExBUFNFIScsICcjZmZhZTQyJyk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHJhdGlvID0gUGhhc2VyLk1hdGguQ2xhbXAoc2VnLmhwIC8gc2VnLm1heEhwLCAwLCAxKTtcbiAgICAgIHNlZy5zcHJpdGUuc2V0VGludChyYXRpbyA8IDAuNSA/IDB4OWM4ODc4IDogMHhjOGI4YWEpO1xuICAgICAgc2VnLmhwQmcuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgIHNlZy5ocEJhci5zZXRWaXNpYmxlKHRydWUpLnNldFNjYWxlKHJhdGlvLCAxKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFwcGx5QmFycmllclNlZ21lbnRTcGxhc2hEYW1hZ2UoYng6IG51bWJlciwgYnk6IG51bWJlciwgc2hlbGxUeXBlOiBTaGVsbFR5cGUpOiB2b2lkIHtcbiAgICBjb25zdCB3ZWFwb24gPSBXRUFQT05TW3NoZWxsVHlwZV07XG4gICAgY29uc3QgbWF4UmFuZ2UgPSB3ZWFwb24uY29udGFpbmVyTWF4UmFuZ2U7XG4gICAgY29uc3QgbXVsdCA9IHNoZWxsVHlwZSA9PT0gJ2FjaWQnID8gMC42NSA6IDEuMDtcbiAgICBsZXQgdHJpZ2dlcmVkQ29sbGFwc2UgPSBmYWxzZTtcblxuICAgIGZvciAobGV0IGkgPSB0aGlzLmJhcnJpZXJTZWdtZW50cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3Qgc2VnID0gdGhpcy5iYXJyaWVyU2VnbWVudHNbaV07XG4gICAgICBpZiAoc2VnLmhwIDw9IDApIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBjbGFtcGVkWCA9IFBoYXNlci5NYXRoLkNsYW1wKGJ4LCBzZWcueCAtIHNlZy53aWR0aCAqIDAuNSwgc2VnLnggKyBzZWcud2lkdGggKiAwLjUpO1xuICAgICAgY29uc3QgY2xhbXBlZFkgPSBQaGFzZXIuTWF0aC5DbGFtcChieSwgc2VnLnkgLSBzZWcuaGVpZ2h0LCBzZWcueSk7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChieCAtIGNsYW1wZWRYLCBieSAtIGNsYW1wZWRZKTtcbiAgICAgIGlmIChkaXN0ID4gbWF4UmFuZ2UpIGNvbnRpbnVlO1xuXG4gICAgICBsZXQgYmFzZURtZyA9IDA7XG4gICAgICBpZiAoZGlzdCA8PSAxMikge1xuICAgICAgICBiYXNlRG1nID0gd2VhcG9uLmNvbnRhaW5lckRpcmVjdERtZztcbiAgICAgIH0gZWxzZSBpZiAoZGlzdCA8PSAyOCkge1xuICAgICAgICBiYXNlRG1nID0gd2VhcG9uLmNvbnRhaW5lck5lYXJEbWc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCB0ID0gMSAtIChkaXN0IC0gMjgpIC8gTWF0aC5tYXgoMSwgbWF4UmFuZ2UgLSAyOCk7XG4gICAgICAgIGJhc2VEbWcgPSBNYXRoLm1heCh3ZWFwb24uY29udGFpbmVyRWRnZURtZywgTWF0aC5yb3VuZCh3ZWFwb24uY29udGFpbmVyRWRnZURtZyArIHQgKiAxNCkpO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBkbWcgPSBNYXRoLm1heCg0LCBNYXRoLnJvdW5kKGJhc2VEbWcgKiBtdWx0KSk7XG4gICAgICBzZWcuaHAgPSBNYXRoLm1heCgwLCBzZWcuaHAgLSBkbWcpO1xuICAgICAgaWYgKHNlZy5ocCA8PSAwKSB7XG4gICAgICAgIGlmICh0aGlzLmhhc0NvbGxhcHNpYmxlQWJvdmUoc2VnLngsIHNlZy55IC0gc2VnLmhlaWdodCwgc2VnLndpZHRoLCBzZWcpKSB0cmlnZ2VyZWRDb2xsYXBzZSA9IHRydWU7XG4gICAgICAgIHRoaXMuZGVzdHJveUJhcnJpZXJTZWdtZW50QXQoaSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCByYXRpbyA9IFBoYXNlci5NYXRoLkNsYW1wKHNlZy5ocCAvIHNlZy5tYXhIcCwgMCwgMSk7XG4gICAgICAgIHNlZy5zcHJpdGUuc2V0VGludChyYXRpbyA8IDAuNSA/IDB4OWM4ODc4IDogMHhjOGI4YWEpO1xuICAgICAgICBzZWcuaHBCZy5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgICBzZWcuaHBCYXIuc2V0VmlzaWJsZSh0cnVlKS5zZXRTY2FsZShyYXRpbywgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRyaWdnZXJlZENvbGxhcHNlKSB7XG4gICAgICB0aGlzLnNwYXduQ2FsbG91dChieCwgYnkgLSA2NCwgJ1BJTExBUiBDT0xMQVBTRSEnLCAnI2ZmYWU0MicpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZGVzdHJveUJhcnJpZXJTZWdtZW50QXQoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNlZyA9IHRoaXMuYmFycmllclNlZ21lbnRzW2luZGV4XTtcbiAgICBjb25zdCBjeCA9IHNlZy54O1xuICAgIGNvbnN0IGN5ID0gc2VnLnkgLSBzZWcuaGVpZ2h0ICogMC41O1xuXG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd0YW5rX3NoYXR0ZXInLCAwLjYyLCAwLjkpO1xuICAgIHRoaXMuc3Bhd25TY3JhcERlYnJpcyhjeCwgY3ksIDE0LCAzNDApO1xuICAgIHRoaXMuc3Bhd25CdXJzdFBhcnRpY2xlcyhjeCwgY3ksIDIwLCAwLCAtMTUwLCB0cnVlKTtcblxuICAgIHNlZy5zcHJpdGUuZGVzdHJveSgpO1xuICAgIHNlZy5ocEJnLmRlc3Ryb3koKTtcbiAgICBzZWcuaHBCYXIuZGVzdHJveSgpO1xuICAgIHRoaXMuYmFycmllclNlZ21lbnRzLnNwbGljZShpbmRleCwgMSk7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5U3BsYXNoRGFtYWdlKFxuICAgIHRhbms6IFRhbmtTdGF0ZSxcbiAgICBieDogbnVtYmVyLFxuICAgIGJ5OiBudW1iZXIsXG4gICAgc2hvb3RlcjogJ3BsYXllcicgfCAnZW5lbXknLFxuICAgIHNoZWxsVHlwZTogU2hlbGxUeXBlLFxuICAgIGlzRGlyZWN0SHVsbEhpdDogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgaWYgKHRhbmsuaHAgPD0gMCkgcmV0dXJuO1xuICAgIGNvbnN0IHdlYXBvbiA9IFdFQVBPTlNbc2hlbGxUeXBlXTtcbiAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdCh0YW5rLnggLSBieCwgdGFuay55IC0gMjAgLSBieSk7XG4gICAgaWYgKCFpc0RpcmVjdEh1bGxIaXQgJiYgZGlzdCA+IHdlYXBvbi5zcGxhc2hNYXhSYW5nZSkgcmV0dXJuO1xuXG4gICAgbGV0IGRtZyA9IDA7XG4gICAgbGV0IGRpcmVjdCA9IGlzRGlyZWN0SHVsbEhpdCB8fCBkaXN0IDw9IHdlYXBvbi5kaXJlY3RSYWRpdXM7XG4gICAgaWYgKGRpcmVjdCkge1xuICAgICAgZG1nID0gd2VhcG9uLmRpcmVjdERhbWFnZTtcbiAgICAgIGRpcmVjdCA9IHRydWU7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHQgPSAxIC0gKGRpc3QgLSB3ZWFwb24uZGlyZWN0UmFkaXVzKSAvIE1hdGgubWF4KDEsIHdlYXBvbi5zcGxhc2hNYXhSYW5nZSAtIHdlYXBvbi5kaXJlY3RSYWRpdXMpO1xuICAgICAgZG1nID0gTWF0aC5tYXgod2VhcG9uLm1pblNwbGFzaERhbWFnZSwgTWF0aC5yb3VuZCh3ZWFwb24ubWluU3BsYXNoRGFtYWdlICsgdCAqICh3ZWFwb24ubWF4U3BsYXNoRGFtYWdlIC0gd2VhcG9uLm1pblNwbGFzaERhbWFnZSkpKTtcbiAgICB9XG5cbiAgICB0YW5rLmhwID0gTWF0aC5tYXgoMCwgdGFuay5ocCAtIGRtZyk7XG4gICAgaWYgKHNob290ZXIgPT09ICdwbGF5ZXInICYmIHRhbmsuaWQgPT09ICdlbmVteScpIHtcbiAgICAgIHRoaXMuc3RhdHMucGxheWVyRGFtYWdlRGVhbHQgKz0gZG1nO1xuICAgICAgaWYgKGRpcmVjdCkgdGhpcy5zdGF0cy5wbGF5ZXJEaXJlY3RIaXRzICs9IDE7XG4gICAgfVxuXG4gICAgY29uc3QgbGFiZWwgPVxuICAgICAgc2hlbGxUeXBlID09PSAnYWNpZCdcbiAgICAgICAgPyBkaXJlY3RcbiAgICAgICAgICA/IGBBQ0lEIFNQTEFTSCEgLSR7ZG1nfWBcbiAgICAgICAgICA6IGBBQ0lEIC0ke2RtZ31gXG4gICAgICAgIDogZGlyZWN0ICYmIHNoZWxsVHlwZSA9PT0gJ2FwJ1xuICAgICAgICAgID8gYEFSTU9SIFBJRVJDRUQhIC0ke2RtZ31gXG4gICAgICAgICAgOiBkaXJlY3RcbiAgICAgICAgICAgID8gYERJUkVDVCBISVQhIC0ke2RtZ31gXG4gICAgICAgICAgICA6IGAtJHtkbWd9YDtcbiAgICBjb25zdCBjb2xvciA9XG4gICAgICBzaGVsbFR5cGUgPT09ICdhY2lkJ1xuICAgICAgICA/ICcjN2RmZjRhJ1xuICAgICAgICA6IHNoZWxsVHlwZSA9PT0gJ2FwJyAmJiBkaXJlY3RcbiAgICAgICAgICA/ICcjNThkNWZmJ1xuICAgICAgICAgIDogZGlyZWN0XG4gICAgICAgICAgICA/ICcjZmY3MDQzJ1xuICAgICAgICAgICAgOiAnI2ZmZDE2Nic7XG4gICAgdGhpcy5zcGF3bkNhbGxvdXQodGFuay54LCB0YW5rLnkgLSA3OCwgbGFiZWwsIGNvbG9yKTtcblxuICAgIGlmICh0YW5rLmhwIDw9IDApIHtcbiAgICAgIHRoaXMuc2hhdHRlclRhbmsodGFuayk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzaGF0dGVyVGFuayh0YW5rOiBUYW5rU3RhdGUpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3Rhbmtfc2hhdHRlcicsIDAuOTIpO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDQyMCwgMC4wMTYpO1xuXG4gICAgY29uc3QgYmlnQm9vbSA9IHRoaXMudyh0aGlzLmFkZC5zcHJpdGUodGFuay54LCB0YW5rLnkgLSAyNCwgJ2V4cGxvc2lvbi1hbmltJykuc2V0U2NhbGUoMC42Mikuc2V0RGVwdGgoNDgpKTtcbiAgICBiaWdCb29tLnBsYXkoJ2V4cGxvZGUnKTtcbiAgICBiaWdCb29tLm9uY2UoJ2FuaW1hdGlvbmNvbXBsZXRlJywgKCkgPT4gYmlnQm9vbS5kZXN0cm95KCkpO1xuXG4gICAgdGhpcy5zcGF3blNjcmFwRGVicmlzKHRhbmsueCwgdGFuay55IC0gMTgsIDE4LCA0MjApO1xuICAgIHRoaXMuc3Bhd25CdXJzdFBhcnRpY2xlcyh0YW5rLngsIHRhbmsueSAtIDIwLCAzMiwgMCwgLTE4MCwgdHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIGVuZFByb2plY3RpbGVUdXJuKG5leHRUdXJuOiAncGxheWVyJyB8ICdlbmVteScpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHByIG9mIHRoaXMucHJvamVjdGlsZXMpIHtcbiAgICAgIHByLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMucHJvamVjdGlsZXMgPSBbXTtcbiAgICB0aGlzLnBlbmRpbmdOZXh0VHVybiA9IG5leHRUdXJuO1xuICAgIHRoaXMuc2V0dGxlVGltZXIgPSAwLjY1O1xuICAgIHRoaXMucGhhc2UgPSAnc2V0dGxpbmcnO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyR2FtZU92ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5waGFzZSA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuYXVkaW8uc3RvcEVuZ2luZSgpO1xuICAgIHNldFRvdWNoQ29udHJvbHMoZmFsc2UpO1xuXG4gICAgY29uc3QgcGxheWVyV29uID0gdGhpcy5lbmVteS5ocCA8PSAwICYmIHRoaXMucGxheWVyLmhwID4gMDtcbiAgICB0aGlzLnN0YXRzLndpbm5lciA9IHBsYXllcldvbiA/ICdwbGF5ZXInIDogJ2VuZW15JztcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngocGxheWVyV29uID8gJ3ZpY3RvcnknIDogJ2RlZmVhdCcsIDAuOCk7XG5cbiAgICB2b2lkIGxvYWRTYXZlZFN0YXRzKCkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGNvbnN0IG5leHQgPSB7XG4gICAgICAgIHdpbnM6IHNhdmVkLndpbnMgKyAocGxheWVyV29uID8gMSA6IDApLFxuICAgICAgICBsb3NzZXM6IHNhdmVkLmxvc3NlcyArIChwbGF5ZXJXb24gPyAwIDogMSksXG4gICAgICAgIGJlc3RUdXJuczpcbiAgICAgICAgICBwbGF5ZXJXb24gJiYgKHNhdmVkLmJlc3RUdXJucyA9PT0gbnVsbCB8fCB0aGlzLnR1cm5OdW1iZXIgPCBzYXZlZC5iZXN0VHVybnMpXG4gICAgICAgICAgICA/IHRoaXMudHVybk51bWJlclxuICAgICAgICAgICAgOiBzYXZlZC5iZXN0VHVybnMsXG4gICAgICB9O1xuICAgICAgcmV0dXJuIHNhdmVTdGF0cyhuZXh0KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q29udGFpbmVyVG9wVW5kZXIoeDogbnVtYmVyLCBmb290WTogbnVtYmVyLCBoYWxmVzogbnVtYmVyKTogbnVtYmVyIHwgbnVsbCB7XG4gICAgbGV0IGJlc3RUb3A6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnN1cHBvcnRzKSB7XG4gICAgICBpZiAocy5ocCA8PSAwKSBjb250aW51ZTtcbiAgICAgIGlmIChNYXRoLmFicyh4IC0gcy54KSA8IGhhbGZXICsgcy53aWR0aCAqIDAuNDQpIHtcbiAgICAgICAgY29uc3QgdG9wWSA9IHMueSAtIHMuaGVpZ2h0O1xuICAgICAgICBpZiAodG9wWSA+PSBmb290WSAtIDEyICYmIChiZXN0VG9wID09PSBudWxsIHx8IHRvcFkgPCBiZXN0VG9wKSkge1xuICAgICAgICAgIGJlc3RUb3AgPSB0b3BZO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNvbnRhaW5lcnMpIHtcbiAgICAgIGlmIChjLmhwIDw9IDApIGNvbnRpbnVlO1xuICAgICAgaWYgKE1hdGguYWJzKHggLSBjLngpIDwgaGFsZlcgKyBjLndpZHRoICogMC40NCkge1xuICAgICAgICBjb25zdCB0b3BZID0gYy55IC0gYy5oZWlnaHQ7XG4gICAgICAgIGlmICh0b3BZID49IGZvb3RZIC0gMTIgJiYgKGJlc3RUb3AgPT09IG51bGwgfHwgdG9wWSA8IGJlc3RUb3ApKSB7XG4gICAgICAgICAgYmVzdFRvcCA9IHRvcFk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgZm9yIChjb25zdCBhYiBvZiB0aGlzLmFybW9yZWRCbG9ja3MpIHtcbiAgICAgIGlmIChhYi5ocCA8PSAwKSBjb250aW51ZTtcbiAgICAgIGlmIChNYXRoLmFicyh4IC0gYWIueCkgPCBoYWxmVyArIGFiLndpZHRoICogMC40NCkge1xuICAgICAgICBjb25zdCB0b3BZID0gYWIueSAtIGFiLmhlaWdodDtcbiAgICAgICAgaWYgKHRvcFkgPj0gZm9vdFkgLSAxMiAmJiAoYmVzdFRvcCA9PT0gbnVsbCB8fCB0b3BZIDwgYmVzdFRvcCkpIHtcbiAgICAgICAgICBiZXN0VG9wID0gdG9wWTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICBmb3IgKGNvbnN0IHNlZyBvZiB0aGlzLmJhcnJpZXJTZWdtZW50cykge1xuICAgICAgaWYgKHNlZy5ocCA8PSAwKSBjb250aW51ZTtcbiAgICAgIGlmIChNYXRoLmFicyh4IC0gc2VnLngpIDwgaGFsZlcgKyBzZWcud2lkdGggKiAwLjQ0KSB7XG4gICAgICAgIGNvbnN0IHRvcFkgPSBzZWcueSAtIHNlZy5oZWlnaHQ7XG4gICAgICAgIGlmICh0b3BZID49IGZvb3RZIC0gMTIgJiYgKGJlc3RUb3AgPT09IG51bGwgfHwgdG9wWSA8IGJlc3RUb3ApKSB7XG4gICAgICAgICAgYmVzdFRvcCA9IHRvcFk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGJlc3RUb3A7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUJhcnJpZXJQaHlzaWNzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmJhcnJpZXJTZWdtZW50cy5zb3J0KChhLCBiKSA9PiBiLnkgLSBhLnkpO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmJhcnJpZXJTZWdtZW50cy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3Qgc2VnID0gdGhpcy5iYXJyaWVyU2VnbWVudHNbaV07XG4gICAgICBpZiAoc2VnLmhwIDw9IDApIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCB0ZXJyYWluU3VwID0gdGhpcy50ZXJyYWluLnF1ZXJ5Q29udGFpbmVyR3JvdW5kU3VwcG9ydChzZWcueCwgc2VnLnksIHNlZy53aWR0aCk7XG4gICAgICBsZXQgc3VwcG9ydFkgPSB0ZXJyYWluU3VwLmdyb3VuZFk7XG5cbiAgICAgIGZvciAoY29uc3Qgb3RoZXIgb2YgdGhpcy5iYXJyaWVyU2VnbWVudHMpIHtcbiAgICAgICAgaWYgKG90aGVyID09PSBzZWcgfHwgb3RoZXIuaHAgPD0gMCkgY29udGludWU7XG4gICAgICAgIGlmIChvdGhlci55ID4gc2VnLnkgLSA0ICYmIE1hdGguYWJzKHNlZy54IC0gb3RoZXIueCkgPCAoc2VnLndpZHRoICsgb3RoZXIud2lkdGgpICogMC40NCkge1xuICAgICAgICAgIGNvbnN0IHRvcFkgPSBvdGhlci55IC0gb3RoZXIuaGVpZ2h0O1xuICAgICAgICAgIGlmICh0b3BZID49IHNlZy55IC0gMTIgJiYgdG9wWSA8IHN1cHBvcnRZKSB7XG4gICAgICAgICAgICBzdXBwb3J0WSA9IHRvcFk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHN1cHBvcnRlZCA9IHN1cHBvcnRZIDw9IHNlZy55ICsgMy41O1xuICAgICAgaWYgKHN1cHBvcnRlZCAmJiBzZWcudnkgPj0gMCkge1xuICAgICAgICBpZiAoIXNlZy5ncm91bmRlZCkge1xuICAgICAgICAgIGNvbnN0IGZhbGxEaXN0ID0gc2VnLnkgLSBzZWcuZmFsbFN0YXJ0WTtcbiAgICAgICAgICBzZWcuZ3JvdW5kZWQgPSB0cnVlO1xuICAgICAgICAgIHNlZy52eSA9IDA7XG4gICAgICAgICAgc2VnLnkgPSBzdXBwb3J0WTtcbiAgICAgICAgICBpZiAoZmFsbERpc3QgPiAyMCkge1xuICAgICAgICAgICAgdGhpcy5oYW5kbGVIZWF2eUJsb2NrU2xhbShzZWcsIGZhbGxEaXN0LCAwLjIyLCAyMik7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNlZy55ID0gc3VwcG9ydFk7XG4gICAgICAgICAgc2VnLnZ5ID0gMDtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgaWYgKHNlZy5ncm91bmRlZCkge1xuICAgICAgICAgIHNlZy5ncm91bmRlZCA9IGZhbHNlO1xuICAgICAgICAgIHNlZy5mYWxsU3RhcnRZID0gc2VnLnk7XG4gICAgICAgIH1cbiAgICAgICAgc2VnLnZ5ICs9IEdSQVZJVFkgKiBkdDtcbiAgICAgICAgc2VnLnkgKz0gc2VnLnZ5ICogZHQ7XG4gICAgICAgIGlmIChzZWcueSA+PSBzdXBwb3J0WSAmJiBzZWcudnkgPiAwKSB7XG4gICAgICAgICAgc2VnLnkgPSBzdXBwb3J0WTtcbiAgICAgICAgICBjb25zdCBmYWxsRGlzdCA9IHNlZy55IC0gc2VnLmZhbGxTdGFydFk7XG4gICAgICAgICAgc2VnLmdyb3VuZGVkID0gdHJ1ZTtcbiAgICAgICAgICBzZWcudnkgPSAwO1xuICAgICAgICAgIGlmIChmYWxsRGlzdCA+IDIwKSB7XG4gICAgICAgICAgICB0aGlzLmhhbmRsZUhlYXZ5QmxvY2tTbGFtKHNlZywgZmFsbERpc3QsIDAuMjIsIDIyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHNlZy55ID4gQkVEUk9DS19ZKSB7XG4gICAgICAgICAgc2VnLnkgPSBCRURST0NLX1k7XG4gICAgICAgICAgc2VnLmdyb3VuZGVkID0gdHJ1ZTtcbiAgICAgICAgICBzZWcudnkgPSAwO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChzZWcuaHAgPiAwKSB7XG4gICAgICAgIHNlZy5zcHJpdGUuc2V0UG9zaXRpb24oc2VnLngsIHNlZy55KTtcbiAgICAgICAgY29uc3QgYmFyWSA9IHNlZy55IC0gc2VnLmhlaWdodCAtIDg7XG4gICAgICAgIHNlZy5ocEJnLnNldFBvc2l0aW9uKHNlZy54LCBiYXJZKTtcbiAgICAgICAgc2VnLmhwQmFyLnNldFBvc2l0aW9uKHNlZy54IC0gMjcsIGJhclkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLmJhcnJpZXJTZWdtZW50cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgaWYgKHRoaXMuYmFycmllclNlZ21lbnRzW2ldLmhwIDw9IDApIHtcbiAgICAgICAgdGhpcy5kZXN0cm95QmFycmllclNlZ21lbnRBdChpKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUNvbGxhcHNpYmxlUHJvcHNQaHlzaWNzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0eXBlIFByb3BJdGVtID1cbiAgICAgIHwgeyBraW5kOiAnc3VwcG9ydCc7IG9iajogU3VwcG9ydEJsb2NrIH1cbiAgICAgIHwgeyBraW5kOiAnY29udGFpbmVyJzsgb2JqOiBDb250YWluZXJCbG9jayB9XG4gICAgICB8IHsga2luZDogJ2FybW9yZWQnOyBvYmo6IEFybW9yZWRCbG9ja0VudGl0eSB9O1xuXG4gICAgY29uc3QgaXRlbXM6IFByb3BJdGVtW10gPSBbXTtcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zdXBwb3J0cykge1xuICAgICAgaWYgKHMuaHAgPiAwKSBpdGVtcy5wdXNoKHsga2luZDogJ3N1cHBvcnQnLCBvYmo6IHMgfSk7XG4gICAgfVxuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNvbnRhaW5lcnMpIHtcbiAgICAgIGlmIChjLmhwID4gMCkgaXRlbXMucHVzaCh7IGtpbmQ6ICdjb250YWluZXInLCBvYmo6IGMgfSk7XG4gICAgfVxuICAgIGZvciAoY29uc3QgYWIgb2YgdGhpcy5hcm1vcmVkQmxvY2tzKSB7XG4gICAgICBpZiAoYWIuaHAgPiAwKSBpdGVtcy5wdXNoKHsga2luZDogJ2FybW9yZWQnLCBvYmo6IGFiIH0pO1xuICAgIH1cblxuICAgIC8vIFByb2Nlc3MgbG93ZXN0LXRvLWhpZ2hlc3QgYWNyb3NzIGFsbCBjb2xsYXBzaWJsZSB0eXBlcyBzbyBtdWx0aS10eXBlIHN0YWNrcyBzZXR0bGUgaW4gMSBwYXNzXG4gICAgaXRlbXMuc29ydCgoYSwgYikgPT4gYi5vYmoueSAtIGEub2JqLnkpO1xuXG4gICAgZm9yIChjb25zdCBpdGVtIG9mIGl0ZW1zKSB7XG4gICAgICBjb25zdCBvYmogPSBpdGVtLm9iajtcbiAgICAgIGlmIChvYmouaHAgPD0gMCkgY29udGludWU7XG5cbiAgICAgIGNvbnN0IHRlcnJhaW5TdXAgPSB0aGlzLnRlcnJhaW4ucXVlcnlDb250YWluZXJHcm91bmRTdXBwb3J0KG9iai54LCBvYmoueSwgb2JqLndpZHRoKTtcbiAgICAgIGxldCBzdXBwb3J0WSA9IHRlcnJhaW5TdXAuZ3JvdW5kWTtcblxuICAgICAgZm9yIChjb25zdCBzZWcgb2YgdGhpcy5iYXJyaWVyU2VnbWVudHMpIHtcbiAgICAgICAgaWYgKHNlZy5ocCA8PSAwKSBjb250aW51ZTtcbiAgICAgICAgaWYgKHNlZy55ID4gb2JqLnkgLSA0ICYmIE1hdGguYWJzKG9iai54IC0gc2VnLngpIDwgKG9iai53aWR0aCArIHNlZy53aWR0aCkgKiAwLjQ0KSB7XG4gICAgICAgICAgY29uc3QgdG9wWSA9IHNlZy55IC0gc2VnLmhlaWdodDtcbiAgICAgICAgICBpZiAodG9wWSA+PSBvYmoueSAtIDEyICYmIHRvcFkgPCBzdXBwb3J0WSkge1xuICAgICAgICAgICAgc3VwcG9ydFkgPSB0b3BZO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgZm9yIChjb25zdCBzdXAgb2YgdGhpcy5zdXBwb3J0cykge1xuICAgICAgICBpZiAoc3VwID09PSBvYmogfHwgc3VwLmhwIDw9IDApIGNvbnRpbnVlO1xuICAgICAgICBpZiAoc3VwLnkgPiBvYmoueSAtIDQgJiYgTWF0aC5hYnMob2JqLnggLSBzdXAueCkgPCAob2JqLndpZHRoICsgc3VwLndpZHRoKSAqIDAuNDQpIHtcbiAgICAgICAgICBjb25zdCB0b3BZID0gc3VwLnkgLSBzdXAuaGVpZ2h0O1xuICAgICAgICAgIGlmICh0b3BZID49IG9iai55IC0gMTIgJiYgdG9wWSA8IHN1cHBvcnRZKSB7XG4gICAgICAgICAgICBzdXBwb3J0WSA9IHRvcFk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgICBmb3IgKGNvbnN0IGNvbnQgb2YgdGhpcy5jb250YWluZXJzKSB7XG4gICAgICAgIGlmIChjb250ID09PSBvYmogfHwgY29udC5ocCA8PSAwKSBjb250aW51ZTtcbiAgICAgICAgaWYgKGNvbnQueSA+IG9iai55IC0gNCAmJiBNYXRoLmFicyhvYmoueCAtIGNvbnQueCkgPCAob2JqLndpZHRoICsgY29udC53aWR0aCkgKiAwLjQ0KSB7XG4gICAgICAgICAgY29uc3QgdG9wWSA9IGNvbnQueSAtIGNvbnQuaGVpZ2h0O1xuICAgICAgICAgIGlmICh0b3BZID49IG9iai55IC0gMTIgJiYgdG9wWSA8IHN1cHBvcnRZKSB7XG4gICAgICAgICAgICBzdXBwb3J0WSA9IHRvcFk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgICBmb3IgKGNvbnN0IGFiIG9mIHRoaXMuYXJtb3JlZEJsb2Nrcykge1xuICAgICAgICBpZiAoYWIgPT09IG9iaiB8fCBhYi5ocCA8PSAwKSBjb250aW51ZTtcbiAgICAgICAgaWYgKGFiLnkgPiBvYmoueSAtIDQgJiYgTWF0aC5hYnMob2JqLnggLSBhYi54KSA8IChvYmoud2lkdGggKyBhYi53aWR0aCkgKiAwLjQ0KSB7XG4gICAgICAgICAgY29uc3QgdG9wWSA9IGFiLnkgLSBhYi5oZWlnaHQ7XG4gICAgICAgICAgaWYgKHRvcFkgPj0gb2JqLnkgLSAxMiAmJiB0b3BZIDwgc3VwcG9ydFkpIHtcbiAgICAgICAgICAgIHN1cHBvcnRZID0gdG9wWTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgY29uc3Qgc3VwcG9ydGVkID0gc3VwcG9ydFkgPD0gb2JqLnkgKyAzLjU7XG4gICAgICBpZiAoc3VwcG9ydGVkICYmIG9iai52eSA+PSAwKSB7XG4gICAgICAgIGlmICghb2JqLmdyb3VuZGVkKSB7XG4gICAgICAgICAgY29uc3QgZmFsbERpc3QgPSBvYmoueSAtIG9iai5mYWxsU3RhcnRZO1xuICAgICAgICAgIG9iai5ncm91bmRlZCA9IHRydWU7XG4gICAgICAgICAgb2JqLnZ5ID0gMDtcbiAgICAgICAgICBvYmoueSA9IHN1cHBvcnRZO1xuICAgICAgICAgIGlmIChpdGVtLmtpbmQgPT09ICdjb250YWluZXInKSB7XG4gICAgICAgICAgICBpdGVtLm9iai50aWx0QW5nbGUgPSAwO1xuICAgICAgICAgICAgaWYgKGZhbGxEaXN0ID4gMTYpIHRoaXMuaGFuZGxlQ29udGFpbmVyU2xhbShpdGVtLm9iaiwgZmFsbERpc3QpO1xuICAgICAgICAgIH0gZWxzZSBpZiAoaXRlbS5raW5kID09PSAnYXJtb3JlZCcpIHtcbiAgICAgICAgICAgIGlmIChmYWxsRGlzdCA+IDIwKSB0aGlzLmhhbmRsZUhlYXZ5QmxvY2tTbGFtKGl0ZW0ub2JqLCBmYWxsRGlzdCwgMC4xOCwgMjIpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBpZiAoZmFsbERpc3QgPiAyMCkgdGhpcy5oYW5kbGVIZWF2eUJsb2NrU2xhbShpdGVtLm9iaiwgZmFsbERpc3QsIDAuNDUsIDE0KTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgb2JqLnkgPSBzdXBwb3J0WTtcbiAgICAgICAgICBvYmoudnkgPSAwO1xuICAgICAgICAgIGlmIChpdGVtLmtpbmQgPT09ICdjb250YWluZXInKSB7XG4gICAgICAgICAgICBpdGVtLm9iai50aWx0QW5nbGUgPSBQaGFzZXIuTWF0aC5MaW5lYXIoaXRlbS5vYmoudGlsdEFuZ2xlLCAwLCBNYXRoLm1pbigxLCBkdCAqIDE0KSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBpZiAob2JqLmdyb3VuZGVkKSB7XG4gICAgICAgICAgb2JqLmdyb3VuZGVkID0gZmFsc2U7XG4gICAgICAgICAgb2JqLmZhbGxTdGFydFkgPSBvYmoueTtcbiAgICAgICAgfVxuICAgICAgICBvYmoudnkgKz0gR1JBVklUWSAqIGR0O1xuICAgICAgICBvYmoueSArPSBvYmoudnkgKiBkdDtcbiAgICAgICAgaWYgKGl0ZW0ua2luZCA9PT0gJ2NvbnRhaW5lcicpIHtcbiAgICAgICAgICBjb25zdCB0YXJnZXRUaWx0ID0gKGl0ZW0ub2JqLmlkICUgMiA9PT0gMCA/IDEgOiAtMSkgKiAwLjA1O1xuICAgICAgICAgIGl0ZW0ub2JqLnRpbHRBbmdsZSA9IFBoYXNlci5NYXRoLkxpbmVhcihpdGVtLm9iai50aWx0QW5nbGUsIHRhcmdldFRpbHQsIE1hdGgubWluKDEsIGR0ICogNSkpO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKG9iai55ID49IHN1cHBvcnRZICYmIG9iai52eSA+IDApIHtcbiAgICAgICAgICBvYmoueSA9IHN1cHBvcnRZO1xuICAgICAgICAgIGNvbnN0IGZhbGxEaXN0ID0gb2JqLnkgLSBvYmouZmFsbFN0YXJ0WTtcbiAgICAgICAgICBvYmouZ3JvdW5kZWQgPSB0cnVlO1xuICAgICAgICAgIG9iai52eSA9IDA7XG4gICAgICAgICAgaWYgKGl0ZW0ua2luZCA9PT0gJ2NvbnRhaW5lcicpIHtcbiAgICAgICAgICAgIGl0ZW0ub2JqLnRpbHRBbmdsZSA9IDA7XG4gICAgICAgICAgICBpZiAoZmFsbERpc3QgPiAxNikgdGhpcy5oYW5kbGVDb250YWluZXJTbGFtKGl0ZW0ub2JqLCBmYWxsRGlzdCk7XG4gICAgICAgICAgfSBlbHNlIGlmIChpdGVtLmtpbmQgPT09ICdhcm1vcmVkJykge1xuICAgICAgICAgICAgaWYgKGZhbGxEaXN0ID4gMjApIHRoaXMuaGFuZGxlSGVhdnlCbG9ja1NsYW0oaXRlbS5vYmosIGZhbGxEaXN0LCAwLjE4LCAyMik7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGlmIChmYWxsRGlzdCA+IDIwKSB0aGlzLmhhbmRsZUhlYXZ5QmxvY2tTbGFtKGl0ZW0ub2JqLCBmYWxsRGlzdCwgMC40NSwgMTQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAob2JqLnkgPiBCRURST0NLX1kpIHtcbiAgICAgICAgICBvYmoueSA9IEJFRFJPQ0tfWTtcbiAgICAgICAgICBvYmouZ3JvdW5kZWQgPSB0cnVlO1xuICAgICAgICAgIG9iai52eSA9IDA7XG4gICAgICAgICAgaWYgKGl0ZW0ua2luZCA9PT0gJ2NvbnRhaW5lcicpIGl0ZW0ub2JqLnRpbHRBbmdsZSA9IDA7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKG9iai5ocCA+IDApIHtcbiAgICAgICAgaWYgKGl0ZW0ua2luZCA9PT0gJ2NvbnRhaW5lcicpIHtcbiAgICAgICAgICBpdGVtLm9iai5zcHJpdGUuc2V0UG9zaXRpb24ob2JqLngsIG9iai55KS5zZXRSb3RhdGlvbihpdGVtLm9iai50aWx0QW5nbGUpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIG9iai5zcHJpdGUuc2V0UG9zaXRpb24ob2JqLngsIG9iai55KTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBiYXJZID0gb2JqLnkgLSBvYmouaGVpZ2h0IC0gODtcbiAgICAgICAgb2JqLmhwQmcuc2V0UG9zaXRpb24ob2JqLngsIGJhclkpO1xuICAgICAgICBvYmouaHBCYXIuc2V0UG9zaXRpb24ob2JqLnggLSAyNSwgYmFyWSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3VwcG9ydHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGlmICh0aGlzLnN1cHBvcnRzW2ldLmhwIDw9IDApIHRoaXMuZGVzdHJveVN1cHBvcnRBdChpKTtcbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuY29udGFpbmVycy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgaWYgKHRoaXMuY29udGFpbmVyc1tpXS5ocCA8PSAwKSB0aGlzLmRlc3Ryb3lDb250YWluZXJBdChpKTtcbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYXJtb3JlZEJsb2Nrcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgaWYgKHRoaXMuYXJtb3JlZEJsb2Nrc1tpXS5ocCA8PSAwKSB0aGlzLmRlc3Ryb3lBcm1vcmVkQmxvY2tBdChpKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUhlYXZ5QmxvY2tTbGFtKFxuICAgIGJsazogeyB4OiBudW1iZXI7IHk6IG51bWJlcjsgd2lkdGg6IG51bWJlcjsgaHA6IG51bWJlcjsgbWF4SHA6IG51bWJlcjsgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7IGhwQmc6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7IGhwQmFyOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlIH0sXG4gICAgZmFsbERpc3Q6IG51bWJlcixcbiAgICBkbWdGYWN0b3I6IG51bWJlcixcbiAgICBjcnVzaERtZzogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3RhbmtfbGFuZCcsIDAuNjgsIDAuNzIpO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDExMCwgMC4wMDQ1KTtcbiAgICB0aGlzLnNwYXduQnVyc3RQYXJ0aWNsZXMoYmxrLngsIGJsay55LCAxMiwgMCwgLTU1LCB0cnVlKTtcblxuICAgIGlmIChmYWxsRGlzdCA+IDI0KSB7XG4gICAgICBjb25zdCBzbGFtRG1nID0gTWF0aC5taW4oMzAsIE1hdGgucm91bmQoZmFsbERpc3QgKiBkbWdGYWN0b3IpKTtcbiAgICAgIGJsay5ocCA9IE1hdGgubWF4KDAsIGJsay5ocCAtIHNsYW1EbWcpO1xuICAgICAgaWYgKGJsay5ocCA+IDApIHtcbiAgICAgICAgY29uc3QgcmF0aW8gPSBQaGFzZXIuTWF0aC5DbGFtcChibGsuaHAgLyBibGsubWF4SHAsIDAsIDEpO1xuICAgICAgICBibGsuc3ByaXRlLnNldFRpbnQocmF0aW8gPCAwLjUgPyAweDljODg3OCA6IDB4YzhiOGFhKTtcbiAgICAgICAgYmxrLmhwQmcuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgICAgYmxrLmhwQmFyLnNldFZpc2libGUodHJ1ZSkuc2V0U2NhbGUocmF0aW8sIDEpO1xuICAgICAgfVxuXG4gICAgICBmb3IgKGNvbnN0IHRhbmsgb2YgW3RoaXMucGxheWVyLCB0aGlzLmVuZW15XSkge1xuICAgICAgICBpZiAoXG4gICAgICAgICAgdGFuay5ocCA+IDAgJiZcbiAgICAgICAgICBNYXRoLmFicyh0YW5rLnggLSBibGsueCkgPCBibGsud2lkdGggKiAwLjUgKyAyNCAmJlxuICAgICAgICAgIE1hdGguYWJzKHRhbmsueSAtIGJsay55KSA8IDQyXG4gICAgICAgICkge1xuICAgICAgICAgIHRhbmsuaHAgPSBNYXRoLm1heCgwLCB0YW5rLmhwIC0gY3J1c2hEbWcpO1xuICAgICAgICAgIHRoaXMuc3Bhd25DYWxsb3V0KHRhbmsueCwgdGFuay55IC0gNzgsIGBDUlVTSEVEISAtJHtjcnVzaERtZ31gLCAnI2ZmNzA0MycpO1xuICAgICAgICAgIGlmICh0YW5rLmhwIDw9IDApIHtcbiAgICAgICAgICAgIHRoaXMuc2hhdHRlclRhbmsodGFuayk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVDb250YWluZXJTbGFtKGM6IENvbnRhaW5lckJsb2NrLCBmYWxsRGlzdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd0YW5rX2xhbmQnLCAwLjY1LCAwLjc4KTtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSg5NSwgMC4wMDM4KTtcbiAgICB0aGlzLnNwYXduQnVyc3RQYXJ0aWNsZXMoYy54LCBjLnksIDEyLCAwLCAtNTUsIHRydWUpO1xuXG4gICAgaWYgKGZhbGxEaXN0ID4gMjYpIHtcbiAgICAgIGNvbnN0IHNsYW1EbWcgPSBNYXRoLm1pbigzNCwgTWF0aC5yb3VuZChmYWxsRGlzdCAqIDAuMjQpKTtcbiAgICAgIGMuaHAgPSBNYXRoLm1heCgwLCBjLmhwIC0gc2xhbURtZyk7XG4gICAgICBpZiAoYy5ocCA+IDApIHtcbiAgICAgICAgY29uc3QgcmF0aW8gPSBQaGFzZXIuTWF0aC5DbGFtcChjLmhwIC8gYy5tYXhIcCwgMCwgMSk7XG4gICAgICAgIGMuc3ByaXRlLnNldFRpbnQocmF0aW8gPCAwLjUgPyAweDljODg3OCA6IDB4YzhiOGFhKTtcbiAgICAgICAgYy5ocEJnLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICAgIGMuaHBCYXIuc2V0VmlzaWJsZSh0cnVlKS5zZXRTY2FsZShyYXRpbywgMSk7XG4gICAgICB9XG5cbiAgICAgIC8vIENydXNoIGFueSB0YW5rIGNhdWdodCBkaXJlY3RseSB1bmRlcm5lYXRoIHRoZSBmYWxsaW5nIGNvbnRhaW5lclxuICAgICAgZm9yIChjb25zdCB0YW5rIG9mIFt0aGlzLnBsYXllciwgdGhpcy5lbmVteV0pIHtcbiAgICAgICAgaWYgKFxuICAgICAgICAgIHRhbmsuaHAgPiAwICYmXG4gICAgICAgICAgTWF0aC5hYnModGFuay54IC0gYy54KSA8IGMud2lkdGggKiAwLjUgKyAyNCAmJlxuICAgICAgICAgIE1hdGguYWJzKHRhbmsueSAtIGMueSkgPCAzOFxuICAgICAgICApIHtcbiAgICAgICAgICBjb25zdCBjcnVzaERtZyA9IDE4O1xuICAgICAgICAgIHRhbmsuaHAgPSBNYXRoLm1heCgwLCB0YW5rLmhwIC0gY3J1c2hEbWcpO1xuICAgICAgICAgIHRoaXMuc3Bhd25DYWxsb3V0KHRhbmsueCwgdGFuay55IC0gNzgsIGBDUlVTSEVEISAtJHtjcnVzaERtZ31gLCAnI2ZmNzA0MycpO1xuICAgICAgICAgIGlmICh0YW5rLmhwIDw9IDApIHtcbiAgICAgICAgICAgIHRoaXMuc2hhdHRlclRhbmsodGFuayk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVBbWJpZW50V2luZFZmeChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYWJzVyA9IE1hdGguYWJzKHRoaXMud2luZEFjY2VsKTtcbiAgICBpZiAoYWJzVyA8IDQgfHwgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgY29uc3Qgc3RyZW5ndGgwMSA9IFBoYXNlci5NYXRoLkNsYW1wKGFic1cgLyBXSU5EX0FDQ0VMX01BWCwgMC4xMiwgMSk7XG4gICAgY29uc3QgY2FtID0gdGhpcy5jYW1lcmFzLm1haW47XG4gICAgY29uc3Qgdmlld0xlZnQgPSBjYW0ud29ybGRWaWV3Lng7XG4gICAgY29uc3Qgdmlld1RvcCA9IGNhbS53b3JsZFZpZXcueTtcbiAgICBjb25zdCB2aWV3VyA9IGNhbS53b3JsZFZpZXcud2lkdGggfHwgMTI4MDtcbiAgICBjb25zdCB2aWV3SCA9IGNhbS53b3JsZFZpZXcuaGVpZ2h0IHx8IDcyMDtcbiAgICBjb25zdCBkaXIgPSB0aGlzLndpbmRBY2NlbCA+IDAgPyAxIDogLTE7XG5cbiAgICAvLyBWaXZpZCBhaXJib3JuZSB3aW5kIHN0cmVha3MgYWNyb3NzIHRoZSBza3lcbiAgICBjb25zdCBzdHJlYWtJbnRlcnZhbCA9IFBoYXNlci5NYXRoLkNsYW1wKDAuMTUgLSBzdHJlbmd0aDAxICogMC4xMDUsIDAuMDQsIDAuMTUpO1xuICAgIHRoaXMud2luZFN0cmVha1RpbWVyICs9IGR0O1xuICAgIGlmICh0aGlzLndpbmRTdHJlYWtUaW1lciA+PSBzdHJlYWtJbnRlcnZhbCkge1xuICAgICAgdGhpcy53aW5kU3RyZWFrVGltZXIgPSAwO1xuICAgICAgY29uc3Qgc3RhcnRYID1cbiAgICAgICAgZGlyID4gMFxuICAgICAgICAgID8gdmlld0xlZnQgLSA0MCArIE1hdGgucmFuZG9tKCkgKiB2aWV3VyAqIDAuNzJcbiAgICAgICAgICA6IHZpZXdMZWZ0ICsgdmlld1cgKiAwLjI4ICsgTWF0aC5yYW5kb20oKSAqICh2aWV3VyAqIDAuNzIgKyA0MCk7XG4gICAgICBjb25zdCBzdGFydFkgPSB2aWV3VG9wICsgMzUgKyBNYXRoLnJhbmRvbSgpICogTWF0aC5tYXgoMjIwLCB2aWV3SCAqIDAuNzIpO1xuICAgICAgY29uc3Qgc3BlZWRYID0gdGhpcy53aW5kQWNjZWwgKiAzLjYgKyBkaXIgKiAoOTAgKyBzdHJlbmd0aDAxICogOTApO1xuICAgICAgY29uc3Qgc3BlZWRZID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjA7XG4gICAgICBjb25zdCBzeCA9IDAuNzUgKyBzdHJlbmd0aDAxICogMS4xNTtcbiAgICAgIGNvbnN0IHN5ID0gMC43ICsgc3RyZW5ndGgwMSAqIDAuMzU7XG5cbiAgICAgIHRoaXMuc3Bhd25QYXJ0aWNsZShcbiAgICAgICAgJ3dpbmQtc3RyZWFrJyxcbiAgICAgICAgc3RhcnRYLFxuICAgICAgICBzdGFydFksXG4gICAgICAgIHNwZWVkWCxcbiAgICAgICAgc3BlZWRZLFxuICAgICAgICAwLjU1ICsgTWF0aC5yYW5kb20oKSAqIDAuNDUsXG4gICAgICAgIHN4LFxuICAgICAgICBzeCAqIDAuOCxcbiAgICAgICAgMCxcbiAgICAgICAgMHhmZmYyZDksXG4gICAgICAgIHtcbiAgICAgICAgICBzdGFydFNjYWxlWTogc3ksXG4gICAgICAgICAgZW5kU2NhbGVZOiBzeSAqIDAuNjUsXG4gICAgICAgICAgc3RhcnRBbHBoYTogMC40OCArIHN0cmVuZ3RoMDEgKiAwLjM0LFxuICAgICAgICAgIHJvdGF0aW9uOiBNYXRoLmF0YW4yKHNwZWVkWSwgc3BlZWRYKSxcbiAgICAgICAgfSxcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gQ3Jpc3AgZmxvYXRpbmcgZHVzdCBtb3RlcyBjYXJyaWVkIGJ5IHRoZSB3aW5kXG4gICAgY29uc3QgZHVzdEludGVydmFsID0gUGhhc2VyLk1hdGguQ2xhbXAoMC4xOCAtIHN0cmVuZ3RoMDEgKiAwLjEyLCAwLjA1NSwgMC4xOCk7XG4gICAgdGhpcy5kdXN0VGltZXIgKz0gZHQ7XG4gICAgaWYgKHRoaXMuZHVzdFRpbWVyID49IGR1c3RJbnRlcnZhbCkge1xuICAgICAgdGhpcy5kdXN0VGltZXIgPSAwO1xuICAgICAgY29uc3Qgc3RhcnRYID0gZGlyID4gMCA/IHZpZXdMZWZ0ICsgTWF0aC5yYW5kb20oKSAqIHZpZXdXICogMC42NSA6IHZpZXdMZWZ0ICsgdmlld1cgKiAoMC4zNSArIE1hdGgucmFuZG9tKCkgKiAwLjY1KTtcbiAgICAgIGNvbnN0IHN0YXJ0WSA9IHZpZXdUb3AgKyA0NSArIE1hdGgucmFuZG9tKCkgKiBNYXRoLm1heCgyMjAsIHZpZXdIIC0gMTUwKTtcbiAgICAgIGNvbnN0IHNwZWVkWCA9IHRoaXMud2luZEFjY2VsICogMi45ICsgZGlyICogKDU1ICsgc3RyZW5ndGgwMSAqIDQ1KTtcbiAgICAgIGNvbnN0IHNjID0gMC42NSArIE1hdGgucmFuZG9tKCkgKiAwLjU7XG5cbiAgICAgIHRoaXMuc3Bhd25QYXJ0aWNsZShcbiAgICAgICAgJ2R1c3QtbW90ZScsXG4gICAgICAgIHN0YXJ0WCxcbiAgICAgICAgc3RhcnRZLFxuICAgICAgICBzcGVlZFgsXG4gICAgICAgIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIyLFxuICAgICAgICAwLjk1ICsgTWF0aC5yYW5kb20oKSAqIDAuNyxcbiAgICAgICAgc2MsXG4gICAgICAgIHNjICogMC41NSxcbiAgICAgICAgMCxcbiAgICAgICAgMHhmYWU5Y2QsXG4gICAgICAgIHsgc3RhcnRBbHBoYTogMC42MiArIHN0cmVuZ3RoMDEgKiAwLjI4IH0sXG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVGFua1BoeXNpY3ModGFuazogVGFua1N0YXRlLCBkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRhbmsuaHAgPD0gMCkgcmV0dXJuO1xuXG4gICAgY29uc3Qgc3VwcG9ydCA9IHRoaXMudGVycmFpbi5xdWVyeVN1cHBvcnQodGFuay54LCB0YW5rLnksIDQ0LCAzOCk7XG4gICAgY29uc3QgY1RvcCA9IHRoaXMuZ2V0Q29udGFpbmVyVG9wVW5kZXIodGFuay54LCB0YW5rLnksIDM0KTtcbiAgICBjb25zdCBncm91bmRZID0gY1RvcCAhPT0gbnVsbCAmJiBjVG9wIDwgc3VwcG9ydC5ncm91bmRZID8gY1RvcCA6IHN1cHBvcnQuZ3JvdW5kWTtcbiAgICBjb25zdCBzbG9wZUFuZ2xlID0gY1RvcCAhPT0gbnVsbCAmJiBjVG9wIDwgc3VwcG9ydC5ncm91bmRZID8gMCA6IHN1cHBvcnQuc2xvcGVBbmdsZTtcbiAgICBjb25zdCBzdXBwb3J0ZWQgPSBncm91bmRZIDw9IHRhbmsueSArIDQuMDtcblxuICAgIGlmIChzdXBwb3J0ZWQgJiYgdGFuay52eSA+PSAwKSB7XG4gICAgICBpZiAoIXRhbmsuZ3JvdW5kZWQpIHtcbiAgICAgICAgY29uc3QgZmFsbERpc3QgPSB0YW5rLnkgLSB0YW5rLmZhbGxTdGFydFk7XG4gICAgICAgIHRhbmsuZ3JvdW5kZWQgPSB0cnVlO1xuICAgICAgICB0YW5rLnZ5ID0gMDtcbiAgICAgICAgaWYgKGZhbGxEaXN0ID4gMjYpIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3RhbmtfbGFuZCcsIDAuNzIpO1xuICAgICAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDEwMCwgMC4wMDMpO1xuICAgICAgICAgIHRoaXMuc3Bhd25CdXJzdFBhcnRpY2xlcyh0YW5rLngsIHRhbmsueSwgMTAsIDAsIC02MCwgZmFsc2UpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0YW5rLnkgPSBncm91bmRZO1xuICAgICAgdGFuay5zbG9wZUFuZ2xlID0gUGhhc2VyLk1hdGguTGluZWFyKHRhbmsuc2xvcGVBbmdsZSwgc2xvcGVBbmdsZSwgTWF0aC5taW4oMSwgZHQgKiAxNCkpO1xuICAgIH0gZWxzZSB7XG4gICAgICBpZiAodGFuay5ncm91bmRlZCkge1xuICAgICAgICB0YW5rLmdyb3VuZGVkID0gZmFsc2U7XG4gICAgICAgIHRhbmsuZmFsbFN0YXJ0WSA9IHRhbmsueTtcbiAgICAgIH1cbiAgICAgIHRhbmsudnkgKz0gR1JBVklUWSAqIGR0O1xuICAgICAgdGFuay55ICs9IHRhbmsudnkgKiBkdDtcbiAgICAgIHRhbmsuc2xvcGVBbmdsZSA9IFBoYXNlci5NYXRoLkxpbmVhcih0YW5rLnNsb3BlQW5nbGUsIDAsIE1hdGgubWluKDEsIGR0ICogNSkpO1xuXG4gICAgICBjb25zdCBsYW5kID0gdGhpcy50ZXJyYWluLnF1ZXJ5U3VwcG9ydCh0YW5rLngsIHRhbmsueSwgNDQsIDQpO1xuICAgICAgY29uc3QgbGFuZENUb3AgPSB0aGlzLmdldENvbnRhaW5lclRvcFVuZGVyKHRhbmsueCwgdGFuay55LCAzNCk7XG4gICAgICBjb25zdCBsYW5kWSA9IGxhbmRDVG9wICE9PSBudWxsICYmIGxhbmRDVG9wIDwgbGFuZC5ncm91bmRZID8gbGFuZENUb3AgOiBsYW5kLmdyb3VuZFk7XG4gICAgICBpZiAobGFuZFkgPD0gdGFuay55ICsgMy41ICYmIHRhbmsudnkgPiAwKSB7XG4gICAgICAgIHRhbmsueSA9IGxhbmRZO1xuICAgICAgICBjb25zdCBmYWxsRGlzdCA9IHRhbmsueSAtIHRhbmsuZmFsbFN0YXJ0WTtcbiAgICAgICAgdGFuay5ncm91bmRlZCA9IHRydWU7XG4gICAgICAgIHRhbmsudnkgPSAwO1xuICAgICAgICBpZiAoZmFsbERpc3QgPiAyNikge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndGFua19sYW5kJywgMC43Mik7XG4gICAgICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTAwLCAwLjAwMyk7XG4gICAgICAgICAgdGhpcy5zcGF3bkJ1cnN0UGFydGljbGVzKHRhbmsueCwgdGFuay55LCAxMCwgMCwgLTYwLCBmYWxzZSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmICh0YW5rLnkgPiBCRURST0NLX1kpIHtcbiAgICAgICAgdGFuay55ID0gQkVEUk9DS19ZO1xuICAgICAgICB0YW5rLmdyb3VuZGVkID0gdHJ1ZTtcbiAgICAgICAgdGFuay52eSA9IDA7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVCYXJyZWxQaHlzaWNzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5iYXJyZWxzKSB7XG4gICAgICBjb25zdCBzdXBwb3J0ID0gdGhpcy50ZXJyYWluLnF1ZXJ5U3VwcG9ydChiLngsIGIueSwgYi53aWR0aCAqIDAuNDUsIDYpO1xuICAgICAgY29uc3QgY1RvcCA9IHRoaXMuZ2V0Q29udGFpbmVyVG9wVW5kZXIoYi54LCBiLnksIGIud2lkdGggKiAwLjQpO1xuICAgICAgY29uc3QgZ3JvdW5kWSA9IGNUb3AgIT09IG51bGwgJiYgY1RvcCA8IHN1cHBvcnQuZ3JvdW5kWSA/IGNUb3AgOiBzdXBwb3J0Lmdyb3VuZFk7XG4gICAgICBjb25zdCBzdXBwb3J0ZWQgPSBncm91bmRZIDw9IGIueSArIDMuNTtcblxuICAgICAgaWYgKHN1cHBvcnRlZCAmJiBiLnZ5ID49IDApIHtcbiAgICAgICAgYi55ID0gZ3JvdW5kWTtcbiAgICAgICAgYi52eSA9IDA7XG4gICAgICAgIGIuZ3JvdW5kZWQgPSB0cnVlO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYi5ncm91bmRlZCA9IGZhbHNlO1xuICAgICAgICBiLnZ5ICs9IEdSQVZJVFkgKiBkdDtcbiAgICAgICAgYi55ICs9IGIudnkgKiBkdDtcbiAgICAgICAgY29uc3QgbGFuZCA9IHRoaXMudGVycmFpbi5xdWVyeVN1cHBvcnQoYi54LCBiLnksIGIud2lkdGggKiAwLjQ1LCA0KTtcbiAgICAgICAgY29uc3QgbGFuZENUb3AgPSB0aGlzLmdldENvbnRhaW5lclRvcFVuZGVyKGIueCwgYi55LCBiLndpZHRoICogMC40KTtcbiAgICAgICAgY29uc3QgbGFuZFkgPSBsYW5kQ1RvcCAhPT0gbnVsbCAmJiBsYW5kQ1RvcCA8IGxhbmQuZ3JvdW5kWSA/IGxhbmRDVG9wIDogbGFuZC5ncm91bmRZO1xuICAgICAgICBpZiAobGFuZFkgPD0gYi55ICsgMy41ICYmIGIudnkgPiAwKSB7XG4gICAgICAgICAgYi55ID0gbGFuZFk7XG4gICAgICAgICAgYi52eSA9IDA7XG4gICAgICAgICAgYi5ncm91bmRlZCA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGIueSA+IEJFRFJPQ0tfWSkge1xuICAgICAgICAgIGIueSA9IEJFRFJPQ0tfWTtcbiAgICAgICAgICBiLnZ5ID0gMDtcbiAgICAgICAgICBiLmdyb3VuZGVkID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgYi5zcHJpdGUuc2V0UG9zaXRpb24oYi54LCBiLnkpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVGFua0RhbWFnZVZmeCh0YW5rOiBUYW5rU3RhdGUsIGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGFuay5ocCA8PSAwIHx8IHRhbmsuaHAgPiA2OCkgcmV0dXJuO1xuXG4gICAgY29uc3Qgc2V2ZXJlID0gdGFuay5ocCA8PSAzNjtcbiAgICBjb25zdCBpbnRlcnZhbCA9IHNldmVyZSA/IDAuMDc1IDogMC4xOTtcbiAgICB0YW5rLnNtb2tlVGltZXIgKz0gZHQ7XG4gICAgaWYgKHRhbmsuc21va2VUaW1lciA+PSBpbnRlcnZhbCkge1xuICAgICAgdGFuay5zbW9rZVRpbWVyID0gMDtcbiAgICAgIGNvbnN0IHN4ID0gdGFuay54ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjg7XG4gICAgICBjb25zdCBzeSA9IHRhbmsueSAtIDM0O1xuICAgICAgdGhpcy5zcGF3blBhcnRpY2xlKFxuICAgICAgICAnc21va2UtcHVmZicsXG4gICAgICAgIHN4LFxuICAgICAgICBzeSxcbiAgICAgICAgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjIsXG4gICAgICAgIC00NSAtIE1hdGgucmFuZG9tKCkgKiAzMCxcbiAgICAgICAgc2V2ZXJlID8gMC44NSA6IDAuNjUsXG4gICAgICAgIHNldmVyZSA/IDAuNTUgOiAwLjQsXG4gICAgICAgIHNldmVyZSA/IDEuNDUgOiAxLjA1LFxuICAgICAgICAtMC4xMixcbiAgICAgICAgMHgyMjFkMWEsXG4gICAgICApO1xuXG4gICAgICBpZiAoc2V2ZXJlICYmIE1hdGgucmFuZG9tKCkgPCAwLjY1KSB7XG4gICAgICAgIHRoaXMuc3Bhd25QYXJ0aWNsZShcbiAgICAgICAgICAnc3BhcmstZG90JyxcbiAgICAgICAgICBzeCxcbiAgICAgICAgICBzeSArIDQsXG4gICAgICAgICAgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogOTAsXG4gICAgICAgICAgLTY1IC0gTWF0aC5yYW5kb20oKSAqIDcwLFxuICAgICAgICAgIDAuMzUsXG4gICAgICAgICAgMC42LFxuICAgICAgICAgIDAuMSxcbiAgICAgICAgICAwLjYsXG4gICAgICAgICAgMHhmZmI4NGQsXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blBhcnRpY2xlKFxuICAgIHRleDogc3RyaW5nLFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdng6IG51bWJlcixcbiAgICB2eTogbnVtYmVyLFxuICAgIG1heExpZmU6IG51bWJlcixcbiAgICBzdGFydFNjYWxlOiBudW1iZXIsXG4gICAgZW5kU2NhbGU6IG51bWJlcixcbiAgICBncmF2aXR5RmFjdG9yOiBudW1iZXIsXG4gICAgdGludD86IG51bWJlcixcbiAgICBvcHRzPzogeyBzdGFydFNjYWxlWT86IG51bWJlcjsgZW5kU2NhbGVZPzogbnVtYmVyOyBzdGFydEFscGhhPzogbnVtYmVyOyByb3RhdGlvbj86IG51bWJlciB9LFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydFNjYWxlWSA9IG9wdHM/LnN0YXJ0U2NhbGVZID8/IHN0YXJ0U2NhbGU7XG4gICAgY29uc3QgZW5kU2NhbGVZID0gb3B0cz8uZW5kU2NhbGVZID8/IGVuZFNjYWxlO1xuICAgIGNvbnN0IHN0YXJ0QWxwaGEgPSBvcHRzPy5zdGFydEFscGhhID8/IDE7XG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy53KFxuICAgICAgdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKHgsIHksIHRleClcbiAgICAgICAgLnNldFNjYWxlKHN0YXJ0U2NhbGUsIHN0YXJ0U2NhbGVZKVxuICAgICAgICAuc2V0QWxwaGEoc3RhcnRBbHBoYSlcbiAgICAgICAgLnNldERlcHRoKDM1KSxcbiAgICApO1xuICAgIGlmIChvcHRzPy5yb3RhdGlvbiAhPT0gdW5kZWZpbmVkKSBzcHJpdGUuc2V0Um90YXRpb24ob3B0cy5yb3RhdGlvbik7XG4gICAgaWYgKHRpbnQgIT09IHVuZGVmaW5lZCkgc3ByaXRlLnNldFRpbnQodGludCk7XG4gICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICBzcHJpdGUsXG4gICAgICB2eCxcbiAgICAgIHZ5LFxuICAgICAgbGlmZTogbWF4TGlmZSxcbiAgICAgIG1heExpZmUsXG4gICAgICBzdGFydFNjYWxlWDogc3RhcnRTY2FsZSxcbiAgICAgIGVuZFNjYWxlWDogZW5kU2NhbGUsXG4gICAgICBzdGFydFNjYWxlWSxcbiAgICAgIGVuZFNjYWxlWSxcbiAgICAgIHN0YXJ0QWxwaGEsXG4gICAgICBncmF2aXR5RmFjdG9yLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkJ1cnN0UGFydGljbGVzKFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgY291bnQ6IG51bWJlcixcbiAgICBiaWFzVng6IG51bWJlcixcbiAgICBiaWFzVnk6IG51bWJlcixcbiAgICB3aXRoU3BhcmtzOiBib29sZWFuLFxuICApOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZCA9IDYwICsgTWF0aC5yYW5kb20oKSAqIDIxMDtcbiAgICAgIGNvbnN0IGlzU3BhcmsgPSB3aXRoU3BhcmtzICYmIGkgJSAyID09PSAwO1xuICAgICAgdGhpcy5zcGF3blBhcnRpY2xlKFxuICAgICAgICBpc1NwYXJrID8gJ3NwYXJrLWRvdCcgOiAnc21va2UtcHVmZicsXG4gICAgICAgIHggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxNCxcbiAgICAgICAgeSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE0LFxuICAgICAgICBNYXRoLmNvcyhhbmcpICogc3BkICsgYmlhc1Z4ICogMC40LFxuICAgICAgICBNYXRoLnNpbihhbmcpICogc3BkICsgYmlhc1Z5ICogMC40LFxuICAgICAgICBpc1NwYXJrID8gMC4zNSArIE1hdGgucmFuZG9tKCkgKiAwLjMgOiAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgIGlzU3BhcmsgPyAwLjg1IDogMC42LFxuICAgICAgICBpc1NwYXJrID8gMC4xIDogMS41LFxuICAgICAgICBpc1NwYXJrID8gMC43NSA6IC0wLjEsXG4gICAgICAgIGlzU3BhcmsgPyAweGZmYWUzOCA6IDB4M2EzMjJkLFxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduU2NyYXBEZWJyaXMoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvdW50OiBudW1iZXIsIG1heFNwZWVkOiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGZyYW1lID0gaSAlIDQ7XG4gICAgICBjb25zdCBhbmcgPSAtTWF0aC5QSSAqICgwLjE1ICsgTWF0aC5yYW5kb20oKSAqIDAuNyk7XG4gICAgICBjb25zdCBzcGQgPSAxMjAgKyBNYXRoLnJhbmRvbSgpICogbWF4U3BlZWQ7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLncoXG4gICAgICAgIHRoaXMuYWRkXG4gICAgICAgICAgLmltYWdlKHgsIHksICdzY3JhcC1kZWJyaXMnLCBmcmFtZSlcbiAgICAgICAgICAuc2V0U2NhbGUoMC4wNTUgKyBNYXRoLnJhbmRvbSgpICogMC4wMylcbiAgICAgICAgICAuc2V0RGVwdGgoMzYpLFxuICAgICAgKTtcbiAgICAgIHRoaXMuZGVicmlzLnB1c2goe1xuICAgICAgICBzcHJpdGUsXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogOTAsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmcpICogc3BkIC0gNjAsXG4gICAgICAgIHZyOiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMCxcbiAgICAgICAgbGlmZTogMS42ICsgTWF0aC5yYW5kb20oKSAqIDAuNyxcbiAgICAgICAgbWF4TGlmZTogMi4yLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVEZWJyaXNBbmRQYXJ0aWNsZXMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcHQgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHB0LmxpZmUgLT0gZHQ7XG4gICAgICBpZiAocHQubGlmZSA8PSAwKSB7XG4gICAgICAgIHB0LnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwdC52eSArPSBHUkFWSVRZICogcHQuZ3Jhdml0eUZhY3RvciAqIGR0O1xuICAgICAgcHQuc3ByaXRlLnggKz0gcHQudnggKiBkdDtcbiAgICAgIHB0LnNwcml0ZS55ICs9IHB0LnZ5ICogZHQ7XG4gICAgICBjb25zdCB0ID0gMSAtIHB0LmxpZmUgLyBwdC5tYXhMaWZlO1xuICAgICAgcHQuc3ByaXRlLnNldFNjYWxlKFxuICAgICAgICBQaGFzZXIuTWF0aC5MaW5lYXIocHQuc3RhcnRTY2FsZVgsIHB0LmVuZFNjYWxlWCwgdCksXG4gICAgICAgIFBoYXNlci5NYXRoLkxpbmVhcihwdC5zdGFydFNjYWxlWSwgcHQuZW5kU2NhbGVZLCB0KSxcbiAgICAgICk7XG4gICAgICBwdC5zcHJpdGUuc2V0QWxwaGEocHQuc3RhcnRBbHBoYSAqICgxIC0gdCAqIDAuOSkpO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLmRlYnJpcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgZCA9IHRoaXMuZGVicmlzW2ldO1xuICAgICAgZC5saWZlIC09IGR0O1xuICAgICAgaWYgKGQubGlmZSA8PSAwIHx8IGQuc3ByaXRlLnkgPiBXT1JMRF9IICsgNjApIHtcbiAgICAgICAgZC5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmRlYnJpcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgZC52eSArPSBHUkFWSVRZICogZHQ7XG4gICAgICBkLnNwcml0ZS54ICs9IGQudnggKiBkdDtcbiAgICAgIGQuc3ByaXRlLnkgKz0gZC52eSAqIGR0O1xuICAgICAgZC5zcHJpdGUucm90YXRpb24gKz0gZC52ciAqIGR0O1xuICAgICAgaWYgKGQubGlmZSA8IDAuNSkge1xuICAgICAgICBkLnNwcml0ZS5zZXRBbHBoYShkLmxpZmUgLyAwLjUpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25DYWxsb3V0KHg6IG51bWJlciwgeTogbnVtYmVyLCB0ZXh0OiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBsYWJlbCA9IHRoaXMudyhcbiAgICAgIHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KHgsIHksIHRleHQsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzIwcHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgICAuc2V0U2hhZG93KDAsIDIsICdyZ2JhKDAsMCwwLDAuOSknLCA0KVxuICAgICAgICAuc2V0RGVwdGgoNjApLFxuICAgICk7XG5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogbGFiZWwsXG4gICAgICB5OiB5IC0gNDIsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiAxMDUwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gbGFiZWwuZGVzdHJveSgpLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDYW1lcmEoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNhbSA9IHRoaXMuY2FtZXJhcy5tYWluO1xuICAgIGNvbnN0IGFjdGl2ZVByb2pzID0gdGhpcy5wcm9qZWN0aWxlcy5maWx0ZXIoKHByKSA9PiBwci5hY3RpdmUpO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLmNhbVRhcmdldFggPSBXT1JMRF9XICogMC41O1xuICAgICAgdGhpcy5jYW1UYXJnZXRZID0gNTYwO1xuICAgICAgdGhpcy5jYW1ab29tVGFyZ2V0ID0gdGhpcy5iYXNlWm9vbSAqIDAuNjI7XG4gICAgfSBlbHNlIGlmIChhY3RpdmVQcm9qcy5sZW5ndGggPiAwKSB7XG4gICAgICBsZXQgc3VtWCA9IDA7XG4gICAgICBsZXQgc3VtWSA9IDA7XG4gICAgICBsZXQgc3VtVnggPSAwO1xuICAgICAgbGV0IHN1bVZ5ID0gMDtcbiAgICAgIGxldCBtaW5YID0gSW5maW5pdHk7XG4gICAgICBsZXQgbWF4WCA9IC1JbmZpbml0eTtcbiAgICAgIGxldCBtaW5ZID0gSW5maW5pdHk7XG4gICAgICBmb3IgKGNvbnN0IHByIG9mIGFjdGl2ZVByb2pzKSB7XG4gICAgICAgIHN1bVggKz0gcHIueDtcbiAgICAgICAgc3VtWSArPSBwci55O1xuICAgICAgICBzdW1WeCArPSBwci52eDtcbiAgICAgICAgc3VtVnkgKz0gcHIudnk7XG4gICAgICAgIGlmIChwci54IDwgbWluWCkgbWluWCA9IHByLng7XG4gICAgICAgIGlmIChwci54ID4gbWF4WCkgbWF4WCA9IHByLng7XG4gICAgICAgIGlmIChwci55IDwgbWluWSkgbWluWSA9IHByLnk7XG4gICAgICB9XG4gICAgICBjb25zdCBuID0gYWN0aXZlUHJvanMubGVuZ3RoO1xuICAgICAgY29uc3QgY3ggPSBzdW1YIC8gbjtcbiAgICAgIGNvbnN0IGN5ID0gc3VtWSAvIG47XG4gICAgICBjb25zdCBhdnggPSBzdW1WeCAvIG47XG4gICAgICBjb25zdCBhdnkgPSBzdW1WeSAvIG47XG5cbiAgICAgIGNvbnN0IGxlYWRYID0gUGhhc2VyLk1hdGguQ2xhbXAoYXZ4ICogMC4xMiwgLTE2MCwgMTYwKTtcbiAgICAgIGNvbnN0IGxlYWRZID0gUGhhc2VyLk1hdGguQ2xhbXAoYXZ5ICogMC4wOCwgLTEwMCwgMTAwKTtcbiAgICAgIHRoaXMuY2FtVGFyZ2V0WCA9IFBoYXNlci5NYXRoLkNsYW1wKGN4ICsgbGVhZFgsIDM0MCwgV09STERfVyAtIDM0MCk7XG4gICAgICB0aGlzLmNhbVRhcmdldFkgPSBQaGFzZXIuTWF0aC5DbGFtcChjeSArIGxlYWRZLCAtMjAwLCA2ODApO1xuXG4gICAgICBjb25zdCBhbHRGYWN0b3IgPSBtaW5ZIDwgMjIwID8gUGhhc2VyLk1hdGguQ2xhbXAoKDIyMCAtIG1pblkpIC8gNjAwLCAwLCAwLjIyKSA6IDA7XG4gICAgICBjb25zdCBzcHJlYWRGYWN0b3IgPSBuID4gMSA/IFBoYXNlci5NYXRoLkNsYW1wKChtYXhYIC0gbWluWCkgLyAxNDAwLCAwLCAwLjE4KSA6IDA7XG4gICAgICB0aGlzLmNhbVpvb21UYXJnZXQgPSB0aGlzLmJhc2Vab29tICogKDEgLSBNYXRoLm1heChhbHRGYWN0b3IsIHNwcmVhZEZhY3RvcikpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ3NldHRsaW5nJykge1xuICAgICAgdGhpcy5jYW1UYXJnZXRYID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5sYXN0SW1wYWN0WCwgNDIwLCBXT1JMRF9XIC0gNDIwKTtcbiAgICAgIHRoaXMuY2FtVGFyZ2V0WSA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMubGFzdEltcGFjdFkgLSA2MCwgMjAwLCA2ODApO1xuICAgICAgdGhpcy5jYW1ab29tVGFyZ2V0ID0gdGhpcy5iYXNlWm9vbTtcbiAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdhaV90dXJuJyB8fCB0aGlzLnBoYXNlID09PSAnYWlfcHJvamVjdGlsZScpIHtcbiAgICAgIHRoaXMuY2FtVGFyZ2V0WCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuZW5lbXkueCAtIDE5MCwgNDIwLCBXT1JMRF9XIC0gNDIwKTtcbiAgICAgIHRoaXMuY2FtVGFyZ2V0WSA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuZW5lbXkueSAtIDExMCwgMjAwLCA2ODApO1xuICAgICAgdGhpcy5jYW1ab29tVGFyZ2V0ID0gdGhpcy5iYXNlWm9vbTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jYW1UYXJnZXRYID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5wbGF5ZXIueCArIDIxMCwgNDIwLCBXT1JMRF9XIC0gNDIwKTtcbiAgICAgIHRoaXMuY2FtVGFyZ2V0WSA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMucGxheWVyLnkgLSAxMTAsIDIwMCwgNjgwKTtcbiAgICAgIHRoaXMuY2FtWm9vbVRhcmdldCA9IHRoaXMuYmFzZVpvb207XG4gICAgfVxuXG4gICAgY29uc3QgbGVycFJhdGUgPSBhY3RpdmVQcm9qcy5sZW5ndGggPiAwID8gTWF0aC5taW4oMSwgZHQgKiA4LjUpIDogTWF0aC5taW4oMSwgZHQgKiA0LjUpO1xuICAgIGNvbnN0IG5leHRab29tID0gUGhhc2VyLk1hdGguTGluZWFyKGNhbS56b29tLCB0aGlzLmNhbVpvb21UYXJnZXQsIE1hdGgubWluKDEsIGR0ICogMy41KSk7XG4gICAgY2FtLnNldFpvb20obmV4dFpvb20pO1xuXG4gICAgY29uc3QgY3VyQ3ggPSBjYW0uc2Nyb2xsWCArIGNhbS53aWR0aCAqIDAuNTtcbiAgICBjb25zdCBjdXJDeSA9IGNhbS5zY3JvbGxZICsgY2FtLmhlaWdodCAqIDAuNTtcbiAgICBjb25zdCBueCA9IFBoYXNlci5NYXRoLkxpbmVhcihjdXJDeCwgdGhpcy5jYW1UYXJnZXRYLCBsZXJwUmF0ZSk7XG4gICAgY29uc3QgbnkgPSBQaGFzZXIuTWF0aC5MaW5lYXIoY3VyQ3ksIHRoaXMuY2FtVGFyZ2V0WSwgbGVycFJhdGUpO1xuICAgIGNhbS5jZW50ZXJPbihueCwgbnkpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QWltR3VpZGUoKTogdm9pZCB7XG4gICAgdGhpcy50cmFqZWN0b3J5R2Z4LmNsZWFyKCk7XG4gICAgY29uc3Qgc2hvdyA9IHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5waGFzZSA9PT0gJ3BsYXllcl9haW0nO1xuICAgIGlmICghc2hvdykge1xuICAgICAgdGhpcy5jaGFyZ2VSaW5nLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHdlYXBvbiA9IFdFQVBPTlNbdGhpcy5zZWxlY3RlZFdlYXBvbl07XG4gICAgY29uc3QgbXV6emxlID0gdGhpcy5nZXRNdXp6bGVXb3JsZFBvcyh0aGlzLnBsYXllciwgdGhpcy5wbGF5ZXJWaXMpO1xuXG4gICAgaWYgKCF0aGlzLmlzQ2hhcmdpbmcpIHtcbiAgICAgIHRoaXMuY2hhcmdlUmluZy5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNTsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGRpc3QgPSAoaSArIDEpICogMTY7XG4gICAgICAgIGNvbnN0IGd4ID0gbXV6emxlLnggKyBNYXRoLmNvcyhtdXp6bGUuYW5nbGVSYWQpICogZGlzdDtcbiAgICAgICAgY29uc3QgZ3kgPSBtdXp6bGUueSArIE1hdGguc2luKG11enpsZS5hbmdsZVJhZCkgKiBkaXN0O1xuICAgICAgICBjb25zdCBhbHBoYSA9IDAuOSAtIGkgKiAwLjE1O1xuICAgICAgICBjb25zdCByID0gNC4yIC0gaSAqIDAuNDU7XG4gICAgICAgIHRoaXMudHJhamVjdG9yeUdmeC5maWxsU3R5bGUoMHgxYjEyMGQsIGFscGhhICogMC44NSk7XG4gICAgICAgIHRoaXMudHJhamVjdG9yeUdmeC5maWxsQ2lyY2xlKGd4LCBneSwgciArIDEuNSk7XG4gICAgICAgIHRoaXMudHJhamVjdG9yeUdmeC5maWxsU3R5bGUod2VhcG9uLmNvbG9yTnVtLCBhbHBoYSk7XG4gICAgICAgIHRoaXMudHJhamVjdG9yeUdmeC5maWxsQ2lyY2xlKGd4LCBneSwgcik7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gVmlzdWFsIGNoYXJnZSBwdWxzZSBhdCBiYXJyZWwgdGlwXG4gICAgdGhpcy5jaGFyZ2VSaW5nLnNldFZpc2libGUodHJ1ZSk7XG4gICAgdGhpcy5jaGFyZ2VSaW5nLnNldFBvc2l0aW9uKG11enpsZS54LCBtdXp6bGUueSk7XG4gICAgdGhpcy5jaGFyZ2VSaW5nLnNldFNjYWxlKDEuMCArIHRoaXMuY2hhcmdlUG93ZXIwMSAqIDEuNyk7XG4gICAgdGhpcy5jaGFyZ2VSaW5nLnNldEFscGhhKDAuNTUgKyB0aGlzLmNoYXJnZVBvd2VyMDEgKiAwLjQpO1xuICAgIHRoaXMuY2hhcmdlUmluZy5zZXRUaW50KFxuICAgICAgdGhpcy5zZWxlY3RlZFdlYXBvbiA9PT0gJ2FwJ1xuICAgICAgICA/IDB4NThkNWZmXG4gICAgICAgIDogdGhpcy5zZWxlY3RlZFdlYXBvbiA9PT0gJ2FjaWQnXG4gICAgICAgICAgPyAweDdkZmY0YVxuICAgICAgICAgIDogdGhpcy5jaGFyZ2VQb3dlcjAxID4gMC43OFxuICAgICAgICAgICAgPyAweGZmNGQzMlxuICAgICAgICAgICAgOiB3ZWFwb24uY29sb3JOdW0sXG4gICAgKTtcblxuICAgIGNvbnN0IHBvd2VyID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5jaGFyZ2VQb3dlcjAxLCAwLjA4LCAxKTtcbiAgICBjb25zdCBiYXNlU3BlZWQgPSBNSU5fTEFVTkNIX1NQRUVEICsgKE1BWF9MQVVOQ0hfU1BFRUQgLSBNSU5fTEFVTkNIX1NQRUVEKSAqIHBvd2VyO1xuICAgIGNvbnN0IHNwZWVkID0gYmFzZVNwZWVkICogd2VhcG9uLnNwZWVkTXVsdGlwbGllcjtcbiAgICBsZXQgcHggPSBtdXp6bGUueDtcbiAgICBsZXQgcHkgPSBtdXp6bGUueTtcbiAgICBsZXQgdnggPSBNYXRoLmNvcyhtdXp6bGUuYW5nbGVSYWQpICogc3BlZWQ7XG4gICAgbGV0IHZ5ID0gTWF0aC5zaW4obXV6emxlLmFuZ2xlUmFkKSAqIHNwZWVkO1xuXG4gICAgY29uc3QgbWF4UHJldmlld1RpbWUgPSAodGhpcy5zZWxlY3RlZFdlYXBvbiA9PT0gJ2FwJyA/IDAuNTUgOiAwLjQpICsgcG93ZXIgKiAxLjE4O1xuICAgIGNvbnN0IHN0ZXBEdCA9IDAuMDQyO1xuICAgIGNvbnN0IHBvaW50czogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9W10gPSBbeyB4OiBweCwgeTogcHkgfV07XG4gICAgY29uc3QgYm9yZVBvaW50czogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9W10gPSBbXTtcbiAgICBsZXQgaW1wYWN0UG9pbnQ6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB8IG51bGwgPSBudWxsO1xuICAgIGxldCBzcGxpdFBvaW50OiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB2eDogbnVtYmVyOyB2eTogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcblxuICAgIGxldCBwZW5MZWZ0ID0gd2VhcG9uLnBlbmV0cmF0aW9uQnVkZ2V0O1xuICAgIGxldCBpbkJvcmUgPSBmYWxzZTtcblxuICAgIGZvciAobGV0IHQgPSBzdGVwRHQ7IHQgPD0gbWF4UHJldmlld1RpbWU7IHQgKz0gc3RlcER0KSB7XG4gICAgICBjb25zdCBzdWJTdGVwcyA9IDM7XG4gICAgICBjb25zdCBzdWJEdCA9IHN0ZXBEdCAvIHN1YlN0ZXBzO1xuICAgICAgbGV0IGhpdCA9IGZhbHNlO1xuXG4gICAgICBpZiAodGhpcy5zZWxlY3RlZFdlYXBvbiA9PT0gJ3NjYXR0ZXInICYmICFzcGxpdFBvaW50ICYmICgodCA+PSAwLjI0ICYmIHZ5ID49IDM1KSB8fCB0ID49IDAuNjIpKSB7XG4gICAgICAgIHNwbGl0UG9pbnQgPSB7IHg6IHB4LCB5OiBweSwgdngsIHZ5IH07XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuXG4gICAgICBmb3IgKGxldCBzID0gMDsgcyA8IHN1YlN0ZXBzOyBzKyspIHtcbiAgICAgICAgY29uc3QgcHJldlggPSBweDtcbiAgICAgICAgY29uc3QgcHJldlkgPSBweTtcbiAgICAgICAgdnggKz0gdGhpcy53aW5kQWNjZWwgKiB3ZWFwb24ud2luZEZhY3RvciAqIHN1YkR0O1xuICAgICAgICB2eSArPSBHUkFWSVRZICogd2VhcG9uLmdyYXZpdHlTY2FsZSAqIHN1YkR0O1xuICAgICAgICBweCArPSB2eCAqIHN1YkR0O1xuICAgICAgICBweSArPSB2eSAqIHN1YkR0O1xuXG4gICAgICAgIGlmIChweCA8IDAgfHwgcHggPiBXT1JMRF9XIHx8IHB5ID4gV09STERfSCkge1xuICAgICAgICAgIGhpdCA9IHRydWU7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cblxuICAgICAgICBsZXQgaGl0T2JzdGFjbGUgPSBmYWxzZTtcbiAgICAgICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYmFycmVscykge1xuICAgICAgICAgIGlmIChNYXRoLmFicyhweCAtIGIueCkgPD0gYi53aWR0aCAqIDAuNTIgJiYgTWF0aC5hYnMocHkgLSAoYi55IC0gYi5oZWlnaHQgKiAwLjUpKSA8PSBiLmhlaWdodCAqIDAuNTIpIHtcbiAgICAgICAgICAgIGhpdE9ic3RhY2xlID0gdHJ1ZTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAoaGl0T2JzdGFjbGUpIHtcbiAgICAgICAgICBpbXBhY3RQb2ludCA9IHsgeDogcHgsIHk6IHB5IH07XG4gICAgICAgICAgaGl0ID0gdHJ1ZTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuXG4gICAgICAgIGxldCBoaXRDb250YWluZXIgPSBmYWxzZTtcbiAgICAgICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY29udGFpbmVycykge1xuICAgICAgICAgIGlmIChjLmhwIDw9IDApIGNvbnRpbnVlO1xuICAgICAgICAgIGlmIChNYXRoLmFicyhweCAtIGMueCkgPD0gYy53aWR0aCAqIDAuNSAmJiBweSA+PSBjLnkgLSBjLmhlaWdodCAmJiBweSA8PSBjLnkpIHtcbiAgICAgICAgICAgIGhpdENvbnRhaW5lciA9IHRydWU7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGhpdENvbnRhaW5lcikge1xuICAgICAgICAgIGlmICh0aGlzLnNlbGVjdGVkV2VhcG9uID09PSAnYXAnICYmIHBlbkxlZnQgPiAwKSB7XG4gICAgICAgICAgICBpZiAoIWluQm9yZSkge1xuICAgICAgICAgICAgICBpbkJvcmUgPSB0cnVlO1xuICAgICAgICAgICAgICBpbXBhY3RQb2ludCA9IHsgeDogcHgsIHk6IHB5IH07XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBwZW5MZWZ0IC09IE1hdGguaHlwb3QocHggLSBwcmV2WCwgcHkgLSBwcmV2WSkgKiAxLjQ7XG4gICAgICAgICAgICBpZiAocGVuTGVmdCA8PSAwKSB7XG4gICAgICAgICAgICAgIGhpdCA9IHRydWU7XG4gICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBpbXBhY3RQb2ludCA9IHsgeDogcHgsIHk6IHB5IH07XG4gICAgICAgICAgICBoaXQgPSB0cnVlO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgbGV0IGhpdFN1cHBvcnQgPSBmYWxzZTtcbiAgICAgICAgZm9yIChjb25zdCBzdXAgb2YgdGhpcy5zdXBwb3J0cykge1xuICAgICAgICAgIGlmIChzdXAuaHAgPD0gMCkgY29udGludWU7XG4gICAgICAgICAgaWYgKE1hdGguYWJzKHB4IC0gc3VwLngpIDw9IHN1cC53aWR0aCAqIDAuNSAmJiBweSA+PSBzdXAueSAtIHN1cC5oZWlnaHQgJiYgcHkgPD0gc3VwLnkpIHtcbiAgICAgICAgICAgIGhpdFN1cHBvcnQgPSB0cnVlO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGlmIChoaXRTdXBwb3J0KSB7XG4gICAgICAgICAgaWYgKHRoaXMuc2VsZWN0ZWRXZWFwb24gPT09ICdhcCcgJiYgcGVuTGVmdCA+IDApIHtcbiAgICAgICAgICAgIGlmICghaW5Cb3JlKSB7XG4gICAgICAgICAgICAgIGluQm9yZSA9IHRydWU7XG4gICAgICAgICAgICAgIGltcGFjdFBvaW50ID0geyB4OiBweCwgeTogcHkgfTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHBlbkxlZnQgLT0gTWF0aC5oeXBvdChweCAtIHByZXZYLCBweSAtIHByZXZZKSAqIDEuMTtcbiAgICAgICAgICAgIGlmIChwZW5MZWZ0IDw9IDApIHtcbiAgICAgICAgICAgICAgaGl0ID0gdHJ1ZTtcbiAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGltcGFjdFBvaW50ID0geyB4OiBweCwgeTogcHkgfTtcbiAgICAgICAgICAgIGhpdCA9IHRydWU7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBsZXQgaGl0QXJtb3JlZCA9IGZhbHNlO1xuICAgICAgICBmb3IgKGNvbnN0IGFiIG9mIHRoaXMuYXJtb3JlZEJsb2Nrcykge1xuICAgICAgICAgIGlmIChhYi5ocCA8PSAwKSBjb250aW51ZTtcbiAgICAgICAgICBpZiAoTWF0aC5hYnMocHggLSBhYi54KSA8PSBhYi53aWR0aCAqIDAuNSAmJiBweSA+PSBhYi55IC0gYWIuaGVpZ2h0ICYmIHB5IDw9IGFiLnkpIHtcbiAgICAgICAgICAgIGhpdEFybW9yZWQgPSB0cnVlO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGlmIChoaXRBcm1vcmVkKSB7XG4gICAgICAgICAgaWYgKHRoaXMuc2VsZWN0ZWRXZWFwb24gPT09ICdhcCcgJiYgcGVuTGVmdCA+IDApIHtcbiAgICAgICAgICAgIGlmICghaW5Cb3JlKSB7XG4gICAgICAgICAgICAgIGluQm9yZSA9IHRydWU7XG4gICAgICAgICAgICAgIGltcGFjdFBvaW50ID0geyB4OiBweCwgeTogcHkgfTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHBlbkxlZnQgLT0gTWF0aC5oeXBvdChweCAtIHByZXZYLCBweSAtIHByZXZZKSAqIDEuMDU7XG4gICAgICAgICAgICBpZiAocGVuTGVmdCA8PSAwKSB7XG4gICAgICAgICAgICAgIGhpdCA9IHRydWU7XG4gICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBpbXBhY3RQb2ludCA9IHsgeDogcHgsIHk6IHB5IH07XG4gICAgICAgICAgICBoaXQgPSB0cnVlO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgbGV0IGhpdEJhcnJpZXJTZWcgPSBmYWxzZTtcbiAgICAgICAgZm9yIChjb25zdCBzZWcgb2YgdGhpcy5iYXJyaWVyU2VnbWVudHMpIHtcbiAgICAgICAgICBpZiAoc2VnLmhwIDw9IDApIGNvbnRpbnVlO1xuICAgICAgICAgIGlmIChNYXRoLmFicyhweCAtIHNlZy54KSA8PSBzZWcud2lkdGggKiAwLjUgJiYgcHkgPj0gc2VnLnkgLSBzZWcuaGVpZ2h0ICYmIHB5IDw9IHNlZy55KSB7XG4gICAgICAgICAgICBoaXRCYXJyaWVyU2VnID0gdHJ1ZTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAoaGl0QmFycmllclNlZykge1xuICAgICAgICAgIGlmICh0aGlzLnNlbGVjdGVkV2VhcG9uID09PSAnYXAnICYmIHBlbkxlZnQgPiAwKSB7XG4gICAgICAgICAgICBpZiAoIWluQm9yZSkge1xuICAgICAgICAgICAgICBpbkJvcmUgPSB0cnVlO1xuICAgICAgICAgICAgICBpbXBhY3RQb2ludCA9IHsgeDogcHgsIHk6IHB5IH07XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBwZW5MZWZ0IC09IE1hdGguaHlwb3QocHggLSBwcmV2WCwgcHkgLSBwcmV2WSkgKiAxLjA7XG4gICAgICAgICAgICBpZiAocGVuTGVmdCA8PSAwKSB7XG4gICAgICAgICAgICAgIGhpdCA9IHRydWU7XG4gICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBpbXBhY3RQb2ludCA9IHsgeDogcHgsIHk6IHB5IH07XG4gICAgICAgICAgICBoaXQgPSB0cnVlO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHQgPiAwLjA2ICYmIHB5ID49IDApIHtcbiAgICAgICAgICBjb25zdCBtYXQgPSB0aGlzLnRlcnJhaW4uZ2V0TWF0ZXJpYWxBdChweCwgcHkpO1xuICAgICAgICAgIGlmIChtYXQgIT09IDApIHtcbiAgICAgICAgICAgIGlmICh0aGlzLnNlbGVjdGVkV2VhcG9uID09PSAnYXAnICYmIG1hdCAhPT0gMiAmJiBwZW5MZWZ0ID4gMCkge1xuICAgICAgICAgICAgICBpZiAoIWluQm9yZSkge1xuICAgICAgICAgICAgICAgIGluQm9yZSA9IHRydWU7XG4gICAgICAgICAgICAgICAgaW1wYWN0UG9pbnQgPSB7IHg6IHB4LCB5OiBweSB9O1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgIHBlbkxlZnQgLT0gTWF0aC5oeXBvdChweCAtIHByZXZYLCBweSAtIHByZXZZKSAqIChtYXQgPT09IDQgPyAxLjA1IDogMS4wKTtcbiAgICAgICAgICAgICAgdnggKj0gMC45OTI7XG4gICAgICAgICAgICAgIHZ5ICo9IDAuOTkyO1xuICAgICAgICAgICAgICBpZiAocGVuTGVmdCA8PSAwKSB7XG4gICAgICAgICAgICAgICAgaGl0ID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgaW1wYWN0UG9pbnQgPSB7IHg6IHB4LCB5OiBweSB9O1xuICAgICAgICAgICAgICBoaXQgPSB0cnVlO1xuICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKGluQm9yZSkge1xuICAgICAgICBib3JlUG9pbnRzLnB1c2goeyB4OiBweCwgeTogcHkgfSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBwb2ludHMucHVzaCh7IHg6IHB4LCB5OiBweSB9KTtcbiAgICAgIH1cbiAgICAgIGlmIChoaXQpIGJyZWFrO1xuICAgIH1cblxuICAgIGNvbnN0IGFyY0NvbG9yID1cbiAgICAgIHRoaXMuc2VsZWN0ZWRXZWFwb24gPT09ICdhcCdcbiAgICAgICAgPyAweDU4ZDVmZlxuICAgICAgICA6IHRoaXMuc2VsZWN0ZWRXZWFwb24gPT09ICdhY2lkJ1xuICAgICAgICAgID8gMHg3ZGZmNGFcbiAgICAgICAgICA6IHRoaXMuc2VsZWN0ZWRXZWFwb24gPT09ICdzY2F0dGVyJ1xuICAgICAgICAgICAgPyAweGZmOGE0Y1xuICAgICAgICAgICAgOiBwb3dlciA8IDAuNVxuICAgICAgICAgICAgICA/IDB4ZjdjZjY2XG4gICAgICAgICAgICAgIDogcG93ZXIgPCAwLjgyXG4gICAgICAgICAgICAgICAgPyAweGZmOTMzOFxuICAgICAgICAgICAgICAgIDogMHhmZjUyMzg7XG5cbiAgICAvLyBEcmF3IGRhc2hlZCBjb25uZWN0aW5nIGN1cnZlIHNlZ21lbnRzIGJlaGluZCB0cmFqZWN0b3J5IG5vZGVzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwb2ludHMubGVuZ3RoIC0gMTsgaSsrKSB7XG4gICAgICBjb25zdCBwMCA9IHBvaW50c1tpXTtcbiAgICAgIGNvbnN0IHAxID0gcG9pbnRzW2kgKyAxXTtcbiAgICAgIGNvbnN0IGZyYWMgPSBpIC8gTWF0aC5tYXgoMSwgcG9pbnRzLmxlbmd0aCAtIDEpO1xuICAgICAgY29uc3Qgc2VnQWxwaGEgPSAoMSAtIGZyYWMgKiAwLjY4KSAqIDAuODI7XG4gICAgICB0aGlzLnRyYWplY3RvcnlHZngubGluZVN0eWxlKDQsIDB4MWIxMjBkLCBzZWdBbHBoYSAqIDAuNjUpO1xuICAgICAgdGhpcy50cmFqZWN0b3J5R2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy50cmFqZWN0b3J5R2Z4Lm1vdmVUbyhwMC54LCBwMC55KTtcbiAgICAgIHRoaXMudHJhamVjdG9yeUdmeC5saW5lVG8ocDEueCwgcDEueSk7XG4gICAgICB0aGlzLnRyYWplY3RvcnlHZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgICB0aGlzLnRyYWplY3RvcnlHZngubGluZVN0eWxlKDIuMiwgYXJjQ29sb3IsIHNlZ0FscGhhKTtcbiAgICAgIHRoaXMudHJhamVjdG9yeUdmeC5iZWdpblBhdGgoKTtcbiAgICAgIHRoaXMudHJhamVjdG9yeUdmeC5tb3ZlVG8ocDAueCwgcDAueSk7XG4gICAgICB0aGlzLnRyYWplY3RvcnlHZngubGluZVRvKHAxLngsIHAxLnkpO1xuICAgICAgdGhpcy50cmFqZWN0b3J5R2Z4LnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IHRyYWplY3RvcnkgYmVhZHMgYWxvbmcgdGhlIHByZWRpY3RlZCBwYXRoXG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCBwb2ludHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHB0ID0gcG9pbnRzW2ldO1xuICAgICAgY29uc3QgZnJhYyA9IGkgLyBNYXRoLm1heCgxLCBwb2ludHMubGVuZ3RoIC0gMSk7XG4gICAgICBjb25zdCBhbHBoYSA9IDAuOTYgLSBmcmFjICogMC42NDtcbiAgICAgIGNvbnN0IHJhZGl1cyA9ICh0aGlzLnNlbGVjdGVkV2VhcG9uID09PSAnYXAnID8gMy44IDogNC42KSAtIGZyYWMgKiAxLjg7XG5cbiAgICAgIHRoaXMudHJhamVjdG9yeUdmeC5maWxsU3R5bGUoMHgxYjEyMGQsIGFscGhhICogMC44NSk7XG4gICAgICB0aGlzLnRyYWplY3RvcnlHZnguZmlsbENpcmNsZShwdC54LCBwdC55LCByYWRpdXMgKyAxLjQpO1xuXG4gICAgICB0aGlzLnRyYWplY3RvcnlHZnguZmlsbFN0eWxlKGkgJSAyID09PSAwID8gMHhmZmY1ZDQgOiBhcmNDb2xvciwgYWxwaGEpO1xuICAgICAgdGhpcy50cmFqZWN0b3J5R2Z4LmZpbGxDaXJjbGUocHQueCwgcHQueSwgcmFkaXVzKTtcbiAgICB9XG5cbiAgICAvLyBBUCBib3JlIHBlbmV0cmF0aW9uIHByZXZpZXcgbGluZSB0aHJvdWdoIGJhcnJpZXJzL3RlcnJhaW5cbiAgICBpZiAodGhpcy5zZWxlY3RlZFdlYXBvbiA9PT0gJ2FwJyAmJiBib3JlUG9pbnRzLmxlbmd0aCA+IDAgJiYgaW1wYWN0UG9pbnQpIHtcbiAgICAgIHRoaXMudHJhamVjdG9yeUdmeC5saW5lU3R5bGUoMywgMHg5Y2YwZmYsIDAuODUpO1xuICAgICAgdGhpcy50cmFqZWN0b3J5R2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy50cmFqZWN0b3J5R2Z4Lm1vdmVUbyhpbXBhY3RQb2ludC54LCBpbXBhY3RQb2ludC55KTtcbiAgICAgIGZvciAoY29uc3QgYnAgb2YgYm9yZVBvaW50cykge1xuICAgICAgICB0aGlzLnRyYWplY3RvcnlHZngubGluZVRvKGJwLngsIGJwLnkpO1xuICAgICAgfVxuICAgICAgdGhpcy50cmFqZWN0b3J5R2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgICAgY29uc3QgbGFzdEJwID0gYm9yZVBvaW50c1tib3JlUG9pbnRzLmxlbmd0aCAtIDFdO1xuICAgICAgdGhpcy50cmFqZWN0b3J5R2Z4LmZpbGxTdHlsZSgweDU4ZDVmZiwgMC45Mik7XG4gICAgICB0aGlzLnRyYWplY3RvcnlHZnguZmlsbENpcmNsZShsYXN0QnAueCwgbGFzdEJwLnksIDQuNSk7XG4gICAgfVxuXG4gICAgLy8gU2NhdHRlciBzcHJlYWQgcHJldmlldyByYXlzIGF0IHByZWRpY3RlZCBhaXJidXJzdCBub2RlXG4gICAgaWYgKHRoaXMuc2VsZWN0ZWRXZWFwb24gPT09ICdzY2F0dGVyJyAmJiBzcGxpdFBvaW50KSB7XG4gICAgICB0aGlzLnRyYWplY3RvcnlHZngubGluZVN0eWxlKDMsIDB4MWIxMjBkLCAwLjkpO1xuICAgICAgdGhpcy50cmFqZWN0b3J5R2Z4LnN0cm9rZUNpcmNsZShzcGxpdFBvaW50LngsIHNwbGl0UG9pbnQueSwgOSk7XG4gICAgICB0aGlzLnRyYWplY3RvcnlHZngubGluZVN0eWxlKDIsIDB4ZmZiMzZiLCAwLjk1KTtcbiAgICAgIHRoaXMudHJhamVjdG9yeUdmeC5zdHJva2VDaXJjbGUoc3BsaXRQb2ludC54LCBzcGxpdFBvaW50LnksIDkpO1xuXG4gICAgICBjb25zdCBiYXNlQW5nID0gTWF0aC5hdGFuMihzcGxpdFBvaW50LnZ5LCBzcGxpdFBvaW50LnZ4KTtcbiAgICAgIGNvbnN0IGJhc2VTcGQgPSBNYXRoLmh5cG90KHNwbGl0UG9pbnQudngsIHNwbGl0UG9pbnQudnkpO1xuICAgICAgZm9yIChsZXQgYklkeCA9IC0yOyBiSWR4IDw9IDI7IGJJZHgrKykge1xuICAgICAgICBjb25zdCBiQW5nID0gYmFzZUFuZyArIGJJZHggKiAwLjEwNTtcbiAgICAgICAgY29uc3QgYlNwZCA9IGJhc2VTcGQgKiAoMC45MiArICgyIC0gTWF0aC5hYnMoYklkeCkpICogMC4wNCk7XG4gICAgICAgIGxldCBieCA9IHNwbGl0UG9pbnQueDtcbiAgICAgICAgbGV0IGJ5ID0gc3BsaXRQb2ludC55O1xuICAgICAgICBsZXQgYnZ4ID0gTWF0aC5jb3MoYkFuZykgKiBiU3BkO1xuICAgICAgICBsZXQgYnZ5ID0gTWF0aC5zaW4oYkFuZykgKiBiU3BkO1xuXG4gICAgICAgIHRoaXMudHJhamVjdG9yeUdmeC5saW5lU3R5bGUoMiwgMHhmZjliNjYsIDAuNzIpO1xuICAgICAgICB0aGlzLnRyYWplY3RvcnlHZnguYmVnaW5QYXRoKCk7XG4gICAgICAgIHRoaXMudHJhamVjdG9yeUdmeC5tb3ZlVG8oYngsIGJ5KTtcbiAgICAgICAgZm9yIChsZXQgayA9IDA7IGsgPCA3OyBrKyspIHtcbiAgICAgICAgICBjb25zdCBkdFN1YiA9IDAuMDU1O1xuICAgICAgICAgIGJ2eCArPSB0aGlzLndpbmRBY2NlbCAqIHdlYXBvbi53aW5kRmFjdG9yICogZHRTdWI7XG4gICAgICAgICAgYnZ5ICs9IEdSQVZJVFkgKiB3ZWFwb24uZ3Jhdml0eVNjYWxlICogZHRTdWI7XG4gICAgICAgICAgYnggKz0gYnZ4ICogZHRTdWI7XG4gICAgICAgICAgYnkgKz0gYnZ5ICogZHRTdWI7XG4gICAgICAgICAgdGhpcy50cmFqZWN0b3J5R2Z4LmxpbmVUbyhieCwgYnkpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMudHJhamVjdG9yeUdmeC5zdHJva2VQYXRoKCk7XG4gICAgICAgIHRoaXMudHJhamVjdG9yeUdmeC5maWxsU3R5bGUoMHhmZmNiODUsIDAuOSk7XG4gICAgICAgIHRoaXMudHJhamVjdG9yeUdmeC5maWxsQ2lyY2xlKGJ4LCBieSwgMy4yKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBEcmF3IHByZWRpY3RlZCBpbXBhY3QgcmV0aWNsZSAocGx1cyBibGFzdC1yYWRpdXMgcmluZyBmb3IgSEUgLyBzcGxhc2ggcmluZyBmb3IgQWNpZClcbiAgICBpZiAoaW1wYWN0UG9pbnQpIHtcbiAgICAgIHRoaXMudHJhamVjdG9yeUdmeC5saW5lU3R5bGUoMywgMHgxYjEyMGQsIDAuODUpO1xuICAgICAgdGhpcy50cmFqZWN0b3J5R2Z4LnN0cm9rZUNpcmNsZShpbXBhY3RQb2ludC54LCBpbXBhY3RQb2ludC55LCAxMCk7XG4gICAgICB0aGlzLnRyYWplY3RvcnlHZngubGluZVN0eWxlKDIsIGFyY0NvbG9yLCAwLjk1KTtcbiAgICAgIHRoaXMudHJhamVjdG9yeUdmeC5zdHJva2VDaXJjbGUoaW1wYWN0UG9pbnQueCwgaW1wYWN0UG9pbnQueSwgMTApO1xuXG4gICAgICBpZiAodGhpcy5zZWxlY3RlZFdlYXBvbiA9PT0gJ2hlJykge1xuICAgICAgICB0aGlzLnRyYWplY3RvcnlHZngubGluZVN0eWxlKDEuNSwgYXJjQ29sb3IsIDAuNDUpO1xuICAgICAgICB0aGlzLnRyYWplY3RvcnlHZnguc3Ryb2tlQ2lyY2xlKGltcGFjdFBvaW50LngsIGltcGFjdFBvaW50LnksIDM0KTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5zZWxlY3RlZFdlYXBvbiA9PT0gJ2FjaWQnKSB7XG4gICAgICAgIHRoaXMudHJhamVjdG9yeUdmeC5saW5lU3R5bGUoMS44LCBhcmNDb2xvciwgMC40Mik7XG4gICAgICAgIHRoaXMudHJhamVjdG9yeUdmeC5zdHJva2VDaXJjbGUoaW1wYWN0UG9pbnQueCwgaW1wYWN0UG9pbnQueSwgV0VBUE9OUy5hY2lkLnNwbGFzaE1heFJhbmdlKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN5bmNIdWQoKTogdm9pZCB7XG4gICAgY29uc3Qgc2hvd1NwbGl0SGludCA9XG4gICAgICB0aGlzLnBoYXNlID09PSAncGxheWVyX3Byb2plY3RpbGUnICYmXG4gICAgICB0aGlzLnByb2plY3RpbGVzLnNvbWUoKHByKSA9PiBwci5hY3RpdmUgJiYgcHIub3duZXIgPT09ICdwbGF5ZXInICYmIHByLnNoZWxsVHlwZSA9PT0gJ3NjYXR0ZXInICYmICFwci5pc0JvbWJsZXQgJiYgIXByLmhhc1NwbGl0KTtcblxuICAgIHRoaXMuaHVkLnVwZGF0ZVN0YXRlKFxuICAgICAgdGhpcy5zY3JlZW4sXG4gICAgICB0aGlzLnBoYXNlLFxuICAgICAgdGhpcy50dXJuTnVtYmVyLFxuICAgICAgdGhpcy50dXJuVGltZUxlZnQsXG4gICAgICBUVVJOX1RJTUVfTElNSVQsXG4gICAgICB0aGlzLnBsYXllcixcbiAgICAgIHRoaXMuZW5lbXksXG4gICAgICB0aGlzLmNoYXJnZVBvd2VyMDEsXG4gICAgICB0aGlzLmlzQ2hhcmdpbmcsXG4gICAgICB0aGlzLnN0YXRzLFxuICAgICAgdGhpcy5nZXRXaW5kU3RhdGUoKSxcbiAgICAgIHRoaXMuZGlmZmljdWx0eSxcbiAgICAgIHRoaXMuc2VsZWN0ZWRXZWFwb24sXG4gICAgICB0aGlzLmFpU2VsZWN0ZWRXZWFwb24sXG4gICAgICBzaG93U3BsaXRIaW50LFxuICAgICk7XG4gIH1cblxuICBwdWJsaWMgZ2V0RGVidWdTdGF0ZSgpOiBHYW1lRGVidWdTdGF0ZSB7XG4gICAgY29uc3QgZmlyc3RQcm9qID0gdGhpcy5wcm9qZWN0aWxlc1swXSA/PyBudWxsO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBkaWZmaWN1bHR5OiB0aGlzLmRpZmZpY3VsdHksXG4gICAgICBtYXBWYXJpYW50OiB0aGlzLnRlcnJhaW4uZ2V0TWFwVmFyaWFudCgpLFxuICAgICAgbWFwTmFtZTogdGhpcy50ZXJyYWluLmdldE1hcE5hbWUoKSxcbiAgICAgIHNlbGVjdGVkV2VhcG9uOiB0aGlzLnNlbGVjdGVkV2VhcG9uLFxuICAgICAgYWlTZWxlY3RlZFdlYXBvbjogdGhpcy5haVNlbGVjdGVkV2VhcG9uLFxuICAgICAgYmFycmllckludGFjdFBjdDogdGhpcy50ZXJyYWluLmdldEJhcnJpZXJJbnRlZ3JpdHlQY3QodGhpcy5iYXJyaWVyU2VnbWVudHMpLFxuICAgICAgYXJtb3JlZEludGVncml0eVBjdDogdGhpcy50ZXJyYWluLmdldEFybW9yZWRJbnRlZ3JpdHlQY3QodGhpcy5hcm1vcmVkQmxvY2tzKSxcbiAgICAgIHR1cm46IHRoaXMudHVybk51bWJlcixcbiAgICAgIHR1cm5UaW1lTGVmdDogTnVtYmVyKHRoaXMudHVyblRpbWVMZWZ0LnRvRml4ZWQoMikpLFxuICAgICAgdHVyblRpbWVNYXg6IFRVUk5fVElNRV9MSU1JVCxcbiAgICAgIHdpbmQ6IHRoaXMuZ2V0V2luZFN0YXRlKCksXG4gICAgICBzY29yZTogTWF0aC5yb3VuZCh0aGlzLnN0YXRzLnBsYXllckRhbWFnZURlYWx0KSxcbiAgICAgIGxpdmVzOiBNYXRoLmNlaWwodGhpcy5wbGF5ZXIuaHApLFxuICAgICAgaXNDaGFyZ2luZzogdGhpcy5pc0NoYXJnaW5nLFxuICAgICAgY2hhcmdlUG93ZXI6IE51bWJlcih0aGlzLmNoYXJnZVBvd2VyMDEudG9GaXhlZCgzKSksXG4gICAgICBjb250YWluZXJzQ291bnQ6IHRoaXMuY29udGFpbmVycy5sZW5ndGgsXG4gICAgICBzdXBwb3J0c0NvdW50OiB0aGlzLnN1cHBvcnRzLmxlbmd0aCxcbiAgICAgIGFybW9yZWRCbG9ja3NDb3VudDogdGhpcy5hcm1vcmVkQmxvY2tzLmxlbmd0aCxcbiAgICAgIGJhcnJpZXJTZWdtZW50c0NvdW50OiB0aGlzLmJhcnJpZXJTZWdtZW50cy5sZW5ndGgsXG4gICAgICBiYXJyZWxzQ291bnQ6IHRoaXMuYmFycmVscy5sZW5ndGgsXG4gICAgICBwcm9qZWN0aWxlc0NvdW50OiB0aGlzLnByb2plY3RpbGVzLmxlbmd0aCxcbiAgICAgIGNvbnRhaW5lcnM6IHRoaXMuY29udGFpbmVycy5tYXAoKGMpID0+ICh7XG4gICAgICAgIGlkOiBjLmlkLFxuICAgICAgICB4OiBNYXRoLnJvdW5kKGMueCksXG4gICAgICAgIHk6IE1hdGgucm91bmQoYy55KSxcbiAgICAgICAgaHA6IGMuaHAsXG4gICAgICAgIGdyb3VuZGVkOiBjLmdyb3VuZGVkLFxuICAgICAgfSkpLFxuICAgICAgc3VwcG9ydHM6IHRoaXMuc3VwcG9ydHMubWFwKChzKSA9PiAoe1xuICAgICAgICBpZDogcy5pZCxcbiAgICAgICAgeDogTWF0aC5yb3VuZChzLngpLFxuICAgICAgICB5OiBNYXRoLnJvdW5kKHMueSksXG4gICAgICAgIGhwOiBzLmhwLFxuICAgICAgICBncm91bmRlZDogcy5ncm91bmRlZCxcbiAgICAgIH0pKSxcbiAgICAgIGFybW9yZWRCbG9ja3M6IHRoaXMuYXJtb3JlZEJsb2Nrcy5tYXAoKGFiKSA9PiAoe1xuICAgICAgICBpZDogYWIuaWQsXG4gICAgICAgIHg6IE1hdGgucm91bmQoYWIueCksXG4gICAgICAgIHk6IE1hdGgucm91bmQoYWIueSksXG4gICAgICAgIGhwOiBhYi5ocCxcbiAgICAgICAgc3R5bGU6IGFiLnN0eWxlLFxuICAgICAgICBncm91bmRlZDogYWIuZ3JvdW5kZWQsXG4gICAgICB9KSksXG4gICAgICBiYXJyaWVyU2VnbWVudHM6IHRoaXMuYmFycmllclNlZ21lbnRzLm1hcCgoc2VnKSA9PiAoe1xuICAgICAgICBpZDogc2VnLmlkLFxuICAgICAgICBsZXZlbDogc2VnLmxldmVsLFxuICAgICAgICB4OiBNYXRoLnJvdW5kKHNlZy54KSxcbiAgICAgICAgeTogTWF0aC5yb3VuZChzZWcueSksXG4gICAgICAgIGhwOiBzZWcuaHAsXG4gICAgICAgIGdyb3VuZGVkOiBzZWcuZ3JvdW5kZWQsXG4gICAgICB9KSksXG4gICAgICBiYXJyZWxzOiB0aGlzLmJhcnJlbHMubWFwKChiKSA9PiB7XG4gICAgICAgIGNvbnN0IGdyb3VuZFkgPSBNYXRoLnJvdW5kKHRoaXMudGVycmFpbi5nZXRJbml0aWFsSGVpZ2h0KGIueCkpO1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIGlkOiBiLmlkLFxuICAgICAgICAgIHg6IE1hdGgucm91bmQoYi54KSxcbiAgICAgICAgICB5OiBNYXRoLnJvdW5kKGIueSksXG4gICAgICAgICAgZ3JvdW5kWSxcbiAgICAgICAgICBlbGV2YXRpb25BYm92ZUdyb3VuZDogTWF0aC5yb3VuZChncm91bmRZIC0gYi55KSxcbiAgICAgICAgICBncm91bmRlZDogYi5ncm91bmRlZCxcbiAgICAgICAgfTtcbiAgICAgIH0pLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IE1hdGgucm91bmQodGhpcy5wbGF5ZXIueCksXG4gICAgICAgIHk6IE1hdGgucm91bmQodGhpcy5wbGF5ZXIueSksXG4gICAgICAgIGhwOiBNYXRoLmNlaWwodGhpcy5wbGF5ZXIuaHApLFxuICAgICAgICBhbmdsZTogTWF0aC5yb3VuZCh0aGlzLnBsYXllci5iYXJyZWxBbmdsZURlZyksXG4gICAgICAgIGdyb3VuZGVkOiB0aGlzLnBsYXllci5ncm91bmRlZCxcbiAgICAgIH0sXG4gICAgICBlbmVteToge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKHRoaXMuZW5lbXkueCksXG4gICAgICAgIHk6IE1hdGgucm91bmQodGhpcy5lbmVteS55KSxcbiAgICAgICAgaHA6IE1hdGguY2VpbCh0aGlzLmVuZW15LmhwKSxcbiAgICAgICAgYW5nbGU6IE1hdGgucm91bmQodGhpcy5lbmVteS5iYXJyZWxBbmdsZURlZyksXG4gICAgICAgIGdyb3VuZGVkOiB0aGlzLmVuZW15Lmdyb3VuZGVkLFxuICAgICAgfSxcbiAgICAgIHByb2plY3RpbGU6IGZpcnN0UHJvalxuICAgICAgICA/IHtcbiAgICAgICAgICAgIGFjdGl2ZTogZmlyc3RQcm9qLmFjdGl2ZSxcbiAgICAgICAgICAgIHNoZWxsVHlwZTogZmlyc3RQcm9qLnNoZWxsVHlwZSxcbiAgICAgICAgICAgIGlzQm9tYmxldDogZmlyc3RQcm9qLmlzQm9tYmxldCxcbiAgICAgICAgICAgIHg6IE1hdGgucm91bmQoZmlyc3RQcm9qLngpLFxuICAgICAgICAgICAgeTogTWF0aC5yb3VuZChmaXJzdFByb2oueSksXG4gICAgICAgICAgICB2eDogTWF0aC5yb3VuZChmaXJzdFByb2oudngpLFxuICAgICAgICAgICAgdnk6IE1hdGgucm91bmQoZmlyc3RQcm9qLnZ5KSxcbiAgICAgICAgICAgIHJpY29jaGV0czogZmlyc3RQcm9qLnJpY29jaGV0Q291bnQsXG4gICAgICAgICAgfVxuICAgICAgICA6IG51bGwsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQYXVzZWQocDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gcDtcbiAgfVxuXG4gIHB1YmxpYyBzZXRUZXN0UGFyYW1zKFxuICAgIHBhcmFtczogUGFydGlhbDx7XG4gICAgICBwbGF5ZXJIcDogbnVtYmVyO1xuICAgICAgZW5lbXlIcDogbnVtYmVyO1xuICAgICAgZGlmZmljdWx0eTogQWlEaWZmaWN1bHR5O1xuICAgICAgd2luZEFjY2VsOiBudW1iZXI7XG4gICAgICBzZWxlY3RlZFdlYXBvbjogU2hlbGxUeXBlO1xuICAgICAgbWFwVmFyaWFudDogTWFwVmFyaWFudElkO1xuICAgIH0+LFxuICApOiB2b2lkIHtcbiAgICBpZiAocGFyYW1zLm1hcFZhcmlhbnQgIT09IHVuZGVmaW5lZCAmJiBwYXJhbXMubWFwVmFyaWFudCAhPT0gdGhpcy5jdXJyZW50VmFyaWFudCkge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy5yZXN0YXJ0TWF0Y2gocGFyYW1zLm1hcFZhcmlhbnQpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5jdXJyZW50VmFyaWFudCA9IHBhcmFtcy5tYXBWYXJpYW50O1xuICAgICAgICB0aGlzLmNsZWFyRHluYW1pY09iamVjdHMoKTtcbiAgICAgICAgdGhpcy5pbml0KCk7XG4gICAgICAgIHRoaXMuc2V0dXBCYXR0bGVmaWVsZCgpO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAocGFyYW1zLmRpZmZpY3VsdHkgIT09IHVuZGVmaW5lZCkgdGhpcy5zZXREaWZmaWN1bHR5KHBhcmFtcy5kaWZmaWN1bHR5KTtcbiAgICBpZiAocGFyYW1zLnNlbGVjdGVkV2VhcG9uICE9PSB1bmRlZmluZWQpIHRoaXMuc2VsZWN0UGxheWVyV2VhcG9uKHBhcmFtcy5zZWxlY3RlZFdlYXBvbik7XG4gICAgaWYgKHBhcmFtcy53aW5kQWNjZWwgIT09IHVuZGVmaW5lZCkge1xuICAgICAgdGhpcy53aW5kQWNjZWwgPSBQaGFzZXIuTWF0aC5DbGFtcChwYXJhbXMud2luZEFjY2VsLCAtV0lORF9BQ0NFTF9NQVgsIFdJTkRfQUNDRUxfTUFYKTtcbiAgICB9XG4gICAgaWYgKHBhcmFtcy5wbGF5ZXJIcCAhPT0gdW5kZWZpbmVkKSB0aGlzLnBsYXllci5ocCA9IHBhcmFtcy5wbGF5ZXJIcDtcbiAgICBpZiAocGFyYW1zLmVuZW15SHAgIT09IHVuZGVmaW5lZCkgdGhpcy5lbmVteS5ocCA9IHBhcmFtcy5lbmVteUhwO1xuICAgIGlmICh0aGlzLnBsYXllci5ocCA8PSAwIHx8IHRoaXMuZW5lbXkuaHAgPD0gMCkge1xuICAgICAgdGhpcy50cmlnZ2VyR2FtZU92ZXIoKTtcbiAgICB9XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5cbmV4cG9ydCBjbGFzcyBBdWRpb0NvbnRyb2xsZXIge1xuICBwcml2YXRlIHNjZW5lOiBQaGFzZXIuU2NlbmU7XG4gIHByaXZhdGUgbXV0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB1bmxvY2tlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgYW1iaWVuY2U/OiBQaGFzZXIuU291bmQuQmFzZVNvdW5kO1xuICBwcml2YXRlIGVuZ2luZVNvdW5kPzogUGhhc2VyLlNvdW5kLkJhc2VTb3VuZDtcbiAgcHJpdmF0ZSBsYXN0Q2xpY2tUaW1lID0gMDtcblxuICBjb25zdHJ1Y3RvcihzY2VuZTogUGhhc2VyLlNjZW5lKSB7XG4gICAgdGhpcy5zY2VuZSA9IHNjZW5lO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm11dGVkID0gbXV0ZWQ7XG4gICAgdGhpcy5zY2VuZS5zb3VuZC5tdXRlID0gbXV0ZWQ7XG4gICAgaWYgKG11dGVkKSB7XG4gICAgICB0aGlzLnN0b3BFbmdpbmUoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLnNldE11dGVkKCF0aGlzLm11dGVkKTtcbiAgICByZXR1cm4gdGhpcy5tdXRlZDtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEFtYmllbmNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnVubG9ja2VkKSB7XG4gICAgICBpZiAodGhpcy5hbWJpZW5jZSAmJiAhdGhpcy5hbWJpZW5jZS5pc1BsYXlpbmcgJiYgIXRoaXMubXV0ZWQpIHtcbiAgICAgICAgdGhpcy5hbWJpZW5jZS5wbGF5KHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0IH0pO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMudW5sb2NrZWQgPSB0cnVlO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBtZ3IgPSB0aGlzLnNjZW5lLnNvdW5kIGFzIFBoYXNlci5Tb3VuZC5XZWJBdWRpb1NvdW5kTWFuYWdlcjtcbiAgICAgIGlmIChtZ3IgJiYgJ2NvbnRleHQnIGluIG1nciAmJiBtZ3IuY29udGV4dCAmJiBtZ3IuY29udGV4dC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgdm9pZCBtZ3IuY29udGV4dC5yZXN1bWUoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGxiYWNrIGlmIFdlYkF1ZGlvIG1hbmFnZXIgdW5hdmFpbGFibGVcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY2VuZS5jYWNoZS5hdWRpby5leGlzdHMoJ2FtYmllbmNlJykpIHtcbiAgICAgIGlmICghdGhpcy5hbWJpZW5jZSkge1xuICAgICAgICB0aGlzLmFtYmllbmNlID0gdGhpcy5zY2VuZS5zb3VuZC5hZGQoJ2FtYmllbmNlJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQgfSk7XG4gICAgICB9XG4gICAgICBpZiAoIXRoaXMuYW1iaWVuY2UuaXNQbGF5aW5nKSB7XG4gICAgICAgIHRoaXMuYW1iaWVuY2UucGxheSh7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCB9KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheVNmeChrZXk6IHN0cmluZywgdm9sdW1lID0gMC43LCByYXRlID0gMS4wKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubXV0ZWQgfHwgIXRoaXMudW5sb2NrZWQpIHJldHVybjtcbiAgICBpZiAoIXRoaXMuc2NlbmUuY2FjaGUuYXVkaW8uZXhpc3RzKGtleSkpIHJldHVybjtcbiAgICB0aGlzLnNjZW5lLnNvdW5kLnBsYXkoa2V5LCB7IHZvbHVtZSwgcmF0ZSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VHVycmV0Q2xpY2sobm93TXM6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLm11dGVkIHx8ICF0aGlzLnVubG9ja2VkKSByZXR1cm47XG4gICAgaWYgKG5vd01zIC0gdGhpcy5sYXN0Q2xpY2tUaW1lIDwgNzUpIHJldHVybjtcbiAgICB0aGlzLmxhc3RDbGlja1RpbWUgPSBub3dNcztcbiAgICB0aGlzLnBsYXlTZngoJ3R1cnJldF9jbGljaycsIDAuMjgsIDAuOTQgKyBNYXRoLnJhbmRvbSgpICogMC4xNCk7XG4gIH1cblxuICBwdWJsaWMgc2V0RW5naW5lTW92aW5nKG1vdmluZzogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCB8fCB0aGlzLm11dGVkKSB7XG4gICAgICB0aGlzLnN0b3BFbmdpbmUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKG1vdmluZykge1xuICAgICAgaWYgKCF0aGlzLmVuZ2luZVNvdW5kICYmIHRoaXMuc2NlbmUuY2FjaGUuYXVkaW8uZXhpc3RzKCdlbmdpbmVfbG9vcCcpKSB7XG4gICAgICAgIHRoaXMuZW5naW5lU291bmQgPSB0aGlzLnNjZW5lLnNvdW5kLmFkZCgnZW5naW5lX2xvb3AnLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zMiB9KTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmVuZ2luZVNvdW5kICYmICF0aGlzLmVuZ2luZVNvdW5kLmlzUGxheWluZykge1xuICAgICAgICB0aGlzLmVuZ2luZVNvdW5kLnBsYXkoeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzIgfSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RvcEVuZ2luZSgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdG9wRW5naW5lKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmVuZ2luZVNvdW5kICYmIHRoaXMuZW5naW5lU291bmQuaXNQbGF5aW5nKSB7XG4gICAgICB0aGlzLmVuZ2luZVNvdW5kLnN0b3AoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZGVzdHJveSgpOiB2b2lkIHtcbiAgICB0aGlzLnN0b3BFbmdpbmUoKTtcbiAgICBpZiAodGhpcy5hbWJpZW5jZSkge1xuICAgICAgdGhpcy5hbWJpZW5jZS5zdG9wKCk7XG4gICAgICB0aGlzLmFtYmllbmNlLmRlc3Ryb3koKTtcbiAgICAgIHRoaXMuYW1iaWVuY2UgPSB1bmRlZmluZWQ7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQWlEaWZmaWN1bHR5LCBNYXRjaFN0YXRzLCBTY3JlZW5TdGF0ZSwgU2hlbGxUeXBlLCBUYW5rU3RhdGUsIFR1cm5QaGFzZSwgV2luZFN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBXRUFQT05fT1JERVIsIFdFQVBPTlMgfSBmcm9tICcuL3dlYXBvbnMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZENhbGxiYWNrcyB7XG4gIG9uU3RhcnRHYW1lOiAoKSA9PiB2b2lkO1xuICBvblBsYXlBZ2FpbjogKCkgPT4gdm9pZDtcbiAgb25TZWxlY3REaWZmaWN1bHR5OiAoZGlmZmljdWx0eTogQWlEaWZmaWN1bHR5KSA9PiB2b2lkO1xuICBvblNlbGVjdFdlYXBvbjogKHdlYXBvbjogU2hlbGxUeXBlKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IGJvb2xlYW47XG4gIG9uRmlyZVBvaW50ZXJEb3duOiAoKSA9PiB2b2lkO1xuICBvbkZpcmVQb2ludGVyVXA6ICgpID0+IHZvaWQ7XG4gIG9uQW5nbGVBZGp1c3Q6IChkZWx0YURlZzogbnVtYmVyKSA9PiB2b2lkO1xufVxuXG5jb25zdCBESUZGSUNVTFRZX0lORk86IFJlY29yZDxBaURpZmZpY3VsdHksIHsgbGFiZWw6IHN0cmluZzsgc3ViOiBzdHJpbmc7IGRlc2M6IHN0cmluZzsgY29sb3I6IG51bWJlciB9PiA9IHtcbiAgcmVjcnVpdDoge1xuICAgIGxhYmVsOiAnUkVDUlVJVCcsXG4gICAgc3ViOiAnRUFTWScsXG4gICAgZGVzYzogJ1JFQ1JVSVQgKEVBU1kpOiBXaWRlIHNob3Qgc3ByZWFkICBcdTIwMjIgIElnbm9yZXMgd2luZCAgXHUyMDIyICBNaW5pbWFsIG1vdmVtZW50JyxcbiAgICBjb2xvcjogMHg3Y2IzNDIsXG4gIH0sXG4gIHZldGVyYW46IHtcbiAgICBsYWJlbDogJ1ZFVEVSQU4nLFxuICAgIHN1YjogJ01FRElVTScsXG4gICAgZGVzYzogJ1ZFVEVSQU4gKE1FRElVTSk6IE1vZGVyYXRlIGFjY3VyYWN5ICBcdTIwMjIgIFBhcnRpYWwgd2luZCByZWFkICBcdTIwMjIgIEFkYXB0cycsXG4gICAgY29sb3I6IDB4ZTA5ZjNlLFxuICB9LFxuICBhY2U6IHtcbiAgICBsYWJlbDogJ0FDRScsXG4gICAgc3ViOiAnSEFSRCcsXG4gICAgZGVzYzogJ0FDRSAoSEFSRCk6IEZ1bGwgd2luZCBiYWxsaXN0aWNzICBcdTIwMjIgIE9ic3RhY2xlIGNsZWFyYW5jZSAgXHUyMDIyICBUYWN0aWNhbCBtb3ZlJyxcbiAgICBjb2xvcjogMHhlMzU0NDIsXG4gIH0sXG59O1xuXG5leHBvcnQgY2xhc3MgR2FtZUh1ZCB7XG4gIHByaXZhdGUgc2NlbmU6IFBoYXNlci5TY2VuZTtcbiAgcHJpdmF0ZSBjYjogSHVkQ2FsbGJhY2tzO1xuXG4gIHByaXZhdGUgcGxheWVyUGxhdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIHBsYXllclBsYXRlQmchOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcGxheWVySHBGaWxsITogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgcHJpdmF0ZSBwbGF5ZXJIcFRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICBwcml2YXRlIGVuZW15UGxhdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGVuZW15UGxhdGVCZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBlbmVteVRpdGxlVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGVuZW15SHBGaWxsITogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgcHJpdmF0ZSBlbmVteUhwVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgdHVybkJhbm5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgdHVybkJhbm5lckJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHR1cm5MYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHR1cm5TdWJMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHR1cm5UaW1lclRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB0dXJuVGltZXJUcm91Z2ghOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBwcml2YXRlIHR1cm5UaW1lckZpbGwhOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuXG4gIHByaXZhdGUgd2luZEJhZGdlITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSB3aW5kQmFkZ2VCZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB3aW5kQXJyb3dHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgd2luZFNwZWVkVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgbXV0ZUJ0biE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgbXV0ZUJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIG11dGVMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgY29udHJvbEJhciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgY29udHJvbEJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHdlYXBvbkJhciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgd2VhcG9uQ2FyZHMhOiBSZWNvcmQ8XG4gICAgU2hlbGxUeXBlLFxuICAgIHtcbiAgICAgIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgICAgIGJnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gICAgICBrZXlCYWRnZTogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gICAgICBuYW1lVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gICAgICBzdWJUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgICB9XG4gID47XG4gIHByaXZhdGUgYW5nbGVWYWx1ZVRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBhbmdsZU1pbnVzQnRuITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBhbmdsZVBsdXNCdG4hOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIHBvd2VyRmlsbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHByaXZhdGUgcG93ZXJMYXN0TWFya2VyITogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgcHJpdmF0ZSBwb3dlclBjdFRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBmaXJlQnRuITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBmaXJlQnRuQmchOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZmlyZUJ0blRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBjb250cm9sc0hpbnQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBmbGlnaHRQcm9tcHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGZsaWdodFByb21wdEJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZsaWdodFByb21wdFRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICBwcml2YXRlIHRpdGxlQmFja2Ryb3AhOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgdGl0bGVDYXJkITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHRpdGxlSGVhZGluZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHRpdGxlU3ViITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgZGlmZkJ1dHRvbnMhOiBSZWNvcmQ8XG4gICAgQWlEaWZmaWN1bHR5LFxuICAgIHtcbiAgICAgIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgICAgIGJnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gICAgICBsYWJlbDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gICAgICBzdWI6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICAgIH1cbiAgPjtcbiAgcHJpdmF0ZSBkaWZmRGVzY1RleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB0aXRsZVBpbGxzVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHN0YXJ0QnRuITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBzdGFydEJ0bkJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHN0YXJ0QnRuVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgZ29CYWNrZHJvcCE6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHByaXZhdGUgZ2FtZU92ZXJPdmVybGF5ITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBnb0NhcmQhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZ29UaXRsZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGdvU3VidGl0bGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBnb1N0YXRzVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHBsYXlBZ2FpbkJ0biE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgcGxheUFnYWluQmchOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcGxheUFnYWluVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgc2VsZWN0ZWREaWZmaWN1bHR5OiBBaURpZmZpY3VsdHkgPSAndmV0ZXJhbic7XG4gIHByaXZhdGUgc2VsZWN0ZWRXZWFwb246IFNoZWxsVHlwZSA9ICdoZSc7XG4gIHByaXZhdGUgbGFzdFNob3RQb3dlcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGFzdFBsYXllckFjdGl2ZTogYm9vbGVhbiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RFbmVteUFjdGl2ZTogYm9vbGVhbiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RCYW5uZXJDb2xvcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGFzdEZpcmVDaGFyZ2luZzogYm9vbGVhbiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RSZW5kZXJlZFdpbmRLZXkgPSAnJztcblxuICBjb25zdHJ1Y3RvcihzY2VuZTogUGhhc2VyLlNjZW5lLCBjYjogSHVkQ2FsbGJhY2tzLCBpbml0aWFsRGlmZmljdWx0eTogQWlEaWZmaWN1bHR5ID0gJ3ZldGVyYW4nKSB7XG4gICAgdGhpcy5zY2VuZSA9IHNjZW5lO1xuICAgIHRoaXMuY2IgPSBjYjtcbiAgICB0aGlzLnNlbGVjdGVkRGlmZmljdWx0eSA9IGluaXRpYWxEaWZmaWN1bHR5O1xuICAgIHRoaXMuY3JlYXRlRWxlbWVudHMoKTtcbiAgICB0aGlzLmxheW91dChzY2VuZS5zY2FsZS53aWR0aCwgc2NlbmUuc2NhbGUuaGVpZ2h0KTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRSb290T2JqZWN0cygpOiBQaGFzZXIuR2FtZU9iamVjdHMuR2FtZU9iamVjdFtdIHtcbiAgICByZXR1cm4gW1xuICAgICAgdGhpcy5wbGF5ZXJQbGF0ZSxcbiAgICAgIHRoaXMuZW5lbXlQbGF0ZSxcbiAgICAgIHRoaXMudHVybkJhbm5lcixcbiAgICAgIHRoaXMud2luZEJhZGdlLFxuICAgICAgdGhpcy5tdXRlQnRuLFxuICAgICAgdGhpcy5jb250cm9sQmFyLFxuICAgICAgdGhpcy5mbGlnaHRQcm9tcHQsXG4gICAgICB0aGlzLnRpdGxlQmFja2Ryb3AsXG4gICAgICB0aGlzLnRpdGxlT3ZlcmxheSxcbiAgICAgIHRoaXMuZ29CYWNrZHJvcCxcbiAgICAgIHRoaXMuZ2FtZU92ZXJPdmVybGF5LFxuICAgIF07XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUVsZW1lbnRzKCk6IHZvaWQge1xuICAgIGNvbnN0IGZvbnRGYW1pbHkgPSAnXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmJztcblxuICAgIC8vIFBsYXllciBQbGF0ZVxuICAgIHRoaXMucGxheWVyUGxhdGUgPSB0aGlzLnNjZW5lLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTAwKTtcbiAgICB0aGlzLnBsYXllclBsYXRlQmcgPSB0aGlzLnNjZW5lLmFkZC5ncmFwaGljcygpO1xuICAgIGNvbnN0IHBUaXRsZSA9IHRoaXMuc2NlbmUuYWRkXG4gICAgICAudGV4dCgxMiwgOCwgJ1lPVSAgXHUyMDIyICBJUk9OIFZBTkdVQVJEJywge1xuICAgICAgICBmb250RmFtaWx5LFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjOGZjMmY1JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAsIDApO1xuICAgIGNvbnN0IHBIcFRyb3VnaCA9IHRoaXMuc2NlbmUuYWRkLnJlY3RhbmdsZSgxMiwgMjcsIDEzNCwgMTQsIDB4MmQyNDFlKS5zZXRPcmlnaW4oMCwgMCk7XG4gICAgdGhpcy5wbGF5ZXJIcEZpbGwgPSB0aGlzLnNjZW5lLmFkZC5yZWN0YW5nbGUoMTMsIDI4LCAxMzIsIDEyLCAweDNhODJjOSkuc2V0T3JpZ2luKDAsIDApO1xuICAgIHRoaXMucGxheWVySHBUZXh0ID0gdGhpcy5zY2VuZS5hZGRcbiAgICAgIC50ZXh0KDIwNCwgMjcsICcxMDAgLyAxMDAnLCB7XG4gICAgICAgIGZvbnRGYW1pbHksXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmMmVhZGMnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMSwgMCk7XG4gICAgdGhpcy5wbGF5ZXJQbGF0ZS5hZGQoW1xuICAgICAgdGhpcy5wbGF5ZXJQbGF0ZUJnLFxuICAgICAgcFRpdGxlLFxuICAgICAgcEhwVHJvdWdoLFxuICAgICAgdGhpcy5wbGF5ZXJIcEZpbGwsXG4gICAgICB0aGlzLnBsYXllckhwVGV4dCxcbiAgICBdKTtcblxuICAgIC8vIEVuZW15IFBsYXRlXG4gICAgdGhpcy5lbmVteVBsYXRlID0gdGhpcy5zY2VuZS5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDEwMCk7XG4gICAgdGhpcy5lbmVteVBsYXRlQmcgPSB0aGlzLnNjZW5lLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMuZW5lbXlUaXRsZVRleHQgPSB0aGlzLnNjZW5lLmFkZFxuICAgICAgLnRleHQoMTIsIDgsICdBSSBcdTIwMjIgVkVURVJBTicsIHtcbiAgICAgICAgZm9udEZhbWlseSxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2VmOGY3NycsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwKTtcbiAgICBjb25zdCBlSHBUcm91Z2ggPSB0aGlzLnNjZW5lLmFkZC5yZWN0YW5nbGUoMTIsIDI3LCAxMzQsIDE0LCAweDJkMjQxZSkuc2V0T3JpZ2luKDAsIDApO1xuICAgIHRoaXMuZW5lbXlIcEZpbGwgPSB0aGlzLnNjZW5lLmFkZC5yZWN0YW5nbGUoMTMsIDI4LCAxMzIsIDEyLCAweGQ5NGIzYikuc2V0T3JpZ2luKDAsIDApO1xuICAgIHRoaXMuZW5lbXlIcFRleHQgPSB0aGlzLnNjZW5lLmFkZFxuICAgICAgLnRleHQoMjA0LCAyNywgJzEwMCAvIDEwMCcsIHtcbiAgICAgICAgZm9udEZhbWlseSxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2YyZWFkYycsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigxLCAwKTtcbiAgICB0aGlzLmVuZW15UGxhdGUuYWRkKFtcbiAgICAgIHRoaXMuZW5lbXlQbGF0ZUJnLFxuICAgICAgdGhpcy5lbmVteVRpdGxlVGV4dCxcbiAgICAgIGVIcFRyb3VnaCxcbiAgICAgIHRoaXMuZW5lbXlIcEZpbGwsXG4gICAgICB0aGlzLmVuZW15SHBUZXh0LFxuICAgIF0pO1xuXG4gICAgLy8gVHVybiBCYW5uZXIgd2l0aCBpbnRlZ3JhdGVkIFR1cm4gVGltZXJcbiAgICB0aGlzLnR1cm5CYW5uZXIgPSB0aGlzLnNjZW5lLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTAwKTtcbiAgICB0aGlzLnR1cm5CYW5uZXJCZyA9IHRoaXMuc2NlbmUuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy50dXJuTGFiZWwgPSB0aGlzLnNjZW5lLmFkZFxuICAgICAgLnRleHQoMCwgLTEzLCAnWU9VUiBUVVJOJywge1xuICAgICAgICBmb250RmFtaWx5LFxuICAgICAgICBmb250U2l6ZTogJzE3cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZjZkNDc4JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICB0aGlzLnR1cm5TdWJMYWJlbCA9IHRoaXMuc2NlbmUuYWRkXG4gICAgICAudGV4dCgtMTA2LCA4LCAnVFVSTiAxJywge1xuICAgICAgICBmb250RmFtaWx5LFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjYjhhOTlhJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAsIDAuNSk7XG4gICAgdGhpcy50dXJuVGltZXJUZXh0ID0gdGhpcy5zY2VuZS5hZGRcbiAgICAgIC50ZXh0KDEwNiwgOCwgJ1RJTUUgMjVzJywge1xuICAgICAgICBmb250RmFtaWx5LFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZjZkNDc4JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDEsIDAuNSk7XG4gICAgdGhpcy50dXJuVGltZXJUcm91Z2ggPSB0aGlzLnNjZW5lLmFkZC5yZWN0YW5nbGUoLTEwOCwgMjEsIDIxNiwgNSwgMHgyYjIyMWMpLnNldE9yaWdpbigwLCAwKTtcbiAgICB0aGlzLnR1cm5UaW1lckZpbGwgPSB0aGlzLnNjZW5lLmFkZC5yZWN0YW5nbGUoLTEwOCwgMjEsIDIxNiwgNSwgMHg1YjlmZTMpLnNldE9yaWdpbigwLCAwKTtcbiAgICB0aGlzLnR1cm5CYW5uZXIuYWRkKFtcbiAgICAgIHRoaXMudHVybkJhbm5lckJnLFxuICAgICAgdGhpcy50dXJuTGFiZWwsXG4gICAgICB0aGlzLnR1cm5TdWJMYWJlbCxcbiAgICAgIHRoaXMudHVyblRpbWVyVGV4dCxcbiAgICAgIHRoaXMudHVyblRpbWVyVHJvdWdoLFxuICAgICAgdGhpcy50dXJuVGltZXJGaWxsLFxuICAgIF0pO1xuXG4gICAgLy8gVG9wLXNjcmVlbiBXaW5kIEluZGljYXRvciBCYWRnZSAoY2VudGVyZWQgYmVsb3cgVHVybiBCYW5uZXIpXG4gICAgdGhpcy53aW5kQmFkZ2UgPSB0aGlzLnNjZW5lLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTAwKTtcbiAgICB0aGlzLndpbmRCYWRnZUJnID0gdGhpcy5zY2VuZS5hZGQuZ3JhcGhpY3MoKTtcbiAgICBjb25zdCB3aW5kVGFnID0gdGhpcy5zY2VuZS5hZGRcbiAgICAgIC50ZXh0KC05NCwgMCwgJ1dJTkQnLCB7XG4gICAgICAgIGZvbnRGYW1pbHksXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNhODlhOGQnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KTtcbiAgICB0aGlzLndpbmRBcnJvd0dmeCA9IHRoaXMuc2NlbmUuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy53aW5kU3BlZWRUZXh0ID0gdGhpcy5zY2VuZS5hZGRcbiAgICAgIC50ZXh0KDk0LCAwLCAnQ0FMTScsIHtcbiAgICAgICAgZm9udEZhbWlseSxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2YyZTZkNCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigxLCAwLjUpO1xuICAgIHRoaXMud2luZEJhZGdlLmFkZChbdGhpcy53aW5kQmFkZ2VCZywgd2luZFRhZywgdGhpcy53aW5kQXJyb3dHZngsIHRoaXMud2luZFNwZWVkVGV4dF0pO1xuXG4gICAgLy8gTXV0ZSBCdXR0b25cbiAgICB0aGlzLm11dGVCdG4gPSB0aGlzLnNjZW5lLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTAwKTtcbiAgICB0aGlzLm11dGVCZyA9IHRoaXMuc2NlbmUuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5tdXRlTGFiZWwgPSB0aGlzLnNjZW5lLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1NGWCBPTicsIHtcbiAgICAgICAgZm9udEZhbWlseSxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2U4ZGNjYicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy5tdXRlQnRuLmFkZChbdGhpcy5tdXRlQmcsIHRoaXMubXV0ZUxhYmVsXSk7XG4gICAgdGhpcy5tdXRlQnRuXG4gICAgICAuc2V0U2l6ZSg2OCwgMzIpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pXG4gICAgICAub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuY2Iub25Ub2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMubXV0ZUxhYmVsLnNldFRleHQobXV0ZWQgPyAnTVVURUQnIDogJ1NGWCBPTicpO1xuICAgICAgICB0aGlzLm11dGVMYWJlbC5zZXRDb2xvcihtdXRlZCA/ICcjZDg3MDVlJyA6ICcjZThkY2NiJyk7XG4gICAgICB9KTtcblxuICAgIC8vID09PSBCT1RUT00tQ0VOVEVSIENPTlRST0wgQkFSICsgV0VBUE9OIFNFTEVDVE9SID09PVxuICAgIHRoaXMuY29udHJvbEJhciA9IHRoaXMuc2NlbmUuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgxMDApO1xuXG4gICAgdGhpcy53ZWFwb25CYXIgPSB0aGlzLnNjZW5lLmFkZC5jb250YWluZXIoMCwgLTU4KTtcbiAgICB0aGlzLndlYXBvbkNhcmRzID0ge30gYXMgR2FtZUh1ZFsnd2VhcG9uQ2FyZHMnXTtcbiAgICBjb25zdCBjYXJkU3BhY2luZyA9IDE0NDtcbiAgICBjb25zdCBoYWxmU3BhbiA9IChXRUFQT05fT1JERVIubGVuZ3RoIC0gMSkgKiAwLjU7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBXRUFQT05fT1JERVIubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHdJZCA9IFdFQVBPTl9PUkRFUltpXTtcbiAgICAgIGNvbnN0IHNwZWMgPSBXRUFQT05TW3dJZF07XG4gICAgICBjb25zdCBjeCA9IChpIC0gaGFsZlNwYW4pICogY2FyZFNwYWNpbmc7XG4gICAgICBjb25zdCBjYXJkID0gdGhpcy5zY2VuZS5hZGQuY29udGFpbmVyKGN4LCAwKTtcbiAgICAgIGNvbnN0IGJnID0gdGhpcy5zY2VuZS5hZGQuZ3JhcGhpY3MoKTtcbiAgICAgIGNvbnN0IGtleUJhZGdlID0gdGhpcy5zY2VuZS5hZGRcbiAgICAgICAgLnRleHQoLTYzLCAwLCBgWyR7c3BlYy5rZXlIaW50fV1gLCB7XG4gICAgICAgICAgZm9udEZhbWlseSxcbiAgICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnI2I4YTk5YScsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMCwgMC41KTtcbiAgICAgIGNvbnN0IGljb24gPSB0aGlzLnNjZW5lLmFkZFxuICAgICAgICAuaW1hZ2UoLTMzLCAwLCBzcGVjLnRleHR1cmVLZXkpXG4gICAgICAgIC5zZXRTY2FsZSgwLjEwNSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgICBjb25zdCBuYW1lVGV4dCA9IHRoaXMuc2NlbmUuYWRkXG4gICAgICAgIC50ZXh0KC0xNiwgLTcsIHNwZWMubmFtZSwge1xuICAgICAgICAgIGZvbnRGYW1pbHksXG4gICAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNmMmU2ZDQnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAsIDAuNSk7XG4gICAgICBjb25zdCBzdWJUZXh0ID0gdGhpcy5zY2VuZS5hZGRcbiAgICAgICAgLnRleHQoLTE2LCA5LCBzcGVjLnN1YnRpdGxlLCB7XG4gICAgICAgICAgZm9udEZhbWlseSxcbiAgICAgICAgICBmb250U2l6ZTogJzlweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjYTg5YThkJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLCAwLjUpO1xuXG4gICAgICBjYXJkLmFkZChbYmcsIGtleUJhZGdlLCBpY29uLCBuYW1lVGV4dCwgc3ViVGV4dF0pO1xuICAgICAgY2FyZFxuICAgICAgICAuc2V0U2l6ZSgxMzgsIDQyKVxuICAgICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pXG4gICAgICAgIC5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5jYi5vblNlbGVjdFdlYXBvbih3SWQpO1xuICAgICAgICB9KTtcblxuICAgICAgdGhpcy53ZWFwb25CYXIuYWRkKGNhcmQpO1xuICAgICAgdGhpcy53ZWFwb25DYXJkc1t3SWRdID0geyBjb250YWluZXI6IGNhcmQsIGJnLCBrZXlCYWRnZSwgbmFtZVRleHQsIHN1YlRleHQgfTtcbiAgICB9XG5cbiAgICB0aGlzLmNvbnRyb2xCZyA9IHRoaXMuc2NlbmUuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5jb250cm9sQmcuZmlsbFN0eWxlKDB4MWIxNTExLCAwLjkpO1xuICAgIHRoaXMuY29udHJvbEJnLmxpbmVTdHlsZSgyLCAweDdjNjA0NywgMSk7XG4gICAgdGhpcy5jb250cm9sQmcuZmlsbFJvdW5kZWRSZWN0KC0yNzIsIC0zMCwgNTQ0LCA2MCwgMTApO1xuICAgIHRoaXMuY29udHJvbEJnLnN0cm9rZVJvdW5kZWRSZWN0KC0yNzIsIC0zMCwgNTQ0LCA2MCwgMTApO1xuXG4gICAgY29uc3QgYW5nbGVUYWcgPSB0aGlzLnNjZW5lLmFkZFxuICAgICAgLnRleHQoLTE5NSwgLTE0LCAnQkFSUkVMJywge1xuICAgICAgICBmb250RmFtaWx5LFxuICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjYTg5YThkJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgIHRoaXMuYW5nbGVWYWx1ZVRleHQgPSB0aGlzLnNjZW5lLmFkZFxuICAgICAgLnRleHQoLTE5NSwgNiwgJzQ1XHUwMEIwJywge1xuICAgICAgICBmb250RmFtaWx5LFxuICAgICAgICBmb250U2l6ZTogJzIwcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZjJlNmQwJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgIHRoaXMuYW5nbGVNaW51c0J0biA9IHRoaXMubWFrZVNtYWxsQnRuKC0yNDQsIDAsICctJywgKCkgPT4gdGhpcy5jYi5vbkFuZ2xlQWRqdXN0KC0yKSk7XG4gICAgdGhpcy5hbmdsZVBsdXNCdG4gPSB0aGlzLm1ha2VTbWFsbEJ0bigtMTQ2LCAwLCAnKycsICgpID0+IHRoaXMuY2Iub25BbmdsZUFkanVzdCgyKSk7XG5cbiAgICBjb25zdCBwd3JUYWcgPSB0aGlzLnNjZW5lLmFkZFxuICAgICAgLnRleHQoLTIyLCAtMTQsICdTSE9UIFBPV0VSJywge1xuICAgICAgICBmb250RmFtaWx5LFxuICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjYTg5YThkJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgIHRoaXMucG93ZXJQY3RUZXh0ID0gdGhpcy5zY2VuZS5hZGRcbiAgICAgIC50ZXh0KDY4LCAtMTQsICdSRUFEWScsIHtcbiAgICAgICAgZm9udEZhbWlseSxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2Y2ZDQ3OCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigxLCAwLjUpO1xuXG4gICAgY29uc3QgcG93ZXJUcm91Z2ggPSB0aGlzLnNjZW5lLmFkZC5yZWN0YW5nbGUoLTk1LCAtMiwgMTY2LCAxNiwgMHgyYjIyMWMpLnNldE9yaWdpbigwLCAwKS5zZXRTdHJva2VTdHlsZSgxLCAweDVjNGEzYyk7XG4gICAgdGhpcy5wb3dlckZpbGwgPSB0aGlzLnNjZW5lLmFkZC5yZWN0YW5nbGUoLTkzLCAwLCAxNjIsIDEyLCAweGUwYTgzNikuc2V0T3JpZ2luKDAsIDApLnNldFNjYWxlKDAsIDEpO1xuICAgIHRoaXMucG93ZXJMYXN0TWFya2VyID0gdGhpcy5zY2VuZS5hZGQucmVjdGFuZ2xlKC05NSwgNiwgMywgMTgsIDB4ZmZmZmZmLCAwLjkpLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgdGhpcy5maXJlQnRuID0gdGhpcy5zY2VuZS5hZGQuY29udGFpbmVyKDE2NiwgMCk7XG4gICAgdGhpcy5maXJlQnRuQmcgPSB0aGlzLnNjZW5lLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMuZHJhd0ZpcmVCdG4oZmFsc2UpO1xuICAgIHRoaXMuZmlyZUJ0blRleHQgPSB0aGlzLnNjZW5lLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0hPTEQgVE8gRklSRScsIHtcbiAgICAgICAgZm9udEZhbWlseSxcbiAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzFiMTMwZScsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy5maXJlQnRuLmFkZChbdGhpcy5maXJlQnRuQmcsIHRoaXMuZmlyZUJ0blRleHRdKTtcbiAgICB0aGlzLmZpcmVCdG5cbiAgICAgIC5zZXRTaXplKDEzNCwgNDQpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pXG4gICAgICAub24oJ3BvaW50ZXJkb3duJywgKCkgPT4gdGhpcy5jYi5vbkZpcmVQb2ludGVyRG93bigpKVxuICAgICAgLm9uKCdwb2ludGVydXAnLCAoKSA9PiB0aGlzLmNiLm9uRmlyZVBvaW50ZXJVcCgpKVxuICAgICAgLm9uKCdwb2ludGVyb3V0JywgKCkgPT4gdGhpcy5jYi5vbkZpcmVQb2ludGVyVXAoKSk7XG5cbiAgICB0aGlzLmNvbnRyb2xzSGludCA9IHRoaXMuc2NlbmUuYWRkXG4gICAgICAudGV4dCgwLCA0NCwgJ0EvRCBNb3ZlICBcdTIwMjIgIFcvUyBBaW0gIFx1MjAyMiAgMS00IFNoZWxsICBcdTIwMjIgIEhvbGQgU1BBQ0UgdG8gRmlyZScsIHtcbiAgICAgICAgZm9udEZhbWlseSxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2Q4Y2JiOCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXRTaGFkb3coMCwgMiwgJ3JnYmEoMCwwLDAsMC44NSknLCAzKTtcblxuICAgIHRoaXMuY29udHJvbEJhci5hZGQoW1xuICAgICAgdGhpcy53ZWFwb25CYXIsXG4gICAgICB0aGlzLmNvbnRyb2xCZyxcbiAgICAgIGFuZ2xlVGFnLFxuICAgICAgdGhpcy5hbmdsZVZhbHVlVGV4dCxcbiAgICAgIHRoaXMuYW5nbGVNaW51c0J0bixcbiAgICAgIHRoaXMuYW5nbGVQbHVzQnRuLFxuICAgICAgcHdyVGFnLFxuICAgICAgdGhpcy5wb3dlclBjdFRleHQsXG4gICAgICBwb3dlclRyb3VnaCxcbiAgICAgIHRoaXMucG93ZXJGaWxsLFxuICAgICAgdGhpcy5wb3dlckxhc3RNYXJrZXIsXG4gICAgICB0aGlzLmZpcmVCdG4sXG4gICAgICB0aGlzLmNvbnRyb2xzSGludCxcbiAgICBdKTtcbiAgICB0aGlzLnJlZnJlc2hXZWFwb25DYXJkcyhmYWxzZSk7XG5cbiAgICAvLyBNaWQtZmxpZ2h0IHNjYXR0ZXIgc3BsaXQgcHJvbXB0XG4gICAgdGhpcy5mbGlnaHRQcm9tcHQgPSB0aGlzLnNjZW5lLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTAwKS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLmZsaWdodFByb21wdEJnID0gdGhpcy5zY2VuZS5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmZsaWdodFByb21wdEJnLmZpbGxTdHlsZSgweDFmMTYxMSwgMC45KTtcbiAgICB0aGlzLmZsaWdodFByb21wdEJnLmxpbmVTdHlsZSgyLCAweGZmN2I0NywgMSk7XG4gICAgdGhpcy5mbGlnaHRQcm9tcHRCZy5maWxsUm91bmRlZFJlY3QoLTE3NiwgLTE4LCAzNTIsIDM2LCA4KTtcbiAgICB0aGlzLmZsaWdodFByb21wdEJnLnN0cm9rZVJvdW5kZWRSZWN0KC0xNzYsIC0xOCwgMzUyLCAzNiwgOCk7XG4gICAgdGhpcy5mbGlnaHRQcm9tcHRUZXh0ID0gdGhpcy5zY2VuZS5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdQUkVTUyBTUEFDRSBPUiBDTElDSyBUTyBTUExJVCBTSEVMTCEnLCB7XG4gICAgICAgIGZvbnRGYW1pbHksXG4gICAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmZmIwODgnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgIHRoaXMuZmxpZ2h0UHJvbXB0LmFkZChbdGhpcy5mbGlnaHRQcm9tcHRCZywgdGhpcy5mbGlnaHRQcm9tcHRUZXh0XSk7XG5cbiAgICAvLyA9PT0gVElUTEUgT1ZFUkxBWSA9PT1cbiAgICB0aGlzLnRpdGxlQmFja2Ryb3AgPSB0aGlzLnNjZW5lLmFkZC5yZWN0YW5nbGUoMCwgMCwgMTI4MCwgNzIwLCAweDExMGMwOSwgMC40NSkuc2V0T3JpZ2luKDAsIDApLnNldERlcHRoKDE5OSk7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSB0aGlzLnNjZW5lLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMjAwKTtcbiAgICB0aGlzLnRpdGxlQ2FyZCA9IHRoaXMuc2NlbmUuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy50aXRsZUNhcmQuZmlsbFN0eWxlKDB4MWYxNzEzLCAwLjkyKTtcbiAgICB0aGlzLnRpdGxlQ2FyZC5saW5lU3R5bGUoMywgMHhiODc2MzgsIDEpO1xuICAgIHRoaXMudGl0bGVDYXJkLmZpbGxSb3VuZGVkUmVjdCgtMjk2LCAtMTY2LCA1OTIsIDMzMiwgMTIpO1xuICAgIHRoaXMudGl0bGVDYXJkLnN0cm9rZVJvdW5kZWRSZWN0KC0yOTYsIC0xNjYsIDU5MiwgMzMyLCAxMik7XG5cbiAgICB0aGlzLnRpdGxlSGVhZGluZyA9IHRoaXMuc2NlbmUuYWRkXG4gICAgICAudGV4dCgwLCAtMTE4LCAnSVJPTiBBUlRJTExFUlkgRFVFTCcsIHtcbiAgICAgICAgZm9udEZhbWlseSxcbiAgICAgICAgZm9udFNpemU6ICc0MHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2YyZDA4NCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXRTaGFkb3coMCwgNCwgJ3JnYmEoMCwwLDAsMC44NSknLCA2KTtcblxuICAgIHRoaXMudGl0bGVTdWIgPSB0aGlzLnNjZW5lLmFkZFxuICAgICAgLnRleHQoMCwgLTc4LCAnVFVSTi1CQVNFRCBTQ1JBUCBZQVJEIFRBTksgQ09NQkFUJywge1xuICAgICAgICBmb250RmFtaWx5LFxuICAgICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjYzhiYmE4JyxcbiAgICAgICAgbGV0dGVyU3BhY2luZzogMixcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgIGNvbnN0IGRpZmZIZWFkZXIgPSB0aGlzLnNjZW5lLmFkZFxuICAgICAgLnRleHQoMCwgLTQ0LCAnU0VMRUNUIEFJIE9QUE9ORU5UIERJRkZJQ1VMVFknLCB7XG4gICAgICAgIGZvbnRGYW1pbHksXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNhODlhOGQnLFxuICAgICAgICBsZXR0ZXJTcGFjaW5nOiAxLjUsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICB0aGlzLmRpZmZCdXR0b25zID0ge30gYXMgR2FtZUh1ZFsnZGlmZkJ1dHRvbnMnXTtcbiAgICBjb25zdCBkaWZmczogQWlEaWZmaWN1bHR5W10gPSBbJ3JlY3J1aXQnLCAndmV0ZXJhbicsICdhY2UnXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGRpZmZzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBkaWZmID0gZGlmZnNbaV07XG4gICAgICBjb25zdCBpbmZvID0gRElGRklDVUxUWV9JTkZPW2RpZmZdO1xuICAgICAgY29uc3QgYnggPSAoaSAtIDEpICogMTcyO1xuICAgICAgY29uc3QgYnkgPSAtNjtcbiAgICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuc2NlbmUuYWRkLmNvbnRhaW5lcihieCwgYnkpO1xuICAgICAgY29uc3QgYmcgPSB0aGlzLnNjZW5lLmFkZC5ncmFwaGljcygpO1xuICAgICAgY29uc3QgbGFiZWwgPSB0aGlzLnNjZW5lLmFkZFxuICAgICAgICAudGV4dCgwLCAtNywgaW5mby5sYWJlbCwge1xuICAgICAgICAgIGZvbnRGYW1pbHksXG4gICAgICAgICAgZm9udFNpemU6ICcxNnB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNmMmU2ZDQnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICAgIGNvbnN0IHN1YiA9IHRoaXMuc2NlbmUuYWRkXG4gICAgICAgIC50ZXh0KDAsIDEyLCBpbmZvLnN1Yiwge1xuICAgICAgICAgIGZvbnRGYW1pbHksXG4gICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNiOGE5OWEnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICAgIGNvbnRhaW5lci5hZGQoW2JnLCBsYWJlbCwgc3ViXSk7XG4gICAgICBjb250YWluZXJcbiAgICAgICAgLnNldFNpemUoMTU2LCA0OClcbiAgICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KVxuICAgICAgICAub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuc2V0RGlmZmljdWx0eShkaWZmKTtcbiAgICAgICAgICB0aGlzLmNiLm9uU2VsZWN0RGlmZmljdWx0eShkaWZmKTtcbiAgICAgICAgfSk7XG4gICAgICB0aGlzLmRpZmZCdXR0b25zW2RpZmZdID0geyBjb250YWluZXIsIGJnLCBsYWJlbCwgc3ViIH07XG4gICAgfVxuXG4gICAgdGhpcy5kaWZmRGVzY1RleHQgPSB0aGlzLnNjZW5lLmFkZFxuICAgICAgLnRleHQoMCwgMzQsIERJRkZJQ1VMVFlfSU5GT1t0aGlzLnNlbGVjdGVkRGlmZmljdWx0eV0uZGVzYywge1xuICAgICAgICBmb250RmFtaWx5LFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZGZkMmMyJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgIHRoaXMudGl0bGVQaWxsc1RleHQgPSB0aGlzLnNjZW5lLmFkZFxuICAgICAgLnRleHQoMCwgNjQsICdBL0QgTU9WRSAgIFx1MjAyMiAgIFcvUyBBSU0gICBcdTIwMjIgICAxLTQgU0hFTEwgICBcdTIwMjIgICBIT0xEIFNQQUNFIEZJUkUnLCB7XG4gICAgICAgIGZvbnRGYW1pbHksXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNlNTlmNWMnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgdGhpcy5zdGFydEJ0biA9IHRoaXMuc2NlbmUuYWRkLmNvbnRhaW5lcigwLCAxMTgpO1xuICAgIHRoaXMuc3RhcnRCdG5CZyA9IHRoaXMuc2NlbmUuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5kcmF3UHJpbWFyeUJ0bih0aGlzLnN0YXJ0QnRuQmcsIDIyNCwgNTAsIGZhbHNlKTtcbiAgICB0aGlzLnN0YXJ0QnRuVGV4dCA9IHRoaXMuc2NlbmUuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnU1RBUlQgQkFUVExFJywge1xuICAgICAgICBmb250RmFtaWx5LFxuICAgICAgICBmb250U2l6ZTogJzIwcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjMWIxMjBjJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICB0aGlzLnN0YXJ0QnRuLmFkZChbdGhpcy5zdGFydEJ0bkJnLCB0aGlzLnN0YXJ0QnRuVGV4dF0pO1xuICAgIHRoaXMuc3RhcnRCdG5cbiAgICAgIC5zZXRTaXplKDIyNCwgNTApXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pXG4gICAgICAub24oJ3BvaW50ZXJvdmVyJywgKCkgPT4gdGhpcy5kcmF3UHJpbWFyeUJ0bih0aGlzLnN0YXJ0QnRuQmcsIDIyNCwgNTAsIHRydWUpKVxuICAgICAgLm9uKCdwb2ludGVyb3V0JywgKCkgPT4gdGhpcy5kcmF3UHJpbWFyeUJ0bih0aGlzLnN0YXJ0QnRuQmcsIDIyNCwgNTAsIGZhbHNlKSlcbiAgICAgIC5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB0aGlzLmNiLm9uU3RhcnRHYW1lKCkpO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkuYWRkKFtcbiAgICAgIHRoaXMudGl0bGVDYXJkLFxuICAgICAgdGhpcy50aXRsZUhlYWRpbmcsXG4gICAgICB0aGlzLnRpdGxlU3ViLFxuICAgICAgZGlmZkhlYWRlcixcbiAgICAgIHRoaXMuZGlmZkJ1dHRvbnMucmVjcnVpdC5jb250YWluZXIsXG4gICAgICB0aGlzLmRpZmZCdXR0b25zLnZldGVyYW4uY29udGFpbmVyLFxuICAgICAgdGhpcy5kaWZmQnV0dG9ucy5hY2UuY29udGFpbmVyLFxuICAgICAgdGhpcy5kaWZmRGVzY1RleHQsXG4gICAgICB0aGlzLnRpdGxlUGlsbHNUZXh0LFxuICAgICAgdGhpcy5zdGFydEJ0bixcbiAgICBdKTtcbiAgICB0aGlzLnJlZnJlc2hEaWZmaWN1bHR5QnV0dG9ucygpO1xuXG4gICAgLy8gPT09IEdBTUUgT1ZFUiBPVkVSTEFZID09PVxuICAgIHRoaXMuZ29CYWNrZHJvcCA9IHRoaXMuc2NlbmUuYWRkLnJlY3RhbmdsZSgwLCAwLCAxMjgwLCA3MjAsIDB4MGYwYjA5LCAwLjU4KS5zZXRPcmlnaW4oMCwgMCkuc2V0RGVwdGgoMjA5KS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLmdhbWVPdmVyT3ZlcmxheSA9IHRoaXMuc2NlbmUuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgyMTApLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuZ29DYXJkID0gdGhpcy5zY2VuZS5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmdvQ2FyZC5maWxsU3R5bGUoMHgxZjE3MTMsIDAuOTQpO1xuICAgIHRoaXMuZ29DYXJkLmxpbmVTdHlsZSgzLCAweGM3ODAzYywgMSk7XG4gICAgdGhpcy5nb0NhcmQuZmlsbFJvdW5kZWRSZWN0KC0yNjAsIC0xMjgsIDUyMCwgMjU2LCAxMik7XG4gICAgdGhpcy5nb0NhcmQuc3Ryb2tlUm91bmRlZFJlY3QoLTI2MCwgLTEyOCwgNTIwLCAyNTYsIDEyKTtcblxuICAgIHRoaXMuZ29UaXRsZSA9IHRoaXMuc2NlbmUuYWRkXG4gICAgICAudGV4dCgwLCAtNzgsICdWSUNUT1JZJywge1xuICAgICAgICBmb250RmFtaWx5LFxuICAgICAgICBmb250U2l6ZTogJzQ0cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZjJkMDg0JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldFNoYWRvdygwLCA0LCAncmdiYSgwLDAsMCwwLjg1KScsIDYpO1xuXG4gICAgdGhpcy5nb1N1YnRpdGxlID0gdGhpcy5zY2VuZS5hZGRcbiAgICAgIC50ZXh0KDAsIC0zNCwgJ0VORU1ZIFRBTksgU0hBVFRFUkVEIElOVE8gU0NSQVAnLCB7XG4gICAgICAgIGZvbnRGYW1pbHksXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNkNGM4YjgnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgdGhpcy5nb1N0YXRzVGV4dCA9IHRoaXMuc2NlbmUuYWRkXG4gICAgICAudGV4dCgwLCAxNCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseSxcbiAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgY29sb3I6ICcjZjJlNmQ0JyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICBsaW5lU3BhY2luZzogNixcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgIHRoaXMucGxheUFnYWluQnRuID0gdGhpcy5zY2VuZS5hZGQuY29udGFpbmVyKDAsIDg2KTtcbiAgICB0aGlzLnBsYXlBZ2FpbkJnID0gdGhpcy5zY2VuZS5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmRyYXdQcmltYXJ5QnRuKHRoaXMucGxheUFnYWluQmcsIDIyMCwgNTIsIGZhbHNlKTtcbiAgICB0aGlzLnBsYXlBZ2FpblRleHQgPSB0aGlzLnNjZW5lLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1BMQVkgQUdBSU4nLCB7XG4gICAgICAgIGZvbnRGYW1pbHksXG4gICAgICAgIGZvbnRTaXplOiAnMjBweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyMxYjEyMGMnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgIHRoaXMucGxheUFnYWluQnRuLmFkZChbdGhpcy5wbGF5QWdhaW5CZywgdGhpcy5wbGF5QWdhaW5UZXh0XSk7XG4gICAgdGhpcy5wbGF5QWdhaW5CdG5cbiAgICAgIC5zZXRTaXplKDIyMCwgNTIpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pXG4gICAgICAub24oJ3BvaW50ZXJvdmVyJywgKCkgPT4gdGhpcy5kcmF3UHJpbWFyeUJ0bih0aGlzLnBsYXlBZ2FpbkJnLCAyMjAsIDUyLCB0cnVlKSlcbiAgICAgIC5vbigncG9pbnRlcm91dCcsICgpID0+IHRoaXMuZHJhd1ByaW1hcnlCdG4odGhpcy5wbGF5QWdhaW5CZywgMjIwLCA1MiwgZmFsc2UpKVxuICAgICAgLm9uKCdwb2ludGVyZG93bicsICgpID0+IHRoaXMuY2Iub25QbGF5QWdhaW4oKSk7XG5cbiAgICB0aGlzLmdhbWVPdmVyT3ZlcmxheS5hZGQoW1xuICAgICAgdGhpcy5nb0NhcmQsXG4gICAgICB0aGlzLmdvVGl0bGUsXG4gICAgICB0aGlzLmdvU3VidGl0bGUsXG4gICAgICB0aGlzLmdvU3RhdHNUZXh0LFxuICAgICAgdGhpcy5wbGF5QWdhaW5CdG4sXG4gICAgXSk7XG5cbiAgICB0aGlzLnBsYXllclBsYXRlLnNldFNjcm9sbEZhY3RvcigwLCAwLCB0cnVlKTtcbiAgICB0aGlzLmVuZW15UGxhdGUuc2V0U2Nyb2xsRmFjdG9yKDAsIDAsIHRydWUpO1xuICAgIHRoaXMudHVybkJhbm5lci5zZXRTY3JvbGxGYWN0b3IoMCwgMCwgdHJ1ZSk7XG4gICAgdGhpcy53aW5kQmFkZ2Uuc2V0U2Nyb2xsRmFjdG9yKDAsIDAsIHRydWUpO1xuICAgIHRoaXMubXV0ZUJ0bi5zZXRTY3JvbGxGYWN0b3IoMCwgMCwgdHJ1ZSk7XG4gICAgdGhpcy5jb250cm9sQmFyLnNldFNjcm9sbEZhY3RvcigwLCAwLCB0cnVlKTtcbiAgICB0aGlzLndlYXBvbkJhci5zZXRTY3JvbGxGYWN0b3IoMCwgMCwgdHJ1ZSk7XG4gICAgZm9yIChjb25zdCB3SWQgb2YgV0VBUE9OX09SREVSKSB7XG4gICAgICB0aGlzLndlYXBvbkNhcmRzW3dJZF0uY29udGFpbmVyLnNldFNjcm9sbEZhY3RvcigwLCAwLCB0cnVlKTtcbiAgICB9XG4gICAgdGhpcy5hbmdsZU1pbnVzQnRuLnNldFNjcm9sbEZhY3RvcigwLCAwLCB0cnVlKTtcbiAgICB0aGlzLmFuZ2xlUGx1c0J0bi5zZXRTY3JvbGxGYWN0b3IoMCwgMCwgdHJ1ZSk7XG4gICAgdGhpcy5maXJlQnRuLnNldFNjcm9sbEZhY3RvcigwLCAwLCB0cnVlKTtcbiAgICB0aGlzLmZsaWdodFByb21wdC5zZXRTY3JvbGxGYWN0b3IoMCwgMCwgdHJ1ZSk7XG4gICAgdGhpcy50aXRsZUJhY2tkcm9wLnNldFNjcm9sbEZhY3RvcigwLCAwKTtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5zZXRTY3JvbGxGYWN0b3IoMCwgMCwgdHJ1ZSk7XG4gICAgZm9yIChjb25zdCBkIG9mIGRpZmZzKSB7XG4gICAgICB0aGlzLmRpZmZCdXR0b25zW2RdLmNvbnRhaW5lci5zZXRTY3JvbGxGYWN0b3IoMCwgMCwgdHJ1ZSk7XG4gICAgfVxuICAgIHRoaXMuc3RhcnRCdG4uc2V0U2Nyb2xsRmFjdG9yKDAsIDAsIHRydWUpO1xuICAgIHRoaXMuZ29CYWNrZHJvcC5zZXRTY3JvbGxGYWN0b3IoMCwgMCk7XG4gICAgdGhpcy5nYW1lT3Zlck92ZXJsYXkuc2V0U2Nyb2xsRmFjdG9yKDAsIDAsIHRydWUpO1xuICAgIHRoaXMucGxheUFnYWluQnRuLnNldFNjcm9sbEZhY3RvcigwLCAwLCB0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXREaWZmaWN1bHR5KGRpZmZpY3VsdHk6IEFpRGlmZmljdWx0eSk6IHZvaWQge1xuICAgIHRoaXMuc2VsZWN0ZWREaWZmaWN1bHR5ID0gZGlmZmljdWx0eTtcbiAgICB0aGlzLnJlZnJlc2hEaWZmaWN1bHR5QnV0dG9ucygpO1xuICB9XG5cbiAgcHVibGljIHNldE1hcE5hbWUobWFwTmFtZTogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudGl0bGVTdWIpIHtcbiAgICAgIHRoaXMudGl0bGVTdWIuc2V0VGV4dChgU0VDVE9SOiAke21hcE5hbWV9ICBcdTIwMjIgIFNDUkFQIFlBUkQgVEFOSyBDT01CQVRgKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0V2VhcG9uKHdlYXBvbjogU2hlbGxUeXBlLCBsb2NrZWQgPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMuc2VsZWN0ZWRXZWFwb24gPSB3ZWFwb247XG4gICAgdGhpcy5yZWZyZXNoV2VhcG9uQ2FyZHMobG9ja2VkKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaFdlYXBvbkNhcmRzKGxvY2tlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICghdGhpcy53ZWFwb25DYXJkcykgcmV0dXJuO1xuICAgIGZvciAoY29uc3Qgd0lkIG9mIFdFQVBPTl9PUkRFUikge1xuICAgICAgY29uc3QgY2FyZCA9IHRoaXMud2VhcG9uQ2FyZHNbd0lkXTtcbiAgICAgIGNvbnN0IHNwZWMgPSBXRUFQT05TW3dJZF07XG4gICAgICBjb25zdCBhY3RpdmUgPSB3SWQgPT09IHRoaXMuc2VsZWN0ZWRXZWFwb247XG5cbiAgICAgIGNhcmQuYmcuY2xlYXIoKTtcbiAgICAgIGNhcmQuYmcuZmlsbFN0eWxlKGFjdGl2ZSA/IDB4MmYyNDFjIDogMHgxYTE0MTAsIGFjdGl2ZSA/IDAuOTYgOiAwLjg4KTtcbiAgICAgIGNhcmQuYmcubGluZVN0eWxlKGFjdGl2ZSA/IDIuNSA6IDEuNSwgYWN0aXZlID8gc3BlYy5jb2xvck51bSA6IDB4NWM0YTNjLCBsb2NrZWQgJiYgIWFjdGl2ZSA/IDAuNSA6IDEpO1xuICAgICAgY2FyZC5iZy5maWxsUm91bmRlZFJlY3QoLTY5LCAtMjEsIDEzOCwgNDIsIDcpO1xuICAgICAgY2FyZC5iZy5zdHJva2VSb3VuZGVkUmVjdCgtNjksIC0yMSwgMTM4LCA0MiwgNyk7XG5cbiAgICAgIGlmIChhY3RpdmUpIHtcbiAgICAgICAgY2FyZC5iZy5maWxsU3R5bGUoc3BlYy5jb2xvck51bSwgMC4xNik7XG4gICAgICAgIGNhcmQuYmcuZmlsbFJvdW5kZWRSZWN0KC02NywgLTE5LCAxMzQsIDM4LCA2KTtcbiAgICAgIH1cblxuICAgICAgY2FyZC5rZXlCYWRnZS5zZXRDb2xvcihhY3RpdmUgPyBzcGVjLmNvbG9ySGV4IDogJyM4ZDdkNzAnKTtcbiAgICAgIGNhcmQubmFtZVRleHQuc2V0Q29sb3IoYWN0aXZlID8gJyNmZmYzZGMnIDogJyNjZmMyYjInKTtcbiAgICAgIGNhcmQuc3ViVGV4dC5zZXRDb2xvcihhY3RpdmUgPyBzcGVjLmNvbG9ySGV4IDogJyM4ZTgwNzMnKTtcbiAgICAgIGNhcmQuY29udGFpbmVyLnNldEFscGhhKGxvY2tlZCAmJiAhYWN0aXZlID8gMC41NSA6IDEpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaERpZmZpY3VsdHlCdXR0b25zKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5kaWZmQnV0dG9ucykgcmV0dXJuO1xuICAgIGNvbnN0IGRpZmZzOiBBaURpZmZpY3VsdHlbXSA9IFsncmVjcnVpdCcsICd2ZXRlcmFuJywgJ2FjZSddO1xuICAgIGZvciAoY29uc3QgZCBvZiBkaWZmcykge1xuICAgICAgY29uc3QgYnRuID0gdGhpcy5kaWZmQnV0dG9uc1tkXTtcbiAgICAgIGNvbnN0IGluZm8gPSBESUZGSUNVTFRZX0lORk9bZF07XG4gICAgICBjb25zdCBhY3RpdmUgPSBkID09PSB0aGlzLnNlbGVjdGVkRGlmZmljdWx0eTtcbiAgICAgIGJ0bi5iZy5jbGVhcigpO1xuICAgICAgYnRuLmJnLmZpbGxTdHlsZShhY3RpdmUgPyBpbmZvLmNvbG9yIDogMHgyYTIxMWIsIGFjdGl2ZSA/IDAuOTUgOiAwLjkpO1xuICAgICAgYnRuLmJnLmxpbmVTdHlsZSgyLCBhY3RpdmUgPyAweGZmZTRhMCA6IDB4NmY1YjRhLCAxKTtcbiAgICAgIGJ0bi5iZy5maWxsUm91bmRlZFJlY3QoLTc4LCAtMjQsIDE1NiwgNDgsIDgpO1xuICAgICAgYnRuLmJnLnN0cm9rZVJvdW5kZWRSZWN0KC03OCwgLTI0LCAxNTYsIDQ4LCA4KTtcbiAgICAgIGJ0bi5sYWJlbC5zZXRDb2xvcihhY3RpdmUgPyAnIzE4MTEwYicgOiAnI2YyZTZkNCcpO1xuICAgICAgYnRuLnN1Yi5zZXRDb2xvcihhY3RpdmUgPyAnIzJjMWQxMicgOiAnIzljOGM3ZScpO1xuICAgIH1cbiAgICB0aGlzLmRpZmZEZXNjVGV4dC5zZXRUZXh0KERJRkZJQ1VMVFlfSU5GT1t0aGlzLnNlbGVjdGVkRGlmZmljdWx0eV0uZGVzYyk7XG4gICAgdGhpcy5lbmVteVRpdGxlVGV4dC5zZXRUZXh0KGBBSSAgXHUyMDIyICAke0RJRkZJQ1VMVFlfSU5GT1t0aGlzLnNlbGVjdGVkRGlmZmljdWx0eV0ubGFiZWx9YCk7XG4gIH1cblxuICBwcml2YXRlIG1ha2VTbWFsbEJ0bih4OiBudW1iZXIsIHk6IG51bWJlciwgbGFiZWw6IHN0cmluZywgb25DbGljazogKCkgPT4gdm9pZCk6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXIge1xuICAgIGNvbnN0IGMgPSB0aGlzLnNjZW5lLmFkZC5jb250YWluZXIoeCwgeSk7XG4gICAgY29uc3QgYmcgPSB0aGlzLnNjZW5lLmFkZC5ncmFwaGljcygpO1xuICAgIGJnLmZpbGxTdHlsZSgweDNhMmYyOCwgMSk7XG4gICAgYmcubGluZVN0eWxlKDIsIDB4OGY3NDU4LCAxKTtcbiAgICBiZy5maWxsUm91bmRlZFJlY3QoLTE0LCAtMTQsIDI4LCAyOCwgNSk7XG4gICAgYmcuc3Ryb2tlUm91bmRlZFJlY3QoLTE0LCAtMTQsIDI4LCAyOCwgNSk7XG4gICAgY29uc3QgdHh0ID0gdGhpcy5zY2VuZS5hZGRcbiAgICAgIC50ZXh0KDAsIC0xLCBsYWJlbCwge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxOHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2YyZTZkNCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgYy5hZGQoW2JnLCB0eHRdKTtcbiAgICBjLnNldFNpemUoMjgsIDI4KS5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSkub24oJ3BvaW50ZXJkb3duJywgb25DbGljayk7XG4gICAgcmV0dXJuIGM7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQcmltYXJ5QnRuKGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcywgdzogbnVtYmVyLCBoOiBudW1iZXIsIGhvdmVyOiBib29sZWFuKTogdm9pZCB7XG4gICAgZy5jbGVhcigpO1xuICAgIGcuZmlsbFN0eWxlKGhvdmVyID8gMHhmNmMzNTggOiAweGUwOWYzZSwgMSk7XG4gICAgZy5saW5lU3R5bGUoMywgMHgyNjE5MTAsIDEpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KC13IC8gMiwgLWggLyAyLCB3LCBoLCA4KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KC13IC8gMiwgLWggLyAyLCB3LCBoLCA4KTtcbiAgICBnLmxpbmVTdHlsZSgyLCBob3ZlciA/IDB4ZmZlNGEwIDogMHhmNGM0NzIsIDAuNyk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdCgtdyAvIDIgKyAzLCAtaCAvIDIgKyAzLCB3IC0gNiwgaCAtIDYsIDYpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RmlyZUJ0bihjaGFyZ2luZzogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuZmlyZUJ0bkJnLmNsZWFyKCk7XG4gICAgdGhpcy5maXJlQnRuQmcuZmlsbFN0eWxlKGNoYXJnaW5nID8gMHhmZjcwNDMgOiAweGU1OWMzOCwgMSk7XG4gICAgdGhpcy5maXJlQnRuQmcubGluZVN0eWxlKDIsIDB4MjYxYTEyLCAxKTtcbiAgICB0aGlzLmZpcmVCdG5CZy5maWxsUm91bmRlZFJlY3QoLTY3LCAtMjIsIDEzNCwgNDQsIDcpO1xuICAgIHRoaXMuZmlyZUJ0bkJnLnN0cm9rZVJvdW5kZWRSZWN0KC02NywgLTIyLCAxMzQsIDQ0LCA3KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BsYXRlQmcoZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLCB3OiBudW1iZXIsIGg6IG51bWJlciwgYm9yZGVyQ29sb3I6IG51bWJlcik6IHZvaWQge1xuICAgIGcuY2xlYXIoKTtcbiAgICBnLmZpbGxTdHlsZSgweDFhMTUxMiwgMC44OCk7XG4gICAgZy5saW5lU3R5bGUoMiwgYm9yZGVyQ29sb3IsIDEpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KDAsIDAsIHcsIGgsIDgpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoMCwgMCwgdywgaCwgOCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdUdXJuQmFubmVyQm94KGJvcmRlckNvbG9yOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnR1cm5CYW5uZXJCZy5jbGVhcigpO1xuICAgIHRoaXMudHVybkJhbm5lckJnLmZpbGxTdHlsZSgweDFjMTYxMiwgMC44OCk7XG4gICAgdGhpcy50dXJuQmFubmVyQmcubGluZVN0eWxlKDIsIGJvcmRlckNvbG9yLCAxKTtcbiAgICB0aGlzLnR1cm5CYW5uZXJCZy5maWxsUm91bmRlZFJlY3QoLTEyNCwgLTI4LCAyNDgsIDYwLCA4KTtcbiAgICB0aGlzLnR1cm5CYW5uZXJCZy5zdHJva2VSb3VuZGVkUmVjdCgtMTI0LCAtMjgsIDI0OCwgNjAsIDgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3V2luZEluZGljYXRvcih3aW5kOiBXaW5kU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBrZXkgPSBgJHt3aW5kLmRpcmVjdGlvbn06JHt3aW5kLnNwZWVkTXBofWA7XG4gICAgaWYgKGtleSA9PT0gdGhpcy5sYXN0UmVuZGVyZWRXaW5kS2V5KSByZXR1cm47XG4gICAgdGhpcy5sYXN0UmVuZGVyZWRXaW5kS2V5ID0ga2V5O1xuXG4gICAgY29uc3QgYWJzTXBoID0gd2luZC5zcGVlZE1waDtcbiAgICBjb25zdCBpc0NhbG0gPSB3aW5kLmRpcmVjdGlvbiA9PT0gJ2NhbG0nIHx8IGFic01waCA9PT0gMDtcbiAgICBjb25zdCBjb2xvck51bSA9IGlzQ2FsbVxuICAgICAgPyAweDljOGM3ZVxuICAgICAgOiBhYnNNcGggPCA5XG4gICAgICAgID8gMHhhOWNiNjJcbiAgICAgICAgOiBhYnNNcGggPCAxN1xuICAgICAgICAgID8gMHhmNmQ0NzhcbiAgICAgICAgICA6IDB4ZmY3MDQzO1xuICAgIGNvbnN0IGNvbG9ySGV4ID0gaXNDYWxtXG4gICAgICA/ICcjYjhhOTlhJ1xuICAgICAgOiBhYnNNcGggPCA5XG4gICAgICAgID8gJyNiOGUwNmMnXG4gICAgICAgIDogYWJzTXBoIDwgMTdcbiAgICAgICAgICA/ICcjZjZkNDc4J1xuICAgICAgICAgIDogJyNmZjgyNWMnO1xuXG4gICAgdGhpcy53aW5kQmFkZ2VCZy5jbGVhcigpO1xuICAgIHRoaXMud2luZEJhZGdlQmcuZmlsbFN0eWxlKDB4MWMxNjEyLCAwLjkpO1xuICAgIHRoaXMud2luZEJhZGdlQmcubGluZVN0eWxlKDIsIGlzQ2FsbSA/IDB4NWM0ZjQyIDogY29sb3JOdW0sIDAuOTUpO1xuICAgIHRoaXMud2luZEJhZGdlQmcuZmlsbFJvdW5kZWRSZWN0KC0xMDgsIC0xNCwgMjE2LCAyOCwgNyk7XG4gICAgdGhpcy53aW5kQmFkZ2VCZy5zdHJva2VSb3VuZGVkUmVjdCgtMTA4LCAtMTQsIDIxNiwgMjgsIDcpO1xuXG4gICAgdGhpcy53aW5kQXJyb3dHZnguY2xlYXIoKTtcbiAgICBpZiAoaXNDYWxtKSB7XG4gICAgICB0aGlzLndpbmRBcnJvd0dmeC5saW5lU3R5bGUoMi41LCAweDljOGM3ZSwgMC45KTtcbiAgICAgIHRoaXMud2luZEFycm93R2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy53aW5kQXJyb3dHZngubW92ZVRvKC0xOCwgMCk7XG4gICAgICB0aGlzLndpbmRBcnJvd0dmeC5saW5lVG8oMTQsIDApO1xuICAgICAgdGhpcy53aW5kQXJyb3dHZnguc3Ryb2tlUGF0aCgpO1xuICAgICAgdGhpcy53aW5kQXJyb3dHZnguZmlsbFN0eWxlKDB4OWM4YzdlLCAxKTtcbiAgICAgIHRoaXMud2luZEFycm93R2Z4LmZpbGxDaXJjbGUoLTIsIDAsIDMuNSk7XG4gICAgICB0aGlzLndpbmRTcGVlZFRleHQuc2V0VGV4dCgnQ0FMTScpLnNldENvbG9yKCcjYjhhOTlhJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGRpciA9IHdpbmQuZGlyZWN0aW9uID09PSAncmlnaHQnID8gMSA6IC0xO1xuICAgICAgY29uc3Qgc3RyZW5ndGgwMSA9IFBoYXNlci5NYXRoLkNsYW1wKGFic01waCAvIDI0LCAwLjI1LCAxKTtcbiAgICAgIGNvbnN0IGhhbGZMZW4gPSAxNCArIE1hdGgucm91bmQoc3RyZW5ndGgwMSAqIDIwKTsgLy8gMTkuLjM0IHB4IGhhbGYtc3BhbiAtPiAzOC4uNjggcHggYXJyb3dcbiAgICAgIGNvbnN0IGNlbnRlclggPSAtNjtcbiAgICAgIGNvbnN0IHRhaWxYID0gY2VudGVyWCAtIGRpciAqIGhhbGZMZW47XG4gICAgICBjb25zdCB0aXBYID0gY2VudGVyWCArIGRpciAqIGhhbGZMZW47XG5cbiAgICAgIC8vIERhcmsgb3V0bGluZSBiZWhpbmQgYXJyb3cgZm9yIGhpZ2ggY29udHJhc3RcbiAgICAgIHRoaXMud2luZEFycm93R2Z4LmxpbmVTdHlsZSg1LCAweDEwMGMwOSwgMC44NSk7XG4gICAgICB0aGlzLndpbmRBcnJvd0dmeC5iZWdpblBhdGgoKTtcbiAgICAgIHRoaXMud2luZEFycm93R2Z4Lm1vdmVUbyh0YWlsWCwgMCk7XG4gICAgICB0aGlzLndpbmRBcnJvd0dmeC5saW5lVG8odGlwWCAtIGRpciAqIDUsIDApO1xuICAgICAgdGhpcy53aW5kQXJyb3dHZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAvLyBDb2xvcmVkIHNoYWZ0XG4gICAgICB0aGlzLndpbmRBcnJvd0dmeC5saW5lU3R5bGUoMywgY29sb3JOdW0sIDEpO1xuICAgICAgdGhpcy53aW5kQXJyb3dHZnguYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLndpbmRBcnJvd0dmeC5tb3ZlVG8odGFpbFgsIDApO1xuICAgICAgdGhpcy53aW5kQXJyb3dHZngubGluZVRvKHRpcFggLSBkaXIgKiA1LCAwKTtcbiAgICAgIHRoaXMud2luZEFycm93R2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgICAgLy8gQ3Jpc3AgdHJpYW5ndWxhciBhcnJvd2hlYWRcbiAgICAgIHRoaXMud2luZEFycm93R2Z4LmZpbGxTdHlsZShjb2xvck51bSwgMSk7XG4gICAgICB0aGlzLndpbmRBcnJvd0dmeC5maWxsVHJpYW5nbGUoXG4gICAgICAgIHRpcFgsXG4gICAgICAgIDAsXG4gICAgICAgIHRpcFggLSBkaXIgKiAxMSxcbiAgICAgICAgLTYsXG4gICAgICAgIHRpcFggLSBkaXIgKiAxMSxcbiAgICAgICAgNixcbiAgICAgICk7XG5cbiAgICAgIC8vIFNwZWVkIGNoZXZyb24gdGlja3Mgb24gdGFpbCBmb3Igc3Ryb25nIHdpbmRcbiAgICAgIGlmIChhYnNNcGggPj0gMTIpIHtcbiAgICAgICAgdGhpcy53aW5kQXJyb3dHZngubGluZVN0eWxlKDIsIGNvbG9yTnVtLCAwLjg1KTtcbiAgICAgICAgdGhpcy53aW5kQXJyb3dHZnguYmVnaW5QYXRoKCk7XG4gICAgICAgIHRoaXMud2luZEFycm93R2Z4Lm1vdmVUbyh0YWlsWCArIGRpciAqIDQsIC00KTtcbiAgICAgICAgdGhpcy53aW5kQXJyb3dHZngubGluZVRvKHRhaWxYICsgZGlyICogOCwgMCk7XG4gICAgICAgIHRoaXMud2luZEFycm93R2Z4LmxpbmVUbyh0YWlsWCArIGRpciAqIDQsIDQpO1xuICAgICAgICB0aGlzLndpbmRBcnJvd0dmeC5zdHJva2VQYXRoKCk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMud2luZFNwZWVkVGV4dC5zZXRUZXh0KGAke2Fic01waH0gTVBIYCkuc2V0Q29sb3IoY29sb3JIZXgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBsYXlvdXQodmlld1c6IG51bWJlciwgdmlld0g6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHBhZCA9IE1hdGgubWF4KDEyLCBNYXRoLm1pbigyMCwgTWF0aC5yb3VuZCh2aWV3VyAqIDAuMDE4KSkpO1xuICAgIGNvbnN0IGNvbXBhY3QgPSB2aWV3VyA8IDkwMCB8fCB2aWV3SCA8IDQ4MDtcblxuICAgIHRoaXMucGxheWVyUGxhdGUuc2V0UG9zaXRpb24ocGFkLCBwYWQpO1xuICAgIHRoaXMucGxheWVyUGxhdGUuc2V0U2NhbGUoY29tcGFjdCA/IDAuODIgOiAxKTtcblxuICAgIGNvbnN0IHBsYXRlVyA9IDIxNjtcbiAgICBjb25zdCBtdXRlVyA9IDY4O1xuICAgIGNvbnN0IHNjYWxlRSA9IGNvbXBhY3QgPyAwLjgyIDogMTtcbiAgICB0aGlzLm11dGVCdG4uc2V0UG9zaXRpb24odmlld1cgLSBwYWQgLSBtdXRlVyAvIDIsIHBhZCArIDE4KTtcbiAgICB0aGlzLm11dGVCZy5jbGVhcigpO1xuICAgIHRoaXMubXV0ZUJnLmZpbGxTdHlsZSgweDIxMWExNiwgMC44OCk7XG4gICAgdGhpcy5tdXRlQmcubGluZVN0eWxlKDIsIDB4NmY1YjRhLCAxKTtcbiAgICB0aGlzLm11dGVCZy5maWxsUm91bmRlZFJlY3QoLW11dGVXIC8gMiwgLTE2LCBtdXRlVywgMzIsIDYpO1xuICAgIHRoaXMubXV0ZUJnLnN0cm9rZVJvdW5kZWRSZWN0KC1tdXRlVyAvIDIsIC0xNiwgbXV0ZVcsIDMyLCA2KTtcblxuICAgIGlmICh2aWV3VyA8IDY0MCkge1xuICAgICAgdGhpcy5lbmVteVBsYXRlLnNldFBvc2l0aW9uKHZpZXdXIC0gcGFkIC0gcGxhdGVXICogc2NhbGVFLCBwYWQgKyA0Mik7XG4gICAgICB0aGlzLnR1cm5CYW5uZXIuc2V0UG9zaXRpb24odmlld1cgKiAwLjUsIHBhZCArIDk2KTtcbiAgICAgIHRoaXMudHVybkJhbm5lci5zZXRTY2FsZSgwLjg2KTtcbiAgICAgIHRoaXMud2luZEJhZGdlLnNldFBvc2l0aW9uKHZpZXdXICogMC41LCBwYWQgKyAxNDApO1xuICAgICAgdGhpcy53aW5kQmFkZ2Uuc2V0U2NhbGUoMC44Nik7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZW5lbXlQbGF0ZS5zZXRQb3NpdGlvbih2aWV3VyAtIHBhZCAtIG11dGVXIC0gMTAgLSBwbGF0ZVcgKiBzY2FsZUUsIHBhZCk7XG4gICAgICBjb25zdCBiYW5uZXJTY2FsZSA9IGNvbXBhY3QgPyAwLjgyIDogMTtcbiAgICAgIGNvbnN0IGJhbm5lclkgPSBwYWQgKyAoY29tcGFjdCA/IDI1IDogMjkpO1xuICAgICAgdGhpcy50dXJuQmFubmVyLnNldFBvc2l0aW9uKHZpZXdXICogMC41LCBiYW5uZXJZKTtcbiAgICAgIHRoaXMudHVybkJhbm5lci5zZXRTY2FsZShiYW5uZXJTY2FsZSk7XG4gICAgICB0aGlzLndpbmRCYWRnZS5zZXRQb3NpdGlvbih2aWV3VyAqIDAuNSwgYmFubmVyWSArIChjb21wYWN0ID8gNDIgOiA1MCkpO1xuICAgICAgdGhpcy53aW5kQmFkZ2Uuc2V0U2NhbGUoYmFubmVyU2NhbGUpO1xuICAgIH1cbiAgICB0aGlzLmVuZW15UGxhdGUuc2V0U2NhbGUoc2NhbGVFKTtcblxuICAgIGNvbnN0IGJhclNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5taW4oKHZpZXdXIC0gMjApIC8gNTc2LCB2aWV3SCAvIDQ2MCksIDAuNTYsIDEpO1xuICAgIHRoaXMuY29udHJvbEJhci5zZXRTY2FsZShiYXJTY2FsZSk7XG4gICAgdGhpcy5jb250cm9sQmFyLnNldFBvc2l0aW9uKHZpZXdXICogMC41LCB2aWV3SCAtIE1hdGgucm91bmQoNTggKiBiYXJTY2FsZSkgLSAxMCk7XG5cbiAgICB0aGlzLmZsaWdodFByb21wdC5zZXRTY2FsZShiYXJTY2FsZSk7XG4gICAgdGhpcy5mbGlnaHRQcm9tcHQuc2V0UG9zaXRpb24odmlld1cgKiAwLjUsIHZpZXdIIC0gTWF0aC5yb3VuZCgzNCAqIGJhclNjYWxlKSAtIDEwKTtcblxuICAgIHRoaXMudGl0bGVCYWNrZHJvcC5zZXRTaXplKHZpZXdXLCB2aWV3SCk7XG4gICAgdGhpcy5nb0JhY2tkcm9wLnNldFNpemUodmlld1csIHZpZXdIKTtcblxuICAgIGNvbnN0IG1vZGFsU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLm1pbih2aWV3VyAvIDY4MCwgdmlld0ggLyA0MjApLCAwLjU4LCAxKTtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5zZXRQb3NpdGlvbih2aWV3VyAqIDAuNSwgdmlld0ggKiAwLjUpLnNldFNjYWxlKG1vZGFsU2NhbGUpO1xuICAgIHRoaXMuZ2FtZU92ZXJPdmVybGF5LnNldFBvc2l0aW9uKHZpZXdXICogMC41LCB2aWV3SCAqIDAuNSkuc2V0U2NhbGUobW9kYWxTY2FsZSk7XG4gIH1cblxuICBwdWJsaWMgc2V0TGFzdFNob3RQb3dlcihwb3dlcjAxOiBudW1iZXIgfCBudWxsKTogdm9pZCB7XG4gICAgdGhpcy5sYXN0U2hvdFBvd2VyID0gcG93ZXIwMTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVTdGF0ZShcbiAgICBzY3JlZW46IFNjcmVlblN0YXRlLFxuICAgIHBoYXNlOiBUdXJuUGhhc2UsXG4gICAgdHVybk51bWJlcjogbnVtYmVyLFxuICAgIHR1cm5UaW1lTGVmdDogbnVtYmVyLFxuICAgIHR1cm5UaW1lTWF4OiBudW1iZXIsXG4gICAgcGxheWVyOiBUYW5rU3RhdGUsXG4gICAgZW5lbXk6IFRhbmtTdGF0ZSxcbiAgICBjaGFyZ2VQb3dlcjAxOiBudW1iZXIsXG4gICAgaXNDaGFyZ2luZzogYm9vbGVhbixcbiAgICBzdGF0czogTWF0Y2hTdGF0cyxcbiAgICB3aW5kOiBXaW5kU3RhdGUsXG4gICAgZGlmZmljdWx0eTogQWlEaWZmaWN1bHR5LFxuICAgIHNlbGVjdGVkV2VhcG9uOiBTaGVsbFR5cGUsXG4gICAgYWlXZWFwb246IFNoZWxsVHlwZSxcbiAgICBzaG93U3BsaXRIaW50OiBib29sZWFuLFxuICApOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zZWxlY3RlZERpZmZpY3VsdHkgIT09IGRpZmZpY3VsdHkpIHtcbiAgICAgIHRoaXMuc2V0RGlmZmljdWx0eShkaWZmaWN1bHR5KTtcbiAgICB9XG5cbiAgICBjb25zdCBzaG93VGl0bGUgPSBzY3JlZW4gPT09ICd0aXRsZSc7XG4gICAgY29uc3Qgc2hvd0dvID0gc2NyZWVuID09PSAnZ2FtZW92ZXInO1xuICAgIGNvbnN0IHNob3dQbGF5ID0gc2NyZWVuICE9PSAndGl0bGUnO1xuICAgIHRoaXMudGl0bGVCYWNrZHJvcC5zZXRWaXNpYmxlKHNob3dUaXRsZSk7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuc2V0VmlzaWJsZShzaG93VGl0bGUpO1xuICAgIHRoaXMuZ29CYWNrZHJvcC5zZXRWaXNpYmxlKHNob3dHbyk7XG4gICAgdGhpcy5nYW1lT3Zlck92ZXJsYXkuc2V0VmlzaWJsZShzaG93R28pO1xuICAgIHRoaXMucGxheWVyUGxhdGUuc2V0VmlzaWJsZShzaG93UGxheSk7XG4gICAgdGhpcy5lbmVteVBsYXRlLnNldFZpc2libGUoc2hvd1BsYXkpO1xuICAgIHRoaXMudHVybkJhbm5lci5zZXRWaXNpYmxlKHNob3dQbGF5KTtcbiAgICB0aGlzLndpbmRCYWRnZS5zZXRWaXNpYmxlKHNob3dQbGF5KTtcbiAgICB0aGlzLm11dGVCdG4uc2V0VmlzaWJsZShzaG93UGxheSk7XG4gICAgdGhpcy5jb250cm9sQmFyLnNldFZpc2libGUoc2NyZWVuID09PSAncGxheWluZycgJiYgcGhhc2UgPT09ICdwbGF5ZXJfYWltJyk7XG4gICAgdGhpcy5mbGlnaHRQcm9tcHQuc2V0VmlzaWJsZShzY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBwaGFzZSA9PT0gJ3BsYXllcl9wcm9qZWN0aWxlJyAmJiBzaG93U3BsaXRIaW50KTtcblxuICAgIGlmIChzaG93R28pIHtcbiAgICAgIGNvbnN0IHdvbiA9IHN0YXRzLndpbm5lciA9PT0gJ3BsYXllcic7XG4gICAgICBjb25zdCBkaWZmTGFiZWwgPSBESUZGSUNVTFRZX0lORk9bc3RhdHMuZGlmZmljdWx0eV0ubGFiZWw7XG4gICAgICB0aGlzLmdvVGl0bGUuc2V0VGV4dCh3b24gPyAnVklDVE9SWScgOiAnREVGRUFUJyk7XG4gICAgICB0aGlzLmdvVGl0bGUuc2V0Q29sb3Iod29uID8gJyNmMmQwODQnIDogJyNlNDY5NTgnKTtcbiAgICAgIHRoaXMuZ29TdWJ0aXRsZS5zZXRUZXh0KFxuICAgICAgICB3b24gPyBgQUkgKCR7ZGlmZkxhYmVsfSkgU0hBVFRFUkVEIElOVE8gU0NSQVBgIDogYERFRkVBVEVEIEJZICR7ZGlmZkxhYmVsfSBBSWAsXG4gICAgICApO1xuICAgICAgdGhpcy5nb1N0YXRzVGV4dC5zZXRUZXh0KFxuICAgICAgICBgRGlmZmljdWx0eTogJHtkaWZmTGFiZWx9ICAgXHUyMDIyICAgVHVybnM6ICR7c3RhdHMudHVybnN9ICAgXHUyMDIyICAgU2hvdHM6ICR7c3RhdHMucGxheWVyU2hvdHN9XFxuYCArXG4gICAgICAgICAgYERpcmVjdCBIaXRzOiAke3N0YXRzLnBsYXllckRpcmVjdEhpdHN9ICAgXHUyMDIyICAgRGFtYWdlIERlYWx0OiAke01hdGgucm91bmQoc3RhdHMucGxheWVyRGFtYWdlRGVhbHQpfWAsXG4gICAgICApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgdGhpcy5kcmF3V2luZEluZGljYXRvcih3aW5kKTtcblxuICAgIGNvbnN0IHBsYXllckFjdGl2ZSA9IHBoYXNlID09PSAncGxheWVyX2FpbScgfHwgcGhhc2UgPT09ICdwbGF5ZXJfcHJvamVjdGlsZSc7XG4gICAgaWYgKHRoaXMubGFzdFBsYXllckFjdGl2ZSAhPT0gcGxheWVyQWN0aXZlKSB7XG4gICAgICB0aGlzLmxhc3RQbGF5ZXJBY3RpdmUgPSBwbGF5ZXJBY3RpdmU7XG4gICAgICB0aGlzLmRyYXdQbGF0ZUJnKHRoaXMucGxheWVyUGxhdGVCZywgMjE2LCA1NCwgcGxheWVyQWN0aXZlID8gMHg1YjlmZTMgOiAweDVjNGY0Mik7XG4gICAgfVxuXG4gICAgY29uc3QgcEhwUmF0aW8gPSBQaGFzZXIuTWF0aC5DbGFtcChwbGF5ZXIuaHAgLyBwbGF5ZXIubWF4SHAsIDAsIDEpO1xuICAgIHRoaXMucGxheWVySHBGaWxsLnNldEZpbGxTdHlsZShwSHBSYXRpbyA+IDAuMzUgPyAweDNhODJjOSA6IDB4ZDk0ODM2KTtcbiAgICB0aGlzLnBsYXllckhwRmlsbC5zZXRTY2FsZShwSHBSYXRpbywgMSk7XG4gICAgdGhpcy5wbGF5ZXJIcFRleHQuc2V0VGV4dChgJHtNYXRoLmNlaWwocGxheWVyLmhwKX0gLyAke3BsYXllci5tYXhIcH1gKTtcblxuICAgIGNvbnN0IGVuZW15QWN0aXZlID0gcGhhc2UgPT09ICdhaV90dXJuJyB8fCBwaGFzZSA9PT0gJ2FpX3Byb2plY3RpbGUnO1xuICAgIGlmICh0aGlzLmxhc3RFbmVteUFjdGl2ZSAhPT0gZW5lbXlBY3RpdmUpIHtcbiAgICAgIHRoaXMubGFzdEVuZW15QWN0aXZlID0gZW5lbXlBY3RpdmU7XG4gICAgICB0aGlzLmRyYXdQbGF0ZUJnKHRoaXMuZW5lbXlQbGF0ZUJnLCAyMTYsIDU0LCBlbmVteUFjdGl2ZSA/IDB4ZTQ2YjU2IDogMHg1YzRmNDIpO1xuICAgIH1cblxuICAgIGNvbnN0IGVIcFJhdGlvID0gUGhhc2VyLk1hdGguQ2xhbXAoZW5lbXkuaHAgLyBlbmVteS5tYXhIcCwgMCwgMSk7XG4gICAgdGhpcy5lbmVteUhwRmlsbC5zZXRTY2FsZShlSHBSYXRpbywgMSk7XG4gICAgdGhpcy5lbmVteUhwVGV4dC5zZXRUZXh0KGAke01hdGguY2VpbChlbmVteS5ocCl9IC8gJHtlbmVteS5tYXhIcH1gKTtcblxuICAgIGxldCBiYW5uZXJDb2xvciA9IDB4N2M2ODU1O1xuICAgIGlmIChwaGFzZSA9PT0gJ3BsYXllcl9haW0nKSB7XG4gICAgICBiYW5uZXJDb2xvciA9IHR1cm5UaW1lTGVmdCA8PSA1ID8gMHhlMzU0NDIgOiAweDViOWZlMztcbiAgICAgIHRoaXMudHVybkxhYmVsLnNldFRleHQoJ1lPVVIgVFVSTicpLnNldENvbG9yKCcjYTZkNGZmJyk7XG4gICAgfSBlbHNlIGlmIChwaGFzZSA9PT0gJ3BsYXllcl9wcm9qZWN0aWxlJyB8fCBwaGFzZSA9PT0gJ2FpX3Byb2plY3RpbGUnKSB7XG4gICAgICBiYW5uZXJDb2xvciA9IDB4ZTVhMjQ1O1xuICAgICAgdGhpcy50dXJuTGFiZWwuc2V0VGV4dCgnU0hFTEwgSU4gRkxJR0hUJykuc2V0Q29sb3IoJyNmZmQ0ODAnKTtcbiAgICB9IGVsc2UgaWYgKHBoYXNlID09PSAnYWlfdHVybicpIHtcbiAgICAgIGJhbm5lckNvbG9yID0gMHhkOTU5NDg7XG4gICAgICB0aGlzLnR1cm5MYWJlbC5zZXRUZXh0KCdFTkVNWSBUVVJOJykuc2V0Q29sb3IoJyNmZjlkOGYnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50dXJuTGFiZWwuc2V0VGV4dCgnU0VUVExJTkcnKS5zZXRDb2xvcignI2RmZDJjMicpO1xuICAgIH1cbiAgICBpZiAodGhpcy5sYXN0QmFubmVyQ29sb3IgIT09IGJhbm5lckNvbG9yKSB7XG4gICAgICB0aGlzLmxhc3RCYW5uZXJDb2xvciA9IGJhbm5lckNvbG9yO1xuICAgICAgdGhpcy5kcmF3VHVybkJhbm5lckJveChiYW5uZXJDb2xvcik7XG4gICAgfVxuXG4gICAgY29uc3QgYWN0aXZlU2hlbGwgPVxuICAgICAgcGhhc2UgPT09ICdhaV90dXJuJyB8fCBwaGFzZSA9PT0gJ2FpX3Byb2plY3RpbGUnID8gV0VBUE9OU1thaVdlYXBvbl0uc2hvcnRUYWcgOiBXRUFQT05TW3NlbGVjdGVkV2VhcG9uXS5zaG9ydFRhZztcbiAgICB0aGlzLnR1cm5TdWJMYWJlbC5zZXRUZXh0KGBUVVJOICR7dHVybk51bWJlcn0gXHUyMDIyICR7YWN0aXZlU2hlbGx9YCk7XG5cbiAgICBpZiAocGhhc2UgPT09ICdwbGF5ZXJfYWltJykge1xuICAgICAgY29uc3QgdGltZVJhdGlvID0gUGhhc2VyLk1hdGguQ2xhbXAodHVyblRpbWVMZWZ0IC8gTWF0aC5tYXgoMSwgdHVyblRpbWVNYXgpLCAwLCAxKTtcbiAgICAgIGNvbnN0IHRpbWVTdHIgPSB0dXJuVGltZUxlZnQgPCAxMCA/IGAke3R1cm5UaW1lTGVmdC50b0ZpeGVkKDEpfXNgIDogYCR7TWF0aC5jZWlsKHR1cm5UaW1lTGVmdCl9c2A7XG4gICAgICBjb25zdCB1cmdlbnQgPSB0dXJuVGltZUxlZnQgPD0gNTtcbiAgICAgIGNvbnN0IHdhcm4gPSB0dXJuVGltZUxlZnQgPD0gMTA7XG4gICAgICB0aGlzLnR1cm5UaW1lclRleHRcbiAgICAgICAgLnNldFRleHQoYFRJTUUgJHt0aW1lU3RyfWApXG4gICAgICAgIC5zZXRDb2xvcih1cmdlbnQgPyAnI2ZmNjQ0ZScgOiB3YXJuID8gJyNmZmFlNDInIDogJyNmNmQ0NzgnKTtcbiAgICAgIHRoaXMudHVyblRpbWVyVHJvdWdoLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICB0aGlzLnR1cm5UaW1lckZpbGxcbiAgICAgICAgLnNldFZpc2libGUodHJ1ZSlcbiAgICAgICAgLnNldEZpbGxTdHlsZSh1cmdlbnQgPyAweGUzNTQ0MiA6IHdhcm4gPyAweGU1OWMzOCA6IDB4NWI5ZmUzKVxuICAgICAgICAuc2V0U2NhbGUodGltZVJhdGlvLCAxKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50dXJuVGltZXJUZXh0LnNldFRleHQoJy0tJykuc2V0Q29sb3IoJyM4ZDdmNzInKTtcbiAgICAgIHRoaXMudHVyblRpbWVyVHJvdWdoLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICB0aGlzLnR1cm5UaW1lckZpbGwuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgfVxuXG4gICAgaWYgKHBoYXNlID09PSAncGxheWVyX2FpbScpIHtcbiAgICAgIGlmICh0aGlzLnNlbGVjdGVkV2VhcG9uICE9PSBzZWxlY3RlZFdlYXBvbiB8fCB0aGlzLmxhc3RGaXJlQ2hhcmdpbmcgIT09IGlzQ2hhcmdpbmcpIHtcbiAgICAgICAgdGhpcy5zZXRXZWFwb24oc2VsZWN0ZWRXZWFwb24sIGlzQ2hhcmdpbmcpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLmFuZ2xlVmFsdWVUZXh0LnNldFRleHQoYCR7TWF0aC5yb3VuZChwbGF5ZXIuYmFycmVsQW5nbGVEZWcpfVx1MDBCMGApO1xuICAgICAgY29uc3QgcHdyID0gaXNDaGFyZ2luZyA/IGNoYXJnZVBvd2VyMDEgOiAwO1xuICAgICAgY29uc3QgcGN0ID0gTWF0aC5yb3VuZChwd3IgKiAxMDApO1xuICAgICAgdGhpcy5wb3dlclBjdFRleHQuc2V0VGV4dChpc0NoYXJnaW5nID8gYCR7cGN0fSVgIDogJ1JFQURZJyk7XG5cbiAgICAgIGNvbnN0IGJhckNvbG9yID0gcHdyIDwgMC41ID8gMHhlMGE4MzYgOiBwd3IgPCAwLjg1ID8gMHhlODczMmMgOiAweGUwM2MyYjtcbiAgICAgIHRoaXMucG93ZXJGaWxsLnNldEZpbGxTdHlsZShiYXJDb2xvcik7XG4gICAgICB0aGlzLnBvd2VyRmlsbC5zZXRTY2FsZShwd3IsIDEpO1xuXG4gICAgICBpZiAodGhpcy5sYXN0U2hvdFBvd2VyICE9PSBudWxsKSB7XG4gICAgICAgIHRoaXMucG93ZXJMYXN0TWFya2VyLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICAgIHRoaXMucG93ZXJMYXN0TWFya2VyLnNldFBvc2l0aW9uKC05MyArIDE2MiAqIHRoaXMubGFzdFNob3RQb3dlciwgNik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnBvd2VyTGFzdE1hcmtlci5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMubGFzdEZpcmVDaGFyZ2luZyAhPT0gaXNDaGFyZ2luZykge1xuICAgICAgICB0aGlzLmxhc3RGaXJlQ2hhcmdpbmcgPSBpc0NoYXJnaW5nO1xuICAgICAgICB0aGlzLmRyYXdGaXJlQnRuKGlzQ2hhcmdpbmcpO1xuICAgICAgfVxuICAgICAgdGhpcy5maXJlQnRuVGV4dC5zZXRUZXh0KGlzQ2hhcmdpbmcgPyAnQ0hBUkdJTkcuLi4nIDogJ0hPTEQgVE8gRklSRScpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IFNoZWxsVHlwZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFdlYXBvblNwZWMge1xuICBpZDogU2hlbGxUeXBlO1xuICBrZXlIaW50OiBzdHJpbmc7XG4gIG5hbWU6IHN0cmluZztcbiAgc2hvcnRUYWc6IHN0cmluZztcbiAgc3VidGl0bGU6IHN0cmluZztcbiAgdGV4dHVyZUtleTogc3RyaW5nO1xuICBjb2xvckhleDogc3RyaW5nO1xuICBjb2xvck51bTogbnVtYmVyO1xuICBzcHJpdGVTY2FsZTogbnVtYmVyO1xuICBzcGVlZE11bHRpcGxpZXI6IG51bWJlcjtcbiAgZ3Jhdml0eVNjYWxlOiBudW1iZXI7XG4gIHdpbmRGYWN0b3I6IG51bWJlcjtcbiAgY3JhdGVyUmFkaXVzOiBudW1iZXI7XG4gIGRpcmVjdERhbWFnZTogbnVtYmVyO1xuICBkaXJlY3RSYWRpdXM6IG51bWJlcjtcbiAgc3BsYXNoTWF4UmFuZ2U6IG51bWJlcjtcbiAgbWluU3BsYXNoRGFtYWdlOiBudW1iZXI7XG4gIG1heFNwbGFzaERhbWFnZTogbnVtYmVyO1xuICBjb250YWluZXJNYXhSYW5nZTogbnVtYmVyO1xuICBjb250YWluZXJEaXJlY3REbWc6IG51bWJlcjtcbiAgY29udGFpbmVyTmVhckRtZzogbnVtYmVyO1xuICBjb250YWluZXJFZGdlRG1nOiBudW1iZXI7XG4gIHBlbmV0cmF0aW9uQnVkZ2V0OiBudW1iZXI7XG4gIGJvcmVSYWRpdXM6IG51bWJlcjtcbiAgYm9tYmxldENvdW50OiBudW1iZXI7XG59XG5cbmV4cG9ydCBjb25zdCBXRUFQT05fT1JERVI6IFNoZWxsVHlwZVtdID0gWydoZScsICdzY2F0dGVyJywgJ2FwJywgJ2FjaWQnXTtcblxuZXhwb3J0IGNvbnN0IFdFQVBPTlM6IFJlY29yZDxTaGVsbFR5cGUsIFdlYXBvblNwZWM+ID0ge1xuICBoZToge1xuICAgIGlkOiAnaGUnLFxuICAgIGtleUhpbnQ6ICcxJyxcbiAgICBuYW1lOiAnRVhQTE9TSVZFJyxcbiAgICBzaG9ydFRhZzogJ0hFJyxcbiAgICBzdWJ0aXRsZTogJ0xBUkdFIENSQVRFUicsXG4gICAgdGV4dHVyZUtleTogJ3NoZWxsLWhlJyxcbiAgICBjb2xvckhleDogJyNmNmI5NGUnLFxuICAgIGNvbG9yTnVtOiAweGY2Yjk0ZSxcbiAgICBzcHJpdGVTY2FsZTogMC4xNDUsXG4gICAgc3BlZWRNdWx0aXBsaWVyOiAxLjAsXG4gICAgZ3Jhdml0eVNjYWxlOiAxLjAsXG4gICAgd2luZEZhY3RvcjogMS4wLFxuICAgIGNyYXRlclJhZGl1czogNjQsXG4gICAgZGlyZWN0RGFtYWdlOiAzNixcbiAgICBkaXJlY3RSYWRpdXM6IDMyLFxuICAgIHNwbGFzaE1heFJhbmdlOiA5NixcbiAgICBtaW5TcGxhc2hEYW1hZ2U6IDEwLFxuICAgIG1heFNwbGFzaERhbWFnZTogMzAsXG4gICAgY29udGFpbmVyTWF4UmFuZ2U6IDg0LFxuICAgIGNvbnRhaW5lckRpcmVjdERtZzogNjAsXG4gICAgY29udGFpbmVyTmVhckRtZzogMzgsXG4gICAgY29udGFpbmVyRWRnZURtZzogMTYsXG4gICAgcGVuZXRyYXRpb25CdWRnZXQ6IDAsXG4gICAgYm9yZVJhZGl1czogMCxcbiAgICBib21ibGV0Q291bnQ6IDAsXG4gIH0sXG4gIHNjYXR0ZXI6IHtcbiAgICBpZDogJ3NjYXR0ZXInLFxuICAgIGtleUhpbnQ6ICcyJyxcbiAgICBuYW1lOiAnU0NBVFRFUicsXG4gICAgc2hvcnRUYWc6ICdTQ1QnLFxuICAgIHN1YnRpdGxlOiAnNXggQUlSQlVSU1QnLFxuICAgIHRleHR1cmVLZXk6ICdzaGVsbC1zY2F0dGVyJyxcbiAgICBjb2xvckhleDogJyNmZjdiNDcnLFxuICAgIGNvbG9yTnVtOiAweGZmN2I0NyxcbiAgICBzcHJpdGVTY2FsZTogMC4xNDUsXG4gICAgc3BlZWRNdWx0aXBsaWVyOiAwLjk4LFxuICAgIGdyYXZpdHlTY2FsZTogMS4wLFxuICAgIHdpbmRGYWN0b3I6IDEuMCxcbiAgICBjcmF0ZXJSYWRpdXM6IDMwLFxuICAgIGRpcmVjdERhbWFnZTogMTQsXG4gICAgZGlyZWN0UmFkaXVzOiAyNCxcbiAgICBzcGxhc2hNYXhSYW5nZTogNDgsXG4gICAgbWluU3BsYXNoRGFtYWdlOiA1LFxuICAgIG1heFNwbGFzaERhbWFnZTogMTEsXG4gICAgY29udGFpbmVyTWF4UmFuZ2U6IDQ4LFxuICAgIGNvbnRhaW5lckRpcmVjdERtZzogMjgsXG4gICAgY29udGFpbmVyTmVhckRtZzogMjAsXG4gICAgY29udGFpbmVyRWRnZURtZzogMTAsXG4gICAgcGVuZXRyYXRpb25CdWRnZXQ6IDAsXG4gICAgYm9yZVJhZGl1czogMCxcbiAgICBib21ibGV0Q291bnQ6IDUsXG4gIH0sXG4gIGFwOiB7XG4gICAgaWQ6ICdhcCcsXG4gICAga2V5SGludDogJzMnLFxuICAgIG5hbWU6ICdQSUVSQ0lORycsXG4gICAgc2hvcnRUYWc6ICdBUCcsXG4gICAgc3VidGl0bGU6ICdXQUxMIEJPUkUnLFxuICAgIHRleHR1cmVLZXk6ICdzaGVsbC1hcCcsXG4gICAgY29sb3JIZXg6ICcjNThkNWZmJyxcbiAgICBjb2xvck51bTogMHg1OGQ1ZmYsXG4gICAgc3ByaXRlU2NhbGU6IDAuMTY1LFxuICAgIHNwZWVkTXVsdGlwbGllcjogMS4zOCxcbiAgICBncmF2aXR5U2NhbGU6IDAuNzgsXG4gICAgd2luZEZhY3RvcjogMC4zNSxcbiAgICBjcmF0ZXJSYWRpdXM6IDI4LFxuICAgIGRpcmVjdERhbWFnZTogNTIsXG4gICAgZGlyZWN0UmFkaXVzOiAzMCxcbiAgICBzcGxhc2hNYXhSYW5nZTogNDYsXG4gICAgbWluU3BsYXNoRGFtYWdlOiA4LFxuICAgIG1heFNwbGFzaERhbWFnZTogMTgsXG4gICAgY29udGFpbmVyTWF4UmFuZ2U6IDM4LFxuICAgIGNvbnRhaW5lckRpcmVjdERtZzogNTgsXG4gICAgY29udGFpbmVyTmVhckRtZzogMjQsXG4gICAgY29udGFpbmVyRWRnZURtZzogMTAsXG4gICAgcGVuZXRyYXRpb25CdWRnZXQ6IDE2OCxcbiAgICBib3JlUmFkaXVzOiAxNyxcbiAgICBib21ibGV0Q291bnQ6IDAsXG4gIH0sXG4gIGFjaWQ6IHtcbiAgICBpZDogJ2FjaWQnLFxuICAgIGtleUhpbnQ6ICc0JyxcbiAgICBuYW1lOiAnQUNJRCcsXG4gICAgc2hvcnRUYWc6ICdBQ0QnLFxuICAgIHN1YnRpdGxlOiAnTUVMVCBTUExBU0gnLFxuICAgIHRleHR1cmVLZXk6ICdzaGVsbC1hY2lkJyxcbiAgICBjb2xvckhleDogJyM3ZGZmNGEnLFxuICAgIGNvbG9yTnVtOiAweDdkZmY0YSxcbiAgICBzcHJpdGVTY2FsZTogMC4xNSxcbiAgICBzcGVlZE11bHRpcGxpZXI6IDEuMCxcbiAgICBncmF2aXR5U2NhbGU6IDEuMCxcbiAgICB3aW5kRmFjdG9yOiAxLjAsXG4gICAgY3JhdGVyUmFkaXVzOiAyMCxcbiAgICBkaXJlY3REYW1hZ2U6IDI2LFxuICAgIGRpcmVjdFJhZGl1czogMjQsXG4gICAgc3BsYXNoTWF4UmFuZ2U6IDExNSxcbiAgICBtaW5TcGxhc2hEYW1hZ2U6IDEyLFxuICAgIG1heFNwbGFzaERhbWFnZTogMjYsXG4gICAgY29udGFpbmVyTWF4UmFuZ2U6IDEwNSxcbiAgICBjb250YWluZXJEaXJlY3REbWc6IDQyLFxuICAgIGNvbnRhaW5lck5lYXJEbWc6IDMyLFxuICAgIGNvbnRhaW5lckVkZ2VEbWc6IDE4LFxuICAgIHBlbmV0cmF0aW9uQnVkZ2V0OiAwLFxuICAgIGJvcmVSYWRpdXM6IDAsXG4gICAgYm9tYmxldENvdW50OiAwLFxuICB9LFxufTtcbiIsICJjb25zdCBtZW1vcnlGYWxsYmFjayA9IG5ldyBNYXA8c3RyaW5nLCB1bmtub3duPigpO1xuXG5leHBvcnQgaW50ZXJmYWNlIFNhdmVkU3RhdHMge1xuICB3aW5zOiBudW1iZXI7XG4gIGxvc3NlczogbnVtYmVyO1xuICBiZXN0VHVybnM6IG51bWJlciB8IG51bGw7XG59XG5cbmNvbnN0IERFRkFVTFRfU1RBVFM6IFNhdmVkU3RhdHMgPSB7XG4gIHdpbnM6IDAsXG4gIGxvc3NlczogMCxcbiAgYmVzdFR1cm5zOiBudWxsLFxufTtcblxuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKCF3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMpIHJldHVybjtcbiAgICBpZiAoYWN0aXZlKSB7XG4gICAgICB3aW5kb3cucGlsbG93Zm9ydC5nYW1lcGFkLnNldENvbnRyb2xzKHtcbiAgICAgICAgZHBhZDogJ2Fycm93cycsXG4gICAgICAgIGE6IHsgbGFiZWw6ICdGSVJFJywga2V5OiAnU3BhY2UnIH0sXG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgd2luZG93LnBpbGxvd2ZvcnQuZ2FtZXBhZC5zZXRDb250cm9scyhudWxsKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBvdXRzaWRlIHBsYXRmb3JtIGlmcmFtZVxuICB9XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU2F2ZWRTdGF0cygpOiBQcm9taXNlPFNhdmVkU3RhdHM+IHtcbiAgdHJ5IHtcbiAgICBpZiAod2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2U/LmdldCkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IFByb21pc2UucmFjZShbXG4gICAgICAgIHdpbmRvdy5waWxsb3dmb3J0LnN0b3JhZ2UuZ2V0PFNhdmVkU3RhdHM+KCdpcm9uX2R1ZWxfc3RhdHMnLCBERUZBVUxUX1NUQVRTKSxcbiAgICAgICAgbmV3IFByb21pc2U8U2F2ZWRTdGF0cz4oKHJlc29sdmUpID0+IHNldFRpbWVvdXQoKCkgPT4gcmVzb2x2ZShERUZBVUxUX1NUQVRTKSwgNDAwKSksXG4gICAgICBdKTtcbiAgICAgIHJldHVybiBkYXRhID8/IERFRkFVTFRfU1RBVFM7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBGYWxsIGJhY2sgdG8gbG9jYWwvbWVtb3J5XG4gIH1cblxuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IHdpbmRvdy5sb2NhbFN0b3JhZ2UuZ2V0SXRlbSgnaXJvbl9kdWVsX3N0YXRzJyk7XG4gICAgaWYgKHJhdykge1xuICAgICAgcmV0dXJuIHsgLi4uREVGQVVMVF9TVEFUUywgLi4uSlNPTi5wYXJzZShyYXcpIH07XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICBjb25zdCBtZW0gPSBtZW1vcnlGYWxsYmFjay5nZXQoJ2lyb25fZHVlbF9zdGF0cycpIGFzIFNhdmVkU3RhdHMgfCB1bmRlZmluZWQ7XG4gICAgaWYgKG1lbSkgcmV0dXJuIG1lbTtcbiAgfVxuICByZXR1cm4geyAuLi5ERUZBVUxUX1NUQVRTIH07XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdHMoc3RhdHM6IFNhdmVkU3RhdHMpOiBQcm9taXNlPHZvaWQ+IHtcbiAgbWVtb3J5RmFsbGJhY2suc2V0KCdpcm9uX2R1ZWxfc3RhdHMnLCBzdGF0cyk7XG4gIHRyeSB7XG4gICAgaWYgKHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlPy5zZXQpIHtcbiAgICAgIGF3YWl0IHdpbmRvdy5waWxsb3dmb3J0LnN0b3JhZ2Uuc2V0KCdpcm9uX2R1ZWxfc3RhdHMnLCBzdGF0cyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBGYWxsIGJhY2sgdG8gbG9jYWxTdG9yYWdlXG4gIH1cblxuICB0cnkge1xuICAgIHdpbmRvdy5sb2NhbFN0b3JhZ2Uuc2V0SXRlbSgnaXJvbl9kdWVsX3N0YXRzJywgSlNPTi5zdHJpbmdpZnkoc3RhdHMpKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gU2FuZGJveGVkIGlmcmFtZSB3aXRob3V0IGxvY2FsU3RvcmFnZTsgbWVtb3J5RmFsbGJhY2sgYWxyZWFkeSB1cGRhdGVkXG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQge1xuICBBaURpZmZpY3VsdHksXG4gIEFybW9yZWRCbG9ja0VudGl0eSxcbiAgQmFycmVsT2JzdGFjbGUsXG4gIEJhcnJpZXJTZWdtZW50LFxuICBDb250YWluZXJCbG9jayxcbiAgTWFwVmFyaWFudElkLFxuICBTaGVsbFR5cGUsXG4gIFN1cHBvcnRCbG9jayxcbn0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBXRUFQT05TIH0gZnJvbSAnLi93ZWFwb25zJztcblxuZXhwb3J0IGNvbnN0IFdPUkxEX1cgPSAyMDQ4O1xuZXhwb3J0IGNvbnN0IFdPUkxEX0ggPSAxMDI0O1xuZXhwb3J0IGNvbnN0IEJFRFJPQ0tfWSA9IDk0NjtcbmV4cG9ydCBjb25zdCBHUkFWSVRZID0gNTIwO1xuZXhwb3J0IGNvbnN0IE1JTl9MQVVOQ0hfU1BFRUQgPSAyNjA7XG5leHBvcnQgY29uc3QgTUFYX0xBVU5DSF9TUEVFRCA9IDExMjA7XG5cbmV4cG9ydCBpbnRlcmZhY2UgTWFwVmFyaWFudEluZm8ge1xuICBpZDogTWFwVmFyaWFudElkO1xuICBuYW1lOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBjb25zdCBNQVBfVkFSSUFOVFM6IE1hcFZhcmlhbnRJbmZvW10gPSBbXG4gIHsgaWQ6ICdzY3JhcF9jYW55b24nLCBuYW1lOiAnU0NSQVAgQ0FOWU9OJyB9LFxuICB7IGlkOiAndHdpbl9nYW50cmllcycsIG5hbWU6ICdUV0lOIEdBTlRSSUVTJyB9LFxuICB7IGlkOiAnYXJtb3JlZF9jaXRhZGVsJywgbmFtZTogJ0FSTU9SRUQgQ0lUQURFTCcgfSxcbiAgeyBpZDogJ3N1bmtlbl9kZXBvdCcsIG5hbWU6ICdTVU5LRU4gREVQT1QnIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0TWFwVmFyaWFudE5hbWUoaWQ6IE1hcFZhcmlhbnRJZCk6IHN0cmluZyB7XG4gIHJldHVybiBNQVBfVkFSSUFOVFMuZmluZCgodikgPT4gdi5pZCA9PT0gaWQpPy5uYW1lID8/ICdTQ1JBUCBDQU5ZT04nO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFRvd2VyU3BlYyB7XG4gIHg6IG51bWJlcjtcbiAgd2lkdGg6IG51bWJlcjtcbiAgYmFzZVk6IG51bWJlcjtcbiAgaGVpZ2h0OiBudW1iZXI7XG4gIHN0eWxlOiAnYnVua2VyJyB8ICd3YXRjaHRvd2VyJyB8ICdzbW9rZXN0YWNrJyB8ICdnYW50cnknO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEFybW9yZWRCbG9ja1NwZWMge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjsgLy8gYm90dG9tIFkgKGZhbGxiYWNrL3JlZmVyZW5jZSlcbiAgd2lkdGg6IG51bWJlcjtcbiAgaGVpZ2h0OiBudW1iZXI7XG4gIHN0eWxlOiAnYnVua2VyJyB8ICdzaGllbGQnIHwgJ2NhcCc7XG4gIHRpZXI/OiBudW1iZXI7XG4gIHN0YXJ0WT86IG51bWJlcjtcbiAgb25CYXJyaWVyPzogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBUdW5uZWxTcGVjIHtcbiAgeDA6IG51bWJlcjtcbiAgeDE6IG51bWJlcjtcbiAgZmxvb3JZOiBudW1iZXI7XG4gIGNlaWxpbmdZOiBudW1iZXI7XG4gIGFyY2hSaXNlOiBudW1iZXI7XG4gIHJvb2ZUb3BZOiBudW1iZXI7XG4gIGtpbmQ6ICdvdmVycGFzcycgfCAndW5kZXJncm91bmQnIHwgJ2NpdGFkZWwnO1xuICByYW1wV2lkdGg6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTdXBwb3J0U3BlYyB7XG4gIHg6IG51bWJlcjtcbiAgdGllcj86IG51bWJlcjtcbiAgd2lkdGg/OiBudW1iZXI7XG4gIGhlaWdodD86IG51bWJlcjtcbiAgc3RhcnRZPzogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIENvbnRhaW5lclNwZWMge1xuICB4OiBudW1iZXI7XG4gIHRpZXI6IG51bWJlcjtcbiAgdmFyaWFudDogJ3J1c3QnIHwgJ3NsYXRlJztcbiAgc3RhcnRZPzogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEJhcnJpZXJTcGVjIHtcbiAgeDogbnVtYmVyO1xuICB3aWR0aDogbnVtYmVyO1xuICBiYXNlV2lkdGg6IG51bWJlcjtcbiAgYmFzZVk6IG51bWJlcjtcbiAgdG9wWTogbnVtYmVyO1xuICBsZXZlbHM/OiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBEZXN0cnVjdGlibGVUZXJyYWluIHtcbiAgcHJpdmF0ZSBzY2VuZTogUGhhc2VyLlNjZW5lO1xuICBwcml2YXRlIG1hc2s6IFVpbnQ4QXJyYXk7XG4gIHByaXZhdGUgY2FudmFzVGV4ITogUGhhc2VyLlRleHR1cmVzLkNhbnZhc1RleHR1cmU7XG4gIHByaXZhdGUgc3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHR1bm5lbEJnR2Z4PzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGluaXRpYWxIZWlnaHRzOiBGbG9hdDMyQXJyYXk7XG4gIHByaXZhdGUgdG93ZXJzOiBUb3dlclNwZWNbXSA9IFtdO1xuICBwcml2YXRlIGFybW9yZWRCbG9ja3M6IEFybW9yZWRCbG9ja1NwZWNbXSA9IFtdO1xuICBwcml2YXRlIHR1bm5lbHM6IFR1bm5lbFNwZWNbXSA9IFtdO1xuICBwcml2YXRlIGJhcnJpZXIhOiBCYXJyaWVyU3BlYztcbiAgcHJpdmF0ZSBiYXJyZWxTcG90czogeyB4OiBudW1iZXI7IHN0YXJ0WTogbnVtYmVyIH1bXSA9IFtdO1xuICBwcml2YXRlIHN1cHBvcnRTcGVjczogU3VwcG9ydFNwZWNbXSA9IFtdO1xuICBwcml2YXRlIGNvbnRhaW5lclNwZWNzOiBDb250YWluZXJTcGVjW10gPSBbXTtcbiAgcHJpdmF0ZSBwbGF5ZXJTcGF3blggPSAyMTA7XG4gIHByaXZhdGUgZW5lbXlTcGF3blggPSAxODM4O1xuICBwcml2YXRlIHZhcmlhbnRJZDogTWFwVmFyaWFudElkID0gJ3NjcmFwX2Nhbnlvbic7XG4gIHByaXZhdGUgc2VlZE9mZnNldCA9IDA7XG4gIHByaXZhdGUgdGlsZVBpeGVsczogVWludDhDbGFtcGVkQXJyYXkgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB0aWxlVyA9IDA7XG4gIHByaXZhdGUgdGlsZUggPSAwO1xuICBwcml2YXRlIHVuZGVyZ3JvdW5kQ2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHVuZGVyZ3JvdW5kUGl4ZWxzOiBVaW50OENsYW1wZWRBcnJheSB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKHNjZW5lOiBQaGFzZXIuU2NlbmUpIHtcbiAgICB0aGlzLnNjZW5lID0gc2NlbmU7XG4gICAgdGhpcy5tYXNrID0gbmV3IFVpbnQ4QXJyYXkoV09STERfVyAqIFdPUkxEX0gpO1xuICAgIHRoaXMuaW5pdGlhbEhlaWdodHMgPSBuZXcgRmxvYXQzMkFycmF5KFdPUkxEX1cpO1xuICB9XG5cbiAgcHVibGljIGJ1aWxkKFxuICAgIHNlZWRPZmZzZXQgPSAwLFxuICAgIHZhcmlhbnRPdmVycmlkZT86IE1hcFZhcmlhbnRJZCxcbiAgKTogeyB0ZXJyYWluU3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7IHR1bm5lbEJnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MgfSB7XG4gICAgdGhpcy5zZWVkT2Zmc2V0ID0gc2VlZE9mZnNldDtcbiAgICB0aGlzLnZhcmlhbnRJZCA9IHZhcmlhbnRPdmVycmlkZSA/PyBNQVBfVkFSSUFOVFNbTWF0aC5hYnMoc2VlZE9mZnNldCkgJSBNQVBfVkFSSUFOVFMubGVuZ3RoXS5pZDtcbiAgICB0aGlzLmdlbmVyYXRlTGF5b3V0KHNlZWRPZmZzZXQsIHRoaXMudmFyaWFudElkKTtcbiAgICB0aGlzLnBvcHVsYXRlTWFza0Zyb21MYXlvdXQoKTtcblxuICAgIGlmICh0aGlzLnNjZW5lLnRleHR1cmVzLmV4aXN0cygnZGVzdHJ1Y3RpYmxlLXRlcnJhaW4nKSkge1xuICAgICAgdGhpcy5jYW52YXNUZXggPSB0aGlzLnNjZW5lLnRleHR1cmVzLmdldCgnZGVzdHJ1Y3RpYmxlLXRlcnJhaW4nKSBhcyBQaGFzZXIuVGV4dHVyZXMuQ2FudmFzVGV4dHVyZTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jYW52YXNUZXggPSB0aGlzLnNjZW5lLnRleHR1cmVzLmNyZWF0ZUNhbnZhcygnZGVzdHJ1Y3RpYmxlLXRlcnJhaW4nLCBXT1JMRF9XLCBXT1JMRF9IKSE7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJJbml0aWFsQ2FudmFzKCk7XG4gICAgdGhpcy5yZW5kZXJUdW5uZWxCYWNrZHJvcCgpO1xuXG4gICAgaWYgKHRoaXMuc3ByaXRlKSB7XG4gICAgICB0aGlzLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuc3ByaXRlID0gdGhpcy5zY2VuZS5hZGQuaW1hZ2UoMCwgMCwgJ2Rlc3RydWN0aWJsZS10ZXJyYWluJykuc2V0T3JpZ2luKDAsIDApLnNldERlcHRoKDEwKTtcblxuICAgIHJldHVybiB7XG4gICAgICB0ZXJyYWluU3ByaXRlOiB0aGlzLnNwcml0ZSxcbiAgICAgIHR1bm5lbEJnOiB0aGlzLnR1bm5lbEJnR2Z4ISxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGdldE1hcFZhcmlhbnQoKTogTWFwVmFyaWFudElkIHtcbiAgICByZXR1cm4gdGhpcy52YXJpYW50SWQ7XG4gIH1cblxuICBwdWJsaWMgZ2V0TWFwTmFtZSgpOiBzdHJpbmcge1xuICAgIHJldHVybiBnZXRNYXBWYXJpYW50TmFtZSh0aGlzLnZhcmlhbnRJZCk7XG4gIH1cblxuICBwdWJsaWMgZ2V0UGxheWVyU3Bhd25YKCk6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMucGxheWVyU3Bhd25YO1xuICB9XG5cbiAgcHVibGljIGdldEVuZW15U3Bhd25YKCk6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMuZW5lbXlTcGF3blg7XG4gIH1cblxuICBwdWJsaWMgZ2V0QmFycmVsU3BvdHMoKTogeyB4OiBudW1iZXI7IHN0YXJ0WTogbnVtYmVyIH1bXSB7XG4gICAgcmV0dXJuIHRoaXMuYmFycmVsU3BvdHM7XG4gIH1cblxuICBwdWJsaWMgZ2V0U3VwcG9ydFNwZWNzKCk6IFN1cHBvcnRTcGVjW10ge1xuICAgIHJldHVybiB0aGlzLnN1cHBvcnRTcGVjcztcbiAgfVxuXG4gIHB1YmxpYyBnZXRDb250YWluZXJTcGVjcygpOiBDb250YWluZXJTcGVjW10ge1xuICAgIHJldHVybiB0aGlzLmNvbnRhaW5lclNwZWNzO1xuICB9XG5cbiAgcHVibGljIGdldEFybW9yZWRCbG9ja1NwZWNzKCk6IEFybW9yZWRCbG9ja1NwZWNbXSB7XG4gICAgcmV0dXJuIHRoaXMuYXJtb3JlZEJsb2NrcztcbiAgfVxuXG4gIHB1YmxpYyBnZXRCYXJyaWVyU3BlYygpOiBCYXJyaWVyU3BlYyB7XG4gICAgcmV0dXJuIHRoaXMuYmFycmllcjtcbiAgfVxuXG4gIHByaXZhdGUgZ2VuZXJhdGVMYXlvdXQoc2VlZE9mZnNldDogbnVtYmVyLCB2YXJpYW50OiBNYXBWYXJpYW50SWQpOiB2b2lkIHtcbiAgICB0aGlzLnRvd2VycyA9IFtdO1xuICAgIHRoaXMuYXJtb3JlZEJsb2NrcyA9IFtdO1xuICAgIHRoaXMudHVubmVscyA9IFtdO1xuICAgIHRoaXMuYmFycmVsU3BvdHMgPSBbXTtcbiAgICB0aGlzLnN1cHBvcnRTcGVjcyA9IFtdO1xuICAgIHRoaXMuY29udGFpbmVyU3BlY3MgPSBbXTtcblxuICAgIGlmICh2YXJpYW50ID09PSAndHdpbl9nYW50cmllcycpIHtcbiAgICAgIHRoaXMuYnVpbGRUd2luR2FudHJpZXMoc2VlZE9mZnNldCk7XG4gICAgfSBlbHNlIGlmICh2YXJpYW50ID09PSAnYXJtb3JlZF9jaXRhZGVsJykge1xuICAgICAgdGhpcy5idWlsZEFybW9yZWRDaXRhZGVsKHNlZWRPZmZzZXQpO1xuICAgIH0gZWxzZSBpZiAodmFyaWFudCA9PT0gJ3N1bmtlbl9kZXBvdCcpIHtcbiAgICAgIHRoaXMuYnVpbGRTdW5rZW5EZXBvdChzZWVkT2Zmc2V0KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idWlsZFNjcmFwQ2FueW9uKHNlZWRPZmZzZXQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaW5pdFJvbGxpbmdHcm91bmQoYmFzZVk6IG51bWJlciwgc2VlZE9mZnNldDogbnVtYmVyLCBhbXAxID0gMjIsIGFtcDIgPSAxMik6IHZvaWQge1xuICAgIGNvbnN0IHAxID0gMC43ICsgc2VlZE9mZnNldCAqIDEuMTM7XG4gICAgY29uc3QgcDIgPSAxLjkgKyBzZWVkT2Zmc2V0ICogMC43MTtcbiAgICBmb3IgKGxldCB4ID0gMDsgeCA8IFdPUkxEX1c7IHgrKykge1xuICAgICAgY29uc3QgbnggPSB4IC8gV09STERfVztcbiAgICAgIGNvbnN0IGggPVxuICAgICAgICBiYXNlWSAtXG4gICAgICAgIE1hdGguc2luKG54ICogTWF0aC5QSSAqIDIuMCArIHAxKSAqIGFtcDEgLVxuICAgICAgICBNYXRoLnNpbihueCAqIE1hdGguUEkgKiA1LjAgKyBwMikgKiBhbXAyIC1cbiAgICAgICAgTWF0aC5jb3MobnggKiBNYXRoLlBJICogMTEuMCArIHAxICogMC41KSAqIDU7XG4gICAgICB0aGlzLmluaXRpYWxIZWlnaHRzW3hdID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5yb3VuZChoKSwgNTgwLCBCRURST0NLX1kgLSAxMTApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTY3JhcENhbnlvbihzZWVkT2Zmc2V0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBqaXR0ZXIgPSBNYXRoLnJvdW5kKE1hdGguc2luKHNlZWRPZmZzZXQgKiAxLjcpICogMTApO1xuICAgIHRoaXMuaW5pdFJvbGxpbmdHcm91bmQoNjg4LCBzZWVkT2Zmc2V0LCAyMiwgMTIpO1xuXG4gICAgdGhpcy5wbGF5ZXJTcGF3blggPSAyMTA7XG4gICAgdGhpcy5lbmVteVNwYXduWCA9IDE4Mzg7XG4gICAgdGhpcy5mbGF0dGVuR3JvdW5kU3Bhbig4MCwgMzE1LCA2ODgsIDU2KTtcbiAgICB0aGlzLmZsYXR0ZW5Hcm91bmRTcGFuKDE3MzMsIDE5NjgsIDY4OCwgNTYpO1xuXG4gICAgY29uc3QgbGVmdFR1blgwID0gMzg1ICsgaml0dGVyO1xuICAgIGNvbnN0IGxlZnRUdW5YMSA9IGxlZnRUdW5YMCArIDE2NTtcbiAgICBjb25zdCBsZWZ0Rmxvb3IgPSA2ODg7XG4gICAgdGhpcy5mbGF0dGVuR3JvdW5kU3BhbihsZWZ0VHVuWDAgLSAzNCwgbGVmdFR1blgxICsgMzQsIGxlZnRGbG9vciwgMzYpO1xuXG4gICAgY29uc3QgbWlkVHVuWDAgPSA4NDU7XG4gICAgY29uc3QgbWlkVHVuWDEgPSAxMjAzO1xuICAgIGNvbnN0IG1pZEZsb29yID0gNzI0O1xuICAgIGNvbnN0IG1pZFJhbXAgPSA2ODtcbiAgICB0aGlzLmNhcnZlR3JvdW5kRGlwV2l0aFJhbXBzKG1pZFR1blgwLCBtaWRUdW5YMSwgbWlkRmxvb3IsIG1pZFJhbXApO1xuXG4gICAgY29uc3QgcmlnaHRUdW5YMCA9IDE0OTggLSBqaXR0ZXI7XG4gICAgY29uc3QgcmlnaHRUdW5YMSA9IHJpZ2h0VHVuWDAgKyAxNjU7XG4gICAgY29uc3QgcmlnaHRGbG9vciA9IDY4ODtcbiAgICB0aGlzLmZsYXR0ZW5Hcm91bmRTcGFuKHJpZ2h0VHVuWDAgLSAzNCwgcmlnaHRUdW5YMSArIDM0LCByaWdodEZsb29yLCAzNik7XG5cbiAgICBjb25zdCBwaWxlTGVmdFggPSBNYXRoLnJvdW5kKChsZWZ0VHVuWDEgKyAobWlkVHVuWDAgLSBtaWRSYW1wKSkgKiAwLjUpICsgNDtcbiAgICBjb25zdCBwaWxlTGVmdFkgPSA3Mzg7XG4gICAgdGhpcy5mbGF0dGVuR3JvdW5kU3BhbihwaWxlTGVmdFggLSA4OCwgcGlsZUxlZnRYICsgODgsIHBpbGVMZWZ0WSwgMjApO1xuXG4gICAgY29uc3QgcGlsZVJpZ2h0WCA9IE1hdGgucm91bmQoKG1pZFR1blgxICsgbWlkUmFtcCArIHJpZ2h0VHVuWDApICogMC41KSAtIDQ7XG4gICAgY29uc3QgcGlsZVJpZ2h0WSA9IDczODtcbiAgICB0aGlzLmZsYXR0ZW5Hcm91bmRTcGFuKHBpbGVSaWdodFggLSA4OCwgcGlsZVJpZ2h0WCArIDg4LCBwaWxlUmlnaHRZLCAyMCk7XG5cbiAgICB0aGlzLnR1bm5lbHMgPSBbXG4gICAgICB7XG4gICAgICAgIHgwOiBsZWZ0VHVuWDAsXG4gICAgICAgIHgxOiBsZWZ0VHVuWDEsXG4gICAgICAgIGZsb29yWTogbGVmdEZsb29yLFxuICAgICAgICBjZWlsaW5nWTogbGVmdEZsb29yIC0gMTE0LFxuICAgICAgICBhcmNoUmlzZTogMTIsXG4gICAgICAgIHJvb2ZUb3BZOiBsZWZ0Rmxvb3IgLSAxNjgsXG4gICAgICAgIGtpbmQ6ICdvdmVycGFzcycsXG4gICAgICAgIHJhbXBXaWR0aDogMCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHgwOiBtaWRUdW5YMCxcbiAgICAgICAgeDE6IG1pZFR1blgxLFxuICAgICAgICBmbG9vclk6IG1pZEZsb29yLFxuICAgICAgICBjZWlsaW5nWTogbWlkRmxvb3IgLSAxMjAsXG4gICAgICAgIGFyY2hSaXNlOiAxMixcbiAgICAgICAgcm9vZlRvcFk6IG1pZEZsb29yIC0gMTc0LCAvLyA1NTAgKHRoaW5uZXIgfjM4LTQycHggcm9vZiB3aXRoIGxldmVsIHRlcnJhY2VzKVxuICAgICAgICBraW5kOiAnY2l0YWRlbCcsXG4gICAgICAgIHJhbXBXaWR0aDogbWlkUmFtcCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHgwOiByaWdodFR1blgwLFxuICAgICAgICB4MTogcmlnaHRUdW5YMSxcbiAgICAgICAgZmxvb3JZOiByaWdodEZsb29yLFxuICAgICAgICBjZWlsaW5nWTogcmlnaHRGbG9vciAtIDExNCxcbiAgICAgICAgYXJjaFJpc2U6IDEyLFxuICAgICAgICByb29mVG9wWTogcmlnaHRGbG9vciAtIDE2OCxcbiAgICAgICAga2luZDogJ292ZXJwYXNzJyxcbiAgICAgICAgcmFtcFdpZHRoOiAwLFxuICAgICAgfSxcbiAgICBdO1xuXG4gICAgdGhpcy5iYXJyaWVyID0ge1xuICAgICAgeDogMTAyNCxcbiAgICAgIHdpZHRoOiAxMTIsXG4gICAgICBiYXNlV2lkdGg6IDEzMixcbiAgICAgIGJhc2VZOiBtaWRGbG9vcixcbiAgICAgIHRvcFk6IDQxNCxcbiAgICAgIGxldmVsczogNCxcbiAgICB9O1xuXG4gICAgY29uc3QgbGVmdERlY2tZID0gdGhpcy50dW5uZWxzWzBdLnJvb2ZUb3BZO1xuICAgIGNvbnN0IHJpZ2h0RGVja1kgPSB0aGlzLnR1bm5lbHNbMl0ucm9vZlRvcFk7XG4gICAgdGhpcy50b3dlcnMgPSBbXG4gICAgICB7XG4gICAgICAgIHg6IE1hdGgucm91bmQoKGxlZnRUdW5YMCArIGxlZnRUdW5YMSkgKiAwLjUpIC0gMTAsXG4gICAgICAgIHdpZHRoOiA2MixcbiAgICAgICAgYmFzZVk6IGxlZnREZWNrWSxcbiAgICAgICAgaGVpZ2h0OiAxODUsXG4gICAgICAgIHN0eWxlOiAnc21va2VzdGFjaycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKChyaWdodFR1blgwICsgcmlnaHRUdW5YMSkgKiAwLjUpICsgMTAsXG4gICAgICAgIHdpZHRoOiA3NixcbiAgICAgICAgYmFzZVk6IHJpZ2h0RGVja1ksXG4gICAgICAgIGhlaWdodDogMjEwLFxuICAgICAgICBzdHlsZTogJ2dhbnRyeScsXG4gICAgICB9LFxuICAgIF07XG5cbiAgICAvLyBDb2xsYXBzaWJsZSB0cmVzdGxlIHN1cHBvcnRzIGhvbGRpbmcgY291cnR5YXJkIGNvbnRhaW5lciBzdGFja3NcbiAgICB0aGlzLnN1cHBvcnRTcGVjcyA9IFtcbiAgICAgIHsgeDogcGlsZUxlZnRYIC0gNTAsIHRpZXI6IDAsIHdpZHRoOiA5NiwgaGVpZ2h0OiA2MCB9LFxuICAgICAgeyB4OiBwaWxlTGVmdFggKyA1MCwgdGllcjogMCwgd2lkdGg6IDk2LCBoZWlnaHQ6IDYwIH0sXG4gICAgICB7IHg6IHBpbGVSaWdodFggLSA1MCwgdGllcjogMCwgd2lkdGg6IDk2LCBoZWlnaHQ6IDYwIH0sXG4gICAgICB7IHg6IHBpbGVSaWdodFggKyA1MCwgdGllcjogMCwgd2lkdGg6IDk2LCBoZWlnaHQ6IDYwIH0sXG4gICAgXTtcblxuICAgIHRoaXMuY29udGFpbmVyU3BlY3MgPSBbXG4gICAgICAvLyBMZWZ0IGNvdXJ0eWFyZCBzdGVwcGVkIHN0YWNrIChvdXRlciAyLXRpZXIgYXQgNTk0LCBpbm5lciAxLXRpZXIgYXQgNjM2KVxuICAgICAgeyB4OiBwaWxlTGVmdFggLSA1MCwgdGllcjogMCwgdmFyaWFudDogJ3J1c3QnIH0sXG4gICAgICB7IHg6IHBpbGVMZWZ0WCArIDUwLCB0aWVyOiAwLCB2YXJpYW50OiAnc2xhdGUnIH0sXG4gICAgICB7IHg6IHBpbGVMZWZ0WCAtIDUwLCB0aWVyOiAxLCB2YXJpYW50OiAnc2xhdGUnIH0sXG5cbiAgICAgIC8vIFJpZ2h0IGNvdXJ0eWFyZCBzdGVwcGVkIHN0YWNrIChpbm5lciAxLXRpZXIgYXQgNjM2LCBvdXRlciAyLXRpZXIgYXQgNTk0KVxuICAgICAgeyB4OiBwaWxlUmlnaHRYIC0gNTAsIHRpZXI6IDAsIHZhcmlhbnQ6ICdzbGF0ZScgfSxcbiAgICAgIHsgeDogcGlsZVJpZ2h0WCArIDUwLCB0aWVyOiAwLCB2YXJpYW50OiAncnVzdCcgfSxcbiAgICAgIHsgeDogcGlsZVJpZ2h0WCArIDUwLCB0aWVyOiAxLCB2YXJpYW50OiAnc2xhdGUnIH0sXG5cbiAgICAgIC8vIEV4dHJhIGNvbGxhcHNpYmxlIGNvbnRhaW5lcnMgc3RhY2tlZCBkaXJlY3RseSBvbiB0aGUgdGhpbm5lciBjZW50cmFsIHR1bm5lbCByb29mIHdpbmdzXG4gICAgICB7IHg6IDkwNiwgdGllcjogMCwgdmFyaWFudDogJ3J1c3QnLCBzdGFydFk6IDIyMCB9LFxuICAgICAgeyB4OiAxMTQyLCB0aWVyOiAwLCB2YXJpYW50OiAnc2xhdGUnLCBzdGFydFk6IDIyMCB9LFxuICAgIF07XG5cbiAgICAvLyBDb2xsYXBzaWJsZSBhcm1vcmVkIGJhc3Rpb25zIHN0YWNrZWQgYXRvcCBjZW50cmFsIGNvbnRhaW5lcnMgKyBjYXAgYXRvcCBjZW50cmFsIHBpbGxhclxuICAgIHRoaXMuYXJtb3JlZEJsb2NrcyA9IFtcbiAgICAgIHsgeDogOTA2LCB5OiA1MTgsIHdpZHRoOiA2MCwgaGVpZ2h0OiA2NCwgc3R5bGU6ICdidW5rZXInLCB0aWVyOiAxLCBzdGFydFk6IDIyMCB9LFxuICAgICAgeyB4OiAxMTQyLCB5OiA1MTgsIHdpZHRoOiA2MCwgaGVpZ2h0OiA2NCwgc3R5bGU6ICdidW5rZXInLCB0aWVyOiAxLCBzdGFydFk6IDIyMCB9LFxuICAgICAgeyB4OiAxMDI0LCB5OiA0MTQsIHdpZHRoOiAxMTIsIGhlaWdodDogMjgsIHN0eWxlOiAnY2FwJywgdGllcjogMiwgb25CYXJyaWVyOiB0cnVlIH0sXG4gICAgXTtcblxuICAgIC8vIDQgcGFpcnMgb2YgYmFycmVscyAoOCB0b3RhbCkgYXQgNCBkaXN0aW5jdCBlbGV2YXRpb25zOiA2MzYsIDU5NCwgNTIwLCA0NTRcbiAgICB0aGlzLmJhcnJlbFNwb3RzID0gW1xuICAgICAgeyB4OiBwaWxlTGVmdFggKyA1MCwgc3RhcnRZOiAyMDAgfSwgLy8gUGFpciAxOiB5ID0gNjM2XG4gICAgICB7IHg6IHBpbGVSaWdodFggLSA1MCwgc3RhcnRZOiAyMDAgfSxcbiAgICAgIHsgeDogcGlsZUxlZnRYIC0gNTAsIHN0YXJ0WTogMjAwIH0sIC8vIFBhaXIgMjogeSA9IDU5NFxuICAgICAgeyB4OiBwaWxlUmlnaHRYICsgNTAsIHN0YXJ0WTogMjAwIH0sXG4gICAgICB7IHg6IGxlZnRUdW5YMCArIDEzMiwgc3RhcnRZOiAyMDAgfSwgLy8gUGFpciAzOiB5ID0gNTIwXG4gICAgICB7IHg6IHJpZ2h0VHVuWDAgKyAzNCwgc3RhcnRZOiAyMDAgfSxcbiAgICAgIHsgeDogOTA2LCBzdGFydFk6IDIwMCB9LCAvLyBQYWlyIDQ6IHkgPSA0NTQgKGF0b3AgY2VudHJhbCByb29mIGFybW9yKVxuICAgICAgeyB4OiAxMTQyLCBzdGFydFk6IDIwMCB9LFxuICAgIF07XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkVHdpbkdhbnRyaWVzKHNlZWRPZmZzZXQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGppdHRlciA9IE1hdGgucm91bmQoTWF0aC5jb3Moc2VlZE9mZnNldCAqIDEuOSkgKiA4KTtcbiAgICB0aGlzLmluaXRSb2xsaW5nR3JvdW5kKDY4NCwgc2VlZE9mZnNldCwgMTgsIDEwKTtcblxuICAgIC8vIEhpZ2ggb3V0ZXIgcmlkZ2VzIG92ZXJsb29raW5nIGNlbnRyYWwgYmFzaW5cbiAgICB0aGlzLnBsYXllclNwYXduWCA9IDE5NjtcbiAgICB0aGlzLmVuZW15U3Bhd25YID0gMTg1MjtcbiAgICB0aGlzLmZsYXR0ZW5Hcm91bmRTcGFuKDcwLCAyOTgsIDY2NiwgNDQpO1xuICAgIHRoaXMuZmxhdHRlbkdyb3VuZFNwYW4oMTc1MCwgMTk3OCwgNjY2LCA0NCk7XG5cbiAgICBjb25zdCBsZWZ0VHVuWDAgPSAzMzUgKyBqaXR0ZXI7XG4gICAgY29uc3QgbGVmdFR1blgxID0gbGVmdFR1blgwICsgMTcwO1xuICAgIGNvbnN0IGxlZnRGbG9vciA9IDY3NDtcbiAgICB0aGlzLmZsYXR0ZW5Hcm91bmRTcGFuKGxlZnRUdW5YMCAtIDI4LCBsZWZ0VHVuWDEgKyAyOCwgbGVmdEZsb29yLCAzNCk7XG5cbiAgICBjb25zdCBtaWRUdW5YMCA9IDg3NjtcbiAgICBjb25zdCBtaWRUdW5YMSA9IDExNzI7XG4gICAgY29uc3QgbWlkRmxvb3IgPSA3MTg7XG4gICAgY29uc3QgbWlkUmFtcCA9IDU4O1xuXG4gICAgY29uc3QgcmlnaHRUdW5YMCA9IDE1NDMgLSBqaXR0ZXI7XG4gICAgY29uc3QgcmlnaHRUdW5YMSA9IHJpZ2h0VHVuWDAgKyAxNzA7XG4gICAgY29uc3QgcmlnaHRGbG9vciA9IDY3NDtcbiAgICB0aGlzLmZsYXR0ZW5Hcm91bmRTcGFuKHJpZ2h0VHVuWDAgLSAyOCwgcmlnaHRUdW5YMSArIDI4LCByaWdodEZsb29yLCAzNCk7XG5cbiAgICAvLyBGbGF0IGlubmVyIGNvdXJ0eWFyZHMgZm9yIGZvcndhcmQgYXJtb3Igc2hpZWxkcyArIGNvbGxhcHNpYmxlIGNvbnRhaW5lciB0b3dlcnNcbiAgICB0aGlzLmZsYXR0ZW5Hcm91bmRTcGFuKDUzNiwgbWlkVHVuWDAgKyA4LCA3MTYsIDE4KTtcbiAgICB0aGlzLmZsYXR0ZW5Hcm91bmRTcGFuKG1pZFR1blgxIC0gOCwgMTUxMiwgNzE2LCAxOCk7XG4gICAgdGhpcy5jYXJ2ZUdyb3VuZERpcFdpdGhSYW1wcyhtaWRUdW5YMCwgbWlkVHVuWDEsIG1pZEZsb29yLCBtaWRSYW1wKTtcblxuICAgIHRoaXMudHVubmVscyA9IFtcbiAgICAgIHtcbiAgICAgICAgeDA6IGxlZnRUdW5YMCxcbiAgICAgICAgeDE6IGxlZnRUdW5YMSxcbiAgICAgICAgZmxvb3JZOiBsZWZ0Rmxvb3IsXG4gICAgICAgIGNlaWxpbmdZOiBsZWZ0Rmxvb3IgLSAxMTYsXG4gICAgICAgIGFyY2hSaXNlOiAxMixcbiAgICAgICAgcm9vZlRvcFk6IGxlZnRGbG9vciAtIDE3MixcbiAgICAgICAga2luZDogJ292ZXJwYXNzJyxcbiAgICAgICAgcmFtcFdpZHRoOiAwLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgeDA6IG1pZFR1blgwLFxuICAgICAgICB4MTogbWlkVHVuWDEsXG4gICAgICAgIGZsb29yWTogbWlkRmxvb3IsXG4gICAgICAgIGNlaWxpbmdZOiBtaWRGbG9vciAtIDExNixcbiAgICAgICAgYXJjaFJpc2U6IDEyLFxuICAgICAgICByb29mVG9wWTogbWlkRmxvb3IgLSAxNzAsIC8vIDU0OCAodGhpbm5lciB+MzgtNDRweCByb29mIHdpdGggdGVycmFjZWQgd2luZ3MpXG4gICAgICAgIGtpbmQ6ICdjaXRhZGVsJyxcbiAgICAgICAgcmFtcFdpZHRoOiBtaWRSYW1wLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgeDA6IHJpZ2h0VHVuWDAsXG4gICAgICAgIHgxOiByaWdodFR1blgxLFxuICAgICAgICBmbG9vclk6IHJpZ2h0Rmxvb3IsXG4gICAgICAgIGNlaWxpbmdZOiByaWdodEZsb29yIC0gMTE2LFxuICAgICAgICBhcmNoUmlzZTogMTIsXG4gICAgICAgIHJvb2ZUb3BZOiByaWdodEZsb29yIC0gMTcyLFxuICAgICAgICBraW5kOiAnb3ZlcnBhc3MnLFxuICAgICAgICByYW1wV2lkdGg6IDAsXG4gICAgICB9LFxuICAgIF07XG5cbiAgICB0aGlzLmJhcnJpZXIgPSB7XG4gICAgICB4OiAxMDI0LFxuICAgICAgd2lkdGg6IDEwNCxcbiAgICAgIGJhc2VXaWR0aDogMTI2LFxuICAgICAgYmFzZVk6IG1pZEZsb29yLFxuICAgICAgdG9wWTogMzc0LFxuICAgICAgbGV2ZWxzOiA0LFxuICAgIH07XG5cbiAgICAvLyBUb3dlcmluZyBtdWx0aS10aWVyIHNreSBnYW50cmllcyBvbiBib3RoIHNpZGVzXG4gICAgdGhpcy50b3dlcnMgPSBbXG4gICAgICB7XG4gICAgICAgIHg6IE1hdGgucm91bmQoKGxlZnRUdW5YMCArIGxlZnRUdW5YMSkgKiAwLjUpIC0gNixcbiAgICAgICAgd2lkdGg6IDgyLFxuICAgICAgICBiYXNlWTogdGhpcy50dW5uZWxzWzBdLnJvb2ZUb3BZLFxuICAgICAgICBoZWlnaHQ6IDI0MixcbiAgICAgICAgc3R5bGU6ICdnYW50cnknLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgeDogTWF0aC5yb3VuZCgocmlnaHRUdW5YMCArIHJpZ2h0VHVuWDEpICogMC41KSArIDYsXG4gICAgICAgIHdpZHRoOiA4MixcbiAgICAgICAgYmFzZVk6IHRoaXMudHVubmVsc1syXS5yb29mVG9wWSxcbiAgICAgICAgaGVpZ2h0OiAyNDIsXG4gICAgICAgIHN0eWxlOiAnZ2FudHJ5JyxcbiAgICAgIH0sXG4gICAgXTtcblxuICAgIC8vIENvbGxhcHNpYmxlIHN1cHBvcnRzIGhvbGRpbmcgY291cnR5YXJkIGNvbnRhaW5lciBweXJhbWlkcyArIGNlbnRyYWwgdHVubmVsIHJvb2Ygcmlnc1xuICAgIHRoaXMuc3VwcG9ydFNwZWNzID0gW1xuICAgICAgeyB4OiA2NjAsIHRpZXI6IDAsIHdpZHRoOiA5NiwgaGVpZ2h0OiA2MiB9LFxuICAgICAgeyB4OiA3NjAsIHRpZXI6IDAsIHdpZHRoOiA5NiwgaGVpZ2h0OiA2MiB9LFxuICAgICAgeyB4OiAxMjg4LCB0aWVyOiAwLCB3aWR0aDogOTYsIGhlaWdodDogNjIgfSxcbiAgICAgIHsgeDogMTM4OCwgdGllcjogMCwgd2lkdGg6IDk2LCBoZWlnaHQ6IDYyIH0sXG4gICAgICB7IHg6IDkyMiwgdGllcjogMCwgd2lkdGg6IDg4LCBoZWlnaHQ6IDQ4LCBzdGFydFk6IDIyMCB9LFxuICAgICAgeyB4OiAxMTI2LCB0aWVyOiAwLCB3aWR0aDogODgsIGhlaWdodDogNDgsIHN0YXJ0WTogMjIwIH0sXG4gICAgXTtcblxuICAgIHRoaXMuY29udGFpbmVyU3BlY3MgPSBbXG4gICAgICB7IHg6IDY2MCwgdGllcjogMCwgdmFyaWFudDogJ3J1c3QnIH0sXG4gICAgICB7IHg6IDc2MCwgdGllcjogMCwgdmFyaWFudDogJ3NsYXRlJyB9LFxuICAgICAgeyB4OiA3MTAsIHRpZXI6IDEsIHZhcmlhbnQ6ICdzbGF0ZScgfSxcbiAgICAgIHsgeDogMTI4OCwgdGllcjogMCwgdmFyaWFudDogJ3NsYXRlJyB9LFxuICAgICAgeyB4OiAxMzg4LCB0aWVyOiAwLCB2YXJpYW50OiAncnVzdCcgfSxcbiAgICAgIHsgeDogMTMzOCwgdGllcjogMSwgdmFyaWFudDogJ3J1c3QnIH0sXG5cbiAgICAgIC8vIENvbnRhaW5lcnMgc3RhY2tlZCBhdG9wIGNlbnRyYWwgdHVubmVsIHJvb2Ygc3VwcG9ydHNcbiAgICAgIHsgeDogOTIyLCB0aWVyOiAwLCB2YXJpYW50OiAnc2xhdGUnLCBzdGFydFk6IDIyMCB9LFxuICAgICAgeyB4OiAxMTI2LCB0aWVyOiAwLCB2YXJpYW50OiAncnVzdCcsIHN0YXJ0WTogMjIwIH0sXG4gICAgXTtcblxuICAgIC8vIENvbGxhcHNpYmxlIGZvcndhcmQgYXJtb3JlZCBzaGllbGQgd2FsbHMgKyBjZW50cmFsIHJvb2YgYXJtb3JlZCBibG9ja3MgKyBwaWxsYXIgY2FwXG4gICAgdGhpcy5hcm1vcmVkQmxvY2tzID0gW1xuICAgICAgeyB4OiA1NjAsIHk6IDcxNiwgd2lkdGg6IDQ4LCBoZWlnaHQ6IDEwOCwgc3R5bGU6ICdzaGllbGQnLCB0aWVyOiAwLCBzdGFydFk6IDU0MCB9LFxuICAgICAgeyB4OiAxNDg4LCB5OiA3MTYsIHdpZHRoOiA0OCwgaGVpZ2h0OiAxMDgsIHN0eWxlOiAnc2hpZWxkJywgdGllcjogMCwgc3RhcnRZOiA1NDAgfSxcbiAgICAgIHsgeDogOTIyLCB5OiA0NjgsIHdpZHRoOiA1OCwgaGVpZ2h0OiA0Niwgc3R5bGU6ICdidW5rZXInLCB0aWVyOiAxLCBzdGFydFk6IDIyMCB9LFxuICAgICAgeyB4OiAxMTI2LCB5OiA0NjgsIHdpZHRoOiA1OCwgaGVpZ2h0OiA0Niwgc3R5bGU6ICdidW5rZXInLCB0aWVyOiAxLCBzdGFydFk6IDIyMCB9LFxuICAgICAgeyB4OiAxMDI0LCB5OiAzNzQsIHdpZHRoOiAxMDYsIGhlaWdodDogMjgsIHN0eWxlOiAnY2FwJywgdGllcjogMiwgb25CYXJyaWVyOiB0cnVlIH0sXG4gICAgXTtcblxuICAgIC8vIDQgcGFpcnMgb2YgYmFycmVscyAoOCB0b3RhbCkgYXQgNCBkaXN0aW5jdCBlbGV2YXRpb25zOiA2MDgsIDU3MCwgNTAyLCA0MjJcbiAgICB0aGlzLmJhcnJlbFNwb3RzID0gW1xuICAgICAgeyB4OiA1NjAsIHN0YXJ0WTogMjAwIH0sIC8vIFBhaXIgMTogeSA9IDYwOCAoYXRvcCBmb3J3YXJkIGFybW9yZWQgc2hpZWxkcylcbiAgICAgIHsgeDogMTQ4OCwgc3RhcnRZOiAyMDAgfSxcbiAgICAgIHsgeDogNzEwLCBzdGFydFk6IDIwMCB9LCAvLyBQYWlyIDI6IHkgPSA1NzAgKGF0b3AgY291cnR5YXJkIHB5cmFtaWRzKVxuICAgICAgeyB4OiAxMzM4LCBzdGFydFk6IDIwMCB9LFxuICAgICAgeyB4OiBsZWZ0VHVuWDEgLSAyNCwgc3RhcnRZOiAyMDAgfSwgLy8gUGFpciAzOiB5ID0gNTAyIChhdG9wIG91dGVyIG92ZXJwYXNzIHJvb2ZzKVxuICAgICAgeyB4OiByaWdodFR1blgwICsgMjQsIHN0YXJ0WTogMjAwIH0sXG4gICAgICB7IHg6IDkyMiwgc3RhcnRZOiAyMDAgfSwgLy8gUGFpciA0OiB5ID0gNDIyIChhdG9wIGNlbnRyYWwgcm9vZiBhcm1vcmVkIGJsb2NrcylcbiAgICAgIHsgeDogMTEyNiwgc3RhcnRZOiAyMDAgfSxcbiAgICBdO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZEFybW9yZWRDaXRhZGVsKHNlZWRPZmZzZXQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGppdHRlciA9IE1hdGgucm91bmQoTWF0aC5zaW4oc2VlZE9mZnNldCAqIDIuMSkgKiA4KTtcbiAgICB0aGlzLmluaXRSb2xsaW5nR3JvdW5kKDcwNCwgc2VlZE9mZnNldCwgMTYsIDgpO1xuXG4gICAgdGhpcy5wbGF5ZXJTcGF3blggPSAyMDU7XG4gICAgdGhpcy5lbmVteVNwYXduWCA9IDE4NDM7XG4gICAgdGhpcy5mbGF0dGVuR3JvdW5kU3Bhbig4MCwgMzE1LCA3MDYsIDQ4KTtcbiAgICB0aGlzLmZsYXR0ZW5Hcm91bmRTcGFuKDE3MzMsIDE5NjgsIDcwNiwgNDgpO1xuXG4gICAgY29uc3QgbGVmdFR1blgwID0gMzg1ICsgaml0dGVyO1xuICAgIGNvbnN0IGxlZnRUdW5YMSA9IGxlZnRUdW5YMCArIDE2NTtcbiAgICBjb25zdCBsZWZ0Rmxvb3IgPSA3MDI7XG4gICAgdGhpcy5mbGF0dGVuR3JvdW5kU3BhbihsZWZ0VHVuWDAgLSAzMCwgbGVmdFR1blgxICsgMzAsIGxlZnRGbG9vciwgMzQpO1xuXG4gICAgLy8gV2lkZSBjZW50cmFsIGNpdGFkZWwgYnVua2VyIHR1bm5lbCB3aXRoIHRoaW4gdGVycmFjZWQgcm9vZiB3aW5nc1xuICAgIGNvbnN0IG1pZFR1blgwID0gODA4O1xuICAgIGNvbnN0IG1pZFR1blgxID0gMTI0MDtcbiAgICBjb25zdCBtaWRGbG9vciA9IDcyMDtcbiAgICBjb25zdCBtaWRSYW1wID0gNzI7XG4gICAgdGhpcy5jYXJ2ZUdyb3VuZERpcFdpdGhSYW1wcyhtaWRUdW5YMCwgbWlkVHVuWDEsIG1pZEZsb29yLCBtaWRSYW1wKTtcblxuICAgIGNvbnN0IHJpZ2h0VHVuWDAgPSAxNDk4IC0gaml0dGVyO1xuICAgIGNvbnN0IHJpZ2h0VHVuWDEgPSByaWdodFR1blgwICsgMTY1O1xuICAgIGNvbnN0IHJpZ2h0Rmxvb3IgPSA3MDI7XG4gICAgdGhpcy5mbGF0dGVuR3JvdW5kU3BhbihyaWdodFR1blgwIC0gMzAsIHJpZ2h0VHVuWDEgKyAzMCwgcmlnaHRGbG9vciwgMzQpO1xuXG4gICAgLy8gU3Vua2VuIGNvdXJ0eWFyZCBiYXlzIGJldHdlZW4gc2lkZSB0dW5uZWxzIGFuZCBjZW50cmFsIGNpdGFkZWxcbiAgICB0aGlzLmZsYXR0ZW5Hcm91bmRTcGFuKDU4OCwgNzA0LCA3NTYsIDIwKTtcbiAgICB0aGlzLmZsYXR0ZW5Hcm91bmRTcGFuKDEzNDQsIDE0NjAsIDc1NiwgMjApO1xuXG4gICAgdGhpcy50dW5uZWxzID0gW1xuICAgICAge1xuICAgICAgICB4MDogbGVmdFR1blgwLFxuICAgICAgICB4MTogbGVmdFR1blgxLFxuICAgICAgICBmbG9vclk6IGxlZnRGbG9vcixcbiAgICAgICAgY2VpbGluZ1k6IGxlZnRGbG9vciAtIDExNCxcbiAgICAgICAgYXJjaFJpc2U6IDEyLFxuICAgICAgICByb29mVG9wWTogbGVmdEZsb29yIC0gMTY2LFxuICAgICAgICBraW5kOiAnb3ZlcnBhc3MnLFxuICAgICAgICByYW1wV2lkdGg6IDAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB4MDogbWlkVHVuWDAsXG4gICAgICAgIHgxOiBtaWRUdW5YMSxcbiAgICAgICAgZmxvb3JZOiBtaWRGbG9vcixcbiAgICAgICAgY2VpbGluZ1k6IG1pZEZsb29yIC0gMTE4LFxuICAgICAgICBhcmNoUmlzZTogMTIsXG4gICAgICAgIHJvb2ZUb3BZOiBtaWRGbG9vciAtIDE3MiwgLy8gNTQ4ICh0aGlubmVyIH40MC00MnB4IHJvb2YpXG4gICAgICAgIGtpbmQ6ICdjaXRhZGVsJyxcbiAgICAgICAgcmFtcFdpZHRoOiBtaWRSYW1wLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgeDA6IHJpZ2h0VHVuWDAsXG4gICAgICAgIHgxOiByaWdodFR1blgxLFxuICAgICAgICBmbG9vclk6IHJpZ2h0Rmxvb3IsXG4gICAgICAgIGNlaWxpbmdZOiByaWdodEZsb29yIC0gMTE0LFxuICAgICAgICBhcmNoUmlzZTogMTIsXG4gICAgICAgIHJvb2ZUb3BZOiByaWdodEZsb29yIC0gMTY2LFxuICAgICAgICBraW5kOiAnb3ZlcnBhc3MnLFxuICAgICAgICByYW1wV2lkdGg6IDAsXG4gICAgICB9LFxuICAgIF07XG5cbiAgICAvLyBUYWxsIGNlbnRyYWwgY2l0YWRlbCBzcGlyZSBzcGxpdCBpbnRvIDQgY29sbGFwc2libGUgbGV2ZWxzXG4gICAgdGhpcy5iYXJyaWVyID0ge1xuICAgICAgeDogMTAyNCxcbiAgICAgIHdpZHRoOiAxMDgsXG4gICAgICBiYXNlV2lkdGg6IDEzMixcbiAgICAgIGJhc2VZOiBtaWRGbG9vcixcbiAgICAgIHRvcFk6IDM2MCxcbiAgICAgIGxldmVsczogNCxcbiAgICB9O1xuXG4gICAgLy8gVHdpbiB0YWxsIHNtb2tlc3RhY2tzIG9uIG91dGVyIHR1bm5lbHNcbiAgICB0aGlzLnRvd2VycyA9IFtcbiAgICAgIHtcbiAgICAgICAgeDogTWF0aC5yb3VuZCgobGVmdFR1blgwICsgbGVmdFR1blgxKSAqIDAuNSkgLSA4LFxuICAgICAgICB3aWR0aDogNjYsXG4gICAgICAgIGJhc2VZOiB0aGlzLnR1bm5lbHNbMF0ucm9vZlRvcFksXG4gICAgICAgIGhlaWdodDogMjA0LFxuICAgICAgICBzdHlsZTogJ3Ntb2tlc3RhY2snLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgeDogTWF0aC5yb3VuZCgocmlnaHRUdW5YMCArIHJpZ2h0VHVuWDEpICogMC41KSArIDgsXG4gICAgICAgIHdpZHRoOiA2NixcbiAgICAgICAgYmFzZVk6IHRoaXMudHVubmVsc1syXS5yb29mVG9wWSxcbiAgICAgICAgaGVpZ2h0OiAyMDQsXG4gICAgICAgIHN0eWxlOiAnc21va2VzdGFjaycsXG4gICAgICB9LFxuICAgIF07XG5cbiAgICAvLyBHcm91bmQgY291cnR5YXJkIHN1cHBvcnRzICsgZWxldmF0ZWQgc3VwcG9ydHMgYXRvcCB0aGUgdGhpbm5lciBjaXRhZGVsIHJvb2Ygd2luZ3NcbiAgICB0aGlzLnN1cHBvcnRTcGVjcyA9IFtcbiAgICAgIHsgeDogNjQ2LCB0aWVyOiAwLCB3aWR0aDogOTYsIGhlaWdodDogNjAsIHN0YXJ0WTogNDIwIH0sXG4gICAgICB7IHg6IDE0MDIsIHRpZXI6IDAsIHdpZHRoOiA5NiwgaGVpZ2h0OiA2MCwgc3RhcnRZOiA0MjAgfSxcbiAgICAgIHsgeDogODY2LCB0aWVyOiAwLCB3aWR0aDogOTAsIGhlaWdodDogNTQsIHN0YXJ0WTogMjIwIH0sXG4gICAgICB7IHg6IDExODIsIHRpZXI6IDAsIHdpZHRoOiA5MCwgaGVpZ2h0OiA1NCwgc3RhcnRZOiAyMjAgfSxcbiAgICBdO1xuXG4gICAgdGhpcy5jb250YWluZXJTcGVjcyA9IFtcbiAgICAgIHsgeDogNjQ2LCB0aWVyOiAwLCB2YXJpYW50OiAncnVzdCcsIHN0YXJ0WTogNDIwIH0sXG4gICAgICB7IHg6IDY0NiwgdGllcjogMSwgdmFyaWFudDogJ3NsYXRlJywgc3RhcnRZOiA0MjAgfSxcbiAgICAgIHsgeDogMTQwMiwgdGllcjogMCwgdmFyaWFudDogJ3NsYXRlJywgc3RhcnRZOiA0MjAgfSxcbiAgICAgIHsgeDogMTQwMiwgdGllcjogMSwgdmFyaWFudDogJ3J1c3QnLCBzdGFydFk6IDQyMCB9LFxuXG4gICAgICAvLyAyLXRpZXIgY29udGFpbmVyIHN0YWNrcyBvbiB0aGUgdGhpbm5lciBjaXRhZGVsIHJvb2Ygd2luZ3MgKGtlZXBpbmcgc2FtZSBvdmVyYWxsIGhlaWdodClcbiAgICAgIHsgeDogODY2LCB0aWVyOiAwLCB2YXJpYW50OiAnc2xhdGUnLCBzdGFydFk6IDIyMCB9LFxuICAgICAgeyB4OiA4NjYsIHRpZXI6IDEsIHZhcmlhbnQ6ICdydXN0Jywgc3RhcnRZOiAyMjAgfSxcbiAgICAgIHsgeDogMTE4MiwgdGllcjogMCwgdmFyaWFudDogJ3J1c3QnLCBzdGFydFk6IDIyMCB9LFxuICAgICAgeyB4OiAxMTgyLCB0aWVyOiAxLCB2YXJpYW50OiAnc2xhdGUnLCBzdGFydFk6IDIyMCB9LFxuICAgIF07XG5cbiAgICAvLyBDb2xsYXBzaWJsZSAyLWxldmVsIGZsYW5raW5nIGFybW9yZWQgdG93ZXJzICsgY2FwIGF0b3AgY2VudHJhbCBwaWxsYXJcbiAgICB0aGlzLmFybW9yZWRCbG9ja3MgPSBbXG4gICAgICB7IHg6IDk0NiwgeTogNTUyLCB3aWR0aDogNDIsIGhlaWdodDogOTIsIHN0eWxlOiAnYnVua2VyJywgdGllcjogMCwgc3RhcnRZOiAyMjAgfSxcbiAgICAgIHsgeDogOTQ2LCB5OiA0NjAsIHdpZHRoOiA0MiwgaGVpZ2h0OiA5Miwgc3R5bGU6ICdidW5rZXInLCB0aWVyOiAxLCBzdGFydFk6IDIyMCB9LFxuICAgICAgeyB4OiAxMTAyLCB5OiA1NTIsIHdpZHRoOiA0MiwgaGVpZ2h0OiA5Miwgc3R5bGU6ICdidW5rZXInLCB0aWVyOiAwLCBzdGFydFk6IDIyMCB9LFxuICAgICAgeyB4OiAxMTAyLCB5OiA0NjAsIHdpZHRoOiA0MiwgaGVpZ2h0OiA5Miwgc3R5bGU6ICdidW5rZXInLCB0aWVyOiAxLCBzdGFydFk6IDIyMCB9LFxuICAgICAgeyB4OiAxMDI0LCB5OiAzNjAsIHdpZHRoOiAxMDgsIGhlaWdodDogMzIsIHN0eWxlOiAnY2FwJywgdGllcjogMiwgb25CYXJyaWVyOiB0cnVlIH0sXG4gICAgXTtcblxuICAgIC8vIDQgcGFpcnMgb2YgYmFycmVscyAoOCB0b3RhbCkgYXQgNCBkaXN0aW5jdCBlbGV2YXRpb25zOiA2MTIsIDUzNiwgNDIwLCAzNjhcbiAgICB0aGlzLmJhcnJlbFNwb3RzID0gW1xuICAgICAgeyB4OiA2NDYsIHN0YXJ0WTogMjAwIH0sIC8vIFBhaXIgMTogeSA9IDYxMiAoY291cnR5YXJkIHN0YWNrcylcbiAgICAgIHsgeDogMTQwMiwgc3RhcnRZOiAyMDAgfSxcbiAgICAgIHsgeDogbGVmdFR1blgxIC0gMjQsIHN0YXJ0WTogMjAwIH0sIC8vIFBhaXIgMjogeSA9IDUzNiAob3V0ZXIgb3ZlcnBhc3Mgcm9vZnMpXG4gICAgICB7IHg6IHJpZ2h0VHVuWDAgKyAyNCwgc3RhcnRZOiAyMDAgfSxcbiAgICAgIHsgeDogODY2LCBzdGFydFk6IDIwMCB9LCAvLyBQYWlyIDM6IHkgPSA0MjAgKGNpdGFkZWwgd2luZyAyLXRpZXIgc3RhY2tzKVxuICAgICAgeyB4OiAxMTgyLCBzdGFydFk6IDIwMCB9LFxuICAgICAgeyB4OiA5NDYsIHN0YXJ0WTogMjAwIH0sIC8vIFBhaXIgNDogeSA9IDM2OCAoYXRvcCBmbGFua2luZyBhcm1vcmVkIHRvd2VycylcbiAgICAgIHsgeDogMTEwMiwgc3RhcnRZOiAyMDAgfSxcbiAgICBdO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFN1bmtlbkRlcG90KHNlZWRPZmZzZXQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGppdHRlciA9IE1hdGgucm91bmQoTWF0aC5jb3Moc2VlZE9mZnNldCAqIDIuMykgKiA4KTtcbiAgICB0aGlzLmluaXRSb2xsaW5nR3JvdW5kKDY1OCwgc2VlZE9mZnNldCwgMTQsIDgpO1xuXG4gICAgLy8gSGlnaCBsb2FkaW5nIGRvY2tzIG9uIGxlZnQgJiByaWdodCBvdmVybG9va2luZyBhIGRlZXAgc3Vua2VuIHNjcmFwIHBpdFxuICAgIHRoaXMucGxheWVyU3Bhd25YID0gMjAwO1xuICAgIHRoaXMuZW5lbXlTcGF3blggPSAxODQ4O1xuICAgIHRoaXMuZmxhdHRlbkdyb3VuZFNwYW4oNzAsIDMxMCwgNjU2LCA0NCk7XG4gICAgdGhpcy5mbGF0dGVuR3JvdW5kU3BhbigxNzM4LCAxOTc4LCA2NTYsIDQ0KTtcblxuICAgIGNvbnN0IGxlZnRUdW5YMCA9IDM1NSArIGppdHRlcjtcbiAgICBjb25zdCBsZWZ0VHVuWDEgPSBsZWZ0VHVuWDAgKyAxNjA7XG4gICAgY29uc3QgbGVmdEZsb29yID0gNjYyO1xuICAgIHRoaXMuZmxhdHRlbkdyb3VuZFNwYW4obGVmdFR1blgwIC0gMjgsIGxlZnRUdW5YMSArIDI0LCBsZWZ0Rmxvb3IsIDMwKTtcblxuICAgIGNvbnN0IHJpZ2h0VHVuWDAgPSAxNTMzIC0gaml0dGVyO1xuICAgIGNvbnN0IHJpZ2h0VHVuWDEgPSByaWdodFR1blgwICsgMTYwO1xuICAgIGNvbnN0IHJpZ2h0Rmxvb3IgPSA2NjI7XG4gICAgdGhpcy5mbGF0dGVuR3JvdW5kU3BhbihyaWdodFR1blgwIC0gMjQsIHJpZ2h0VHVuWDEgKyAyOCwgcmlnaHRGbG9vciwgMzApO1xuXG4gICAgLy8gRGVlcCBzdW5rZW4gc2NyYXAgcGl0IGFjcm9zcyB0aGUgbWlkZGxlICh4OiA1NjAuLjE0ODggYXQgeSA9IDc0NilcbiAgICBjb25zdCBwaXRGbG9vciA9IDc0NjtcbiAgICB0aGlzLmNhcnZlR3JvdW5kRGlwV2l0aFJhbXBzKDU4OCwgMTQ2MCwgcGl0Rmxvb3IsIDY2KTtcblxuICAgIGNvbnN0IG1pZFR1blgwID0gODMyO1xuICAgIGNvbnN0IG1pZFR1blgxID0gMTIxNjtcblxuICAgIHRoaXMudHVubmVscyA9IFtcbiAgICAgIHtcbiAgICAgICAgeDA6IGxlZnRUdW5YMCxcbiAgICAgICAgeDE6IGxlZnRUdW5YMSxcbiAgICAgICAgZmxvb3JZOiBsZWZ0Rmxvb3IsXG4gICAgICAgIGNlaWxpbmdZOiBsZWZ0Rmxvb3IgLSAxMTQsXG4gICAgICAgIGFyY2hSaXNlOiAxMixcbiAgICAgICAgcm9vZlRvcFk6IGxlZnRGbG9vciAtIDE2OCwgLy8gNDk0XG4gICAgICAgIGtpbmQ6ICdvdmVycGFzcycsXG4gICAgICAgIHJhbXBXaWR0aDogMCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHgwOiBtaWRUdW5YMCxcbiAgICAgICAgeDE6IG1pZFR1blgxLFxuICAgICAgICBmbG9vclk6IHBpdEZsb29yLFxuICAgICAgICBjZWlsaW5nWTogcGl0Rmxvb3IgLSAxMTgsXG4gICAgICAgIGFyY2hSaXNlOiAxMixcbiAgICAgICAgcm9vZlRvcFk6IHBpdEZsb29yIC0gMTcyLCAvLyA1NzQgKHRoaW5uZXIgfjQwLTQ0cHggcm9vZilcbiAgICAgICAga2luZDogJ2NpdGFkZWwnLFxuICAgICAgICByYW1wV2lkdGg6IDAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB4MDogcmlnaHRUdW5YMCxcbiAgICAgICAgeDE6IHJpZ2h0VHVuWDEsXG4gICAgICAgIGZsb29yWTogcmlnaHRGbG9vcixcbiAgICAgICAgY2VpbGluZ1k6IHJpZ2h0Rmxvb3IgLSAxMTQsXG4gICAgICAgIGFyY2hSaXNlOiAxMixcbiAgICAgICAgcm9vZlRvcFk6IHJpZ2h0Rmxvb3IgLSAxNjgsIC8vIDQ5NFxuICAgICAgICBraW5kOiAnb3ZlcnBhc3MnLFxuICAgICAgICByYW1wV2lkdGg6IDAsXG4gICAgICB9LFxuICAgIF07XG5cbiAgICB0aGlzLmJhcnJpZXIgPSB7XG4gICAgICB4OiAxMDI0LFxuICAgICAgd2lkdGg6IDEwOCxcbiAgICAgIGJhc2VXaWR0aDogMTMyLFxuICAgICAgYmFzZVk6IHBpdEZsb29yLFxuICAgICAgdG9wWTogMzk0LFxuICAgICAgbGV2ZWxzOiA0LFxuICAgIH07XG5cbiAgICAvLyBIaWdoIGNyYW5lIHdhdGNodG93ZXJzIG9uIHRoZSBvdXRlciBsb2FkaW5nIGRvY2tzXG4gICAgdGhpcy50b3dlcnMgPSBbXG4gICAgICB7XG4gICAgICAgIHg6IE1hdGgucm91bmQoKGxlZnRUdW5YMCArIGxlZnRUdW5YMSkgKiAwLjUpIC0gNixcbiAgICAgICAgd2lkdGg6IDcyLFxuICAgICAgICBiYXNlWTogdGhpcy50dW5uZWxzWzBdLnJvb2ZUb3BZLFxuICAgICAgICBoZWlnaHQ6IDE5MCxcbiAgICAgICAgc3R5bGU6ICd3YXRjaHRvd2VyJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHg6IE1hdGgucm91bmQoKHJpZ2h0VHVuWDAgKyByaWdodFR1blgxKSAqIDAuNSkgKyA2LFxuICAgICAgICB3aWR0aDogODAsXG4gICAgICAgIGJhc2VZOiB0aGlzLnR1bm5lbHNbMl0ucm9vZlRvcFksXG4gICAgICAgIGhlaWdodDogMjI0LFxuICAgICAgICBzdHlsZTogJ2dhbnRyeScsXG4gICAgICB9LFxuICAgIF07XG5cbiAgICAvLyBTdGVwcGVkIHN1bmtlbiBwaXQgY29udGFpbmVyIHJpZ3MgYXRvcCBjb2xsYXBzaWJsZSB0cmVzdGxlIHN1cHBvcnRzXG4gICAgdGhpcy5zdXBwb3J0U3BlY3MgPSBbXG4gICAgICB7IHg6IDY0NCwgdGllcjogMCwgd2lkdGg6IDk2LCBoZWlnaHQ6IDY4IH0sXG4gICAgICB7IHg6IDc0NCwgdGllcjogMCwgd2lkdGg6IDk2LCBoZWlnaHQ6IDY4IH0sXG4gICAgICB7IHg6IDEzMDQsIHRpZXI6IDAsIHdpZHRoOiA5NiwgaGVpZ2h0OiA2OCB9LFxuICAgICAgeyB4OiAxNDA0LCB0aWVyOiAwLCB3aWR0aDogOTYsIGhlaWdodDogNjggfSxcbiAgICBdO1xuXG4gICAgdGhpcy5jb250YWluZXJTcGVjcyA9IFtcbiAgICAgIC8vIFN1bmtlbiBwaXQgb3V0ZXIgMi10aWVyIHN0YWNrcyAodG9wIDU5NCkgYW5kIGlubmVyIDEtdGllciBzdGFja3MgKHRvcCA2MzYpXG4gICAgICB7IHg6IDY0NCwgdGllcjogMCwgdmFyaWFudDogJ3J1c3QnIH0sXG4gICAgICB7IHg6IDc0NCwgdGllcjogMCwgdmFyaWFudDogJ3NsYXRlJyB9LFxuICAgICAgeyB4OiA2NDQsIHRpZXI6IDEsIHZhcmlhbnQ6ICdzbGF0ZScgfSxcblxuICAgICAgeyB4OiAxMzA0LCB0aWVyOiAwLCB2YXJpYW50OiAnc2xhdGUnIH0sXG4gICAgICB7IHg6IDE0MDQsIHRpZXI6IDAsIHZhcmlhbnQ6ICdydXN0JyB9LFxuICAgICAgeyB4OiAxNDA0LCB0aWVyOiAxLCB2YXJpYW50OiAnc2xhdGUnIH0sXG5cbiAgICAgIC8vIENvbnRhaW5lcnMgcGVyY2hlZCBvbiB0aGUgdGhpbm5lciBjZW50cmFsIGJ1bmtlciByb29mIHN1cHBvcnRpbmcgdGhlIGFybW9yZWQgcGFyYXBldHNcbiAgICAgIHsgeDogODk4LCB0aWVyOiAwLCB2YXJpYW50OiAncnVzdCcsIHN0YXJ0WTogMjIwIH0sXG4gICAgICB7IHg6IDExNTAsIHRpZXI6IDAsIHZhcmlhbnQ6ICdzbGF0ZScsIHN0YXJ0WTogMjIwIH0sXG4gICAgXTtcblxuICAgIC8vIENvbGxhcHNpYmxlIGFybW9yZWQgcGFyYXBldCBibG9ja3MgcGVyY2hlZCBvbiBjZW50cmFsIGNvbnRhaW5lcnMgKyBjYXAgYXRvcCBwaWxsYXJcbiAgICB0aGlzLmFybW9yZWRCbG9ja3MgPSBbXG4gICAgICB7IHg6IDg5OCwgeTogNTQyLCB3aWR0aDogNTgsIGhlaWdodDogOTYsIHN0eWxlOiAnc2hpZWxkJywgdGllcjogMSwgc3RhcnRZOiAyMjAgfSxcbiAgICAgIHsgeDogMTE1MCwgeTogNTQyLCB3aWR0aDogNTgsIGhlaWdodDogOTYsIHN0eWxlOiAnc2hpZWxkJywgdGllcjogMSwgc3RhcnRZOiAyMjAgfSxcbiAgICAgIHsgeDogMTAyNCwgeTogMzk0LCB3aWR0aDogMTA4LCBoZWlnaHQ6IDI4LCBzdHlsZTogJ2NhcCcsIHRpZXI6IDIsIG9uQmFycmllcjogdHJ1ZSB9LFxuICAgIF07XG5cbiAgICAvLyA0IHBhaXJzIG9mIGJhcnJlbHMgKDggdG90YWwpIGF0IDQgZGlzdGluY3QgZWxldmF0aW9uczogNjM2LCA1OTQsIDQ5NCwgNDQ2XG4gICAgdGhpcy5iYXJyZWxTcG90cyA9IFtcbiAgICAgIHsgeDogNzQ0LCBzdGFydFk6IDIwMCB9LCAvLyBQYWlyIDE6IHkgPSA2MzYgKGlubmVyIHBpdCAxLXRpZXIpXG4gICAgICB7IHg6IDEzMDQsIHN0YXJ0WTogMjAwIH0sXG4gICAgICB7IHg6IDY0NCwgc3RhcnRZOiAyMDAgfSwgLy8gUGFpciAyOiB5ID0gNTk0IChvdXRlciBwaXQgMi10aWVyKVxuICAgICAgeyB4OiAxNDA0LCBzdGFydFk6IDIwMCB9LFxuICAgICAgeyB4OiBsZWZ0VHVuWDEgLSAyMiwgc3RhcnRZOiAyMDAgfSwgLy8gUGFpciAzOiB5ID0gNDk0IChvdXRlciBsb2FkaW5nIGRvY2tzKVxuICAgICAgeyB4OiByaWdodFR1blgwICsgMjIsIHN0YXJ0WTogMjAwIH0sXG4gICAgICB7IHg6IDg5OCwgc3RhcnRZOiAyMDAgfSwgLy8gUGFpciA0OiB5ID0gNDQ2IChhdG9wIGNlbnRyYWwgcm9vZiBhcm1vcmVkIHBhcmFwZXRzKVxuICAgICAgeyB4OiAxMTUwLCBzdGFydFk6IDIwMCB9LFxuICAgIF07XG4gIH1cblxuICBwcml2YXRlIGZsYXR0ZW5Hcm91bmRTcGFuKHgwOiBudW1iZXIsIHgxOiBudW1iZXIsIHRhcmdldFk6IG51bWJlciwgZmVhdGhlciA9IDQ4KTogdm9pZCB7XG4gICAgY29uc3Qgc3RhcnQgPSBNYXRoLm1heCgwLCBNYXRoLmZsb29yKHgwKSk7XG4gICAgY29uc3QgZW5kID0gTWF0aC5taW4oV09STERfVyAtIDEsIE1hdGguY2VpbCh4MSkpO1xuICAgIGZvciAobGV0IHggPSBNYXRoLm1heCgwLCBzdGFydCAtIGZlYXRoZXIpOyB4IDw9IE1hdGgubWluKFdPUkxEX1cgLSAxLCBlbmQgKyBmZWF0aGVyKTsgeCsrKSB7XG4gICAgICBsZXQgdCA9IDE7XG4gICAgICBpZiAoeCA8IHN0YXJ0KSB7XG4gICAgICAgIHQgPSAoeCAtIChzdGFydCAtIGZlYXRoZXIpKSAvIGZlYXRoZXI7XG4gICAgICAgIHQgPSB0ICogdCAqICgzIC0gMiAqIHQpO1xuICAgICAgfSBlbHNlIGlmICh4ID4gZW5kKSB7XG4gICAgICAgIHQgPSAxIC0gKHggLSBlbmQpIC8gZmVhdGhlcjtcbiAgICAgICAgdCA9IHQgKiB0ICogKDMgLSAyICogdCk7XG4gICAgICB9XG4gICAgICB0aGlzLmluaXRpYWxIZWlnaHRzW3hdID0gTWF0aC5yb3VuZChQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5pbml0aWFsSGVpZ2h0c1t4XSwgdGFyZ2V0WSwgdCkpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2FydmVHcm91bmREaXBXaXRoUmFtcHMoeDA6IG51bWJlciwgeDE6IG51bWJlciwgZmxvb3JZOiBudW1iZXIsIHJhbXBXOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydCA9IE1hdGgubWF4KDAsIE1hdGguZmxvb3IoeDAgLSByYW1wVykpO1xuICAgIGNvbnN0IGVuZCA9IE1hdGgubWluKFdPUkxEX1cgLSAxLCBNYXRoLmNlaWwoeDEgKyByYW1wVykpO1xuICAgIGZvciAobGV0IHggPSBzdGFydDsgeCA8PSBlbmQ7IHgrKykge1xuICAgICAgbGV0IHQgPSAxO1xuICAgICAgaWYgKHggPCB4MCkge1xuICAgICAgICB0ID0gKHggLSBzdGFydCkgLyBNYXRoLm1heCgxLCByYW1wVyk7XG4gICAgICAgIHQgPSB0ICogdCAqICgzIC0gMiAqIHQpO1xuICAgICAgfSBlbHNlIGlmICh4ID4geDEpIHtcbiAgICAgICAgdCA9IDEgLSAoeCAtIHgxKSAvIE1hdGgubWF4KDEsIHJhbXBXKTtcbiAgICAgICAgdCA9IHQgKiB0ICogKDMgLSAyICogdCk7XG4gICAgICB9XG4gICAgICB0aGlzLmluaXRpYWxIZWlnaHRzW3hdID0gTWF0aC5yb3VuZChQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5pbml0aWFsSGVpZ2h0c1t4XSwgZmxvb3JZLCB0KSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRUdW5uZWxSb29mUHJvZmlsZVkodHVuOiBUdW5uZWxTcGVjLCB4OiBudW1iZXIpOiBudW1iZXIge1xuICAgIGlmICh0dW4ua2luZCA9PT0gJ292ZXJwYXNzJykge1xuICAgICAgY29uc3QgZWRnZURpc3QgPSBNYXRoLm1pbih4IC0gdHVuLngwLCB0dW4ueDEgLSB4KTtcbiAgICAgIGNvbnN0IGJldmVsID0gZWRnZURpc3QgPCAxNiA/ICgxNiAtIGVkZ2VEaXN0KSAqIDAuNTUgOiAwO1xuICAgICAgcmV0dXJuIHR1bi5yb29mVG9wWSArIGJldmVsO1xuICAgIH1cbiAgICBpZiAodHVuLmtpbmQgPT09ICdjaXRhZGVsJykge1xuICAgICAgY29uc3QgbnggPSBQaGFzZXIuTWF0aC5DbGFtcCgoeCAtIHR1bi54MCkgLyBNYXRoLm1heCgxLCB0dW4ueDEgLSB0dW4ueDApLCAwLCAxKTtcbiAgICAgIGlmIChueCA8IDAuMDUpIHtcbiAgICAgICAgcmV0dXJuIE1hdGgucm91bmQoUGhhc2VyLk1hdGguTGluZWFyKHR1bi5jZWlsaW5nWSAtIDEyLCB0dW4ucm9vZlRvcFkgKyAxMCwgbnggLyAwLjA1KSk7XG4gICAgICB9XG4gICAgICBpZiAobnggPiAwLjk1KSB7XG4gICAgICAgIHJldHVybiBNYXRoLnJvdW5kKFBoYXNlci5NYXRoLkxpbmVhcih0dW4uY2VpbGluZ1kgLSAxMiwgdHVuLnJvb2ZUb3BZICsgMTAsICgxIC0gbngpIC8gMC4wNSkpO1xuICAgICAgfVxuICAgICAgaWYgKG54IDwgMC4yOCB8fCBueCA+IDAuNzIpIHtcbiAgICAgICAgcmV0dXJuIHR1bi5yb29mVG9wWSArIDEwOyAvLyBGbGF0IHdpbmcgdGVycmFjZSBmb3IgZWxldmF0ZWQgc3VwcG9ydHMvY29udGFpbmVycy9hcm1vclxuICAgICAgfVxuICAgICAgaWYgKG54IDwgMC4zNCkge1xuICAgICAgICByZXR1cm4gTWF0aC5yb3VuZChQaGFzZXIuTWF0aC5MaW5lYXIodHVuLnJvb2ZUb3BZICsgMTAsIHR1bi5yb29mVG9wWSwgKG54IC0gMC4yOCkgLyAwLjA2KSk7XG4gICAgICB9XG4gICAgICBpZiAobnggPiAwLjY2KSB7XG4gICAgICAgIHJldHVybiBNYXRoLnJvdW5kKFBoYXNlci5NYXRoLkxpbmVhcih0dW4ucm9vZlRvcFkgKyAxMCwgdHVuLnJvb2ZUb3BZLCAoMC43MiAtIG54KSAvIDAuMDYpKTtcbiAgICAgIH1cbiAgICAgIHJldHVybiB0dW4ucm9vZlRvcFk7XG4gICAgfVxuICAgIC8vIFVuZGVyZ3JvdW5kIG1vdW5kIHJvb2YgcmlzZXMgZ3JhY2VmdWxseSBmcm9tIHRoZSB0dW5uZWwgcG9ydGFscyB0b3dhcmQgcm9vZlRvcFlcbiAgICBjb25zdCBueCA9IFBoYXNlci5NYXRoLkNsYW1wKCh4IC0gdHVuLngwKSAvIE1hdGgubWF4KDEsIHR1bi54MSAtIHR1bi54MCksIDAsIDEpO1xuICAgIGNvbnN0IGRvbWUgPSBNYXRoLnNpbihueCAqIE1hdGguUEkpO1xuICAgIGNvbnN0IHNob3VsZGVyID0gTWF0aC5wb3coZG9tZSwgMC4zNSk7XG4gICAgcmV0dXJuIE1hdGgucm91bmQoUGhhc2VyLk1hdGguTGluZWFyKHR1bi5jZWlsaW5nWSAtIDEyLCB0dW4ucm9vZlRvcFksIHNob3VsZGVyKSk7XG4gIH1cblxuICBwcml2YXRlIGdldFR1bm5lbENlaWxpbmdZKHR1bjogVHVubmVsU3BlYywgeDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCBueCA9IFBoYXNlci5NYXRoLkNsYW1wKCh4IC0gdHVuLngwKSAvIE1hdGgubWF4KDEsIHR1bi54MSAtIHR1bi54MCksIDAsIDEpO1xuICAgIGNvbnN0IGFyY2ggPSBNYXRoLnNpbihueCAqIE1hdGguUEkpICogdHVuLmFyY2hSaXNlO1xuICAgIHJldHVybiBNYXRoLnJvdW5kKHR1bi5jZWlsaW5nWSAtIGFyY2gpO1xuICB9XG5cbiAgcHJpdmF0ZSBwb3B1bGF0ZU1hc2tGcm9tTGF5b3V0KCk6IHZvaWQge1xuICAgIHRoaXMubWFzay5maWxsKDApO1xuXG4gICAgLy8gMS4gQmFzZSBncm91bmQgKyBiZWRyb2NrXG4gICAgZm9yIChsZXQgeCA9IDA7IHggPCBXT1JMRF9XOyB4KyspIHtcbiAgICAgIGNvbnN0IHRvcFkgPSBNYXRoLmZsb29yKHRoaXMuaW5pdGlhbEhlaWdodHNbeF0pO1xuICAgICAgZm9yIChsZXQgeSA9IHRvcFk7IHkgPCBCRURST0NLX1k7IHkrKykge1xuICAgICAgICB0aGlzLm1hc2tbeSAqIFdPUkxEX1cgKyB4XSA9IDE7XG4gICAgICB9XG4gICAgICBmb3IgKGxldCB5ID0gQkVEUk9DS19ZOyB5IDwgV09STERfSDsgeSsrKSB7XG4gICAgICAgIHRoaXMubWFza1t5ICogV09STERfVyArIHhdID0gMjsgLy8gSW5kZXN0cnVjdGlibGUgc3RlZWwgZm91bmRhdGlvblxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDIuIFR1bm5lbCByb29mcyAvIG92ZXJoZWFkIGhpbGwgYnJpZGdlcyAoY2FydmluZyBjbGVhbiBzbG90IGZvciBzZWdtZW50ZWQgY2VudHJhbCBwaWxsYXIpXG4gICAgY29uc3QgYiA9IHRoaXMuYmFycmllcjtcbiAgICBjb25zdCBiU2xvdExlZnQgPSBNYXRoLmZsb29yKGIueCAtIGIud2lkdGggKiAwLjUpIC0gMTtcbiAgICBjb25zdCBiU2xvdFJpZ2h0ID0gTWF0aC5jZWlsKGIueCArIGIud2lkdGggKiAwLjUpICsgMTtcbiAgICBmb3IgKGNvbnN0IHR1biBvZiB0aGlzLnR1bm5lbHMpIHtcbiAgICAgIGNvbnN0IHhTdGFydCA9IE1hdGgubWF4KDAsIE1hdGguZmxvb3IodHVuLngwKSk7XG4gICAgICBjb25zdCB4RW5kID0gTWF0aC5taW4oV09STERfVyAtIDEsIE1hdGguY2VpbCh0dW4ueDEpKTtcbiAgICAgIGZvciAobGV0IHggPSB4U3RhcnQ7IHggPD0geEVuZDsgeCsrKSB7XG4gICAgICAgIGlmICh4ID4gYlNsb3RMZWZ0ICYmIHggPCBiU2xvdFJpZ2h0KSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgdG9wWSA9IE1hdGgubWF4KDIwLCBNYXRoLmZsb29yKHRoaXMuZ2V0VHVubmVsUm9vZlByb2ZpbGVZKHR1biwgeCkpKTtcbiAgICAgICAgY29uc3QgYm90WSA9IE1hdGgubWluKEJFRFJPQ0tfWSAtIDEsIE1hdGguZmxvb3IodGhpcy5nZXRUdW5uZWxDZWlsaW5nWSh0dW4sIHgpKSk7XG4gICAgICAgIGZvciAobGV0IHkgPSB0b3BZOyB5IDw9IGJvdFk7IHkrKykge1xuICAgICAgICAgIHRoaXMubWFza1t5ICogV09STERfVyArIHhdID0gMTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDMuIERlc3RydWN0aWJsZSBzaWRlIHRvd2VycyAmIHRhbGwgbXVsdGktdGllciBnYW50cmllc1xuICAgIGZvciAoY29uc3QgdHcgb2YgdGhpcy50b3dlcnMpIHtcbiAgICAgIGNvbnN0IHgwID0gTWF0aC5tYXgoMCwgTWF0aC5mbG9vcih0dy54IC0gdHcud2lkdGggKiAwLjUpKTtcbiAgICAgIGNvbnN0IHgxID0gTWF0aC5taW4oV09STERfVyAtIDEsIE1hdGguY2VpbCh0dy54ICsgdHcud2lkdGggKiAwLjUpKTtcbiAgICAgIGNvbnN0IHRvcFkgPSBNYXRoLm1heCgyNCwgTWF0aC5mbG9vcih0dy5iYXNlWSAtIHR3LmhlaWdodCkpO1xuICAgICAgY29uc3QgYm90WSA9IE1hdGgubWluKEJFRFJPQ0tfWSAtIDEsIE1hdGguY2VpbCh0dy5iYXNlWSArIDgpKTtcblxuICAgICAgZm9yIChsZXQgeSA9IHRvcFk7IHkgPD0gYm90WTsgeSsrKSB7XG4gICAgICAgIGNvbnN0IHZOb3JtID0gKHkgLSB0b3BZKSAvIE1hdGgubWF4KDEsIHR3LmhlaWdodCk7IC8vIDAgYXQgdG9wLCAxIGF0IGJhc2VcbiAgICAgICAgbGV0IGluc2V0ID0gMDtcbiAgICAgICAgaWYgKHR3LnN0eWxlID09PSAnc21va2VzdGFjaycpIHtcbiAgICAgICAgICBpZiAodk5vcm0gPCAwLjA4KSBpbnNldCA9IDA7XG4gICAgICAgICAgZWxzZSBpZiAodk5vcm0gPCAwLjY1KSBpbnNldCA9IE1hdGgucm91bmQoKDEgLSB2Tm9ybSAvIDAuNjUpICogOSArIDQpO1xuICAgICAgICB9IGVsc2UgaWYgKHR3LnN0eWxlID09PSAnZ2FudHJ5Jykge1xuICAgICAgICAgIGlmICh2Tm9ybSA8IDAuMTQpIGluc2V0ID0gMDtcbiAgICAgICAgICBlbHNlIGlmICh2Tm9ybSA8IDAuNTIpIGluc2V0ID0gOTtcbiAgICAgICAgICBlbHNlIGlmICh2Tm9ybSA8IDAuNjApIGluc2V0ID0gMTsgLy8gTWlkLXRpZXIgZ2FudHJ5IGNhdHdhbGsgZGVja1xuICAgICAgICAgIGVsc2UgaW5zZXQgPSA1O1xuICAgICAgICB9IGVsc2UgaWYgKHR3LnN0eWxlID09PSAnd2F0Y2h0b3dlcicpIHtcbiAgICAgICAgICBpZiAodk5vcm0gPCAwLjEyKSBpbnNldCA9IDA7XG4gICAgICAgICAgZWxzZSBpbnNldCA9IDU7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgaWYgKHZOb3JtIDwgMC4xNCkgaW5zZXQgPSAzO1xuICAgICAgICB9XG5cbiAgICAgICAgZm9yIChsZXQgeCA9IHgwICsgaW5zZXQ7IHggPD0geDEgLSBpbnNldDsgeCsrKSB7XG4gICAgICAgICAgdGhpcy5tYXNrW3kgKiBXT1JMRF9XICsgeF0gPSAxO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVTZWVkZWRSbmcoc2VlZDogbnVtYmVyKTogKCkgPT4gbnVtYmVyIHtcbiAgICBsZXQgcyA9IChNYXRoLmltdWwoc2VlZCB8IDAsIDE1OTczMzQ2NzcpIF4gMHg5ZTM3NzliOSkgPj4+IDA7XG4gICAgaWYgKHMgPT09IDApIHMgPSAweDZkMmI3OWY1O1xuICAgIHJldHVybiAoKSA9PiB7XG4gICAgICBzID0gKHMgKyAweDZkMmI3OWY1KSA+Pj4gMDtcbiAgICAgIGxldCB0ID0gTWF0aC5pbXVsKHMgXiAocyA+Pj4gMTUpLCAxIHwgcyk7XG4gICAgICB0ID0gKHQgKyBNYXRoLmltdWwodCBeICh0ID4+PiA3KSwgNjEgfCB0KSkgXiB0O1xuICAgICAgcmV0dXJuICgodCBeICh0ID4+PiAxNCkpID4+PiAwKSAvIDQyOTQ5NjcyOTY7XG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRVbmRlcmdyb3VuZEJhY2tkcm9wKFxuICAgIHRpbGVTcmM6IEhUTUxJbWFnZUVsZW1lbnQgfCBIVE1MQ2FudmFzRWxlbWVudCB8IHVuZGVmaW5lZCxcbiAgICBwYXR0ZXJuOiBDYW52YXNQYXR0ZXJuIHwgbnVsbCxcbiAgKTogSFRNTENhbnZhc0VsZW1lbnQge1xuICAgIGlmICghdGhpcy51bmRlcmdyb3VuZENhbnZhcykge1xuICAgICAgdGhpcy51bmRlcmdyb3VuZENhbnZhcyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2NhbnZhcycpO1xuICAgICAgdGhpcy51bmRlcmdyb3VuZENhbnZhcy53aWR0aCA9IFdPUkxEX1c7XG4gICAgICB0aGlzLnVuZGVyZ3JvdW5kQ2FudmFzLmhlaWdodCA9IFdPUkxEX0g7XG4gICAgfVxuICAgIGNvbnN0IHVjdHggPSB0aGlzLnVuZGVyZ3JvdW5kQ2FudmFzLmdldENvbnRleHQoJzJkJykhO1xuICAgIGNvbnN0IHJhbmQgPSB0aGlzLmNyZWF0ZVNlZWRlZFJuZyh0aGlzLnNlZWRPZmZzZXQgKyAxNyk7XG5cbiAgICAvLyAxLiBSaWNoIHdhcm0tZWFydGggYmFzZVxuICAgIHVjdHguZmlsbFN0eWxlID0gJyMzZDJhMWUnO1xuICAgIHVjdHguZmlsbFJlY3QoMCwgMCwgV09STERfVywgV09STERfSCk7XG5cbiAgICAvLyAyLiBCcmVhayB1cCByZXBlYXRpbmcgdGlsZSBwYXR0ZXJuIHVzaW5nIGR1YWwgb2Zmc2V0L2ZsaXBwZWQgbG93LW9wYWNpdHkgcGFzc2VzXG4gICAgaWYgKHBhdHRlcm4pIHtcbiAgICAgIHVjdHguc2F2ZSgpO1xuICAgICAgdWN0eC5nbG9iYWxBbHBoYSA9IDAuNDg7XG4gICAgICB1Y3R4LmZpbGxTdHlsZSA9IHBhdHRlcm47XG4gICAgICB1Y3R4LmZpbGxSZWN0KDAsIDM4MCwgV09STERfVywgV09STERfSCAtIDM4MCk7XG5cbiAgICAgIC8vIFNlY29uZCBmbGlwcGVkL3NoaWZ0ZWQgcGFzcyBjYW5jZWxzIHRoZSBkaWFnb25hbCBtb3RpZiByZXBldGl0aW9uXG4gICAgICB1Y3R4LnRyYW5zbGF0ZShXT1JMRF9XICsgMzE3LCAxNzMpO1xuICAgICAgdWN0eC5zY2FsZSgtMSwgMSk7XG4gICAgICB1Y3R4Lmdsb2JhbEFscGhhID0gMC4yODtcbiAgICAgIHVjdHguZmlsbFJlY3QoMCwgMjAwLCBXT1JMRF9XICsgNDAwLCBXT1JMRF9IIC0gMjAwKTtcbiAgICAgIHVjdHgucmVzdG9yZSgpO1xuICAgIH0gZWxzZSBpZiAodGlsZVNyYykge1xuICAgICAgdWN0eC5zYXZlKCk7XG4gICAgICB1Y3R4Lmdsb2JhbEFscGhhID0gMC40NTtcbiAgICAgIHVjdHguZHJhd0ltYWdlKHRpbGVTcmMsIDAsIDM4MCwgV09STERfVywgV09STERfSCAtIDM4MCk7XG4gICAgICB1Y3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyAzLiBPcmdhbmljIHN1YnNvaWwgZ2VvbG9naWNhbCBzdHJhdGEgYmFuZHNcbiAgICBjb25zdCBzdHJhdGFDb2xvcnMgPSBbXG4gICAgICAncmdiYSg5MiwgNTYsIDM2LCAwLjMwKScsXG4gICAgICAncmdiYSg0NCwgMzEsIDI0LCAwLjM2KScsXG4gICAgICAncmdiYSgxMDgsIDY5LCA0MSwgMC4yNCknLFxuICAgICAgJ3JnYmEoNTAsIDQ0LCA0MiwgMC4zMiknLFxuICAgICAgJ3JnYmEoMzIsIDIzLCAxOCwgMC40MCknLFxuICAgIF07XG4gICAgZm9yIChsZXQgcyA9IDA7IHMgPCA1OyBzKyspIHtcbiAgICAgIGNvbnN0IGJhc2VZID0gNTQwICsgcyAqIDc4ICsgKHJhbmQoKSAtIDAuNSkgKiAyNjtcbiAgICAgIGNvbnN0IHRoaWNrID0gNDggKyByYW5kKCkgKiA1NDtcbiAgICAgIGNvbnN0IHBoYXNlID0gcmFuZCgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBmcmVxID0gMC4wMDI4ICsgcmFuZCgpICogMC4wMDM7XG4gICAgICB1Y3R4LmJlZ2luUGF0aCgpO1xuICAgICAgdWN0eC5tb3ZlVG8oMCwgV09STERfSCk7XG4gICAgICBmb3IgKGxldCB4ID0gMDsgeCA8PSBXT1JMRF9XOyB4ICs9IDMyKSB7XG4gICAgICAgIGNvbnN0IHd5ID0gYmFzZVkgKyBNYXRoLnNpbih4ICogZnJlcSArIHBoYXNlKSAqIDIyICsgTWF0aC5jb3MoeCAqIGZyZXEgKiAyLjEgLSBwaGFzZSkgKiAxMDtcbiAgICAgICAgdWN0eC5saW5lVG8oeCwgd3kpO1xuICAgICAgfVxuICAgICAgZm9yIChsZXQgeCA9IFdPUkxEX1c7IHggPj0gMDsgeCAtPSAzMikge1xuICAgICAgICBjb25zdCB3eSA9IGJhc2VZICsgdGhpY2sgKyBNYXRoLnNpbih4ICogZnJlcSArIHBoYXNlICsgMC44KSAqIDE4O1xuICAgICAgICB1Y3R4LmxpbmVUbyh4LCB3eSk7XG4gICAgICB9XG4gICAgICB1Y3R4LmNsb3NlUGF0aCgpO1xuICAgICAgdWN0eC5maWxsU3R5bGUgPSBzdHJhdGFDb2xvcnNbcyAlIHN0cmF0YUNvbG9ycy5sZW5ndGhdO1xuICAgICAgdWN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gSXJyZWd1bGFyIG1vdHRsZWQgc29pbCBwYXRjaGVzIHRvIGZ1cnRoZXIgYnJlYWsgdXAgcGVyaW9kaWNpdHlcbiAgICBmb3IgKGxldCBwID0gMDsgcCA8IDQ0OyBwKyspIHtcbiAgICAgIGNvbnN0IHB4ID0gcmFuZCgpICogV09STERfVztcbiAgICAgIGNvbnN0IHB5ID0gNTQwICsgcmFuZCgpICogKEJFRFJPQ0tfWSAtIDU1MCk7XG4gICAgICBjb25zdCByeCA9IDQ1ICsgcmFuZCgpICogMTEwO1xuICAgICAgY29uc3QgcnkgPSAxNiArIHJhbmQoKSAqIDM0O1xuICAgICAgY29uc3Qgcm90ID0gKHJhbmQoKSAtIDAuNSkgKiAwLjQ1O1xuICAgICAgdWN0eC5zYXZlKCk7XG4gICAgICB1Y3R4LnRyYW5zbGF0ZShweCwgcHkpO1xuICAgICAgdWN0eC5yb3RhdGUocm90KTtcbiAgICAgIHVjdHguYmVnaW5QYXRoKCk7XG4gICAgICB1Y3R4LmVsbGlwc2UoMCwgMCwgcngsIHJ5LCAwLCAwLCBNYXRoLlBJICogMik7XG4gICAgICB1Y3R4LmZpbGxTdHlsZSA9IHAgJSAyID09PSAwID8gJ3JnYmEoODQsIDUyLCAzMywgMC4yMiknIDogJ3JnYmEoMjYsIDE4LCAxNCwgMC4yNiknO1xuICAgICAgdWN0eC5maWxsKCk7XG4gICAgICB1Y3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyA0LiBMYXJnZXIgYnVyaWVkIHJvY2sgZm9ybWF0aW9ucyAmIHN0b25lIHNsYWJzXG4gICAgY29uc3Qgcm9ja0NvdW50ID0gMjQ7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCByb2NrQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgcnggPSA1NSArIChpIC8gcm9ja0NvdW50KSAqIChXT1JMRF9XIC0gMTEwKSArIChyYW5kKCkgLSAwLjUpICogNjg7XG4gICAgICBjb25zdCByeSA9IDczNiArIHJhbmQoKSAqIChCRURST0NLX1kgLSA3NjgpO1xuICAgICAgY29uc3QgcncgPSAzMiArIHJhbmQoKSAqIDU0O1xuICAgICAgY29uc3QgcmggPSAxOCArIHJhbmQoKSAqIDMwO1xuICAgICAgY29uc3Qgcm90ID0gKHJhbmQoKSAtIDAuNSkgKiAwLjU1O1xuICAgICAgY29uc3QgdmVydHMgPSA2ICsgTWF0aC5mbG9vcihyYW5kKCkgKiAzKTtcblxuICAgICAgY29uc3QgcHRzOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH1bXSA9IFtdO1xuICAgICAgZm9yIChsZXQgdiA9IDA7IHYgPCB2ZXJ0czsgdisrKSB7XG4gICAgICAgIGNvbnN0IGFuZyA9ICh2IC8gdmVydHMpICogTWF0aC5QSSAqIDI7XG4gICAgICAgIGNvbnN0IHJhZFNjYWxlID0gMC43MiArIHJhbmQoKSAqIDAuMzY7XG4gICAgICAgIHB0cy5wdXNoKHtcbiAgICAgICAgICB4OiBNYXRoLmNvcyhhbmcpICogcncgKiByYWRTY2FsZSxcbiAgICAgICAgICB5OiBNYXRoLnNpbihhbmcpICogcmggKiByYWRTY2FsZSxcbiAgICAgICAgfSk7XG4gICAgICB9XG5cbiAgICAgIHVjdHguc2F2ZSgpO1xuICAgICAgdWN0eC50cmFuc2xhdGUocngsIHJ5KTtcbiAgICAgIHVjdHgucm90YXRlKHJvdCk7XG4gICAgICB1Y3R4Lmdsb2JhbEFscGhhID0gMC44NDtcblxuICAgICAgLy8gUmVjZXNzZWQgc29pbCBzaGFkb3cgYmVoaW5kIHJvY2tcbiAgICAgIHVjdHguYmVnaW5QYXRoKCk7XG4gICAgICBwdHMuZm9yRWFjaCgocHQsIGlkeCkgPT4gKGlkeCA9PT0gMCA/IHVjdHgubW92ZVRvKHB0LnggKyAyLCBwdC55ICsgNCkgOiB1Y3R4LmxpbmVUbyhwdC54ICsgMiwgcHQueSArIDQpKSk7XG4gICAgICB1Y3R4LmNsb3NlUGF0aCgpO1xuICAgICAgdWN0eC5maWxsU3R5bGUgPSAncmdiYSgxNCwgMTAsIDgsIDAuNDUpJztcbiAgICAgIHVjdHguZmlsbCgpO1xuXG4gICAgICAvLyBNYWluIHJvY2sgYm9keVxuICAgICAgdWN0eC5iZWdpblBhdGgoKTtcbiAgICAgIHB0cy5mb3JFYWNoKChwdCwgaWR4KSA9PiAoaWR4ID09PSAwID8gdWN0eC5tb3ZlVG8ocHQueCwgcHQueSkgOiB1Y3R4LmxpbmVUbyhwdC54LCBwdC55KSkpO1xuICAgICAgdWN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGNvbnN0IHRvbmUgPSBpICUgMztcbiAgICAgIHVjdHguZmlsbFN0eWxlID0gdG9uZSA9PT0gMCA/ICcjNDk0MTNiJyA6IHRvbmUgPT09IDEgPyAnIzNlM2EzOCcgOiAnIzUyNDUzYic7XG4gICAgICB1Y3R4LmZpbGwoKTtcblxuICAgICAgLy8gVXBwZXIgZmFjZXQgaGlnaGxpZ2h0ICYgbG93ZXIgc2hhZG93IGZhY2V0IGNsaXBwZWQgaW5zaWRlIHJvY2tcbiAgICAgIHVjdHguc2F2ZSgpO1xuICAgICAgdWN0eC5jbGlwKCk7XG4gICAgICB1Y3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE1NiwgMTM4LCAxMjAsIDAuMTkpJztcbiAgICAgIHVjdHguYmVnaW5QYXRoKCk7XG4gICAgICB1Y3R4Lm1vdmVUbygtcncgKiAxLjIsIC1yaCAqIDEuMik7XG4gICAgICB1Y3R4LmxpbmVUbyhydyAqIDEuMiwgLXJoICogMS4yKTtcbiAgICAgIHVjdHgubGluZVRvKHJ3ICogMC4zNSwgLXJoICogMC4wNSk7XG4gICAgICB1Y3R4LmxpbmVUbygtcncgKiAwLjgsIHJoICogMC4yNSk7XG4gICAgICB1Y3R4LmNsb3NlUGF0aCgpO1xuICAgICAgdWN0eC5maWxsKCk7XG5cbiAgICAgIHVjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTYsIDEyLCAxMCwgMC4zMCknO1xuICAgICAgdWN0eC5iZWdpblBhdGgoKTtcbiAgICAgIHVjdHgubW92ZVRvKC1ydyAqIDEuMSwgcmggKiAwLjI1KTtcbiAgICAgIHVjdHgubGluZVRvKHJ3ICogMS4yLCAtcmggKiAwLjEpO1xuICAgICAgdWN0eC5saW5lVG8ocncgKiAxLjIsIHJoICogMS4yKTtcbiAgICAgIHVjdHgubGluZVRvKC1ydyAqIDEuMSwgcmggKiAxLjIpO1xuICAgICAgdWN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIHVjdHguZmlsbCgpO1xuXG4gICAgICAvLyBSb2NrIGZyYWN0dXJlIGxpbmVcbiAgICAgIHVjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyMiwgMTcsIDE0LCAwLjQ1KSc7XG4gICAgICB1Y3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICAgIHVjdHguYmVnaW5QYXRoKCk7XG4gICAgICB1Y3R4Lm1vdmVUbygtcncgKiAwLjM1LCAtcmggKiAwLjE4KTtcbiAgICAgIHVjdHgubGluZVRvKHJ3ICogMC4wNSwgcmggKiAwLjA4KTtcbiAgICAgIHVjdHgubGluZVRvKHJ3ICogMC4zOCwgLXJoICogMC4wNSk7XG4gICAgICB1Y3R4LnN0cm9rZSgpO1xuICAgICAgdWN0eC5yZXN0b3JlKCk7XG5cbiAgICAgIHVjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyMiwgMTYsIDEzLCAwLjUyKSc7XG4gICAgICB1Y3R4LmxpbmVXaWR0aCA9IDEuODtcbiAgICAgIHVjdHguc3Ryb2tlKCk7XG4gICAgICB1Y3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyA1LiBCdXJpZWQgaW5kdXN0cmlhbCBwaXBlcyAmIHJ1c3RlZCBzdGVlbCBzY3JhcCBiZWFtc1xuICAgIGNvbnN0IHBpcGVDb3VudCA9IDk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwaXBlQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgcHggPSA5NSArIChpIC8gcGlwZUNvdW50KSAqIChXT1JMRF9XIC0gMTkwKSArIChyYW5kKCkgLSAwLjUpICogNjU7XG4gICAgICBjb25zdCBweSA9IDc1MiArIHJhbmQoKSAqIChCRURST0NLX1kgLSA3ODIpO1xuICAgICAgY29uc3QgbGVuID0gODQgKyByYW5kKCkgKiAxMTQ7XG4gICAgICBjb25zdCBkaWFtID0gMTMgKyByYW5kKCkgKiAxMDtcbiAgICAgIGNvbnN0IGFuZ2xlID0gKHJhbmQoKSAtIDAuNSkgKiAwLjI2O1xuXG4gICAgICB1Y3R4LnNhdmUoKTtcbiAgICAgIHVjdHgudHJhbnNsYXRlKHB4LCBweSk7XG4gICAgICB1Y3R4LnJvdGF0ZShhbmdsZSk7XG4gICAgICB1Y3R4Lmdsb2JhbEFscGhhID0gMC44MjtcblxuICAgICAgLy8gU29pbCBlbWJlZCBzaGFkb3dcbiAgICAgIHVjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTIsIDksIDcsIDAuNSknO1xuICAgICAgdWN0eC5maWxsUmVjdCgtbGVuICogMC41IC0gMywgLWRpYW0gKiAwLjUgKyAzLCBsZW4gKyA2LCBkaWFtICsgNCk7XG5cbiAgICAgIC8vIFBpcGUgY3lsaW5kZXIgc2hhZGluZ1xuICAgICAgY29uc3QgcEdyYWQgPSB1Y3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIC1kaWFtICogMC41LCAwLCBkaWFtICogMC41KTtcbiAgICAgIGlmIChpICUgMiA9PT0gMCkge1xuICAgICAgICBwR3JhZC5hZGRDb2xvclN0b3AoMCwgJyM2ZTczNzgnKTtcbiAgICAgICAgcEdyYWQuYWRkQ29sb3JTdG9wKDAuMjgsICcjNTE1NjVjJyk7XG4gICAgICAgIHBHcmFkLmFkZENvbG9yU3RvcCgwLjc1LCAnIzMxMzQzOCcpO1xuICAgICAgICBwR3JhZC5hZGRDb2xvclN0b3AoMSwgJyMxZDFlMjAnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHBHcmFkLmFkZENvbG9yU3RvcCgwLCAnIzdkNTIzOCcpO1xuICAgICAgICBwR3JhZC5hZGRDb2xvclN0b3AoMC4yOCwgJyM1ZjNkMjknKTtcbiAgICAgICAgcEdyYWQuYWRkQ29sb3JTdG9wKDAuNzUsICcjM2EyNjFiJyk7XG4gICAgICAgIHBHcmFkLmFkZENvbG9yU3RvcCgxLCAnIzIwMTUxMCcpO1xuICAgICAgfVxuICAgICAgdWN0eC5maWxsU3R5bGUgPSBwR3JhZDtcbiAgICAgIHVjdHguZmlsbFJlY3QoLWxlbiAqIDAuNSwgLWRpYW0gKiAwLjUsIGxlbiwgZGlhbSk7XG4gICAgICB1Y3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjAsIDE1LCAxMiwgMC41NSknO1xuICAgICAgdWN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgICB1Y3R4LnN0cm9rZVJlY3QoLWxlbiAqIDAuNSwgLWRpYW0gKiAwLjUsIGxlbiwgZGlhbSk7XG5cbiAgICAgIC8vIEZsYW5nZSBjb2xsYXJzIGFsb25nIHBpcGVcbiAgICAgIGZvciAoY29uc3QgZnggb2YgWy1sZW4gKiAwLjQ1LCAwLCBsZW4gKiAwLjQyXSkge1xuICAgICAgICB1Y3R4LmZpbGxTdHlsZSA9ICcjNGE0MzNmJztcbiAgICAgICAgdWN0eC5maWxsUmVjdChmeCAtIDQsIC1kaWFtICogMC42NiwgOCwgZGlhbSAqIDEuMzIpO1xuICAgICAgICB1Y3R4LnN0cm9rZVJlY3QoZnggLSA0LCAtZGlhbSAqIDAuNjYsIDgsIGRpYW0gKiAxLjMyKTtcbiAgICAgIH1cblxuICAgICAgLy8gRGlydCBvY2NsdXNpb24gb3ZlcmxhcHBpbmcgcGlwZSBlbmRzIHNvIGl0IGxvb2tzIGJ1cmllZCBpbiBzb2lsXG4gICAgICB1Y3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDQ2LCAzMSwgMjIsIDAuODIpJztcbiAgICAgIHVjdHguYmVnaW5QYXRoKCk7XG4gICAgICB1Y3R4LmVsbGlwc2UoLWxlbiAqIDAuNDYsIDAsIDE2LCBkaWFtICogMC44NSwgMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgdWN0eC5lbGxpcHNlKGxlbiAqIDAuNDYsIDIsIDE4LCBkaWFtICogMC44NSwgMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgdWN0eC5maWxsKCk7XG5cbiAgICAgIHVjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIEhhbGYtYnVyaWVkIHJ1c3RlZCBnZWFycyAmIHNjcmFwIHBsYXRlcyBpbiBsb3dlciBlYXJ0aCBwb2NrZXRzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2OyBpKyspIHtcbiAgICAgIGNvbnN0IGd4ID0gMTMwICsgKGkgLyA2KSAqIChXT1JMRF9XIC0gMjYwKSArIChyYW5kKCkgLSAwLjUpICogOTA7XG4gICAgICBjb25zdCBneSA9IDc4MCArIHJhbmQoKSAqIChCRURST0NLX1kgLSA4MTUpO1xuICAgICAgY29uc3QgcmFkID0gMjAgKyByYW5kKCkgKiAxNjtcbiAgICAgIHVjdHguc2F2ZSgpO1xuICAgICAgdWN0eC50cmFuc2xhdGUoZ3gsIGd5KTtcbiAgICAgIHVjdHgucm90YXRlKHJhbmQoKSAqIE1hdGguUEkpO1xuICAgICAgdWN0eC5nbG9iYWxBbHBoYSA9IDAuNzI7XG4gICAgICB1Y3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDU2LCA0OCwgNDQsIDAuNzUpJztcbiAgICAgIHVjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyMCwgMTUsIDEyLCAwLjUpJztcbiAgICAgIHVjdHgubGluZVdpZHRoID0gMS42O1xuICAgICAgY29uc3QgdGVldGggPSAxMDtcbiAgICAgIHVjdHguYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCB0ID0gMDsgdCA8IHRlZXRoICogMjsgdCsrKSB7XG4gICAgICAgIGNvbnN0IGEgPSAodCAvICh0ZWV0aCAqIDIpKSAqIE1hdGguUEkgKiAyO1xuICAgICAgICBjb25zdCByID0gdCAlIDIgPT09IDAgPyByYWQgOiByYWQgKiAwLjc4O1xuICAgICAgICBpZiAodCA9PT0gMCkgdWN0eC5tb3ZlVG8oTWF0aC5jb3MoYSkgKiByLCBNYXRoLnNpbihhKSAqIHIpO1xuICAgICAgICBlbHNlIHVjdHgubGluZVRvKE1hdGguY29zKGEpICogciwgTWF0aC5zaW4oYSkgKiByKTtcbiAgICAgIH1cbiAgICAgIHVjdHguY2xvc2VQYXRoKCk7XG4gICAgICB1Y3R4LmZpbGwoKTtcbiAgICAgIHVjdHguc3Ryb2tlKCk7XG4gICAgICB1Y3R4LmJlZ2luUGF0aCgpO1xuICAgICAgdWN0eC5hcmMoMCwgMCwgcmFkICogMC4zNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgdWN0eC5maWxsU3R5bGUgPSAnIzJkMjExOSc7XG4gICAgICB1Y3R4LmZpbGwoKTtcbiAgICAgIHVjdHguc3Ryb2tlKCk7XG4gICAgICB1Y3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyA2LiBTdWJ0bGUgdmVydGljYWwgZGVwdGggZ3JhZGllbnQgc2hhZGluZyB0b3dhcmQgdGhlIGJvdHRvbSBvZiB0aGUgc2NyZWVuXG4gICAgY29uc3QgZGVwdGhHcmFkID0gdWN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCA1NjAsIDAsIEJFRFJPQ0tfWSk7XG4gICAgZGVwdGhHcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSg0MiwgMjcsIDE4LCAwLjA2KScpO1xuICAgIGRlcHRoR3JhZC5hZGRDb2xvclN0b3AoMC40NSwgJ3JnYmEoMjIsIDE1LCAxMSwgMC4yOCknKTtcbiAgICBkZXB0aEdyYWQuYWRkQ29sb3JTdG9wKDAuOCwgJ3JnYmEoMTMsIDEwLCAxMCwgMC41NCknKTtcbiAgICBkZXB0aEdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDcsIDYsIDcsIDAuNzYpJyk7XG4gICAgdWN0eC5maWxsU3R5bGUgPSBkZXB0aEdyYWQ7XG4gICAgdWN0eC5maWxsUmVjdCgwLCA1NjAsIFdPUkxEX1csIEJFRFJPQ0tfWSAtIDU2MCk7XG5cbiAgICB0aGlzLnVuZGVyZ3JvdW5kUGl4ZWxzID0gdWN0eC5nZXRJbWFnZURhdGEoMCwgMCwgV09STERfVywgV09STERfSCkuZGF0YTtcbiAgICByZXR1cm4gdGhpcy51bmRlcmdyb3VuZENhbnZhcztcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVySW5pdGlhbENhbnZhcygpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmNhbnZhc1RleC5nZXRDb250ZXh0KCk7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCBXT1JMRF9XLCBXT1JMRF9IKTtcblxuICAgIGNvbnN0IHRpbGVUZXggPSB0aGlzLnNjZW5lLnRleHR1cmVzLmdldCgndGVycmFpbi10aWxlJyk7XG4gICAgY29uc3QgdGlsZVNyYyA9IHRpbGVUZXg/LmdldFNvdXJjZUltYWdlKCkgYXMgSFRNTEltYWdlRWxlbWVudCB8IEhUTUxDYW52YXNFbGVtZW50IHwgdW5kZWZpbmVkO1xuICAgIGNvbnN0IHBhdHRlcm4gPSB0aWxlU3JjID8gY3R4LmNyZWF0ZVBhdHRlcm4odGlsZVNyYywgJ3JlcGVhdCcpIDogbnVsbDtcbiAgICBpZiAodGlsZVNyYyAmJiAhdGhpcy50aWxlUGl4ZWxzKSB7XG4gICAgICBjb25zdCB0dyA9ICh0aWxlU3JjIGFzIEhUTUxJbWFnZUVsZW1lbnQpLm5hdHVyYWxXaWR0aCB8fCAodGlsZVNyYyBhcyBIVE1MQ2FudmFzRWxlbWVudCkud2lkdGggfHwgMDtcbiAgICAgIGNvbnN0IHRoID0gKHRpbGVTcmMgYXMgSFRNTEltYWdlRWxlbWVudCkubmF0dXJhbEhlaWdodCB8fCAodGlsZVNyYyBhcyBIVE1MQ2FudmFzRWxlbWVudCkuaGVpZ2h0IHx8IDA7XG4gICAgICBpZiAodHcgPiAwICYmIHRoID4gMCkge1xuICAgICAgICBjb25zdCB0bXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdjYW52YXMnKTtcbiAgICAgICAgdG1wLndpZHRoID0gdHc7XG4gICAgICAgIHRtcC5oZWlnaHQgPSB0aDtcbiAgICAgICAgY29uc3QgdGN0eCA9IHRtcC5nZXRDb250ZXh0KCcyZCcpO1xuICAgICAgICBpZiAodGN0eCkge1xuICAgICAgICAgIHRjdHguZHJhd0ltYWdlKHRpbGVTcmMsIDAsIDAsIHR3LCB0aCk7XG4gICAgICAgICAgdGhpcy50aWxlUGl4ZWxzID0gdGN0eC5nZXRJbWFnZURhdGEoMCwgMCwgdHcsIHRoKS5kYXRhO1xuICAgICAgICAgIHRoaXMudGlsZVcgPSB0dztcbiAgICAgICAgICB0aGlzLnRpbGVIID0gdGg7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCB1bmRlcmdyb3VuZCA9IHRoaXMuYnVpbGRVbmRlcmdyb3VuZEJhY2tkcm9wKHRpbGVTcmMsIHBhdHRlcm4pO1xuXG4gICAgLy8gMS4gQmFzZSBncm91bmQgdGVycmFpblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMCwgV09STERfSCk7XG4gICAgZm9yIChsZXQgeCA9IDA7IHggPCBXT1JMRF9XOyB4ICs9IDIpIHtcbiAgICAgIGN0eC5saW5lVG8oeCwgdGhpcy5pbml0aWFsSGVpZ2h0c1t4XSk7XG4gICAgfVxuICAgIGN0eC5saW5lVG8oV09STERfVyAtIDEsIHRoaXMuaW5pdGlhbEhlaWdodHNbV09STERfVyAtIDFdKTtcbiAgICBjdHgubGluZVRvKFdPUkxEX1csIFdPUkxEX0gpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgY3R4LmRyYXdJbWFnZSh1bmRlcmdyb3VuZCwgMCwgMCk7XG5cbiAgICAvLyBSdXN0ZWQgdG9wIGNydXN0IGJldmVsXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMCwgdGhpcy5pbml0aWFsSGVpZ2h0c1swXSArIDgpO1xuICAgIGZvciAobGV0IHggPSAwOyB4IDwgV09STERfVzsgeCArPSA0KSB7XG4gICAgICBjdHgubGluZVRvKHgsIHRoaXMuaW5pdGlhbEhlaWdodHNbeF0gKyA4KTtcbiAgICB9XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE0O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgODIsIDM4LCAwLjU4KSc7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQ3Jpc3Agc3VubGl0IHRvcC1lZGdlIHN1cmZhY2UgaGlnaGxpZ2h0IGRlZmluaW5nIGNvbGxpc2lvbiBlZGdlXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMCwgdGhpcy5pbml0aWFsSGVpZ2h0c1swXSArIDIuNSk7XG4gICAgZm9yIChsZXQgeCA9IDA7IHggPCBXT1JMRF9XOyB4ICs9IDIpIHtcbiAgICAgIGN0eC5saW5lVG8oeCwgdGhpcy5pbml0aWFsSGVpZ2h0c1t4XSArIDIuNSk7XG4gICAgfVxuICAgIGN0eC5saW5lV2lkdGggPSAzLjI7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNlMmE0NWMnO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gQmFzZSBncm91bmQgY3Jpc3AgZGFyayBvdXRsaW5lXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMCwgdGhpcy5pbml0aWFsSGVpZ2h0c1swXSk7XG4gICAgZm9yIChsZXQgeCA9IDA7IHggPCBXT1JMRF9XOyB4ICs9IDIpIHtcbiAgICAgIGN0eC5saW5lVG8oeCwgdGhpcy5pbml0aWFsSGVpZ2h0c1t4XSk7XG4gICAgfVxuICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMWIxMjBkJztcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyAyLiBSZW5kZXIgdHVubmVsIHJvb2ZzIC8gb3ZlcnBhc3MgYnJpZGdlc1xuICAgIGZvciAoY29uc3QgdHVuIG9mIHRoaXMudHVubmVscykge1xuICAgICAgdGhpcy5kcmF3VHVubmVsUm9vZihjdHgsIHR1biwgcGF0dGVybik7XG4gICAgfVxuXG4gICAgLy8gMy4gUmVuZGVyIGluZHVzdHJpYWwgc2NyYXAgdG93ZXJzICYgdGFsbCBnYW50cmllc1xuICAgIGZvciAoY29uc3QgdHcgb2YgdGhpcy50b3dlcnMpIHtcbiAgICAgIHRoaXMuZHJhd1Rvd2VyKGN0eCwgdHcsIHBhdHRlcm4pO1xuICAgIH1cblxuICAgIC8vIDQuIEluZGVzdHJ1Y3RpYmxlIHN0ZWVsIGZvdW5kYXRpb24gc3RyaXAgYXQgQkVEUk9DS19ZXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMjUyOTJlJztcbiAgICBjdHguZmlsbFJlY3QoMCwgQkVEUk9DS19ZLCBXT1JMRF9XLCBXT1JMRF9IIC0gQkVEUk9DS19ZKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzE4MWExZCc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIEJFRFJPQ0tfWSArIDE2LCBXT1JMRF9XLCBXT1JMRF9IIC0gQkVEUk9DS19ZIC0gMTYpO1xuXG4gICAgLy8gSGF6YXJkIHN0cmlwZSBiYW5kIGFsb25nIGJlZHJvY2sgcmltXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJlY3QoMCwgQkVEUk9DS19ZICsgNSwgV09STERfVywgMTEpO1xuICAgIGN0eC5jbGlwKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjYzQ3ZDFiJztcbiAgICBjdHguZmlsbFJlY3QoMCwgQkVEUk9DS19ZICsgNSwgV09STERfVywgMTEpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzIyMWYxYyc7XG4gICAgZm9yIChsZXQgeCA9IC0yNDsgeCA8IFdPUkxEX1cgKyAyNDsgeCArPSAyOCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4LCBCRURST0NLX1kgKyAxNik7XG4gICAgICBjdHgubGluZVRvKHggKyAxMiwgQkVEUk9DS19ZICsgNSk7XG4gICAgICBjdHgubGluZVRvKHggKyAyMiwgQkVEUk9DS19ZICsgNSk7XG4gICAgICBjdHgubGluZVRvKHggKyAxMCwgQkVEUk9DS19ZICsgMTYpO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIENyaXNwIGJydXNoZWQtc3RlZWwgdG9wLWVkZ2UgaGlnaGxpZ2h0IG9uIG1ldGFsIGZsb29yXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZDNkZGU2JztcbiAgICBjdHguZmlsbFJlY3QoMCwgQkVEUk9DS19ZICsgMiwgV09STERfVywgMi41KTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyM3ZThiOTgnO1xuICAgIGN0eC5maWxsUmVjdCgwLCBCRURST0NLX1kgKyA0LjUsIFdPUkxEX1csIDEuNSk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyMwZTBjMGEnO1xuICAgIGN0eC5maWxsUmVjdCgwLCBCRURST0NLX1ksIFdPUkxEX1csIDIpO1xuXG4gICAgdGhpcy5jYW52YXNUZXgucmVmcmVzaCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VHVubmVsUm9vZihcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB0dW46IFR1bm5lbFNwZWMsXG4gICAgcGF0dGVybjogQ2FudmFzUGF0dGVybiB8IG51bGwsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGIgPSB0aGlzLmJhcnJpZXI7XG4gICAgY29uc3QgYkxlZnQgPSBNYXRoLmZsb29yKGIueCAtIGIud2lkdGggKiAwLjUpIC0gMTtcbiAgICBjb25zdCBiUmlnaHQgPSBNYXRoLmNlaWwoYi54ICsgYi53aWR0aCAqIDAuNSkgKyAxO1xuXG4gICAgY29uc3Qgc3BhbnM6IHsgeDA6IG51bWJlcjsgeDE6IG51bWJlciB9W10gPVxuICAgICAgdHVuLngwIDwgYkxlZnQgJiYgdHVuLngxID4gYlJpZ2h0XG4gICAgICAgID8gW1xuICAgICAgICAgICAgeyB4MDogdHVuLngwLCB4MTogYkxlZnQgfSxcbiAgICAgICAgICAgIHsgeDA6IGJSaWdodCwgeDE6IHR1bi54MSB9LFxuICAgICAgICAgIF1cbiAgICAgICAgOiBbeyB4MDogdHVuLngwLCB4MTogdHVuLngxIH1dO1xuXG4gICAgZm9yIChjb25zdCBzcGFuIG9mIHNwYW5zKSB7XG4gICAgICB0aGlzLmRyYXdUdW5uZWxSb29mU3BhbihjdHgsIHR1biwgc3Bhbi54MCwgc3Bhbi54MSwgcGF0dGVybik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VHVubmVsUm9vZlNwYW4oXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgdHVuOiBUdW5uZWxTcGVjLFxuICAgIHNwYW5YMDogbnVtYmVyLFxuICAgIHNwYW5YMTogbnVtYmVyLFxuICAgIHBhdHRlcm46IENhbnZhc1BhdHRlcm4gfCBudWxsLFxuICApOiB2b2lkIHtcbiAgICBpZiAoc3BhblgxIC0gc3BhblgwIDwgNCkgcmV0dXJuO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IHggPSBzcGFuWDA7IHggPD0gc3BhblgxOyB4ICs9IDIpIHtcbiAgICAgIGNvbnN0IHR5ID0gdGhpcy5nZXRUdW5uZWxSb29mUHJvZmlsZVkodHVuLCB4KTtcbiAgICAgIGlmICh4ID09PSBzcGFuWDApIGN0eC5tb3ZlVG8oeCwgdHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHR5KTtcbiAgICB9XG4gICAgY3R4LmxpbmVUbyhzcGFuWDEsIHRoaXMuZ2V0VHVubmVsUm9vZlByb2ZpbGVZKHR1biwgc3BhblgxKSk7XG4gICAgZm9yIChsZXQgeCA9IHNwYW5YMTsgeCA+PSBzcGFuWDA7IHggLT0gMikge1xuICAgICAgY29uc3QgYnkgPSB0aGlzLmdldFR1bm5lbENlaWxpbmdZKHR1biwgeCk7XG4gICAgICBjdHgubGluZVRvKHgsIGJ5KTtcbiAgICB9XG4gICAgY3R4LmxpbmVUbyhzcGFuWDAsIHRoaXMuZ2V0VHVubmVsQ2VpbGluZ1kodHVuLCBzcGFuWDApKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5jbGlwKCk7XG5cbiAgICBpZiAodGhpcy51bmRlcmdyb3VuZENhbnZhcyAmJiB0dW4ua2luZCAhPT0gJ292ZXJwYXNzJykge1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLnVuZGVyZ3JvdW5kQ2FudmFzLCAwLCAwKTtcbiAgICB9IGVsc2UgaWYgKHBhdHRlcm4pIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwYXR0ZXJuO1xuICAgICAgY3R4LmZpbGxSZWN0KHNwYW5YMCwgdHVuLnJvb2ZUb3BZIC0gMTAsIHNwYW5YMSAtIHNwYW5YMCwgdHVuLmNlaWxpbmdZIC0gdHVuLnJvb2ZUb3BZICsgMzApO1xuICAgIH0gZWxzZSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMzZDJjMjInO1xuICAgICAgY3R4LmZpbGxSZWN0KHNwYW5YMCwgdHVuLnJvb2ZUb3BZIC0gMTAsIHNwYW5YMSAtIHNwYW5YMCwgdHVuLmNlaWxpbmdZIC0gdHVuLnJvb2ZUb3BZICsgMzApO1xuICAgIH1cblxuICAgIGlmICh0dW4ua2luZCA9PT0gJ292ZXJwYXNzJykge1xuICAgICAgLy8gU3RlZWwgYnJpZGdlIGdpcmRlciB0aW50ICYgaG9yaXpvbnRhbCBwbGF0ZSBzZWFtXG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNDIsIDM3LCAzNCwgMC40NSknO1xuICAgICAgY3R4LmZpbGxSZWN0KHNwYW5YMCwgdHVuLnJvb2ZUb3BZLCBzcGFuWDEgLSBzcGFuWDAsIHR1bi5jZWlsaW5nWSAtIHR1bi5yb29mVG9wWSArIDEwKTtcblxuICAgICAgLy8gVG9wIGRlY2sgcGxhdGUgaGlnaGxpZ2h0XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTU2LCA5NCwgNDgsIDAuNTUpJztcbiAgICAgIGN0eC5maWxsUmVjdChzcGFuWDAsIHR1bi5yb29mVG9wWSwgc3BhblgxIC0gc3BhblgwLCAxMik7XG5cbiAgICAgIC8vIENyaXNwIG1ldGFsbGljIHRvcC1lZGdlIGhpZ2hsaWdodCBvbiBzdGVlbCBvdmVycGFzc1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgeCA9IHNwYW5YMDsgeCA8PSBzcGFuWDE7IHggKz0gMikge1xuICAgICAgICBjb25zdCB0eSA9IHRoaXMuZ2V0VHVubmVsUm9vZlByb2ZpbGVZKHR1biwgeCkgKyAyLjU7XG4gICAgICAgIGlmICh4ID09PSBzcGFuWDApIGN0eC5tb3ZlVG8oeCwgdHkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8oeCwgdHkpO1xuICAgICAgfVxuICAgICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2JjY2FkNic7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIFZlcnRpY2FsIHJpYiBzZWFtcyBhbG9uZyB0aGUgYnJpZGdlIHNwYW5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDIwLCAxNSwgMTIsIDAuNTUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgZm9yIChsZXQgcnggPSBzcGFuWDAgKyAyODsgcnggPCBzcGFuWDEgLSAxNDsgcnggKz0gMzYpIHtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHJ4LCB0dW4ucm9vZlRvcFkgKyAxMCk7XG4gICAgICAgIGN0eC5saW5lVG8ocngsIHR1bi5jZWlsaW5nWSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRWFydGgvc2NyYXAgY3J1c3QgaGlnaGxpZ2h0IGFsb25nIG1vdW5kIG9yIGNpdGFkZWwgdGVycmFjZSB0b3BcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGZvciAobGV0IHggPSBzcGFuWDA7IHggPD0gc3BhblgxOyB4ICs9IDQpIHtcbiAgICAgICAgY29uc3QgdHkgPSB0aGlzLmdldFR1bm5lbFJvb2ZQcm9maWxlWSh0dW4sIHgpICsgODtcbiAgICAgICAgaWYgKHggPT09IHNwYW5YMCkgY3R4Lm1vdmVUbyh4LCB0eSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB0eSk7XG4gICAgICB9XG4gICAgICBjdHgubGluZVdpZHRoID0gMTQ7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSB0dW4ua2luZCA9PT0gJ2NpdGFkZWwnID8gJ3JnYmEoOTIsIDk2LCAxMDIsIDAuNzIpJyA6ICdyZ2JhKDE0OCwgODIsIDM4LCAwLjYwKSc7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIENyaXNwIHRvcC1lZGdlIGhpZ2hsaWdodCBkZWZpbmluZyB3YWxrYWJsZSByb29mIGNvbGxpc2lvbiBzdXJmYWNlXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCB4ID0gc3BhblgwOyB4IDw9IHNwYW5YMTsgeCArPSAyKSB7XG4gICAgICAgIGNvbnN0IHR5ID0gdGhpcy5nZXRUdW5uZWxSb29mUHJvZmlsZVkodHVuLCB4KSArIDIuNTtcbiAgICAgICAgaWYgKHggPT09IHNwYW5YMCkgY3R4Lm1vdmVUbyh4LCB0eSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB0eSk7XG4gICAgICB9XG4gICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHR1bi5raW5kID09PSAnY2l0YWRlbCcgPyAnI2I4YzVkMScgOiAnI2UyYTQ1Yyc7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gU2hhZG93ZWQgc3RlZWwgYXJjaCBsaW5pbmcgYWxvbmcgdGhlIHR1bm5lbCBjZWlsaW5nIHVuZGVyc2lkZVxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCB4ID0gc3BhblgwOyB4IDw9IHNwYW5YMTsgeCArPSA0KSB7XG4gICAgICBjb25zdCBieSA9IHRoaXMuZ2V0VHVubmVsQ2VpbGluZ1kodHVuLCB4KSAtIDY7XG4gICAgICBpZiAoeCA9PT0gc3BhblgwKSBjdHgubW92ZVRvKHgsIGJ5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCBieSk7XG4gICAgfVxuICAgIGN0eC5saW5lV2lkdGggPSAxNDtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyMiwgMTgsIDE2LCAwLjg4KSc7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gUml2ZXRzIGFsb25nIHR1bm5lbCBjZWlsaW5nIGJlYW1cbiAgICBjdHguZmlsbFN0eWxlID0gJyM4YjczNWInO1xuICAgIGZvciAobGV0IHJ4ID0gc3BhblgwICsgMTQ7IHJ4IDwgc3BhblgxIC0gMTA7IHJ4ICs9IDIyKSB7XG4gICAgICBjb25zdCByeSA9IHRoaXMuZ2V0VHVubmVsQ2VpbGluZ1kodHVuLCByeCkgLSA3O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhyeCwgcnksIDIuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gQ3Jpc3AgZGFyayBib3JkZXIgYXJvdW5kIHJvb2YgJiBhcmNoIGNlaWxpbmdcbiAgICBjdHgubGluZVdpZHRoID0gMy4yO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMWIxMjBkJztcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1Rvd2VyKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHR3OiBUb3dlclNwZWMsXG4gICAgcGF0dGVybjogQ2FudmFzUGF0dGVybiB8IG51bGwsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHgwID0gTWF0aC5mbG9vcih0dy54IC0gdHcud2lkdGggKiAwLjUpO1xuICAgIGNvbnN0IHgxID0gTWF0aC5jZWlsKHR3LnggKyB0dy53aWR0aCAqIDAuNSk7XG4gICAgY29uc3QgdG9wWSA9IE1hdGguZmxvb3IodHcuYmFzZVkgLSB0dy5oZWlnaHQpO1xuICAgIGNvbnN0IGJvdFkgPSBNYXRoLmNlaWwodHcuYmFzZVkgKyA4KTtcblxuICAgIC8vIEJ1aWxkIGV4YWN0IHBvbHlnb24gbWF0Y2hpbmcgbWFzayBzaWxob3VldHRlXG4gICAgY29uc3QgYnVpbGRQb2x5ID0gKCkgPT4ge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgaWYgKHR3LnN0eWxlID09PSAnc21va2VzdGFjaycpIHtcbiAgICAgICAgY29uc3QgcmltSCA9IE1hdGgucm91bmQodHcuaGVpZ2h0ICogMC4wOCk7XG4gICAgICAgIGNvbnN0IHRhcGVyQm90ID0gTWF0aC5yb3VuZCh0dy5oZWlnaHQgKiAwLjY1KTtcbiAgICAgICAgY3R4Lm1vdmVUbyh4MCwgdG9wWSk7XG4gICAgICAgIGN0eC5saW5lVG8oeDEsIHRvcFkpO1xuICAgICAgICBjdHgubGluZVRvKHgxLCB0b3BZICsgcmltSCk7XG4gICAgICAgIGN0eC5saW5lVG8oeDEgLSAxMywgdG9wWSArIHJpbUggKyAyKTtcbiAgICAgICAgY3R4LmxpbmVUbyh4MSAtIDQsIHRvcFkgKyB0YXBlckJvdCk7XG4gICAgICAgIGN0eC5saW5lVG8oeDEsIGJvdFkpO1xuICAgICAgICBjdHgubGluZVRvKHgwLCBib3RZKTtcbiAgICAgICAgY3R4LmxpbmVUbyh4MCArIDQsIHRvcFkgKyB0YXBlckJvdCk7XG4gICAgICAgIGN0eC5saW5lVG8oeDAgKyAxMywgdG9wWSArIHJpbUggKyAyKTtcbiAgICAgICAgY3R4LmxpbmVUbyh4MCwgdG9wWSArIHJpbUgpO1xuICAgICAgfSBlbHNlIGlmICh0dy5zdHlsZSA9PT0gJ2dhbnRyeScpIHtcbiAgICAgICAgY29uc3QgY2FwSCA9IE1hdGgucm91bmQodHcuaGVpZ2h0ICogMC4xNCk7XG4gICAgICAgIGNvbnN0IG1pZFRvcCA9IHRvcFkgKyBNYXRoLnJvdW5kKHR3LmhlaWdodCAqIDAuNTIpO1xuICAgICAgICBjb25zdCBtaWRCb3QgPSB0b3BZICsgTWF0aC5yb3VuZCh0dy5oZWlnaHQgKiAwLjYwKTtcbiAgICAgICAgY3R4Lm1vdmVUbyh4MCwgdG9wWSk7XG4gICAgICAgIGN0eC5saW5lVG8oeDEsIHRvcFkpO1xuICAgICAgICBjdHgubGluZVRvKHgxLCB0b3BZICsgY2FwSCk7XG4gICAgICAgIGN0eC5saW5lVG8oeDEgLSA5LCB0b3BZICsgY2FwSCk7XG4gICAgICAgIGN0eC5saW5lVG8oeDEgLSA5LCBtaWRUb3ApO1xuICAgICAgICBjdHgubGluZVRvKHgxIC0gMSwgbWlkVG9wKTtcbiAgICAgICAgY3R4LmxpbmVUbyh4MSAtIDEsIG1pZEJvdCk7XG4gICAgICAgIGN0eC5saW5lVG8oeDEgLSA1LCBtaWRCb3QpO1xuICAgICAgICBjdHgubGluZVRvKHgxIC0gNSwgYm90WSk7XG4gICAgICAgIGN0eC5saW5lVG8oeDAgKyA1LCBib3RZKTtcbiAgICAgICAgY3R4LmxpbmVUbyh4MCArIDUsIG1pZEJvdCk7XG4gICAgICAgIGN0eC5saW5lVG8oeDAgKyAxLCBtaWRCb3QpO1xuICAgICAgICBjdHgubGluZVRvKHgwICsgMSwgbWlkVG9wKTtcbiAgICAgICAgY3R4LmxpbmVUbyh4MCArIDksIG1pZFRvcCk7XG4gICAgICAgIGN0eC5saW5lVG8oeDAgKyA5LCB0b3BZICsgY2FwSCk7XG4gICAgICAgIGN0eC5saW5lVG8oeDAsIHRvcFkgKyBjYXBIKTtcbiAgICAgIH0gZWxzZSBpZiAodHcuc3R5bGUgPT09ICd3YXRjaHRvd2VyJykge1xuICAgICAgICBjb25zdCBjYXBIID0gTWF0aC5yb3VuZCh0dy5oZWlnaHQgKiAwLjEyKTtcbiAgICAgICAgY3R4Lm1vdmVUbyh4MCwgdG9wWSk7XG4gICAgICAgIGN0eC5saW5lVG8oeDEsIHRvcFkpO1xuICAgICAgICBjdHgubGluZVRvKHgxLCB0b3BZICsgY2FwSCk7XG4gICAgICAgIGN0eC5saW5lVG8oeDEgLSA1LCB0b3BZICsgY2FwSCk7XG4gICAgICAgIGN0eC5saW5lVG8oeDEgLSA1LCBib3RZKTtcbiAgICAgICAgY3R4LmxpbmVUbyh4MCArIDUsIGJvdFkpO1xuICAgICAgICBjdHgubGluZVRvKHgwICsgNSwgdG9wWSArIGNhcEgpO1xuICAgICAgICBjdHgubGluZVRvKHgwLCB0b3BZICsgY2FwSCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBjYXBIID0gTWF0aC5yb3VuZCh0dy5oZWlnaHQgKiAwLjE0KTtcbiAgICAgICAgY3R4Lm1vdmVUbyh4MCArIDMsIHRvcFkpO1xuICAgICAgICBjdHgubGluZVRvKHgxIC0gMywgdG9wWSk7XG4gICAgICAgIGN0eC5saW5lVG8oeDEgLSAzLCB0b3BZICsgY2FwSCk7XG4gICAgICAgIGN0eC5saW5lVG8oeDEsIHRvcFkgKyBjYXBIKTtcbiAgICAgICAgY3R4LmxpbmVUbyh4MSwgYm90WSk7XG4gICAgICAgIGN0eC5saW5lVG8oeDAsIGJvdFkpO1xuICAgICAgICBjdHgubGluZVRvKHgwLCB0b3BZICsgY2FwSCk7XG4gICAgICAgIGN0eC5saW5lVG8oeDAgKyAzLCB0b3BZICsgY2FwSCk7XG4gICAgICB9XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgfTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgYnVpbGRQb2x5KCk7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjNDczNjJiJztcbiAgICBjdHguZmlsbFJlY3QoeDAsIHRvcFksIHR3LndpZHRoLCB0dy5oZWlnaHQgKyAxMCk7XG5cbiAgICAvLyBTdWJ0bGUgcnVzdGVkIHBsYXRlIHdlYXRoZXJpbmcgYmFuZHNcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTE2LCA2NiwgMzYsIDAuMjgpJztcbiAgICBmb3IgKGxldCB3eSA9IHRvcFkgKyAxODsgd3kgPCBib3RZOyB3eSArPSA0NCkge1xuICAgICAgY3R4LmZpbGxSZWN0KHgwLCB3eSwgdHcud2lkdGgsIDE2KTtcbiAgICB9XG5cbiAgICAvLyBNZXRhbGxpYyBpbmR1c3RyaWFsIHBsYXRpbmcgdGludCAmIHNpZGUgaGlnaGxpZ2h0L3NoYWRvdyBiZXZlbFxuICAgIGNvbnN0IHNpZGVHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KHgwLCAwLCB4MSwgMCk7XG4gICAgc2lkZUdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDE3NSwgMTE4LCA3MiwgMC4zNCknKTtcbiAgICBzaWRlR3JhZC5hZGRDb2xvclN0b3AoMC4yNSwgJ3JnYmEoNjUsIDUyLCA0NCwgMC4zNSknKTtcbiAgICBzaWRlR3JhZC5hZGRDb2xvclN0b3AoMC44LCAncmdiYSgzNSwgMjgsIDI0LCAwLjQ4KScpO1xuICAgIHNpZGVHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxNiwgMTIsIDEwLCAwLjcyKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBzaWRlR3JhZDtcbiAgICBjdHguZmlsbFJlY3QoeDAsIHRvcFksIHR3LndpZHRoLCB0dy5oZWlnaHQgKyAxMCk7XG5cbiAgICAvLyBIb3Jpem9udGFsIHN0ZWVsIHBsYXRlIHRpZXJzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjAsIDE0LCAxMSwgMC42NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGZvciAobGV0IHB5ID0gdG9wWSArIDM0OyBweSA8IGJvdFkgLSA4OyBweSArPSAzOCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4MCwgcHkpO1xuICAgICAgY3R4LmxpbmVUbyh4MSwgcHkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBEaWFnb25hbCB0cnVzcyBYLWJyYWNpbmcgb24gdGFsbCBnYW50cnkgdGllcnNcbiAgICAgIGlmICh0dy5zdHlsZSA9PT0gJ2dhbnRyeScgJiYgcHkgKyAzOCA8IGJvdFkpIHtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjIsIDE3LCAxNCwgMC41NSknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHgwICsgMTAsIHB5ICsgMik7XG4gICAgICAgIGN0eC5saW5lVG8oeDEgLSAxMCwgcHkgKyAzNik7XG4gICAgICAgIGN0eC5tb3ZlVG8oeDEgLSAxMCwgcHkgKyAyKTtcbiAgICAgICAgY3R4LmxpbmVUbyh4MCArIDEwLCBweSArIDM2KTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyMCwgMTQsIDExLCAwLjY1KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgfVxuXG4gICAgICAvLyBSaXZldCBkb3RzIGJlbG93IHNlYW1cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNjgsIDEzNCwgMTAyLCAwLjY1KSc7XG4gICAgICBmb3IgKGxldCByeCA9IHgwICsgMTA7IHJ4IDw9IHgxIC0gMTA7IHJ4ICs9IDE0KSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhyeCwgcHkgKyA2LCAxLjcsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBWZXJ0aWNhbCBzdHJ1Y3R1cmFsIHJpYlxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNSwgMjAsIDE3LCAwLjQ1KSc7XG4gICAgY3R4LmZpbGxSZWN0KHR3LnggLSA0LCB0b3BZICsgMTQsIDgsIHR3LmhlaWdodCAtIDE2KTtcblxuICAgIC8vIEluZHVzdHJpYWwgaGF6YXJkIGJhbmRzIG5lYXIgdG9wIChhbmQgbWlkLWRlY2sgZm9yIG11bHRpLXRpZXIgZ2FudHJpZXMpXG4gICAgaWYgKHR3LnN0eWxlICE9PSAnYnVua2VyJykge1xuICAgICAgY29uc3QgYmFuZHMgPSB0dy5zdHlsZSA9PT0gJ2dhbnRyeScgPyBbMC4xMSwgMC41NF0gOiBbMC4xNF07XG4gICAgICBmb3IgKGNvbnN0IGJGcmFjIG9mIGJhbmRzKSB7XG4gICAgICAgIGNvbnN0IGJhbmRZID0gdG9wWSArIE1hdGgucm91bmQodHcuaGVpZ2h0ICogYkZyYWMpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNiOTc3MjInO1xuICAgICAgICBjdHguZmlsbFJlY3QoeDAsIGJhbmRZLCB0dy53aWR0aCwgOSk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzI0MWMxNyc7XG4gICAgICAgIGZvciAobGV0IGh4ID0geDAgLSAxMjsgaHggPCB4MSArIDEyOyBoeCArPSAxNikge1xuICAgICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgICBjdHgubW92ZVRvKGh4LCBiYW5kWSArIDkpO1xuICAgICAgICAgIGN0eC5saW5lVG8oaHggKyA3LCBiYW5kWSk7XG4gICAgICAgICAgY3R4LmxpbmVUbyhoeCArIDEyLCBiYW5kWSk7XG4gICAgICAgICAgY3R4LmxpbmVUbyhoeCArIDUsIGJhbmRZICsgOSk7XG4gICAgICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBSdXN0ZWQgdG9wIGFybW9yIGNhcCBoaWdobGlnaHRcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTY0LCA5NiwgNDgsIDAuNjUpJztcbiAgICBjdHguZmlsbFJlY3QoeDAsIHRvcFksIHR3LndpZHRoLCA3KTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICBidWlsZFBvbHkoKTtcbiAgICBjdHgubGluZVdpZHRoID0gMy41O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMWIxMjBkJztcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVHVubmVsQmFja2Ryb3AoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudHVubmVsQmdHZngpIHtcbiAgICAgIHRoaXMudHVubmVsQmdHZnguZGVzdHJveSgpO1xuICAgIH1cbiAgICBjb25zdCBnID0gdGhpcy5zY2VuZS5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg2KTtcbiAgICB0aGlzLnR1bm5lbEJnR2Z4ID0gZztcblxuICAgIGZvciAoY29uc3QgdHVuIG9mIHRoaXMudHVubmVscykge1xuICAgICAgY29uc3QgcGFkID0gNjtcbiAgICAgIGNvbnN0IHgwID0gdHVuLngwIC0gcGFkO1xuICAgICAgY29uc3QgeDEgPSB0dW4ueDEgKyBwYWQ7XG4gICAgICBjb25zdCB0b3BZID0gdHVuLmNlaWxpbmdZIC0gMTI7XG4gICAgICBjb25zdCBib3RZID0gdHVuLmZsb29yWSArIDg7XG5cbiAgICAgIC8vIFNoYWRvd2VkIHJlY2Vzc2VkIGJhY2std2FsbCBwbGF0ZSBpbnNpZGUgdHVubmVsXG4gICAgICBnLmZpbGxTdHlsZSgweDIxMTkxNCwgMC42Mik7XG4gICAgICBnLmZpbGxSZWN0KHgwICsgOCwgdG9wWSwgeDEgLSB4MCAtIDE2LCBib3RZIC0gdG9wWSk7XG5cbiAgICAgIC8vIFZlcnRpY2FsIHJlY2Vzc2VkIHN0ZWVsIEgtYmVhbSBzdXBwb3J0IHBpbGxhcnMgKGJlaGluZCB0YW5rcylcbiAgICAgIGNvbnN0IHNwYW4gPSB0dW4ueDEgLSB0dW4ueDA7XG4gICAgICBjb25zdCBwaWxsYXJDb3VudCA9IHNwYW4gPiAyNjAgPyA0IDogMjtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcGlsbGFyQ291bnQ7IGkrKykge1xuICAgICAgICBjb25zdCBweCA9XG4gICAgICAgICAgcGlsbGFyQ291bnQgPT09IDJcbiAgICAgICAgICAgID8gaSA9PT0gMFxuICAgICAgICAgICAgICA/IHR1bi54MCArIDE2XG4gICAgICAgICAgICAgIDogdHVuLngxIC0gMjhcbiAgICAgICAgICAgIDogdHVuLngwICsgMjAgKyAoaSAqIChzcGFuIC0gNTIpKSAvIChwaWxsYXJDb3VudCAtIDEpO1xuICAgICAgICBnLmZpbGxTdHlsZSgweDJkMjMxZCwgMC44NSk7XG4gICAgICAgIGcuZmlsbFJlY3QocHgsIHRvcFksIDEyLCBib3RZIC0gdG9wWSk7XG4gICAgICAgIGcubGluZVN0eWxlKDIsIDB4MTYxMTBlLCAwLjg1KTtcbiAgICAgICAgZy5zdHJva2VSZWN0KHB4LCB0b3BZLCAxMiwgYm90WSAtIHRvcFkpO1xuXG4gICAgICAgIC8vIERpYWdvbmFsIGd1c3NldCBicmFjZSBhdCB0b3Agb2YgcGlsbGFyXG4gICAgICAgIGcubGluZVN0eWxlKDQsIDB4MzgyYjIzLCAwLjg1KTtcbiAgICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgICAgZy5tb3ZlVG8ocHggKyA2LCB0b3BZICsgMjgpO1xuICAgICAgICBnLmxpbmVUbyhweCArIChpID09PSAwID8gMjggOiAtMTYpLCB0b3BZICsgNCk7XG4gICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBnZXRNYXRlcmlhbEF0KHg6IG51bWJlciwgeTogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCBpeCA9IE1hdGgucm91bmQoeCk7XG4gICAgY29uc3QgaXkgPSBNYXRoLnJvdW5kKHkpO1xuICAgIGlmIChpeCA8IDAgfHwgaXggPj0gV09STERfVyB8fCBpeSA8IDApIHJldHVybiAwO1xuICAgIGlmIChpeSA+PSBXT1JMRF9IKSByZXR1cm4gMjtcbiAgICByZXR1cm4gdGhpcy5tYXNrW2l5ICogV09STERfVyArIGl4XTtcbiAgfVxuXG4gIHB1YmxpYyBpc1NvbGlkKHg6IG51bWJlciwgeTogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuZ2V0TWF0ZXJpYWxBdCh4LCB5KSAhPT0gMDtcbiAgfVxuXG4gIHB1YmxpYyBnZXRCYXJyaWVySW50ZWdyaXR5UGN0KHNlZ21lbnRzOiBCYXJyaWVyU2VnbWVudFtdID0gW10pOiBudW1iZXIge1xuICAgIGlmIChzZWdtZW50cy5sZW5ndGggPT09IDApIHJldHVybiAwO1xuICAgIGNvbnN0IHRvdGFsTWF4ID0gc2VnbWVudHMucmVkdWNlKChhY2MsIHMpID0+IGFjYyArIHMubWF4SHAsIDApO1xuICAgIGlmICh0b3RhbE1heCA8PSAwKSByZXR1cm4gMDtcbiAgICBjb25zdCB0b3RhbEhwID0gc2VnbWVudHMucmVkdWNlKChhY2MsIHMpID0+IGFjYyArIE1hdGgubWF4KDAsIHMuaHApLCAwKTtcbiAgICByZXR1cm4gTWF0aC5yb3VuZChQaGFzZXIuTWF0aC5DbGFtcCgodG90YWxIcCAvIHRvdGFsTWF4KSAqIDEwMCwgMCwgMTAwKSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0QXJtb3JlZEludGVncml0eVBjdChibG9ja3M6IEFybW9yZWRCbG9ja0VudGl0eVtdID0gW10pOiBudW1iZXIge1xuICAgIGlmICh0aGlzLmFybW9yZWRCbG9ja3MubGVuZ3RoID09PSAwKSByZXR1cm4gMTAwO1xuICAgIGlmIChibG9ja3MubGVuZ3RoID09PSAwKSByZXR1cm4gMDtcbiAgICBjb25zdCB0b3RhbE1heCA9IHRoaXMuYXJtb3JlZEJsb2Nrcy5sZW5ndGggKiA5NTtcbiAgICBjb25zdCB0b3RhbEhwID0gYmxvY2tzLnJlZHVjZSgoYWNjLCBiKSA9PiBhY2MgKyBNYXRoLm1heCgwLCBiLmhwKSwgMCk7XG4gICAgcmV0dXJuIE1hdGgucm91bmQoUGhhc2VyLk1hdGguQ2xhbXAoKHRvdGFsSHAgLyB0b3RhbE1heCkgKiAxMDAsIDAsIDEwMCkpO1xuICB9XG5cbiAgcHVibGljIGlzQmFycmllckJyZWFjaGVkKHNlZ21lbnRzOiBCYXJyaWVyU2VnbWVudFtdID0gW10pOiBib29sZWFuIHtcbiAgICBpZiAoIXRoaXMuYmFycmllcikgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGV4cGVjdGVkTGV2ZWxzID0gdGhpcy5iYXJyaWVyLmxldmVscyA/PyA0O1xuICAgIGNvbnN0IGFsaXZlTGV2ZWxzID0gc2VnbWVudHMuZmlsdGVyKChzKSA9PiBzLmhwID4gMCkubGVuZ3RoO1xuICAgIHJldHVybiBhbGl2ZUxldmVscyA8IGV4cGVjdGVkTGV2ZWxzO1xuICB9XG5cbiAgcHVibGljIGdldEluaXRpYWxIZWlnaHQoeDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCBpeCA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgucm91bmQoeCksIDAsIFdPUkxEX1cgLSAxKTtcbiAgICByZXR1cm4gdGhpcy5pbml0aWFsSGVpZ2h0c1tpeF07XG4gIH1cblxuICAvKipcbiAgICogRmluZHMgdGhlIGhpZ2hlc3Qgc29saWQgc3VyZmFjZSBhdCBvciBiZWxvdyBgZnJvbVlgIChzY2FubmluZyBkb3dud2FyZCBmcm9tIGBmcm9tWWApLlxuICAgKi9cbiAgcHVibGljIGZpbmRTdXJmYWNlQmVsb3coeDogbnVtYmVyLCBmcm9tWTogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCBpeCA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgucm91bmQoeCksIDAsIFdPUkxEX1cgLSAxKTtcbiAgICBjb25zdCBzdGFydFkgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLmZsb29yKGZyb21ZKSwgMCwgV09STERfSCAtIDEpO1xuICAgIGZvciAobGV0IHkgPSBzdGFydFk7IHkgPCBXT1JMRF9IOyB5KyspIHtcbiAgICAgIGlmICh0aGlzLm1hc2tbeSAqIFdPUkxEX1cgKyBpeF0gIT09IDApIHtcbiAgICAgICAgcmV0dXJuIHk7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBCRURST0NLX1k7XG4gIH1cblxuICAvKipcbiAgICogU2FtcGxlcyB3YWxrYWJsZSBncm91bmQgc3VyZmFjZSBhdCBgY29sWGAgbmVhciBgZm9vdFlgLCBpZ25vcmluZyB2ZXJ0aWNhbCB3YWxsc1xuICAgKiBhbmQgdHVubmVsIGNlaWxpbmdzIG92ZXJoZWFkIHNvIHRhbmtzIG5ldmVyIGxldml0YXRlIHVwIHdhbGxzLlxuICAgKi9cbiAgcHJpdmF0ZSBzYW1wbGVXYWxrYWJsZUNvbHVtbihjb2xYOiBudW1iZXIsIGZvb3RZOiBudW1iZXIsIG1heENsaW1iVXA6IG51bWJlcik6IG51bWJlciB8IG51bGwge1xuICAgIGNvbnN0IHNjYW5TdGFydCA9IE1hdGgubWF4KDAsIE1hdGguZmxvb3IoZm9vdFkgLSBtYXhDbGltYlVwKSk7XG4gICAgbGV0IHkgPSBzY2FuU3RhcnQ7XG5cbiAgICAvLyBJZiBzY2FuU3RhcnQgaXMgc29saWQgKGNvdWxkIGJlIGluc2lkZSBhIHdhbGwgb3IgbG93IG92ZXJoYW5nKSwgc2NhbiBkb3duIGZvciBhaXIgZmlyc3RcbiAgICBpZiAodGhpcy5tYXNrW3kgKiBXT1JMRF9XICsgY29sWF0gIT09IDApIHtcbiAgICAgIGNvbnN0IGFpckxpbWl0ID0gTWF0aC5taW4oV09STERfSCAtIDEsIE1hdGguY2VpbChmb290WSArIDgpKTtcbiAgICAgIGxldCBmb3VuZEFpciA9IGZhbHNlO1xuICAgICAgd2hpbGUgKHkgPD0gYWlyTGltaXQpIHtcbiAgICAgICAgaWYgKHRoaXMubWFza1t5ICogV09STERfVyArIGNvbFhdID09PSAwKSB7XG4gICAgICAgICAgZm91bmRBaXIgPSB0cnVlO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICAgIHkrKztcbiAgICAgIH1cbiAgICAgIGlmICghZm91bmRBaXIpIHtcbiAgICAgICAgcmV0dXJuIG51bGw7IC8vIFNvbGlkIHdhbGwgY29sdW1uLCBub3Qgd2Fsa2FibGUgZ3JvdW5kXG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yICg7IHkgPCBXT1JMRF9IOyB5KyspIHtcbiAgICAgIGlmICh0aGlzLm1hc2tbeSAqIFdPUkxEX1cgKyBjb2xYXSAhPT0gMCkge1xuICAgICAgICByZXR1cm4geTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIEJFRFJPQ0tfWTtcbiAgfVxuXG4gIHByaXZhdGUgbWVkaWFuT3JNaW4odmFsczogbnVtYmVyW10pOiBudW1iZXIgfCBudWxsIHtcbiAgICBpZiAodmFscy5sZW5ndGggPT09IDApIHJldHVybiBudWxsO1xuICAgIGlmICh2YWxzLmxlbmd0aCA9PT0gMSkgcmV0dXJuIHZhbHNbMF07XG4gICAgY29uc3Qgc29ydGVkID0gWy4uLnZhbHNdLnNvcnQoKGEsIGIpID0+IGEgLSBiKTtcbiAgICBpZiAoc29ydGVkLmxlbmd0aCA9PT0gMikgcmV0dXJuIE1hdGgubWluKHNvcnRlZFswXSwgc29ydGVkWzFdKTtcbiAgICByZXR1cm4gc29ydGVkW01hdGguZmxvb3Ioc29ydGVkLmxlbmd0aCAvIDIpXTtcbiAgfVxuXG4gIC8qKlxuICAgKiBRdWVyaWVzIGdyb3VuZCBzdXBwb3J0IGFjcm9zcyBhIGhvcml6b250YWwgdHJlYWQgc3BhbiBjZW50ZXJlZCBhdCBgY2VudGVyWGAsXG4gICAqIHVzaW5nIDctcG9pbnQgbXVsdGktcHJvYmUgc2FtcGxpbmcgc28gMXB4IGphZ2dlZCBsaXBzIGRvbid0IHBvcCB0aGUgdGFua1xuICAgKiBhbmQgdHJlYWRzIHBpdGNoIHNtb290aGx5IGludG8gYW5kIG91dCBvZiBjcmF0ZXJzLlxuICAgKiBSZXR1cm5zIGB7IHN1cHBvcnRlZCwgZ3JvdW5kWSwgc2xvcGVBbmdsZSB9YC5cbiAgICovXG4gIHB1YmxpYyBxdWVyeVN1cHBvcnQoXG4gICAgY2VudGVyWDogbnVtYmVyLFxuICAgIGZvb3RZOiBudW1iZXIsXG4gICAgaGFsZlNwYW46IG51bWJlcixcbiAgICBtYXhDbGltYlVwID0gMzgsXG4gICk6IHsgc3VwcG9ydGVkOiBib29sZWFuOyBncm91bmRZOiBudW1iZXI7IHNsb3BlQW5nbGU6IG51bWJlciB9IHtcbiAgICBjb25zdCBvZmZzZXRzID0gWy0wLjcyLCAtMC40OCwgLTAuMjQsIDAsIDAuMjQsIDAuNDgsIDAuNzJdO1xuICAgIGNvbnN0IHNhbXBsZXM6IChudW1iZXIgfCBudWxsKVtdID0gbmV3IEFycmF5KG9mZnNldHMubGVuZ3RoKTtcbiAgICBjb25zdCB2YWxpZDogbnVtYmVyW10gPSBbXTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgb2Zmc2V0cy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgY29sWCA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgucm91bmQoY2VudGVyWCArIGhhbGZTcGFuICogb2Zmc2V0c1tpXSksIDAsIFdPUkxEX1cgLSAxKTtcbiAgICAgIGNvbnN0IHkgPSB0aGlzLnNhbXBsZVdhbGthYmxlQ29sdW1uKGNvbFgsIGZvb3RZLCBtYXhDbGltYlVwKTtcbiAgICAgIHNhbXBsZXNbaV0gPSB5O1xuICAgICAgaWYgKHkgIT09IG51bGwpIHZhbGlkLnB1c2goeSk7XG4gICAgfVxuXG4gICAgY29uc3QgbWlkWCA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgucm91bmQoY2VudGVyWCksIDAsIFdPUkxEX1cgLSAxKTtcbiAgICBpZiAodmFsaWQubGVuZ3RoID09PSAwKSB7XG4gICAgICBjb25zdCBmYWxsYmFja1kgPSB0aGlzLmZpbmRTdXJmYWNlQmVsb3cobWlkWCwgZm9vdFkpO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgc3VwcG9ydGVkOiBmYWxsYmFja1kgPD0gZm9vdFkgKyA0LjAsXG4gICAgICAgIGdyb3VuZFk6IGZhbGxiYWNrWSxcbiAgICAgICAgc2xvcGVBbmdsZTogMCxcbiAgICAgIH07XG4gICAgfVxuXG4gICAgY29uc3QgbGVmdFZhbHM6IG51bWJlcltdID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gMjsgaSsrKSB7XG4gICAgICBpZiAoc2FtcGxlc1tpXSAhPT0gbnVsbCkgbGVmdFZhbHMucHVzaChzYW1wbGVzW2ldISk7XG4gICAgfVxuICAgIGNvbnN0IG1pZFZhbHM6IG51bWJlcltdID0gW107XG4gICAgZm9yIChsZXQgaSA9IDI7IGkgPD0gNDsgaSsrKSB7XG4gICAgICBpZiAoc2FtcGxlc1tpXSAhPT0gbnVsbCkgbWlkVmFscy5wdXNoKHNhbXBsZXNbaV0hKTtcbiAgICB9XG4gICAgY29uc3QgcmlnaHRWYWxzOiBudW1iZXJbXSA9IFtdO1xuICAgIGZvciAobGV0IGkgPSA0OyBpIDw9IDY7IGkrKykge1xuICAgICAgaWYgKHNhbXBsZXNbaV0gIT09IG51bGwpIHJpZ2h0VmFscy5wdXNoKHNhbXBsZXNbaV0hKTtcbiAgICB9XG5cbiAgICBjb25zdCBsZWZ0WSA9IHRoaXMubWVkaWFuT3JNaW4obGVmdFZhbHMpO1xuICAgIGNvbnN0IG1pZFkgPSB0aGlzLm1lZGlhbk9yTWluKG1pZFZhbHMpO1xuICAgIGNvbnN0IHJpZ2h0WSA9IHRoaXMubWVkaWFuT3JNaW4ocmlnaHRWYWxzKTtcblxuICAgIGxldCBzdXBwb3J0WTogbnVtYmVyO1xuICAgIGlmIChsZWZ0WSAhPT0gbnVsbCAmJiByaWdodFkgIT09IG51bGwpIHtcbiAgICAgIGNvbnN0IGNob3JkWSA9IChsZWZ0WSArIHJpZ2h0WSkgKiAwLjU7XG4gICAgICBzdXBwb3J0WSA9IG1pZFkgIT09IG51bGwgPyBNYXRoLm1pbihjaG9yZFksIG1pZFkgKyAyKSA6IGNob3JkWTtcbiAgICB9IGVsc2Uge1xuICAgICAgc3VwcG9ydFkgPSBNYXRoLm1pbiguLi52YWxpZCk7XG4gICAgfVxuXG4gICAgY29uc3Qgc3VwcG9ydGVkID0gc3VwcG9ydFkgPD0gZm9vdFkgKyA0LjA7XG5cbiAgICBsZXQgc2xvcGVBbmdsZSA9IDA7XG4gICAgY29uc3Qgc3BhbkRpc3QgPSBNYXRoLm1heCgxLCBoYWxmU3BhbiAqIDAuOTYpO1xuICAgIGlmIChsZWZ0WSAhPT0gbnVsbCAmJiByaWdodFkgIT09IG51bGwpIHtcbiAgICAgIHNsb3BlQW5nbGUgPSBNYXRoLmF0YW4yKHJpZ2h0WSAtIGxlZnRZLCBzcGFuRGlzdCk7XG4gICAgfSBlbHNlIGlmIChsZWZ0WSAhPT0gbnVsbCAmJiBtaWRZICE9PSBudWxsKSB7XG4gICAgICBzbG9wZUFuZ2xlID0gTWF0aC5hdGFuMihtaWRZIC0gbGVmdFksIHNwYW5EaXN0ICogMC41KTtcbiAgICB9IGVsc2UgaWYgKG1pZFkgIT09IG51bGwgJiYgcmlnaHRZICE9PSBudWxsKSB7XG4gICAgICBzbG9wZUFuZ2xlID0gTWF0aC5hdGFuMihyaWdodFkgLSBtaWRZLCBzcGFuRGlzdCAqIDAuNSk7XG4gICAgfVxuICAgIHNsb3BlQW5nbGUgPSBQaGFzZXIuTWF0aC5DbGFtcChzbG9wZUFuZ2xlLCAtMC41NCwgMC41NCk7XG5cbiAgICByZXR1cm4geyBzdXBwb3J0ZWQsIGdyb3VuZFk6IHN1cHBvcnRZLCBzbG9wZUFuZ2xlIH07XG4gIH1cblxuICAvKipcbiAgICogQ2hlY2tzIHdoZXRoZXIgYSB0YW5rIGF0IGBmb290WWAgbW92aW5nIGhvcml6b250YWxseSB0b3dhcmQgYG5leHRYYCBpbiBkaXJlY3Rpb24gYG1vdmVEaXJgXG4gICAqIGNhbiBzdGVwIHVwIGFueSBjcmF0ZXIgc2xvcGUgYW5kIGhhcyBlbm91Z2ggdmVydGljYWwgaGVhZHJvb20gdG8gZml0IHRocm91Z2ggdHVubmVscy9hcmNod2F5cy5cbiAgICovXG4gIHB1YmxpYyBjYW5UYW5rTW92ZShuZXh0WDogbnVtYmVyLCBtb3ZlRGlyOiBudW1iZXIsIGZvb3RZOiBudW1iZXIsIG1heFN0ZXBQeCA9IDI4KTogYm9vbGVhbiB7XG4gICAgY29uc3QgY2VudGVyQ29sID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5yb3VuZChuZXh0WCksIDgsIFdPUkxEX1cgLSA5KTtcbiAgICBjb25zdCBpbm5lckNvbCA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgucm91bmQobmV4dFggKyBtb3ZlRGlyICogMTMpLCA4LCBXT1JMRF9XIC0gOSk7XG4gICAgY29uc3Qgb3V0ZXJDb2wgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLnJvdW5kKG5leHRYICsgbW92ZURpciAqIDI0KSwgOCwgV09STERfVyAtIDkpO1xuXG4gICAgY29uc3QgZ3lDZW50ZXIgPSB0aGlzLnNhbXBsZVdhbGthYmxlQ29sdW1uKGNlbnRlckNvbCwgZm9vdFksIG1heFN0ZXBQeCk7XG4gICAgaWYgKGd5Q2VudGVyID09PSBudWxsIHx8IGZvb3RZIC0gZ3lDZW50ZXIgPiBtYXhTdGVwUHgpIHtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICBjb25zdCBneUlubmVyID0gdGhpcy5zYW1wbGVXYWxrYWJsZUNvbHVtbihpbm5lckNvbCwgZm9vdFksIG1heFN0ZXBQeCArIDE4KTtcbiAgICBpZiAoZ3lJbm5lciA9PT0gbnVsbCkge1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgICBpZiAoZ3lDZW50ZXIgLSBneUlubmVyID4gMjYpIHtcbiAgICAgIHJldHVybiBmYWxzZTsgLy8gU3RlZXAgdmVydGljYWwgY2xpZmYgPiB+NjMgZGVnIHJpZ2h0IGFoZWFkIG9mIGNlbnRlclxuICAgIH1cblxuICAgIGNvbnN0IGd5T3V0ZXIgPSB0aGlzLnNhbXBsZVdhbGthYmxlQ29sdW1uKG91dGVyQ29sLCBmb290WSwgbWF4U3RlcFB4ICsgMzQpO1xuICAgIGlmIChneU91dGVyID09PSBudWxsKSB7XG4gICAgICByZXR1cm4gZmFsc2U7IC8vIFRhbGwgd2FsbCByaWdodCBhdCBmcm9udCBub3NlXG4gICAgfVxuICAgIGlmIChneUNlbnRlciAtIGd5T3V0ZXIgPiA0Nikge1xuICAgICAgcmV0dXJuIGZhbHNlOyAvLyBDb250aW51b3VzIHdhbGwgc3RlZXBlciB0aGFuIH42MiBkZWcgYWNyb3NzIG5vc2Ugc3BhblxuICAgIH1cblxuICAgIC8vIENoZWNrIHZlcnRpY2FsIHRhbmsgYm9keSBjbGVhcmFuY2UgYWJvdmUgdGhlIGdyb3VuZCBhY3Jvc3MgY2VudGVyICYgZnJvbnQgcHJvYmVzXG4gICAgY29uc3QgcHJvYmVDb2xzID0gW2NlbnRlckNvbCwgaW5uZXJDb2wsIG91dGVyQ29sXTtcbiAgICBjb25zdCBwcm9iZUdyb3VuZHMgPSBbZ3lDZW50ZXIsIGd5SW5uZXIsIGd5T3V0ZXJdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcHJvYmVDb2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBweCA9IHByb2JlQ29sc1tpXTtcbiAgICAgIGNvbnN0IGd5ID0gcHJvYmVHcm91bmRzW2ldO1xuICAgICAgbGV0IHNvbGlkQm9keUhpdHMgPSAwO1xuICAgICAgY29uc3QgbWluQ2xlYXJZID0gTWF0aC5tYXgoMCwgTWF0aC5mbG9vcihneSAtIDQ0KSk7XG4gICAgICBjb25zdCBtYXhDbGVhclkgPSBNYXRoLm1heCgwLCBNYXRoLmZsb29yKGd5IC0gMTQpKTtcbiAgICAgIGZvciAobGV0IHkgPSBtaW5DbGVhclk7IHkgPD0gbWF4Q2xlYXJZOyB5KyspIHtcbiAgICAgICAgaWYgKHRoaXMubWFza1t5ICogV09STERfVyArIHB4XSAhPT0gMCkge1xuICAgICAgICAgIHNvbGlkQm9keUhpdHMrKztcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgaWYgKHNvbGlkQm9keUhpdHMgPj0gMTApIHtcbiAgICAgICAgcmV0dXJuIGZhbHNlOyAvLyBUdW5uZWwgY2VpbGluZyBvciB0aGljayBvdmVyaGFuZyB0b28gbG93IGZvciB0YW5rIGh1bGxcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBjYXJ2ZUNyYXRlcihcbiAgICBjeDogbnVtYmVyLFxuICAgIGN5OiBudW1iZXIsXG4gICAgcmFkaXVzOiBudW1iZXIsXG4gICAgc2hlbGxUeXBlOiBTaGVsbFR5cGUgPSAnaGUnLFxuICApOiB7IHRvdWNoZWRBcm1vcmVkOiBib29sZWFuOyBjYXJ2ZWRBcm1vcmVkOiBudW1iZXI7IGNhcnZlZE5vcm1hbDogbnVtYmVyIH0ge1xuICAgIGNvbnN0IGlzQWNpZCA9IHNoZWxsVHlwZSA9PT0gJ2FjaWQnO1xuICAgIGNvbnN0IHN0YWluUiA9IDM4O1xuICAgIGNvbnN0IHNtb290aFBhZCA9IE1hdGgubWF4KDI2LCBNYXRoLmNlaWwocmFkaXVzICogMC41MikpO1xuICAgIGNvbnN0IHJPdXRlciA9IE1hdGguY2VpbChNYXRoLm1heChyYWRpdXMsIGlzQWNpZCA/IHN0YWluUiArIDQgOiAwKSArIHNtb290aFBhZCk7XG4gICAgY29uc3QgeDAgPSBNYXRoLm1heCgwLCBNYXRoLmZsb29yKGN4IC0gck91dGVyKSk7XG4gICAgY29uc3QgeDEgPSBNYXRoLm1pbihXT1JMRF9XIC0gMSwgTWF0aC5jZWlsKGN4ICsgck91dGVyKSk7XG4gICAgY29uc3QgeTAgPSBNYXRoLm1heCgwLCBNYXRoLmZsb29yKGN5IC0gck91dGVyKSk7XG4gICAgY29uc3QgeTEgPSBNYXRoLm1pbihCRURST0NLX1kgLSAxLCBNYXRoLmNlaWwoY3kgKyByT3V0ZXIpKTtcblxuICAgIGNvbnN0IGJveFcgPSB4MSAtIHgwICsgMTtcbiAgICBjb25zdCBib3hIID0geTEgLSB5MCArIDE7XG4gICAgaWYgKGJveFcgPD0gMCB8fCBib3hIIDw9IDApIHtcbiAgICAgIHJldHVybiB7IHRvdWNoZWRBcm1vcmVkOiBmYWxzZSwgY2FydmVkQXJtb3JlZDogMCwgY2FydmVkTm9ybWFsOiAwIH07XG4gICAgfVxuXG4gICAgLy8gU25hcHNob3QgcHJlLWV4cGxvc2lvbiBtYXNrIGluc2lkZSB0aGUgY3JhdGVyIGJveFxuICAgIGNvbnN0IG9sZE1hc2sgPSBuZXcgVWludDhBcnJheShib3hXICogYm94SCk7XG4gICAgZm9yIChsZXQgbHkgPSAwOyBseSA8IGJveEg7IGx5KyspIHtcbiAgICAgIGNvbnN0IHJvd09mZiA9ICh5MCArIGx5KSAqIFdPUkxEX1cgKyB4MDtcbiAgICAgIG9sZE1hc2suc2V0KHRoaXMubWFzay5zdWJhcnJheShyb3dPZmYsIHJvd09mZiArIGJveFcpLCBseSAqIGJveFcpO1xuICAgIH1cblxuICAgIGNvbnN0IHBoYXNlID0gKGN4ICogMC4xMyArIGN5ICogMC4wNykgJSAoTWF0aC5QSSAqIDIpO1xuICAgIGNvbnN0IHNtb290aFJhZGl1cyA9IChhbmdsZTogbnVtYmVyKTogbnVtYmVyID0+XG4gICAgICByYWRpdXMgKyBNYXRoLnNpbihhbmdsZSAqIDMgKyBwaGFzZSkgKiAxLjQgKyBNYXRoLmNvcyhhbmdsZSAqIDUgLSBwaGFzZSkgKiAwLjg7XG5cbiAgICBsZXQgdG91Y2hlZEFybW9yZWQgPSBmYWxzZTtcbiAgICBsZXQgY2FydmVkQXJtb3JlZCA9IDA7XG4gICAgbGV0IGNhcnZlZE5vcm1hbCA9IDA7XG5cbiAgICAvLyAxLiBDYXJ2ZSBzbW9vdGggYm93bCBjcmF0ZXIgKEFjaWQgZXRjaGVzIGEgc21hbGwgc2hhbGxvdyBzdXJmYWNlIGNyYXRlciB3aXRoIHplcm8gYmFycmllci9hcm1vciBwZW5ldHJhdGlvbilcbiAgICBmb3IgKGxldCB5ID0geTA7IHkgPD0geTE7IHkrKykge1xuICAgICAgY29uc3QgZHkgPSB5IC0gY3k7XG4gICAgICBmb3IgKGxldCB4ID0geDA7IHggPD0geDE7IHgrKykge1xuICAgICAgICBjb25zdCBkeCA9IHggLSBjeDtcbiAgICAgICAgY29uc3QgZGlzdFNxID0gZHggKiBkeCArIGR5ICogZHk7XG4gICAgICAgIGNvbnN0IG1hdCA9IHRoaXMubWFza1t5ICogV09STERfVyArIHhdO1xuICAgICAgICBpZiAobWF0ID09PSAwIHx8IG1hdCA9PT0gMikgY29udGludWU7XG5cbiAgICAgICAgaWYgKGlzQWNpZCkge1xuICAgICAgICAgIGlmIChtYXQgPT09IDEpIHtcbiAgICAgICAgICAgIGNvbnN0IGFuZyA9IE1hdGguYXRhbjIoZHksIGR4KTtcbiAgICAgICAgICAgIGNvbnN0IGppdHRlciA9IDEgKyBNYXRoLnNpbihhbmcgKiA0ICsgcGhhc2UpICogMC4wNyArIE1hdGguY29zKGFuZyAqIDcgLSBwaGFzZSkgKiAwLjA0O1xuICAgICAgICAgICAgY29uc3QgZmxhcmUgPSBkeSA8IDAgPyBNYXRoLm1pbihyYWRpdXMgKiAwLjI1LCAtZHkgKiAwLjI0KSA6IDA7XG4gICAgICAgICAgICBjb25zdCBhY2lkUnggPSAoTWF0aC5tYXgoMTIsIHJhZGl1cykgKyBmbGFyZSkgKiBqaXR0ZXI7XG4gICAgICAgICAgICBjb25zdCBhY2lkUnkgPSBNYXRoLm1heCg4LCByYWRpdXMgKiAwLjY1KSAqIGppdHRlcjtcbiAgICAgICAgICAgIGlmICgoZHggKiBkeCkgLyAoYWNpZFJ4ICogYWNpZFJ4KSArIChkeSAqIGR5KSAvIChhY2lkUnkgKiBhY2lkUnkpIDw9IDEuMCkge1xuICAgICAgICAgICAgICB0aGlzLm1hc2tbeSAqIFdPUkxEX1cgKyB4XSA9IDA7XG4gICAgICAgICAgICAgIGNhcnZlZE5vcm1hbCsrO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGFuZyA9IE1hdGguYXRhbjIoZHksIGR4KTtcbiAgICAgICAgY29uc3QgZWZmUiA9IHNtb290aFJhZGl1cyhhbmcpO1xuXG4gICAgICAgIGlmIChtYXQgPT09IDQpIHtcbiAgICAgICAgICBpZiAoZGlzdFNxIDw9IGVmZlIgKiBlZmZSKSB0b3VjaGVkQXJtb3JlZCA9IHRydWU7XG4gICAgICAgICAgY29uc3QgYXJtb3JSID0gZWZmUiAqIChzaGVsbFR5cGUgPT09ICdhcCcgPyAwLjg1IDogMC4zNik7XG4gICAgICAgICAgaWYgKGRpc3RTcSA8PSBhcm1vclIgKiBhcm1vclIpIHtcbiAgICAgICAgICAgIHRoaXMubWFza1t5ICogV09STERfVyArIHhdID0gMDtcbiAgICAgICAgICAgIGNhcnZlZEFybW9yZWQrKztcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSBpZiAobWF0ID09PSAxICYmIGR5IDwgMCkge1xuICAgICAgICAgIGNvbnN0IGZsYXJlID0gTWF0aC5taW4ocmFkaXVzICogMC4zNSwgLWR5ICogMC4zMik7XG4gICAgICAgICAgY29uc3QgcnggPSBlZmZSICsgZmxhcmU7XG4gICAgICAgICAgaWYgKChkeCAqIGR4KSAvIChyeCAqIHJ4KSArIChkeSAqIGR5KSAvIChlZmZSICogZWZmUikgPD0gMS4wKSB7XG4gICAgICAgICAgICB0aGlzLm1hc2tbeSAqIFdPUkxEX1cgKyB4XSA9IDA7XG4gICAgICAgICAgICBjYXJ2ZWROb3JtYWwrKztcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgaWYgKGRpc3RTcSA8PSBlZmZSICogZWZmUikge1xuICAgICAgICAgICAgdGhpcy5tYXNrW3kgKiBXT1JMRF9XICsgeF0gPSAwO1xuICAgICAgICAgICAgY2FydmVkTm9ybWFsKys7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gMkQgbW9ycGhvbG9naWNhbCBzbW9vdGhpbmcgJiBjcmF0ZXIgcmltIHNsb3BlIHJlbGF4YXRpb24gZm9yIG5vcm1hbCBncm91bmQgKG1hdCA9PT0gMSlcbiAgICBpZiAoY2FydmVkTm9ybWFsID4gMCAmJiBib3hXID49IDYgJiYgYm94SCA+PSA2KSB7XG4gICAgICBsZXQgYnVmQSA9IG5ldyBVaW50OEFycmF5KGJveFcgKiBib3hIKTtcbiAgICAgIGxldCBidWZCID0gbmV3IFVpbnQ4QXJyYXkoYm94VyAqIGJveEgpO1xuICAgICAgZm9yIChsZXQgbHkgPSAwOyBseSA8IGJveEg7IGx5KyspIHtcbiAgICAgICAgY29uc3Qgcm93T2ZmID0gKHkwICsgbHkpICogV09STERfVyArIHgwO1xuICAgICAgICBidWZBLnNldCh0aGlzLm1hc2suc3ViYXJyYXkocm93T2ZmLCByb3dPZmYgKyBib3hXKSwgbHkgKiBib3hXKTtcbiAgICAgIH1cbiAgICAgIGJ1ZkIuc2V0KGJ1ZkEpO1xuXG4gICAgICBmb3IgKGxldCBwYXNzID0gMDsgcGFzcyA8IDM7IHBhc3MrKykge1xuICAgICAgICBmb3IgKGxldCBseSA9IDI7IGx5IDwgYm94SCAtIDI7IGx5KyspIHtcbiAgICAgICAgICBmb3IgKGxldCBseCA9IDI7IGx4IDwgYm94VyAtIDI7IGx4KyspIHtcbiAgICAgICAgICAgIGNvbnN0IGlkeCA9IGx5ICogYm94VyArIGx4O1xuICAgICAgICAgICAgY29uc3QgY3VyID0gYnVmQVtpZHhdO1xuICAgICAgICAgICAgaWYgKGN1ciA9PT0gMiB8fCBjdXIgPT09IDMgfHwgY3VyID09PSA0KSB7XG4gICAgICAgICAgICAgIGJ1ZkJbaWR4XSA9IGN1cjtcbiAgICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGxldCBzb2xpZENvdW50ID0gMDtcbiAgICAgICAgICAgIGxldCBoYXNNYXQxTmVhciA9IGZhbHNlO1xuICAgICAgICAgICAgZm9yIChsZXQgb3kgPSAtMjsgb3kgPD0gMjsgb3krKykge1xuICAgICAgICAgICAgICBjb25zdCByT2ZmID0gKGx5ICsgb3kpICogYm94VyArIGx4O1xuICAgICAgICAgICAgICBmb3IgKGxldCBveCA9IC0yOyBveCA8PSAyOyBveCsrKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgdiA9IGJ1ZkFbck9mZiArIG94XTtcbiAgICAgICAgICAgICAgICBpZiAodiAhPT0gMCkge1xuICAgICAgICAgICAgICAgICAgc29saWRDb3VudCsrO1xuICAgICAgICAgICAgICAgICAgaWYgKHYgPT09IDEgJiYgTWF0aC5hYnMob3gpIDw9IDEgJiYgTWF0aC5hYnMob3kpIDw9IDEpIHtcbiAgICAgICAgICAgICAgICAgICAgaGFzTWF0MU5lYXIgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBpZiAoY3VyID09PSAxICYmIHNvbGlkQ291bnQgPD0gMTEpIHtcbiAgICAgICAgICAgICAgYnVmQltpZHhdID0gMDtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoY3VyID09PSAwICYmIHNvbGlkQ291bnQgPj0gMTYgJiYgaGFzTWF0MU5lYXIpIHtcbiAgICAgICAgICAgICAgYnVmQltpZHhdID0gMTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgIGJ1ZkJbaWR4XSA9IGN1cjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgdG1wID0gYnVmQTtcbiAgICAgICAgYnVmQSA9IGJ1ZkI7XG4gICAgICAgIGJ1ZkIgPSB0bXA7XG4gICAgICB9XG5cbiAgICAgIGZvciAobGV0IGx5ID0gMDsgbHkgPCBib3hIOyBseSsrKSB7XG4gICAgICAgIGNvbnN0IHJvd09mZiA9ICh5MCArIGx5KSAqIFdPUkxEX1cgKyB4MDtcbiAgICAgICAgdGhpcy5tYXNrLnNldChidWZBLnN1YmFycmF5KGx5ICogYm94VywgbHkgKiBib3hXICsgYm94VyksIHJvd09mZik7XG4gICAgICB9XG5cbiAgICAgIC8vIDMuIENyYXRlciByaW0gc2xvcGUgcmVsYXhhdGlvbiAoYmV2ZWxzIHN0ZWVwIHVwcGVyIGxpcHMgaW50byBzbW9vdGggfjQ1IGRlZyByYW1wcylcbiAgICAgIGNvbnN0IHN1cmZZID0gbmV3IEZsb2F0MzJBcnJheShib3hXKTtcbiAgICAgIGNvbnN0IG9yaWdTdXJmWSA9IG5ldyBGbG9hdDMyQXJyYXkoYm94Vyk7XG4gICAgICBjb25zdCBsb2NrZWQgPSBuZXcgVWludDhBcnJheShib3hXKTtcblxuICAgICAgZm9yIChsZXQgbHggPSAwOyBseCA8IGJveFc7IGx4KyspIHtcbiAgICAgICAgY29uc3QgZ3ggPSB4MCArIGx4O1xuICAgICAgICBpZiAobHggPD0gMSB8fCBseCA+PSBib3hXIC0gMikge1xuICAgICAgICAgIGxvY2tlZFtseF0gPSAxO1xuICAgICAgICB9XG4gICAgICAgIGlmICh5MCA+IDAgJiYgdGhpcy5tYXNrWyh5MCAtIDEpICogV09STERfVyArIGd4XSAhPT0gMCkge1xuICAgICAgICAgIGxvY2tlZFtseF0gPSAxOyAvLyBUYWxsIHdhbGwvdG93ZXIgZXh0ZW5kcyBhYm92ZSBjcmF0ZXIgYmFuZFxuICAgICAgICB9XG5cbiAgICAgICAgbGV0IGZvdW5kWSA9IC0xO1xuICAgICAgICBmb3IgKGxldCBneSA9IHkwOyBneSA8PSB5MTsgZ3krKykge1xuICAgICAgICAgIGNvbnN0IG0gPSB0aGlzLm1hc2tbZ3kgKiBXT1JMRF9XICsgZ3hdO1xuICAgICAgICAgIGlmIChtICE9PSAwKSB7XG4gICAgICAgICAgICBmb3VuZFkgPSBneTtcbiAgICAgICAgICAgIGlmIChtID09PSAzIHx8IG0gPT09IDQgfHwgbSA9PT0gMikge1xuICAgICAgICAgICAgICBsb2NrZWRbbHhdID0gMTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChmb3VuZFkgPT09IC0xKSB7XG4gICAgICAgICAgc3VyZllbbHhdID0geTEgKyAxO1xuICAgICAgICAgIGxvY2tlZFtseF0gPSAxO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHN1cmZZW2x4XSA9IGZvdW5kWTtcblxuICAgICAgICAgIC8vIENsZWFyIGZyYWdpbGUgdGhpbiBvdmVyaGFuZ2luZyBjcnVzdCAoPD0xMHB4IHRoaWNrIG92ZXIgc21hbGwgPDM2cHggYWlyIHBvY2tldClcbiAgICAgICAgICBpZiAoIWxvY2tlZFtseF0pIHtcbiAgICAgICAgICAgIGxldCBjcnVzdEVuZCA9IGZvdW5kWTtcbiAgICAgICAgICAgIHdoaWxlIChjcnVzdEVuZCA8PSB5MSAmJiBjcnVzdEVuZCAtIGZvdW5kWSA8PSAxMCAmJiB0aGlzLm1hc2tbY3J1c3RFbmQgKiBXT1JMRF9XICsgZ3hdID09PSAxKSB7XG4gICAgICAgICAgICAgIGNydXN0RW5kKys7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3J1c3RFbmQgLSBmb3VuZFkgPD0gMTAgJiYgY3J1c3RFbmQgPD0geTEgJiYgdGhpcy5tYXNrW2NydXN0RW5kICogV09STERfVyArIGd4XSA9PT0gMCkge1xuICAgICAgICAgICAgICBsZXQgYWlyRW5kID0gY3J1c3RFbmQ7XG4gICAgICAgICAgICAgIHdoaWxlIChhaXJFbmQgPD0gTWF0aC5taW4oQkVEUk9DS19ZIC0gMSwgY3J1c3RFbmQgKyA0MCkgJiYgdGhpcy5tYXNrW2FpckVuZCAqIFdPUkxEX1cgKyBneF0gPT09IDApIHtcbiAgICAgICAgICAgICAgICBhaXJFbmQrKztcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICBpZiAoYWlyRW5kIC0gY3J1c3RFbmQgPCAzNikge1xuICAgICAgICAgICAgICAgIGZvciAobGV0IGN5Q2xlYXIgPSBmb3VuZFk7IGN5Q2xlYXIgPCBjcnVzdEVuZDsgY3lDbGVhcisrKSB7XG4gICAgICAgICAgICAgICAgICB0aGlzLm1hc2tbY3lDbGVhciAqIFdPUkxEX1cgKyBneF0gPSAwO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBzdXJmWVtseF0gPSBhaXJFbmQ7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgb3JpZ1N1cmZZW2x4XSA9IHN1cmZZW2x4XTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgTUFYX1NMT1BFID0gMS4wNTtcbiAgICAgIGZvciAobGV0IGl0ZXIgPSAwOyBpdGVyIDwgMjY7IGl0ZXIrKykge1xuICAgICAgICBmb3IgKGxldCBseCA9IDI7IGx4IDwgYm94VyAtIDI7IGx4KyspIHtcbiAgICAgICAgICBpZiAobG9ja2VkW2x4XSB8fCBsb2NrZWRbbHggLSAxXSkgY29udGludWU7XG4gICAgICAgICAgY29uc3QgZGlmZiA9IHN1cmZZW2x4IC0gMV0gLSBzdXJmWVtseF07XG4gICAgICAgICAgaWYgKGRpZmYgPiBNQVhfU0xPUEUpIHtcbiAgICAgICAgICAgIHN1cmZZW2x4XSArPSAoc3VyZllbbHggLSAxXSAtIE1BWF9TTE9QRSAtIHN1cmZZW2x4XSkgKiAwLjY7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGZvciAobGV0IGx4ID0gYm94VyAtIDM7IGx4ID49IDI7IGx4LS0pIHtcbiAgICAgICAgICBpZiAobG9ja2VkW2x4XSB8fCBsb2NrZWRbbHggKyAxXSkgY29udGludWU7XG4gICAgICAgICAgY29uc3QgZGlmZiA9IHN1cmZZW2x4ICsgMV0gLSBzdXJmWVtseF07XG4gICAgICAgICAgaWYgKGRpZmYgPiBNQVhfU0xPUEUpIHtcbiAgICAgICAgICAgIHN1cmZZW2x4XSArPSAoc3VyZllbbHggKyAxXSAtIE1BWF9TTE9QRSAtIHN1cmZZW2x4XSkgKiAwLjY7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIEdlbnRsZSAxRCBzaG91bGRlciByb3VuZGluZyBvbiB1bmxvY2tlZCByaW0gcHJvZmlsZVxuICAgICAgY29uc3Qgc21vb3RoQnVmID0gbmV3IEZsb2F0MzJBcnJheShzdXJmWSk7XG4gICAgICBmb3IgKGxldCBwYXNzID0gMDsgcGFzcyA8IDM7IHBhc3MrKykge1xuICAgICAgICBmb3IgKGxldCBseCA9IDI7IGx4IDwgYm94VyAtIDI7IGx4KyspIHtcbiAgICAgICAgICBpZiAobG9ja2VkW2x4XSB8fCBsb2NrZWRbbHggLSAxXSB8fCBsb2NrZWRbbHggKyAxXSkge1xuICAgICAgICAgICAgc21vb3RoQnVmW2x4XSA9IHN1cmZZW2x4XTtcbiAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgIH1cbiAgICAgICAgICBpZiAoTWF0aC5hYnMoc3VyZllbbHhdIC0gc3VyZllbbHggLSAxXSkgPiAxNiB8fCBNYXRoLmFicyhzdXJmWVtseF0gLSBzdXJmWVtseCArIDFdKSA+IDE2KSB7XG4gICAgICAgICAgICBzbW9vdGhCdWZbbHhdID0gc3VyZllbbHhdO1xuICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgfVxuICAgICAgICAgIGNvbnN0IGF2ZyA9IHN1cmZZW2x4IC0gMV0gKiAwLjIgKyBzdXJmWVtseF0gKiAwLjYgKyBzdXJmWVtseCArIDFdICogMC4yO1xuICAgICAgICAgIHNtb290aEJ1ZltseF0gPSBNYXRoLm1heChvcmlnU3VyZllbbHhdIC0gMywgYXZnKTtcbiAgICAgICAgfVxuICAgICAgICBzdXJmWS5zZXQoc21vb3RoQnVmKTtcbiAgICAgIH1cblxuICAgICAgZm9yIChsZXQgbHggPSAyOyBseCA8IGJveFcgLSAyOyBseCsrKSB7XG4gICAgICAgIGlmIChsb2NrZWRbbHhdKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgZ3ggPSB4MCArIGx4O1xuICAgICAgICBjb25zdCBvcmlnWSA9IE1hdGgucm91bmQob3JpZ1N1cmZZW2x4XSk7XG4gICAgICAgIGNvbnN0IG5ld1kgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLnJvdW5kKHN1cmZZW2x4XSksIHkwLCB5MSArIDEpO1xuICAgICAgICBpZiAobmV3WSA+IG9yaWdZKSB7XG4gICAgICAgICAgZm9yIChsZXQgZ3kgPSBvcmlnWTsgZ3kgPCBuZXdZICYmIGd5IDw9IHkxOyBneSsrKSB7XG4gICAgICAgICAgICBpZiAodGhpcy5tYXNrW2d5ICogV09STERfVyArIGd4XSA9PT0gMSkge1xuICAgICAgICAgICAgICB0aGlzLm1hc2tbZ3kgKiBXT1JMRF9XICsgZ3hdID0gMDtcbiAgICAgICAgICAgICAgY2FydmVkTm9ybWFsKys7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2UgaWYgKG5ld1kgPCBvcmlnWSkge1xuICAgICAgICAgIGZvciAobGV0IGd5ID0gbmV3WTsgZ3kgPCBvcmlnWSAmJiBneSA8PSB5MTsgZ3krKykge1xuICAgICAgICAgICAgaWYgKHRoaXMubWFza1tneSAqIFdPUkxEX1cgKyBneF0gPT09IDApIHtcbiAgICAgICAgICAgICAgdGhpcy5tYXNrW2d5ICogV09STERfVyArIGd4XSA9IDE7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNC4gUGl4ZWwtZXhhY3QgY2FudmFzIHRleHR1cmUgc3luYyB3aXRoIHNtb290aCBkYXJrIHZlY3RvciBvdXRsaW5lICYgc2NvcmNoL2FjaWQgcmltXG4gICAgY29uc3QgY3R4ID0gdGhpcy5jYW52YXNUZXguZ2V0Q29udGV4dCgpO1xuICAgIGNvbnN0IGltZyA9IGN0eC5nZXRJbWFnZURhdGEoeDAsIHkwLCBib3hXLCBib3hIKTtcbiAgICBjb25zdCBkYXRhID0gaW1nLmRhdGE7XG5cbiAgICBjb25zdCBNQVhfQ0hBTUZFUiA9IDI0OyAvLyAxMnB4IGluIGhhbGYtcGl4ZWwgdW5pdHNcbiAgICBjb25zdCBhaXJEaXN0ID0gbmV3IFVpbnQ4QXJyYXkoYm94VyAqIGJveEgpO1xuICAgIGNvbnN0IGNhcnZlZERpc3QgPSBuZXcgVWludDhBcnJheShib3hXICogYm94SCk7XG4gICAgYWlyRGlzdC5maWxsKE1BWF9DSEFNRkVSKTtcbiAgICBjYXJ2ZWREaXN0LmZpbGwoTUFYX0NIQU1GRVIpO1xuXG4gICAgbGV0IGFueU5ld2x5Q2FydmVkID0gZmFsc2U7XG4gICAgZm9yIChsZXQgbHkgPSAwOyBseSA8IGJveEg7IGx5KyspIHtcbiAgICAgIGNvbnN0IGd5ID0geTAgKyBseTtcbiAgICAgIGNvbnN0IHJvd01hc2sgPSBneSAqIFdPUkxEX1cgKyB4MDtcbiAgICAgIGNvbnN0IHJvd0xvY2FsID0gbHkgKiBib3hXO1xuICAgICAgZm9yIChsZXQgbHggPSAwOyBseCA8IGJveFc7IGx4KyspIHtcbiAgICAgICAgY29uc3QgaWR4ID0gcm93TG9jYWwgKyBseDtcbiAgICAgICAgY29uc3QgY3VyTWF0ID0gdGhpcy5tYXNrW3Jvd01hc2sgKyBseF07XG4gICAgICAgIGlmIChjdXJNYXQgPT09IDApIHtcbiAgICAgICAgICBhaXJEaXN0W2lkeF0gPSAwO1xuICAgICAgICAgIGlmIChvbGRNYXNrW2lkeF0gIT09IDApIHtcbiAgICAgICAgICAgIGNhcnZlZERpc3RbaWR4XSA9IDA7XG4gICAgICAgICAgICBhbnlOZXdseUNhcnZlZCA9IHRydWU7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKCFhbnlOZXdseUNhcnZlZCAmJiB0b3VjaGVkQXJtb3JlZCkge1xuICAgICAgLy8gU2VlZCBzY29yY2ggem9uZSBhdCBhcm1vciBpbXBhY3QgcG9pbnQgZXZlbiBpZiBhcm1vciB3YXNuJ3QgcGllcmNlZFxuICAgICAgY29uc3QgclNjb3JjaFNxID0gTWF0aC5tYXgoMTYsIHJhZGl1cyAqIDAuNDUpICoqIDI7XG4gICAgICBmb3IgKGxldCBseSA9IDA7IGx5IDwgYm94SDsgbHkrKykge1xuICAgICAgICBjb25zdCBkeSA9IHkwICsgbHkgLSBjeTtcbiAgICAgICAgZm9yIChsZXQgbHggPSAwOyBseCA8IGJveFc7IGx4KyspIHtcbiAgICAgICAgICBjb25zdCBkeCA9IHgwICsgbHggLSBjeDtcbiAgICAgICAgICBpZiAoZHggKiBkeCArIGR5ICogZHkgPD0gclNjb3JjaFNxKSB7XG4gICAgICAgICAgICBjYXJ2ZWREaXN0W2x5ICogYm94VyArIGx4XSA9IDA7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5wcm9wYWdhdGVDaGFtZmVyRGlzdChhaXJEaXN0LCBib3hXLCBib3hIKTtcbiAgICB0aGlzLnByb3BhZ2F0ZUNoYW1mZXJEaXN0KGNhcnZlZERpc3QsIGJveFcsIGJveEgpO1xuXG4gICAgZm9yIChsZXQgbHkgPSAwOyBseSA8IGJveEg7IGx5KyspIHtcbiAgICAgIGNvbnN0IGd5ID0geTAgKyBseTtcbiAgICAgIGNvbnN0IHJvd01hc2sgPSBneSAqIFdPUkxEX1cgKyB4MDtcbiAgICAgIGNvbnN0IHJvd0xvY2FsID0gbHkgKiBib3hXO1xuICAgICAgZm9yIChsZXQgbHggPSAwOyBseCA8IGJveFc7IGx4KyspIHtcbiAgICAgICAgY29uc3QgaWR4ID0gcm93TG9jYWwgKyBseDtcbiAgICAgICAgY29uc3QgcCA9IGlkeCAqIDQ7XG4gICAgICAgIGNvbnN0IG1hdCA9IHRoaXMubWFza1tyb3dNYXNrICsgbHhdO1xuXG4gICAgICAgIGlmIChtYXQgPT09IDApIHtcbiAgICAgICAgICBkYXRhW3AgKyAzXSA9IDA7XG4gICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBneCA9IHgwICsgbHg7XG4gICAgICAgIC8vIEZpbGwgbmV3bHkgYWRkZWQgY29uY2F2ZSBzbW9vdGhpbmcgcGl4ZWxzIHdpdGggbWF0Y2hlZCB1bmRlcmdyb3VuZCB0ZXh0dXJlXG4gICAgICAgIGlmIChkYXRhW3AgKyAzXSA9PT0gMCkge1xuICAgICAgICAgIGNvbnN0IFt1ciwgdWcsIHViXSA9IHRoaXMuc2FtcGxlVW5kZXJncm91bmRSZ2IoZ3gsIGd5KTtcbiAgICAgICAgICBkYXRhW3BdID0gdXI7XG4gICAgICAgICAgZGF0YVtwICsgMV0gPSB1ZztcbiAgICAgICAgICBkYXRhW3AgKyAyXSA9IHViO1xuICAgICAgICAgIGRhdGFbcCArIDNdID0gMjU1O1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKGlzQWNpZCkge1xuICAgICAgICAgIGNvbnN0IGRpc3RUb0ltcGFjdCA9IE1hdGguaHlwb3QoZ3ggLSBjeCwgZ3kgLSBjeSk7XG4gICAgICAgICAgaWYgKGRpc3RUb0ltcGFjdCA8PSBzdGFpblIpIHtcbiAgICAgICAgICAgIGNvbnN0IGFkID0gYWlyRGlzdFtpZHhdO1xuICAgICAgICAgICAgaWYgKGFkIDw9IDE4KSB7XG4gICAgICAgICAgICAgIGNvbnN0IGZhbGxvZmYgPSBQaGFzZXIuTWF0aC5DbGFtcCgxIC0gZGlzdFRvSW1wYWN0IC8gc3RhaW5SLCAwLCAxKTtcbiAgICAgICAgICAgICAgY29uc3QgdG9wRmFjaW5nID0gYWQgPD0gNiA/IHRoaXMuaXNUb3BGYWNpbmdTdXJmYWNlKGd4LCBneSkgOiBmYWxzZTtcbiAgICAgICAgICAgICAgaWYgKGFkIDw9IDIpIHtcbiAgICAgICAgICAgICAgICBkYXRhW3BdID0gTWF0aC5yb3VuZChkYXRhW3BdICogMC4yOCArIDE4ICogMC43Mik7XG4gICAgICAgICAgICAgICAgZGF0YVtwICsgMV0gPSBNYXRoLnJvdW5kKGRhdGFbcCArIDFdICogMC4yOCArIDQyICogMC43Mik7XG4gICAgICAgICAgICAgICAgZGF0YVtwICsgMl0gPSBNYXRoLnJvdW5kKGRhdGFbcCArIDJdICogMC4yOCArIDEyICogMC43Mik7XG4gICAgICAgICAgICAgIH0gZWxzZSBpZiAoYWQgPD0gNiAmJiB0b3BGYWNpbmcpIHtcbiAgICAgICAgICAgICAgICBjb25zdCBibGVuZCA9IDAuNDUgKyBmYWxsb2ZmICogMC40MjtcbiAgICAgICAgICAgICAgICBkYXRhW3BdID0gTWF0aC5yb3VuZChkYXRhW3BdICogKDEgLSBibGVuZCkgKyAxMjUgKiBibGVuZCk7XG4gICAgICAgICAgICAgICAgZGF0YVtwICsgMV0gPSBNYXRoLnJvdW5kKGRhdGFbcCArIDFdICogKDEgLSBibGVuZCkgKyAyNTUgKiBibGVuZCk7XG4gICAgICAgICAgICAgICAgZGF0YVtwICsgMl0gPSBNYXRoLnJvdW5kKGRhdGFbcCArIDJdICogKDEgLSBibGVuZCkgKyA3NCAqIGJsZW5kKTtcbiAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBjb25zdCBibGVuZCA9IGZhbGxvZmYgKiAoYWQgPD0gOCA/IDAuNTggOiAwLjMyKTtcbiAgICAgICAgICAgICAgICBkYXRhW3BdID0gTWF0aC5yb3VuZChkYXRhW3BdICogKDEgLSBibGVuZCkgKyA3MiAqIGJsZW5kKTtcbiAgICAgICAgICAgICAgICBkYXRhW3AgKyAxXSA9IE1hdGgucm91bmQoZGF0YVtwICsgMV0gKiAoMSAtIGJsZW5kKSArIDIxNSAqIGJsZW5kKTtcbiAgICAgICAgICAgICAgICBkYXRhW3AgKyAyXSA9IE1hdGgucm91bmQoZGF0YVtwICsgMl0gKiAoMSAtIGJsZW5kKSArIDQ2ICogYmxlbmQpO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgY2QgPSBjYXJ2ZWREaXN0W2lkeF07XG4gICAgICAgIGlmIChjZCA8PSAyMCkge1xuICAgICAgICAgIGNvbnN0IGFkID0gYWlyRGlzdFtpZHhdO1xuICAgICAgICAgIGNvbnN0IHRvcEZhY2luZyA9IGFkIDw9IDYgPyB0aGlzLmlzVG9wRmFjaW5nU3VyZmFjZShneCwgZ3kpIDogZmFsc2U7XG4gICAgICAgICAgaWYgKG1hdCA9PT0gNCkge1xuICAgICAgICAgICAgaWYgKGFkIDw9IDIpIHtcbiAgICAgICAgICAgICAgZGF0YVtwXSA9IE1hdGgucm91bmQoZGF0YVtwXSAqIDAuMjUgKyAxOCAqIDAuNzUpO1xuICAgICAgICAgICAgICBkYXRhW3AgKyAxXSA9IE1hdGgucm91bmQoZGF0YVtwICsgMV0gKiAwLjI1ICsgMjEgKiAwLjc1KTtcbiAgICAgICAgICAgICAgZGF0YVtwICsgMl0gPSBNYXRoLnJvdW5kKGRhdGFbcCArIDJdICogMC4yNSArIDI2ICogMC43NSk7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKGFkIDw9IDYgJiYgdG9wRmFjaW5nKSB7XG4gICAgICAgICAgICAgIGNvbnN0IGhyID0gc2hlbGxUeXBlID09PSAnYXAnID8gMTQwIDogMjA2O1xuICAgICAgICAgICAgICBjb25zdCBoZyA9IHNoZWxsVHlwZSA9PT0gJ2FwJyA/IDIxMCA6IDIxODtcbiAgICAgICAgICAgICAgY29uc3QgaGIgPSBzaGVsbFR5cGUgPT09ICdhcCcgPyAyNDAgOiAyMzA7XG4gICAgICAgICAgICAgIGRhdGFbcF0gPSBNYXRoLnJvdW5kKGRhdGFbcF0gKiAwLjM1ICsgaHIgKiAwLjY1KTtcbiAgICAgICAgICAgICAgZGF0YVtwICsgMV0gPSBNYXRoLnJvdW5kKGRhdGFbcCArIDFdICogMC4zNSArIGhnICogMC42NSk7XG4gICAgICAgICAgICAgIGRhdGFbcCArIDJdID0gTWF0aC5yb3VuZChkYXRhW3AgKyAyXSAqIDAuMzUgKyBoYiAqIDAuNjUpO1xuICAgICAgICAgICAgfSBlbHNlIGlmIChhZCA8PSA0KSB7XG4gICAgICAgICAgICAgIGRhdGFbcF0gPSBNYXRoLm1pbigyNTUsIE1hdGgucm91bmQoZGF0YVtwXSAqIDAuNTUgKyAoc2hlbGxUeXBlID09PSAnYXAnID8gMjggOiA2NSkpKTtcbiAgICAgICAgICAgICAgZGF0YVtwICsgMV0gPSBNYXRoLm1pbigyNTUsIE1hdGgucm91bmQoZGF0YVtwICsgMV0gKiAwLjUyICsgKHNoZWxsVHlwZSA9PT0gJ2FwJyA/IDY4IDogMjYpKSk7XG4gICAgICAgICAgICAgIGRhdGFbcCArIDJdID0gTWF0aC5taW4oMjU1LCBNYXRoLnJvdW5kKGRhdGFbcCArIDJdICogMC41ICsgKHNoZWxsVHlwZSA9PT0gJ2FwJyA/IDk1IDogOCkpKTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoY2QgPD0gMTIpIHtcbiAgICAgICAgICAgICAgZGF0YVtwXSA9IE1hdGgucm91bmQoZGF0YVtwXSAqIDAuNzIgKyAyMiAqIDAuMjgpO1xuICAgICAgICAgICAgICBkYXRhW3AgKyAxXSA9IE1hdGgucm91bmQoZGF0YVtwICsgMV0gKiAwLjcyICsgMTggKiAwLjI4KTtcbiAgICAgICAgICAgICAgZGF0YVtwICsgMl0gPSBNYXRoLnJvdW5kKGRhdGFbcCArIDJdICogMC43MiArIDE2ICogMC4yOCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGlmIChhZCA8PSAyKSB7XG4gICAgICAgICAgICAgIC8vIENyaXNwIGRhcmsgdmVjdG9yIG91dGxpbmUgKCMxYjEyMGQpIG9uIHN1cmZhY2UgYm91bmRhcnlcbiAgICAgICAgICAgICAgZGF0YVtwXSA9IE1hdGgucm91bmQoZGF0YVtwXSAqIDAuMTYgKyAyNyAqIDAuODQpO1xuICAgICAgICAgICAgICBkYXRhW3AgKyAxXSA9IE1hdGgucm91bmQoZGF0YVtwICsgMV0gKiAwLjE2ICsgMTggKiAwLjg0KTtcbiAgICAgICAgICAgICAgZGF0YVtwICsgMl0gPSBNYXRoLnJvdW5kKGRhdGFbcCArIDJdICogMC4xNiArIDEzICogMC44NCk7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKGFkIDw9IDYgJiYgdG9wRmFjaW5nKSB7XG4gICAgICAgICAgICAgIC8vIENyaXNwIHRvcC1lZGdlIHN1cmZhY2UgaGlnaGxpZ2h0IGRlZmluaW5nIGNvbGxpc2lvbiBlZGdlXG4gICAgICAgICAgICAgIGNvbnN0IGhyID0gbWF0ID09PSAzID8gMjMwIDogMjI4O1xuICAgICAgICAgICAgICBjb25zdCBoZyA9IG1hdCA9PT0gMyA/IDE4NCA6IDE2MjtcbiAgICAgICAgICAgICAgY29uc3QgaGIgPSBtYXQgPT09IDMgPyAxMTIgOiA5MDtcbiAgICAgICAgICAgICAgZGF0YVtwXSA9IE1hdGgucm91bmQoZGF0YVtwXSAqIDAuMjggKyBociAqIDAuNzIpO1xuICAgICAgICAgICAgICBkYXRhW3AgKyAxXSA9IE1hdGgucm91bmQoZGF0YVtwICsgMV0gKiAwLjI4ICsgaGcgKiAwLjcyKTtcbiAgICAgICAgICAgICAgZGF0YVtwICsgMl0gPSBNYXRoLnJvdW5kKGRhdGFbcCArIDJdICogMC4yOCArIGhiICogMC43Mik7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKGFkIDw9IDgpIHtcbiAgICAgICAgICAgICAgLy8gV2FybSBzY29yY2hlZCBlbWJlci9ydXN0IGNydXN0IG9uIHdhbGxzICYgdW5kZXItcmltXG4gICAgICAgICAgICAgIGRhdGFbcF0gPSBNYXRoLnJvdW5kKGRhdGFbcF0gKiAwLjU4ICsgMTE4ICogMC40Mik7XG4gICAgICAgICAgICAgIGRhdGFbcCArIDFdID0gTWF0aC5yb3VuZChkYXRhW3AgKyAxXSAqIDAuNTggKyA0NiAqIDAuNDIpO1xuICAgICAgICAgICAgICBkYXRhW3AgKyAyXSA9IE1hdGgucm91bmQoZGF0YVtwICsgMl0gKiAwLjU4ICsgMTggKiAwLjQyKTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoYWQgPD0gMTgpIHtcbiAgICAgICAgICAgICAgLy8gU29vdCBncmFkaWVudCBmYWRpbmcgc21vb3RobHkgaW50byBpbnRhY3QgZ3JvdW5kXG4gICAgICAgICAgICAgIGNvbnN0IHQgPSAoMSAtIChhZCAtIDgpIC8gMTApICogMC4zNDtcbiAgICAgICAgICAgICAgZGF0YVtwXSA9IE1hdGgucm91bmQoZGF0YVtwXSAqICgxIC0gdCkgKyAyMiAqIHQpO1xuICAgICAgICAgICAgICBkYXRhW3AgKyAxXSA9IE1hdGgucm91bmQoZGF0YVtwICsgMV0gKiAoMSAtIHQpICsgMTQgKiB0KTtcbiAgICAgICAgICAgICAgZGF0YVtwICsgMl0gPSBNYXRoLnJvdW5kKGRhdGFbcCArIDJdICogKDEgLSB0KSArIDEwICogdCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgY3R4LnB1dEltYWdlRGF0YShpbWcsIHgwLCB5MCk7XG4gICAgdGhpcy5jYW52YXNUZXgucmVmcmVzaCgpO1xuICAgIHJldHVybiB7IHRvdWNoZWRBcm1vcmVkLCBjYXJ2ZWRBcm1vcmVkLCBjYXJ2ZWROb3JtYWwgfTtcbiAgfVxuXG4gIC8qKlxuICAgKiBBY3RpdmVseSBzbW9vdGhzIGFuZCBmbGF0dGVucyB0ZXJyYWluIGVkZ2VzLCBjcmF0ZXIgcmltcywgYW5kIHNtYWxsIGZhdWx0c1xuICAgKiBzdGFydGluZyBhdCB0aGUgdGFuaydzIGxlYWRpbmcgZWRnZSAodW5kZXIgYW5kIGp1c3QgYWhlYWQgb2YgdGhlIHRyZWFkcyBpbiBgbW92ZURpcmApLFxuICAgKiB3aGlsZSBwcmVzZXJ2aW5nIHRhbGwgd2FsbHMvdG93ZXJzLCBiYXJyaWVycywgYXJtb3JlZCBibG9ja3MsIGFuZCB0dW5uZWwgY2VpbGluZ3MuXG4gICAqL1xuICBwdWJsaWMgc21vb3RoVGVycmFpblVuZGVyVHJlYWRzKFxuICAgIGNlbnRlclg6IG51bWJlcixcbiAgICBmb290WTogbnVtYmVyLFxuICAgIGhhbGZTcGFuID0gNDQsXG4gICAgbW92ZURpcjogLTEgfCAwIHwgMSA9IDAsXG4gICk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHRyYWlsRXh0ZW50ID0gbW92ZURpciAhPT0gMCA/IGhhbGZTcGFuICsgNiA6IGhhbGZTcGFuICsgMTQ7XG4gICAgY29uc3QgbGVhZEV4dGVudCA9IG1vdmVEaXIgIT09IDAgPyBoYWxmU3BhbiArIDQ0IDogaGFsZlNwYW4gKyAxNDtcbiAgICBjb25zdCB4MCA9IE1hdGgubWF4KDAsIE1hdGgucm91bmQobW92ZURpciA9PT0gLTEgPyBjZW50ZXJYIC0gbGVhZEV4dGVudCA6IGNlbnRlclggLSB0cmFpbEV4dGVudCkpO1xuICAgIGNvbnN0IHgxID0gTWF0aC5taW4oV09STERfVyAtIDEsIE1hdGgucm91bmQobW92ZURpciA9PT0gMSA/IGNlbnRlclggKyBsZWFkRXh0ZW50IDogY2VudGVyWCArIHRyYWlsRXh0ZW50KSk7XG5cbiAgICBjb25zdCBtYXhDbGltYlVwID0gNjI7XG4gICAgY29uc3QgbWF4RHJvcERvd24gPSA1MjtcbiAgICBjb25zdCB5MCA9IE1hdGgubWF4KDAsIE1hdGguZmxvb3IoZm9vdFkgLSBtYXhDbGltYlVwIC0gMTQpKTtcbiAgICBjb25zdCB5MSA9IE1hdGgubWluKEJFRFJPQ0tfWSAtIDEsIE1hdGguY2VpbChmb290WSArIG1heERyb3BEb3duICsgMTQpKTtcblxuICAgIGNvbnN0IGJveFcgPSB4MSAtIHgwICsgMTtcbiAgICBjb25zdCBib3hIID0geTEgLSB5MCArIDE7XG4gICAgaWYgKGJveFcgPCAxMiB8fCBib3hIIDwgMTApIHJldHVybiBmYWxzZTtcblxuICAgIGNvbnN0IHN1cmZZID0gbmV3IEZsb2F0MzJBcnJheShib3hXKTtcbiAgICBjb25zdCBvcmlnWSA9IG5ldyBJbnQzMkFycmF5KGJveFcpO1xuICAgIGNvbnN0IGhhc1N1cmYgPSBuZXcgVWludDhBcnJheShib3hXKTtcbiAgICBjb25zdCBsb2NrZWQgPSBuZXcgVWludDhBcnJheShib3hXKTtcbiAgICBjb25zdCBtYXhEZWx0YSA9IG5ldyBGbG9hdDMyQXJyYXkoYm94Vyk7XG5cbiAgICBjb25zdCBwcm9iZVkgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLnJvdW5kKGZvb3RZIC0gNCksIDAsIEJFRFJPQ0tfWSAtIDEpO1xuICAgIGNvbnN0IGNsaW1iTWluWSA9IE1hdGgubWF4KDAsIE1hdGguZmxvb3IoZm9vdFkgLSBtYXhDbGltYlVwKSk7XG4gICAgY29uc3QgZHJvcE1heFkgPSBNYXRoLm1pbihCRURST0NLX1kgLSAxLCBNYXRoLmNlaWwoZm9vdFkgKyBtYXhEcm9wRG93bikpO1xuXG4gICAgZm9yIChsZXQgbHggPSAwOyBseCA8IGJveFc7IGx4KyspIHtcbiAgICAgIGNvbnN0IGd4ID0geDAgKyBseDtcbiAgICAgIGlmIChseCA8IDQgfHwgbHggPj0gYm94VyAtIDQpIHtcbiAgICAgICAgbG9ja2VkW2x4XSA9IDE7XG4gICAgICB9XG5cbiAgICAgIGxldCBjb2xZOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgICAgIGlmICh0aGlzLm1hc2tbcHJvYmVZICogV09STERfVyArIGd4XSA9PT0gMCkge1xuICAgICAgICBmb3IgKGxldCB5ID0gcHJvYmVZOyB5IDw9IGRyb3BNYXhZOyB5KyspIHtcbiAgICAgICAgICBpZiAodGhpcy5tYXNrW3kgKiBXT1JMRF9XICsgZ3hdICE9PSAwKSB7XG4gICAgICAgICAgICBjb2xZID0geTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZm9yIChsZXQgeSA9IHByb2JlWTsgeSA+PSBjbGltYk1pblk7IHktLSkge1xuICAgICAgICAgIGlmICh0aGlzLm1hc2tbeSAqIFdPUkxEX1cgKyBneF0gPT09IDApIHtcbiAgICAgICAgICAgIGNvbFkgPSB5ICsgMTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoY29sWSA9PT0gbnVsbCB8fCBjb2xZIDw9IHkwICsgMiB8fCBjb2xZID49IHkxIC0gMikge1xuICAgICAgICBsb2NrZWRbbHhdID0gMTtcbiAgICAgICAgc3VyZllbbHhdID0gZm9vdFk7XG4gICAgICAgIG9yaWdZW2x4XSA9IE1hdGgucm91bmQoZm9vdFkpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgbWF0ID0gdGhpcy5tYXNrW2NvbFkgKiBXT1JMRF9XICsgZ3hdO1xuICAgICAgaWYgKG1hdCAhPT0gMSkge1xuICAgICAgICBsb2NrZWRbbHhdID0gMTtcbiAgICAgICAgc3VyZllbbHhdID0gY29sWTtcbiAgICAgICAgb3JpZ1lbbHhdID0gY29sWTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIC8vIFZlcmlmeSB0YW5rIGh1bGwgaGVhZHJvb20gYWJvdmUgc3VyZmFjZSBzbyB3ZSBuZXZlciBzbW9vdGggaW50byBsb3cgdHVubmVsIGNlaWxpbmdzIG9yIHRoaWNrIG92ZXJoYW5nc1xuICAgICAgbGV0IGJsb2NrZWRDZWlsaW5nID0gZmFsc2U7XG4gICAgICBsZXQgc29saWRSdW4gPSAwO1xuICAgICAgY29uc3QgaGVhZFRvcCA9IE1hdGgubWF4KDAsIGNvbFkgLSA0MCk7XG4gICAgICBmb3IgKGxldCB5ID0gY29sWSAtIDE7IHkgPj0gaGVhZFRvcDsgeS0tKSB7XG4gICAgICAgIGNvbnN0IG0gPSB0aGlzLm1hc2tbeSAqIFdPUkxEX1cgKyBneF07XG4gICAgICAgIGlmIChtID09PSAzIHx8IG0gPT09IDQpIHtcbiAgICAgICAgICBibG9ja2VkQ2VpbGluZyA9IHRydWU7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKG0gIT09IDApIHtcbiAgICAgICAgICBzb2xpZFJ1bisrO1xuICAgICAgICAgIGlmIChzb2xpZFJ1biA+PSA5KSB7XG4gICAgICAgICAgICBibG9ja2VkQ2VpbGluZyA9IHRydWU7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc29saWRSdW4gPSAwO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChibG9ja2VkQ2VpbGluZykge1xuICAgICAgICBsb2NrZWRbbHhdID0gMTtcbiAgICAgICAgc3VyZllbbHhdID0gY29sWTtcbiAgICAgICAgb3JpZ1lbbHhdID0gY29sWTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIGhhc1N1cmZbbHhdID0gMTtcbiAgICAgIHN1cmZZW2x4XSA9IGNvbFk7XG4gICAgICBvcmlnWVtseF0gPSBjb2xZO1xuXG4gICAgICBpZiAobW92ZURpciAhPT0gMCkge1xuICAgICAgICBjb25zdCBkID0gKGd4IC0gY2VudGVyWCkgKiBtb3ZlRGlyO1xuICAgICAgICBpZiAoZCA+PSA2ICYmIGQgPD0gaGFsZlNwYW4gKyAzMikge1xuICAgICAgICAgIG1heERlbHRhW2x4XSA9IDI4O1xuICAgICAgICB9IGVsc2UgaWYgKGQgPiAtMTIgJiYgZCA8IDYpIHtcbiAgICAgICAgICBtYXhEZWx0YVtseF0gPSBQaGFzZXIuTWF0aC5MaW5lYXIoMywgMjgsIChkICsgMTIpIC8gMTgpO1xuICAgICAgICB9IGVsc2UgaWYgKGQgPiBoYWxmU3BhbiArIDMyKSB7XG4gICAgICAgICAgY29uc3QgdCA9IFBoYXNlci5NYXRoLkNsYW1wKDEgLSAoZCAtIChoYWxmU3BhbiArIDMyKSkgLyAxMiwgMCwgMSk7XG4gICAgICAgICAgbWF4RGVsdGFbbHhdID0gTWF0aC5tYXgoMiwgMjggKiB0KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBtYXhEZWx0YVtseF0gPSAzO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBtYXhEZWx0YVtseF0gPSA2O1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIExvY2sgYnVmZmVyIGNvbHVtbnMgYWRqYWNlbnQgdG8gd2FsbHMsIGJhcnJpZXJzLCBhcm1vcmVkIGJsb2Nrcywgb3Igc2hlZXIgY2xpZmYgZHJvcHNcbiAgICBmb3IgKGxldCBseCA9IDA7IGx4IDwgYm94VzsgbHgrKykge1xuICAgICAgaWYgKCFoYXNTdXJmW2x4XSkge1xuICAgICAgICBmb3IgKGxldCBveCA9IE1hdGgubWF4KDAsIGx4IC0gMik7IG94IDw9IE1hdGgubWluKGJveFcgLSAxLCBseCArIDIpOyBveCsrKSB7XG4gICAgICAgICAgbG9ja2VkW294XSA9IDE7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgZm9yIChsZXQgbHggPSAxOyBseCA8IGJveFc7IGx4KyspIHtcbiAgICAgIGlmIChoYXNTdXJmW2x4XSAmJiBoYXNTdXJmW2x4IC0gMV0gJiYgTWF0aC5hYnMob3JpZ1lbbHhdIC0gb3JpZ1lbbHggLSAxXSkgPiA1OCkge1xuICAgICAgICBsb2NrZWRbbHhdID0gMTtcbiAgICAgICAgbG9ja2VkW2x4IC0gMV0gPSAxO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFjdGl2ZSBsZWFkaW5nLWVkZ2Ugc2xvcGUgcmVsYXhhdGlvbiArIHNtb290aGluZ1xuICAgIGNvbnN0IE1BWF9TTE9QRSA9IDAuNjQ7IC8vIH4zMi42IGRlZyBjbGltYmFibGUgcmFtcFxuICAgIGNvbnN0IHNtb290aEJ1ZiA9IG5ldyBGbG9hdDMyQXJyYXkoc3VyZlkpO1xuXG4gICAgZm9yIChsZXQgaXRlciA9IDA7IGl0ZXIgPCAyODsgaXRlcisrKSB7XG4gICAgICBmb3IgKGxldCBseCA9IDQ7IGx4IDwgYm94VyAtIDU7IGx4KyspIHtcbiAgICAgICAgaWYgKGxvY2tlZFtseF0gfHwgbG9ja2VkW2x4ICsgMV0pIGNvbnRpbnVlO1xuICAgICAgICBpZiAobW92ZURpciAhPT0gMCkge1xuICAgICAgICAgIGNvbnN0IGQwID0gKHgwICsgbHggLSBjZW50ZXJYKSAqIG1vdmVEaXI7XG4gICAgICAgICAgaWYgKGQwIDwgLTEwKSBjb250aW51ZTsgLy8gRm9jdXMgc2xvcGUgcmVsYXhhdGlvbiBzdGFydGluZyB1bmRlci9hdCB0aGUgbGVhZGluZyB0cmVhZCBlZGdlXG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgZGlmZiA9IHN1cmZZW2x4ICsgMV0gLSBzdXJmWVtseF07XG4gICAgICAgIGlmIChNYXRoLmFicyhkaWZmKSA+IE1BWF9TTE9QRSkge1xuICAgICAgICAgIGNvbnN0IHN0ZXAgPSAoTWF0aC5hYnMoZGlmZikgLSBNQVhfU0xPUEUpICogMC40MjtcbiAgICAgICAgICBpZiAoZGlmZiA+IDApIHtcbiAgICAgICAgICAgIHN1cmZZW2x4XSArPSBzdGVwO1xuICAgICAgICAgICAgc3VyZllbbHggKyAxXSAtPSBzdGVwO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBzdXJmWVtseF0gLT0gc3RlcDtcbiAgICAgICAgICAgIHN1cmZZW2x4ICsgMV0gKz0gc3RlcDtcbiAgICAgICAgICB9XG4gICAgICAgICAgc3VyZllbbHhdID0gUGhhc2VyLk1hdGguQ2xhbXAoc3VyZllbbHhdLCBvcmlnWVtseF0gLSBtYXhEZWx0YVtseF0sIG9yaWdZW2x4XSArIG1heERlbHRhW2x4XSk7XG4gICAgICAgICAgc3VyZllbbHggKyAxXSA9IFBoYXNlci5NYXRoLkNsYW1wKFxuICAgICAgICAgICAgc3VyZllbbHggKyAxXSxcbiAgICAgICAgICAgIG9yaWdZW2x4ICsgMV0gLSBtYXhEZWx0YVtseCArIDFdLFxuICAgICAgICAgICAgb3JpZ1lbbHggKyAxXSArIG1heERlbHRhW2x4ICsgMV0sXG4gICAgICAgICAgKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoaXRlciAlIDcgPT09IDYpIHtcbiAgICAgICAgZm9yIChsZXQgbHggPSA0OyBseCA8IGJveFcgLSA0OyBseCsrKSB7XG4gICAgICAgICAgaWYgKGxvY2tlZFtseF0gfHwgbG9ja2VkW2x4IC0gMV0gfHwgbG9ja2VkW2x4ICsgMV0pIHtcbiAgICAgICAgICAgIHNtb290aEJ1ZltseF0gPSBzdXJmWVtseF07XG4gICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICB9XG4gICAgICAgICAgY29uc3QgYXZnID0gc3VyZllbbHggLSAxXSAqIDAuMjUgKyBzdXJmWVtseF0gKiAwLjUgKyBzdXJmWVtseCArIDFdICogMC4yNTtcbiAgICAgICAgICBzbW9vdGhCdWZbbHhdID0gUGhhc2VyLk1hdGguQ2xhbXAoYXZnLCBvcmlnWVtseF0gLSBtYXhEZWx0YVtseF0sIG9yaWdZW2x4XSArIG1heERlbHRhW2x4XSk7XG4gICAgICAgIH1cbiAgICAgICAgc3VyZlkuc2V0KHNtb290aEJ1Zik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChsZXQgcGFzcyA9IDA7IHBhc3MgPCAzOyBwYXNzKyspIHtcbiAgICAgIGZvciAobGV0IGx4ID0gNDsgbHggPCBib3hXIC0gNDsgbHgrKykge1xuICAgICAgICBpZiAobG9ja2VkW2x4XSB8fCBsb2NrZWRbbHggLSAxXSB8fCBsb2NrZWRbbHggKyAxXSkge1xuICAgICAgICAgIHNtb290aEJ1ZltseF0gPSBzdXJmWVtseF07XG4gICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXZnID0gc3VyZllbbHggLSAxXSAqIDAuMjUgKyBzdXJmWVtseF0gKiAwLjUgKyBzdXJmWVtseCArIDFdICogMC4yNTtcbiAgICAgICAgc21vb3RoQnVmW2x4XSA9IFBoYXNlci5NYXRoLkNsYW1wKGF2Zywgb3JpZ1lbbHhdIC0gbWF4RGVsdGFbbHhdLCBvcmlnWVtseF0gKyBtYXhEZWx0YVtseF0pO1xuICAgICAgfVxuICAgICAgc3VyZlkuc2V0KHNtb290aEJ1Zik7XG4gICAgfVxuXG4gICAgY29uc3QgY29sQ2hhbmdlZCA9IG5ldyBVaW50OEFycmF5KGJveFcpO1xuICAgIGNvbnN0IGNvbE1pblkgPSBuZXcgSW50MzJBcnJheShib3hXKTtcbiAgICBjb25zdCBjb2xNYXhZID0gbmV3IEludDMyQXJyYXkoYm94Vyk7XG4gICAgY29sTWluWS5maWxsKHkxKTtcbiAgICBjb2xNYXhZLmZpbGwoeTApO1xuICAgIGxldCBhbnlDaGFuZ2VkID0gZmFsc2U7XG5cbiAgICBmb3IgKGxldCBseCA9IDQ7IGx4IDwgYm94VyAtIDQ7IGx4KyspIHtcbiAgICAgIGlmIChsb2NrZWRbbHhdIHx8ICFoYXNTdXJmW2x4XSkgY29udGludWU7XG4gICAgICBjb25zdCBneCA9IHgwICsgbHg7XG4gICAgICBjb25zdCBvbGRTID0gb3JpZ1lbbHhdO1xuICAgICAgY29uc3QgbmV3UyA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgucm91bmQoc3VyZllbbHhdKSwgeTAgKyAyLCB5MSAtIDIpO1xuXG4gICAgICAvLyBSZW1vdmUgaXNvbGF0ZWQgdGhpbiBmbG9hdGluZyBkaXJ0IHNwZWNrcyBkaXJlY3RseSBhYm92ZSB0aGUgdHJlYWQgcGF0aFxuICAgICAgZm9yIChsZXQgZ3kgPSBNYXRoLm1heCh5MCArIDIsIG5ld1MgLSAxNik7IGd5IDwgbmV3UzsgZ3krKykge1xuICAgICAgICBpZiAodGhpcy5tYXNrW2d5ICogV09STERfVyArIGd4XSA9PT0gMSkge1xuICAgICAgICAgIGNvbnN0IGFib3ZlQ2xlYXIgPSBneSAtIDUgPCAwIHx8IHRoaXMubWFza1soZ3kgLSA1KSAqIFdPUkxEX1cgKyBneF0gPT09IDA7XG4gICAgICAgICAgaWYgKGFib3ZlQ2xlYXIpIHtcbiAgICAgICAgICAgIHRoaXMubWFza1tneSAqIFdPUkxEX1cgKyBneF0gPSAwO1xuICAgICAgICAgICAgY29sQ2hhbmdlZFtseF0gPSAxO1xuICAgICAgICAgICAgY29sTWluWVtseF0gPSBNYXRoLm1pbihjb2xNaW5ZW2x4XSwgZ3kpO1xuICAgICAgICAgICAgY29sTWF4WVtseF0gPSBNYXRoLm1heChjb2xNYXhZW2x4XSwgZ3kgKyAxMCk7XG4gICAgICAgICAgICBhbnlDaGFuZ2VkID0gdHJ1ZTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKG5ld1MgPiBvbGRTKSB7XG4gICAgICAgIGZvciAobGV0IGd5ID0gb2xkUzsgZ3kgPCBuZXdTOyBneSsrKSB7XG4gICAgICAgICAgaWYgKHRoaXMubWFza1tneSAqIFdPUkxEX1cgKyBneF0gPT09IDEpIHtcbiAgICAgICAgICAgIHRoaXMubWFza1tneSAqIFdPUkxEX1cgKyBneF0gPSAwO1xuICAgICAgICAgICAgY29sQ2hhbmdlZFtseF0gPSAxO1xuICAgICAgICAgICAgYW55Q2hhbmdlZCA9IHRydWU7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGlmIChjb2xDaGFuZ2VkW2x4XSkge1xuICAgICAgICAgIGNvbE1pbllbbHhdID0gTWF0aC5taW4oY29sTWluWVtseF0sIG9sZFMpO1xuICAgICAgICAgIGNvbE1heFlbbHhdID0gTWF0aC5tYXgoY29sTWF4WVtseF0sIG5ld1MgKyAxMik7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAobmV3UyA8IG9sZFMpIHtcbiAgICAgICAgZm9yIChsZXQgZ3kgPSBuZXdTOyBneSA8IG9sZFM7IGd5KyspIHtcbiAgICAgICAgICBpZiAodGhpcy5tYXNrW2d5ICogV09STERfVyArIGd4XSA9PT0gMCkge1xuICAgICAgICAgICAgdGhpcy5tYXNrW2d5ICogV09STERfVyArIGd4XSA9IDE7XG4gICAgICAgICAgICBjb2xDaGFuZ2VkW2x4XSA9IDE7XG4gICAgICAgICAgICBhbnlDaGFuZ2VkID0gdHJ1ZTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGNvbENoYW5nZWRbbHhdKSB7XG4gICAgICAgICAgY29sTWluWVtseF0gPSBNYXRoLm1pbihjb2xNaW5ZW2x4XSwgbmV3Uyk7XG4gICAgICAgICAgY29sTWF4WVtseF0gPSBNYXRoLm1heChjb2xNYXhZW2x4XSwgb2xkUyArIDEyKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBDb2xsYXBzZSB0aW55IDwxMHB4IGFpciBwb2NrZXRzIGRpcmVjdGx5IGJlbmVhdGggYSBuZXdseSBzbW9vdGhlZCBzdXJmYWNlXG4gICAgICBpZiAoY29sQ2hhbmdlZFtseF0pIHtcbiAgICAgICAgbGV0IHBvY2tldEVuZCA9IG5ld1MgKyAxO1xuICAgICAgICB3aGlsZSAoXG4gICAgICAgICAgcG9ja2V0RW5kIDw9IE1hdGgubWluKHkxIC0gMSwgbmV3UyArIDEwKSAmJlxuICAgICAgICAgIHRoaXMubWFza1twb2NrZXRFbmQgKiBXT1JMRF9XICsgZ3hdID09PSAwXG4gICAgICAgICkge1xuICAgICAgICAgIHBvY2tldEVuZCsrO1xuICAgICAgICB9XG4gICAgICAgIGlmIChwb2NrZXRFbmQgPiBuZXdTICsgMSAmJiBwb2NrZXRFbmQgPD0gbmV3UyArIDEwICYmIHRoaXMubWFza1twb2NrZXRFbmQgKiBXT1JMRF9XICsgZ3hdICE9PSAwKSB7XG4gICAgICAgICAgZm9yIChsZXQgZ3kgPSBuZXdTICsgMTsgZ3kgPCBwb2NrZXRFbmQ7IGd5KyspIHtcbiAgICAgICAgICAgIHRoaXMubWFza1tneSAqIFdPUkxEX1cgKyBneF0gPSAxO1xuICAgICAgICAgIH1cbiAgICAgICAgICBjb2xNYXhZW2x4XSA9IE1hdGgubWF4KGNvbE1heFlbbHhdLCBwb2NrZXRFbmQgKyA0KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIGlmICghYW55Q2hhbmdlZCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgLy8gRXhwYW5kIGNvbHVtbiByZWZyZXNoIG1hc2sgc2xpZ2h0bHkgc28gb3V0bGluZXMgJiB0b3AtZWRnZSBoaWdobGlnaHRzIGJsZW5kIGNsZWFubHlcbiAgICBjb25zdCByZWZyZXNoQ29sID0gbmV3IFVpbnQ4QXJyYXkoYm94Vyk7XG4gICAgY29uc3QgcmVmcmVzaE1pblkgPSBuZXcgSW50MzJBcnJheShib3hXKTtcbiAgICBjb25zdCByZWZyZXNoTWF4WSA9IG5ldyBJbnQzMkFycmF5KGJveFcpO1xuICAgIHJlZnJlc2hNaW5ZLmZpbGwoeTEpO1xuICAgIHJlZnJlc2hNYXhZLmZpbGwoeTApO1xuICAgIGZvciAobGV0IGx4ID0gMDsgbHggPCBib3hXOyBseCsrKSB7XG4gICAgICBpZiAoIWNvbENoYW5nZWRbbHhdKSBjb250aW51ZTtcbiAgICAgIGZvciAobGV0IG94ID0gTWF0aC5tYXgoMCwgbHggLSA0KTsgb3ggPD0gTWF0aC5taW4oYm94VyAtIDEsIGx4ICsgNCk7IG94KyspIHtcbiAgICAgICAgcmVmcmVzaENvbFtveF0gPSAxO1xuICAgICAgICByZWZyZXNoTWluWVtveF0gPSBNYXRoLm1pbihyZWZyZXNoTWluWVtveF0sIGNvbE1pbllbbHhdKTtcbiAgICAgICAgcmVmcmVzaE1heFlbb3hdID0gTWF0aC5tYXgocmVmcmVzaE1heFlbb3hdLCBjb2xNYXhZW2x4XSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgY3R4ID0gdGhpcy5jYW52YXNUZXguZ2V0Q29udGV4dCgpO1xuICAgIGNvbnN0IGltZyA9IGN0eC5nZXRJbWFnZURhdGEoeDAsIHkwLCBib3hXLCBib3hIKTtcbiAgICBjb25zdCBkYXRhID0gaW1nLmRhdGE7XG5cbiAgICBjb25zdCBNQVhfQ0hBTUZFUiA9IDI0O1xuICAgIGNvbnN0IGFpckRpc3QgPSBuZXcgVWludDhBcnJheShib3hXICogYm94SCk7XG4gICAgYWlyRGlzdC5maWxsKE1BWF9DSEFNRkVSKTtcblxuICAgIGZvciAobGV0IGx5ID0gMDsgbHkgPCBib3hIOyBseSsrKSB7XG4gICAgICBjb25zdCBneSA9IHkwICsgbHk7XG4gICAgICBjb25zdCByb3dNYXNrID0gZ3kgKiBXT1JMRF9XICsgeDA7XG4gICAgICBjb25zdCByb3dMb2NhbCA9IGx5ICogYm94VztcbiAgICAgIGZvciAobGV0IGx4ID0gMDsgbHggPCBib3hXOyBseCsrKSB7XG4gICAgICAgIGlmICh0aGlzLm1hc2tbcm93TWFzayArIGx4XSA9PT0gMCkge1xuICAgICAgICAgIGFpckRpc3Rbcm93TG9jYWwgKyBseF0gPSAwO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMucHJvcGFnYXRlQ2hhbWZlckRpc3QoYWlyRGlzdCwgYm94VywgYm94SCk7XG5cbiAgICBmb3IgKGxldCBseSA9IDA7IGx5IDwgYm94SDsgbHkrKykge1xuICAgICAgY29uc3QgZ3kgPSB5MCArIGx5O1xuICAgICAgY29uc3Qgcm93TWFzayA9IGd5ICogV09STERfVyArIHgwO1xuICAgICAgY29uc3Qgcm93TG9jYWwgPSBseSAqIGJveFc7XG4gICAgICBmb3IgKGxldCBseCA9IDA7IGx4IDwgYm94VzsgbHgrKykge1xuICAgICAgICBjb25zdCBpZHggPSByb3dMb2NhbCArIGx4O1xuICAgICAgICBjb25zdCBwID0gaWR4ICogNDtcbiAgICAgICAgY29uc3QgbWF0ID0gdGhpcy5tYXNrW3Jvd01hc2sgKyBseF07XG4gICAgICAgIGlmIChtYXQgPT09IDApIHtcbiAgICAgICAgICBkYXRhW3AgKyAzXSA9IDA7XG4gICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKG1hdCAhPT0gMSkgY29udGludWU7XG5cbiAgICAgICAgY29uc3QgYWQgPSBhaXJEaXN0W2lkeF07XG4gICAgICAgIGNvbnN0IHdhc1RyYW5zcGFyZW50ID0gZGF0YVtwICsgM10gPT09IDA7XG4gICAgICAgIGNvbnN0IGluQmFuZCA9IHJlZnJlc2hDb2xbbHhdICYmIChhZCA8PSAxMCB8fCAoZ3kgPj0gcmVmcmVzaE1pbllbbHhdICYmIGd5IDw9IHJlZnJlc2hNYXhZW2x4XSkpO1xuICAgICAgICBpZiAod2FzVHJhbnNwYXJlbnQgfHwgaW5CYW5kKSB7XG4gICAgICAgICAgY29uc3QgZ3ggPSB4MCArIGx4O1xuICAgICAgICAgIGNvbnN0IFt1ciwgdWcsIHViXSA9IHRoaXMuc2FtcGxlVW5kZXJncm91bmRSZ2IoZ3gsIGd5KTtcbiAgICAgICAgICBkYXRhW3BdID0gdXI7XG4gICAgICAgICAgZGF0YVtwICsgMV0gPSB1ZztcbiAgICAgICAgICBkYXRhW3AgKyAyXSA9IHViO1xuICAgICAgICAgIGRhdGFbcCArIDNdID0gMjU1O1xuXG4gICAgICAgICAgaWYgKGFkIDw9IDIpIHtcbiAgICAgICAgICAgIGRhdGFbcF0gPSBNYXRoLnJvdW5kKGRhdGFbcF0gKiAwLjE2ICsgMjcgKiAwLjg0KTtcbiAgICAgICAgICAgIGRhdGFbcCArIDFdID0gTWF0aC5yb3VuZChkYXRhW3AgKyAxXSAqIDAuMTYgKyAxOCAqIDAuODQpO1xuICAgICAgICAgICAgZGF0YVtwICsgMl0gPSBNYXRoLnJvdW5kKGRhdGFbcCArIDJdICogMC4xNiArIDEzICogMC44NCk7XG4gICAgICAgICAgfSBlbHNlIGlmIChhZCA8PSA2ICYmIHRoaXMuaXNUb3BGYWNpbmdTdXJmYWNlKGd4LCBneSkpIHtcbiAgICAgICAgICAgIGRhdGFbcF0gPSBNYXRoLnJvdW5kKGRhdGFbcF0gKiAwLjI1ICsgMjI2ICogMC43NSk7XG4gICAgICAgICAgICBkYXRhW3AgKyAxXSA9IE1hdGgucm91bmQoZGF0YVtwICsgMV0gKiAwLjI1ICsgMTY0ICogMC43NSk7XG4gICAgICAgICAgICBkYXRhW3AgKyAyXSA9IE1hdGgucm91bmQoZGF0YVtwICsgMl0gKiAwLjI1ICsgOTIgKiAwLjc1KTtcbiAgICAgICAgICB9IGVsc2UgaWYgKGFkIDw9IDEwKSB7XG4gICAgICAgICAgICAvLyBTdWJ0bGUgd2FybSBjcnVzdCB0cmFuc2l0aW9uIGJlbG93IHRoZSB0b3AgaGlnaGxpZ2h0XG4gICAgICAgICAgICBkYXRhW3BdID0gTWF0aC5yb3VuZChkYXRhW3BdICogMC43NiArIDE0OCAqIDAuMjQpO1xuICAgICAgICAgICAgZGF0YVtwICsgMV0gPSBNYXRoLnJvdW5kKGRhdGFbcCArIDFdICogMC43NiArIDgyICogMC4yNCk7XG4gICAgICAgICAgICBkYXRhW3AgKyAyXSA9IE1hdGgucm91bmQoZGF0YVtwICsgMl0gKiAwLjc2ICsgMzggKiAwLjI0KTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBjdHgucHV0SW1hZ2VEYXRhKGltZywgeDAsIHkwKTtcbiAgICB0aGlzLmNhbnZhc1RleC5yZWZyZXNoKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwcml2YXRlIHNhbXBsZVVuZGVyZ3JvdW5kUmdiKGd4OiBudW1iZXIsIGd5OiBudW1iZXIpOiBbbnVtYmVyLCBudW1iZXIsIG51bWJlcl0ge1xuICAgIGlmICh0aGlzLnVuZGVyZ3JvdW5kUGl4ZWxzICYmIGd4ID49IDAgJiYgZ3ggPCBXT1JMRF9XICYmIGd5ID49IDAgJiYgZ3kgPCBXT1JMRF9IKSB7XG4gICAgICBjb25zdCBwID0gKGd5ICogV09STERfVyArIGd4KSAqIDQ7XG4gICAgICByZXR1cm4gW3RoaXMudW5kZXJncm91bmRQaXhlbHNbcF0sIHRoaXMudW5kZXJncm91bmRQaXhlbHNbcCArIDFdLCB0aGlzLnVuZGVyZ3JvdW5kUGl4ZWxzW3AgKyAyXV07XG4gICAgfVxuICAgIGxldCByID0gNTg7XG4gICAgbGV0IGcgPSA0MTtcbiAgICBsZXQgYiA9IDMxO1xuICAgIGlmICh0aGlzLnRpbGVQaXhlbHMgJiYgdGhpcy50aWxlVyA+IDAgJiYgdGhpcy50aWxlSCA+IDApIHtcbiAgICAgIGNvbnN0IHR4ID0gKChneCAlIHRoaXMudGlsZVcpICsgdGhpcy50aWxlVykgJSB0aGlzLnRpbGVXO1xuICAgICAgY29uc3QgdHkgPSAoKGd5ICUgdGhpcy50aWxlSCkgKyB0aGlzLnRpbGVIKSAlIHRoaXMudGlsZUg7XG4gICAgICBjb25zdCB0cCA9ICh0eSAqIHRoaXMudGlsZVcgKyB0eCkgKiA0O1xuICAgICAgciA9IHRoaXMudGlsZVBpeGVsc1t0cF07XG4gICAgICBnID0gdGhpcy50aWxlUGl4ZWxzW3RwICsgMV07XG4gICAgICBiID0gdGhpcy50aWxlUGl4ZWxzW3RwICsgMl07XG4gICAgfVxuICAgIGNvbnN0IGRlcHRoVCA9IFBoYXNlci5NYXRoLkNsYW1wKChneSAtIDU2MCkgLyBNYXRoLm1heCgxLCBCRURST0NLX1kgLSA1NjApLCAwLCAxKTtcbiAgICBjb25zdCBzaGFkZSA9IDEgLSBkZXB0aFQgKiAwLjU4O1xuICAgIHJldHVybiBbTWF0aC5yb3VuZChyICogc2hhZGUpLCBNYXRoLnJvdW5kKGcgKiBzaGFkZSksIE1hdGgucm91bmQoYiAqIHNoYWRlKV07XG4gIH1cblxuICBwcml2YXRlIGlzVG9wRmFjaW5nU3VyZmFjZShneDogbnVtYmVyLCBneTogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgZm9yIChsZXQgZHkgPSAxOyBkeSA8PSA0OyBkeSsrKSB7XG4gICAgICBjb25zdCBzeSA9IGd5IC0gZHk7XG4gICAgICBpZiAoc3kgPCAwKSByZXR1cm4gdHJ1ZTtcbiAgICAgIGlmICh0aGlzLm1hc2tbc3kgKiBXT1JMRF9XICsgZ3hdID09PSAwKSByZXR1cm4gdHJ1ZTtcbiAgICB9XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSBwcm9wYWdhdGVDaGFtZmVyRGlzdChkaXN0QXJyOiBVaW50OEFycmF5LCBib3hXOiBudW1iZXIsIGJveEg6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGx5ID0gMDsgbHkgPCBib3hIOyBseSsrKSB7XG4gICAgICBjb25zdCByb3cgPSBseSAqIGJveFc7XG4gICAgICBmb3IgKGxldCBseCA9IDA7IGx4IDwgYm94VzsgbHgrKykge1xuICAgICAgICBjb25zdCBpZHggPSByb3cgKyBseDtcbiAgICAgICAgbGV0IGQgPSBkaXN0QXJyW2lkeF07XG4gICAgICAgIGlmIChkID09PSAwKSBjb250aW51ZTtcbiAgICAgICAgaWYgKGx4ID4gMCkgZCA9IE1hdGgubWluKGQsIGRpc3RBcnJbaWR4IC0gMV0gKyAyKTtcbiAgICAgICAgaWYgKGx5ID4gMCkge1xuICAgICAgICAgIGQgPSBNYXRoLm1pbihkLCBkaXN0QXJyW2lkeCAtIGJveFddICsgMik7XG4gICAgICAgICAgaWYgKGx4ID4gMCkgZCA9IE1hdGgubWluKGQsIGRpc3RBcnJbaWR4IC0gYm94VyAtIDFdICsgMyk7XG4gICAgICAgICAgaWYgKGx4IDwgYm94VyAtIDEpIGQgPSBNYXRoLm1pbihkLCBkaXN0QXJyW2lkeCAtIGJveFcgKyAxXSArIDMpO1xuICAgICAgICB9XG4gICAgICAgIGRpc3RBcnJbaWR4XSA9IGQ7XG4gICAgICB9XG4gICAgfVxuICAgIGZvciAobGV0IGx5ID0gYm94SCAtIDE7IGx5ID49IDA7IGx5LS0pIHtcbiAgICAgIGNvbnN0IHJvdyA9IGx5ICogYm94VztcbiAgICAgIGZvciAobGV0IGx4ID0gYm94VyAtIDE7IGx4ID49IDA7IGx4LS0pIHtcbiAgICAgICAgY29uc3QgaWR4ID0gcm93ICsgbHg7XG4gICAgICAgIGxldCBkID0gZGlzdEFycltpZHhdO1xuICAgICAgICBpZiAoZCA9PT0gMCkgY29udGludWU7XG4gICAgICAgIGlmIChseCA8IGJveFcgLSAxKSBkID0gTWF0aC5taW4oZCwgZGlzdEFycltpZHggKyAxXSArIDIpO1xuICAgICAgICBpZiAobHkgPCBib3hIIC0gMSkge1xuICAgICAgICAgIGQgPSBNYXRoLm1pbihkLCBkaXN0QXJyW2lkeCArIGJveFddICsgMik7XG4gICAgICAgICAgaWYgKGx4ID4gMCkgZCA9IE1hdGgubWluKGQsIGRpc3RBcnJbaWR4ICsgYm94VyAtIDFdICsgMyk7XG4gICAgICAgICAgaWYgKGx4IDwgYm94VyAtIDEpIGQgPSBNYXRoLm1pbihkLCBkaXN0QXJyW2lkeCArIGJveFcgKyAxXSArIDMpO1xuICAgICAgICB9XG4gICAgICAgIGRpc3RBcnJbaWR4XSA9IGQ7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgLyoqXG4gICAqIENhcnZlcyBhIG5hcnJvdyBoaWdoLXZlbG9jaXR5IEFQIGJvcmUgdHVubmVsIHNlZ21lbnQgdGhyb3VnaCBkZXN0cnVjdGlibGUgdGVycmFpbi9iYXJyaWVyL2FybW9yLlxuICAgKi9cbiAgcHVibGljIGNhcnZlQm9yZVNlZ21lbnQoXG4gICAgeDA6IG51bWJlcixcbiAgICB5MDogbnVtYmVyLFxuICAgIHgxOiBudW1iZXIsXG4gICAgeTE6IG51bWJlcixcbiAgICByYWRpdXM6IG51bWJlcixcbiAgICByZWZyZXNoQ2FudmFzID0gdHJ1ZSxcbiAgKTogeyBjYXJ2ZWRDb3VudDogbnVtYmVyOyBoaXRCYXJyaWVyOiBib29sZWFuOyBoaXRBcm1vcmVkOiBib29sZWFuIH0ge1xuICAgIGNvbnN0IG1pblggPSBNYXRoLm1heCgwLCBNYXRoLmZsb29yKE1hdGgubWluKHgwLCB4MSkgLSByYWRpdXMgLSAzKSk7XG4gICAgY29uc3QgbWF4WCA9IE1hdGgubWluKFdPUkxEX1cgLSAxLCBNYXRoLmNlaWwoTWF0aC5tYXgoeDAsIHgxKSArIHJhZGl1cyArIDMpKTtcbiAgICBjb25zdCBtaW5ZID0gTWF0aC5tYXgoMCwgTWF0aC5mbG9vcihNYXRoLm1pbih5MCwgeTEpIC0gcmFkaXVzIC0gMykpO1xuICAgIGNvbnN0IG1heFkgPSBNYXRoLm1pbihCRURST0NLX1kgLSAxLCBNYXRoLmNlaWwoTWF0aC5tYXgoeTAsIHkxKSArIHJhZGl1cyArIDMpKTtcblxuICAgIGNvbnN0IHNlZ0R4ID0geDEgLSB4MDtcbiAgICBjb25zdCBzZWdEeSA9IHkxIC0geTA7XG4gICAgY29uc3Qgc2VnTGVuU3EgPSBNYXRoLm1heCgwLjAwMDEsIHNlZ0R4ICogc2VnRHggKyBzZWdEeSAqIHNlZ0R5KTtcbiAgICBjb25zdCByU3EgPSByYWRpdXMgKiByYWRpdXM7XG5cbiAgICBsZXQgY2FydmVkQ291bnQgPSAwO1xuICAgIGxldCBoaXRCYXJyaWVyID0gZmFsc2U7XG4gICAgbGV0IGhpdEFybW9yZWQgPSBmYWxzZTtcblxuICAgIGZvciAobGV0IHkgPSBtaW5ZOyB5IDw9IG1heFk7IHkrKykge1xuICAgICAgZm9yIChsZXQgeCA9IG1pblg7IHggPD0gbWF4WDsgeCsrKSB7XG4gICAgICAgIGNvbnN0IGlkeCA9IHkgKiBXT1JMRF9XICsgeDtcbiAgICAgICAgY29uc3QgbWF0ID0gdGhpcy5tYXNrW2lkeF07XG4gICAgICAgIGlmIChtYXQgPT09IDAgfHwgbWF0ID09PSAyKSBjb250aW51ZTtcblxuICAgICAgICBjb25zdCB0ID0gUGhhc2VyLk1hdGguQ2xhbXAoKCh4IC0geDApICogc2VnRHggKyAoeSAtIHkwKSAqIHNlZ0R5KSAvIHNlZ0xlblNxLCAwLCAxKTtcbiAgICAgICAgY29uc3QgY3ggPSB4MCArIHNlZ0R4ICogdDtcbiAgICAgICAgY29uc3QgY3kgPSB5MCArIHNlZ0R5ICogdDtcbiAgICAgICAgY29uc3QgZHggPSB4IC0gY3g7XG4gICAgICAgIGNvbnN0IGR5ID0geSAtIGN5O1xuICAgICAgICBpZiAoZHggKiBkeCArIGR5ICogZHkgPD0gclNxKSB7XG4gICAgICAgICAgaWYgKG1hdCA9PT0gMykgaGl0QmFycmllciA9IHRydWU7XG4gICAgICAgICAgaWYgKG1hdCA9PT0gNCkgaGl0QXJtb3JlZCA9IHRydWU7XG4gICAgICAgICAgdGhpcy5tYXNrW2lkeF0gPSAwO1xuICAgICAgICAgIGNhcnZlZENvdW50Kys7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoY2FydmVkQ291bnQgPiAwKSB7XG4gICAgICBjb25zdCBjdHggPSB0aGlzLmNhbnZhc1RleC5nZXRDb250ZXh0KCk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LnJlY3QoMCwgMCwgV09STERfVywgQkVEUk9DS19ZKTtcbiAgICAgIGN0eC5jbGlwKCk7XG5cbiAgICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICAgIGN0eC5saW5lSm9pbiA9ICdyb3VuZCc7XG5cbiAgICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnc291cmNlLWF0b3AnO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTgsIDEyLCA5LCAwLjcyKSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gKHJhZGl1cyArIDYpICogMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeDAsIHkwKTtcbiAgICAgIGN0eC5saW5lVG8oeDEsIHkxKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNzIsIDE5NiwgMjQwLCAwLjQ1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gKHJhZGl1cyArIDIuNSkgKiAyO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4MCwgeTApO1xuICAgICAgY3R4LmxpbmVUbyh4MSwgeTEpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ2Rlc3RpbmF0aW9uLW91dCc7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzAwMDAwMCc7XG4gICAgICBjdHgubGluZVdpZHRoID0gcmFkaXVzICogMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeDAsIHkwKTtcbiAgICAgIGN0eC5saW5lVG8oeDEsIHkxKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIGlmIChyZWZyZXNoQ2FudmFzKSB7XG4gICAgICAgIHRoaXMuY2FudmFzVGV4LnJlZnJlc2goKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4geyBjYXJ2ZWRDb3VudCwgaGl0QmFycmllciwgaGl0QXJtb3JlZCB9O1xuICB9XG5cbiAgLyoqXG4gICAqIFNhbXBsZXMgZ3JvdW5kIHN1cHBvcnQgYmVuZWF0aCBhIHdpZGUgcmVjdGFuZ3VsYXIgY29udGFpbmVyL3N1cHBvcnQgdXNpbmcgbWVkaWFuIG9mIDMgcHJvYmVzXG4gICAqIHNvIGJsYXN0aW5nIG91dCBtb3N0IG9mIHRoZSBncm91bmQgdW5kZXIgaXQgY2F1c2VzIGl0IHRvIGRyb3AgaW50byB0aGUgY3JhdGVyLlxuICAgKi9cbiAgcHVibGljIHF1ZXJ5Q29udGFpbmVyR3JvdW5kU3VwcG9ydChcbiAgICBjZW50ZXJYOiBudW1iZXIsXG4gICAgZm9vdFk6IG51bWJlcixcbiAgICB3aWR0aDogbnVtYmVyLFxuICApOiB7IHN1cHBvcnRlZDogYm9vbGVhbjsgZ3JvdW5kWTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IHhMID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5yb3VuZChjZW50ZXJYIC0gd2lkdGggKiAwLjM0KSwgMCwgV09STERfVyAtIDEpO1xuICAgIGNvbnN0IHhNID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5yb3VuZChjZW50ZXJYKSwgMCwgV09STERfVyAtIDEpO1xuICAgIGNvbnN0IHhSID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5yb3VuZChjZW50ZXJYICsgd2lkdGggKiAwLjM0KSwgMCwgV09STERfVyAtIDEpO1xuXG4gICAgY29uc3QgeUwgPSB0aGlzLnNhbXBsZVdhbGthYmxlQ29sdW1uKHhMLCBmb290WSwgNikgPz8gdGhpcy5maW5kU3VyZmFjZUJlbG93KHhMLCBmb290WSk7XG4gICAgY29uc3QgeU0gPSB0aGlzLnNhbXBsZVdhbGthYmxlQ29sdW1uKHhNLCBmb290WSwgNikgPz8gdGhpcy5maW5kU3VyZmFjZUJlbG93KHhNLCBmb290WSk7XG4gICAgY29uc3QgeVIgPSB0aGlzLnNhbXBsZVdhbGthYmxlQ29sdW1uKHhSLCBmb290WSwgNikgPz8gdGhpcy5maW5kU3VyZmFjZUJlbG93KHhSLCBmb290WSk7XG5cbiAgICBjb25zdCBzb3J0ZWQgPSBbeUwsIHlNLCB5Ul0uc29ydCgoYSwgYikgPT4gYSAtIGIpO1xuICAgIGNvbnN0IGdyb3VuZFkgPSBzb3J0ZWRbMV07IC8vIG1lZGlhbiBwcm9iZVxuICAgIHJldHVybiB7XG4gICAgICBzdXBwb3J0ZWQ6IGdyb3VuZFkgPD0gZm9vdFkgKyAzLjUsXG4gICAgICBncm91bmRZLFxuICAgIH07XG4gIH1cblxuICAvKipcbiAgICogRXZhbHVhdGVzIGNhbmRpZGF0ZSBmaXJpbmcgYXJjcyBmcm9tIChzaG9vdGVyWCwgc2hvb3RlclkpIHRvICh0YXJnZXRYLCB0YXJnZXRZKVxuICAgKiBhY2NvdW50aW5nIGZvciB3ZWFwb24gYmFsbGlzdGljcywgd2luZCwgdGVycmFpbiwgY2VudGVyIGJhcnJpZXIgc2VnbWVudHMsIGFybW9yZWQgYmxvY2tzLCBiYXJyZWxzLCBjb250YWluZXJzLCBhbmQgc3VwcG9ydHMuXG4gICAqL1xuICBwdWJsaWMgZXZhbHVhdGVBaVNob3QoXG4gICAgc2hvb3Rlclg6IG51bWJlcixcbiAgICBzaG9vdGVyWTogbnVtYmVyLFxuICAgIHRhcmdldFg6IG51bWJlcixcbiAgICB0YXJnZXRZOiBudW1iZXIsXG4gICAgYmFycmVsczogQmFycmVsT2JzdGFjbGVbXSxcbiAgICBjb250YWluZXJzOiBDb250YWluZXJCbG9ja1tdLFxuICAgIGFzc3VtZWRXaW5kQWNjZWw6IG51bWJlcixcbiAgICBjYW5kaWRhdGVBbmdsZXM6IG51bWJlcltdLFxuICAgIGF2b2lkT2JzdGFjbGVzOiBib29sZWFuLFxuICAgIHNoZWxsVHlwZTogU2hlbGxUeXBlID0gJ2hlJyxcbiAgICBzdXBwb3J0czogU3VwcG9ydEJsb2NrW10gPSBbXSxcbiAgICBhcm1vcmVkQmxvY2tzOiBBcm1vcmVkQmxvY2tFbnRpdHlbXSA9IFtdLFxuICAgIGJhcnJpZXJTZWdtZW50czogQmFycmllclNlZ21lbnRbXSA9IFtdLFxuICApOiB7XG4gICAgYW5nbGVEZWc6IG51bWJlcjtcbiAgICBwb3dlcjAxOiBudW1iZXI7XG4gICAgYmVzdFNjb3JlOiBudW1iZXI7XG4gICAgYmxvY2tlZDogYm9vbGVhbjtcbiAgICBwaWVyY2VkQmFycmllcjogYm9vbGVhbjtcbiAgICBwaWVyY2VkQXJtb3I6IGJvb2xlYW47XG4gICAgY29udGFpbmVyc0hpdDogbnVtYmVyO1xuICAgIHN1cHBvcnRzSGl0OiBudW1iZXI7XG4gICAgYmFycmVsc0hpdDogbnVtYmVyO1xuICAgIGltcGFjdERpc3Q6IG51bWJlcjtcbiAgfSB7XG4gICAgY29uc3Qgd2VhcG9uID0gV0VBUE9OU1tzaGVsbFR5cGVdO1xuICAgIGNvbnN0IGdFZmYgPSBHUkFWSVRZICogd2VhcG9uLmdyYXZpdHlTY2FsZTtcbiAgICBjb25zdCB3RWZmID0gYXNzdW1lZFdpbmRBY2NlbCAqIHdlYXBvbi53aW5kRmFjdG9yO1xuICAgIGNvbnN0IG1pblYgPSBNSU5fTEFVTkNIX1NQRUVEICogd2VhcG9uLnNwZWVkTXVsdGlwbGllcjtcbiAgICBjb25zdCBtYXhWID0gTUFYX0xBVU5DSF9TUEVFRCAqIHdlYXBvbi5zcGVlZE11bHRpcGxpZXI7XG5cbiAgICBjb25zdCBkeCA9IHRhcmdldFggLSBzaG9vdGVyWDtcbiAgICBjb25zdCBhYnNEeCA9IE1hdGguYWJzKGR4KTtcbiAgICBjb25zdCBkaXIgPSBkeCA+PSAwID8gMSA6IC0xO1xuICAgIGNvbnN0IG11enpsZURpc3QgPSA1ODtcblxuICAgIGxldCBiZXN0QW5nbGUgPSA1MjtcbiAgICBsZXQgYmVzdFBvd2VyID0gMC42ODtcbiAgICBsZXQgYmVzdFNjb3JlID0gSW5maW5pdHk7XG4gICAgbGV0IGJlc3RCbG9ja2VkID0gdHJ1ZTtcbiAgICBsZXQgYmVzdFBpZXJjZWRCYXJyaWVyID0gZmFsc2U7XG4gICAgbGV0IGJlc3RQaWVyY2VkQXJtb3IgPSBmYWxzZTtcbiAgICBsZXQgYmVzdENvbnRhaW5lcnNIaXQgPSAwO1xuICAgIGxldCBiZXN0U3VwcG9ydHNIaXQgPSAwO1xuICAgIGxldCBiZXN0QmFycmVsc0hpdCA9IDA7XG4gICAgbGV0IGJlc3RJbXBhY3REaXN0ID0gOTk5OTtcblxuICAgIGZvciAoY29uc3QgZGVnIG9mIGNhbmRpZGF0ZUFuZ2xlcykge1xuICAgICAgY29uc3QgcmFkID0gUGhhc2VyLk1hdGguRGVnVG9SYWQoZGVnKTtcbiAgICAgIGNvbnN0IHN0YXJ0WCA9IHNob290ZXJYICsgZGlyICogTWF0aC5jb3MocmFkKSAqIG11enpsZURpc3Q7XG4gICAgICBjb25zdCBzdGFydFkgPSBzaG9vdGVyWSAtIDI2IC0gTWF0aC5zaW4ocmFkKSAqIG11enpsZURpc3Q7XG5cbiAgICAgIGNvbnN0IHJlbFggPSBkaXIgKiAodGFyZ2V0WCAtIHN0YXJ0WCk7XG4gICAgICBjb25zdCByZWxZID0gdGFyZ2V0WSAtIDE4IC0gc3RhcnRZO1xuICAgICAgaWYgKHJlbFggPD0gMTIpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCB0YW5UID0gTWF0aC50YW4ocmFkKTtcbiAgICAgIGNvbnN0IHdBbG9uZyA9IGRpciAqIHdFZmY7XG4gICAgICBjb25zdCBkZW5vbVQgPSAwLjUgKiAoZ0VmZiArIHdBbG9uZyAqIHRhblQpO1xuICAgICAgY29uc3QgbnVtVCA9IHJlbFggKiB0YW5UICsgcmVsWTtcbiAgICAgIGlmIChkZW5vbVQgPD0gOCB8fCBudW1UIDw9IDgpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCB0RXN0ID0gTWF0aC5zcXJ0KG51bVQgLyBkZW5vbVQpO1xuICAgICAgY29uc3QgY29zVCA9IE1hdGguY29zKHJhZCk7XG4gICAgICBjb25zdCB2ID0gKHJlbFggLSAwLjUgKiB3QWxvbmcgKiB0RXN0ICogdEVzdCkgLyAoY29zVCAqIHRFc3QpO1xuXG4gICAgICBpZiAoIU51bWJlci5pc0Zpbml0ZSh2KSB8fCB2IDwgbWluViB8fCB2ID4gbWF4VikgY29udGludWU7XG5cbiAgICAgIGxldCBzeCA9IHN0YXJ0WDtcbiAgICAgIGxldCBzeSA9IHN0YXJ0WTtcbiAgICAgIGxldCB2eCA9IGRpciAqIHYgKiBNYXRoLmNvcyhyYWQpO1xuICAgICAgbGV0IHZ5ID0gLXYgKiBNYXRoLnNpbihyYWQpO1xuICAgICAgY29uc3Qgc3RlcER0ID0gMC4wMTY7XG4gICAgICBjb25zdCBzdWJTdGVwcyA9IDM7XG4gICAgICBjb25zdCBzdWJEdCA9IHN0ZXBEdCAvIHN1YlN0ZXBzO1xuXG4gICAgICBsZXQgaGl0RGlzdCA9IDk5OTk7XG4gICAgICBsZXQgaW1wYWN0RGlzdCA9IDk5OTk7XG4gICAgICBsZXQgYmxvY2tlZEVhcmx5ID0gZmFsc2U7XG4gICAgICBsZXQgcGllcmNlZEJhcnJpZXIgPSBmYWxzZTtcbiAgICAgIGxldCBwaWVyY2VkQXJtb3IgPSBmYWxzZTtcbiAgICAgIGxldCBjb250YWluZXJzSGl0ID0gMDtcbiAgICAgIGxldCBzdXBwb3J0c0hpdCA9IDA7XG4gICAgICBsZXQgYmFycmVsc0hpdCA9IDA7XG4gICAgICBsZXQgcGVuTGVmdCA9IHdlYXBvbi5wZW5ldHJhdGlvbkJ1ZGdldDtcbiAgICAgIGNvbnN0IHBpZXJjZWRDID0gbmV3IFNldDxudW1iZXI+KCk7XG4gICAgICBjb25zdCBwaWVyY2VkUyA9IG5ldyBTZXQ8bnVtYmVyPigpO1xuICAgICAgY29uc3QgcGllcmNlZEEgPSBuZXcgU2V0PG51bWJlcj4oKTtcbiAgICAgIGNvbnN0IHBpZXJjZWRCID0gbmV3IFNldDxudW1iZXI+KCk7XG5cbiAgICAgIGxldCBkaWRTcGxpdCA9IGZhbHNlO1xuXG4gICAgICBmb3IgKGxldCB0ID0gMDsgdCA8IDYuNTsgdCArPSBzdGVwRHQpIHtcbiAgICAgICAgaWYgKHNoZWxsVHlwZSA9PT0gJ3NjYXR0ZXInICYmICFkaWRTcGxpdCAmJiAoKHQgPj0gMC4yNCAmJiB2eSA+PSAzNSkgfHwgdCA+PSAwLjYyKSkge1xuICAgICAgICAgIGRpZFNwbGl0ID0gdHJ1ZTtcbiAgICAgICAgICAvLyBTaW11bGF0ZSA1IHNjYXR0ZXIgYm9tYmxldHMgZnJvbSBzcGxpdCBwb2ludFxuICAgICAgICAgIGNvbnN0IGJhc2VBbmcgPSBNYXRoLmF0YW4yKHZ5LCB2eCk7XG4gICAgICAgICAgY29uc3QgYmFzZVNwZCA9IE1hdGguaHlwb3QodngsIHZ5KTtcbiAgICAgICAgICBsZXQgbWluQm9tYkRpc3QgPSA5OTk5O1xuICAgICAgICAgIGxldCBib21iU3BsYXNoSGl0cyA9IDA7XG4gICAgICAgICAgY29uc3QgaGl0Q29udGFpbmVySWRzID0gbmV3IFNldDxudW1iZXI+KCk7XG4gICAgICAgICAgY29uc3QgaGl0U3VwcG9ydElkcyA9IG5ldyBTZXQ8bnVtYmVyPigpO1xuXG4gICAgICAgICAgZm9yIChsZXQgYklkeCA9IC0yOyBiSWR4IDw9IDI7IGJJZHgrKykge1xuICAgICAgICAgICAgY29uc3QgYkFuZyA9IGJhc2VBbmcgKyBiSWR4ICogMC4xMDU7XG4gICAgICAgICAgICBjb25zdCBiU3BkID0gYmFzZVNwZCAqICgwLjkyICsgKDIgLSBNYXRoLmFicyhiSWR4KSkgKiAwLjA0KTtcbiAgICAgICAgICAgIGxldCBieCA9IHN4O1xuICAgICAgICAgICAgbGV0IGJ5ID0gc3k7XG4gICAgICAgICAgICBsZXQgYnZ4ID0gTWF0aC5jb3MoYkFuZykgKiBiU3BkO1xuICAgICAgICAgICAgbGV0IGJ2eSA9IE1hdGguc2luKGJBbmcpICogYlNwZDtcbiAgICAgICAgICAgIGxldCBiQ2xvc2VzdCA9IDk5OTk7XG5cbiAgICAgICAgICAgIGZvciAobGV0IGJ0ID0gMDsgYnQgPCAzLjU7IGJ0ICs9IDAuMDI1KSB7XG4gICAgICAgICAgICAgIGJ2eCArPSB3RWZmICogMC4wMjU7XG4gICAgICAgICAgICAgIGJ2eSArPSBnRWZmICogMC4wMjU7XG4gICAgICAgICAgICAgIGJ4ICs9IGJ2eCAqIDAuMDI1O1xuICAgICAgICAgICAgICBieSArPSBidnkgKiAwLjAyNTtcblxuICAgICAgICAgICAgICBjb25zdCBkID0gTWF0aC5oeXBvdChieCAtIHRhcmdldFgsIGJ5IC0gKHRhcmdldFkgLSAyMCkpO1xuICAgICAgICAgICAgICBpZiAoZCA8IGJDbG9zZXN0KSBiQ2xvc2VzdCA9IGQ7XG5cbiAgICAgICAgICAgICAgaWYgKGJ4IDwgMCB8fCBieCA+IFdPUkxEX1cgfHwgYnkgPiBXT1JMRF9IKSBicmVhaztcbiAgICAgICAgICAgICAgbGV0IHN0b3BwZWQgPSBmYWxzZTtcbiAgICAgICAgICAgICAgZm9yIChjb25zdCBjIG9mIGNvbnRhaW5lcnMpIHtcbiAgICAgICAgICAgICAgICBpZiAoYy5ocCA8PSAwKSBjb250aW51ZTtcbiAgICAgICAgICAgICAgICBpZiAoTWF0aC5hYnMoYnggLSBjLngpIDw9IGMud2lkdGggKiAwLjUgJiYgYnkgPj0gYy55IC0gYy5oZWlnaHQgJiYgYnkgPD0gYy55KSB7XG4gICAgICAgICAgICAgICAgICBoaXRDb250YWluZXJJZHMuYWRkKGMuaWQpO1xuICAgICAgICAgICAgICAgICAgc3RvcHBlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgaWYgKCFzdG9wcGVkKSB7XG4gICAgICAgICAgICAgICAgZm9yIChjb25zdCBzdXAgb2Ygc3VwcG9ydHMpIHtcbiAgICAgICAgICAgICAgICAgIGlmIChzdXAuaHAgPD0gMCkgY29udGludWU7XG4gICAgICAgICAgICAgICAgICBpZiAoTWF0aC5hYnMoYnggLSBzdXAueCkgPD0gc3VwLndpZHRoICogMC41ICYmIGJ5ID49IHN1cC55IC0gc3VwLmhlaWdodCAmJiBieSA8PSBzdXAueSkge1xuICAgICAgICAgICAgICAgICAgICBoaXRTdXBwb3J0SWRzLmFkZChzdXAuaWQpO1xuICAgICAgICAgICAgICAgICAgICBzdG9wcGVkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgIGlmICghc3RvcHBlZCkge1xuICAgICAgICAgICAgICAgIGZvciAoY29uc3QgYWIgb2YgYXJtb3JlZEJsb2Nrcykge1xuICAgICAgICAgICAgICAgICAgaWYgKGFiLmhwIDw9IDApIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgICAgaWYgKE1hdGguYWJzKGJ4IC0gYWIueCkgPD0gYWIud2lkdGggKiAwLjUgJiYgYnkgPj0gYWIueSAtIGFiLmhlaWdodCAmJiBieSA8PSBhYi55KSB7XG4gICAgICAgICAgICAgICAgICAgIHN0b3BwZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgaWYgKCFzdG9wcGVkKSB7XG4gICAgICAgICAgICAgICAgZm9yIChjb25zdCBzZWcgb2YgYmFycmllclNlZ21lbnRzKSB7XG4gICAgICAgICAgICAgICAgICBpZiAoc2VnLmhwIDw9IDApIGNvbnRpbnVlO1xuICAgICAgICAgICAgICAgICAgaWYgKE1hdGguYWJzKGJ4IC0gc2VnLngpIDw9IHNlZy53aWR0aCAqIDAuNSAmJiBieSA+PSBzZWcueSAtIHNlZy5oZWlnaHQgJiYgYnkgPD0gc2VnLnkpIHtcbiAgICAgICAgICAgICAgICAgICAgc3RvcHBlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICBpZiAoIXN0b3BwZWQgJiYgYnkgPj0gMCAmJiB0aGlzLmlzU29saWQoYngsIGJ5KSkge1xuICAgICAgICAgICAgICAgIHN0b3BwZWQgPSB0cnVlO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgIGlmIChzdG9wcGVkKSB7XG4gICAgICAgICAgICAgICAgaWYgKE1hdGguaHlwb3QoYnggLSB0YXJnZXRYLCBieSAtICh0YXJnZXRZIC0gMjApKSA8PSA0OCkge1xuICAgICAgICAgICAgICAgICAgYm9tYlNwbGFzaEhpdHMrKztcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChiQ2xvc2VzdCA8IG1pbkJvbWJEaXN0KSBtaW5Cb21iRGlzdCA9IGJDbG9zZXN0O1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGhpdERpc3QgPSBtaW5Cb21iRGlzdDtcbiAgICAgICAgICBpbXBhY3REaXN0ID0gbWluQm9tYkRpc3Q7XG4gICAgICAgICAgY29udGFpbmVyc0hpdCA9IGhpdENvbnRhaW5lcklkcy5zaXplO1xuICAgICAgICAgIHN1cHBvcnRzSGl0ID0gaGl0U3VwcG9ydElkcy5zaXplO1xuICAgICAgICAgIGlmIChib21iU3BsYXNoSGl0cyA9PT0gMCAmJiBtaW5Cb21iRGlzdCA+IDc1KSB7XG4gICAgICAgICAgICBibG9ja2VkRWFybHkgPSB0cnVlO1xuICAgICAgICAgIH1cbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuXG4gICAgICAgIGxldCB0ZXJtaW5hdGVkID0gZmFsc2U7XG4gICAgICAgIGZvciAobGV0IHMgPSAwOyBzIDwgc3ViU3RlcHM7IHMrKykge1xuICAgICAgICAgIGNvbnN0IHByZXZYID0gc3g7XG4gICAgICAgICAgY29uc3QgcHJldlkgPSBzeTtcbiAgICAgICAgICB2eCArPSB3RWZmICogc3ViRHQ7XG4gICAgICAgICAgdnkgKz0gZ0VmZiAqIHN1YkR0O1xuICAgICAgICAgIHN4ICs9IHZ4ICogc3ViRHQ7XG4gICAgICAgICAgc3kgKz0gdnkgKiBzdWJEdDtcblxuICAgICAgICAgIGNvbnN0IGRpc3RUb1RhcmdldCA9IE1hdGguaHlwb3Qoc3ggLSB0YXJnZXRYLCBzeSAtICh0YXJnZXRZIC0gMjApKTtcbiAgICAgICAgICBpZiAoZGlzdFRvVGFyZ2V0IDwgaGl0RGlzdCkgaGl0RGlzdCA9IGRpc3RUb1RhcmdldDtcblxuICAgICAgICAgIGlmIChhdm9pZE9ic3RhY2xlcykge1xuICAgICAgICAgICAgZm9yIChjb25zdCBiIG9mIGJhcnJlbHMpIHtcbiAgICAgICAgICAgICAgaWYgKFxuICAgICAgICAgICAgICAgIE1hdGguYWJzKHN4IC0gYi54KSA8IGIud2lkdGggKiAwLjUyICYmXG4gICAgICAgICAgICAgICAgTWF0aC5hYnMoc3kgLSAoYi55IC0gYi5oZWlnaHQgKiAwLjUpKSA8IGIuaGVpZ2h0ICogMC41MlxuICAgICAgICAgICAgICApIHtcbiAgICAgICAgICAgICAgICBiYXJyZWxzSGl0Kys7XG4gICAgICAgICAgICAgICAgaW1wYWN0RGlzdCA9IGRpc3RUb1RhcmdldDtcbiAgICAgICAgICAgICAgICBpZiAoc2hlbGxUeXBlICE9PSAnYWNpZCcgfHwgZGlzdFRvVGFyZ2V0ID4gd2VhcG9uLnNwbGFzaE1heFJhbmdlKSB7XG4gICAgICAgICAgICAgICAgICBibG9ja2VkRWFybHkgPSB0cnVlO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB0ZXJtaW5hdGVkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKHRlcm1pbmF0ZWQpIGJyZWFrO1xuXG4gICAgICAgICAgICBmb3IgKGNvbnN0IGMgb2YgY29udGFpbmVycykge1xuICAgICAgICAgICAgICBpZiAoYy5ocCA8PSAwKSBjb250aW51ZTtcbiAgICAgICAgICAgICAgaWYgKFxuICAgICAgICAgICAgICAgIE1hdGguYWJzKHN4IC0gYy54KSA8PSBjLndpZHRoICogMC41ICYmXG4gICAgICAgICAgICAgICAgc3kgPj0gYy55IC0gYy5oZWlnaHQgJiZcbiAgICAgICAgICAgICAgICBzeSA8PSBjLnlcbiAgICAgICAgICAgICAgKSB7XG4gICAgICAgICAgICAgICAgaWYgKHNoZWxsVHlwZSA9PT0gJ2FwJyAmJiBwZW5MZWZ0ID4gMCkge1xuICAgICAgICAgICAgICAgICAgaWYgKCFwaWVyY2VkQy5oYXMoYy5pZCkpIHtcbiAgICAgICAgICAgICAgICAgICAgcGllcmNlZEMuYWRkKGMuaWQpO1xuICAgICAgICAgICAgICAgICAgICBjb250YWluZXJzSGl0Kys7XG4gICAgICAgICAgICAgICAgICAgIHBlbkxlZnQgLT0gNDA7XG4gICAgICAgICAgICAgICAgICAgIHZ4ICo9IDAuODg7XG4gICAgICAgICAgICAgICAgICAgIHZ5ICo9IDAuODg7XG4gICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICBpZiAocGVuTGVmdCA8PSAwKSB7XG4gICAgICAgICAgICAgICAgICAgIGltcGFjdERpc3QgPSBkaXN0VG9UYXJnZXQ7XG4gICAgICAgICAgICAgICAgICAgIGJsb2NrZWRFYXJseSA9IHRydWU7XG4gICAgICAgICAgICAgICAgICAgIHRlcm1pbmF0ZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgY29udGFpbmVyc0hpdCsrO1xuICAgICAgICAgICAgICAgICAgaW1wYWN0RGlzdCA9IGRpc3RUb1RhcmdldDtcbiAgICAgICAgICAgICAgICAgIGlmIChzaGVsbFR5cGUgIT09ICdhY2lkJyB8fCBkaXN0VG9UYXJnZXQgPiB3ZWFwb24uc3BsYXNoTWF4UmFuZ2UgKiAwLjkpIHtcbiAgICAgICAgICAgICAgICAgICAgYmxvY2tlZEVhcmx5ID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgIHRlcm1pbmF0ZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAodGVybWluYXRlZCkgYnJlYWs7XG5cbiAgICAgICAgICAgIGZvciAoY29uc3Qgc3VwIG9mIHN1cHBvcnRzKSB7XG4gICAgICAgICAgICAgIGlmIChzdXAuaHAgPD0gMCkgY29udGludWU7XG4gICAgICAgICAgICAgIGlmIChcbiAgICAgICAgICAgICAgICBNYXRoLmFicyhzeCAtIHN1cC54KSA8PSBzdXAud2lkdGggKiAwLjUgJiZcbiAgICAgICAgICAgICAgICBzeSA+PSBzdXAueSAtIHN1cC5oZWlnaHQgJiZcbiAgICAgICAgICAgICAgICBzeSA8PSBzdXAueVxuICAgICAgICAgICAgICApIHtcbiAgICAgICAgICAgICAgICBpZiAoc2hlbGxUeXBlID09PSAnYXAnICYmIHBlbkxlZnQgPiAwKSB7XG4gICAgICAgICAgICAgICAgICBpZiAoIXBpZXJjZWRTLmhhcyhzdXAuaWQpKSB7XG4gICAgICAgICAgICAgICAgICAgIHBpZXJjZWRTLmFkZChzdXAuaWQpO1xuICAgICAgICAgICAgICAgICAgICBzdXBwb3J0c0hpdCsrO1xuICAgICAgICAgICAgICAgICAgICBwZW5MZWZ0IC09IDI4O1xuICAgICAgICAgICAgICAgICAgICB2eCAqPSAwLjkyO1xuICAgICAgICAgICAgICAgICAgICB2eSAqPSAwLjkyO1xuICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgaWYgKHBlbkxlZnQgPD0gMCkge1xuICAgICAgICAgICAgICAgICAgICBpbXBhY3REaXN0ID0gZGlzdFRvVGFyZ2V0O1xuICAgICAgICAgICAgICAgICAgICBibG9ja2VkRWFybHkgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgICB0ZXJtaW5hdGVkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgIHN1cHBvcnRzSGl0Kys7XG4gICAgICAgICAgICAgICAgICBpbXBhY3REaXN0ID0gZGlzdFRvVGFyZ2V0O1xuICAgICAgICAgICAgICAgICAgaWYgKHNoZWxsVHlwZSAhPT0gJ2FjaWQnIHx8IGRpc3RUb1RhcmdldCA+IHdlYXBvbi5zcGxhc2hNYXhSYW5nZSAqIDAuOSkge1xuICAgICAgICAgICAgICAgICAgICBibG9ja2VkRWFybHkgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgdGVybWluYXRlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmICh0ZXJtaW5hdGVkKSBicmVhaztcblxuICAgICAgICAgICAgZm9yIChjb25zdCBhYiBvZiBhcm1vcmVkQmxvY2tzKSB7XG4gICAgICAgICAgICAgIGlmIChhYi5ocCA8PSAwKSBjb250aW51ZTtcbiAgICAgICAgICAgICAgaWYgKFxuICAgICAgICAgICAgICAgIE1hdGguYWJzKHN4IC0gYWIueCkgPD0gYWIud2lkdGggKiAwLjUgJiZcbiAgICAgICAgICAgICAgICBzeSA+PSBhYi55IC0gYWIuaGVpZ2h0ICYmXG4gICAgICAgICAgICAgICAgc3kgPD0gYWIueVxuICAgICAgICAgICAgICApIHtcbiAgICAgICAgICAgICAgICBpZiAoc2hlbGxUeXBlID09PSAnYXAnICYmIHBlbkxlZnQgPiAwKSB7XG4gICAgICAgICAgICAgICAgICBwaWVyY2VkQXJtb3IgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgaWYgKCFwaWVyY2VkQS5oYXMoYWIuaWQpKSB7XG4gICAgICAgICAgICAgICAgICAgIHBpZXJjZWRBLmFkZChhYi5pZCk7XG4gICAgICAgICAgICAgICAgICAgIHBlbkxlZnQgLT0gTWF0aC5taW4oODIsIE1hdGgubWF4KDM2LCBhYi53aWR0aCAqIDEuMDUpKTtcbiAgICAgICAgICAgICAgICAgICAgdnggKj0gMC45O1xuICAgICAgICAgICAgICAgICAgICB2eSAqPSAwLjk7XG4gICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICBpZiAocGVuTGVmdCA8PSAwKSB7XG4gICAgICAgICAgICAgICAgICAgIGltcGFjdERpc3QgPSBkaXN0VG9UYXJnZXQ7XG4gICAgICAgICAgICAgICAgICAgIGlmIChkaXN0VG9UYXJnZXQgPiA3MikgYmxvY2tlZEVhcmx5ID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICAgICAgdGVybWluYXRlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICBpbXBhY3REaXN0ID0gZGlzdFRvVGFyZ2V0O1xuICAgICAgICAgICAgICAgICAgY29uc3QgY2xlYXJUaHJlc2ggPSBzaGVsbFR5cGUgPT09ICdhY2lkJyA/IHdlYXBvbi5zcGxhc2hNYXhSYW5nZSAqIDAuOSA6IDcyO1xuICAgICAgICAgICAgICAgICAgaWYgKGRpc3RUb1RhcmdldCA+IGNsZWFyVGhyZXNoKSBibG9ja2VkRWFybHkgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgdGVybWluYXRlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmICh0ZXJtaW5hdGVkKSBicmVhaztcblxuICAgICAgICAgICAgZm9yIChjb25zdCBzZWcgb2YgYmFycmllclNlZ21lbnRzKSB7XG4gICAgICAgICAgICAgIGlmIChzZWcuaHAgPD0gMCkgY29udGludWU7XG4gICAgICAgICAgICAgIGlmIChcbiAgICAgICAgICAgICAgICBNYXRoLmFicyhzeCAtIHNlZy54KSA8PSBzZWcud2lkdGggKiAwLjUgJiZcbiAgICAgICAgICAgICAgICBzeSA+PSBzZWcueSAtIHNlZy5oZWlnaHQgJiZcbiAgICAgICAgICAgICAgICBzeSA8PSBzZWcueVxuICAgICAgICAgICAgICApIHtcbiAgICAgICAgICAgICAgICBpZiAoc2hlbGxUeXBlID09PSAnYXAnICYmIHBlbkxlZnQgPiAwKSB7XG4gICAgICAgICAgICAgICAgICBwaWVyY2VkQmFycmllciA9IHRydWU7XG4gICAgICAgICAgICAgICAgICBpZiAoIXBpZXJjZWRCLmhhcyhzZWcuaWQpKSB7XG4gICAgICAgICAgICAgICAgICAgIHBpZXJjZWRCLmFkZChzZWcuaWQpO1xuICAgICAgICAgICAgICAgICAgICBwZW5MZWZ0IC09IE1hdGgubWluKDk1LCBzZWcud2lkdGggKiAwLjg1KTtcbiAgICAgICAgICAgICAgICAgICAgdnggKj0gMC45O1xuICAgICAgICAgICAgICAgICAgICB2eSAqPSAwLjk7XG4gICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICBpZiAocGVuTGVmdCA8PSAwKSB7XG4gICAgICAgICAgICAgICAgICAgIGltcGFjdERpc3QgPSBkaXN0VG9UYXJnZXQ7XG4gICAgICAgICAgICAgICAgICAgIGlmIChkaXN0VG9UYXJnZXQgPiA3MikgYmxvY2tlZEVhcmx5ID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICAgICAgdGVybWluYXRlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICBpbXBhY3REaXN0ID0gZGlzdFRvVGFyZ2V0O1xuICAgICAgICAgICAgICAgICAgY29uc3QgY2xlYXJUaHJlc2ggPSBzaGVsbFR5cGUgPT09ICdhY2lkJyA/IHdlYXBvbi5zcGxhc2hNYXhSYW5nZSAqIDAuOSA6IDcyO1xuICAgICAgICAgICAgICAgICAgaWYgKGRpc3RUb1RhcmdldCA+IGNsZWFyVGhyZXNoKSBibG9ja2VkRWFybHkgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgdGVybWluYXRlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmICh0ZXJtaW5hdGVkKSBicmVhaztcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAodCA+IDAuMSAmJiBzeSA+PSAwKSB7XG4gICAgICAgICAgICBjb25zdCBtYXQgPSB0aGlzLmdldE1hdGVyaWFsQXQoc3gsIHN5KTtcbiAgICAgICAgICAgIGlmIChtYXQgIT09IDApIHtcbiAgICAgICAgICAgICAgaWYgKHNoZWxsVHlwZSA9PT0gJ2FwJyAmJiBtYXQgIT09IDIgJiYgcGVuTGVmdCA+IDApIHtcbiAgICAgICAgICAgICAgICBpZiAobWF0ID09PSAzKSBwaWVyY2VkQmFycmllciA9IHRydWU7XG4gICAgICAgICAgICAgICAgaWYgKG1hdCA9PT0gNCkgcGllcmNlZEFybW9yID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICBjb25zdCBzdGVwRGlzdCA9IE1hdGguaHlwb3Qoc3ggLSBwcmV2WCwgc3kgLSBwcmV2WSk7XG4gICAgICAgICAgICAgICAgcGVuTGVmdCAtPSBzdGVwRGlzdCAqIChtYXQgPT09IDQgPyAxLjA1IDogbWF0ID09PSAzID8gMS4wIDogMC45NSk7XG4gICAgICAgICAgICAgICAgdnggKj0gMC45OTI7XG4gICAgICAgICAgICAgICAgdnkgKj0gMC45OTI7XG4gICAgICAgICAgICAgICAgaWYgKHBlbkxlZnQgPD0gMCkge1xuICAgICAgICAgICAgICAgICAgaW1wYWN0RGlzdCA9IGRpc3RUb1RhcmdldDtcbiAgICAgICAgICAgICAgICAgIGlmIChkaXN0VG9UYXJnZXQgPiA3MikgYmxvY2tlZEVhcmx5ID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICAgIHRlcm1pbmF0ZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIGltcGFjdERpc3QgPSBkaXN0VG9UYXJnZXQ7XG4gICAgICAgICAgICAgICAgY29uc3QgY2xlYXJUaHJlc2ggPSBzaGVsbFR5cGUgPT09ICdhY2lkJyA/IHdlYXBvbi5zcGxhc2hNYXhSYW5nZSAqIDAuOSA6IDcyO1xuICAgICAgICAgICAgICAgIGlmIChkaXN0VG9UYXJnZXQgPiBjbGVhclRocmVzaCkge1xuICAgICAgICAgICAgICAgICAgYmxvY2tlZEVhcmx5ID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgdGVybWluYXRlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgICAgaWYgKHN4IDwgMCB8fCBzeCA+IFdPUkxEX1cgfHwgc3kgPiBXT1JMRF9IKSB7XG4gICAgICAgICAgICB0ZXJtaW5hdGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAodGVybWluYXRlZCkgYnJlYWs7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHBlbmFsdHkgPSBibG9ja2VkRWFybHkgPyAzNjAgOiAwO1xuICAgICAgY29uc3QgcHJlZmVycmVkQW5nbGUgPSBzaGVsbFR5cGUgPT09ICdhcCcgPyAyMCA6IDUyO1xuICAgICAgY29uc3QgZWZmZWN0aXZlRGlzdCA9IHNoZWxsVHlwZSA9PT0gJ2FjaWQnID8gTWF0aC5taW4oaGl0RGlzdCwgaW1wYWN0RGlzdCkgOiBoaXREaXN0O1xuICAgICAgY29uc3Qgc2NvcmUgPSBlZmZlY3RpdmVEaXN0ICsgcGVuYWx0eSArIE1hdGguYWJzKGRlZyAtIHByZWZlcnJlZEFuZ2xlKSAqIDAuMTY7XG4gICAgICBpZiAoc2NvcmUgPCBiZXN0U2NvcmUpIHtcbiAgICAgICAgYmVzdFNjb3JlID0gc2NvcmU7XG4gICAgICAgIGJlc3RBbmdsZSA9IGRlZztcbiAgICAgICAgYmVzdFBvd2VyID0gUGhhc2VyLk1hdGguQ2xhbXAoKHYgLSBtaW5WKSAvIChtYXhWIC0gbWluViksIDAuMDgsIDEpO1xuICAgICAgICBiZXN0QmxvY2tlZCA9IGJsb2NrZWRFYXJseTtcbiAgICAgICAgYmVzdFBpZXJjZWRCYXJyaWVyID0gcGllcmNlZEJhcnJpZXI7XG4gICAgICAgIGJlc3RQaWVyY2VkQXJtb3IgPSBwaWVyY2VkQXJtb3I7XG4gICAgICAgIGJlc3RDb250YWluZXJzSGl0ID0gY29udGFpbmVyc0hpdDtcbiAgICAgICAgYmVzdFN1cHBvcnRzSGl0ID0gc3VwcG9ydHNIaXQ7XG4gICAgICAgIGJlc3RCYXJyZWxzSGl0ID0gYmFycmVsc0hpdDtcbiAgICAgICAgYmVzdEltcGFjdERpc3QgPSBpbXBhY3REaXN0O1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICghTnVtYmVyLmlzRmluaXRlKGJlc3RTY29yZSkpIHtcbiAgICAgIGNvbnN0IGFwcHJveFYgPSBNYXRoLnNxcnQoTWF0aC5tYXgoMTAwLCBhYnNEeCAqIGdFZmYpKTtcbiAgICAgIGJlc3RBbmdsZSA9IHNoZWxsVHlwZSA9PT0gJ2FwJyA/IDI4IDogNTY7XG4gICAgICBiZXN0UG93ZXIgPSBQaGFzZXIuTWF0aC5DbGFtcCgoYXBwcm94ViAtIG1pblYpIC8gKG1heFYgLSBtaW5WKSwgMC4yNSwgMC45NSk7XG4gICAgICBiZXN0U2NvcmUgPSA5MDA7XG4gICAgICBiZXN0QmxvY2tlZCA9IHRydWU7XG4gICAgfVxuXG4gICAgcmV0dXJuIHtcbiAgICAgIGFuZ2xlRGVnOiBiZXN0QW5nbGUsXG4gICAgICBwb3dlcjAxOiBiZXN0UG93ZXIsXG4gICAgICBiZXN0U2NvcmUsXG4gICAgICBibG9ja2VkOiBiZXN0QmxvY2tlZCxcbiAgICAgIHBpZXJjZWRCYXJyaWVyOiBiZXN0UGllcmNlZEJhcnJpZXIsXG4gICAgICBwaWVyY2VkQXJtb3I6IGJlc3RQaWVyY2VkQXJtb3IsXG4gICAgICBjb250YWluZXJzSGl0OiBiZXN0Q29udGFpbmVyc0hpdCxcbiAgICAgIHN1cHBvcnRzSGl0OiBiZXN0U3VwcG9ydHNIaXQsXG4gICAgICBiYXJyZWxzSGl0OiBiZXN0QmFycmVsc0hpdCxcbiAgICAgIGltcGFjdERpc3Q6IGJlc3RJbXBhY3REaXN0LFxuICAgIH07XG4gIH1cblxuICAvKipcbiAgICogU2VsZWN0cyB0aGUgc21hcnRlc3Qgd2VhcG9uICYgc2hvdCBwYXJhbWV0ZXJzIGZvciB0aGUgQUkgYmFzZWQgb24gYmF0dGxlZmllbGQgc3RhdGUuXG4gICAqL1xuICBwdWJsaWMgY2hvb3NlQWlXZWFwb25BbmRTaG90KFxuICAgIHNob290ZXJYOiBudW1iZXIsXG4gICAgc2hvb3Rlclk6IG51bWJlcixcbiAgICB0YXJnZXRYOiBudW1iZXIsXG4gICAgdGFyZ2V0WTogbnVtYmVyLFxuICAgIGJhcnJlbHM6IEJhcnJlbE9ic3RhY2xlW10sXG4gICAgY29udGFpbmVyczogQ29udGFpbmVyQmxvY2tbXSxcbiAgICB0dXJuTnVtYmVyOiBudW1iZXIsXG4gICAgZGlmZmljdWx0eTogQWlEaWZmaWN1bHR5LFxuICAgIHdpbmRBY2NlbDogbnVtYmVyLFxuICAgIHN1cHBvcnRzOiBTdXBwb3J0QmxvY2tbXSA9IFtdLFxuICAgIGFybW9yZWRCbG9ja3M6IEFybW9yZWRCbG9ja0VudGl0eVtdID0gW10sXG4gICAgYmFycmllclNlZ21lbnRzOiBCYXJyaWVyU2VnbWVudFtdID0gW10sXG4gICk6IHsgd2VhcG9uOiBTaGVsbFR5cGU7IGFuZ2xlRGVnOiBudW1iZXI7IHBvd2VyMDE6IG51bWJlcjsgYmxvY2tlZDogYm9vbGVhbiB9IHtcbiAgICBpZiAoZGlmZmljdWx0eSA9PT0gJ3JlY3J1aXQnKSB7XG4gICAgICBjb25zdCByb2xsID0gTWF0aC5yYW5kb20oKTtcbiAgICAgIGNvbnN0IHdlYXBvbjogU2hlbGxUeXBlID0gcm9sbCA8IDAuMzQgPyAnaGUnIDogcm9sbCA8IDAuNiA/ICdzY2F0dGVyJyA6IHJvbGwgPCAwLjggPyAnYXAnIDogJ2FjaWQnO1xuICAgICAgY29uc3Qgc2hvdCA9IHRoaXMuY29tcHV0ZUFpU2hvdChcbiAgICAgICAgc2hvb3RlclgsXG4gICAgICAgIHNob290ZXJZLFxuICAgICAgICB0YXJnZXRYLFxuICAgICAgICB0YXJnZXRZLFxuICAgICAgICBiYXJyZWxzLFxuICAgICAgICBjb250YWluZXJzLFxuICAgICAgICB0dXJuTnVtYmVyLFxuICAgICAgICBkaWZmaWN1bHR5LFxuICAgICAgICB3aW5kQWNjZWwsXG4gICAgICAgIHdlYXBvbixcbiAgICAgICAgc3VwcG9ydHMsXG4gICAgICAgIGFybW9yZWRCbG9ja3MsXG4gICAgICAgIGJhcnJpZXJTZWdtZW50cyxcbiAgICAgICk7XG4gICAgICByZXR1cm4geyB3ZWFwb24sIC4uLnNob3QgfTtcbiAgICB9XG5cbiAgICBjb25zdCBhc3N1bWVkV2luZCA9IGRpZmZpY3VsdHkgPT09ICd2ZXRlcmFuJyA/IHdpbmRBY2NlbCAqIDAuNTUgOiB3aW5kQWNjZWw7XG4gICAgY29uc3QgaGVBbmdsZXMgPVxuICAgICAgZGlmZmljdWx0eSA9PT0gJ3ZldGVyYW4nXG4gICAgICAgID8gWzI4LCAzNiwgNDQsIDUyLCA2MCwgNjgsIDc2XVxuICAgICAgICA6IFsyMCwgMjYsIDMyLCAzOCwgNDQsIDUwLCA1NiwgNjIsIDY4LCA3NCwgNzldO1xuICAgIGNvbnN0IGFwQW5nbGVzID1cbiAgICAgIGRpZmZpY3VsdHkgPT09ICd2ZXRlcmFuJ1xuICAgICAgICA/IFs4LCAxNCwgMjAsIDI2LCAzNCwgNDJdXG4gICAgICAgIDogWzYsIDEwLCAxNCwgMTgsIDIyLCAyNiwgMzAsIDM2LCA0Ml07XG4gICAgY29uc3Qgc2NhdHRlckFuZ2xlcyA9XG4gICAgICBkaWZmaWN1bHR5ID09PSAndmV0ZXJhbidcbiAgICAgICAgPyBbMzgsIDQ2LCA1NCwgNjIsIDcwLCA3Nl1cbiAgICAgICAgOiBbMzQsIDQwLCA0NiwgNTIsIDU4LCA2NCwgNzAsIDc2XTtcbiAgICBjb25zdCBhY2lkQW5nbGVzID1cbiAgICAgIGRpZmZpY3VsdHkgPT09ICd2ZXRlcmFuJ1xuICAgICAgICA/IFsyOCwgMzYsIDQ0LCA1MiwgNjAsIDY4LCA3Nl1cbiAgICAgICAgOiBbMjAsIDI4LCAzNiwgNDQsIDUyLCA2MCwgNjgsIDc2XTtcblxuICAgIGNvbnN0IGhlRXZhbCA9IHRoaXMuZXZhbHVhdGVBaVNob3QoXG4gICAgICBzaG9vdGVyWCxcbiAgICAgIHNob290ZXJZLFxuICAgICAgdGFyZ2V0WCxcbiAgICAgIHRhcmdldFksXG4gICAgICBiYXJyZWxzLFxuICAgICAgY29udGFpbmVycyxcbiAgICAgIGFzc3VtZWRXaW5kLFxuICAgICAgaGVBbmdsZXMsXG4gICAgICB0cnVlLFxuICAgICAgJ2hlJyxcbiAgICAgIHN1cHBvcnRzLFxuICAgICAgYXJtb3JlZEJsb2NrcyxcbiAgICAgIGJhcnJpZXJTZWdtZW50cyxcbiAgICApO1xuICAgIGNvbnN0IGFwRXZhbCA9IHRoaXMuZXZhbHVhdGVBaVNob3QoXG4gICAgICBzaG9vdGVyWCxcbiAgICAgIHNob290ZXJZLFxuICAgICAgdGFyZ2V0WCxcbiAgICAgIHRhcmdldFksXG4gICAgICBiYXJyZWxzLFxuICAgICAgY29udGFpbmVycyxcbiAgICAgIGFzc3VtZWRXaW5kLFxuICAgICAgYXBBbmdsZXMsXG4gICAgICB0cnVlLFxuICAgICAgJ2FwJyxcbiAgICAgIHN1cHBvcnRzLFxuICAgICAgYXJtb3JlZEJsb2NrcyxcbiAgICAgIGJhcnJpZXJTZWdtZW50cyxcbiAgICApO1xuICAgIGNvbnN0IHNjYXR0ZXJFdmFsID0gdGhpcy5ldmFsdWF0ZUFpU2hvdChcbiAgICAgIHNob290ZXJYLFxuICAgICAgc2hvb3RlclksXG4gICAgICB0YXJnZXRYLFxuICAgICAgdGFyZ2V0WSxcbiAgICAgIGJhcnJlbHMsXG4gICAgICBjb250YWluZXJzLFxuICAgICAgYXNzdW1lZFdpbmQsXG4gICAgICBzY2F0dGVyQW5nbGVzLFxuICAgICAgdHJ1ZSxcbiAgICAgICdzY2F0dGVyJyxcbiAgICAgIHN1cHBvcnRzLFxuICAgICAgYXJtb3JlZEJsb2NrcyxcbiAgICAgIGJhcnJpZXJTZWdtZW50cyxcbiAgICApO1xuICAgIGNvbnN0IGFjaWRFdmFsID0gdGhpcy5ldmFsdWF0ZUFpU2hvdChcbiAgICAgIHNob290ZXJYLFxuICAgICAgc2hvb3RlclksXG4gICAgICB0YXJnZXRYLFxuICAgICAgdGFyZ2V0WSxcbiAgICAgIGJhcnJlbHMsXG4gICAgICBjb250YWluZXJzLFxuICAgICAgYXNzdW1lZFdpbmQsXG4gICAgICBhY2lkQW5nbGVzLFxuICAgICAgdHJ1ZSxcbiAgICAgICdhY2lkJyxcbiAgICAgIHN1cHBvcnRzLFxuICAgICAgYXJtb3JlZEJsb2NrcyxcbiAgICAgIGJhcnJpZXJTZWdtZW50cyxcbiAgICApO1xuXG4gICAgY29uc3QgYmFycmllckludGFjdCA9IHRoaXMuZ2V0QmFycmllckludGVncml0eVBjdChiYXJyaWVyU2VnbWVudHMpID4gNjU7XG4gICAgY29uc3Qgc3Ryb25nV2luZCA9IE1hdGguYWJzKHdpbmRBY2NlbCkgPiA0NTtcblxuICAgIC8vIFRhY3RpY2FsIGRlc2lyYWJpbGl0eSBzY29yZXMgKGxvd2VyIGlzIGJldHRlcilcbiAgICBsZXQgaGVVdGlsaXR5ID0gaGVFdmFsLmJlc3RTY29yZTtcbiAgICBsZXQgYXBVdGlsaXR5ID0gYXBFdmFsLmJlc3RTY29yZTtcbiAgICBsZXQgc2NhdHRlclV0aWxpdHkgPSBzY2F0dGVyRXZhbC5iZXN0U2NvcmU7XG4gICAgbGV0IGFjaWRVdGlsaXR5ID0gYWNpZEV2YWwuYmVzdFNjb3JlO1xuXG4gICAgaWYgKChhcEV2YWwucGllcmNlZEJhcnJpZXIgfHwgYXBFdmFsLnBpZXJjZWRBcm1vcikgJiYgIWFwRXZhbC5ibG9ja2VkKSB7XG4gICAgICBhcFV0aWxpdHkgLT0gMjg7IC8vIEFQIHB1bmNoaW5nIHN0cmFpZ2h0IHRocm91Z2ggYXJtb3IvYmFycmllciBpbnRvIHBsYXllciBpcyBhIHByaW1lIHBsYXlcbiAgICB9IGVsc2UgaWYgKChiYXJyaWVySW50YWN0ICYmIGFwRXZhbC5waWVyY2VkQmFycmllcikgfHwgYXBFdmFsLnBpZXJjZWRBcm1vcikge1xuICAgICAgYXBVdGlsaXR5IC09IDE2OyAvLyBCb3JlIGEgYnJlYWNoIHRocm91Z2ggYXJtb3Igb3IgaW50YWN0IGJhcnJpZXJcbiAgICB9XG4gICAgaWYgKHN0cm9uZ1dpbmQpIHtcbiAgICAgIGFwVXRpbGl0eSAtPSAxNDsgLy8gQVAgcmVzaXN0cyBjcm9zc3dpbmRzXG4gICAgfVxuXG4gICAgaWYgKFxuICAgICAgc2NhdHRlckV2YWwuY29udGFpbmVyc0hpdCA+PSAyIHx8XG4gICAgICBzY2F0dGVyRXZhbC5zdXBwb3J0c0hpdCA+PSAxIHx8XG4gICAgICAoY29udGFpbmVycy5sZW5ndGggPj0gNCAmJiAhc2NhdHRlckV2YWwuYmxvY2tlZClcbiAgICApIHtcbiAgICAgIHNjYXR0ZXJVdGlsaXR5IC09IDIyOyAvLyBTY2F0dGVyIGV4Y2VscyBhdCBjbGVhcmluZyBjb250YWluZXIgc3RhY2tzIC8gY29sbGFwc2libGUgc3VwcG9ydHNcbiAgICB9XG4gICAgaWYgKGhlRXZhbC5ibG9ja2VkICYmICFzY2F0dGVyRXZhbC5ibG9ja2VkKSB7XG4gICAgICBzY2F0dGVyVXRpbGl0eSAtPSAxODtcbiAgICB9XG5cbiAgICAvLyBBY2lkIGV4Y2VscyBhdCBtZWx0aW5nIGJsb2NraW5nIG1ldGFsIGJhcnJlbHMgJiBoaXR0aW5nIHRhbmtzIGJlaGluZCBjb3ZlciB2aWEgd2lkZSBzcGxhc2hcbiAgICBpZiAoYWNpZEV2YWwuYmFycmVsc0hpdCA+IDAgJiYgKGhlRXZhbC5ibG9ja2VkIHx8IGFwRXZhbC5ibG9ja2VkKSkge1xuICAgICAgYWNpZFV0aWxpdHkgLT0gNDY7XG4gICAgfSBlbHNlIGlmIChhY2lkRXZhbC5iYXJyZWxzSGl0ID4gMCkge1xuICAgICAgYWNpZFV0aWxpdHkgLT0gMjQ7XG4gICAgfVxuICAgIGlmICgoaGVFdmFsLmJsb2NrZWQgfHwgYXBFdmFsLmJsb2NrZWQpICYmICFhY2lkRXZhbC5ibG9ja2VkICYmIGFjaWRFdmFsLmltcGFjdERpc3QgPD0gMTEwKSB7XG4gICAgICBhY2lkVXRpbGl0eSAtPSAzMjtcbiAgICB9IGVsc2UgaWYgKCFhY2lkRXZhbC5ibG9ja2VkICYmIGFjaWRFdmFsLmltcGFjdERpc3QgPD0gOTUgJiYgKGFjaWRFdmFsLmNvbnRhaW5lcnNIaXQgPj0gMSB8fCBhY2lkRXZhbC5zdXBwb3J0c0hpdCA+PSAxKSkge1xuICAgICAgYWNpZFV0aWxpdHkgLT0gMTg7XG4gICAgfVxuXG4gICAgLy8gSWYgZGlyZWN0IHNob3RzIGFyZSBibG9ja2VkIGFuZCBiYXJyZWxzIHJlbWFpbiwgY29uc2lkZXIgdGFyZ2V0aW5nIGEgYmxvY2tpbmcgYmFycmVsIGRpcmVjdGx5IHdpdGggQWNpZFxuICAgIGxldCBhY2lkQmFycmVsVGFyZ2V0OiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcbiAgICBpZiAoaGVFdmFsLmJsb2NrZWQgJiYgYXBFdmFsLmJsb2NrZWQgJiYgYmFycmVscy5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCBjYW5kaWRhdGVCYXJyZWxzID0gYmFycmVsc1xuICAgICAgICAuZmlsdGVyKChiKSA9PiBiLnggPCBzaG9vdGVyWCAtIDE4MCAmJiBiLnggPiB0YXJnZXRYIC0gODApXG4gICAgICAgIC5zb3J0KChhLCBiKSA9PiBhLnkgLSBiLnkpO1xuICAgICAgZm9yIChjb25zdCBicmwgb2YgY2FuZGlkYXRlQmFycmVscy5zbGljZSgwLCAzKSkge1xuICAgICAgICBjb25zdCBiRXZhbCA9IHRoaXMuZXZhbHVhdGVBaVNob3QoXG4gICAgICAgICAgc2hvb3RlclgsXG4gICAgICAgICAgc2hvb3RlclksXG4gICAgICAgICAgYnJsLngsXG4gICAgICAgICAgYnJsLnkgLSBicmwuaGVpZ2h0ICogMC40LFxuICAgICAgICAgIGJhcnJlbHMuZmlsdGVyKChvdGhlcikgPT4gb3RoZXIgIT09IGJybCksXG4gICAgICAgICAgY29udGFpbmVycyxcbiAgICAgICAgICBhc3N1bWVkV2luZCxcbiAgICAgICAgICBhY2lkQW5nbGVzLFxuICAgICAgICAgIHRydWUsXG4gICAgICAgICAgJ2FjaWQnLFxuICAgICAgICAgIHN1cHBvcnRzLFxuICAgICAgICAgIGFybW9yZWRCbG9ja3MsXG4gICAgICAgICAgYmFycmllclNlZ21lbnRzLFxuICAgICAgICApO1xuICAgICAgICBpZiAoIWJFdmFsLmJsb2NrZWQpIHtcbiAgICAgICAgICBjb25zdCBtZWx0U2NvcmUgPSAxNTAgKyBiRXZhbC5iZXN0U2NvcmUgKiAwLjI7XG4gICAgICAgICAgaWYgKG1lbHRTY29yZSA8IGFjaWRVdGlsaXR5KSB7XG4gICAgICAgICAgICBhY2lkVXRpbGl0eSA9IG1lbHRTY29yZTtcbiAgICAgICAgICAgIGFjaWRCYXJyZWxUYXJnZXQgPSB7IHg6IGJybC54LCB5OiBicmwueSAtIGJybC5oZWlnaHQgKiAwLjQgfTtcbiAgICAgICAgICB9XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTdGFuZGFyZCBjbGVhciBzaG90cyBnaXZlIEhFIGEgc2xpZ2h0IG5hdHVyYWwgYmFzZWxpbmUgZWRnZSBmb3IgaGVhdnkgY3JhdGVyL3NwbGFzaFxuICAgIGlmICghaGVFdmFsLmJsb2NrZWQpIHtcbiAgICAgIGhlVXRpbGl0eSAtPSA4O1xuICAgIH1cblxuICAgIGNvbnN0IG9wdGlvbnM6IHsgd2VhcG9uOiBTaGVsbFR5cGU7IHV0aWxpdHk6IG51bWJlciB9W10gPSBbXG4gICAgICB7IHdlYXBvbjogJ2hlJywgdXRpbGl0eTogaGVVdGlsaXR5IH0sXG4gICAgICB7IHdlYXBvbjogJ2FwJywgdXRpbGl0eTogYXBVdGlsaXR5IH0sXG4gICAgICB7IHdlYXBvbjogJ3NjYXR0ZXInLCB1dGlsaXR5OiBzY2F0dGVyVXRpbGl0eSB9LFxuICAgICAgeyB3ZWFwb246ICdhY2lkJywgdXRpbGl0eTogYWNpZFV0aWxpdHkgfSxcbiAgICBdO1xuICAgIG9wdGlvbnMuc29ydCgoYSwgYikgPT4gYS51dGlsaXR5IC0gYi51dGlsaXR5KTtcblxuICAgIGxldCBjaG9zZW5XZWFwb24gPSBvcHRpb25zWzBdLndlYXBvbjtcbiAgICAvLyBWZXRlcmFuIG9jY2FzaW9uYWxseSBtaXhlcyBpbiAjMiBjaG9pY2UgZm9yIHZhcmlldHk7IEFjZSBwaWNrcyAjMVxuICAgIGlmIChkaWZmaWN1bHR5ID09PSAndmV0ZXJhbicgJiYgTWF0aC5yYW5kb20oKSA8IDAuMjQpIHtcbiAgICAgIGNob3NlbldlYXBvbiA9IG9wdGlvbnNbMV0ud2VhcG9uO1xuICAgIH1cblxuICAgIGNvbnN0IGFpbVggPSBjaG9zZW5XZWFwb24gPT09ICdhY2lkJyAmJiBhY2lkQmFycmVsVGFyZ2V0ID8gYWNpZEJhcnJlbFRhcmdldC54IDogdGFyZ2V0WDtcbiAgICBjb25zdCBhaW1ZID0gY2hvc2VuV2VhcG9uID09PSAnYWNpZCcgJiYgYWNpZEJhcnJlbFRhcmdldCA/IGFjaWRCYXJyZWxUYXJnZXQueSA6IHRhcmdldFk7XG5cbiAgICBjb25zdCBmaW5hbFNob3QgPSB0aGlzLmNvbXB1dGVBaVNob3QoXG4gICAgICBzaG9vdGVyWCxcbiAgICAgIHNob290ZXJZLFxuICAgICAgYWltWCxcbiAgICAgIGFpbVksXG4gICAgICBjaG9zZW5XZWFwb24gPT09ICdhY2lkJyAmJiBhY2lkQmFycmVsVGFyZ2V0ID8gYmFycmVscy5maWx0ZXIoKGIpID0+IE1hdGguYWJzKGIueCAtIGFjaWRCYXJyZWxUYXJnZXQhLngpID4gNCkgOiBiYXJyZWxzLFxuICAgICAgY29udGFpbmVycyxcbiAgICAgIHR1cm5OdW1iZXIsXG4gICAgICBkaWZmaWN1bHR5LFxuICAgICAgd2luZEFjY2VsLFxuICAgICAgY2hvc2VuV2VhcG9uLFxuICAgICAgc3VwcG9ydHMsXG4gICAgICBhcm1vcmVkQmxvY2tzLFxuICAgICAgYmFycmllclNlZ21lbnRzLFxuICAgICk7XG4gICAgcmV0dXJuIHsgd2VhcG9uOiBjaG9zZW5XZWFwb24sIC4uLmZpbmFsU2hvdCB9O1xuICB9XG5cbiAgLyoqXG4gICAqIENvbXB1dGVzIGEgZGlmZmljdWx0eS1zY2FsZWQgYmFsbGlzdGljIGFuZ2xlICYgcG93ZXIgZm9yIHRoZSBBSSB0YW5rLlxuICAgKi9cbiAgcHVibGljIGNvbXB1dGVBaVNob3QoXG4gICAgc2hvb3Rlclg6IG51bWJlcixcbiAgICBzaG9vdGVyWTogbnVtYmVyLFxuICAgIHRhcmdldFg6IG51bWJlcixcbiAgICB0YXJnZXRZOiBudW1iZXIsXG4gICAgYmFycmVsczogQmFycmVsT2JzdGFjbGVbXSxcbiAgICBjb250YWluZXJzOiBDb250YWluZXJCbG9ja1tdLFxuICAgIHR1cm5OdW1iZXI6IG51bWJlcixcbiAgICBkaWZmaWN1bHR5OiBBaURpZmZpY3VsdHksXG4gICAgd2luZEFjY2VsOiBudW1iZXIsXG4gICAgc2hlbGxUeXBlOiBTaGVsbFR5cGUgPSAnaGUnLFxuICAgIHN1cHBvcnRzOiBTdXBwb3J0QmxvY2tbXSA9IFtdLFxuICAgIGFybW9yZWRCbG9ja3M6IEFybW9yZWRCbG9ja0VudGl0eVtdID0gW10sXG4gICAgYmFycmllclNlZ21lbnRzOiBCYXJyaWVyU2VnbWVudFtdID0gW10sXG4gICk6IHsgYW5nbGVEZWc6IG51bWJlcjsgcG93ZXIwMTogbnVtYmVyOyBibG9ja2VkOiBib29sZWFuIH0ge1xuICAgIGxldCBhc3N1bWVkV2luZCA9IDA7XG4gICAgbGV0IGNhbmRpZGF0ZXM6IG51bWJlcltdO1xuICAgIGxldCBhdm9pZE9ic3RhY2xlcyA9IHRydWU7XG4gICAgbGV0IGFuZ2xlU3ByZWFkID0gMy41O1xuICAgIGxldCBwb3dlclNwcmVhZCA9IDAuMDU7XG5cbiAgICBpZiAoZGlmZmljdWx0eSA9PT0gJ3JlY3J1aXQnKSB7XG4gICAgICBhc3N1bWVkV2luZCA9IDA7IC8vIFJlY3J1aXQgaWdub3JlcyB3aW5kIGNvbXBsZXRlbHlcbiAgICAgIGNhbmRpZGF0ZXMgPSBzaGVsbFR5cGUgPT09ICdhcCcgPyBbMTQsIDIyLCAzMCwgNDBdIDogWzM2LCA0NiwgNTYsIDY2LCA3NF07XG4gICAgICBhdm9pZE9ic3RhY2xlcyA9IGZhbHNlO1xuICAgICAgYW5nbGVTcHJlYWQgPSA3LjI7XG4gICAgICBwb3dlclNwcmVhZCA9IDAuMDk1O1xuICAgIH0gZWxzZSBpZiAoZGlmZmljdWx0eSA9PT0gJ3ZldGVyYW4nKSB7XG4gICAgICBhc3N1bWVkV2luZCA9IHdpbmRBY2NlbCAqIDAuNTU7IC8vIFZldGVyYW4gcGFydGlhbGx5IGNvbXBlbnNhdGVzIGZvciB3aW5kXG4gICAgICBjYW5kaWRhdGVzID1cbiAgICAgICAgc2hlbGxUeXBlID09PSAnYXAnXG4gICAgICAgICAgPyBbOCwgMTQsIDIwLCAyNiwgMzQsIDQyXVxuICAgICAgICAgIDogc2hlbGxUeXBlID09PSAnc2NhdHRlcidcbiAgICAgICAgICAgID8gWzM4LCA0NiwgNTQsIDYyLCA3MCwgNzZdXG4gICAgICAgICAgICA6IFsyNiwgMzQsIDQyLCA1MCwgNTgsIDY2LCA3NCwgNzhdO1xuICAgICAgYXZvaWRPYnN0YWNsZXMgPSB0cnVlO1xuICAgICAgY29uc3QgdGlnaHRuZXNzID0gTWF0aC5tYXgoMC41NSwgMS4wIC0gdHVybk51bWJlciAqIDAuMDYpO1xuICAgICAgYW5nbGVTcHJlYWQgPSAzLjEgKiB0aWdodG5lc3M7XG4gICAgICBwb3dlclNwcmVhZCA9IDAuMDQ0ICogdGlnaHRuZXNzO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBBY2U6IGZ1bGwgd2luZCBjb21wZW5zYXRpb24sIGZpbmUgYW5nbGUgc3dlZXAsIGZ1bGwgb2JzdGFjbGUgY2xlYXJhbmNlXG4gICAgICBhc3N1bWVkV2luZCA9IHdpbmRBY2NlbDtcbiAgICAgIGNhbmRpZGF0ZXMgPVxuICAgICAgICBzaGVsbFR5cGUgPT09ICdhcCdcbiAgICAgICAgICA/IFs2LCAxMCwgMTQsIDE4LCAyMiwgMjYsIDMwLCAzNCwgMzgsIDQ0XVxuICAgICAgICAgIDogc2hlbGxUeXBlID09PSAnc2NhdHRlcidcbiAgICAgICAgICAgID8gWzMyLCAzOCwgNDQsIDUwLCA1NiwgNjIsIDY4LCA3NCwgNzhdXG4gICAgICAgICAgICA6IFsxNiwgMjAsIDI0LCAyOCwgMzIsIDM2LCA0MCwgNDQsIDQ4LCA1MiwgNTYsIDYwLCA2NCwgNjgsIDcyLCA3NiwgODBdO1xuICAgICAgYXZvaWRPYnN0YWNsZXMgPSB0cnVlO1xuICAgICAgY29uc3QgdGlnaHRuZXNzID0gTWF0aC5tYXgoMC42LCAxLjAgLSB0dXJuTnVtYmVyICogMC4wNCk7XG4gICAgICBhbmdsZVNwcmVhZCA9IDAuODUgKiB0aWdodG5lc3M7XG4gICAgICBwb3dlclNwcmVhZCA9IDAuMDEzICogdGlnaHRuZXNzO1xuICAgIH1cblxuICAgIGNvbnN0IHNvbCA9IHRoaXMuZXZhbHVhdGVBaVNob3QoXG4gICAgICBzaG9vdGVyWCxcbiAgICAgIHNob290ZXJZLFxuICAgICAgdGFyZ2V0WCxcbiAgICAgIHRhcmdldFksXG4gICAgICBiYXJyZWxzLFxuICAgICAgY29udGFpbmVycyxcbiAgICAgIGFzc3VtZWRXaW5kLFxuICAgICAgY2FuZGlkYXRlcyxcbiAgICAgIGF2b2lkT2JzdGFjbGVzLFxuICAgICAgc2hlbGxUeXBlLFxuICAgICAgc3VwcG9ydHMsXG4gICAgICBhcm1vcmVkQmxvY2tzLFxuICAgICAgYmFycmllclNlZ21lbnRzLFxuICAgICk7XG5cbiAgICBjb25zdCBhbmdsZUppdHRlciA9IChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogYW5nbGVTcHJlYWQ7XG4gICAgY29uc3QgcG93ZXJKaXR0ZXIgPSAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIHBvd2VyU3ByZWFkO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIGFuZ2xlRGVnOiBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLnJvdW5kKHNvbC5hbmdsZURlZyArIGFuZ2xlSml0dGVyKSwgNCwgODIpLFxuICAgICAgcG93ZXIwMTogUGhhc2VyLk1hdGguQ2xhbXAoc29sLnBvd2VyMDEgKyBwb3dlckppdHRlciwgMC4xLCAwLjk5KSxcbiAgICAgIGJsb2NrZWQ6IHNvbC5ibG9ja2VkLFxuICAgIH07XG4gIH1cbn1cbiJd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LE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLE9BQU8sSUFBSTtBQUNqQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsSUFBSSxDQUFDO0FBQ3BELGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixzQkFBWSxlQUFlLElBQUk7QUFBQSxRQUNqQztBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixvQkFBWSxVQUFVLElBQUk7QUFBQSxNQUM1QjtBQUFBLE1BQ0EsU0FBUztBQUNQLG9CQUFZLFVBQVUsS0FBSztBQUFBLE1BQzdCO0FBQUEsTUFDQSxjQUFjLFFBQVE7QUFDcEIsb0JBQVksY0FBYyxNQUFNO0FBQUEsTUFDbEM7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJueCIsICJhbmciLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
