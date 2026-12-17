/**
 * Procedural Neutral Marching Band Percussion BGM for the Main Menu.
 *
 * Structure (108 BPM, 1 beat = ~0.5556s, 32-beat / 8-bar seamless loop):
 * - Pure marching band drumline percussion with a steady, neutral, disciplined tone
 *   (no triumphant brass or melodic fanfare).
 * - Crisp marching field-snare cadence (steady march rudiments, ghost drags, flams,
 *   subtle rim clicks in bars 5-6, and restrained 4-bar / 8-bar roll turnarounds).
 * - Muted tenor / field-tom pulse providing dry rhythmic depth.
 * - Grounded marching bass drum pulse on beats 1 and 3.
 *
 * Designed to run at a lower base volume than in-battle BGM while scaling
 * cleanly with the global BGM volume slider and BGM mute toggle.
 */

export interface MenuMarchState {
  active: boolean;
  volume: number;
}

interface DrumEvent {
  beat: number;
  kind:
    | 'bassdrum'
    | 'bassdrum_soft'
    | 'snare'
    | 'snare_ghost'
    | 'snare_flam'
    | 'snare_rim'
    | 'tenor_low'
    | 'tenor_mid';
  vel?: number;
}

const BPM = 100;
const BEAT_SEC = 60 / BPM; // 0.6s — steady, disciplined military parade tempo
const LOOP_BEATS = 32; // 8 bars of 4/4
const SCHEDULE_AHEAD_SEC = 0.25;

function buildNeutralPercussionCadence(): DrumEvent[] {
  const out: DrumEvent[] = [];

  for (let bar = 0; bar < 8; bar++) {
    const base = bar * 4;
    const isBSection = bar >= 4 && bar <= 5; // Bars 5-6: disciplined rim-click & muted tenor cadence
    const isTurnaround = bar === 3 || bar === 7;

    // 1. Grounded marching bass drum on beats 1 and 3
    out.push({ beat: base + 0.0, kind: 'bassdrum', vel: 0.94 });
    out.push({ beat: base + 2.0, kind: 'bassdrum', vel: 0.84 });
    if (bar === 3 || bar === 7) {
      out.push({ beat: base + 3.5, kind: 'bassdrum_soft', vel: 0.62 });
    }

    // 2. Dry low-pitched military field-tenor punctuation (restrained, serious)
    if (bar % 2 === 0) {
      out.push({ beat: base + 1.5, kind: 'tenor_low', vel: 0.56 });
    } else if (!isTurnaround) {
      out.push({ beat: base + 1.5, kind: 'tenor_low', vel: 0.54 });
      out.push({ beat: base + 3.5, kind: 'tenor_mid', vel: 0.52 });
    }

    // 3. Crisp disciplined military field-snare cadence
    if (isBSection) {
      // Bars 5-6: taut rim-clicks & quiet ghost drags
      out.push({ beat: base + 0.0, kind: 'snare_rim', vel: 0.72 });
      out.push({ beat: base + 0.5, kind: 'snare_ghost', vel: 0.36 });
      out.push({ beat: base + 1.0, kind: 'snare', vel: 0.68 });
      out.push({ beat: base + 1.5, kind: 'snare_ghost', vel: 0.38 });
      out.push({ beat: base + 2.0, kind: 'snare_rim', vel: 0.76 });
      out.push({ beat: base + 2.5, kind: 'snare_ghost', vel: 0.38 });
      out.push({ beat: base + 3.0, kind: 'snare', vel: 0.72 });
      out.push({ beat: base + 3.5, kind: 'snare_ghost', vel: 0.44 });
      out.push({ beat: base + 3.75, kind: 'snare_ghost', vel: 0.48 });
    } else {
      // Classic military field-snare march
      out.push({ beat: base + 0.0, kind: 'snare_flam', vel: 0.82 });
      out.push({ beat: base + 0.5, kind: 'snare_ghost', vel: 0.4 });
      out.push({ beat: base + 0.75, kind: 'snare_ghost', vel: 0.46 });
      out.push({ beat: base + 1.0, kind: 'snare', vel: 0.78 });
      out.push({ beat: base + 1.5, kind: 'snare_ghost', vel: 0.42 });
      out.push({ beat: base + 2.0, kind: 'snare', vel: 0.82 });
      out.push({ beat: base + 2.5, kind: 'snare_ghost', vel: 0.44 });

      if (isTurnaround) {
        // Tight military 4-bar / 8-bar press-roll turnaround
        out.push({ beat: base + 3.0, kind: 'snare', vel: 0.78 });
        out.push({ beat: base + 3.25, kind: 'snare_ghost', vel: 0.56 });
        out.push({ beat: base + 3.375, kind: 'snare_ghost', vel: 0.6 });
        out.push({ beat: base + 3.5, kind: 'snare_ghost', vel: 0.66 });
        out.push({ beat: base + 3.625, kind: 'snare_ghost', vel: 0.72 });
        out.push({ beat: base + 3.75, kind: 'snare', vel: 0.78 });
        out.push({ beat: base + 3.875, kind: 'snare', vel: 0.84 });
      } else {
        out.push({ beat: base + 2.75, kind: 'snare_ghost', vel: 0.48 });
        out.push({ beat: base + 3.0, kind: 'snare', vel: 0.76 });
        out.push({ beat: base + 3.5, kind: 'snare_ghost', vel: 0.46 });
        out.push({ beat: base + 3.75, kind: 'snare_ghost', vel: 0.52 });
      }
    }
  }

  return out;
}

const MARCH_DRUMS: readonly DrumEvent[] = buildNeutralPercussionCadence();

export class MenuMarchBgmPlayer {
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
  private targetVolume = 0;
  private startTimeSec = 0;
  private scheduledUpToBeat = 0;
  private schedulerTimer: number | null = null;

  public isActive(): boolean {
    return this.active;
  }

  public getState(): MenuMarchState {
    return {
      active: this.active,
      volume: Number(this.targetVolume.toFixed(4)),
    };
  }

  public start(ctx: AudioContext, destination: AudioNode, volume: number): boolean {
    if (this.active && this.ctx === ctx && this.masterGain) {
      this.setVolume(volume);
      return true;
    }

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
        masterGain.gain.linearRampToValueAtTime(clampedVol, now + 0.35);
      } else {
        masterGain.gain.setValueAtTime(0, now + 0.02);
      }

      const dryBus = ctx.createGain();
      dryBus.gain.setValueAtTime(0.92, now);
      dryBus.connect(masterGain);

      const reverbSend = ctx.createGain();
      reverbSend.gain.setValueAtTime(0.22, now);

      const reverbConvolver = ctx.createConvolver();
      reverbConvolver.normalize = true;
      reverbConvolver.buffer = this.buildCourtyardImpulse(ctx);

      const reverbReturn = ctx.createGain();
      reverbReturn.gain.setValueAtTime(0.32, now);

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
      this.targetVolume = clampedVol;
      this.startTimeSec = now + 0.05;
      this.scheduledUpToBeat = -0.001;

      this.scheduleAhead();

      this.schedulerTimer = window.setInterval(() => {
        this.scheduleAhead();
      }, 65);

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
      this.masterGain.gain.setTargetAtTime(clamped, now, 0.04);
    } catch {
      this.masterGain.gain.value = clamped;
    }
  }

  public update(_dt: number): void {
    if (!this.active) return;
    this.scheduleAhead();
  }

  private scheduleAhead(): void {
    if (!this.active || !this.ctx || !this.dryBus || !this.reverbSend) return;
    if (this.ctx.state === 'suspended') return;

    const now = this.ctx.currentTime;
    const horizonTime = now + SCHEDULE_AHEAD_SEC;
    const horizonBeat = (horizonTime - this.startTimeSec) / BEAT_SEC;
    if (horizonBeat <= this.scheduledUpToBeat) return;

    const fromBeat = this.scheduledUpToBeat;
    const toBeat = horizonBeat;

    const firstCycle = Math.max(0, Math.floor(Math.max(0, fromBeat) / LOOP_BEATS));
    const lastCycle = Math.floor(Math.max(0, toBeat) / LOOP_BEATS);

    for (let cycle = firstCycle; cycle <= lastCycle; cycle++) {
      const cycleStart = cycle * LOOP_BEATS;
      const localFrom = Math.max(-0.001, fromBeat - cycleStart);
      const localTo = Math.min(LOOP_BEATS - 0.0001, toBeat - cycleStart);
      if (localTo <= localFrom) continue;

      for (const d of MARCH_DRUMS) {
        if (d.beat > localFrom && d.beat <= localTo) {
          const t = Math.max(now + 0.004, this.startTimeSec + (cycleStart + d.beat) * BEAT_SEC);
          this.triggerDrum(t, d);
        }
      }
    }

    this.scheduledUpToBeat = toBeat;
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

  private triggerMarchSnare(time: number, vel: number, crisp: boolean): void {
    if (!this.ctx || !this.dryBus || !this.reverbSend || !this.noiseBuffer) return;
    const ctx = this.ctx;

    // 1. Taut snare wire rattle
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(crisp ? 2450 : 2050, time);
    bp.Q.setValueAtTime(0.9, time);

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1200, time);

    const env = ctx.createGain();
    const decay = crisp ? 0.088 : 0.052;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.23 * vel, time + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, time + decay);

    src.connect(bp);
    bp.connect(hp);
    hp.connect(env);
    env.connect(this.dryBus);
    env.connect(this.reverbSend);

    this.trackSource(src, [bp, hp, env]);
    src.start(time);
    src.stop(time + decay + 0.02);

    // 2. Crisp drumstick transient
    if (crisp) {
      const stick = ctx.createBufferSource();
      stick.buffer = this.noiseBuffer;

      const shp = ctx.createBiquadFilter();
      shp.type = 'highpass';
      shp.frequency.setValueAtTime(3000, time);

      const sEnv = ctx.createGain();
      sEnv.gain.setValueAtTime(0.0001, time);
      sEnv.gain.linearRampToValueAtTime(0.14 * vel, time + 0.0015);
      sEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.011);

      stick.connect(shp);
      shp.connect(sEnv);
      sEnv.connect(this.dryBus);
      this.trackSource(stick, [shp, sEnv]);
      stick.start(time);
      stick.stop(time + 0.018);
    }

    // 3. Damped sine shell punch (no hollow synth ring)
    const body = ctx.createOscillator();
    body.type = 'sine';
    body.frequency.setValueAtTime(212, time);
    body.frequency.exponentialRampToValueAtTime(166, time + 0.024);

    const bodyEnv = ctx.createGain();
    bodyEnv.gain.setValueAtTime(0.0001, time);
    bodyEnv.gain.linearRampToValueAtTime(0.085 * vel, time + 0.002);
    bodyEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.042);

    body.connect(bodyEnv);
    bodyEnv.connect(this.dryBus);
    this.trackSource(body, [bodyEnv]);
    body.start(time);
    body.stop(time + 0.052);
  }

  /**
   * Dry wooden stick-on-steel-rim click (filtered noise crack + damped metallic tick, no pitch-sweep blip).
   */
  private triggerSnareRim(time: number, vel: number): void {
    if (!this.ctx || !this.dryBus || !this.reverbSend || !this.noiseBuffer) return;
    const ctx = this.ctx;

    const crack = ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2650, time);
    bp.Q.setValueAtTime(2.2, time);

    const crackEnv = ctx.createGain();
    crackEnv.gain.setValueAtTime(0.0001, time);
    crackEnv.gain.linearRampToValueAtTime(0.18 * vel, time + 0.0015);
    crackEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.016);

    crack.connect(bp);
    bp.connect(crackEnv);
    crackEnv.connect(this.dryBus);
    crackEnv.connect(this.reverbSend);
    this.trackSource(crack, [bp, crackEnv]);
    crack.start(time);
    crack.stop(time + 0.024);

    // Subtle damped steel rim overtone (no pitch sweep)
    const rim = ctx.createOscillator();
    rim.type = 'sine';
    rim.frequency.setValueAtTime(1540, time);

    const rimEnv = ctx.createGain();
    rimEnv.gain.setValueAtTime(0.0001, time);
    rimEnv.gain.linearRampToValueAtTime(0.055 * vel, time + 0.001);
    rimEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.014);

    rim.connect(rimEnv);
    rimEnv.connect(this.dryBus);
    this.trackSource(rim, [rimEnv]);
    rim.start(time);
    rim.stop(time + 0.02);
  }

  /**
   * Grounded dry military field tenor tom (tight skin drop + stick tap).
   */
  private triggerMutedTenor(time: number, vel: number, mid: boolean): void {
    if (!this.ctx || !this.dryBus || !this.reverbSend) return;
    const ctx = this.ctx;

    const baseHz = mid ? 136 : 110;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseHz * 1.14, time);
    osc.frequency.exponentialRampToValueAtTime(baseHz, time + 0.022);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(mid ? 380 : 310, time);
    lp.Q.setValueAtTime(0.7, time);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.22 * vel, time + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.135);

    osc.connect(lp);
    lp.connect(env);
    env.connect(this.dryBus);
    env.connect(this.reverbSend);

    this.trackSource(osc, [lp, env]);
    osc.start(time);
    osc.stop(time + 0.155);

    if (this.noiseBuffer) {
      const tap = ctx.createBufferSource();
      tap.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1550, time);
      bp.Q.setValueAtTime(1.4, time);

      const tEnv = ctx.createGain();
      tEnv.gain.setValueAtTime(0.0001, time);
      tEnv.gain.linearRampToValueAtTime(0.09 * vel, time + 0.002);
      tEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.015);

      tap.connect(bp);
      bp.connect(tEnv);
      tEnv.connect(this.dryBus);
      this.trackSource(tap, [bp, tEnv]);
      tap.start(time);
      tap.stop(time + 0.022);
    }
  }

  private triggerDrum(time: number, ev: DrumEvent): void {
    if (!this.ctx || !this.dryBus || !this.reverbSend) return;
    const ctx = this.ctx;
    const vel = ev.vel ?? 0.75;

    if (ev.kind === 'bassdrum' || ev.kind === 'bassdrum_soft') {
      const isSoft = ev.kind === 'bassdrum_soft';
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isSoft ? 128 : 136, time);
      osc.frequency.exponentialRampToValueAtTime(isSoft ? 92 : 88, time + 0.032);
      osc.frequency.exponentialRampToValueAtTime(isSoft ? 88 : 84, time + (isSoft ? 0.18 : 0.24));

      const env = ctx.createGain();
      const decay = isSoft ? 0.18 : 0.24;
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime((isSoft ? 0.26 : 0.36) * vel, time + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, time + decay);

      osc.connect(env);
      env.connect(this.dryBus);
      env.connect(this.reverbSend);

      this.trackSource(osc, [env]);
      osc.start(time);
      osc.stop(time + decay + 0.03);

      if (this.noiseBuffer) {
        const mallet = ctx.createBufferSource();
        mallet.buffer = this.noiseBuffer;

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(isSoft ? 290 : 340, time);
        lp.Q.setValueAtTime(0.75, time);

        const mEnv = ctx.createGain();
        mEnv.gain.setValueAtTime(0.0001, time);
        mEnv.gain.linearRampToValueAtTime((isSoft ? 0.1 : 0.15) * vel, time + 0.004);
        mEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.044);

        mallet.connect(lp);
        lp.connect(mEnv);
        mEnv.connect(this.dryBus);
        this.trackSource(mallet, [lp, mEnv]);
        mallet.start(time);
        mallet.stop(time + 0.06);
      }
      return;
    }

    if (ev.kind === 'tenor_low') {
      this.triggerMutedTenor(time, vel, false);
      return;
    }

    if (ev.kind === 'tenor_mid') {
      this.triggerMutedTenor(time, vel, true);
      return;
    }

    if (ev.kind === 'snare') {
      this.triggerMarchSnare(time, vel, true);
      return;
    }

    if (ev.kind === 'snare_ghost') {
      this.triggerMarchSnare(time, vel * 0.6, false);
      return;
    }

    if (ev.kind === 'snare_rim') {
      this.triggerSnareRim(time, vel);
      return;
    }

    if (ev.kind === 'snare_flam') {
      this.triggerMarchSnare(Math.max(ctx.currentTime, time - 0.022), vel * 0.45, false);
      this.triggerMarchSnare(time, vel, true);
    }
  }

  private buildNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.6));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 0x5f3759df;
    for (let i = 0; i < length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      data[i] = (seed / 0xffffffff) * 2 - 1;
    }
    return buffer;
  }

  private buildCourtyardImpulse(ctx: AudioContext): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const durationSec = 0.9;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const impulse = ctx.createBuffer(2, length, sampleRate);
    let seed = 0x2b7e1516;
    const nextRand = (): number => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return (seed / 0xffffffff) * 2 - 1;
    };
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const env = (t < 0.01 ? t / 0.01 : 1) * Math.pow(1 - t / durationSec, 1.7) * Math.exp(-t * 3.8);
        lp += 0.24 * (nextRand() - lp);
        data[i] = lp * env * 0.52;
      }
    }
    return impulse;
  }

  public stop(immediate = false): void {
    const wasActive = this.active;
    this.active = false;

    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }

    if (wasActive && !immediate && this.ctx && this.masterGain) {
      try {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0, now, 0.02);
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
