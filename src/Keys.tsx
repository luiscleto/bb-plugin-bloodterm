import type { Terminal } from "bloodterm";

const SHIFT = 1, CTRL = 4;
const KEYS: [label: string, key: string, held?: number, name?: string][] = [
  ["esc", "Escape"], ["tab", "Tab"], ["⇧tab", "Tab", SHIFT, "Shift and Tab"], ["ctrl", ""],
  ["←", "ArrowLeft", 0, "Left"], ["↓", "ArrowDown", 0, "Down"], ["↑", "ArrowUp", 0, "Up"], ["→", "ArrowRight", 0, "Right"],
];

/** The keys that a phone's keyboard lacks. The stylesheet shows them on touchscreens only. */
export function Keys({ term, held, tapFeedback }: { term: Terminal; held: number; tapFeedback: () => void }) {
  return (
    <div className="bloodterm-bb-keys" role="group" aria-label="Terminal keys">
      {KEYS.map(([label, key, bits, name]) => (
        <button
          key={label} type="button" aria-label={name} aria-pressed={key ? undefined : !!(held & CTRL)}
          // The phone's keyboard stays as it is, open or closed.
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => { tapFeedback(); if (key) term.key(key, bits); else { term.holdModifiers(held ^ CTRL); term.focus(); } }}
        >{label}</button>
      ))}
    </div>
  );
}
