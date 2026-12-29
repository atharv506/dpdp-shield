// A stand-in for ChatGPT with the same building blocks: a ProseMirror text box, a React
// message list, replies that arrive in pieces, and a plain textarea for editing a message.
import { WAYS } from "./copy-ways";
import { baseKeymap } from "prosemirror-commands";
import { keymap } from "prosemirror-keymap";
import { schema } from "prosemirror-schema-basic";
import { type Command, EditorState } from "prosemirror-state";
import { EditorView } from "prosemirror-view";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

declare global {
  interface Window { sent: string[]; reply: (sent: string) => string; breakEditor: boolean; split: boolean; email: boolean; saved: string }
}
window.sent = [];
window.reply = (sent) => `Theek hai: ${sent}. Ho gaya.`;

/** Like ChatGPT's email box: locked while the reply is written, then an editor that saves every change. */
function Email({ text, done }: { text: string; done: boolean }) {
  const mount = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const doc = schema.node("doc", null, text.split("\n").map((t) => schema.node("paragraph", null, t ? [schema.text(t)] : [])));
    const view = new EditorView(mount.current, {
      state: EditorState.create({ doc, plugins: [keymap(baseKeymap)] }),
      editable: () => done,
      attributes: { class: "email" },
      dispatchTransaction(this: EditorView, tr) {
        this.updateState(this.state.apply(tr));
        if (tr.docChanged) window.saved = this.state.doc.textBetween(0, this.state.doc.content.size, "\n");
      },
    });
    return () => view.destroy();
  }, [text, done]);
  return <div ref={mount} className="box" />;
}

function App() {
  const mount = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView>(null);
  const [messages, setMessages] = useState<{ who: string; text: string; done?: boolean }[]>(() => {
    const old = sessionStorage.getItem("old");
    return old ? [{ who: "user", text: old }] : [];
  });
  const [draft, setDraft] = useState<string | null>(null);
  const [empty, setEmpty] = useState(true);

  const deliver = (text: string) => {
    window.sent.push(text);
    const full = window.reply(text);
    setMessages((m) => [...m, { who: "user", text }, { who: "assistant", text: "" }]);
    let n = 0;
    const timer = setInterval(() => {
      n += 3;
      setMessages((m) => [...m.slice(0, -1), { who: "assistant", text: full.slice(0, n), done: n >= full.length }]);
      if (n >= full.length) clearInterval(timer);
    }, 5);
  };
  const send = () => {
    const { state } = view.current!;
    const text = state.doc.textBetween(0, state.doc.content.size, "\n", "\n");
    if (!text.trim()) return true;
    deliver(text);
    view.current!.dispatch(state.tr.delete(0, state.doc.content.size));
    return true;
  };
  const newLine: Command = (state, dispatch) => {
    dispatch?.(state.tr.replaceSelectionWith(schema.nodes.hard_break.create()));
    return true;
  };
  useEffect(() => {
    view.current = new EditorView(mount.current, {
      state: EditorState.create({ schema, plugins: [keymap({ Enter: send, "Shift-Enter": newLine }), keymap(baseKeymap)] }),
      attributes: { id: "prompt-textarea" },
      dispatchTransaction(this: EditorView, tr) {
        if (window.breakEditor && tr.docChanged) return this.updateState(this.state); // refuses every change
        this.updateState(this.state.apply(tr));
        setEmpty(!this.state.doc.textContent);
      },
    });
    return () => view.current!.destroy();
  }, []);

  return (
    <main>
      <h1>Fake ChatGPT</h1>
      {messages.map((m, i) => window.email && m.who === "assistant" ? <Email key={i} text={m.text} done={!!m.done} /> : (
        <p key={i} className={m.who} data-message-author-role={m.who}>
          {/* like the fade-in effect: each piece of a word in its own span */}
          {window.split ? m.text.split(/(\[|\]|_| )/).map((w, k) => <span key={k}>{w}</span>) : m.text}
        </p>
      ))}
      <button id="copy" onClick={() => navigator.clipboard.writeText(messages.at(-1)!.text)}>Copy</button>
      <button
        id="copy-rich"
        onClick={() => {
          const { text } = messages.at(-1)!;
          const blob = (type: string, t: string) => new Blob([t], { type });
          void navigator.clipboard.write([
            new ClipboardItem({ "text/plain": blob("text/plain", text), "text/html": blob("text/html", `<b>${text}</b>`), "web text/markdown": blob("web text/markdown", text) }),
          ]);
        }}
      >
        Copy
      </button>
      <button
        id="copy-old"
        onClick={() => {
          const area = document.createElement("textarea");
          area.value = messages.at(-1)!.text;
          document.body.append(area);
          area.select();
          document.execCommand("copy");
          area.remove();
        }}
      >
        Copy
      </button>
      {Object.entries(WAYS).map(([name, copy]) => (
        <button key={name} id={`way-${name}`} onClick={() => copy(messages.at(-1)!.text)}>{name}</button>
      ))}
      <button id="edit" onClick={() => setDraft("")}>Edit</button>
      {draft !== null && (
        <div>
          <textarea id="old" value={draft} onChange={(e) => setDraft(e.target.value)} />
          <div>
            <button id="save" onClick={() => { deliver(draft); setDraft(null); }}>Send</button>
          </div>
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); send(); }}>
        <div ref={mount} className="box" />
        <button type="button" id="send" data-testid="send-button" disabled={empty} onClick={send}>Send</button>
      </form>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
