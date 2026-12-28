import "bloodterm/terminal.css";
import "./view.css";
import type { ExperimentalTerminalConnection, ExperimentalTerminalRendererProps } from "@get-bb/plugin-sdk/app";
import type { Terminal } from "bloodterm";
import { fromXterm } from "bloodterm/theme.js";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { fileOf, findFiles, folderOf } from "./files";
import { Keys } from "./Keys";

const LATE = 800; // ms after which a broken line is worth a word
// bb serves no .wasm file for a plugin, so it comes as a script.
// Programs ask for Kitty's keys and, right behind it, who the terminal is. bb answers the second question itself, so
// this answer would come too late: Neovim then leaves its own keys on when it ends, and Ctrl+C is no Ctrl+C any more.
const KITTY_KEYS = /\x1b\[\?\d+u/gu;
const load = () => Promise.all([import("bloodterm"), import("bloodterm/inline.js")]).then(([module]) => module);
export const preload = (): void => { void load().catch(() => undefined); };

// bb has shortcuts for keys that no shell knows: with Alt or Command, function keys, and Ctrl with Shift or a digit.
const mayBeBbs = (e: KeyboardEvent): boolean =>
  e.type === "keydown" && (e.altKey || e.metaKey || /^F\d+$/u.test(e.key) || (e.ctrlKey && (e.shiftKey || !/^[a-z [\\\]/]$/iu.test(e.key))));

export function TerminalView(props: ExperimentalTerminalRendererProps) {
  const { session, isOpen, autoFocus, findRequest, appearance, addToChat, tapFeedback } = props;
  const place = useRef<HTMLDivElement>(null), latest = useRef(props), folder = useRef<string>(undefined);
  const [term, setTerm] = useState<Terminal | null>(null);
  const [note, setNote] = useState(""), [selected, setSelected] = useState(false), [held, setHeld] = useState(0);
  useLayoutEffect(() => { latest.current = props; });

  useEffect(() => {
    const element = place.current!, words = new TextDecoder();
    let gone = false, opened: Terminal | null = null, line: ExperimentalTerminalConnection | null = null, late: ReturnType<typeof setTimeout> | undefined;
    const now = () => latest.current;
    void (async () => {
      const { openTerminal } = await load();
      if (gone) return;
      const { colors, fontFamily } = now().appearance;
      const term = await openTerminal(element, {
        fontSize: 12, paddingX: 8, theme: fromXterm(colors), fontFamily,
        onData: (bytes, from) => {
          const text = words.decode(bytes), said = from === "terminal" ? text.replace(KITTY_KEYS, "") : text;
          if (said) line?.send(said);
        },
        onSize: (size) => line?.resize(size),
        onTitle: (title) => now().onTitleChange(title),
        onFolder: (address) => { folder.current = folderOf(address) ?? folder.current; },
        onKey: (e) => { if (!mayBeBbs(e) || !now().dispatchAppCommandKey(e)) return true; e.preventDefault(); return false; },
        findLinks: findFiles,
        onLink: (uri) => { const file = fileOf(uri); if (file) now().openFile({ ...file, cwd: folder.current }); else now().openUrl(uri); },
        onSelection: setSelected, onModifiers: setHeld,
      });
      if (gone) { term.close(); return; }
      opened = term;
      line = now().connect({
        ...term.size,
        onOutput: (data, drawn) => term.write(data, drawn),
        onReset: () => term.write("\x1bc"),
        onNotice: (text) => term.write(`\r\n\x1b[2m${text}\x1b[0m\r\n`),
        onStateChange: (state) => {
          clearTimeout(late);
          if (state === "reconnecting") late = setTimeout(() => setNote("Reconnecting …"), LATE); else setNote("");
        },
      });
      setTerm(term);
    })().catch((e: unknown) => { if (!gone) setNote(e instanceof Error ? e.message : String(e)); });
    return () => {
      gone = true;
      clearTimeout(late);
      line?.close();
      opened?.close();
      folder.current = undefined;
      setTerm(null); setNote(""); setSelected(false); setHeld(0);
    };
  }, [session.id]);

  useEffect(() => { term?.setOptions({ theme: fromXterm(appearance.colors), fontFamily: appearance.fontFamily }); }, [term, appearance]);
  useEffect(() => { term?.setOptions({ readOnly: session.status !== "running" }); }, [term, session.status]);
  useEffect(() => { if (term && isOpen && autoFocus) { term.focus(); latest.current.onAutoFocusHandled(); } }, [term, isOpen, autoFocus]);
  // The number that we start with is an old one.
  const found = useRef(findRequest);
  useEffect(() => { if (term && findRequest > found.current) term.openFind(); found.current = findRequest; }, [term, findRequest]);
  // What the mouse has selected; a finger has a button for it.
  const copy = () => { if (term?.state.selected && latest.current.copyOnSelect) void term.copy(); };

  const shown = session.status === "disconnected" ? "Terminal disconnected" : note;
  return (
    <div className="bloodterm-bb">
      <div className="bloodterm-bb-text">
        <div ref={place} onMouseUp={copy} />
        {shown ? <p role="status">{shown}</p> : null}
        {selected && addToChat ? (
          <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => { tapFeedback(); addToChat(term!.selection()); term!.clearSelection(); }}>Add to chat</button>
        ) : null}
      </div>
      {term ? <Keys term={term} held={held} tapFeedback={tapFeedback} /> : null}
    </div>
  );
}
