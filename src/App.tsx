import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { engine } from "./audio/engine";
import { Controls, type ControlState } from "./components/Controls";
import { ElementDetail } from "./components/ElementDetail";
import { Legend } from "./components/Legend";
import { PeriodicTable } from "./components/PeriodicTable";
import { Sequencer } from "./components/Sequencer";
import { Visualizer } from "./components/Visualizer";
import { useKeyboard } from "./hooks/useKeyboard";
import { useMIDI } from "./hooks/useMIDI";
import { downloadJSON, loadState, saveState } from "./lib/storage";
import type { AudioSource, ElementData } from "./lib/types";

const MAX_TRACKS = 8;
const STEPS = 16;

const DEFAULT_CONTROLS: ControlState = {
  masterVolume: 0.9,
  reverbMix: 0.18,
  attack: 0.006,
  decay: 0.9,
  sustain: 0.0,
  release: 0.25,
  octave: 0,
  transpose: 0,
  hold: false,
  mute: false,
  scaleSnap: false,
  showKeys: true,
  midiEnabled: false,
  colorMode: { by: "category" },
};

interface SeqState {
  kit: number[];
  steps: number[][];
  bpm: number;
  swing: number;
}

const emptyTrack = () => Array<number>(STEPS).fill(0);

export default function App() {
  const [mode, setMode] = useState<"play" | "sequence">("play");
  const [controls, setControls] = useState<ControlState>(DEFAULT_CONTROLS);
  const [audioSource, setAudioSource] = useState<AudioSource>("auto");
  const [active, setActive] = useState<Set<number>>(new Set());
  const [inspected, setInspected] = useState<ElementData | null>(null);

  const [seq, setSeq] = useState<SeqState>(() => {
    const saved = loadState();
    return {
      kit: saved?.kit ?? [1, 2, 8, 26],
      steps: saved?.steps ?? [1, 2, 8, 26].map(() => emptyTrack()),
      bpm: saved?.bpm ?? 110,
      swing: saved?.swing ?? 0,
    };
  });
  const [playing, setPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState<number | null>(null);

  const seqRef = useRef(seq);
  seqRef.current = seq;

  const midiStatus = useMIDI(controls.midiEnabled);
  useKeyboard(true);

  // Reflect active voices (mouse + keyboard + sequencer) onto the pads.
  useEffect(() => engine.subscribe(setActive), []);

  // Push control + audio-source changes into the engine.
  useEffect(() => {
    engine.params = {
      attack: controls.attack,
      decay: controls.decay,
      sustain: controls.sustain,
      release: controls.release,
    };
    engine.octave = controls.octave;
    engine.transpose = controls.transpose;
    engine.hold = controls.hold;
    engine.scaleSnap = controls.scaleSnap;
    engine.setReverbMix(controls.reverbMix);
    engine.setMuted(controls.mute);
    if (!controls.mute) engine.setMasterVolume(controls.masterVolume);
  }, [controls]);

  useEffect(() => {
    engine.audioSource = audioSource;
  }, [audioSource]);

  // Persist kit + pattern.
  useEffect(() => {
    saveState({ kit: seq.kit, steps: seq.steps, bpm: seq.bpm, swing: seq.swing });
  }, [seq]);

  // Drive the sequencer playhead highlight while playing.
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const s = engine.consumeStep();
      if (s !== null) setCurrentStep(s);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const update = useCallback((patch: Partial<ControlState>) => {
    setControls((prev) => ({ ...prev, ...patch }));
  }, []);

  const onActivate = useCallback((el: ElementData) => {
    engine.play(el.number, { velocity: 0.95 });
  }, []);
  const onRelease = useCallback((el: ElementData) => {
    engine.stop(el.number);
  }, []);

  // ---------- sequencer handlers ----------
  const togglePlay = useCallback(() => {
    setPlaying((p) => {
      if (p) {
        engine.stopSequencer();
        setCurrentStep(null);
        return false;
      }
      engine.startSequencer(() => seqRef.current);
      return true;
    });
  }, []);

  const cycleStep = useCallback((track: number, step: number) => {
    setSeq((s) => {
      const steps = s.steps.map((row) => row.slice());
      const cur = steps[track][step];
      steps[track][step] = cur === 0 ? 0.8 : cur < 0.95 ? 1.0 : 0;
      return { ...s, steps };
    });
  }, []);

  const addElement = useCallback((z: number) => {
    setSeq((s) => {
      if (s.kit.length >= MAX_TRACKS) return s;
      return { ...s, kit: [...s.kit, z], steps: [...s.steps, emptyTrack()] };
    });
  }, []);

  const removeTrack = useCallback((track: number) => {
    setSeq((s) => ({
      ...s,
      kit: s.kit.filter((_, i) => i !== track),
      steps: s.steps.filter((_, i) => i !== track),
    }));
  }, []);

  const clearPattern = useCallback(() => {
    setSeq((s) => ({ ...s, steps: s.kit.map(() => emptyTrack()) }));
  }, []);

  const loadPreset = useCallback((kit: number[]) => {
    setSeq((s) => ({ ...s, kit: kit.slice(0, MAX_TRACKS), steps: kit.slice(0, MAX_TRACKS).map(() => emptyTrack()) }));
  }, []);

  const exportPattern = useCallback(() => {
    downloadJSON("atomic-boombox-pattern.json", seqRef.current);
  }, []);

  const importPattern = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (Array.isArray(data.kit) && Array.isArray(data.steps)) {
          setSeq({
            kit: data.kit,
            steps: data.steps,
            bpm: data.bpm ?? 110,
            swing: data.swing ?? 0,
          });
        }
      } catch {
        /* ignore malformed files */
      }
    };
    reader.readAsText(file);
  }, []);

  const header = useMemo(
    () => (
      <header className="flex flex-wrap items-start gap-x-4 gap-y-3 border-b-4 border-[var(--dark-navy)] pb-4 sm:items-center">
        <div className="flex items-center gap-3">
          <img
            src="/atomic.png"
            alt="Atomic Boombox"
            className="w-36 max-w-[58vw] drop-shadow-[2px_3px_0_#16202d] sm:w-48 md:w-56"
          />
          <div className="hidden sm:block">
            <div className="text-sm font-black uppercase tracking-[0.28em] text-[var(--dark-navy)]">Periodic Table</div>
            <div className="text-sm font-black uppercase tracking-[0.28em] text-[var(--dark-navy)]">Sample Pad</div>
          </div>
        </div>

        <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:ml-auto sm:w-auto">
          <div className="flex w-full overflow-hidden rounded-md border-2 border-[var(--dark-navy)] sm:w-auto">
            {(["play", "sequence"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={[
                  "min-w-0 flex-1 px-3 py-2 text-xs font-black uppercase tracking-wider transition-colors sm:flex-none sm:px-4 sm:py-1",
                  mode === m
                    ? "bg-[var(--orange)] text-white"
                    : "bg-[var(--beige)] text-[var(--text-muted)] hover:bg-[var(--silver)]",
                ].join(" ")}
              >
                {m}
              </button>
            ))}
          </div>

          <select
            value={audioSource}
            onChange={(e) => setAudioSource(e.target.value as AudioSource)}
            title="Audio source"
            className="retro-panel min-w-0 flex-1 rounded-md px-2 py-2 text-xs font-bold sm:flex-none sm:py-1.5"
          >
            <option value="auto">AUTO</option>
            <option value="synth">SYNTH</option>
            <option value="files">FILES</option>
          </select>

          <button
            type="button"
            onClick={() => update({ mute: !controls.mute })}
            className="retro-btn min-w-0 flex-1 rounded-md px-4 py-2 text-xs sm:flex-none sm:py-1.5"
          >
            {controls.mute ? "MUTED" : "SOUND"}
          </button>
        </div>
      </header>
    ),
    [mode, audioSource, controls.mute, update],
  );

  return (
    <div className="mx-auto max-w-[1200px] px-2 py-3 sm:px-4 sm:py-5 lg:px-5">
      {header}

      <div className="retro-container mt-3 p-2 sm:mt-4 sm:p-4 lg:p-5">
        <main className="space-y-4 sm:space-y-5">
          <div className="grid min-w-0 gap-4 2xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="min-w-0 space-y-4">
              <PeriodicTable
                active={active}
                colorMode={controls.colorMode}
                showKeys={controls.showKeys}
                onActivate={onActivate}
                onRelease={onRelease}
                onInspect={setInspected}
              />
              <Legend colorMode={controls.colorMode} />
            </div>
            <div className="min-w-0 space-y-4">
              <Visualizer />
              <ElementDetail el={inspected} onPlay={onActivate} />
            </div>
          </div>

          {mode === "play" ? (
            <Controls state={controls} update={update} midiStatus={midiStatus} />
          ) : (
            <Sequencer
              kit={seq.kit}
              steps={seq.steps}
              bpm={seq.bpm}
              swing={seq.swing}
              playing={playing}
              currentStep={currentStep}
              onTogglePlay={togglePlay}
              onSetBpm={(bpm) => setSeq((s) => ({ ...s, bpm }))}
              onSetSwing={(swing) => setSeq((s) => ({ ...s, swing }))}
              onCycleStep={cycleStep}
              onAddElement={addElement}
              onRemoveTrack={removeTrack}
              onClear={clearPattern}
              onLoadPreset={loadPreset}
              onExport={exportPattern}
              onImport={importPattern}
            />
          )}

          <footer className="pt-3 text-center text-[10px] font-bold tracking-widest text-[var(--text-muted)]">
            SOUND MAPPING INSPIRED BY{" "}
            <a href="https://atomtones.com" target="_blank" rel="noreferrer" className="underline hover:text-[var(--orange)]">
              ATOMTONES.COM
            </a>
            {" "}— SPECTRAL LINES → AUDIBLE TONES
          </footer>
        </main>
      </div>
    </div>
  );
}
