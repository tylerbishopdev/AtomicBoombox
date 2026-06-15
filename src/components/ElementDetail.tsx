import { engine } from "../audio/engine";
import { CATEGORY_LABELS } from "../lib/colors";
import type { ElementData } from "../lib/types";

interface Props {
  el: ElementData | null;
  onPlay: (el: ElementData) => void;
}

export function ElementDetail({ el, onPlay }: Props) {
  if (!el) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-white/45">
        Hover, long-press, or right-click a pad to inspect an element — its
        spectral lines and the audible frequencies they map to.
      </div>
    );
  }

  const partials = el.hasTone ? engine.getPartials(el) : [];
  const hasRealLines = !!el.lines;

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
      <div className="flex items-baseline justify-between">
        <div>
          <span className="text-3xl font-bold">{el.symbol}</span>
          <span className="ml-2 text-lg text-white/80">{el.name}</span>
        </div>
        <span className="font-mono text-sm text-white/50">#{el.number}</span>
      </div>

      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-white/70">
        <div className="flex justify-between"><dt>Mass</dt><dd className="font-mono">{el.mass}</dd></div>
        <div className="flex justify-between"><dt>Block</dt><dd className="font-mono">{el.block}</dd></div>
        <div className="flex justify-between"><dt>Group</dt><dd className="font-mono">{el.group}</dd></div>
        <div className="flex justify-between"><dt>Period</dt><dd className="font-mono">{el.period}</dd></div>
        <div className="col-span-2 flex justify-between">
          <dt>Category</dt>
          <dd>{CATEGORY_LABELS[el.category]}</dd>
        </div>
      </dl>

      {el.hasTone ? (
        <>
          <p className="mt-3 text-[11px] leading-relaxed text-fuchsia-200/80">
            You are hearing {el.name}'s light, transposed into sound — its{" "}
            {hasRealLines ? "measured emission lines" : "spectrum (modelled from its atomic number)"}{" "}
            folded into the audible range and summed as partials.
          </p>
          <div className="mt-2 overflow-hidden rounded-lg border border-white/10">
            <table className="w-full text-[10px]">
              <thead className="bg-white/5 text-white/45">
                <tr>
                  {hasRealLines && <th className="px-2 py-1 text-left">λ (nm)</th>}
                  <th className="px-2 py-1 text-left">Tone (Hz)</th>
                  <th className="px-2 py-1 text-right">Level</th>
                </tr>
              </thead>
              <tbody className="font-mono text-white/75">
                {partials.map((p, i) => (
                  <tr key={i} className="odd:bg-white/[0.02]">
                    {hasRealLines && <td className="px-2 py-0.5">{el.lines![i]?.[0]?.toFixed(1) ?? "—"}</td>}
                    <td className="px-2 py-0.5">{p.freq.toFixed(1)}</td>
                    <td className="px-2 py-0.5 text-right">{Math.round(p.amp * 100)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            onClick={() => onPlay(el)}
            className="mt-3 w-full rounded-lg border border-fuchsia-400/50 bg-fuchsia-500/20 py-1.5 text-sm font-semibold text-fuchsia-100 hover:bg-fuchsia-500/30"
          >
            ▶ Play {el.symbol}
          </button>
        </>
      ) : (
        <p className="mt-3 rounded-lg border border-amber-400/20 bg-amber-500/10 p-2 text-[11px] leading-relaxed text-amber-200/80">
          No tone. Atom Tones reports no observed emission spectrum for {el.name}
          {" "}(this applies to elements 85, 87, and 100–118), so this pad is
          intentionally silent.
        </p>
      )}
    </div>
  );
}
