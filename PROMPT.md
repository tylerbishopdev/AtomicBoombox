# Build Prompt — "Atomic Boombox": A Periodic-Table Sample Pad

Use this prompt to instruct an AI coding agent (or a developer) to build the app. Paste it as-is, or trim the sections you don't need.

---

## Role & Goal

You are a senior front-end engineer building **Atomic Boombox**, a browser-based **sample-pad / launchpad** instrument where every pad is an element of the periodic table. Tapping a pad triggers that element's signature tone, sourced from the **Atom Tones** sound mapping. The result should feel like a cross between an MPC/Ableton drum-pad grid and an interactive periodic table — playable, performable, and beautiful.

The deliverable is a working, self-contained web app I can run locally and deploy as a static site.

## What the source material is (ground truth)

The sounds come from **Atom Tones** (https://atomtones.com), which converts each element's **atomic emission spectral lines** into **audible frequencies** using additive synthesis with an exponential decay envelope. Important facts that must shape the implementation:

- Each element maps to **one tone** (a blend of that element's spectral-line frequencies).
- Audio files are hosted under `https://atomtones.com/wp-content/uploads/` as **MP3** and **M4A**, named sequentially by atomic number and element name, e.g. `1-Hydrogen-new-raw.mp3`, `2-Helium-Tone.mp3`. **File naming is inconsistent**, so do not assume a single template — see "Audio sourcing" below.
- **Elements 85 (At), 87 (Fr), and 100–118 have no observed spectrum** and therefore **no tone**. These pads must render as **disabled/silent** with a clear visual treatment, never as broken audio.

## Audio sourcing strategy (do this carefully)

Because the upstream filenames are irregular and hot-linking a third-party WordPress uploads folder is fragile, implement audio in two layers:

1. **Data-driven manifest.** Create `src/data/elements.ts` (or `.json`) containing all 118 elements with: atomic number, symbol, name, group, period, category (alkali metal, noble gas, etc.), block (s/p/d/f), CPK/category color, `hasTone: boolean`, and an optional `audioUrl`. Leave `audioUrl` empty where unknown and set `hasTone: false` for 85, 87, and 100–118.
2. **Synthesis fallback (REQUIRED).** Implement a **Web Audio API additive-synthesis fallback** that generates an element's tone in-browser from its spectral lines when no audio file is present. This guarantees the app is fully playable with **zero external dependencies** and mirrors how Atom Tones actually produces the sounds:
   - For each element, take a small set of its strongest visible-spectrum emission lines (wavelength in nm → frequency), map them into the audible range (transpose by octaves so they land roughly 80 Hz–4 kHz), and sum sine partials weighted by relative line intensity.
   - Apply a per-pad **ADSR / exponential-decay** envelope (fast attack, exponential release) so it reads as a struck/plucked tone, not a drone.
   - Bundle a compact `spectralLines` table (a few lines per element) in the elements data. If full spectral data is impractical, derive a deterministic pseudo-spectrum from atomic number so every enabled pad still produces a distinct, repeatable pitch.
   - Provide a config flag `AUDIO_SOURCE: 'files' | 'synth' | 'auto'` (default `auto`: use `audioUrl` if set and reachable, otherwise synthesize).

Do not let the app fail or go silent if atomtones.com is unreachable.

## Core features

**The pad grid**
- Render the **full periodic table layout** (18 columns × 7 periods, plus the lanthanide/actinide rows offset below) as the primary pad surface. Each cell is a pad showing atomic number, symbol, and name.
- Pads are colored by element **category** (configurable to also color by block or by tone pitch).
- Tapping/clicking a pad **triggers its tone**, shows a press animation, and lights up. Disabled pads (no tone) are visibly dimmed and play nothing (optional soft "no-spectrum" click).
- **Polyphony:** multiple pads can sound at once (chords). Cap voices (e.g. 16) and steal oldest voice when exceeded.

**Performance controls**
- **Keyboard mapping:** map a playable subset to the QWERTY keyboard (and optionally MIDI input via the Web MIDI API) so the app is performable without a mouse. Show the key hint on each mapped pad.
- **Global controls:** master volume, attack/decay/sustain/release sliders, octave/transpose shift, and a "sustain/hold" toggle.
- **Sound modes:** dry vs. with a light reverb/delay send (Web Audio convolver or feedback delay).

**Sequencer (sample-pad essence)**
- A simple **step sequencer**: pick up to N elements as tracks, lay them on a 16-step grid, set BPM, and loop. Play/stop/clear, and per-step velocity. This is what turns it from a soundboard into an instrument.
- Persist the current kit + pattern to `localStorage`; support export/import of a pattern as JSON.

**Element detail**
- Hovering or long-pressing a pad reveals a card with the element's name, number, mass, category, block, and — when available — its mapped frequencies / spectral lines used to build the tone. Educational tie-in: "you are hearing element X's light, transposed into sound."

## Tech stack & constraints

- **TypeScript + React + Vite** (or Next.js static export). Tailwind CSS for styling. No backend required.
- All audio via the **Web Audio API** (one shared `AudioContext`, created/resumed on first user gesture to satisfy autoplay policies). Reuse buffers; preload/decode file-based samples lazily.
- Accessible: pads are real buttons, keyboard-navigable, with ARIA labels ("Hydrogen, atomic number 1, playable tone"). Respect `prefers-reduced-motion`. Honor a global mute and never autoplay on load.
- Responsive: full table on desktop; horizontally scrollable / zoomable on mobile with large touch targets and no double-tap-to-zoom interference.
- Performance: 60 fps interactions; no layout thrash when many pads light up.

## Visual design

- Dark, neon-on-glass "boombox / launchpad" aesthetic. Pads glow on trigger; subtle grid. Category legend.
- A small now-playing visualizer (waveform or spectrum analyser from an `AnalyserNode`) so the sound feels alive.
- Clean header with app name, master controls, and a mode toggle (Play / Sequence).

## Deliverables

1. Runnable project (`npm install && npm run dev`) with a production build (`npm run build`).
2. `src/data/elements.ts` — the full 118-element manifest with tone metadata and the spectral/synthesis data described above.
3. A documented `audio` module exposing `playElement(atomicNumber, velocity?)`, `stopElement(...)`, and the `AUDIO_SOURCE` config, with the file→synth fallback.
4. The pad grid, keyboard/MIDI input, performance controls, step sequencer, and element detail card.
5. `README.md` covering: how it works, the Atom Tones mapping concept, the audio-sourcing fallback, attribution/credit to https://atomtones.com, and a note on which elements have no tone (85, 87, 100–118) and why.
6. Sensible licensing/attribution note: the synthesized tones are generated locally; if/when official Atom Tones audio files are wired in, document that they are sourced from atomtones.com and used under that site's terms.

## Acceptance criteria

- Every element renders as a pad in correct periodic-table position; categories are color-coded.
- Clicking or pressing the mapped key for any **tone-bearing** element produces a distinct, pleasant struck tone; the three no-spectrum ranges are clearly disabled and silent.
- The app is fully playable with **no network access** (synthesis fallback) and **also** capable of using real Atom Tones files when URLs are supplied.
- Polyphony, master controls, and the step sequencer all work; patterns persist across reload.
- Works on desktop and mobile, is keyboard-accessible, and never autoplays audio before a user gesture.

## Nice-to-haves (only if time allows)

- "Scale snap" mode that quantizes element tones to a musical scale for more consonant jams.
- Preset "kits" (e.g. Noble Gases, Alkali Metals, "Organic" C/H/O/N/P/S) loadable with one click.
- Shareable URL that encodes the current kit + pattern.
- Record-to-WAV of a performance via `MediaRecorder`.
