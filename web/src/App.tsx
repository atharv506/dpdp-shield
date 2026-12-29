import { useEffect, useMemo, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { API, CODE, explain, NAMES, pretendAi, RESULTS, SAMPLES } from "./content";
import { redact, restore, type Entity, type Mode } from "./shield";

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

const Logo = () => (
  <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
    <path d="M16 2 28 6.5V15c0 7.4-4.9 12.6-12 15C8.9 27.6 4 22.4 4 15V6.5Z" fill="#ffb866" />
    <rect x="9" y="12.5" width="14" height="6" rx="1.5" fill="#0b3634" />
  </svg>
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

function Code() {
  const [tab, setTab] = useState(0);
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(CODE[tab].code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false); // the browser refused; the code can still be selected by hand
    }
  }
  return (
    <div className="code">
      <div className="tabs">
        {CODE.map((c, i) => (
          <button key={c.label} aria-pressed={tab === i} onClick={() => setTab(i)}>
            {c.label}
          </button>
        ))}
        <button className="copy" onClick={copy}>
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre tabIndex={0}>
        <code>{CODE[tab].code}</code>
      </pre>
    </div>
  );
}

export default function App() {
  return (
    <>
      <div className="top">
        <header>
          <a className="brand" href="#top">
            <Logo />
            DPDP Shield
          </a>
          <nav>
            <a href="#results">Results</a>
            <a href="#use">For developers</a>
          </nav>
        </header>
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

        <section className="results" id="results">
          <div className="text">
            <h2>It found 92% of IDs in our test. Microsoft Presidio found 44%.</h2>
            <p>
              Presidio is a good free tool, but it has no built-in detector for UPI IDs, IFSC codes or Indian bank
              accounts. On the five types both support, it found slightly more than we did (93.7% against 91.4%), with
              14 false alarms against 0.
            </p>
            <p>
              The test used 67 message templates filled with made-up values. It is small: voter ID has a single
              template, and we missed it.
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
              Use the Python library, call the web API, or plug the detectors into Presidio. The library has no
              dependencies.
            </p>
            <a className="button" href={`${API}/docs`}>
              Try the API
            </a>
            <p className="note">The API is on a free server, so its first answer can take about a minute.</p>
          </div>
          <Code />
        </section>
      </main>

      <footer>
        <p>
          A student project, tested on made-up messages only. It misses some IDs, and using it does not make anyone DPDP
          compliant.
        </p>
      </footer>
    </>
  );
}
