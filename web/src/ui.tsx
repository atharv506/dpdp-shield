import { useRef, useState } from "react";
import { GITHUB } from "./content";

const Logo = () => (
  <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
    <path d="M16 2 28 6.5V15c0 7.4-4.9 12.6-12 15C8.9 27.6 4 22.4 4 15V6.5Z" fill="#ffb866" />
    <rect x="9" y="12.5" width="14" height="6" rx="1.5" fill="#0b3634" />
  </svg>
);

export const Header = () => (
  <header>
    <a className="brand" href="/">
      <Logo />
      DPDP Shield
    </a>
    <nav>
      <a href="/extension/">Extension</a>
      <a href="/#results">Results</a>
      <a href="/developers/">Developers</a>
      <a href={GITHUB}>GitHub</a>
    </nav>
  </header>
);

export const Footer = () => (
  <footer>
    <p>
      A student project, tested on made-up messages only. It misses some IDs, and using it does not make anyone DPDP
      compliant. <a href="/privacy/">Privacy</a> · <a href={GITHUB}>Code on GitHub</a>
    </p>
  </footer>
);

/** A screenshot that opens at full size when pressed. */
function Screen({ title, src, height, alt }: { title: string; src: string; height: number; alt: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <figure>
      <figcaption>{title}</figcaption>
      <button className="zoom" aria-label={`Enlarge: ${title}`} onClick={() => dialog.current?.showModal()}>
        <img src={src} width="680" height={height} loading="lazy" alt={alt} />
      </button>
      {/* A press anywhere closes it, and so does Escape. */}
      <dialog ref={dialog} aria-label={title} onClick={() => dialog.current?.close()}>
        <button className="close">Close</button>
        <div>
          <img src={src} width="680" height={height} loading="lazy" alt={alt} />
        </div>
      </dialog>
    </figure>
  );
}

/** The same chat twice: with real values, and with the tokens ChatGPT got. */
export const Screens = () => (
  <div className="screens">
    <Screen
      title="What you see"
      src="/you-see.png"
      height={722}
      alt="A ChatGPT chat asking for a bank email. The PAN and phone number are visible, marked in orange."
    />
    <Screen
      title="What ChatGPT got"
      src="/chatgpt-got.png"
      height={728}
      alt="The same chat with the tokens IN_PAN_4 and IN_PHONE_4 in place of the PAN and phone number."
    />
    <p className="tip">Press a picture to enlarge it.</p>
  </div>
);

/** Code samples with one tab each and a Copy button. */
export function Code({ tabs }: { tabs: { label: string; code: string }[] }) {
  const [tab, setTab] = useState(0);
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(tabs[tab].code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false); // the browser refused; the code can still be selected by hand
    }
  }
  return (
    <div className="code">
      <div className="tabs">
        {tabs.length === 1 && <span>{tabs[0].label}</span>}
        {tabs.length > 1 && tabs.map((c, i) => (
          <button key={c.label} aria-pressed={tab === i} onClick={() => setTab(i)}>
            {c.label}
          </button>
        ))}
        <button className="copy" onClick={copy}>
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre tabIndex={0}>
        <code>{tabs[tab].code}</code>
      </pre>
    </div>
  );
}
