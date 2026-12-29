// The message at the top and the switch button above it.
// They live in a closed shadow root, away from the page's styles.

let host: HTMLElement | null = null;
let message: HTMLElement;
let button: HTMLButtonElement;
let covers: HTMLElement;
let timer = 0;
let aboutTyping = false;

function draw(): void {
  if (!host) {
    host = document.createElement("dpdp-shield");
    const root = host.attachShadow({ mode: "closed" });
    root.innerHTML = `<style>
      div, button { position: fixed; z-index: 2147483647; font: 600 14px/1.45 system-ui, sans-serif; color: #fff;
        background: #0b3634; border: 1px solid rgb(255 255 255 / .22); box-shadow: 0 8px 28px rgb(0 0 0 / .28); }
      div, button { left: 50%; top: 10px; transform: translateX(-50%); width: max-content; }
      button:not([hidden]) ~ div { top: 58px; }
      div { max-width: min(420px, 90vw);
        padding: 11px 16px; border-radius: 12px; pointer-events: none; }
      div[data-kind=stop] { background: #b3261e; }
      div:empty { display: none; }
      section span { position: fixed; z-index: 1; overflow: hidden; white-space: pre; pointer-events: none;
        background: #ffd5a3; color: #5b2c00; }
      section b { display: inline-block; font: inherit; transform-origin: 0 50%; }
      button { padding: 7px 14px; border-radius: 10px; cursor: pointer; }
      button:hover { background: #0e6b63; }
      button[aria-pressed=true] { background: #ffd5a3; color: #5b2c00; }
      button:focus-visible { outline: 3px solid #f0913a; outline-offset: 2px; }
      button[hidden] { display: none; }
    </style><section></section><button type="button" hidden></button><div role="status"></div>`;
    message = root.querySelector("div")!;
    covers = root.querySelector("section")!;
    button = root.querySelector("button")!;
  }
  if (!host.isConnected) document.documentElement.append(host);
}

/** A place for things drawn on top of the page, below our own messages. */
export function layer(): HTMLElement {
  draw();
  return covers;
}

export function notice(text: string, kind: "info" | "stop" = "info", forMs = 0): void {
  draw();
  clearTimeout(timer);
  message.dataset.kind = kind;
  message.textContent = text;
  aboutTyping = false;
  if (forMs) timer = window.setTimeout(() => (message.textContent = ""), forMs);
}

/** A message about the text being typed. An empty one only removes an earlier message of this kind. */
export function typingNotice(text: string, kind: "info" | "stop" = "info"): void {
  if (!text && !aboutTyping) return;
  notice(text, kind);
  aboutTyping = !!text;
}

/** The button that switches between real values and what the AI got. */
export function switchButton(visible: boolean, showingSent: boolean, onClick: () => void): void {
  if (!visible && !host) return;
  draw();
  button.hidden = !visible;
  button.setAttribute("aria-pressed", String(showingSent));
  button.textContent = showingSent ? "This is what ChatGPT got. Show my values" : "Show what ChatGPT got";
  button.onclick = onClick;
}
