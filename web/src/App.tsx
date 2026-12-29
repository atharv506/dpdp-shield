import { useMemo, useState, type ReactNode } from "react";
import { redact, restore, type Entity, type Mode } from "./shield";

const NAMES: Record<string, string> = {
  IN_AADHAAR: "Aadhaar",
  IN_PAN: "PAN",
  IN_UPI: "UPI ID",
  IN_PHONE: "Phone",
  IN_GSTIN: "GSTIN",
  IN_IFSC: "IFSC code",
  IN_VOTER: "Voter ID",
  IN_BANK_ACCOUNT: "Bank account",
};

// Every number here is made up.
const SAMPLES = [
  { label: "KYC", text: "bhai mera aadhar 2345 6789 0124 hai aur pan ABCPE1234F, kal tak KYC kar dena" },
  { label: "UPI payment", text: "paise rahul.test@okaxis pe bhej do, problem ho toh call karo 98765 43210" },
  { label: "Bank transfer", text: "NEFT ke liye account 91088289275307 aur IFSC ABCD0123456 use karna" },
  { label: "हिंदी", text: "मेरा पैन ABCPE1234F है, कृपया मेरे मोबाइल 9876543210 पर कॉल करें" },
  { label: "Look-alikes", text: "order 7732093717 ka refund ₹12,34,567 kab aayega? OTP 482913, mail help@example.com" },
];

const MODES: { value: Mode; label: string }[] = [
  { value: "token", label: "Token" },
  { value: "mask", label: "Hide all" },
  { value: "last4", label: "Last 4" },
];

/** A made-up AI reply that mentions whatever it was shown. */
function pretendAi(prompt: string): string {
  const tokens = [...new Set(prompt.match(/<IN_[A-Z_]+_\d+>/g) ?? [])];
  if (tokens.length === 0) return "Theek hai! Aur kuch madad chahiye?";
  return `Theek hai! Maine note kar liya: ${tokens.join(", ")}. Aur kuch madad chahiye?`;
}

function explain(reason: string): string {
  const [kind, word] = reason.split(":");
  const plain: Record<string, string> = {
    pattern: "right shape",
    verhoeff: "check digit is correct",
    structure: "valid structure",
    check_char: "check character is correct",
    known_handle: "known UPI handle",
    country_code: "has +91",
    context: `“${word}” is nearby`,
  };
  return plain[kind] ?? reason;
}

const PYTHON = `from dpdp_shield import redact, restore

safe = redact("mera pan ABCPE1234F hai")
reply = ask_ai(safe.text)          # sees <IN_PAN_1>
print(restore(reply, safe.mapping))`;

export default function App() {
  const [text, setText] = useState(SAMPLES[0].text);
  const [mode, setMode] = useState<Mode>("token");
  const [active, setActive] = useState<number | null>(null); // the ID being pointed at
  const [copied, setCopied] = useState(false);
  const { text: safe, entities, masked, mapping } = useMemo(() => redact(text, mode), [text, mode]);

  /** The message with each found ID drawn by `draw`. */
  function withIds(draw: (e: Entity, i: number) => ReactNode): ReactNode[] {
    const parts: ReactNode[] = [];
    let cursor = 0;
    entities.forEach((e, i) => {
      parts.push(text.slice(cursor, e.start), draw(e, i));
      cursor = e.end;
    });
    return [...parts, text.slice(cursor)];
  }

  const pointAt = (i: number) => ({ onMouseEnter: () => setActive(i), onMouseLeave: () => setActive(null) });
  const lit = (i: number) => (active === i ? "lit" : undefined);

  async function copy() {
    try {
      await navigator.clipboard.writeText(safe);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false); // the browser refused; the text can still be selected by hand
    }
  }

  return (
    <>
      <div className="hero">
        <header>
          <strong>DPDP Shield</strong>
          <nav>
            <a href="#results">Results</a>
            <a href="#use">Use it</a>
            <a href="https://dpdp-shield-i1vw.onrender.com/docs">API</a>
          </nav>
        </header>

        <main>
          <div className="intro">
            <h1>See what the AI sees</h1>
            <p>
              DPDP Shield masks Aadhaar, PAN, UPI IDs and other Indian IDs before a message reaches an AI. It runs
              in your browser here, so what you type is not sent anywhere.
            </p>
          </div>

          <div className="samples" role="group" aria-label="Sample messages">
            {SAMPLES.map((s) => (
              <button key={s.label} aria-pressed={text === s.text} onClick={() => setText(s.text)}>
                {s.label}
              </button>
            ))}
          </div>

          <div className="sheets">
            <section className="sheet typed">
              <label htmlFor="message">You type</label>
              {/* The layer behind the textarea draws the highlights and sets its height. */}
              <div className="editor">
                <div className="layer" aria-hidden="true">
                  {withIds((e, i) => (
                    <mark key={e.start} className={lit(i)}>
                      {e.value}
                    </mark>
                  ))}
                  {"\n"}
                </div>
                <textarea
                  id="message"
                  maxLength={5000}
                  spellCheck={false}
                  placeholder="Type a message with made-up numbers"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              </div>
              <button className="plain" onClick={() => setText("")} disabled={!text}>
                Clear
              </button>
            </section>

            <section className="sheet seen">
              <h2>The AI sees</h2>
              <p className="message" aria-live="polite">
                {withIds((e, i) => (
                  <span key={`${e.start}-${masked[i]}`} className={`bar ${lit(i) ?? ""}`} {...pointAt(i)}>
                    {masked[i].replace(/^<|>$/g, "")}
                  </span>
                ))}
              </p>
              <div className="tools">
                <fieldset>
                  <legend>Mask with</legend>
                  {MODES.map((m) => (
                    <label key={m.value}>
                      <input type="radio" name="mode" checked={mode === m.value} onChange={() => setMode(m.value)} />
                      {m.label}
                    </label>
                  ))}
                </fieldset>
                <button className="plain" onClick={copy} disabled={!text}>
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            </section>

            <section className="sheet back">
              <h2>You get back</h2>
              {mode === "token" ? (
                <p className="message">
                  {pretendAi(safe)
                    .split(/(<IN_[A-Z_]+_\d+>)/)
                    .map((part, i) => (i % 2 ? <mark key={i}>{restore(part, mapping)}</mark> : part))}
                </p>
              ) : (
                <p className="message">These values are hidden for good. Choose Token to get them back in the reply.</p>
              )}
              <small>The AI here is a pretend one.</small>
            </section>
          </div>
        </main>
      </div>

      <section className="band">
        <h2>What was found, and why</h2>
        {entities.length === 0 ? (
          <p>Nothing personal found. Order numbers, OTPs, amounts and emails are left alone.</p>
        ) : (
          <ul className="why">
            {entities.map((e, i) => (
              <li key={e.start} className={lit(i)} {...pointAt(i)}>
                <strong>{NAMES[e.type]}</strong>
                <span>{e.reasons.map(explain).join(", ")}</span>
                <span>score {e.score.toFixed(2)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="band" id="results">
        <h2>In our test, it found twice as many IDs as Microsoft Presidio</h2>
        <dl className="bars">
          <dt>DPDP Shield</dt>
          <dd><i style={{ width: "91.9%" }} /><b>91.9%</b></dd>
          <dt>Presidio</dt>
          <dd><i style={{ width: "44.3%" }} /><b>44.3%</b></dd>
        </dl>
        <p>
          Share of IDs found in 67 test message templates with made-up values. Presidio has no built-in detector for UPI
          IDs, IFSC codes or Indian bank accounts. On the five types both tools support, Presidio found slightly more
          (93.7% against 91.4%) but raised 14 false alarms against 0.
        </p>
      </section>

      <section className="band split" id="use">
        <div>
          <h2>Use it in your own code</h2>
          <p>
            It is a Python library with no dependencies. There is also a <a href="https://dpdp-shield-i1vw.onrender.com/docs">web API</a>{" "}
            to try, and a plug-in for Presidio. The API is on a free server, so its first answer can take a minute.
          </p>
        </div>
        <pre><code>{PYTHON}</code></pre>
      </section>

      <footer className="band">
        A student project, tested on made-up messages only. It misses some IDs, and using it does not make anyone DPDP
        compliant.
      </footer>
    </>
  );
}
