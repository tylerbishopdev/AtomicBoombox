import type { ColorMode } from "../lib/types";

export interface ControlState {
  masterVolume: number;
  reverbMix: number;
  attack: number;
  decay: number;
  sustain: number;
  release: number;
  octave: number;
  transpose: number;
  hold: boolean;
  mute: boolean;
  scaleSnap: boolean;
  showKeys: boolean;
  midiEnabled: boolean;
  colorMode: ColorMode;
}

interface Props {
  state: ControlState;
  update: (patch: Partial<ControlState>) => void;
  midiStatus: string;
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="flex items-center justify-between text-[10px] uppercase tracking-wide text-white/55">
        {label}
        <span className="font-mono text-white/80">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="h-1 w-full cursor-pointer appearance-none rounded-full bg-white/15"
      />
    </label>
  );
}

function Toggle({
  label,
  on,
  onClick,
}: {
  label: string;
  on: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={[
        "min-h-8 rounded border-2 px-2.5 py-1 text-[10px] font-black tracking-wider transition",
        on
          ? "border-[var(--orange)] bg-[var(--orange)] text-white"
          : "border-[var(--navy)] bg-[var(--beige)] text-[var(--text-muted)] hover:bg-[var(--silver)]",
      ].join(" ")}
    >
      {label}
    </button>
  );
}

export function Controls({ state, update, midiStatus }: Props) {
  return (
    <div className="retro-panel grid gap-4 rounded-xl p-3 sm:grid-cols-2 sm:p-4 xl:grid-cols-4">
      <div className="space-y-3">
        <Slider
          label="Master"
          value={state.masterVolume}
          min={0}
          max={1}
          step={0.01}
          display={`${Math.round(state.masterVolume * 100)}%`}
          onChange={(v) => update({ masterVolume: v })}
        />
        <Slider
          label="Reverb"
          value={state.reverbMix}
          min={0}
          max={0.6}
          step={0.01}
          display={`${Math.round((state.reverbMix / 0.6) * 100)}%`}
          onChange={(v) => update({ reverbMix: v })}
        />
      </div>

      <div className="space-y-3">
        <Slider
          label="Attack"
          value={state.attack}
          min={0.002}
          max={0.4}
          step={0.002}
          display={`${Math.round(state.attack * 1000)}ms`}
          onChange={(v) => update({ attack: v })}
        />
        <Slider
          label="Decay"
          value={state.decay}
          min={0.05}
          max={3}
          step={0.05}
          display={`${state.decay.toFixed(2)}s`}
          onChange={(v) => update({ decay: v })}
        />
      </div>

      <div className="space-y-3">
        <Slider
          label="Sustain"
          value={state.sustain}
          min={0}
          max={1}
          step={0.01}
          display={state.sustain.toFixed(2)}
          onChange={(v) => update({ sustain: v })}
        />
        <Slider
          label="Release"
          value={state.release}
          min={0.05}
          max={3}
          step={0.05}
          display={`${state.release.toFixed(2)}s`}
          onChange={(v) => update({ release: v })}
        />
      </div>

      <div className="space-y-3">
        <Slider
          label="Octave"
          value={state.octave}
          min={-2}
          max={2}
          step={1}
          display={state.octave > 0 ? `+${state.octave}` : `${state.octave}`}
          onChange={(v) => update({ octave: v })}
        />
        <Slider
          label="Transpose"
          value={state.transpose}
          min={-12}
          max={12}
          step={1}
          display={`${state.transpose > 0 ? "+" : ""}${state.transpose} st`}
          onChange={(v) => update({ transpose: v })}
        />
      </div>

      <div className="flex flex-wrap gap-2 sm:col-span-2 xl:col-span-4">
        <Toggle label={state.hold ? "Hold: on" : "Hold: off"} on={state.hold} onClick={() => update({ hold: !state.hold })} />
        <Toggle label={state.mute ? "Muted" : "Sound on"} on={state.mute} onClick={() => update({ mute: !state.mute })} />
        <Toggle label="Scale snap" on={state.scaleSnap} onClick={() => update({ scaleSnap: !state.scaleSnap })} />
        <Toggle label="Key hints" on={state.showKeys} onClick={() => update({ showKeys: !state.showKeys })} />
        <Toggle
          label="Color: block"
          on={state.colorMode.by === "block"}
          onClick={() =>
            update({ colorMode: { by: state.colorMode.by === "block" ? "category" : "block" } })
          }
        />
        <Toggle
          label={state.midiEnabled ? midiStatus : "MIDI: enable"}
          on={state.midiEnabled}
          onClick={() => update({ midiEnabled: !state.midiEnabled })}
        />
      </div>
    </div>
  );
}
