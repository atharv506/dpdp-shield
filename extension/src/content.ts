// Runs inside ChatGPT. Masks a message just before it is sent, and shows real values in replies.
import { findEntities, identity } from "../../web/src/shield";
import type { Request } from "./background";
import { change, EDITABLE, read, wait } from "./editor";
import { notice } from "./notice";
import { fillIn, tokensIn } from "./vault";

const LONG_PASTE = 4000; // ChatGPT can turn a long paste into a file, which we can't mask

let enabled = true; // until we know better, protect
let busy = false; // masking right now
let resending = false; // this event is ours: the message is already masked
let sentAt = 0;

void chrome.storage.local.get("enabled").then((s) => (enabled = s.enabled !== false));
chrome.storage.onChanged.addListener((changes) => {
  if (changes.enabled) enabled = changes.enabled.newValue !== false;
  if (changes.forgotAt) values.clear();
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
    tokens.forEach((token, i) => values.set(token, found[i].value));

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
    if (!enabled || text.length < LONG_PASTE || !boxOf(event.target)) return;
    const count = findEntities(text).length;
    if (!count) return;
    event.preventDefault();
    event.stopImmediatePropagation();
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
    typing = window.setTimeout(() => {
      if (busy || Date.now() - sentAt < 1500) return;
      const count = enabled ? findEntities(read(box)).length : 0;
      notice(count ? `${plural(count)} will be masked when you send` : "");
    }, 200);
  },
  true,
);

// --- replies ---

const values = new Map<string, string>();
const asked = new Set<string>();
const marks = typeof Highlight === "undefined" ? null : new Highlight();
if (marks) CSS.highlights.set("dpdp-shield", marks);

function restore(node: Text): void {
  if (!node.data.includes("IN_") || !node.parentElement || node.parentElement.closest(`${EDITABLE}, script, style`)) return;
  const unknown = tokensIn(node.data).filter((t) => !values.has(t) && !asked.has(t));
  if (unknown.length) {
    unknown.forEach((t) => asked.add(t));
    void ask<Record<string, string>>({ ask: "values", tokens: unknown }).then((found) => {
      for (const [token, value] of Object.entries(found ?? {})) values.set(token, value);
      if (found && Object.keys(found).length) restoreAll(document.body);
    }, () => {});
  }
  const { text, spans } = fillIn(node.data, (t) => values.get(t));
  if (!spans.length) return;
  node.data = text;
  for (const [start, end] of spans) {
    const range = new Range();
    range.setStart(node, start);
    range.setEnd(node, end);
    marks?.add(range);
  }
}

function restoreAll(root: Node): void {
  if (root instanceof Text) return restore(root);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  nodes.forEach(restore);
}

new MutationObserver((changes) => {
  for (const c of changes) {
    if (c.type === "characterData") restore(c.target as Text);
    else c.addedNodes.forEach(restoreAll);
  }
}).observe(document, { subtree: true, childList: true, characterData: true });
