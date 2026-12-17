/**
 * Procedural Solo Military Bugle Call for Defeat on the Game Over screen.
 *
 * Structure:
 * - Plays a single, brief, solemn 5-note Taps-inspired fallen-soldier bugle phrase
 *   in Concert Bb (F4 -> F4 -> Bb4 -> D5 -> Bb4, ~4.2s total + natural courtyard
 *   reverb decay).
 * - Strictly solo military brass: zero bass drum, zero snare, zero percussion,
 *   and zero looping.
 * - After the phrase finishes, leaves the player in complete silence while remaining
 *   active as the game-over audio state so battle/menu BGM stays muted until the
 *   player restarts or returns to the title screen.
 */

export interface DefeatMarchState {
  active: boolean;
  phase: 'idle' | 'call' | 'silence';
  loopCount: number;
  volume: number;
  trumpetActive: boolean;
  trumpetNotesTriggered: number;
}

interface BugleNote {
  startSec: number;
  durationSec: number;
  freqHz: number;
  vel: number;
  vibrato?: boolean;
}

const SCHEDULE_AHEAD_SEC = 0.25;

// Brief, recognizable 5-note Taps-inspired fallen-soldier bugle phrase in Concert Bb (~4.21s)
const DEFEAT_BUGLE_CALL: readonly BugleNote[] = [
  // Two solemn low pickup calls (F4 -> F4)
  { startSec: 0.0, durationSec: 0.42, freqHz: 349.23, vel: 0.72 },
  { startSec: 0.48, durationSec: 0.3, freqHz: 349.23, vel: 0.78 },
  // Held mournful tonic (Bb4)
  { startSec: 0.84, durationSec: 1.05, freqHz: 466.16, vel: 0.88, vibrato: true },
  // Poignant rising lament (D5)
  { startSec: 1.98, durationSec: 0.62, freqHz: 587.33, vel: 0.84 },
  // Final long, fading rest tone returning to Bb4, dissolving into silence
  { startSec: 2.66, durationSec: 1.55, freqHz: 466.16, vel: 0.8, vibrato: true },
];

const CALL_END_SEC =
  DEFEAT_BUGLE_CALL[DEFEAT_BUGLE_CALL.length - 1].startSec +
  DEFEAT_BUGLE_CALL[DEFEAT_BUGLE_CALL.length - 1].durationSec;

export class DefeatMarchPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private reverbConvolver: ConvolverNode | null = null;
  private reverbReturn: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private activeSources = new Set<AudioScheduledSourceNode>();
  private activeNodes = new Set<AudioNode>();

  private active = false;
  private phase: 'idle' | 'call' | 'silence' = 'idle';
  private targetVolume = 0;
  private trumpetActive = false;
  private trumpetNotesTriggered = 0;

  private startTimeSec = 0;
  private nextNoteIndex = 0;
  private elapsedSec = 0;
  private schedulerTimer: number | null = null;

  public isActive(): boolean {
    return this.active;
  }

  public getState(): DefeatMarchState {
    return {
      active: this.active,
      phase: this.phase,
      loopCount: 0,
      volume: Number(this.targetVolume.toFixed(4)),
      trumpetActive: this.trumpetActive,
      trumpetNotesTriggered: this.trumpetNotesTriggered,
    };
  }

  public start(ctx: AudioContext, destination: AudioNode, volume: number): boolean {
    this.stop(true);

    try {
      if (ctx.state === 'suspended') {
        void ctx.resume().then(() => {
          if (this.active) {
            this.scheduleAhead();
          }
        });
      }

      const now = ctx.currentTime;
      const clampedVol = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, now);
      if (clampedVol > 0.0001) {
        masterGain.gain.linearRampToValueAtTime(clampedVol, now + 0.03);
      } else {
        masterGain.gain.setValueAtTime(0, now + 0.02);
      }

      const dryBus = ctx.createGain();
      dryBus.gain.setValueAtTime(0.86, now);
      dryBus.connect(masterGain);

      const reverbSend = ctx.createGain();
      reverbSend.gain.setValueAtTime(0.58, now);

      const reverbConvolver = ctx.createConvolver();
      reverbConvolver.normalize = true;
      reverbConvolver.buffer = this.buildSomberYardImpulse(ctx);

      const reverbReturn = ctx.createGain();
      reverbReturn.gain.setValueAtTime(0.52, now);

      reverbSend.connect(reverbConvolver);
      reverbConvolver.connect(reverbReturn);
      reverbReturn.connect(masterGain);

      masterGain.connect(destination);

      this.ctx = ctx;
      this.masterGain = masterGain;
      this.dryBus = dryBus;
      this.reverbSend = reverbSend;
      this.reverbConvolver = reverbConvolver;
      this.reverbReturn = reverbReturn;
      this.noiseBuffer = this.buildNoiseBuffer(ctx);

      this.active = true;
      this.phase = 'call';
      this.targetVolume = clampedVol;
      this.trumpetActive = true;
      this.trumpetNotesTriggered = 0;
      this.startTimeSec = now + 0.05;
      this.nextNoteIndex = 0;
      this.elapsedSec = 0;

      this.scheduleAhead();

      if (this.nextNoteIndex < DEFEAT_BUGLE_CALL.length) {
        this.schedulerTimer = window.setInterval(() => {
          this.scheduleAhead();
        }, 60);
      }

      return true;
    } catch {
      this.stop(true);
      return false;
    }
  }

  public setVolume(volume: number): void {
    const clamped = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0;
    const prev = this.targetVolume;
    this.targetVolume = clamped;
    if (!this.active || !this.ctx || !this.masterGain) return;
    if (Math.abs(clamped - prev) < 0.0001) return;
    try {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.setTargetAtTime(clamped, now, 0.03);
    } catch {
      this.masterGain.gain.value = clamped;
    }
  }

  public update(dt: number): void {
    if (!this.active) return;
    const clampedDt = Math.max(0, Math.min(dt, 0.1));
    this.elapsedSec += clampedDt;
    this.updatePhaseFromElapsed();
    if (this.nextNoteIndex < DEFEAT_BUGLE_CALL.length) {
      this.scheduleAhead();
    }
  }

  private updatePhaseFromElapsed(): void {
    if (!this.active) return;
    let timeNow = this.elapsedSec;
    if (this.ctx && this.ctx.state === 'running') {
      const ctxElapsed = this.ctx.currentTime - this.startTimeSec;
      if (ctxElapsed > timeNow) {
        timeNow = ctxElapsed;
      }
    }
    if (timeNow >= CALL_END_SEC) {
      this.trumpetActive = false;
      this.phase = 'silence';
    } else {
      this.trumpetActive = true;
      this.phase = 'call';
    }
  }

  private scheduleAhead(): void {
    if (!this.active || !this.ctx || !this.dryBus || !this.reverbSend) return;
    if (this.ctx.state === 'suspended') return;
    if (this.nextNoteIndex >= DEFEAT_BUGLE_CALL.length) {
      this.clearSchedulerTimer();
      return;
    }

    const now = this.ctx.currentTime;
    const horizonSec = now + SCHEDULE_AHEAD_SEC - this.startTimeSec;

    while (this.nextNoteIndex < DEFEAT_BUGLE_CALL.length) {
      const note = DEFEAT_BUGLE_CALL[this.nextNoteIndex];
      if (note.startSec > horizonSec) break;

      const t = Math.max(now + 0.004, this.startTimeSec + note.startSec);
      this.triggerSolemnTrumpetNote(t, note.durationSec, note.freqHz, note.vel, Boolean(note.vibrato));
      this.trumpetNotesTriggered += 1;
      this.nextNoteIndex += 1;
    }

    if (this.nextNoteIndex >= DEFEAT_BUGLE_CALL.length) {
      this.clearSchedulerTimer();
    }

    this.updatePhaseFromElapsed();
  }

  private clearSchedulerTimer(): void {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  private trackSource<T extends AudioScheduledSourceNode>(src: T, cleanupNodes: AudioNode[]): T {
    this.activeSources.add(src);
    for (const n of cleanupNodes) {
      this.activeNodes.add(n);
    }
    src.onended = () => {
      this.activeSources.delete(src);
      for (const n of cleanupNodes) {
        this.activeNodes.delete(n);
        try {
          n.disconnect();
        } catch {
          // Ignore cleanup errors
        }
      }
      try {
        src.disconnect();
      } catch {
        // Ignore cleanup errors
      }
    };
    return src;
  }

  /**
   * Solemn solo military bugle/trumpet voice:
   * warm dual sawtooth oscillators + triangle core, muted brass bell formant,
   * gentle legato lowpass contour, soft breath onset, and slow dignified vibrato
   * on held notes so the phrase lingers respectfully into silence.
   */
  private triggerSolemnTrumpetNote(
    time: number,
    durationSec: number,
    freqHz: number,
    vel: number,
    withVibrato: boolean,
  ): void {
    if (!this.ctx || !this.dryBus || !this.reverbSend) return;
    const ctx = this.ctx;

    const attack = Math.min(0.055, Math.max(0.032, durationSec * 0.12));
    const release = Math.min(0.32, Math.max(0.09, durationSec * 0.28));
    const sustainEnd = time + Math.max(attack + 0.03, durationSec - release);
    const stopTime = time + durationSec + 0.06;

    // 1. Warm brass bell formant & melancholic lowpass contour
    const bellFormant = ctx.createBiquadFilter();
    bellFormant.type = 'peaking';
    bellFormant.frequency.setValueAtTime(1150, time);
    bellFormant.Q.setValueAtTime(1.6, time);
    bellFormant.gain.setValueAtTime(3.2, time);

    const brassLp = ctx.createBiquadFilter();
    brassLp.type = 'lowpass';
    brassLp.Q.setValueAtTime(1.25, time);
    brassLp.frequency.setValueAtTime(540, time);
    brassLp.frequency.exponentialRampToValueAtTime(Math.min(2600, freqHz * 3.8), time + attack + 0.035);
    brassLp.frequency.exponentialRampToValueAtTime(Math.min(1850, freqHz * 2.6), time + attack + 0.16);
    brassLp.frequency.setValueAtTime(Math.min(1750, freqHz * 2.45), sustainEnd);
    brassLp.frequency.exponentialRampToValueAtTime(620, time + durationSec);

    const env = ctx.createGain();
    const peakGain = 0.25 * vel;
    const sustainGain = peakGain * 0.82;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peakGain, time + attack);
    env.gain.linearRampToValueAtTime(sustainGain, time + attack + 0.1);
    env.gain.setValueAtTime(sustainGain, sustainEnd);
    env.gain.exponentialRampToValueAtTime(0.0001, time + durationSec);

    const wetSend = ctx.createGain();
    wetSend.gain.setValueAtTime(0.72, time);

    bellFormant.connect(brassLp);
    brassLp.connect(env);
    env.connect(this.dryBus);
    env.connect(wetSend);
    wetSend.connect(this.reverbSend);

    // 2. Solo bugle oscillator ensemble (primary sawtooth + soft detuned saw + warm triangle core)
    const sawMain = ctx.createOscillator();
    sawMain.type = 'sawtooth';
    sawMain.frequency.setValueAtTime(freqHz * 0.995, time);
    sawMain.frequency.exponentialRampToValueAtTime(freqHz, time + 0.03);

    const sawMainGain = ctx.createGain();
    sawMainGain.gain.setValueAtTime(0.62, time);
    sawMain.connect(sawMainGain);
    sawMainGain.connect(bellFormant);

    const sawDetune = ctx.createOscillator();
    sawDetune.type = 'sawtooth';
    sawDetune.frequency.setValueAtTime(freqHz * 1.0018, time);
    const sawDetuneGain = ctx.createGain();
    sawDetuneGain.gain.setValueAtTime(0.24, time);
    sawDetune.connect(sawDetuneGain);
    sawDetuneGain.connect(bellFormant);

    const triCore = ctx.createOscillator();
    triCore.type = 'triangle';
    triCore.frequency.setValueAtTime(freqHz, time);
    const triCoreGain = ctx.createGain();
    triCoreGain.gain.setValueAtTime(0.32, time);
    triCore.connect(triCoreGain);
    triCoreGain.connect(bellFormant);

    const cleanupShared: AudioNode[] = [bellFormant, brassLp, env, wetSend, sawMainGain];

    if (withVibrato && durationSec > 0.5) {
      const vibOsc = ctx.createOscillator();
      vibOsc.type = 'sine';
      vibOsc.frequency.setValueAtTime(4.6, time);

      const vibGain = ctx.createGain();
      vibGain.gain.setValueAtTime(0.0001, time);
      vibGain.gain.setValueAtTime(0.0001, time + 0.28);
      vibGain.gain.linearRampToValueAtTime(freqHz * 0.0034, time + 0.58);
      vibGain.gain.setValueAtTime(freqHz * 0.0034, sustainEnd);
      vibGain.gain.linearRampToValueAtTime(0.0001, time + durationSec);

      vibOsc.connect(vibGain);
      vibGain.connect(sawMain.frequency);
      vibGain.connect(sawDetune.frequency);
      this.trackSource(vibOsc, [vibGain]);
      vibOsc.start(time);
      vibOsc.stop(stopTime);
    }

    this.trackSource(sawMain, cleanupShared);
    this.trackSource(sawDetune, [sawDetuneGain]);
    this.trackSource(triCore, [triCoreGain]);

    sawMain.start(time);
    sawDetune.start(time);
    triCore.start(time);
    sawMain.stop(stopTime);
    sawDetune.stop(stopTime);
    triCore.stop(stopTime);

    // 3. Soft brass breath onset articulation
    if (this.noiseBuffer) {
      const puff = ctx.createBufferSource();
      puff.buffer = this.noiseBuffer;

      const puffBp = ctx.createBiquadFilter();
      puffBp.type = 'bandpass';
      puffBp.frequency.setValueAtTime(1450, time);
      puffBp.Q.setValueAtTime(1.8, time);

      const puffEnv = ctx.createGain();
      puffEnv.gain.setValueAtTime(0.0001, time);
      puffEnv.gain.linearRampToValueAtTime(0.028 * vel, time + 0.008);
      puffEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.032);

      puff.connect(puffBp);
      puffBp.connect(puffEnv);
      puffEnv.connect(this.dryBus);
      this.trackSource(puff, [puffBp, puffEnv]);
      puff.start(time);
      puff.stop(time + 0.045);
    }
  }

  private buildNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.4));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 0x3c6ef372;
    for (let i = 0; i < length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      data[i] = (seed / 0xffffffff) * 2 - 1;
    }
    return buffer;
  }

  private buildSomberYardImpulse(ctx: AudioContext): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const durationSec = 1.65;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const impulse = ctx.createBuffer(2, length, sampleRate);
    let seed = 0x7a2b9c15;
    const nextRand = (): number => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return (seed / 0xffffffff) * 2 - 1;
    };
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const env = (t < 0.018 ? t / 0.018 : 1) * Math.pow(1 - t / durationSec, 1.55) * Math.exp(-t * 2.15);
        lp += 0.16 * (nextRand() - lp);
        data[i] = lp * env * 0.65;
      }
    }
    return impulse;
  }

  public stop(immediate = false): void {
    const wasActive = this.active;
    this.active = false;
    this.phase = 'idle';
    this.trumpetActive = false;
    this.trumpetNotesTriggered = 0;
    this.nextNoteIndex = 0;

    this.clearSchedulerTimer();

    if (wasActive && !immediate && this.ctx && this.masterGain) {
      try {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0, now, 0.025);
      } catch {
        // Ignore ramp errors
      }
    }

    for (const src of this.activeSources) {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        // Ignore teardown errors
      }
    }
    this.activeSources.clear();

    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        // Ignore teardown errors
      }
    }
    this.activeNodes.clear();

    const persistent: (AudioNode | null)[] = [
      this.dryBus,
      this.reverbSend,
      this.reverbConvolver,
      this.reverbReturn,
      this.masterGain,
    ];
    for (const n of persistent) {
      if (!n) continue;
      try {
        n.disconnect();
      } catch {
        // Ignore teardown errors
      }
    }

    this.ctx = null;
    this.masterGain = null;
    this.dryBus = null;
    this.reverbSend = null;
    this.reverbConvolver = null;
    this.reverbReturn = null;
    this.noiseBuffer = null;
  }

  public destroy(): void {
    this.stop(true);
  }
}
