import { useEffect, useMemo, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { CODE, explain, NAMES, pretendAi, RESULTS, SAMPLES } from "./content";
import { redact, restore, type Entity, type Mode } from "./shield";
import { Code, Footer, Header, Screens } from "./ui";

const MODES: { value: Mode; label: string }[] = [
  { value: "token", label: "Token" },
  { value: "mask", label: "Hide all" },
  { value: "last4", label: "Last 4" },
];
const TOKEN = /(<IN_[A-Z_]+_\d+>)/;

/** `text` with each found ID drawn by `draw`. */
function withIds(text: string, entities: Entity[], draw: (e: Entity, i: number) => ReactNode): ReactNode[] {
  const parts: ReactNode[] = [];
  let cursor = 0;
  entities.forEach((e, i) => {
    parts.push(text.slice(cursor, e.start), draw(e, i));
    cursor = e.end;
  });
  return [...parts, text.slice(cursor)];
}

const Private = ({ children }: { children: ReactNode }) => <mark>{children}</mark>;
const Masked = ({ children }: { children: string }) => (
  <span className="masked">{children.replace(/^<|>$/g, "")}</span>
);

const SendIcon = () => (
  <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M10 16V4M5 9l5-5 5 5" />
  </svg>
);

/** The reply keeps its space while the AI "types", so nothing jumps. */
function Reply({ typing, children }: { typing: boolean; children: ReactNode }) {
  return (
    <div className="bubble ai">
      <span className={typing ? "hold" : undefined}>{children}</span>
      {typing && (
        <span className="dots">
          <i />
          <i />
          <i />
        </span>
      )}
    </div>
  );
}

function Demo() {
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState({ text: SAMPLES[0].text, id: 0 });
  const [mode, setMode] = useState<Mode>("token");
  const [typing, setTyping] = useState(false);

  const { text: safe, entities, masked, mapping } = useMemo(() => redact(sent.text, mode), [sent, mode]);
  const waiting = useMemo(() => redact(draft).entities, [draft]);
  const reply = pretendAi(safe).split(TOKEN);

  useEffect(() => {
    if (!typing) return;
    const timer = setTimeout(() => setTyping(false), 900);
    return () => clearTimeout(timer);
  }, [typing, sent.id]);

  function send(text: string) {
    if (!text.trim()) return;
    setSent({ text: text.trim(), id: sent.id + 1 });
    setTyping(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function submit(event?: FormEvent) {
    event?.preventDefault();
    if (!draft.trim()) return;
    send(draft);
    setDraft("");
  }
  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <>
      <div className="window" id="demo">
        <section className="pane">
          <h2>Your chat</h2>
          <div className="chat" key={sent.id}>
            <div className="bubble you">
              {withIds(sent.text, entities, (e) => (
                <Private key={e.start}>{e.value}</Private>
              ))}
            </div>
            <Reply typing={typing}>
              {reply.map((part, i) => (i % 2 ? <Private key={i}>{restore(part, mapping)}</Private> : part))}
            </Reply>
          </div>
        </section>

        <section className="pane receives">
          <div className="pane-head">
            <h2>What the AI receives</h2>
            <fieldset className="segments">
              <legend className="sr-only">How to mask</legend>
              {MODES.map((m) => (
                <label key={m.value}>
                  <input type="radio" name="mode" checked={mode === m.value} onChange={() => setMode(m.value)} />
                  <span>{m.label}</span>
                </label>
              ))}
            </fieldset>
          </div>
          <div className="chat" key={sent.id} aria-live="polite">
            <div className="bubble you">
              {withIds(sent.text, entities, (e, i) => (
                <Masked key={e.start}>{masked[i]}</Masked>
              ))}
            </div>
            <Reply typing={typing}>
              {reply.map((part, i) => (i % 2 ? <Masked key={i}>{part}</Masked> : part))}
            </Reply>
          </div>
        </section>

        <form className="composer" onSubmit={submit}>
          <div className="samples" role="group" aria-label="Sample messages">
            {SAMPLES.map((s) => (
              <button type="button" key={s.label} aria-pressed={sent.text === s.text} onClick={() => send(s.text)}>
                {s.label}
              </button>
            ))}
          </div>
          <div className="field">
            {/* The layer behind the textarea draws the highlights and sets its height. */}
            <div className="editor">
              <div className="layer" aria-hidden="true">
                {withIds(draft, waiting, (e) => (
                  <Private key={e.start}>{e.value}</Private>
                ))}
                {"\u200b"}
              </div>
              <textarea
                id="message"
                aria-label="Your message"
                aria-describedby="hint"
                maxLength={2000}
                spellCheck={false}
                rows={1}
                placeholder="Type your own message"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onKeyDown}
              />
            </div>
            <button className="send" aria-label="Send" disabled={!draft.trim()}>
              <SendIcon />
            </button>
          </div>
          <p id="hint">
            {waiting.length > 0
              ? `${waiting.length} private ${waiting.length === 1 ? "detail" : "details"} will be masked when you send.`
              : "Use made-up numbers. Everything runs in your browser, and the AI is a pretend one."}
          </p>
        </form>
      </div>

      <section className="why">
        <h2>{entities.length ? "Every match comes with a reason" : "Nothing private, so nothing was masked"}</h2>
        {entities.length ? (
          <ul>
            {entities.map((e) => (
              <li key={e.start}>
                <strong>{NAMES[e.type]}</strong>
                <span>{explain(e.reasons)}.</span>
              </li>
            ))}
          </ul>
        ) : (
          <p>Order numbers, OTPs, amounts and dates can look like IDs. The detectors check before they mask.</p>
        )}
      </section>
    </>
  );
}

function Bar({ value, className }: { value: number | null; className: string }) {
  if (value === null) return <span className="none">Not built in</span>;
  return (
    <span className={`bar ${className}`}>
      <i style={{ width: `${value}%` }} />
      <b>{value}%</b>
    </span>
  );
}

export default function App() {
  return (
    <>
      <div className="top">
        <Header />
        <div className="intro" id="top">
          <h1>Chat with AI. Keep your Aadhaar to yourself.</h1>
          <p>
            DPDP Shield masks Indian IDs before a message reaches an AI, then puts them back in the reply. It
            understands Hinglish, Hindi and English.
          </p>
        </div>
      </div>

      <main>
        <Demo />

        <section className="extension" id="extension">
          <div className="text">
            <h2>Use it inside ChatGPT</h2>
            <p>
              Our free Chrome extension masks your message when you press send. This is one real chat, with a made-up PAN
              and phone number.
            </p>
            <a className="button" href="/extension/">
              Get the extension
            </a>
          </div>
          <Screens />
        </section>

        <section className="results" id="results">
          <div className="text">
            <h2>It found 93% of IDs in our test. Microsoft Presidio found 46%.</h2>
            <p>
              Presidio is a good free tool, but it has no built-in detector for UPI IDs, IFSC codes or Indian bank
              accounts. On the five types both support, it found about the same share (94.1% against our 94.6%), with
              54 false alarms against our 20. Most of those came from other codes that look like voter IDs.
            </p>
            <p>
              The test used 73 message templates filled with made-up values. It is small: voter ID appears only three
              times. Card numbers were added later and are not part of this comparison.
            </p>
          </div>
          <table>
            <caption className="sr-only">Share of IDs found, by type</caption>
            <thead>
              <tr>
                <th scope="col">IDs found</th>
                <th scope="col">DPDP Shield</th>
                <th scope="col">Presidio</th>
              </tr>
            </thead>
            <tbody>
              {RESULTS.map((r) => (
                <tr key={r.name}>
                  <th scope="row">{r.name}</th>
                  <td><Bar value={r.shield} className="ours" /></td>
                  <td><Bar value={r.presidio} className="theirs" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="use" id="use">
          <div className="text">
            <h2>Add it to your own app</h2>
            <p>
              Mask a message, send the masked text to any AI, then restore the reply. It takes two calls, and it works
              with ChatGPT, Claude, Gemini or your own model.
            </p>
            <dl className="ways">
              <dt>Python library</dt>
              <dd>Runs inside your app with no dependencies, so messages stay on your server.</dd>
              <dt>Web API</dt>
              <dd>Call it from any language. Try it with made-up numbers, or run your own copy with Docker.</dd>
              <dt>Presidio plug-in</dt>
              <dd>Adds UPI IDs, IFSC codes and bank accounts to Microsoft Presidio.</dd>
            </dl>
            <a className="button" href="/developers/">
              Read the developer guide
            </a>
          </div>
          <Code tabs={CODE} />
        </section>
      </main>

      <Footer />
    </>
  );
}
