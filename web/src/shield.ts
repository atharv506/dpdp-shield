// The Python detectors, translated so they run in the browser.
// Word lists come from rules.json; parity.test.ts checks the answers against Python.
import rules from "./rules.json";

export type Entity = {
  type: string;
  start: number;
  end: number;
  value: string;
  score: number;
  reasons: string[];
};
export type Mode = "token" | "mask" | "last4";
export type Mapping = Record<string, string>;
/** `masked[i]` is what replaced `entities[i]`. */
export type Result = { text: string; entities: Entity[]; masked: string[]; mapping: Mapping };

const BASE = 0.6;
const STRONG = 0.8;
const CONTEXT = 0.95;
const WINDOW = 40;

// --- shared helpers (detectors/_common.py) ---

function contextRegex(words: string[]): RegExp {
  const parts = [...words]
    .sort((a, b) => b.length - a.length)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + (w.length <= 3 ? "(?![a-z])" : ""));
  return new RegExp(`(?<![a-z])(${parts.join("|")})`, "i");
}

const contextFor = Object.fromEntries(
  Object.entries(rules.contextWords).map(([type, words]) => [type, contextRegex(words)]),
);

const OTHER_CODE = contextRegex(rules.otherCodeWords);

function wordNear(regex: RegExp, text: string, start: number, end: number): string | null {
  const around = text.slice(Math.max(0, start - WINDOW), start) + "\n" + text.slice(end, end + WINDOW);
  return regex.exec(around)?.[1].toLowerCase() ?? null;
}

const looksLikeAmount = (text: string, start: number, end: number) =>
  /(?:₹|(?<![a-z])(?:rs\.?|inr))\s*$/i.test(text.slice(Math.max(0, start - 8), start)) ||
  /^\s*(?:\/-|(?:rs|inr|rupees?|rupaye|rupay)(?![a-z]))/i.test(text.slice(end));

type Hit = { score: number; reasons: string[]; word?: string | null } | null;

/** Run `judge` on every match of a pattern and collect what it accepts. */
function scan(
  type: string,
  pattern: RegExp,
  text: string,
  judge: (m: RegExpMatchArray, start: number, end: number, word: string | null) => Hit,
): Entity[] {
  const found: Entity[] = [];
  for (const m of text.matchAll(pattern)) {
    const start = m.index!;
    const end = start + m[0].length;
    const near = wordNear(contextFor[type], text, start, end);
    const hit = judge(m, start, end, near);
    if (!hit) continue;
    const word = hit.word ?? near;
    const reasons = word ? [...hit.reasons, `context:${word}`] : hit.reasons;
    found.push({ type, start, end, value: m[0], score: hit.score, reasons });
  }
  return found;
}

// --- checks ---

const D = [
  "0123456789", "1234067895", "2340178956", "3401289567", "4012395678",
  "5987604321", "6598710432", "7659821043", "8765932104", "9876543210",
];
const P = [
  "0123456789", "1576283094", "5803796142", "8916043527",
  "9453126870", "4286573901", "2793806415", "7046913258",
];

function verhoeffOk(digits: string): boolean {
  let c = 0;
  [...digits].reverse().forEach((d, i) => (c = +D[c][+P[i % 8][+d]]));
  return c === 0;
}

/** From the right, double every second digit; the digit sum must end in 0. */
function luhnOk(digits: string): boolean {
  let total = 0;
  [...digits].reverse().forEach((d, i) => {
    const n = +d * (1 + (i % 2));
    total += n > 9 ? n - 9 : n;
  });
  return total % 10 === 0;
}

const isPan = (v: string) =>
  new RegExp(`^[A-Z]{3}[${rules.panHolderTypes}][A-Z][0-9]{4}[A-Z]$`).test(v.toUpperCase()) &&
  v.slice(5, 9) !== "0000";

function isGstin(value: string): boolean {
  const v = value.toUpperCase();
  let total = 0;
  [...v.slice(0, 14)].forEach((ch, i) => {
    const product = parseInt(ch, 36) * (1 + (i % 2));
    total += Math.floor(product / 36) + (product % 36);
  });
  const check = ((36 - (total % 36)) % 36).toString(36).toUpperCase();
  return rules.gstinStateCodes.includes(v.slice(0, 2)) && isPan(v.slice(2, 12)) && check === v[14];
}

// --- detectors ---

const IFSC = /(?<![A-Z0-9])[A-Z]{4}0[A-Z0-9]{6}(?![A-Z0-9])/gi;
const PHONE = new RegExp(
  "(?<![0-9+])(?<![0-9]\\.)(\\+91[ \\-]?|0091[ \\-]?|91[ \\-]?|0[ \\-]?)?" +
    "(?:[6-9][0-9]{9}|[6-9][0-9]{4}[ \\-][0-9]{5}" +
    "|[6-9][0-9]{2}([ \\-])[0-9]{3}\\2[0-9]{4}|[6-9][0-9]{3}([ \\-])[0-9]{3}\\3[0-9]{3})" +
    "(?![0-9]|\\.[0-9])",
  "g",
);
const CARD = new RegExp(
  "(?<![0-9+])(?<![0-9]\\.)" +
    "(?:(?:[456][0-9]|2[2-7]|35|8[12])[0-9]{2}([ \\-]?)[0-9]{4}\\1[0-9]{4}\\1[0-9]{4}" +
    "|3[47][0-9]{2}([ \\-]?)[0-9]{6}\\2[0-9]{5})" +
    "(?![0-9]|\\.[0-9])",
  "g",
);
const ORDER_BEFORE =
  /(?:(?<![a-z])order|ऑर्डर)\s*(?:id|no|number|reference|नंबर)?\.?\s*(?:is)?\s*[:#\-]?\s*$/i;

const detectors: ((text: string) => Entity[])[] = [
  (text) =>
    scan("IN_AADHAAR", /(?<![\d+])([2-9]\d{3})([ \-]?)(\d{4})\2(\d{4})(?!\d)/g, text, (m, _s, _e, word) => {
      const digits = m[1] + m[3] + m[4];
      if (digits === [...digits].reverse().join("") || !verhoeffOk(digits)) return null;
      return { score: word ? CONTEXT : BASE, reasons: ["pattern", "verhoeff"] };
    }),
  (text) =>
    scan("IN_PAN", /(?<![A-Z0-9])([A-Z]{5})([ \-]?)([0-9]{4})\2([A-Z])(?![A-Z0-9])/gi, text, (m, _s, _e, word) => {
      if (!isPan(m[1] + m[3] + m[4]) || (m[2] && !word)) return null;
      return { score: word ? CONTEXT : BASE, reasons: ["pattern", "structure"] };
    }),
  (text) =>
    scan(
      "IN_UPI",
      /(?<![A-Z0-9._\-])[A-Z0-9][A-Z0-9._\-]{0,254}@([A-Z][A-Z0-9]{1,63})(?![A-Z0-9_@\-]|\.[A-Z0-9])/gi,
      text,
      (m, _s, _e, word) => {
        if (rules.upiHandles.includes(m[1].toLowerCase()))
          return { score: CONTEXT, reasons: ["pattern", "known_handle"] };
        return word ? { score: STRONG, reasons: ["pattern"] } : null;
      },
    ),
  (text) =>
    scan("IN_PHONE", PHONE, text, (m, start, end, word) => {
      if (looksLikeAmount(text, start, end)) return null;
      const countryCode = /^(\+91|0091)/.test(m[1] ?? "");
      const glued = start > 0 && /\p{L}/u.test(text[start - 1]);
      if (glued && !word) return null;
      if (ORDER_BEFORE.test(text.slice(Math.max(0, start - 30), start)) && !word && !countryCode) return null;
      return {
        score: word ? CONTEXT : countryCode ? STRONG : BASE,
        reasons: countryCode ? ["pattern", "country_code"] : ["pattern"],
      };
    }),
  (text) =>
    scan(
      "IN_GSTIN",
      /(?<![A-Z0-9])[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z][A-Z][0-9A-Z](?![A-Z0-9])/gi,
      text,
      (m, _s, _e, word) =>
        isGstin(m[0]) ? { score: word ? CONTEXT : STRONG, reasons: ["pattern", "check_char"] } : null,
    ),
  (text) =>
    scan("IN_IFSC", IFSC, text, (m, _s, _e, word) =>
      word || m[0] === m[0].toUpperCase() ? { score: word ? CONTEXT : BASE, reasons: ["pattern"] } : null,
    ),
  (text) =>
    scan("IN_VOTER", /(?<![A-Z0-9])[A-Z]{3}[ \-]?[0-9]{7}(?![A-Z0-9])/gi, text, (m, start, end, word) => {
      if (word) return { score: STRONG, reasons: ["pattern"] };
      if (m[0] !== m[0].toUpperCase() || wordNear(OTHER_CODE, text, start, end)) return null;
      return { score: BASE, reasons: ["pattern"] };
    }),
  (text) =>
    scan(
      "IN_BANK_ACCOUNT",
      /(?<![A-Z0-9+])(?<![0-9]\.)[0-9]{9,18}(?![A-Z0-9@]|\.[0-9])/gi,
      text,
      (_m, start, end, near) => {
        if (looksLikeAmount(text, start, end)) return null;
        const ifscNear = text.slice(Math.max(0, start - 40), end + 40).search(IFSC) >= 0;
        const word = near ?? (ifscNear ? "ifsc code" : null);
        return word ? { score: STRONG, reasons: ["pattern"], word } : null;
      },
    ),
  (text) =>
    scan("IN_CARD", CARD, text, (m, start, _e, word) => {
      if (!luhnOk(m[0].replace(/[ \-]/g, ""))) return null;
      if (start > 0 && /\p{L}/u.test(text[start - 1]) && !word) return null;
      const grouped = m[1] || m[2];
      return {
        score: word || grouped ? CONTEXT : BASE,
        reasons: grouped ? ["pattern", "luhn", "grouped"] : ["pattern", "luhn"],
      };
    }),
];

// --- masking (masking.py) ---

export function findEntities(text: string): Entity[] {
  const candidates = detectors.flatMap((detect) => detect(text));
  candidates.sort((a, b) => b.score - a.score || b.end - b.start - (a.end - a.start) || a.start - b.start);
  const kept: Entity[] = [];
  for (const e of candidates) if (kept.every((k) => e.end <= k.start || k.end <= e.start)) kept.push(e);
  return kept.sort((a, b) => a.start - b.start);
}

function maskChars(value: string, keepLast = 0): string {
  let left = value.replace(/[^\p{L}\p{N}]/gu, "").length;
  return value.replace(/[\p{L}\p{N}]/gu, (ch) => (left-- <= keepLast ? ch : "X"));
}

/** The value without writing differences, to spot the same ID written twice. */
export function identity(e: Entity): string {
  if (e.type === "IN_UPI") return e.value.toLowerCase();
  const bare = e.value.replace(/[^\p{L}\p{N}]/gu, "").toUpperCase();
  return e.type === "IN_PHONE" ? bare.slice(-10) : bare;
}

export function redact(text: string, mode: Mode = "token"): Result {
  const entities = findEntities(text);
  const mapping: Mapping = {};
  const tokens = new Map<string, string>();
  const counts: Record<string, number> = {};
  // Tokens already written in the message: reusing one would restore a real value in the wrong place.
  const taken = new Set(text.match(/<IN_[A-Z_]+_[0-9]+>/g));
  const masked = entities.map((e) => {
    if (mode === "token") {
      const key = `${e.type} ${identity(e)}`;
      let token = tokens.get(key);
      if (!token) {
        do {
          counts[e.type] = (counts[e.type] ?? 0) + 1;
          token = `<${e.type}_${counts[e.type]}>`;
        } while (taken.has(token));
        tokens.set(key, token);
        mapping[token] = e.value;
      }
      return token;
    }
    if (mode === "mask") return maskChars(e.value);
    if (e.type !== "IN_UPI") return maskChars(e.value, 4);
    const at = e.value.lastIndexOf("@");
    return maskChars(e.value.slice(0, at)) + e.value.slice(at);
  });
  let out = "";
  let cursor = 0;
  entities.forEach((e, i) => {
    out += text.slice(cursor, e.start) + masked[i];
    cursor = e.end;
  });
  return { text: out + text.slice(cursor), entities, masked, mapping };
}

/** Put the real values back in the AI's reply. Example: mapping = {"<IN_PAN_1>": "ABCPE1234F"} */
export function restore(text: string, mapping: Mapping): string {
  for (const [token, value] of Object.entries(mapping)) text = text.replaceAll(token, () => value);
  return text;
}
