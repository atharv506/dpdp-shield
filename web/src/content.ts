// Words, samples and numbers shown on the page. Every ID here is made up.

export const NAMES: Record<string, string> = {
  IN_AADHAAR: "Aadhaar",
  IN_PAN: "PAN",
  IN_UPI: "UPI ID",
  IN_PHONE: "Phone",
  IN_GSTIN: "GSTIN",
  IN_IFSC: "IFSC code",
  IN_VOTER: "Voter ID",
  IN_BANK_ACCOUNT: "Bank account",
  IN_CARD: "Card number",
};

export const SAMPLES = [
  { label: "KYC", text: "bhai mera aadhar 2345 6789 0124 hai aur pan ABCPE1234F, kal tak KYC kar dena" },
  { label: "UPI payment", text: "paise rahul.test@okaxis pe bhej do, problem ho toh call karo 98765 43210" },
  { label: "Bank transfer", text: "NEFT ke liye account 91088289275307 aur IFSC ABCD0123456 use karna" },
  { label: "Card", text: "credit card 4111 1111 1111 1111 se payment fail ho gaya, bank ko email likh do" },
  { label: "हिंदी", text: "मेरा पैन ABCPE1234F है, कृपया मेरे मोबाइल 9876543210 पर कॉल करें" },
  { label: "Nothing private", text: "order 7732093717 ka refund ₹12,34,567 kab aayega? OTP 482913 aaya tha" },
];

const REPLIES: Record<string, (token: string) => string> = {
  IN_AADHAAR: (t) => `KYC form mein Aadhaar ${t} daal diya`,
  IN_PAN: (t) => `PAN ${t} note kar liya`,
  IN_UPI: (t) => `payment ${t} pe jayega`,
  IN_PHONE: (t) => `zaroorat padi toh ${t} pe call karenge`,
  IN_GSTIN: (t) => `invoice mein GSTIN ${t} add kar diya`,
  IN_IFSC: (t) => `IFSC ${t} check kar liya`,
  IN_VOTER: (t) => `voter ID ${t} note kar liya`,
  IN_BANK_ACCOUNT: (t) => `paise account ${t} mein jayenge`,
  IN_CARD: (t) => `card ${t} note kar liya`,
};

/** A pretend AI. Like a real one, it can only repeat what it was shown. */
export function pretendAi(prompt: string): string {
  const tokens = [...new Set(prompt.match(/<IN_[A-Z_]+_\d+>/g) ?? [])];
  const lines = tokens.map((t) => REPLIES[t.replace(/^<|_\d+>$/g, "")]?.(t)).filter(Boolean);
  return lines.length ? `Theek hai! ${lines.join(", ")}.` : "Theek hai, main check karke batata hoon.";
}

const REASONS: Record<string, string> = {
  pattern: "has the right shape",
  verhoeff: "check digit is correct",
  luhn: "check digit is correct",
  grouped: "written in groups like a card",
  structure: "structure is valid",
  check_char: "check character is correct",
  known_handle: "UPI handle is known",
  country_code: "starts with +91",
};

export function explain(reasons: string[]): string {
  const text = reasons
    .map((r) => (r.startsWith("context:") ? `“${r.slice(8)}” is written nearby` : (REASONS[r] ?? r)))
    .join(", ");
  return text[0].toUpperCase() + text.slice(1);
}

/** Share of IDs found on the test split; null means there is no built-in detector. */
export const RESULTS: { name: string; shield: number; presidio: number | null }[] = [
  { name: "UPI ID", shield: 100, presidio: null },
  { name: "IFSC code", shield: 92.3, presidio: null },
  { name: "Bank account", shield: 89.5, presidio: null },
  { name: "Aadhaar", shield: 100, presidio: 87.5 },
  { name: "GSTIN", shield: 100, presidio: 96.7 },
  { name: "PAN", shield: 90, presidio: 90 },
  { name: "Phone", shield: 90, presidio: 100 },
  { name: "Voter ID", shield: 100, presidio: 100 },
];

export const API = "https://dpdp-shield-i1vw.onrender.com";
export const GITHUB = "https://github.com/atharv506/dpdp-shield";

export const CODE = [
  {
    label: "Python",
    code: `from dpdp_shield import redact, restore

safe = redact("mera pan ABCPE1234F hai")
safe.text                       # 'mera pan <IN_PAN_1> hai'

reply = ask_ai(safe.text)       # your own AI call
restore(reply, safe.mapping)    # real values back in the reply`,
  },
  {
    label: "Web API",
    code: `curl ${API}/v1/redact \\
  -H "Content-Type: application/json" \\
  -d '{"text": "mera pan ABCPE1234F hai"}'

# {"text": "mera pan <IN_PAN_1> hai", "session_id": "...", ...}`,
  },
  {
    label: "Presidio",
    code: `from presidio_analyzer import AnalyzerEngine
from dpdp_shield.presidio import ShieldRecognizer

engine = AnalyzerEngine()
engine.registry.add_recognizer(ShieldRecognizer())`,
  },
];
