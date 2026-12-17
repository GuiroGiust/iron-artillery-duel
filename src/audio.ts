import Phaser from 'phaser';
import { ProceduralAmbientBgm } from './bgm';
import { DefeatMarchPlayer, DefeatMarchState } from './defeatMarch';
import { MenuMarchBgmPlayer, MenuMarchState } from './menuMarchBgm';
import { AcidRainAudioState } from './types';
import { VictoryFanfarePlayer, VictoryFanfareState } from './victoryFanfare';

const BGM_FULL_VOLUME = 0.34;
const BGM_DEFAULT_VOLUME_SCALE = 0.8;
const SFX_DEFAULT_VOLUME_SCALE = 0.5;
const ENGINE_BASE_VOLUME = 0.32;

const ACID_RAIN_PREVIOUS_VOL = 0.34;
const ACID_RAIN_VOLUME_SCALE = 1 / 3;
const ACID_RAIN_LOOP_TARGET_VOL = Number((ACID_RAIN_PREVIOUS_VOL * ACID_RAIN_VOLUME_SCALE).toFixed(4));
const ACID_RAIN_FADE_IN_SEC = 0.85;
const ACID_RAIN_FADE_OUT_SEC = 0.42;
const ACID_METAL_SIZZLE_COOLDOWN_MS = 210;
const ACID_TANK_SIZZLE_COOLDOWN_MS = 320;

type ControllableSound = Phaser.Sound.BaseSound & {
  mute?: boolean;
  volume?: number;
  setMute?: (value: boolean) => unknown;
  setVolume?: (value: number) => unknown;
};

export class AudioController {
  private scene: Phaser.Scene;
  private muted = false;
  private bgmMuted = false;
  private bgmVolumeScale = BGM_DEFAULT_VOLUME_SCALE;
  private sfxVolumeScale = SFX_DEFAULT_VOLUME_SCALE;
  private unlocked = false;

  private bgmScreenMode: 'menu' | 'battle' = 'menu';
  private proceduralBgm = new ProceduralAmbientBgm();
  private menuMarchBgm = new MenuMarchBgmPlayer();
  private victoryFanfare = new VictoryFanfarePlayer();
  private defeatMarch = new DefeatMarchPlayer();
  private ambience?: ControllableSound;
  private engineSound?: ControllableSound;
  private acidRainLoop?: ControllableSound;
  private acidRainActive = false;
  private acidRainVolume = 0;
  private acidRainTargetVolume = 0;
  private acidElapsedMs = 0;
  private lastMetalSizzleMs = -1000;
  private lastTankSizzleMs = -1000;
  private sizzleCount = 0;
  private lastSizzleKind: 'none' | 'metal' | 'tank' | 'damage' = 'none';
  private lastClickTime = 0;

  private cannonReverbCtx?: AudioContext;
  private cannonReverbMasterGain?: GainNode;
  private cannonReverbWetInput?: GainNode;
  private cannonReverbConvolver?: ConvolverNode;
  private cannonReverbLowpass?: BiquadFilterNode;
  private cannonReverbHighpass?: BiquadFilterNode;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  private applySoundVolume(sound: ControllableSound | undefined, volume: number): void {
    if (!sound) return;
    if (typeof sound.setVolume === 'function') {
      sound.setVolume(volume);
    } else if ('volume' in sound) {
      sound.volume = volume;
    }
  }

  private applySoundMute(sound: ControllableSound | undefined, muted: boolean): void {
    if (!sound) return;
    if (typeof sound.setMute === 'function') {
      sound.setMute(muted);
    } else if ('mute' in sound) {
      sound.mute = muted;
    }
  }

  private syncCannonReverbGain(): void {
    if (!this.cannonReverbMasterGain || !this.cannonReverbCtx) return;
    const target = this.muted ? 0 : this.sfxVolumeScale;
    try {
      this.cannonReverbMasterGain.gain.setTargetAtTime(target, this.cannonReverbCtx.currentTime, 0.015);
    } catch {
      this.cannonReverbMasterGain.gain.value = target;
    }
  }

  private buildIndustrialImpulseResponse(ctx: AudioContext): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const durationSec = 1.85;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const impulse = ctx.createBuffer(2, length, sampleRate);

    // Deterministic PRNG so the reverb character is consistent across sessions
    let seed = 0x51a7c3d9;
    const nextRand = (): number => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return (seed / 0xffffffff) * 2 - 1;
    };

    // Early metallic slapback reflections off steel containers & scrap canyon walls
    const earlyTaps: { timeSec: number; gainL: number; gainR: number }[] = [
      { timeSec: 0.026, gainL: 0.72, gainR: 0.42 },
      { timeSec: 0.052, gainL: 0.36, gainR: 0.68 },
      { timeSec: 0.084, gainL: 0.56, gainR: 0.38 },
      { timeSec: 0.122, gainL: 0.3, gainR: 0.52 },
      { timeSec: 0.168, gainL: 0.38, gainR: 0.28 },
    ];

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lpState = 0;
      const lpAlpha = 0.28; // Warm industrial damping across the tail

      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        // Brief pre-delay (~18ms) before dense tail blooms
        const tailEnv = t < 0.018 ? 0 : Math.pow(1 - t / durationSec, 1.35) * Math.exp(-t * 2.45);
        const white = nextRand();
        lpState += lpAlpha * (white - lpState);
        // Blend slightly brighter early tail with warmer late decay
        const brightness = Math.exp(-t * 3.8) * 0.35;
        data[i] = (lpState * (1 - brightness) + white * brightness) * tailEnv * 0.62;
      }

      // Stamp early reflections with short 2ms metallic smear
      for (const tap of earlyTaps) {
        const startIdx = Math.floor(tap.timeSec * sampleRate);
        const tapGain = ch === 0 ? tap.gainL : tap.gainR;
        const smearSamples = Math.max(1, Math.floor(0.0022 * sampleRate));
        for (let s = 0; s < smearSamples; s++) {
          const idx = startIdx + s;
          if (idx >= length) break;
          const env = Math.sin((s / smearSamples) * Math.PI);
          data[idx] += tapGain * env * (0.65 + 0.35 * nextRand());
        }
      }
    }

    return impulse;
  }

  private ensureCannonReverbBus(ctx: AudioContext, destination: AudioNode): boolean {
    if (this.cannonReverbCtx === ctx && this.cannonReverbMasterGain && this.cannonReverbWetInput) {
      return true;
    }

    this.disposeCannonReverbBus();

    try {
      const masterGain = ctx.createGain();
      masterGain.gain.value = this.muted ? 0 : this.sfxVolumeScale;
      masterGain.connect(destination);

      const wetInput = ctx.createGain();
      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 72;
      highpass.Q.value = 0.7;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 2650;
      lowpass.Q.value = 0.65;

      const convolver = ctx.createConvolver();
      convolver.normalize = true;
      convolver.buffer = this.buildIndustrialImpulseResponse(ctx);

      wetInput.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(convolver);
      convolver.connect(masterGain);

      this.cannonReverbCtx = ctx;
      this.cannonReverbMasterGain = masterGain;
      this.cannonReverbWetInput = wetInput;
      this.cannonReverbHighpass = highpass;
      this.cannonReverbLowpass = lowpass;
      this.cannonReverbConvolver = convolver;
      return true;
    } catch {
      this.disposeCannonReverbBus();
      return false;
    }
  }

  private disposeCannonReverbBus(): void {
    try {
      this.cannonReverbWetInput?.disconnect();
      this.cannonReverbHighpass?.disconnect();
      this.cannonReverbLowpass?.disconnect();
      this.cannonReverbConvolver?.disconnect();
      this.cannonReverbMasterGain?.disconnect();
    } catch {
      // Ignore disconnect errors during teardown
    }
    this.cannonReverbCtx = undefined;
    this.cannonReverbMasterGain = undefined;
    this.cannonReverbWetInput = undefined;
    this.cannonReverbHighpass = undefined;
    this.cannonReverbLowpass = undefined;
    this.cannonReverbConvolver = undefined;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.scene.sound.mute = muted;
    this.syncCannonReverbGain();
    if (muted) {
      this.stopEngine();
      this.acidRainTargetVolume = 0;
      this.acidRainVolume = 0;
      if (this.acidRainLoop) {
        this.applySoundVolume(this.acidRainLoop, 0);
        if (this.acidRainLoop.isPlaying) {
          this.acidRainLoop.stop();
        }
      }
      this.syncAmbienceState();
    } else {
      this.syncAmbienceState();
      if (this.acidRainActive && this.unlocked) {
        this.acidRainTargetVolume = ACID_RAIN_LOOP_TARGET_VOL;
        this.ensureAcidRainLoopPlaying();
      }
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public isBgmMuted(): boolean {
    return this.bgmMuted;
  }

  public getBgmVolume(): number {
    return this.bgmVolumeScale;
  }

  public setBgmVolume(scale: number): void {
    const clamped = Phaser.Math.Clamp(Number.isFinite(scale) ? scale : BGM_DEFAULT_VOLUME_SCALE, 0, 1);
    this.bgmVolumeScale = Number(clamped.toFixed(4));
    this.syncAmbienceState();
  }

  public getEffectiveBgmVolume(): number {
    if (this.muted || this.bgmMuted || this.bgmVolumeScale <= 0) return 0;
    return Number((BGM_FULL_VOLUME * this.bgmVolumeScale).toFixed(4));
  }

  public getSfxVolume(): number {
    return this.sfxVolumeScale;
  }

  public setSfxVolume(scale: number): void {
    const clamped = Phaser.Math.Clamp(Number.isFinite(scale) ? scale : SFX_DEFAULT_VOLUME_SCALE, 0, 1);
    this.sfxVolumeScale = Number(clamped.toFixed(4));
    this.syncCannonReverbGain();
    if (this.engineSound) {
      if (this.sfxVolumeScale <= 0) {
        this.stopEngine();
      } else {
        this.applySoundVolume(this.engineSound, ENGINE_BASE_VOLUME * this.sfxVolumeScale);
      }
    }
    if (this.acidRainLoop) {
      this.applySoundVolume(this.acidRainLoop, this.acidRainVolume * this.sfxVolumeScale);
    }
  }

  public setBgmMuted(muted: boolean): void {
    this.bgmMuted = muted;
    this.syncAmbienceState();
  }

  public toggleBgmMute(): boolean {
    this.setBgmMuted(!this.bgmMuted);
    return this.bgmMuted;
  }

  private startProceduralBgm(targetVol: number): boolean {
    try {
      const mgr = this.scene.sound as Phaser.Sound.WebAudioSoundManager;
      const ctx = mgr && 'context' in mgr ? mgr.context : undefined;
      const destination = (mgr && 'destination' in mgr ? mgr.destination : undefined) ?? ctx?.destination;
      if (
        ctx &&
        destination &&
        typeof ctx.createGain === 'function' &&
        typeof ctx.createBuffer === 'function' &&
        typeof ctx.createBufferSource === 'function'
      ) {
        return this.proceduralBgm.start(ctx, destination, targetVol);
      }
    } catch {
      // Fall back to preloaded ambience loop if WebAudio procedural BGM fails
    }
    return false;
  }

  private isGameOverJingleActive(): boolean {
    return this.victoryFanfare.isActive() || this.defeatMarch.isActive();
  }

  public setBgmScreenMode(mode: 'menu' | 'battle'): void {
    if (this.bgmScreenMode === mode) {
      this.syncAmbienceState();
      return;
    }
    this.bgmScreenMode = mode;
    if (mode === 'battle') {
      this.menuMarchBgm.stop();
      if (this.unlocked && !this.isGameOverJingleActive() && !this.proceduralBgm.isRunning()) {
        const vol = this.getEffectiveBgmVolume();
        const started = this.startProceduralBgm(vol);
        if (!started && this.ambience && !this.ambience.isPlaying && !this.muted) {
          this.ambience.play({ loop: true, volume: vol });
        }
      }
    } else if (this.unlocked && !this.isGameOverJingleActive()) {
      this.startMenuMarchBgm(this.getEffectiveMenuMarchVolume());
    }
    this.syncAmbienceState();
  }

  public getEffectiveMenuMarchVolume(): number {
    return this.getEffectiveBgmVolume();
  }

  public getMenuMarchState(): MenuMarchState {
    return this.menuMarchBgm.getState();
  }

  private startMenuMarchBgm(targetVol: number): boolean {
    try {
      const mgr = this.scene.sound as Phaser.Sound.WebAudioSoundManager;
      const ctx = mgr && 'context' in mgr ? mgr.context : undefined;
      const destination = (mgr && 'destination' in mgr ? mgr.destination : undefined) ?? ctx?.destination;
      if (
        ctx &&
        destination &&
        typeof ctx.createGain === 'function' &&
        typeof ctx.createOscillator === 'function' &&
        typeof ctx.createBiquadFilter === 'function'
      ) {
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        return this.menuMarchBgm.start(ctx, destination, targetVol);
      }
    } catch {
      // Ignore if WebAudio menu march cannot start
    }
    return false;
  }

  public getEffectiveVictoryFanfareVolume(): number {
    return this.getEffectiveBgmVolume();
  }

  public getEffectiveDefeatMarchVolume(): number {
    return this.getEffectiveBgmVolume();
  }

  public playVictoryFanfare(): void {
    this.menuMarchBgm.stop();
    this.defeatMarch.stop(true);
    const targetVol = this.getEffectiveVictoryFanfareVolume();
    try {
      const mgr = this.scene.sound as Phaser.Sound.WebAudioSoundManager;
      const ctx = mgr && 'context' in mgr ? mgr.context : undefined;
      const destination = (mgr && 'destination' in mgr ? mgr.destination : undefined) ?? ctx?.destination;
      if (
        ctx &&
        destination &&
        typeof ctx.createGain === 'function' &&
        typeof ctx.createOscillator === 'function' &&
        typeof ctx.createBiquadFilter === 'function'
      ) {
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const started = this.victoryFanfare.start(ctx, destination, targetVol);
        if (started) {
          this.syncAmbienceState();
          return;
        }
      }
    } catch {
      // Fall back to static victory WAV if Web Audio fanfare cannot start
    }
    this.playSfx('victory', 0.8);
  }

  public playDefeatMarch(): void {
    this.menuMarchBgm.stop();
    this.victoryFanfare.stop(true);
    const targetVol = this.getEffectiveDefeatMarchVolume();
    try {
      const mgr = this.scene.sound as Phaser.Sound.WebAudioSoundManager;
      const ctx = mgr && 'context' in mgr ? mgr.context : undefined;
      const destination = (mgr && 'destination' in mgr ? mgr.destination : undefined) ?? ctx?.destination;
      if (
        ctx &&
        destination &&
        typeof ctx.createGain === 'function' &&
        typeof ctx.createOscillator === 'function' &&
        typeof ctx.createBiquadFilter === 'function'
      ) {
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const started = this.defeatMarch.start(ctx, destination, targetVol);
        if (started) {
          this.syncAmbienceState();
          return;
        }
      }
    } catch {
      // Fall back to static defeat WAV if Web Audio defeat march cannot start
    }
    this.playSfx('defeat', 0.8);
  }

  public stopVictoryFanfare(): void {
    const hadAny = this.victoryFanfare.isActive() || this.defeatMarch.isActive();
    if (!hadAny) return;
    this.victoryFanfare.stop();
    this.defeatMarch.stop();
    this.syncAmbienceState();
  }

  public getVictoryFanfareState(): VictoryFanfareState {
    return this.victoryFanfare.getState();
  }

  public getDefeatMarchState(): DefeatMarchState {
    return this.defeatMarch.getState();
  }

  private syncAmbienceState(): void {
    const endJingleActive = this.isGameOverJingleActive();
    const inMenu = this.bgmScreenMode === 'menu';
    const battleVol = endJingleActive || inMenu ? 0 : this.getEffectiveBgmVolume();
    const menuVol = endJingleActive || !inMenu ? 0 : this.getEffectiveMenuMarchVolume();

    this.proceduralBgm.setVolume(battleVol);

    if (inMenu && !endJingleActive) {
      if (this.unlocked && !this.menuMarchBgm.isActive()) {
        this.startMenuMarchBgm(menuVol);
      }
      this.menuMarchBgm.setVolume(menuVol);
    } else if (this.menuMarchBgm.isActive()) {
      this.menuMarchBgm.stop();
    }

    if (this.victoryFanfare.isActive()) {
      this.victoryFanfare.setVolume(this.getEffectiveVictoryFanfareVolume());
    }
    if (this.defeatMarch.isActive()) {
      this.defeatMarch.setVolume(this.getEffectiveDefeatMarchVolume());
    }
    if (!this.ambience) return;
    this.applySoundVolume(this.ambience, battleVol);
    this.applySoundMute(this.ambience, endJingleActive || inMenu || this.bgmMuted || this.muted || this.bgmVolumeScale <= 0);
  }

  private ensureAcidRainLoopPlaying(): void {
    if (!this.unlocked || this.muted) return;
    if (!this.scene.cache.audio.exists('acid_rain_loop')) return;
    const appliedVol = this.acidRainVolume * this.sfxVolumeScale;
    if (!this.acidRainLoop) {
      this.acidRainLoop = this.scene.sound.add('acid_rain_loop', {
        loop: true,
        volume: appliedVol,
      }) as ControllableSound;
    }
    if (!this.acidRainLoop.isPlaying) {
      this.acidRainLoop.play({ loop: true, volume: appliedVol });
    }
    // Acid rain ambience is tied to SFX / game audio, never muted by bgmMuted
    this.applySoundMute(this.acidRainLoop, false);
    this.applySoundVolume(this.acidRainLoop, appliedVol);
  }

  public setAcidRainActive(active: boolean, immediateStop = false): void {
    this.acidRainActive = active;
    if (immediateStop) {
      this.acidRainTargetVolume = 0;
      this.acidRainVolume = 0;
      if (this.acidRainLoop) {
        this.applySoundVolume(this.acidRainLoop, 0);
        if (this.acidRainLoop.isPlaying) {
          this.acidRainLoop.stop();
        }
      }
      return;
    }

    const wantPlaying = this.acidRainActive && !this.muted && this.unlocked;
    this.acidRainTargetVolume = wantPlaying ? ACID_RAIN_LOOP_TARGET_VOL : 0;
    if (wantPlaying) {
      this.ensureAcidRainLoopPlaying();
    }
  }

  public update(dt: number): void {
    const clampedDt = Math.max(0, Math.min(dt, 0.1));
    this.acidElapsedMs += clampedDt * 1000;
    this.proceduralBgm.update(clampedDt);
    this.menuMarchBgm.update(clampedDt);
    this.victoryFanfare.update(clampedDt);
    this.defeatMarch.update(clampedDt);

    const wantPlaying = this.acidRainActive && !this.muted && this.unlocked;
    this.acidRainTargetVolume = wantPlaying ? ACID_RAIN_LOOP_TARGET_VOL : 0;

    if (wantPlaying) {
      this.ensureAcidRainLoopPlaying();
      const step = (ACID_RAIN_LOOP_TARGET_VOL / ACID_RAIN_FADE_IN_SEC) * clampedDt;
      this.acidRainVolume = Math.min(ACID_RAIN_LOOP_TARGET_VOL, this.acidRainVolume + step);
      this.applySoundVolume(this.acidRainLoop, this.acidRainVolume * this.sfxVolumeScale);
    } else if (this.acidRainVolume > 0) {
      const step = (ACID_RAIN_LOOP_TARGET_VOL / ACID_RAIN_FADE_OUT_SEC) * clampedDt;
      this.acidRainVolume = Math.max(0, this.acidRainVolume - step);
      if (this.acidRainVolume <= 0.002) {
        this.acidRainVolume = 0;
        if (this.acidRainLoop) {
          this.applySoundVolume(this.acidRainLoop, 0);
          if (this.acidRainLoop.isPlaying) {
            this.acidRainLoop.stop();
          }
        }
      } else {
        this.applySoundVolume(this.acidRainLoop, this.acidRainVolume * this.sfxVolumeScale);
      }
    } else if (this.acidRainLoop && this.acidRainLoop.isPlaying) {
      this.applySoundVolume(this.acidRainLoop, 0);
      this.acidRainLoop.stop();
    }
  }

  public playAcidMetalSizzle(intensity = 1.0): void {
    if (this.muted || !this.unlocked) return;
    const jitteredCooldown = ACID_METAL_SIZZLE_COOLDOWN_MS + Math.random() * 55;
    if (this.acidElapsedMs - this.lastMetalSizzleMs < jitteredCooldown) return;
    this.lastMetalSizzleMs = this.acidElapsedMs;

    const vol = Phaser.Math.Clamp(
      (0.14 * intensity + Math.random() * 0.08) * ACID_RAIN_VOLUME_SCALE,
      0.02,
      0.095,
    );
    const rate = 0.88 + Math.random() * 0.26;
    this.playSfx('acid_sizzle_metal', vol, rate);
    this.sizzleCount += 1;
    this.lastSizzleKind = 'metal';
  }

  public playAcidTankSizzle(intensity = 1.0): void {
    if (this.muted || !this.unlocked) return;
    const jitteredCooldown = ACID_TANK_SIZZLE_COOLDOWN_MS + Math.random() * 65;
    if (this.acidElapsedMs - this.lastTankSizzleMs < jitteredCooldown) return;
    this.lastTankSizzleMs = this.acidElapsedMs;

    const vol = Phaser.Math.Clamp(
      (0.24 * intensity + Math.random() * 0.08) * ACID_RAIN_VOLUME_SCALE,
      0.04,
      0.12,
    );
    const rate = 0.92 + Math.random() * 0.2;
    this.playSfx('acid_sizzle_tank', vol, rate);
    this.sizzleCount += 1;
    this.lastSizzleKind = 'tank';
  }

  public playAcidDamageSizzle(): void {
    if (this.muted || !this.unlocked) return;
    const rate = 0.96 + Math.random() * 0.08;
    this.playSfx('acid_damage_sizzle', 0.64, rate);
    this.sizzleCount += 1;
    this.lastSizzleKind = 'damage';
  }

  public resetAcidRainAudioStats(): void {
    this.sizzleCount = 0;
    this.lastSizzleKind = 'none';
    this.lastMetalSizzleMs = this.acidElapsedMs - 1000;
    this.lastTankSizzleMs = this.acidElapsedMs - 1000;
  }

  public getAcidRainAudioState(): AcidRainAudioState {
    const effectiveVol = this.acidRainVolume * this.sfxVolumeScale;
    const effectiveTarget = this.acidRainTargetVolume * this.sfxVolumeScale;
    return {
      active: this.acidRainActive,
      playing: Boolean(this.acidRainLoop?.isPlaying),
      volume: Number(effectiveVol.toFixed(4)),
      targetVolume: Number(effectiveTarget.toFixed(4)),
      sizzleCount: this.sizzleCount,
      lastSizzleKind: this.lastSizzleKind,
    };
  }

  public unlockAndStartAmbience(): void {
    const inMenu = this.bgmScreenMode === 'menu';
    const endJingleActive = this.isGameOverJingleActive();
    const battleVol = inMenu || endJingleActive ? 0 : this.getEffectiveBgmVolume();
    const menuVol = !inMenu || endJingleActive ? 0 : this.getEffectiveMenuMarchVolume();

    if (this.unlocked) {
      try {
        const mgr = this.scene.sound as Phaser.Sound.WebAudioSoundManager;
        if (mgr && 'context' in mgr && mgr.context && mgr.context.state === 'suspended') {
          void mgr.context.resume();
        }
      } catch {
        // Fallback if WebAudio manager unavailable
      }
      if (inMenu) {
        if (!endJingleActive && !this.menuMarchBgm.isActive()) {
          this.startMenuMarchBgm(menuVol);
        }
      } else if (!this.proceduralBgm.isRunning()) {
        const started = this.startProceduralBgm(battleVol);
        if (!started && this.ambience) {
          if (!this.ambience.isPlaying && !this.muted) {
            this.ambience.play({ loop: true, volume: battleVol });
          }
        }
      }
      this.syncAmbienceState();
      if (this.acidRainActive && !this.muted) {
        this.acidRainTargetVolume = ACID_RAIN_LOOP_TARGET_VOL;
        this.ensureAcidRainLoopPlaying();
      }
      return;
    }

    this.unlocked = true;
    try {
      const mgr = this.scene.sound as Phaser.Sound.WebAudioSoundManager;
      if (mgr && 'context' in mgr && mgr.context && mgr.context.state === 'suspended') {
        void mgr.context.resume();
      }
    } catch {
      // Fallback if WebAudio manager unavailable
    }

    if (inMenu && !endJingleActive) {
      this.startMenuMarchBgm(menuVol);
    } else {
      const proceduralStarted = this.startProceduralBgm(battleVol);
      if (!proceduralStarted && this.scene.cache.audio.exists('ambience')) {
        if (!this.ambience) {
          this.ambience = this.scene.sound.add('ambience', { loop: true, volume: battleVol }) as ControllableSound;
        }
        if (!this.ambience.isPlaying) {
          this.ambience.play({ loop: true, volume: battleVol });
        }
      }
    }
    this.syncAmbienceState();

    if (this.acidRainActive && !this.muted) {
      this.acidRainTargetVolume = ACID_RAIN_LOOP_TARGET_VOL;
      this.ensureAcidRainLoopPlaying();
    }
  }

  public playSfx(key: string, volume = 0.7, rate = 1.0): void {
    if (this.muted || !this.unlocked || this.sfxVolumeScale <= 0) return;
    if (!this.scene.cache.audio.exists(key)) return;
    const scaledVol = Phaser.Math.Clamp(volume * this.sfxVolumeScale, 0, 1);
    if (scaledVol <= 0.0005) return;
    this.scene.sound.play(key, { volume: scaledVol, rate });
  }

  public playCannonFire(volume = 0.78, rate = 1.0): void {
    if (this.muted || !this.unlocked || this.sfxVolumeScale <= 0) return;
    if (!this.scene.cache.audio.exists('cannon_fire')) return;

    try {
      const mgr = this.scene.sound as Phaser.Sound.WebAudioSoundManager;
      const ctx = mgr && 'context' in mgr ? mgr.context : undefined;
      const destination = (mgr && 'destination' in mgr ? mgr.destination : undefined) ?? ctx?.destination;
      const buffer = this.scene.cache.audio.get('cannon_fire') as AudioBuffer | undefined;

      if (
        ctx &&
        destination &&
        buffer &&
        typeof ctx.createBufferSource === 'function' &&
        typeof ctx.createConvolver === 'function' &&
        this.ensureCannonReverbBus(ctx, destination) &&
        this.cannonReverbMasterGain &&
        this.cannonReverbWetInput
      ) {
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        this.syncCannonReverbGain();

        const clampedVol = Phaser.Math.Clamp(volume, 0, 1);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.playbackRate.value = rate;

        // Dry punchy transient path
        const dryGain = ctx.createGain();
        dryGain.gain.value = clampedVol * 0.92;
        source.connect(dryGain);
        dryGain.connect(this.cannonReverbMasterGain);

        // Wet industrial scrap-yard reverb send
        const wetSend = ctx.createGain();
        wetSend.gain.value = clampedVol * 0.78;
        source.connect(wetSend);
        wetSend.connect(this.cannonReverbWetInput);

        source.onended = () => {
          try {
            source.disconnect();
            dryGain.disconnect();
            wetSend.disconnect();
          } catch {
            // Ignore cleanup errors
          }
        };

        source.start(0);
        return;
      }
    } catch {
      // Fall back to standard Phaser SFX playback if Web Audio routing fails
    }

    this.playSfx('cannon_fire', volume, rate);
  }

  public playTurretClick(nowMs: number): void {
    if (this.muted || !this.unlocked || this.sfxVolumeScale <= 0) return;
    if (nowMs - this.lastClickTime < 75) return;
    this.lastClickTime = nowMs;
    this.playSfx('turret_click', 0.28, 0.94 + Math.random() * 0.14);
  }

  public setEngineMoving(moving: boolean): void {
    if (!this.unlocked || this.muted || this.sfxVolumeScale <= 0) {
      this.stopEngine();
      return;
    }
    const vol = ENGINE_BASE_VOLUME * this.sfxVolumeScale;
    if (moving) {
      if (!this.engineSound && this.scene.cache.audio.exists('engine_loop')) {
        this.engineSound = this.scene.sound.add('engine_loop', { loop: true, volume: vol }) as ControllableSound;
      }
      if (this.engineSound) {
        this.applySoundVolume(this.engineSound, vol);
        if (!this.engineSound.isPlaying) {
          this.engineSound.play({ loop: true, volume: vol });
        }
      }
    } else {
      this.stopEngine();
    }
  }

  public stopEngine(): void {
    if (this.engineSound && this.engineSound.isPlaying) {
      this.engineSound.stop();
    }
  }

  public destroy(): void {
    this.victoryFanfare.destroy();
    this.defeatMarch.destroy();
    this.menuMarchBgm.destroy();
    this.proceduralBgm.destroy();
    this.disposeCannonReverbBus();
    this.stopEngine();
    if (this.engineSound) {
      this.engineSound.destroy();
      this.engineSound = undefined;
    }
    this.setAcidRainActive(false, true);
    if (this.acidRainLoop) {
      this.acidRainLoop.destroy();
      this.acidRainLoop = undefined;
    }
    if (this.ambience) {
      this.ambience.stop();
      this.ambience.destroy();
      this.ambience = undefined;
    }
  }
}
