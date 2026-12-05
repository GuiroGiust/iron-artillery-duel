import Phaser from 'phaser';

export class AudioController {
  private scene: Phaser.Scene;
  private muted = false;
  private unlocked = false;

  private ambience?: Phaser.Sound.BaseSound;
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
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public unlockAndStartAmbience(): void {
    if (this.unlocked) {
      if (this.ambience && !this.ambience.isPlaying && !this.muted) {
        this.ambience.play({ loop: true, volume: 0.34 });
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
        this.ambience = this.scene.sound.add('ambience', { loop: true, volume: 0.34 });
      }
      if (!this.ambience.isPlaying) {
        this.ambience.play({ loop: true, volume: 0.34 });
      }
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
