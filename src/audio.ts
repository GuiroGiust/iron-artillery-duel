import Phaser from 'phaser';

const BGM_PREVIOUS_FULL_VOLUME = 0.34;
const BGM_DEFAULT_VOLUME_SCALE = 0.5;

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
  private unlocked = false;

  private ambience?: ControllableSound;
  private engineSound?: Phaser.Sound.BaseSound;
  private lastClickTime = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.scene.sound.mute = muted;
    if (muted) {
      this.stopEngine();
    } else {
      this.syncAmbienceState();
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

  public getEffectiveBgmVolume(): number {
    return Number((BGM_PREVIOUS_FULL_VOLUME * this.bgmVolumeScale).toFixed(4));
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
    if (typeof this.ambience.setVolume === 'function') {
      this.ambience.setVolume(targetVol);
    } else if ('volume' in this.ambience) {
      this.ambience.volume = targetVol;
    }
    if (typeof this.ambience.setMute === 'function') {
      this.ambience.setMute(this.bgmMuted);
    } else if ('mute' in this.ambience) {
      this.ambience.mute = this.bgmMuted;
    }
  }

  public unlockAndStartAmbience(): void {
    const vol = this.getEffectiveBgmVolume();
    if (this.unlocked) {
      if (this.ambience) {
        if (!this.ambience.isPlaying && !this.muted) {
          this.ambience.play({ loop: true, volume: vol });
        }
        this.syncAmbienceState();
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
  }

  public playSfx(key: string, volume = 0.7, rate = 1.0): void {
    if (this.muted || !this.unlocked) return;
    if (!this.scene.cache.audio.exists(key)) return;
    this.scene.sound.play(key, { volume, rate });
  }

  public playTurretClick(nowMs: number): void {
    if (this.muted || !this.unlocked) return;
    if (nowMs - this.lastClickTime < 75) return;
    this.lastClickTime = nowMs;
    this.playSfx('turret_click', 0.28, 0.94 + Math.random() * 0.14);
  }

  public setEngineMoving(moving: boolean): void {
    if (!this.unlocked || this.muted) {
      this.stopEngine();
      return;
    }
    if (moving) {
      if (!this.engineSound && this.scene.cache.audio.exists('engine_loop')) {
        this.engineSound = this.scene.sound.add('engine_loop', { loop: true, volume: 0.32 });
      }
      if (this.engineSound && !this.engineSound.isPlaying) {
        this.engineSound.play({ loop: true, volume: 0.32 });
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
    if (this.ambience) {
      this.ambience.stop();
      this.ambience.destroy();
      this.ambience = undefined;
    }
  }
}
