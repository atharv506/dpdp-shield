// Runs in ChatGPT's own world, because only there can we catch its copy buttons.
// It passes the text to content.ts, which writes the real values to the clipboard.
// This file never gets a real value: the answer is only "done" or "not done".

type Texts = Record<string, string>; // {"text/plain": "...", "text/html": "..."}
const { writeText, write } = Clipboard.prototype;
let last = 0;

function copyWithValues(texts: Texts): Promise<boolean> {
  if (!Object.values(texts).some((t) => /IN\\?_/.test(t))) return Promise.resolve(false);
  return new Promise((done) => {
    const id = ++last;
    const finish = (ok: boolean) => {
      document.removeEventListener("dpdp-shield-copied", onAnswer);
      clearTimeout(timer);
      done(ok);
    };
    const onAnswer = (event: Event) => {
      const answer = JSON.parse((event as CustomEvent<string>).detail);
      if (answer.id === id) finish(answer.ok);
    };
    const timer = setTimeout(() => finish(false), 1000);
    document.addEventListener("dpdp-shield-copied", onAnswer);
    document.dispatchEvent(new CustomEvent("dpdp-shield-copy", { detail: JSON.stringify({ id, texts }) }));
  });
}

Clipboard.prototype.writeText = async function (text) {
  if (!(await copyWithValues({ "text/plain": String(text) }))) return writeText.call(this, text);
};

Clipboard.prototype.write = async function (items) {
  const [item, ...others] = items;
  const types = ["text/plain", "text/html"].filter((type) => item?.types.includes(type));
  if (types.length && !others.length) {
    const texts: Texts = {};
    // Any other kind of data next to the text would still hold the tokens, so it is left out.
    for (const type of types) texts[type] = await (await item.getType(type)).text();
    if (await copyWithValues(texts)) return;
  }
  return write.call(this, items);
};

// The older way: a "copy" event. A page can stop that event before replies.ts sees it at the end,
// so tell replies.ts at once, while the copied text can still be changed.
const tell = () => document.dispatchEvent(new CustomEvent("dpdp-shield-copying"));
const { stopPropagation, stopImmediatePropagation } = Event.prototype;
const { setData } = DataTransfer.prototype;

Event.prototype.stopPropagation = function () {
  stopPropagation.call(this);
  if (this.type === "copy") tell();
};
Event.prototype.stopImmediatePropagation = function () {
  stopImmediatePropagation.call(this);
  if (this.type === "copy") tell();
};
DataTransfer.prototype.setData = function (type, text) {
  setData.call(this, type, text);
  if (/IN\\?_/.test(text)) tell();
};
