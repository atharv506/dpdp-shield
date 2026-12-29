// Reads and changes the text box the user types in.

export const EDITABLE = "textarea, [contenteditable='true'], [contenteditable='']";
/** The box a new message is typed in, or a plain box for editing an old one. Both have a send step. */
export const isMessageBox = (box: Element) =>
  box instanceof HTMLTextAreaElement || box.id === "prompt-textarea" || !!box.closest("form");
export type Edit = { start: number; end: number; text: string };

const BLOCKS = new Set(["P", "DIV", "LI", "UL", "OL", "PRE", "BLOCKQUOTE", "H1", "H2", "H3"]);
type Piece = { node: Text; start: number };

/** The text of a rich text box, and where each text node sits in it. */
function scan(root: Element): { text: string; pieces: Piece[] } {
  let text = "";
  const pieces: Piece[] = [];
  const newLine = () => {
    if (text && !text.endsWith("\n")) text += "\n";
  };
  const walk = (node: Node) => {
    if (node instanceof Text) {
      pieces.push({ node, start: text.length });
      text += node.data;
    } else if (node.nodeName === "BR") {
      text += "\n";
    } else {
      const block = node !== root && BLOCKS.has(node.nodeName);
      if (block) newLine();
      node.childNodes.forEach(walk);
      if (block) newLine();
    }
  };
  walk(root);
  return { text, pieces };
}

export const read = (box: Element): string =>
  (box instanceof HTMLTextAreaElement ? box.value : scan(box).text).replaceAll("\u00a0", " ");

export const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Make the edits the way typing would, so the page's own editor notices them. */
export async function change(box: HTMLElement, edits: Edit[]): Promise<void> {
  box.focus();
  // Last one first, so the earlier positions stay correct.
  for (const edit of [...edits].sort((a, b) => b.start - a.start)) {
    if (box instanceof HTMLTextAreaElement) {
      box.setSelectionRange(edit.start, edit.end);
    } else {
      const { pieces } = scan(box);
      const first = pieces.findLast((p) => p.start <= edit.start);
      const last = pieces.findLast((p) => p.start < edit.end);
      if (!first || !last) throw new Error("text moved");
      getSelection()!.setBaseAndExtent(first.node, edit.start - first.start, last.node, edit.end - last.start);
    }
    document.execCommand("insertText", false, edit.text);
    await wait(10); // let the page's editor catch up
  }
}
