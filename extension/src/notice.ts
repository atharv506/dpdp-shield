// The small message at the top of the page. It lives in a closed shadow root, away from the page's styles.

let box: HTMLElement | null = null;
let host: HTMLElement | null = null;
let timer = 0;

export function notice(text: string, kind: "info" | "stop" = "info", forMs = 0): void {
  clearTimeout(timer);
  if (!host) {
    host = document.createElement("dpdp-shield");
    const root = host.attachShadow({ mode: "closed" });
    root.innerHTML = `<style>
      div { position: fixed; left: 50%; top: 10px; transform: translateX(-50%); z-index: 2147483647; width: max-content; max-width: min(420px, 90vw); padding: 11px 16px;
        border-radius: 12px; font: 600 14px/1.45 system-ui, sans-serif; color: #fff; background: #0b3634;
        box-shadow: 0 8px 28px rgb(0 0 0 / .28); pointer-events: none; }
      div[data-kind=stop] { background: #b3261e; }
      div:empty { display: none; }
    </style><div role="status"></div>`;
    box = root.querySelector("div");
  }
  if (!host.isConnected) document.documentElement.append(host);
  box!.dataset.kind = kind;
  box!.textContent = text;
  if (forMs) timer = window.setTimeout(() => (box!.textContent = ""), forMs);
}
