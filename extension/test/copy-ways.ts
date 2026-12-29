// Ways a page can copy text. "chatgpt" is what chatgpt.com's own public code did on 29 December 2026.
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function withArea(text: string, use: (area: HTMLTextAreaElement) => void): void {
  const area = document.createElement("textarea");
  area.value = text;
  area.readOnly = true;
  document.body.append(area);
  area.select();
  use(area);
  area.remove();
}

/** A copy listener that keeps the event to itself, as the "copy-to-clipboard" package does. */
function withSpan(text: string, onCopy: (event: ClipboardEvent) => void): void {
  const span = document.createElement("span");
  span.textContent = text;
  span.addEventListener("copy", onCopy);
  document.body.append(span);
  const range = document.createRange();
  range.selectNodeContents(span);
  getSelection()!.removeAllRanges();
  getSelection()!.addRange(range);
  document.execCommand("copy");
  span.remove();
}

export const WAYS: Record<string, (text: string) => unknown> = {
  chatgpt: (text) => {
    const later = wait(50).then(() => text);
    const blob = (type: string, t: Promise<string>) => t.then((s) => new Blob([s], { type }));
    return navigator.clipboard.write([
      new ClipboardItem({ "text/html": blob("text/html", later), "text/plain": blob("text/plain", later) }),
    ]);
  },
  slow: async (text) => {
    await wait(1500);
    await navigator.clipboard.writeText(text);
  },
  strings: (text) => navigator.clipboard.write([new ClipboardItem({ "text/plain": text })]),
  otherType: (text) => navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([text], { type: "text/html" }) })]),
  stopped: (text) => withSpan(text, (event) => event.stopPropagation()),
  stoppedNow: (text) => withSpan(text, (event) => event.stopImmediatePropagation()),
  stoppedThenSet: (text) =>
    withSpan("something else", (event) => {
      event.stopPropagation();
      event.preventDefault();
      event.clipboardData!.clearData();
      event.clipboardData!.setData("text/plain", text);
      event.clipboardData!.setData("text/html", `<b>${text}</b>`);
    }),
  documentListener: (text) => {
    const listen = (event: ClipboardEvent) => {
      event.clipboardData!.setData("text/plain", text);
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    document.addEventListener("copy", listen, true);
    withArea("x", () => document.execCommand("copy"));
    document.removeEventListener("copy", listen, true);
  },
};
