import { useEffect, useState } from "react";
import { engine } from "../audio/engine";
import { ELEMENT_BY_NUMBER } from "../data/elements";

/**
 * Optional Web MIDI input. MIDI note 48 (C3) maps to element 1 and ascends
 * chromatically. Returns a human-readable status string for the UI.
 */
export function useMIDI(enabled: boolean): string {
  const [status, setStatus] = useState("MIDI: off");

  useEffect(() => {
    if (!enabled) {
      setStatus("MIDI: off");
      return;
    }
    if (!navigator.requestMIDIAccess) {
      setStatus("MIDI: unsupported");
      return;
    }

    let access: MIDIAccess | null = null;

    const handle = (data: Uint8Array) => {
      const command = data[0] & 0xf0;
      const note = data[1];
      const velocity = data[2];
      const z = note - 47; // note 48 -> element 1
      if (!ELEMENT_BY_NUMBER[z]) return;
      if (command === 0x90 && velocity > 0) {
        engine.play(z, { velocity: velocity / 127 });
      } else if (command === 0x80 || (command === 0x90 && velocity === 0)) {
        engine.stop(z);
      }
    };

    navigator
      .requestMIDIAccess()
      .then((a) => {
        access = a;
        let count = 0;
        a.inputs.forEach((input) => {
          count++;
          input.onmidimessage = (e) => {
            if (e.data) handle(e.data);
          };
        });
        setStatus(count ? `MIDI: ${count} device(s)` : "MIDI: no devices");
      })
      .catch(() => setStatus("MIDI: blocked"));

    return () => {
      access?.inputs.forEach((input) => (input.onmidimessage = null));
    };
  }, [enabled]);

  return status;
}
