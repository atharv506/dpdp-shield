// Runs inside ChatGPT. Masks a message just before it is sent, and shows real values in replies.
import { findEntities, identity } from "../../web/src/shield";
import type { Request } from "./background";
import { change, EDITABLE, isMessageBox, read, wait } from "./editor";
import { notice, typingNotice } from "./notice";
import { forget, learn, lost, watch } from "./replies";

const LONG_PASTE = 4000; // ChatGPT can turn a long paste into a file, which we can't mask

const UNPROTECTED = "ChatGPT may save this box as you type, so DPDP Shield can't mask it.";

let enabled = true; // until we know better, protect
let busy = false; // masking right now
let resending = false; // this event is ours: the message is already masked
let sentAt = 0;

void chrome.storage.local.get("enabled").then((s) => (enabled = s.enabled !== false));
chrome.storage.onChanged.addListener((changes) => {
  if (changes.enabled) enabled = changes.enabled.newValue !== false;
  if (changes.forgotAt) forget();
});

const ask = <T>(request: Request) => chrome.runtime.sendMessage(request) as Promise<T | null>;
const plural = (n: number) => `${n} private ${n === 1 ? "ID" : "IDs"}`;

// --- before sending ---

/** Replace every ID in the box with a token. Throws unless the result is exactly what we expect. */
async function mask(box: HTMLElement): Promise<number> {
  let total = 0;
  for (let round = 0; round < 3; round++) {
    const text = read(box);
    const found = findEntities(text);
    if (!found.length) return total;
    const items = found.map((e) => ({ type: e.type, key: identity(e), value: e.value }));
    const tokens = await ask<string[]>({ ask: "tokens", items });
    if (tokens?.length !== found.length) throw new Error("no tokens");
    tokens.forEach((token, i) => learn(token, found[i].value));

    let expected = "";
    let cursor = 0;
    found.forEach((e, i) => {
      expected += text.slice(cursor, e.start) + tokens[i];
      cursor = e.end;
    });
    expected += text.slice(cursor);
    await change(box, found.map((e, i) => ({ start: e.start, end: e.end, text: tokens[i] })));
    if (read(box).trimEnd() !== expected.trimEnd()) throw new Error("the page changed the text");
    total += found.length;
  }
  throw new Error("still finding IDs");
}

/** Stop this event if the box holds IDs; mask them, then call `resend`, which says if the page took it. */
function guard(event: Event, box: HTMLElement | null, resend: () => boolean): void {
  if (!enabled || resending || !box) return;
  if (!busy && !findEntities(read(box)).length) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (busy) return;
  busy = true;
  void (async () => {
    try {
      const count = await mask(box);
      await wait(30); // let the page's Send button catch up
      if (findEntities(read(box)).length) throw new Error("text changed");
      resending = true;
      const sent = resend();
      sentAt = Date.now();
      notice(sent ? `Masked ${plural(count)} before sending` : `Masked ${plural(count)}. Now press send again.`, "info", 5000);
    } catch {
      notice("Not sent: DPDP Shield could not mask this message. Reload the page and try again.", "stop", 12000);
    } finally {
      resending = false;
      busy = false;
    }
  })();
}

const boxOf = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLElement>(EDITABLE) : null;

/** The text box a button belongs to: in the same form, or close by (when editing an old message). */
function boxNear(button: Element): HTMLElement | null {
  const visible = (root: Element) =>
    [...root.querySelectorAll<HTMLElement>(EDITABLE)].find((el) => el.getClientRects().length) ?? null;
  const form = button.closest("form");
  if (form) return visible(form);
  let parent = button.parentElement;
  for (let i = 0; i < 4 && parent && parent !== document.body; i++, parent = parent.parentElement) {
    const box = visible(parent);
    if (box) return box;
  }
  return null;
}

// "window" and "capture" put us ahead of the page's own code.
window.addEventListener(
  "keydown",
  (event) => {
    if (busy && event.isTrusted && boxOf(event.target)) {
      event.preventDefault(); // no typing while we change the text
      event.stopImmediatePropagation();
      return;
    }
    if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    const box = boxOf(event.target);
    guard(event, box, () => {
      const { ctrlKey, metaKey, altKey } = event;
      const again = { key: "Enter", code: "Enter", keyCode: 13, which: 13, ctrlKey, metaKey, altKey };
      // The page cancels the event when it handles it.
      return !box!.dispatchEvent(new KeyboardEvent("keydown", { ...again, bubbles: true, cancelable: true }));
    });
  },
  true,
);

window.addEventListener(
  "click",
  (event) => {
    const button = event.target instanceof Element ? event.target.closest("button") : null;
    if (!button || button.hasAttribute("aria-haspopup")) return; // menus don't send
    guard(event, boxNear(button), () => {
      if (!button.isConnected || button.disabled) return false;
      button.click();
      return true;
    });
  },
  true,
);

window.addEventListener(
  "submit",
  (event) => {
    const form = event.target as HTMLFormElement;
    guard(event, form.querySelector<HTMLElement>(EDITABLE), () => {
      form.requestSubmit();
      return true;
    });
  },
  true,
);

window.addEventListener(
  "paste",
  (event) => {
    const text = event.clipboardData?.getData("text/plain") ?? "";
    const box = boxOf(event.target);
    if (!enabled || !box || (text.length < LONG_PASTE && isMessageBox(box))) return;
    const count = findEntities(text).length;
    if (!count) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!isMessageBox(box)) return notice(`Not pasted: this text has ${plural(count)}. ${UNPROTECTED}`, "stop", 12000);
    notice(`Not pasted: this long text has ${plural(count)}. Paste it in parts under ${LONG_PASTE} letters.`, "stop", 12000);
  },
  true,
);

// Say what will be masked while the user types. If this never shows, the extension is not working.
let typing = 0;
window.addEventListener(
  "input",
  (event) => {
    const box = boxOf(event.target);
    if (!box || busy) return;
    clearTimeout(typing);
    typing = window.setTimeout(async () => {
      if (busy || Date.now() - sentAt < 1500) return;
      const text = read(box);
      const [token] = await lost(text).catch(() => []);
      if (busy || read(box) !== text) return;
      if (token) return typingNotice(`${token} is only a token, and its real value is no longer saved. Type the real value instead.`, "stop");
      const count = enabled ? findEntities(text).length : 0;
      if (count && !isMessageBox(box)) return typingNotice(`Don't type private IDs here. ${UNPROTECTED}`, "stop");
      typingNotice(count ? `${plural(count)} will be masked when you send` : "");
    }, 200);
  },
  true,
);

// --- replies ---

void watch((tokens) => ask<Record<string, string>>({ ask: "values", tokens }));
