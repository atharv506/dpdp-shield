// Draws real values on top of tokens, for boxes whose text we must not change:
// ChatGPT saves what is in an editable box, so a real value written there would be sent to it.
import { layer } from "./notice";

export type Cover = { range: Range; value: string; box: Element };

let covers: Cover[] = [];
let chips: HTMLElement[] = [];
let frame = 0;

export function setCovers(next: Cover[]): void {
  if (!next.length && !covers.length) return;
  covers = next;
  chips.forEach((c) => c.remove());
  chips = covers.map(({ range, value }) => {
    const chip = document.createElement("span");
    const text = document.createElement("b");
    text.textContent = value;
    chip.append(text);
    const { fontFamily, fontSize, fontWeight, letterSpacing } = getComputedStyle(range.startContainer.parentElement!);
    Object.assign(chip.style, { fontFamily, fontSize, fontWeight, letterSpacing });
    layer().append(chip);
    return chip;
  });
  cancelAnimationFrame(frame);
  if (covers.length) place();
}

/** Keep every value on its token while the page scrolls and moves. */
function place(): void {
  const spots = covers.map(({ range, box }) => {
    const rect = range.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    // Hidden behind something else, such as the message box? Then don't draw over that.
    const seen = (y: number) => {
      const top = document.elementFromPoint(x, y);
      return !!top && box.contains(top);
    };
    return rect.width && seen(rect.top + 2) && seen(rect.bottom - 2) ? rect : null;
  });
  chips.forEach((chip, i) => {
    const rect = spots[i];
    chip.style.visibility = rect ? "visible" : "hidden";
    if (!rect) return;
    Object.assign(chip.style, {
      left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`,
      lineHeight: `${rect.height}px`,
    });
    const text = chip.firstElementChild as HTMLElement;
    text.style.transform = `scaleX(${Math.min(1, rect.width / text.offsetWidth)})`;
  });
  frame = requestAnimationFrame(place);
}
