import Phaser from 'phaser';
import { AcidRainAudioState } from './types';

const BGM_PREVIOUS_FULL_VOLUME = 0.34;
const BGM_DEFAULT_VOLUME_SCALE = 0.5;
const SFX_DEFAULT_VOLUME_SCALE = 1.0;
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

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.scene.sound.mute = muted;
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
    if (this.muted || this.bgmMuted) return 0;
    return Number((BGM_PREVIOUS_FULL_VOLUME * this.bgmVolumeScale).toFixed(4));
  }

  public getSfxVolume(): number {
    return this.sfxVolumeScale;
  }

  public setSfxVolume(scale: number): void {
    const clamped = Phaser.Math.Clamp(Number.isFinite(scale) ? scale : SFX_DEFAULT_VOLUME_SCALE, 0, 1);
    this.sfxVolumeScale = Number(clamped.toFixed(4));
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

  private syncAmbienceState(): void {
    if (!this.ambience) return;
    const targetVol = this.getEffectiveBgmVolume();
    this.applySoundVolume(this.ambience, targetVol);
    this.applySoundMute(this.ambience, this.bgmMuted || this.muted || this.bgmVolumeScale <= 0);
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
    const vol = this.getEffectiveBgmVolume();
    if (this.unlocked) {
      try {
        const mgr = this.scene.sound as Phaser.Sound.WebAudioSoundManager;
        if (mgr && 'context' in mgr && mgr.context && mgr.context.state === 'suspended') {
          void mgr.context.resume();
        }
      } catch {
        // Fallback if WebAudio manager unavailable
      }
      if (this.ambience) {
        if (!this.ambience.isPlaying && !this.muted) {
          this.ambience.play({ loop: true, volume: vol });
        }
        this.syncAmbienceState();
      }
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

    if (this.scene.cache.audio.exists('ambience')) {
      if (!this.ambience) {
        this.ambience = this.scene.sound.add('ambience', { loop: true, volume: vol }) as ControllableSound;
      }
      if (!this.ambience.isPlaying) {
        this.ambience.play({ loop: true, volume: vol });
      }
      this.syncAmbienceState();
    }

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
