// Decides which token stands for which real value.

export type Item = { type: string; key: string; value: string };
/** The real values. Kept in memory only, and gone when the browser closes. */
export type Values = Record<string, { id: string; value: string }>;
/** The last number used for each type. Saved, so an old token never gets a new meaning. */
export type Counters = Record<string, number>;

/** Give each item its token, reusing the token of a value seen before. Changes `values` and `counters`. */
export function assign(items: Item[], values: Values, counters: Counters): string[] {
  const known = new Map(Object.entries(values).map(([token, v]) => [v.id, token]));
  return items.map(({ type, key, value }) => {
    const id = `${type} ${key}`;
    let token = known.get(id);
    if (!token) {
      counters[type] = (counters[type] ?? 0) + 1;
      // Square brackets: ChatGPT treats <...> like an HTML tag.
      token = `[${type}_${counters[type]}]`;
      known.set(id, token);
      values[token] = { id, value };
    }
    return token;
  });
}

// Finds "[IN_PAN_1]", and also "<IN_PAN_1>" or a bare "IN_PAN_1", in case the AI changes the brackets.
// ChatGPT sometimes puts <escape> tags around a token; they are removed with it.
// While a reply is still being written, "IN_PAN_1" may become "IN_PAN_12", so an unfinished token does not count.
// Copied messages can have a backslash before "<", "[" or "_".
const NAME = "(IN(?:\\\\?_[A-Z]+)+\\\\?_\\d+)";
const pattern = (bare: string) =>
  new RegExp(`(?:<escape>)?(?:\\\\?[<\\[]${NAME}\\\\?[>\\]]|${bare})(?:</escape>)?`, "g");
const WRITING = pattern(`(?<![\\w<\\[])${NAME}(?=[^\\w>\\]\\\\])`);
const FINISHED = pattern(`(?<!\\w)${NAME}(?!\\w)`);

const tokenOf = (m: RegExpMatchArray) => `[${(m[1] ?? m[2]).replaceAll("\\", "")}]`;

export type Span = [start: number, end: number];

export const tokensIn = (text: string, finished = false): string[] =>
  [...text.matchAll(finished ? FINISHED : WRITING)].map(tokenOf);

/** Put real values back. `tokens` says where the tokens were, `spans` where the `found` values are now. */
export function fillIn(text: string, valueOf: (token: string) => string | undefined, finished = false) {
  const tokens: Span[] = [];
  const spans: Span[] = [];
  const found: string[] = [];
  let out = "";
  let cursor = 0;
  for (const m of text.matchAll(finished ? FINISHED : WRITING)) {
    const value = valueOf(tokenOf(m));
    if (value === undefined) continue;
    out += text.slice(cursor, m.index);
    tokens.push([m.index, m.index + m[0].length]);
    spans.push([out.length, out.length + value.length]);
    found.push(value);
    out += value;
    cursor = m.index + m[0].length;
  }
  return { text: out + text.slice(cursor), tokens, spans, found };
}
