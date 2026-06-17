import { ELEMENT_BY_NUMBER, ELEMENTS } from "../data/elements";
import { CATEGORY_COLORS } from "../lib/colors";

const STEPS = 16;

export interface SequencerProps {
  kit: number[];
  steps: number[][];
  bpm: number;
  swing: number;
  playing: boolean;
  currentStep: number | null;
  onTogglePlay: () => void;
  onSetBpm: (v: number) => void;
  onSetSwing: (v: number) => void;
  onCycleStep: (track: number, step: number) => void;
  onAddElement: (z: number) => void;
  onRemoveTrack: (track: number) => void;
  onClear: () => void;
  onLoadPreset: (z: number[]) => void;
  onExport: () => void;
  onImport: (file: File) => void;
}

const PRESETS: { name: string; kit: number[] }[] = [
  { name: "Noble Gases", kit: [2, 10, 18, 36, 54] },
  { name: "Alkali Metals", kit: [3, 11, 19, 37, 55] },
  { name: "Organic (CHONPS)", kit: [6, 1, 8, 7, 15, 16] },
  { name: "Coinage", kit: [29, 47, 79] },
];

export function Sequencer(props: SequencerProps) {
  const {
    kit, steps, bpm, swing, playing, currentStep,
    onTogglePlay, onSetBpm, onSetSwing, onCycleStep,
    onAddElement, onRemoveTrack, onClear, onLoadPreset, onExport, onImport,
  } = props;

  return (
    <div className="retro-panel space-y-3 rounded-xl p-3 sm:p-4 lg:p-5">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onTogglePlay}
          className={[
            "rounded-lg px-4 py-1.5 text-sm font-bold",
            playing ? "bg-rose-500/80 text-white" : "bg-emerald-500/80 text-black",
          ].join(" ")}
        >
          {playing ? "■ Stop" : "▶ Play"}
        </button>

        <label className="flex items-center gap-2 text-[11px] text-white/60">
          BPM <span className="w-8 font-mono text-white/85">{bpm}</span>
          <input type="range" min={50} max={200} step={1} value={bpm}
            onChange={(e) => onSetBpm(parseInt(e.target.value))} className="w-28" />
        </label>

        <label className="flex items-center gap-2 text-[11px] text-white/60">
          Swing <span className="w-8 font-mono text-white/85">{Math.round(swing * 100)}%</span>
          <input type="range" min={0} max={0.5} step={0.02} value={swing}
            onChange={(e) => onSetSwing(parseFloat(e.target.value))} className="w-24" />
        </label>

        <div className="flex w-full flex-wrap items-center gap-2 lg:ml-auto lg:w-auto">
          <select
            value=""
            onChange={(e) => e.target.value && onAddElement(parseInt(e.target.value))}
            className="retro-panel min-w-40 flex-1 rounded border px-2 py-2 text-[10px] font-bold lg:flex-none lg:py-1"
          >
            <option value="">+ Add element…</option>
            {ELEMENTS.filter((e) => e.hasTone).map((e) => (
              <option key={e.number} value={e.number}>
                {e.number} · {e.symbol} {e.name}
              </option>
            ))}
          </select>
          <button type="button" onClick={onClear} className="min-h-8 flex-1 rounded border-2 border-[var(--navy)] bg-[var(--beige)] px-3 py-1 text-[10px] font-bold hover:bg-[var(--silver)] sm:flex-none">Clear</button>
          <button type="button" onClick={onExport} className="min-h-8 flex-1 rounded border-2 border-[var(--navy)] bg-[var(--beige)] px-3 py-1 text-[10px] font-bold hover:bg-[var(--silver)] sm:flex-none">Export</button>
          <label className="min-h-8 flex-1 cursor-pointer rounded border-2 border-[var(--navy)] bg-[var(--beige)] px-3 py-1 text-center text-[10px] font-bold hover:bg-[var(--silver)] sm:flex-none">
            Import
            <input type="file" accept="application/json" className="hidden"
              onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])} />
          </label>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button key={p.name} type="button" onClick={() => onLoadPreset(p.kit)}
            className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-white/65 hover:bg-white/10">
            {p.name}
          </button>
        ))}
      </div>

      {kit.length === 0 ? (
        <p className="py-6 text-center text-sm text-white/40">
          Add elements (or load a preset) to build a pattern.
        </p>
      ) : (
        <div className="scroll-x space-y-1 overflow-x-auto pb-1">
          {kit.map((z, track) => {
            const el = ELEMENT_BY_NUMBER[z];
            const color = CATEGORY_COLORS[el.category];
            return (
              <div key={`${z}-${track}`} className="flex min-w-[560px] items-center gap-2">
                <button
                  type="button"
                  onClick={() => onRemoveTrack(track)}
                  title="Remove track"
                  className="flex w-16 shrink-0 items-center justify-between rounded-md px-2 py-1 text-[11px] font-bold"
                  style={{ background: `${color}22`, color }}
                >
                  {el.symbol}
                  <span className="text-white/30">×</span>
                </button>
                <div className="grid flex-1 grid-cols-16 gap-[3px]" style={{ gridTemplateColumns: `repeat(${STEPS}, minmax(0,1fr))` }}>
                  {Array.from({ length: STEPS }).map((_, step) => {
                    const vel = steps[track]?.[step] ?? 0;
                    const isBeat = step % 4 === 0;
                    const isHead = currentStep === step;
                    return (
                      <button
                        key={step}
                        type="button"
                        onClick={() => onCycleStep(track, step)}
                        className="h-6 rounded-[4px] border transition"
                        style={{
                          borderColor: isHead ? "#fff" : "rgba(255,255,255,0.08)",
                          background:
                            vel >= 0.95
                              ? color
                              : vel > 0
                                ? `${color}99`
                                : isBeat
                                  ? "rgba(255,255,255,0.07)"
                                  : "rgba(255,255,255,0.03)",
                          boxShadow: isHead ? "0 0 8px rgba(255,255,255,0.5)" : "none",
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <p className="text-[10px] text-white/35">
        Click a step to toggle; click again for an accent (brighter). Patterns
        auto-save to your browser.
      </p>
    </div>
  );
}
