/**
 * Procedural sparse industrial ambient BGM engine.
 *
 * Designed for long artillery matches:
 * - Most of the time, stays in near-silent airy room tone (subtle distant wind
 *   and faint mechanical breath) with zero rhythmic beat or melodic fatigue.
 * - Periodically triggers spaced-out, non-repetitive tension moments (distant
 *   metallic resonance, deep sub-pulse, hollow harmonic swell, or faint steel
 *   creak echo) that fade smoothly in and out through a dark industrial reverb.
 * - Uses circularly wrapped noise buffers and smoothed GainNode automation so
 *   there are no clicks or pops at loop boundaries, startup, mute, or slider moves.
 */

type TensionMotif = 'metallic_resonance' | 'deep_pulse' | 'harmonic_swell' | 'distant_steel_echo';

const TENSION_MOTIFS: readonly TensionMotif[] = [
  'metallic_resonance',
  'deep_pulse',
  'harmonic_swell',
  'distant_steel_echo',
];

// Dark industrial pitch pool (Hz): D2, Eb2, F2, G2, A2, Bb1, C2
const LOW_ROOTS_HZ = [46.25, 49.0, 51.91, 55.0, 58.27, 61.74];
const MID_ROOTS_HZ = [65.41, 73.42, 77.78, 87.31, 98.0, 110.0];

export class ProceduralAmbientBgm {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private masterHighpass: BiquadFilterNode | null = null;
  private masterLowpass: BiquadFilterNode | null = null;
  private reverbSend: GainNode | null = null;
  private reverbConvolver: ConvolverNode | null = null;
  private reverbReturn: GainNode | null = null;

  private bedSource: AudioBufferSourceNode | null = null;
  private bedFilter: BiquadFilterNode | null = null;
  private bedGain: GainNode | null = null;
  private bedLfo: OscillatorNode | null = null;
  private bedLfoGain: GainNode | null = null;

  private activeEphemeralNodes = new Set<AudioNode>();
  private activeOscillators = new Set<AudioScheduledSourceNode>();

  private running = false;
  private targetVolume = 0;
  private elapsedSec = 0;
  private nextTensionSec = 9.5;
  private lastMotif: TensionMotif | null = null;
  private tensionCount = 0;
  private prngState = 0x2f6e2b1d;

  public isRunning(): boolean {
    return this.running;
  }

  public getTensionCount(): number {
    return this.tensionCount;
  }

  private rand(): number {
    this.prngState = (Math.imul(this.prngState, 1664525) + 1013904223) >>> 0;
    return this.prngState / 0xffffffff;
  }

  private randRange(min: number, max: number): number {
    return min + this.rand() * (max - min);
  }

  public start(ctx: AudioContext, destination: AudioNode, initialVolume: number): boolean {
    if (this.running && this.ctx === ctx && this.masterGain) {
      this.setVolume(initialVolume);
      return true;
    }

    this.destroy();

    try {
      const now = ctx.currentTime;

      const masterGain = ctx.createGain();
      // Always start at exact 0 and fade in smoothly to avoid startup clicks
      masterGain.gain.setValueAtTime(0, now);

      const masterHighpass = ctx.createBiquadFilter();
      masterHighpass.type = 'highpass';
      masterHighpass.frequency.setValueAtTime(28, now);
      masterHighpass.Q.setValueAtTime(0.7, now);

      const masterLowpass = ctx.createBiquadFilter();
      masterLowpass.type = 'lowpass';
      masterLowpass.frequency.setValueAtTime(2900, now);
      masterLowpass.Q.setValueAtTime(0.65, now);

      masterHighpass.connect(masterLowpass);
      masterLowpass.connect(masterGain);
      masterGain.connect(destination);

      // Shared dark scrapyard air reverb for sparse tension cues
      const reverbSend = ctx.createGain();
      reverbSend.gain.setValueAtTime(0.45, now);

      const reverbConvolver = ctx.createConvolver();
      reverbConvolver.normalize = true;
      reverbConvolver.buffer = this.buildDarkAirImpulse(ctx);

      const reverbReturn = ctx.createGain();
      reverbReturn.gain.setValueAtTime(0.55, now);

      reverbSend.connect(reverbConvolver);
      reverbConvolver.connect(reverbReturn);
      reverbReturn.connect(masterHighpass);

      // Seamlessly looped 24-second near-silent airy room-tone bed
      const bedBuffer = this.buildSeamlessAirBedBuffer(ctx, 24);
      const bedSource = ctx.createBufferSource();
      bedSource.buffer = bedBuffer;
      bedSource.loop = true;

      const bedFilter = ctx.createBiquadFilter();
      bedFilter.type = 'lowpass';
      bedFilter.frequency.setValueAtTime(360, now);
      bedFilter.Q.setValueAtTime(0.6, now);

      // Very slow breathing LFO (~22s cycle) shifting distant air tone
      const bedLfo = ctx.createOscillator();
      bedLfo.type = 'sine';
      bedLfo.frequency.setValueAtTime(1 / 22.5, now);
      const bedLfoGain = ctx.createGain();
      bedLfoGain.gain.setValueAtTime(135, now);
      bedLfo.connect(bedLfoGain);
      bedLfoGain.connect(bedFilter.frequency);

      const bedGain = ctx.createGain();
      // Balanced airy room-tone bed normalized to the unified BGM volume scale
      bedGain.gain.setValueAtTime(0.16, now);

      bedSource.connect(bedFilter);
      bedFilter.connect(bedGain);
      bedGain.connect(masterHighpass);

      bedSource.start(now);
      bedLfo.start(now);

      this.ctx = ctx;
      this.masterGain = masterGain;
      this.masterHighpass = masterHighpass;
      this.masterLowpass = masterLowpass;
      this.reverbSend = reverbSend;
      this.reverbConvolver = reverbConvolver;
      this.reverbReturn = reverbReturn;
      this.bedSource = bedSource;
      this.bedFilter = bedFilter;
      this.bedGain = bedGain;
      this.bedLfo = bedLfo;
      this.bedLfoGain = bedLfoGain;
      this.running = true;
      this.elapsedSec = 0;
      this.nextTensionSec = this.randRange(8.5, 13.0);

      // Gentle 1.4s fade-in to target volume
      this.targetVolume = Math.max(0, initialVolume);
      if (this.targetVolume > 0) {
        masterGain.gain.setTargetAtTime(this.targetVolume, now, 0.45);
      }

      return true;
    } catch {
      this.destroy();
      return false;
    }
  }

  public setVolume(volume: number): void {
    const clamped = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0;
    this.targetVolume = clamped;
    if (!this.running || !this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(clamped, now, 0.05);
    } catch {
      this.masterGain.gain.value = clamped;
    }
  }

  public update(dt: number): void {
    if (!this.running || !this.ctx || !this.masterHighpass || !this.reverbSend) return;
    if (this.ctx.state !== 'running') return;

    const clampedDt = Math.max(0, Math.min(dt, 0.1));
    this.elapsedSec += clampedDt;

    if (this.elapsedSec >= this.nextTensionSec) {
      // Schedule next sparse tension moment 16-28 seconds later so most of the
      // time remains quiet airy room tone and never feels repetitive.
      this.nextTensionSec = this.elapsedSec + this.randRange(16.0, 28.0);
      if (this.targetVolume > 0.001) {
        this.triggerSparseTensionMoment();
      }
    }
  }

  private pickNextMotif(): TensionMotif {
    const candidates = TENSION_MOTIFS.filter((m) => m !== this.lastMotif);
    const idx = Math.floor(this.rand() * candidates.length);
    const chosen = candidates[Math.min(idx, candidates.length - 1)] ?? 'metallic_resonance';
    this.lastMotif = chosen;
    return chosen;
  }

  private triggerSparseTensionMoment(): void {
    if (!this.ctx || !this.masterHighpass || !this.reverbSend) return;
    const motif = this.pickNextMotif();
    this.tensionCount += 1;

    switch (motif) {
      case 'metallic_resonance':
        this.playMetallicResonance(this.ctx, this.masterHighpass, this.reverbSend);
        break;
      case 'deep_pulse':
        this.playDeepPulse(this.ctx, this.masterHighpass, this.reverbSend);
        break;
      case 'harmonic_swell':
        this.playHarmonicSwell(this.ctx, this.masterHighpass, this.reverbSend);
        break;
      case 'distant_steel_echo':
        this.playDistantSteelEcho(this.ctx, this.masterHighpass, this.reverbSend);
        break;
    }
  }

  private trackNode<T extends AudioNode>(node: T): T {
    this.activeEphemeralNodes.add(node);
    return node;
  }

  private trackOsc<T extends AudioScheduledSourceNode>(src: T, cleanupNodes: AudioNode[]): T {
    this.activeOscillators.add(src);
    src.onended = () => {
      this.activeOscillators.delete(src);
      for (const n of cleanupNodes) {
        this.activeEphemeralNodes.delete(n);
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
   * Distant bowed rusted girder / metallic resonance that fades slowly in and out.
   */
  private playMetallicResonance(ctx: AudioContext, dryDest: AudioNode, wetDest: AudioNode): void {
    const now = ctx.currentTime + 0.03;
    const attack = this.randRange(3.2, 4.4);
    const hold = this.randRange(0.7, 1.4);
    const release = this.randRange(5.0, 6.4);
    const total = attack + hold + release;

    const root = MID_ROOTS_HZ[Math.floor(this.rand() * MID_ROOTS_HZ.length)] ?? 73.42;
    const env = this.trackNode(ctx.createGain());
    env.gain.setValueAtTime(0.00001, now);
    env.gain.linearRampToValueAtTime(0.145, now + attack);
    env.gain.setValueAtTime(0.145, now + attack + hold);
    env.gain.exponentialRampToValueAtTime(0.00008, now + total);
    env.gain.linearRampToValueAtTime(0, now + total + 0.08);

    const bp = this.trackNode(ctx.createBiquadFilter());
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(root * 2.2, now);
    bp.frequency.linearRampToValueAtTime(root * 3.1, now + attack + hold * 0.5);
    bp.frequency.linearRampToValueAtTime(root * 1.9, now + total);
    bp.Q.setValueAtTime(2.6, now);

    const drySend = this.trackNode(ctx.createGain());
    drySend.gain.setValueAtTime(0.55, now);
    const wetSend = this.trackNode(ctx.createGain());
    wetSend.gain.setValueAtTime(0.85, now);

    bp.connect(env);
    env.connect(drySend);
    env.connect(wetSend);
    drySend.connect(dryDest);
    wetSend.connect(wetDest);

    const partials = [
      { ratio: 1.0, gain: 0.55, type: 'sine' as OscillatorType },
      { ratio: 1.498, gain: 0.3, type: 'triangle' as OscillatorType },
      { ratio: 2.756, gain: 0.14, type: 'sine' as OscillatorType },
    ];

    const sharedCleanup: AudioNode[] = [bp, env, drySend, wetSend];

    partials.forEach((p, idx) => {
      const osc = ctx.createOscillator();
      osc.type = p.type;
      const baseFreq = root * p.ratio;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.linearRampToValueAtTime(baseFreq * (1 + (idx === 2 ? -0.006 : 0.004)), now + total);

      const pGain = this.trackNode(ctx.createGain());
      pGain.gain.setValueAtTime(p.gain, now);
      osc.connect(pGain);
      pGain.connect(bp);

      this.trackOsc(osc, idx === 0 ? [...sharedCleanup, pGain] : [pGain]);
      osc.start(now);
      osc.stop(now + total + 0.12);
    });
  }

  /**
   * Distant deep sub-bass pulse with slow beating interference.
   */
  private playDeepPulse(ctx: AudioContext, dryDest: AudioNode, wetDest: AudioNode): void {
    const now = ctx.currentTime + 0.03;
    const attack = this.randRange(2.8, 3.8);
    const release = this.randRange(4.8, 6.2);
    const total = attack + release;

    const root = LOW_ROOTS_HZ[Math.floor(this.rand() * LOW_ROOTS_HZ.length)] ?? 55.0;
    const beatHz = this.randRange(0.28, 0.44);

    const lp = this.trackNode(ctx.createBiquadFilter());
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(145, now);
    lp.Q.setValueAtTime(0.8, now);

    const env = this.trackNode(ctx.createGain());
    env.gain.setValueAtTime(0.00001, now);
    env.gain.linearRampToValueAtTime(0.17, now + attack);
    env.gain.exponentialRampToValueAtTime(0.00008, now + total);
    env.gain.linearRampToValueAtTime(0, now + total + 0.08);

    const wetSend = this.trackNode(ctx.createGain());
    wetSend.gain.setValueAtTime(0.35, now);

    lp.connect(env);
    env.connect(dryDest);
    env.connect(wetSend);
    wetSend.connect(wetDest);

    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.setValueAtTime(root, now);

    const oscB = ctx.createOscillator();
    oscB.type = 'sine';
    oscB.frequency.setValueAtTime(root + beatHz, now);

    const oscHarm = ctx.createOscillator();
    oscHarm.type = 'sine';
    oscHarm.frequency.setValueAtTime(root * 2, now);
    const harmGain = this.trackNode(ctx.createGain());
    harmGain.gain.setValueAtTime(0.16, now);

    oscA.connect(lp);
    oscB.connect(lp);
    oscHarm.connect(harmGain);
    harmGain.connect(lp);

    this.trackOsc(oscA, [lp, env, wetSend]);
    this.trackOsc(oscB, []);
    this.trackOsc(oscHarm, [harmGain]);

    oscA.start(now);
    oscB.start(now);
    oscHarm.start(now);
    oscA.stop(now + total + 0.12);
    oscB.stop(now + total + 0.12);
    oscHarm.stop(now + total + 0.12);
  }

  /**
   * Subtle rising/falling hollow harmonic swell (minor second or dark fifth).
   */
  private playHarmonicSwell(ctx: AudioContext, dryDest: AudioNode, wetDest: AudioNode): void {
    const now = ctx.currentTime + 0.03;
    const attack = this.randRange(3.6, 4.8);
    const release = this.randRange(5.2, 6.8);
    const total = attack + release;

    const root = MID_ROOTS_HZ[Math.floor(this.rand() * MID_ROOTS_HZ.length)] ?? 87.31;
    // Choose either tense minor second (1.059) or hollow fourth (1.335)
    const interval = this.rand() < 0.55 ? 1.05946 : 1.33484;

    const lp = this.trackNode(ctx.createBiquadFilter());
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(220, now);
    lp.frequency.linearRampToValueAtTime(640, now + attack);
    lp.frequency.linearRampToValueAtTime(190, now + total);
    lp.Q.setValueAtTime(1.4, now);

    const env = this.trackNode(ctx.createGain());
    env.gain.setValueAtTime(0.00001, now);
    env.gain.linearRampToValueAtTime(0.125, now + attack);
    env.gain.exponentialRampToValueAtTime(0.00008, now + total);
    env.gain.linearRampToValueAtTime(0, now + total + 0.08);

    const drySend = this.trackNode(ctx.createGain());
    drySend.gain.setValueAtTime(0.45, now);
    const wetSend = this.trackNode(ctx.createGain());
    wetSend.gain.setValueAtTime(0.9, now);

    lp.connect(env);
    env.connect(drySend);
    env.connect(wetSend);
    drySend.connect(dryDest);
    wetSend.connect(wetDest);

    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(root * 2, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(root * 2 * interval, now);
    const g2 = this.trackNode(ctx.createGain());
    g2.gain.setValueAtTime(0.72, now);

    osc1.connect(lp);
    osc2.connect(g2);
    g2.connect(lp);

    this.trackOsc(osc1, [lp, env, drySend, wetSend]);
    this.trackOsc(osc2, [g2]);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + total + 0.12);
    osc2.stop(now + total + 0.12);
  }

  /**
   * Faint distant steel groan / echo across the empty yard.
   */
  private playDistantSteelEcho(ctx: AudioContext, dryDest: AudioNode, wetDest: AudioNode): void {
    const now = ctx.currentTime + 0.03;
    const attack = 0.35;
    const release = this.randRange(3.6, 4.8);
    const total = attack + release;

    const baseFreq = this.randRange(165, 245);

    const bp = this.trackNode(ctx.createBiquadFilter());
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(baseFreq * 1.4, now);
    bp.Q.setValueAtTime(3.2, now);

    const env = this.trackNode(ctx.createGain());
    env.gain.setValueAtTime(0.00001, now);
    env.gain.linearRampToValueAtTime(0.115, now + attack);
    env.gain.exponentialRampToValueAtTime(0.00008, now + total);
    env.gain.linearRampToValueAtTime(0, now + total + 0.08);

    const drySend = this.trackNode(ctx.createGain());
    drySend.gain.setValueAtTime(0.25, now);
    const wetSend = this.trackNode(ctx.createGain());
    wetSend.gain.setValueAtTime(1.0, now);

    bp.connect(env);
    env.connect(drySend);
    env.connect(wetSend);
    drySend.connect(dryDest);
    wetSend.connect(wetDest);

    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.setValueAtTime(baseFreq, now);
    oscA.frequency.exponentialRampToValueAtTime(baseFreq * 0.96, now + total);

    const oscB = ctx.createOscillator();
    oscB.type = 'sine';
    oscB.frequency.setValueAtTime(baseFreq * 1.618, now);
    oscB.frequency.exponentialRampToValueAtTime(baseFreq * 1.58, now + total);
    const gB = this.trackNode(ctx.createGain());
    gB.gain.setValueAtTime(0.45, now);

    oscA.connect(bp);
    oscB.connect(gB);
    gB.connect(bp);

    this.trackOsc(oscA, [bp, env, drySend, wetSend]);
    this.trackOsc(oscB, [gB]);

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + total + 0.12);
    oscB.stop(now + total + 0.12);
  }

  /**
   * Builds a seamlessly loopable stereo airy room-tone buffer with circular
   * overlap-add crossfading so sample N-1 connects cleanly to sample 0.
   */
  private buildSeamlessAirBedBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.max(sampleRate * 4, Math.floor(sampleRate * durationSec));
    const buffer = ctx.createBuffer(2, length, sampleRate);
    const crossfadeLen = Math.min(Math.floor(sampleRate * 2.5), Math.floor(length / 4));
    const rawLen = length + crossfadeLen;

    let seed = 0x7a4d91c3;
    const nextNoise = (): number => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return (seed / 0xffffffff) * 2 - 1;
    };

    for (let ch = 0; ch < 2; ch++) {
      const raw = new Float32Array(rawLen);
      // Warm pink/brown-tinted air noise (Paul Kellet-style 3-stage filter)
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let lp = 0;

      for (let i = 0; i < rawLen; i++) {
        const white = nextNoise();
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        const pink = b0 + b1 + b2 + white * 0.008;
        // Soft lowpass for distant outdoor scrapyard air
        lp += 0.045 * (pink - lp);
        raw[i] = lp;
      }

      // Circular equal-power crossfade over the tail -> head to guarantee zero seam click
      const out = buffer.getChannelData(ch);
      const humCycles = Math.max(1, Math.round(55 * (length / sampleRate)));
      for (let i = 0; i < length; i++) {
        let sample = raw[i];
        if (i < crossfadeLen) {
          const t = i / crossfadeLen;
          const fadeIn = Math.sin(t * Math.PI * 0.5);
          const fadeOut = Math.cos(t * Math.PI * 0.5);
          sample = raw[i] * fadeIn + raw[length + i] * fadeOut;
        }
        // Subtle integer-cycle breathing envelope (3 cycles per loop) + faint ~55Hz hum
        const phase = (i / length) * Math.PI * 2;
        const breath = 0.72 + 0.28 * Math.sin(phase * 3 + ch * 1.1);
        const faintHum = Math.sin(phase * humCycles) * 0.014;
        out[i] = sample * breath * 1.85 + faintHum;
      }
    }

    return buffer;
  }

  /**
   * Builds a dark, airy 2.5-second stereo impulse response for distant tension tails.
   */
  private buildDarkAirImpulse(ctx: AudioContext): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const durationSec = 2.5;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const impulse = ctx.createBuffer(2, length, sampleRate);

    let seed = 0x3b8f19e5;
    const nextRand = (): number => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return (seed / 0xffffffff) * 2 - 1;
    };

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        // Smooth 30ms fade-in so impulse has no sharp pre-transient click
        const preEnv = t < 0.03 ? t / 0.03 : 1;
        const decay = Math.pow(1 - t / durationSec, 1.8) * Math.exp(-t * 1.65);
        lp += 0.14 * (nextRand() - lp);
        data[i] = lp * preEnv * decay * 0.75;
      }
    }

    return impulse;
  }

  public destroy(): void {
    this.running = false;

    for (const src of this.activeOscillators) {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        // Ignore teardown errors
      }
    }
    this.activeOscillators.clear();

    for (const node of this.activeEphemeralNodes) {
      try {
        node.disconnect();
      } catch {
        // Ignore teardown errors
      }
    }
    this.activeEphemeralNodes.clear();

    const persistentSources: (AudioScheduledSourceNode | null)[] = [this.bedSource, this.bedLfo];
    for (const src of persistentSources) {
      if (!src) continue;
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Ignore teardown errors
      }
    }

    const persistentNodes: (AudioNode | null)[] = [
      this.bedFilter,
      this.bedGain,
      this.bedLfoGain,
      this.reverbSend,
      this.reverbConvolver,
      this.reverbReturn,
      this.masterHighpass,
      this.masterLowpass,
      this.masterGain,
    ];
    for (const node of persistentNodes) {
      if (!node) continue;
      try {
        node.disconnect();
      } catch {
        // Ignore teardown errors
      }
    }

    this.ctx = null;
    this.masterGain = null;
    this.masterHighpass = null;
    this.masterLowpass = null;
    this.reverbSend = null;
    this.reverbConvolver = null;
    this.reverbReturn = null;
    this.bedSource = null;
    this.bedFilter = null;
    this.bedGain = null;
    this.bedLfo = null;
    this.bedLfoGain = null;
  }
}
