/**
 * Grounded, Serious Military Victory Drumline Jingle & Looping Cadence.
 *
 * Structure (112 BPM, 1 beat = ~0.5357s):
 * - Section A (Opening Military Snare Roll-In & Ceremonial Parade Flourish, 8 beats / 2 bars):
 *   Tight accelerating field-snare roll into commanding bass-drum + snare-flam +
 *   marching crash cymbal strikes and muscular low field-tom fills.
 * - Section B (Seamless Looping Military Victory Cadence, 16 beats / 4 bars):
 *   Disciplined, triumphant military drum corps cadence: grounded ~90Hz marching
 *   bass drum, crisp wire field snare with flams and bar-4 roll turnaround, deep
 *   taut field toms, and metallic marching hand-cymbal crashes/chokes.
 *
 * Pure serious military percussion (no comical/bouncy toy bells or synth blips),
 * looping cleanly while on the Victory Game Over screen.
 */

export interface VictoryFanfareState {
  active: boolean;
  phase: 'idle' | 'intro' | 'loop';
  loopCount: number;
  volume: number;
  trumpetActive: boolean;
  trumpetNotesTriggered: number;
  trumpetVolumeScale: number;
}

interface DrumEvent {
  beat: number;
  kind:
    | 'bassdrum'
    | 'snare'
    | 'snare_ghost'
    | 'snare_flam'
    | 'tom_low'
    | 'tom_mid'
    | 'tom_high'
    | 'crash'
    | 'cymbal_choke';
  vel?: number;
}

interface TrumpetNote {
  beat: number;
  durationBeats: number;
  freqHz: number;
  vel: number;
  harmonyHz?: number;
  vibrato?: boolean;
}

const BPM = 112;
const BEAT_SEC = 60 / BPM; // ~0.5357s — proud, resolute military parade tempo
const INTRO_BEATS = 8;
const LOOP_BEATS = 16;
const SCHEDULE_AHEAD_SEC = 0.24;
const TRUMPET_END_BEAT = 4.75;
const VICTORY_TRUMPET_VOLUME_SCALE = 0.85; // 15% quieter than original trumpet fanfare gain

// Short, crisp military honors trumpet call in Concert Bb Major (~2.5s total)
// Plays once right as the Victory pop-up appears, leading into the looping drumline.
const INTRO_TRUMPET: readonly TrumpetNote[] = [
  // Crisp double-tongued military bugle pickup over the opening snare roll
  { beat: 0.5, durationBeats: 0.22, freqHz: 349.23, vel: 0.78 }, // F4
  { beat: 0.75, durationBeats: 0.22, freqHz: 466.16, vel: 0.84 }, // Bb4
  // Authoritative downbeat on Beat 1
  { beat: 1.0, durationBeats: 0.68, freqHz: 466.16, vel: 0.96, harmonyHz: 349.23 }, // Bb4 (+ F4)
  // Crisp military dotted figure climbing the harmonic series
  { beat: 1.75, durationBeats: 0.22, freqHz: 349.23, vel: 0.8 }, // F4
  { beat: 2.0, durationBeats: 0.42, freqHz: 466.16, vel: 0.9 }, // Bb4
  { beat: 2.5, durationBeats: 0.42, freqHz: 587.33, vel: 0.94, harmonyHz: 466.16 }, // D5 (+ Bb4)
  // Commanding high bugle climax held with stately poise
  { beat: 3.0, durationBeats: 1.55, freqHz: 698.46, vel: 1.0, harmonyHz: 587.33, vibrato: true }, // F5 (+ D5)
];

// === SECTION A: COMMANDING MILITARY VICTORY FLOURISH (8 BEATS / 2 BARS) ===
const INTRO_DRUMS: readonly DrumEvent[] = [
  // Tight accelerating field-snare press roll into beat 1
  { beat: 0.0, kind: 'snare_ghost', vel: 0.42 },
  { beat: 0.125, kind: 'snare_ghost', vel: 0.48 },
  { beat: 0.25, kind: 'snare_ghost', vel: 0.56 },
  { beat: 0.375, kind: 'snare_ghost', vel: 0.64 },
  { beat: 0.5, kind: 'snare', vel: 0.74 },
  { beat: 0.625, kind: 'snare_ghost', vel: 0.7 },
  { beat: 0.75, kind: 'snare', vel: 0.8 },
  { beat: 0.875, kind: 'snare', vel: 0.88 },

  // Beat 1..4: authoritative parade downbeat + grounded field-tom cadence
  { beat: 1.0, kind: 'bassdrum', vel: 0.98 },
  { beat: 1.0, kind: 'snare_flam', vel: 0.92 },
  { beat: 1.0, kind: 'crash', vel: 0.62 },
  { beat: 1.5, kind: 'snare', vel: 0.72 },
  { beat: 2.0, kind: 'bassdrum', vel: 0.9 },
  { beat: 2.0, kind: 'snare', vel: 0.84 },
  { beat: 2.0, kind: 'cymbal_choke', vel: 0.56 },
  { beat: 2.5, kind: 'tom_mid', vel: 0.74 },
  { beat: 2.75, kind: 'tom_low', vel: 0.78 },
  { beat: 3.0, kind: 'bassdrum', vel: 0.94 },
  { beat: 3.0, kind: 'snare_flam', vel: 0.88 },
  { beat: 3.5, kind: 'snare_ghost', vel: 0.66 },
  { beat: 3.625, kind: 'snare_ghost', vel: 0.72 },
  { beat: 3.75, kind: 'snare', vel: 0.8 },
  { beat: 3.875, kind: 'snare', vel: 0.86 },

  // Beat 4..8: resolute double-accent victory cadence into main loop
  { beat: 4.0, kind: 'bassdrum', vel: 1.0 },
  { beat: 4.0, kind: 'snare_flam', vel: 0.94 },
  { beat: 4.0, kind: 'crash', vel: 0.7 },
  { beat: 4.5, kind: 'snare', vel: 0.74 },
  { beat: 5.0, kind: 'bassdrum', vel: 0.88 },
  { beat: 5.0, kind: 'cymbal_choke', vel: 0.6 },
  { beat: 5.25, kind: 'tom_high', vel: 0.72 },
  { beat: 5.5, kind: 'tom_mid', vel: 0.76 },
  { beat: 5.75, kind: 'tom_low', vel: 0.82 },
  { beat: 6.0, kind: 'bassdrum', vel: 0.98 },
  { beat: 6.0, kind: 'snare_flam', vel: 0.92 },
  { beat: 6.0, kind: 'crash', vel: 0.6 },
  { beat: 6.5, kind: 'bassdrum', vel: 0.8 },
  { beat: 7.0, kind: 'snare', vel: 0.82 },
  { beat: 7.25, kind: 'snare_ghost', vel: 0.66 },
  { beat: 7.5, kind: 'snare', vel: 0.84 },
  { beat: 7.75, kind: 'snare', vel: 0.9 },
];

// === SECTION B: SEAMLESS LOOPING MILITARY VICTORY CADENCE (16 BEATS / 4 BARS) ===
function buildVictoryPercussionLoop(): DrumEvent[] {
  const out: DrumEvent[] = [];

  for (let bar = 0; bar < 4; bar++) {
    const base = bar * 4;

    // 1. Commanding grounded marching bass drum
    out.push({ beat: base + 0.0, kind: 'bassdrum', vel: 0.96 });
    out.push({ beat: base + 2.0, kind: 'bassdrum', vel: 0.88 });
    if (bar === 1 || bar === 3) {
      out.push({ beat: base + 3.0, kind: 'bassdrum', vel: 0.82 });
      out.push({ beat: base + 3.5, kind: 'bassdrum', vel: 0.74 });
    } else {
      out.push({ beat: base + 1.5, kind: 'bassdrum', vel: 0.66 });
    }

    // 2. Disciplined marching hand-cymbal crashes & chokes
    if (bar === 0 || bar === 2) {
      out.push({ beat: base + 0.0, kind: 'crash', vel: 0.46 });
    }
    out.push({ beat: base + 1.0, kind: 'cymbal_choke', vel: 0.52 });
    out.push({ beat: base + 3.0, kind: 'cymbal_choke', vel: 0.54 });

    // 3. Crisp military field-snare cadence
    out.push({ beat: base + 0.0, kind: 'snare_flam', vel: 0.88 });
    out.push({ beat: base + 0.5, kind: 'snare_ghost', vel: 0.48 });
    out.push({ beat: base + 0.75, kind: 'snare', vel: 0.7 });
    out.push({ beat: base + 1.0, kind: 'snare', vel: 0.84 });
    out.push({ beat: base + 1.5, kind: 'snare_ghost', vel: 0.52 });
    out.push({ beat: base + 2.0, kind: 'snare_flam', vel: 0.88 });
    out.push({ beat: base + 2.5, kind: 'snare_ghost', vel: 0.52 });

    // 4. Muscular low/mid/high military field-tom fills
    if (bar === 0) {
      out.push({ beat: base + 2.75, kind: 'snare_ghost', vel: 0.56 });
      out.push({ beat: base + 3.0, kind: 'snare', vel: 0.82 });
      out.push({ beat: base + 3.5, kind: 'tom_mid', vel: 0.72 });
      out.push({ beat: base + 3.75, kind: 'tom_low', vel: 0.76 });
    } else if (bar === 1) {
      out.push({ beat: base + 3.0, kind: 'tom_high', vel: 0.72 });
      out.push({ beat: base + 3.25, kind: 'tom_mid', vel: 0.76 });
      out.push({ beat: base + 3.5, kind: 'tom_low', vel: 0.8 });
      out.push({ beat: base + 3.75, kind: 'snare', vel: 0.82 });
    } else if (bar === 2) {
      out.push({ beat: base + 2.75, kind: 'tom_mid', vel: 0.7 });
      out.push({ beat: base + 3.0, kind: 'snare_flam', vel: 0.86 });
      out.push({ beat: base + 3.5, kind: 'snare', vel: 0.74 });
      out.push({ beat: base + 3.75, kind: 'snare_ghost', vel: 0.62 });
    } else {
      // Bar 4: disciplined military snare roll turnaround into Bar 1
      out.push({ beat: base + 3.0, kind: 'snare', vel: 0.84 });
      out.push({ beat: base + 3.25, kind: 'snare_ghost', vel: 0.66 });
      out.push({ beat: base + 3.375, kind: 'snare_ghost', vel: 0.72 });
      out.push({ beat: base + 3.5, kind: 'snare_ghost', vel: 0.76 });
      out.push({ beat: base + 3.625, kind: 'snare_ghost', vel: 0.8 });
      out.push({ beat: base + 3.75, kind: 'snare', vel: 0.86 });
      out.push({ beat: base + 3.875, kind: 'snare', vel: 0.92 });
    }
  }

  return out;
}

const LOOP_DRUMS: readonly DrumEvent[] = buildVictoryPercussionLoop();

export class VictoryFanfarePlayer {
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
  private phase: 'idle' | 'intro' | 'loop' = 'idle';
  private loopCount = 0;
  private targetVolume = 0;
  private trumpetActive = false;
  private trumpetNotesTriggered = 0;

  private startTimeSec = 0;
  private scheduledUpToBeat = 0;
  private elapsedSec = 0;
  private schedulerTimer: number | null = null;

  public isActive(): boolean {
    return this.active;
  }

  public getState(): VictoryFanfareState {
    return {
      active: this.active,
      phase: this.phase,
      loopCount: this.loopCount,
      volume: Number(this.targetVolume.toFixed(4)),
      trumpetActive: this.trumpetActive,
      trumpetNotesTriggered: this.trumpetNotesTriggered,
      trumpetVolumeScale: VICTORY_TRUMPET_VOLUME_SCALE,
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
      const masterGain = ctx.createGain();
      const clampedVol = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0;
      masterGain.gain.setValueAtTime(0.0001, now);
      if (clampedVol > 0.0001) {
        masterGain.gain.linearRampToValueAtTime(clampedVol, now + 0.025);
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
      reverbConvolver.buffer = this.buildParadeGroundImpulse(ctx);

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
      this.phase = 'intro';
      this.loopCount = 0;
      this.targetVolume = clampedVol;
      this.trumpetActive = true;
      this.trumpetNotesTriggered = 0;
      this.startTimeSec = now + 0.04;
      this.scheduledUpToBeat = -0.001;
      this.elapsedSec = 0;

      this.scheduleAhead();

      this.schedulerTimer = window.setInterval(() => {
        this.scheduleAhead();
      }, 60);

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
      this.masterGain.gain.setTargetAtTime(clamped, now, 0.025);
    } catch {
      this.masterGain.gain.value = clamped;
    }
  }

  public update(dt: number): void {
    if (!this.active) return;
    const clampedDt = Math.max(0, Math.min(dt, 0.1));
    this.elapsedSec += clampedDt;
    this.updatePhaseFromElapsed();
    this.scheduleAhead();
  }

  private updatePhaseFromElapsed(): void {
    if (!this.active) return;
    let beatNow = this.elapsedSec / BEAT_SEC;
    if (this.ctx && this.ctx.state === 'running') {
      const ctxBeats = (this.ctx.currentTime - this.startTimeSec) / BEAT_SEC;
      if (ctxBeats > beatNow) {
        beatNow = ctxBeats;
      }
    }
    this.trumpetActive = beatNow < TRUMPET_END_BEAT;
    if (beatNow >= INTRO_BEATS) {
      this.phase = 'loop';
      this.loopCount = Math.max(1, Math.floor((beatNow - INTRO_BEATS) / LOOP_BEATS) + 1);
    } else {
      this.phase = 'intro';
      this.loopCount = 0;
    }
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

    // 1. Opening Military Trumpet Fanfare & Drumline Flourish (beats 0..INTRO_BEATS)
    if (fromBeat < INTRO_BEATS) {
      const introTo = Math.min(toBeat, INTRO_BEATS - 0.0001);
      this.scheduleTrumpet(fromBeat, introTo);
      this.scheduleDrums(0, fromBeat, introTo, INTRO_DRUMS);
    }

    // 2. Seamless Looping Military Victory Cadence (beats INTRO_BEATS..infinity)
    if (toBeat >= INTRO_BEATS) {
      const firstCycle = Math.max(0, Math.floor((Math.max(fromBeat, INTRO_BEATS) - INTRO_BEATS) / LOOP_BEATS));
      const lastCycle = Math.floor((toBeat - INTRO_BEATS) / LOOP_BEATS);
      for (let cycle = firstCycle; cycle <= lastCycle; cycle++) {
        const cycleStartBeat = INTRO_BEATS + cycle * LOOP_BEATS;
        const localFrom = Math.max(-0.001, fromBeat - cycleStartBeat);
        const localTo = Math.min(LOOP_BEATS - 0.0001, toBeat - cycleStartBeat);
        if (localTo > localFrom) {
          this.scheduleDrums(cycleStartBeat, localFrom, localTo, LOOP_DRUMS);
        }
      }
    }

    this.scheduledUpToBeat = toBeat;
    this.updatePhaseFromElapsed();
  }

  private scheduleTrumpet(localFrom: number, localTo: number): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const note of INTRO_TRUMPET) {
      if (note.beat > localFrom && note.beat <= localTo) {
        const t = Math.max(now + 0.004, this.startTimeSec + note.beat * BEAT_SEC);
        const durSec = Math.max(0.06, note.durationBeats * BEAT_SEC);
        this.triggerTrumpetVoice(t, durSec, note.freqHz, note.vel, Boolean(note.vibrato));
        if (note.harmonyHz) {
          this.triggerTrumpetVoice(t + 0.006, durSec * 0.96, note.harmonyHz, note.vel * 0.44, false);
        }
        this.trumpetNotesTriggered += 1;
      }
    }
  }

  /**
   * Grounded military brass trumpet voice:
   * dual slightly detuned sawtooth oscillators + warm triangle core, dynamic
   * lip-tonguing lowpass envelope, brass bell formant peak (~1250 Hz), brief
   * breath articulation, and optional dignified delayed vibrato on the final note.
   */
  private triggerTrumpetVoice(
    time: number,
    durationSec: number,
    freqHz: number,
    vel: number,
    withVibrato: boolean,
  ): void {
    if (!this.ctx || !this.dryBus || !this.reverbSend) return;
    const ctx = this.ctx;

    const attack = 0.022;
    const release = Math.min(0.16, Math.max(0.055, durationSec * 0.24));
    const sustainEnd = time + Math.max(attack + 0.02, durationSec - release);
    const stopTime = time + durationSec + 0.05;

    // 1. Brass bell formant & dynamic lip-attack lowpass filter
    const bellFormant = ctx.createBiquadFilter();
    bellFormant.type = 'peaking';
    bellFormant.frequency.setValueAtTime(1250, time);
    bellFormant.Q.setValueAtTime(1.8, time);
    bellFormant.gain.setValueAtTime(4.2, time);

    const brassLp = ctx.createBiquadFilter();
    brassLp.type = 'lowpass';
    brassLp.Q.setValueAtTime(1.5, time);
    brassLp.frequency.setValueAtTime(680, time);
    brassLp.frequency.exponentialRampToValueAtTime(Math.min(3400, freqHz * 5.2), time + attack + 0.014);
    brassLp.frequency.exponentialRampToValueAtTime(Math.min(2450, freqHz * 3.8), time + attack + 0.11);
    brassLp.frequency.setValueAtTime(Math.min(2350, freqHz * 3.6), sustainEnd);
    brassLp.frequency.exponentialRampToValueAtTime(980, time + durationSec);

    const env = ctx.createGain();
    const peakGain = 0.26 * vel * VICTORY_TRUMPET_VOLUME_SCALE;
    const sustainGain = peakGain * 0.84;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peakGain, time + attack);
    env.gain.linearRampToValueAtTime(sustainGain, time + attack + 0.07);
    env.gain.setValueAtTime(sustainGain, sustainEnd);
    env.gain.exponentialRampToValueAtTime(0.0001, time + durationSec);

    const wetSend = ctx.createGain();
    wetSend.gain.setValueAtTime(0.55, time);

    bellFormant.connect(brassLp);
    brassLp.connect(env);
    env.connect(this.dryBus);
    env.connect(wetSend);
    wetSend.connect(this.reverbSend);

    // 2. Primary brass sawtooth + subtle ensemble detune + warm triangle core
    const sawMain = ctx.createOscillator();
    sawMain.type = 'sawtooth';
    sawMain.frequency.setValueAtTime(freqHz * 0.993, time);
    sawMain.frequency.exponentialRampToValueAtTime(freqHz, time + 0.018);

    const sawMainGain = ctx.createGain();
    sawMainGain.gain.setValueAtTime(0.68, time);
    sawMain.connect(sawMainGain);
    sawMainGain.connect(bellFormant);

    const sawDetune = ctx.createOscillator();
    sawDetune.type = 'sawtooth';
    sawDetune.frequency.setValueAtTime(freqHz * 1.002, time);
    const sawDetuneGain = ctx.createGain();
    sawDetuneGain.gain.setValueAtTime(0.28, time);
    sawDetune.connect(sawDetuneGain);
    sawDetuneGain.connect(bellFormant);

    const triCore = ctx.createOscillator();
    triCore.type = 'triangle';
    triCore.frequency.setValueAtTime(freqHz, time);
    const triCoreGain = ctx.createGain();
    triCoreGain.gain.setValueAtTime(0.24, time);
    triCore.connect(triCoreGain);
    triCoreGain.connect(bellFormant);

    const cleanupShared: AudioNode[] = [bellFormant, brassLp, env, wetSend, sawMainGain];

    if (withVibrato && durationSec > 0.35) {
      const vibOsc = ctx.createOscillator();
      vibOsc.type = 'sine';
      vibOsc.frequency.setValueAtTime(5.2, time);

      const vibGain = ctx.createGain();
      vibGain.gain.setValueAtTime(0.0001, time);
      vibGain.gain.setValueAtTime(0.0001, time + 0.22);
      vibGain.gain.linearRampToValueAtTime(freqHz * 0.0038, time + 0.45);
      vibGain.gain.setValueAtTime(freqHz * 0.0038, sustainEnd);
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

    // 3. Crisp short brass lip/tongue attack puff
    if (this.noiseBuffer) {
      const puff = ctx.createBufferSource();
      puff.buffer = this.noiseBuffer;

      const puffBp = ctx.createBiquadFilter();
      puffBp.type = 'bandpass';
      puffBp.frequency.setValueAtTime(1850, time);
      puffBp.Q.setValueAtTime(2.0, time);

      const puffEnv = ctx.createGain();
      puffEnv.gain.setValueAtTime(0.0001, time);
      puffEnv.gain.linearRampToValueAtTime(0.045 * vel * VICTORY_TRUMPET_VOLUME_SCALE, time + 0.004);
      puffEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.022);

      puff.connect(puffBp);
      puffBp.connect(puffEnv);
      puffEnv.connect(this.dryBus);
      this.trackSource(puff, [puffBp, puffEnv]);
      puff.start(time);
      puff.stop(time + 0.032);
    }
  }

  private scheduleDrums(
    offsetBeat: number,
    localFrom: number,
    localTo: number,
    drums: readonly DrumEvent[],
  ): void {
    const now = this.ctx ? this.ctx.currentTime : 0;
    for (const d of drums) {
      if (d.beat > localFrom && d.beat <= localTo) {
        const t = Math.max(now + 0.004, this.startTimeSec + (offsetBeat + d.beat) * BEAT_SEC);
        this.triggerDrum(t, d);
      }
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
   * Tight, crisp military field snare drum (stick crack + taut wire rattle + damped shell).
   */
  private triggerFieldSnare(time: number, vel: number, crisp: boolean): void {
    if (!this.ctx || !this.dryBus || !this.reverbSend || !this.noiseBuffer) return;
    const ctx = this.ctx;

    // 1. Snare wire rattle
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(crisp ? 2550 : 2150, time);
    bp.Q.setValueAtTime(0.9, time);

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1250, time);

    const env = ctx.createGain();
    const decay = crisp ? 0.095 : 0.056;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.24 * vel, time + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, time + decay);

    src.connect(bp);
    bp.connect(hp);
    hp.connect(env);
    env.connect(this.dryBus);
    env.connect(this.reverbSend);

    this.trackSource(src, [bp, hp, env]);
    src.start(time);
    src.stop(time + decay + 0.02);

    // 2. Sharp stick attack crack
    if (crisp) {
      const stick = ctx.createBufferSource();
      stick.buffer = this.noiseBuffer;

      const shp = ctx.createBiquadFilter();
      shp.type = 'highpass';
      shp.frequency.setValueAtTime(3200, time);

      const sEnv = ctx.createGain();
      sEnv.gain.setValueAtTime(0.0001, time);
      sEnv.gain.linearRampToValueAtTime(0.16 * vel, time + 0.0015);
      sEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.012);

      stick.connect(shp);
      shp.connect(sEnv);
      sEnv.connect(this.dryBus);
      this.trackSource(stick, [shp, sEnv]);
      stick.start(time);
      stick.stop(time + 0.02);
    }

    // 3. Tight damped shell body (short sine punch, no hollow synth ring)
    const body = ctx.createOscillator();
    body.type = 'sine';
    body.frequency.setValueAtTime(220, time);
    body.frequency.exponentialRampToValueAtTime(172, time + 0.024);

    const bodyEnv = ctx.createGain();
    bodyEnv.gain.setValueAtTime(0.0001, time);
    bodyEnv.gain.linearRampToValueAtTime(0.095 * vel, time + 0.002);
    bodyEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.044);

    body.connect(bodyEnv);
    bodyEnv.connect(this.dryBus);
    this.trackSource(body, [bodyEnv]);
    body.start(time);
    body.stop(time + 0.055);
  }

  /**
   * Grounded, dry military field tom (tight taut head, stick attack, zero cartoon boing).
   */
  private triggerFieldTom(time: number, vel: number, baseHz: number): void {
    if (!this.ctx || !this.dryBus || !this.reverbSend) return;
    const ctx = this.ctx;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseHz * 1.15, time);
    osc.frequency.exponentialRampToValueAtTime(baseHz, time + 0.022);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(baseHz * 2.4, time);
    lp.Q.setValueAtTime(0.7, time);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.24 * vel, time + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.145);

    osc.connect(lp);
    lp.connect(env);
    env.connect(this.dryBus);
    env.connect(this.reverbSend);

    this.trackSource(osc, [lp, env]);
    osc.start(time);
    osc.stop(time + 0.165);

    // Crisp stick-on-head transient
    if (this.noiseBuffer) {
      const tap = ctx.createBufferSource();
      tap.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1650, time);
      bp.Q.setValueAtTime(1.4, time);

      const tEnv = ctx.createGain();
      tEnv.gain.setValueAtTime(0.0001, time);
      tEnv.gain.linearRampToValueAtTime(0.11 * vel, time + 0.002);
      tEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.016);

      tap.connect(bp);
      bp.connect(tEnv);
      tEnv.connect(this.dryBus);
      this.trackSource(tap, [bp, tEnv]);
      tap.start(time);
      tap.stop(time + 0.024);
    }
  }

  /**
   * Authoritative marching bass drum (~90Hz fundamental + felt mallet attack).
   */
  private triggerBassDrum(time: number, vel: number): void {
    if (!this.ctx || !this.dryBus || !this.reverbSend) return;
    const ctx = this.ctx;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(138, time);
    osc.frequency.exponentialRampToValueAtTime(88, time + 0.032);
    osc.frequency.exponentialRampToValueAtTime(82, time + 0.22);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.36 * vel, time + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);

    osc.connect(env);
    env.connect(this.dryBus);
    env.connect(this.reverbSend);

    this.trackSource(osc, [env]);
    osc.start(time);
    osc.stop(time + 0.25);

    if (this.noiseBuffer) {
      const mallet = ctx.createBufferSource();
      mallet.buffer = this.noiseBuffer;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(340, time);
      lp.Q.setValueAtTime(0.75, time);

      const mEnv = ctx.createGain();
      mEnv.gain.setValueAtTime(0.0001, time);
      mEnv.gain.linearRampToValueAtTime(0.15 * vel, time + 0.004);
      mEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);

      mallet.connect(lp);
      lp.connect(mEnv);
      mEnv.connect(this.dryBus);
      this.trackSource(mallet, [lp, mEnv]);
      mallet.start(time);
      mallet.stop(time + 0.06);
    }
  }

  /**
   * Metallic marching hand-cymbal crash or choke.
   */
  private triggerCymbal(time: number, vel: number, isChoke: boolean): void {
    if (!this.ctx || !this.dryBus || !this.reverbSend || !this.noiseBuffer) return;
    const ctx = this.ctx;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(isChoke ? 4800 : 3800, time);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(isChoke ? 6400 : 5600, time);
    bp.Q.setValueAtTime(0.75, time);

    const env = ctx.createGain();
    const decay = isChoke ? 0.095 : 0.56;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime((isChoke ? 0.1 : 0.14) * vel, time + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, time + decay);

    src.connect(hp);
    hp.connect(bp);
    bp.connect(env);
    env.connect(this.dryBus);
    env.connect(this.reverbSend);
    this.trackSource(src, [hp, bp, env]);
    src.start(time);
    src.stop(time + decay + 0.04);
  }

  private triggerDrum(time: number, ev: DrumEvent): void {
    if (!this.ctx || !this.dryBus || !this.reverbSend) return;
    const ctx = this.ctx;
    const vel = ev.vel ?? 0.78;

    if (ev.kind === 'bassdrum') {
      this.triggerBassDrum(time, vel);
      return;
    }

    if (ev.kind === 'tom_low') {
      this.triggerFieldTom(time, vel, 108);
      return;
    }

    if (ev.kind === 'tom_mid') {
      this.triggerFieldTom(time, vel, 132);
      return;
    }

    if (ev.kind === 'tom_high') {
      this.triggerFieldTom(time, vel, 160);
      return;
    }

    if (ev.kind === 'snare') {
      this.triggerFieldSnare(time, vel, true);
      return;
    }

    if (ev.kind === 'snare_ghost') {
      this.triggerFieldSnare(time, vel * 0.62, false);
      return;
    }

    if (ev.kind === 'snare_flam') {
      this.triggerFieldSnare(Math.max(ctx.currentTime, time - 0.022), vel * 0.46, false);
      this.triggerFieldSnare(time, vel, true);
      return;
    }

    if (ev.kind === 'crash' || ev.kind === 'cymbal_choke') {
      this.triggerCymbal(time, vel, ev.kind === 'cymbal_choke');
    }
  }

  private buildNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.8));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 0x91e10da5;
    for (let i = 0; i < length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      data[i] = (seed / 0xffffffff) * 2 - 1;
    }
    return buffer;
  }

  private buildParadeGroundImpulse(ctx: AudioContext): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const durationSec = 1.05;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const impulse = ctx.createBuffer(2, length, sampleRate);
    let seed = 0x4c957f2d;
    const nextRand = (): number => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return (seed / 0xffffffff) * 2 - 1;
    };
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const env = (t < 0.01 ? t / 0.01 : 1) * Math.pow(1 - t / durationSec, 1.6) * Math.exp(-t * 3.4);
        lp += 0.28 * (nextRand() - lp);
        data[i] = lp * env * 0.6;
      }
    }
    return impulse;
  }

  public stop(immediate = false): void {
    const wasActive = this.active;
    this.active = false;
    this.phase = 'idle';
    this.loopCount = 0;
    this.trumpetActive = false;
    this.trumpetNotesTriggered = 0;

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
