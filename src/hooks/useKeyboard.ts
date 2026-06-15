import { useEffect } from "react";
import { engine } from "../audio/engine";
import { KEY_TO_ELEMENT } from "../lib/keymap";

/** Plays elements from the QWERTY keyboard. Ignores typing in form fields and
 *  the OS key-repeat so held keys don't retrigger. */
export function useKeyboard(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const down = new Set<string>();

    const isTyping = (t: EventTarget | null) =>
      t instanceof HTMLElement &&
      (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);

    const onDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      const key = e.key.toLowerCase();
      const z = KEY_TO_ELEMENT[key];
      if (!z || down.has(key)) return;
      down.add(key);
      engine.play(z, { velocity: 0.9 });
    };

    const onUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (!down.has(key)) return;
      down.delete(key);
      const z = KEY_TO_ELEMENT[key];
      if (z) engine.stop(z);
    };

    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, [enabled]);
}
