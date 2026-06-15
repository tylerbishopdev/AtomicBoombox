import type { AudioSource, ElementData, Partial, SynthParams } from "../lib/types";
import { ELEMENT_BY_NUMBER } from "../data/elements";

const SPEED_OF_LIGHT = 299792458; // m/s
const MAX_VOICES = 16;
const VOICE_LEVEL = 0.22; // headroom so a fistful of pads doesn't clip
const FLOOR = 0.0001; // exponential ramps can't target 0

/** A pentatonic ladder (A minor pentatonic across a few octaves) for scale-snap. */
const PENTATONIC = (() => {
  const base = [220, 261.63, 293.66, 329.63, 392.0]; // A3 C4 D4 E4 G4
  const out: number[] = [];
  for (let oct = -1; oct <= 2; oct++) {
    for (const f of base) out.push(f * Math.pow(2, oct));
  }
  return out.sort((a, b) => a - b);
})();

interface Voice {
  gain: GainNode;
  oscillators: OscillatorNode[];
  source?: AudioBufferSourceNode;
  atomicNumber: number;
  startedAt: number;
  held: boolean;
}

export interface PlayOptions {
  velocity?: number; // 0..1
  when?: number; // audio-context time to start; defaults to now
}

type ActiveListener = (active: Set<number>) => void;

class AudioEngine {
  private ctx: AudioContext | null = null;
  private input!: GainNode; // voices feed in here
  private dry!: GainNode;
  private wet!: GainNode;
  private convolver!: ConvolverNode;
  private master!: GainNode;
  private analyser!: AnalyserNode;

  private voices: Voice[] = [];
  private activeCount = new Map<number, number>();
  private active = new Set<number>();
  private listeners = new Set<ActiveListener>();

  private partialCache = new Map<number, Partial[]>();
  private bufferCache = new Map<string, AudioBuffer | null>();

  // --- user-controllable parameters ---
  audioSource: AudioSource = "auto";
  params: SynthParams = { attack: 0.006, decay: 0.9, sustain: 0.0, release: 0.25 };
  octave = 0;
  transpose = 0; // semitones
  hold = false;
  scaleSnap = false;

  // --- sequencer state ---
  private seqTimer: number | null = null;
  private nextNoteTime = 0;
  private currentStep = 0;
  private noteQueue: { step: number; time: number }[] = [];
  private getSeqState: (() => SeqState) | null = null;

  /** Must be called from a user gesture (click/keydown) to satisfy autoplay. */
  ensureContext(): AudioContext {
    if (!this.ctx) {
      const Ctx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
      this.buildGraph();
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  private buildGraph() {
    const ctx = this.ctx!;
    this.input = ctx.createGain();
    this.dry = ctx.createGain();
    this.wet = ctx.createGain();
    this.master = ctx.createGain();
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.convolver = ctx.createConvolver();
    this.convolver.buffer = this.makeImpulseResponse(ctx, 1.9, 2.6);

    this.input.connect(this.dry);
    this.input.connect(this.convolver);
    this.convolver.connect(this.wet);
    this.dry.connect(this.master);
    this.wet.connect(this.master);
    this.master.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    this.master.gain.value = 0.9;
    this.dry.gain.value = 0.82;
    this.wet.gain.value = 0.18;
  }

  private makeImpulseResponse(ctx: AudioContext, seconds: number, decay: number): AudioBuffer {
    const rate = ctx.sampleRate;
    const length = Math.floor(seconds * rate);
    const ir = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    return ir;
  }

  // ---------- parameter setters ----------
  setMasterVolume(v: number) {
    if (this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
  }
  setReverbMix(mix: number) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.wet.gain.setTargetAtTime(mix, t, 0.02);
    this.dry.gain.setTargetAtTime(1 - mix * 0.6, t, 0.02);
  }
  setMuted(muted: boolean) {
    if (this.ctx) this.master.gain.setTargetAtTime(muted ? 0 : 0.9, this.ctx.currentTime, 0.01);
  }

  // ---------- spectrum -> partials ----------
  getPartials(el: ElementData): Partial[] {
    const cached = this.partialCache.get(el.number);
    if (cached) return cached;

    const lines = el.lines ?? pseudoLines(el.number);
    const optical = lines.map(([wl, amp]) => ({ f: SPEED_OF_LIGHT / (wl * 1e-9), amp }));
    const ref = optical.reduce((a, b) => (b.amp > a.amp ? b : a), optical[0]);

    // Fold the strongest line into a musical base register (C3..C5).
    let f0 = ref.f;
    while (f0 >= 523.25) f0 /= 2;
    while (f0 < 130.81) f0 *= 2;
    const scale = f0 / ref.f;

    let partials: Partial[] = optical
      .map((o) => ({ freq: o.f * scale, amp: o.amp }))
      .filter((p) => p.freq >= 30 && p.freq <= 9000);

    const sum = partials.reduce((s, p) => s + p.amp, 0) || 1;
    partials = partials.map((p) => ({ freq: p.freq, amp: p.amp / sum }));

    this.partialCache.set(el.number, partials);
    return partials;
  }

  /** Partials after pitch controls + optional scale-snap (what you actually hear). */
  private voicedPartials(el: ElementData): Partial[] {
    let partials = this.getPartials(el);
    let factor = Math.pow(2, this.octave + this.transpose / 12);

    if (this.scaleSnap && partials.length) {
      const lead = partials.reduce((a, b) => (b.amp > a.amp ? b : a), partials[0]);
      const target = nearest(PENTATONIC, lead.freq * factor);
      factor = target / lead.freq;
    }
    partials = partials.map((p) => ({
      freq: clamp(p.freq * factor, 20, 16000),
      amp: p.amp,
    }));
    return partials;
  }

  // ---------- playback ----------
  play(atomicNumber: number, opts: PlayOptions = {}) {
    const el = ELEMENT_BY_NUMBER[atomicNumber];
    if (!el || !el.hasTone) return;
    const ctx = this.ensureContext();
    const when = opts.when ?? ctx.currentTime;
    const velocity = clamp(opts.velocity ?? 1, 0, 1);

    if (this.audioSource !== "synth" && el.audioUrl) {
      void this.playBuffer(el, when, velocity);
      return;
    }
    this.playSynth(el, when, velocity);
  }

  private playSynth(el: ElementData, when: number, velocity: number) {
    const ctx = this.ctx!;
    const partials = this.voicedPartials(el);
    if (!partials.length) return;

    const voiceGain = ctx.createGain();
    voiceGain.connect(this.input);
    voiceGain.gain.setValueAtTime(FLOOR, when);

    const oscillators = partials.map((p) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(p.freq, when);
      const g = ctx.createGain();
      g.gain.value = p.amp;
      osc.connect(g);
      g.connect(voiceGain);
      osc.start(when);
      return osc;
    });

    const peak = velocity * VOICE_LEVEL;
    const { attack, decay, sustain, release } = this.params;
    voiceGain.gain.exponentialRampToValueAtTime(Math.max(peak, FLOOR), when + attack);

    const voice: Voice = {
      gain: voiceGain,
      oscillators,
      atomicNumber: el.number,
      startedAt: when,
      held: this.hold,
    };

    if (this.hold) {
      const sustainLevel = Math.max(sustain * peak, FLOOR);
      voiceGain.gain.exponentialRampToValueAtTime(sustainLevel, when + attack + decay);
      // released later by stop(); leave a safety stop far in the future
    } else {
      const end = when + attack + decay + release;
      voiceGain.gain.exponentialRampToValueAtTime(FLOOR, end);
      this.scheduleEnd(voice, end);
    }

    this.addVoice(voice);
  }

  private async playBuffer(el: ElementData, when: number, velocity: number) {
    const ctx = this.ctx!;
    const buffer = await this.loadBuffer(el.audioUrl!);
    if (!buffer) {
      // file unreachable -> never go silent, fall back to synthesis
      this.playSynth(el, ctx.currentTime, velocity);
      return;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = Math.pow(2, this.octave + this.transpose / 12);
    const g = ctx.createGain();
    g.gain.value = velocity * 0.9;
    src.connect(g);
    g.connect(this.input);
    src.start(when);
    const voice: Voice = {
      gain: g,
      oscillators: [],
      source: src,
      atomicNumber: el.number,
      startedAt: when,
      held: false,
    };
    this.addVoice(voice);
    this.scheduleEnd(voice, when + buffer.duration);
  }

  private async loadBuffer(url: string): Promise<AudioBuffer | null> {
    if (this.bufferCache.has(url)) return this.bufferCache.get(url)!;
    try {
      const res = await fetch(url);
      const arr = await res.arrayBuffer();
      const buf = await this.ctx!.decodeAudioData(arr);
      this.bufferCache.set(url, buf);
      return buf;
    } catch {
      this.bufferCache.set(url, null);
      return null;
    }
  }

  stop(atomicNumber: number) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const v of this.voices) {
      if (v.atomicNumber === atomicNumber && v.held) {
        v.held = false;
        v.gain.gain.cancelScheduledValues(now);
        v.gain.gain.setValueAtTime(Math.max(v.gain.gain.value, FLOOR), now);
        const end = now + this.params.release;
        v.gain.gain.exponentialRampToValueAtTime(FLOOR, end);
        this.scheduleEnd(v, end);
      }
    }
  }

  private addVoice(voice: Voice) {
    this.voices.push(voice);
    this.bump(voice.atomicNumber, +1);
    // voice stealing
    while (this.voices.length > MAX_VOICES) {
      const oldest = this.voices.shift()!;
      this.killVoice(oldest);
    }
  }

  private scheduleEnd(voice: Voice, endTime: number) {
    const ctx = this.ctx!;
    const delayMs = Math.max(0, (endTime - ctx.currentTime) * 1000) + 30;
    window.setTimeout(() => this.killVoice(voice), delayMs);
  }

  private killVoice(voice: Voice) {
    const idx = this.voices.indexOf(voice);
    if (idx === -1) return; // already cleaned up
    this.voices.splice(idx, 1);
    const stopAt = this.ctx ? this.ctx.currentTime + 0.02 : 0;
    try {
      voice.oscillators.forEach((o) => o.stop(stopAt));
      voice.source?.stop(stopAt);
    } catch {
      /* may already be stopped */
    }
    voice.gain.disconnect();
    this.bump(voice.atomicNumber, -1);
  }

  private bump(atomicNumber: number, delta: number) {
    const next = (this.activeCount.get(atomicNumber) ?? 0) + delta;
    if (next <= 0) {
      this.activeCount.delete(atomicNumber);
      this.active.delete(atomicNumber);
    } else {
      this.activeCount.set(atomicNumber, next);
      this.active.add(atomicNumber);
    }
    this.notify();
  }

  // ---------- active-pad subscription (for visual glow) ----------
  subscribe(fn: ActiveListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  private notify() {
    const snapshot = new Set(this.active);
    this.listeners.forEach((l) => l(snapshot));
  }

  getAnalyser(): AnalyserNode | null {
    return this.ctx ? this.analyser : null;
  }

  // ---------- sequencer ----------
  startSequencer(getState: () => SeqState) {
    this.ensureContext();
    if (this.seqTimer !== null) return;
    this.getSeqState = getState;
    this.currentStep = 0;
    this.nextNoteTime = this.ctx!.currentTime + 0.06;
    this.seqTimer = window.setInterval(() => this.scheduler(), 25);
  }

  stopSequencer() {
    if (this.seqTimer !== null) {
      window.clearInterval(this.seqTimer);
      this.seqTimer = null;
    }
    this.noteQueue = [];
  }

  private scheduler() {
    const ctx = this.ctx!;
    const state = this.getSeqState?.();
    if (!state) return;
    const secondsPerStep = 60 / state.bpm / 4;
    const swing = state.swing ?? 0;

    while (this.nextNoteTime < ctx.currentTime + 0.12) {
      const step = this.currentStep;
      state.kit.forEach((z, track) => {
        const vel = state.steps[track]?.[step] ?? 0;
        if (vel > 0 && z) this.play(z, { velocity: vel, when: this.nextNoteTime });
      });
      this.noteQueue.push({ step, time: this.nextNoteTime });

      const isEven = step % 2 === 0;
      const dur = secondsPerStep * (isEven ? 1 + swing : 1 - swing);
      this.nextNoteTime += dur;
      this.currentStep = (this.currentStep + 1) % 16;
    }
  }

  /** Polled by the UI each frame to highlight the active step. */
  consumeStep(): number | null {
    if (!this.ctx) return null;
    const now = this.ctx.currentTime;
    let step: number | null = null;
    while (this.noteQueue.length && this.noteQueue[0].time <= now) {
      step = this.noteQueue.shift()!.step;
    }
    return step;
  }
}

interface SeqState {
  kit: number[];
  steps: number[][];
  bpm: number;
  swing?: number;
}

// ---------- helpers ----------
function pseudoLines(z: number): [number, number][] {
  const count = 3 + (z % 3); // 3..5 lines
  const lines: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    const wl = 380 + (((z * 37) + i * (57 + (z % 5) * 13)) % 360); // 380..740 nm
    lines.push([wl, 1 / (i + 1)]);
  }
  return lines;
}

function nearest(sorted: number[], value: number): number {
  let best = sorted[0];
  let bestD = Math.abs(value - best);
  for (const n of sorted) {
    const d = Math.abs(value - n);
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export const engine = new AudioEngine();
