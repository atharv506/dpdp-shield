// Shows the real values in the chat, and can switch back to the tokens the AI got.
import { type Cover, setCovers } from "./covers";
import { EDITABLE, isMessageBox, wait } from "./editor";
import { notice, switchButton } from "./notice";
import { fillIn, tokensIn, type Span } from "./vault";

const SETTLED = 700; // ms without changes before we treat the text as finished

type Shown = { sent: string; real: string; sentSpans: Span[]; realSpans: Span[]; ranges: Range[] };

const values = new Map<string, string>();
const asked = new Set<string>();
const shown = new Map<Text, Shown>();
const covered = new Map<Text, { sent: string; covers: Cover[] }>(); // text we must not change
const waiting = new Set<Text>();
let showSent = false;
let timer = 0;
let lookUp: (tokens: string[]) => Promise<Record<string, string> | null>;

// Colours: orange for a real value, teal for a token (see public/content.css).
const marks = { real: new Highlight(), sent: new Highlight() };
CSS.highlights.set("dpdp-shield-real", marks.real);
CSS.highlights.set("dpdp-shield-sent", marks.sent);
const unmark = (range: Range) => (marks.real.delete(range), marks.sent.delete(range));

export const learn = (token: string, value: string) => void values.set(token, value);
const valueOf = (token: string) => values.get(token);

export function forget(): void {
  showSent = true;
  refresh();
  shown.clear();
  covered.clear();
  values.clear();
  asked.clear();
  showSent = false;
  refresh();
}

function paint(node: Text, entry: Shown): void {
  const text = showSent ? entry.sent : entry.real;
  if (node.data !== text) node.data = text;
  entry.ranges.forEach(unmark);
  entry.ranges = (showSent ? entry.sentSpans : entry.realSpans).map(([start, end]) => {
    const range = new Range();
    range.setStart(node, start);
    range.setEnd(node, end);
    (showSent ? marks.sent : marks.real).add(range);
    return range;
  });
}

function drop(node: Text): void {
  shown.get(node)?.ranges.forEach(unmark);
  shown.delete(node);
}

function refresh(): void {
  for (const [node, entry] of shown) node.isConnected ? paint(node, entry) : drop(node);
  updateCovers();
  updateButton();
}

const updateButton = () =>
  switchButton(shown.size + covered.size > 0, showSent, () => {
    showSent = !showSent;
    refresh();
  });

const PROTECTED = ".ProseMirror, [contenteditable]"; // an editor, also while it is switched off

/** The editor box this text is in, if any. */
const editorOf = (node: Text) => node.parentElement?.closest(PROTECTED) ?? null;

function skip(node: Text): boolean {
  const parent = node.parentElement;
  if (!parent || parent.closest("script, style, textarea")) return true;
  const box = parent.closest(EDITABLE);
  return !!box && isMessageBox(box);
}

function updateCovers(): void {
  const all: Cover[] = [];
  marks.sent.forEach((r) => {
    if (covered.has((r as Range).startContainer as Text)) marks.sent.delete(r);
  });
  for (const [node, entry] of covered) {
    if (!node.isConnected || node.data !== entry.sent) covered.delete(node);
    else if (showSent) entry.covers.forEach((c) => marks.sent.add(c.range));
    else all.push(...entry.covers);
  }
  setCovers(all);
}

/** Text in an editor: remember where its tokens are, and leave the text alone. */
function cover(node: Text, box: Element, finished: boolean): void {
  const had = covered.delete(node);
  const { tokens, found } = fillIn(node.data, valueOf, finished);
  const covers = tokens.map(([start, end], i) => {
    const range = new Range();
    range.setStart(node, start);
    range.setEnd(node, end);
    return { range, value: found[i], box };
  });
  if (covers.length) covered.set(node, { sent: node.data, covers });
  if (had || covers.length) updateCovers();
}

/** A part of the page became an editor: take our real values out of its text again. */
function protect(box: Element): void {
  for (const node of textNodes(box)) {
    const entry = shown.get(node);
    if (!entry) continue;
    drop(node);
    if (node.data === entry.real) node.data = entry.sent;
    restore(node);
  }
}

function ask(text: string): void {
  const unknown = tokensIn(text, true).filter((t) => !values.has(t) && !asked.has(t));
  if (!unknown.length) return;
  unknown.forEach((t) => asked.add(t));
  void lookUp(unknown).then(
    (found) => {
      if (!found || !Object.keys(found).length) return;
      for (const [token, value] of Object.entries(found)) values.set(token, value);
      restoreAll(document.body);
    },
    () => {},
  );
}

function put(node: Text, entry: Omit<Shown, "ranges">): void {
  drop(node);
  const full = { ...entry, ranges: [] };
  shown.set(node, full);
  paint(node, full);
}

function restore(node: Text, finished = false): void {
  const before = shown.get(node);
  if (before) {
    if (node.data === (showSent ? before.sent : before.real)) return; // our own change
    drop(node); // the page wrote something new here
  }
  if (skip(node)) return;
  if (covered.get(node)?.sent === node.data) return;
  if (covered.delete(node)) updateCovers();
  if (/IN\\?_/.test(node.data)) {
    ask(node.data);
    const box = editorOf(node);
    const { text, spans, tokens } = fillIn(node.data, valueOf, finished);
    if (box) cover(node, box, finished);
    else if (spans.length) put(node, { sent: node.data, real: text, sentSpans: tokens, realSpans: spans });
  }
  // Pieces of a token can sit in different nodes, so look again once the text stops changing.
  if (!finished && /[<>_\d]|IN/.test(node.data)) {
    waiting.add(node);
    clearTimeout(timer);
    timer = window.setTimeout(settle, SETTLED);
  }
}

/** The text has stopped changing: accept tokens at the very end, and tokens split over several nodes. */
function settle(): void {
  const blocks = new Set<Element>();
  for (const node of waiting) {
    if (!node.isConnected) continue;
    restore(node, true);
    const block = node.parentElement?.closest("p, li, td, th, h1, h2, h3, h4, pre, blockquote, div");
    if (block) blocks.add(block);
  }
  waiting.clear();
  blocks.forEach(joinSplit);
  for (const node of shown.keys()) if (!node.isConnected) drop(node);
  if (covered.size) updateCovers();
  updateButton();
}

function joinSplit(block: Element): void {
  const nodes = textNodes(block).filter((n) => !skip(n) && !shown.has(n) && !editorOf(n));
  const text = nodes.map((n) => n.data).join("");
  if (nodes.length < 2 || nodes.length > 2000 || !/IN\\?_/.test(text)) return;
  ask(text);
  const { tokens, found } = fillIn(text, valueOf, true);
  tokens.forEach(([start, end], i) => {
    let at = 0;
    let first = true;
    for (const node of nodes) {
      const sent = shown.get(node)?.sent ?? node.data;
      const from = Math.max(start - at, 0);
      const to = Math.min(end - at, sent.length);
      at += sent.length;
      if (from >= to || shown.has(node)) continue;
      // The first piece gets the whole value; the other pieces of the token are left out.
      const value = first ? found[i] : "";
      first = false;
      put(node, {
        sent,
        real: sent.slice(0, from) + value + sent.slice(to),
        sentSpans: [[from, to]],
        realSpans: value ? [[from, from + value.length]] : [],
      });
    }
  });
}

function textNodes(root: Node): Text[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  return nodes;
}

function restoreAll(root: Node): void {
  if (root instanceof Text) restore(root);
  else textNodes(root).forEach((n) => restore(n));
  updateButton();
}

/** The tokens in this text whose real value is gone. */
export async function lost(text: string): Promise<string[]> {
  const tokens = [...new Set(tokensIn(text, true))].filter((t) => !values.has(t));
  if (!tokens.length) return [];
  const found = (await lookUp(tokens)) ?? {};
  for (const [token, value] of Object.entries(found)) values.set(token, value);
  return tokens.filter((t) => !values.has(t));
}

const COPIED = "Copied with your real values";

function sayLost(tokens: string[]): void {
  notice(`Copied, but ${tokens.join(", ")} is only a token: its real value is no longer saved.`, "stop", 12000);
}

/** Copy with real values. False means the page should copy as usual. */
async function copy(texts: Record<string, string>): Promise<boolean> {
  if (showSent) return false; // the user is looking at what ChatGPT got, so copy that
  const gone = await lost(Object.values(texts).join("\n"));
  let changed = false;
  const blobs = Object.entries(texts).map(([type, text]) => {
    const filled = fillIn(text, valueOf, true);
    changed ||= filled.found.length > 0;
    return [type, new Blob([filled.text], { type })];
  });
  if (changed) await navigator.clipboard.write([new ClipboardItem(Object.fromEntries(blobs))]);
  if (gone.length) sayLost(gone);
  else if (changed) notice(COPIED, "info", 3000);
  return changed;
}

document.addEventListener("dpdp-shield-copy", (event) => {
  const { id, texts } = JSON.parse((event as CustomEvent<string>).detail);
  const answer = (ok: boolean) =>
    document.dispatchEvent(new CustomEvent("dpdp-shield-copied", { detail: JSON.stringify({ id, ok }) }));
  copy(texts).then(answer, () => {
    notice("Copied with tokens, not your real values. Reload the page, or select the text and press Ctrl+C.", "stop", 12000);
    answer(false);
  });
});

// The older way to copy: a "copy" event, from a page's button or from Ctrl+C.
let copying: ClipboardEvent | null = null;

/** Put real values in the text being copied. Can run several times for one event. */
function fillCopy(event: ClipboardEvent): void {
  const data = event.clipboardData;
  if (showSent || !data) return;
  let changed = false;
  let empty = true;
  for (const type of ["text/plain", "text/html"]) {
    const text = data.getData(type);
    if (text) empty = false;
    const filled = fillIn(text, valueOf, true);
    if (!filled.found.length) continue;
    data.setData(type, filled.text);
    changed = true;
  }
  if (empty && !event.defaultPrevented) {
    // The page set nothing, so the browser would copy the selection.
    const box = event.target;
    const selected =
      box instanceof HTMLTextAreaElement || box instanceof HTMLInputElement
        ? box.value.slice(box.selectionStart ?? 0, box.selectionEnd ?? 0)
        : String(getSelection());
    const filled = fillIn(selected, valueOf, true);
    if (filled.found.length) {
      event.preventDefault();
      data.setData("text/plain", filled.text);
      changed = true;
    }
  }
  if (changed) notice(COPIED, "info", 3000);
}

// First in line, to remember the event for page.ts; and last in line, after the page's own code.
window.addEventListener("copy", (event) => void (copying = event), true);
window.addEventListener("copy", fillCopy);
document.addEventListener("dpdp-shield-copying", () => {
  if (copying && copying.eventPhase !== Event.NONE) fillCopy(copying);
});

/** Start watching the page. `ask` gets real values from the background script. */
export async function watch(ask: typeof lookUp): Promise<void> {
  lookUp = ask;
  // Let the page finish building itself first; React complains if its text changes while it loads.
  if (document.readyState !== "complete") {
    await Promise.race([new Promise((done) => window.addEventListener("load", done, { once: true })), wait(4000)]);
  }
  await wait(200);
  new MutationObserver((changes) => {
    for (const c of changes) {
      if (c.type === "characterData") restore(c.target as Text);
      else if (c.type === "attributes") protect(c.target as Element);
      else c.addedNodes.forEach((n) => (n instanceof Text ? restore(n) : textNodes(n).forEach((t) => restore(t))));
    }
    if ([...covered.keys()].some((node) => !node.isConnected)) updateCovers();
    updateButton();
  }).observe(document, { subtree: true, childList: true, characterData: true, attributeFilter: ["contenteditable"] });
  restoreAll(document.body);
}
