// Loads the built extension into real Chrome and types into a fake ChatGPT.
// Nothing leaves the computer: every request is answered here.
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "esbuild";
import puppeteer, { type Browser, type Page, type SerializedAXNode } from "puppeteer-core";
import { WAYS } from "./copy-ways";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "vitest";

const CHROME = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].find((p) => p && existsSync(p));
const BOX = "#prompt-textarea";
const shots = process.env.SHOTS;

let browser: Browser;
let page: Page;
let script: string;
let id: string;
let errors: string[];

async function open(): Promise<Page> {
  const tab = await browser.newPage();
  await tab.setViewport({ width: 1000, height: 640 });
  await tab.setRequestInterception(true);
  tab.on("request", (r) => {
    if (r.url().startsWith("chrome-extension:")) return void r.continue();
    if (r.url().endsWith("/app.js")) return void r.respond({ contentType: "text/javascript; charset=utf-8", body: script });
    void r.respond({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><meta charset="utf-8"><style>body{font:16px system-ui;margin:40px}.box{border:1px solid #aaa;border-radius:12px;padding:4px 14px;margin:12px 0}[contenteditable]{white-space:pre-wrap;outline:0}</style><div id="root"></div><script src="/app.js"></script>`,
    });
  });
  tab.on("pageerror", (e) => errors.push(String(e)));
  await tab.goto("https://chatgpt.com/");
  await tab.waitForSelector(BOX);
  return tab;
}
const sent = (tab = page) => tab.evaluate(() => window.sent);
const waitSent = async (n = 1, tab = page) => {
  await tab.waitForFunction((k) => window.sent.length >= k, { timeout: 4000, polling: 50 }, n);
  return sent(tab);
};
const textOf = (selector: string, tab = page) =>
  tab.$$eval(selector, (all) => all.at(-1)?.textContent ?? "");
const waitReply = (text: string, tab = page) =>
  tab.waitForFunction((t) => [...document.querySelectorAll(".assistant")].at(-1)?.textContent?.includes(t), { timeout: 4000, polling: 50 }, text);
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function type(text: string, tab = page) {
  await tab.click(BOX);
  await tab.keyboard.type(text);
}
const inExtension = async <T>(work: (tab: Page) => Promise<T>) => {
  const tab = await browser.newPage();
  await tab.goto(`chrome-extension://${id}/popup.html`);
  const result = await work(tab);
  await tab.close();
  return result;
};

beforeAll(async () => {
  if (!CHROME) throw new Error("Chrome not found. Set CHROME_PATH.");
  const bundle = await build({
    entryPoints: ["test/fake-chatgpt.tsx"], bundle: true, write: false, format: "iife", jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
  });
  script = bundle.outputFiles[0].text;
  browser = await puppeteer.launch({ executablePath: CHROME, headless: true, pipe: true, enableExtensions: true });
  id = (await browser.installExtension(resolve("dist"))).id;
  if (shots) mkdirSync(shots, { recursive: true });
}, 30000);
afterAll(() => browser?.close());
beforeEach(async () => {
  errors = [];
  await inExtension((tab) => tab.evaluate(() => Promise.all([chrome.storage.local.clear(), chrome.storage.session.clear()])));
  page = await open();
});
afterEach(async () => {
  await page.close();
  expect(errors).toEqual([]);
});

test("Enter: ChatGPT gets tokens, the user sees real values", async () => {
  await type("mera pan ABCPE1234F hai aur phone 9876543210");
  await pause(300);
  expect(await message()).toContain("2 private IDs will be masked");
  if (shots) await page.screenshot({ path: `${shots}/typing.png` });
  await page.keyboard.press("Enter");
  expect(await waitSent()).toEqual(["mera pan [IN_PAN_1] hai aur phone [IN_PHONE_1]"]);
  await waitReply("Ho gaya");
  expect(await textOf(".assistant")).toBe("Theek hai: mera pan ABCPE1234F hai aur phone 9876543210. Ho gaya.");
  expect(await textOf(".user")).toBe("mera pan ABCPE1234F hai aur phone 9876543210");
  if (shots) await page.screenshot({ path: `${shots}/reply.png` });
});

test("the Send button works the same way", async () => {
  await type("upi rahul.test@okaxis pe bhejo");
  await page.click("#send");
  expect(await waitSent()).toEqual(["upi [IN_UPI_1] pe bhejo"]);
});

test("a message with nothing private is sent untouched, once", async () => {
  await type("order 7732093717 kab aayega?");
  await page.keyboard.press("Enter");
  await pause(300);
  expect(await sent()).toEqual(["order 7732093717 kab aayega?"]);
});

test("Shift+Enter adds a line and does not send; every line is masked", async () => {
  await type("pan ABCPE1234F");
  await page.keyboard.down("Shift");
  await page.keyboard.press("Enter");
  await page.keyboard.up("Shift");
  await pause(200);
  expect(await sent()).toEqual([]);
  await page.keyboard.type("मेरा आधार 2345 6789 0124 है");
  await page.keyboard.press("Enter");
  expect(await waitSent()).toEqual(["pan [IN_PAN_1]\nमेरा आधार [IN_AADHAAR_1] है"]);
});

test("the same value keeps its token across messages; a new one gets the next number", async () => {
  await type("pan ABCPE1234F");
  await page.keyboard.press("Enter");
  await waitSent(1);
  await type("pan ABCPE1234F aur XYZPE9876K");
  await page.keyboard.press("Enter");
  expect((await waitSent(2))[1]).toBe("pan [IN_PAN_1] aur [IN_PAN_2]");
  await waitReply("Ho gaya");
  expect(await textOf(".assistant")).toContain("pan ABCPE1234F aur XYZPE9876K");
});

test("editing an old message in a plain text box is masked too", async () => {
  await page.click("#edit");
  await page.type("#old", "pan ABCPE1234F hai");
  await page.click("#save");
  expect(await waitSent()).toEqual(["pan [IN_PAN_1] hai"]);
});

test("pressing Enter many times sends once", async () => {
  await type("pan ABCPE1234F aur phone 9876543210");
  await Promise.all([1, 2, 3, 4].map(() => page.keyboard.press("Enter")));
  await waitSent();
  await pause(300);
  expect(await sent()).toEqual(["pan [IN_PAN_1] aur phone [IN_PHONE_1]"]);
});

test("if the text can't be changed, nothing is sent", async () => {
  await type("pan ABCPE1234F hai");
  await page.evaluate(() => void (window.breakEditor = true));
  await page.keyboard.press("Enter");
  await pause(600);
  await page.click("#send");
  await pause(600);
  expect(await sent()).toEqual([]);
  expect(await message()).toContain("Not sent");
  if (shots) await page.screenshot({ path: `${shots}/blocked.png` });
});

test("a long paste with IDs is refused; a short one is masked on send", async () => {
  const paste = (text: string) =>
    page.$eval(BOX, (box, t) => {
      const data = new DataTransfer();
      data.setData("text/plain", t);
      box.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
    }, text);
  await page.click(BOX);
  await paste("x ".repeat(2500) + "pan ABCPE1234F");
  expect(await textOf(BOX)).toBe("");
  await paste("account 123456789012 ifsc TEST0123456\nvoter ABC1234567");
  await page.keyboard.press("Enter");
  expect(await waitSent()).toEqual(["account [IN_BANK_ACCOUNT_1] ifsc [IN_IFSC_1]\nvoter [IN_VOTER_1]"]);
});

test("card numbers are masked", async () => {
  await type("card 4111 1111 1111 1111 band karo");
  await page.keyboard.press("Enter");
  expect(await waitSent()).toEqual(["card [IN_CARD_1] band karo"]);
});

test("switched off, it leaves messages alone; switched on again, it masks", async () => {
  await inExtension((tab) => tab.click("#enabled"));
  await page.bringToFront();
  await type("pan ABCPE1234F");
  await page.keyboard.press("Enter");
  expect(await waitSent()).toEqual(["pan ABCPE1234F"]);
  await inExtension((tab) => tab.click("#enabled"));
  await page.bringToFront();
  await type("pan ABCPE1234F");
  await page.keyboard.press("Enter");
  expect((await waitSent(2))[1]).toBe("pan [IN_PAN_1]");
});

test("values survive a page reload, and are gone after Forget", async () => {
  await type("pan ABCPE1234F");
  await page.keyboard.press("Enter");
  await waitSent();
  await page.reload();
  await page.waitForSelector(BOX);
  await type("IN_PAN_1 kya hai");
  await page.keyboard.press("Enter");
  await waitReply("ABCPE1234F kya hai. Ho gaya");
  await inExtension(async (tab) => {
    await tab.waitForFunction(() => document.querySelector("#saved")!.textContent!.startsWith("1 real value "));
    if (shots) await tab.screenshot({ path: `${shots}/popup.png`, clip: { x: 0, y: 0, width: 300, height: 300 } });
    await tab.click("#forget");
    await tab.waitForFunction(() => document.querySelector("#saved")!.textContent!.startsWith("0 "));
  });
  await page.bringToFront();
  await pause(100);
  expect(await textOf(".assistant")).not.toContain("ABCPE1234F"); // the open tab forgets too
  await type("IN_PAN_1 batao");
  await page.keyboard.press("Enter");
  await waitReply("batao. Ho gaya");
  expect(await textOf(".assistant")).not.toContain("ABCPE1234F");
});

test("the button shows what ChatGPT got, and switches back", async () => {
  await type("mera pan ABCPE1234F hai");
  await page.keyboard.press("Enter");
  await waitReply("Ho gaya");
  await pause(200);
  const clickSwitch = () => page.mouse.click(500, 28);
  await clickSwitch();
  expect(await textOf(".user")).toBe("mera pan [IN_PAN_1] hai");
  expect(await textOf(".assistant")).toBe("Theek hai: mera pan [IN_PAN_1] hai. Ho gaya.");
  if (shots) await page.screenshot({ path: `${shots}/sent.png` });
  await type("phone 9876543210"); // new messages follow the switch too
  await page.keyboard.press("Enter");
  await waitSent(2);
  await waitReply("Ho gaya");
  expect(await textOf(".assistant")).toContain("phone [IN_PHONE_1]");
  await clickSwitch();
  expect(await textOf(".user")).toBe("phone 9876543210");
  expect(await textOf(".assistant")).toContain("phone 9876543210");
});

test("replies work when the token is split up, or has no brackets and ends the line", async () => {
  await page.evaluate(() => {
    window.split = true;
    window.reply = () => "PAN: [IN_PAN_1] aur phone IN_PHONE_1";
  });
  await type("pan ABCPE1234F phone 9876543210");
  await page.keyboard.press("Enter");
  await waitReply("PAN: ABCPE1234F aur phone 9876543210");
  expect(await textOf(".user")).toBe("pan ABCPE1234F phone 9876543210");
  await page.mouse.click(500, 28);
  expect(await textOf(".assistant")).toBe("PAN: [IN_PAN_1] aur phone IN_PHONE_1");
});

test("text pasted in bold is masked, and its values come back", async () => {
  await page.click(BOX);
  await page.$eval(BOX, (box) => {
    const data = new DataTransfer();
    data.setData("text/html", "<p><b>mera pan ABC</b><b><i>PE1234F</i> aur phone 9876543210 hai.</b></p>");
    data.setData("text/plain", "mera pan ABCPE1234F aur phone 9876543210 hai.");
    box.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  });
  expect(await page.$$eval(`${BOX} strong`, (all) => all.length)).toBeGreaterThan(0);
  await page.keyboard.press("Enter");
  expect(await waitSent()).toEqual(["mera pan [IN_PAN_1] aur phone [IN_PHONE_1] hai."]);
  await waitReply("Ho gaya");
  expect(await textOf(".user")).toBe("mera pan ABCPE1234F aur phone 9876543210 hai.");
});

test("a page that already holds an old chat shows the real values after a reload", async () => {
  await type("pan ABCPE1234F");
  await page.keyboard.press("Enter");
  await waitSent();
  await page.evaluate(() => sessionStorage.setItem("old", "mera pan [IN_PAN_1] hai"));
  await page.reload();
  await page.waitForFunction(() => document.querySelector(".user")?.textContent === "mera pan ABCPE1234F hai", { timeout: 6000, polling: 50 });
});

/** The extension's message. Its shadow root is closed, but Chrome's accessibility tree can see it. */
const message = async () => {
  const find = (node: SerializedAXNode | null): string =>
    node?.role === "status"
      ? (node.children ?? []).map((c) => c.name ?? "").join("")
      : (node?.children ?? []).map(find).join("");
  return find(await page.accessibility.snapshot({ interestingOnly: false }));
};

/** Click a copy button with Chrome's normal permissions, then read the clipboard. */
async function copied(button: string, ms = 300) {
  const context = browser.defaultBrowserContext();
  await context.clearPermissionOverrides();
  await page.click(button);
  await pause(ms);
  await context.overridePermissions("https://chatgpt.com", ["clipboard-read"]);
  const result = await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read();
    const get = async (type: string) => (item.types.includes(type) ? (await item.getType(type)).text() : "");
    return { plain: await get("text/plain"), html: await get("text/html") };
  });
  await context.clearPermissionOverrides();
  return result;
}

test("ChatGPT's copy buttons copy real values, unless the tokens are on screen", async () => {
  const real = "Theek hai: mera pan ABCPE1234F hai. Ho gaya.";
  const token = "Theek hai: mera pan [IN_PAN_1] hai. Ho gaya.";
  await type("mera pan ABCPE1234F hai");
  await page.keyboard.press("Enter");
  await waitReply("Ho gaya");
  expect((await copied("#copy")).plain).toBe(real);
  expect(await message()).toContain("Copied with your real values");
  if (shots) await page.screenshot({ path: `${shots}/copied.png` });
  const rich = await copied("#copy-rich");
  expect(rich.plain).toBe(real);
  expect(rich.html).toContain(`<b>${real}</b>`);
  await page.mouse.click(500, 28); // show what ChatGPT got
  expect((await copied("#copy")).plain).toBe(token);
  expect((await copied("#copy-old")).plain).toBe(token);
  await page.mouse.click(500, 28);
  expect((await copied("#copy-old")).plain).toBe(real);
});

test("every way of copying gives the real value", async () => {
  await type("mera pan ABCPE1234F hai");
  await page.keyboard.press("Enter");
  await waitReply("Ho gaya");
  const got: Record<string, string> = {};
  for (const way of Object.keys(WAYS)) {
    const { plain, html } = await copied(`#way-${way}`, way === "slow" ? 1900 : 300);
    got[way] = /IN_PAN/.test(plain + html) ? "token" : /ABCPE1234F/.test(plain + html) ? "real" : `other: ${plain}`;
  }
  expect(got).toEqual(Object.fromEntries(Object.keys(WAYS).map((way) => [way, "real"])));
}, 20000);

test("an email box: real values are drawn on top, and never enter its text", async () => {
  /** Every text drawn by the extension that Chrome says is visible. */
  const drawn = async () => JSON.stringify(await page.accessibility.snapshot({ interestingOnly: false }));
  await page.evaluate(() => {
    window.email = true;
    window.reply = () => "Dear Sir,\nPAN Number: [IN_PAN_1]\nMobile: [IN_PHONE_1]\nUPI: [IN_UPI_1] ok\nThank you";
  });
  await type("pan ABCPE1234F phone 9876543210 upi rahul.test@okaxis");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.querySelector(".email[contenteditable='true']"), { timeout: 4000, polling: 50 });
  await pause(900);
  const text = () => textOf(".email");
  const tokens = "Dear Sir,PAN Number: [IN_PAN_1]Mobile: [IN_PHONE_1]UPI: [IN_UPI_1] okThank you";
  expect(await text()).toBe(tokens);
  const before = await drawn();
  for (const value of ["ABCPE1234F", "9876543210", "rahul.test@okaxis"]) expect(before).toContain(`"name":"${value}"`);
  if (shots) await page.screenshot({ path: `${shots}/email.png` });

  // Editing the line that holds the token: what ChatGPT saves still has the token.
  await page.click(".email p:nth-child(2)");
  await page.keyboard.press("End");
  await page.keyboard.type(" (verified)");
  await pause(300);
  const saved = await page.evaluate(() => window.saved);
  expect(saved).toContain("PAN Number: [IN_PAN_1] (verified)");
  expect(saved).not.toContain("ABCPE1234F");
  expect(await drawn()).toContain('"name":"ABCPE1234F"');

  // A real ID typed here can't be masked, so the user is told.
  await page.keyboard.type(" pan XYZPE9876K");
  await pause(400);
  expect(await message()).toContain("Don't type private IDs here");

  // Pasting one is refused.
  const length = (await text()).length;
  await page.$eval(".email", (box) => {
    const data = new DataTransfer();
    data.setData("text/plain", "phone 9123456780");
    box.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  });
  expect((await text()).length).toBe(length);

  // The switch works here too.
  await page.mouse.click(500, 28);
  await pause(100);
  expect(await drawn()).not.toContain('"name":"9876543210"');
  if (shots) await page.screenshot({ path: `${shots}/email-sent.png` });
});

test("copying a token whose value is gone copies the token and says so", async () => {
  await page.evaluate(() => void (window.reply = () => "PAN: [IN_PAN_7] hai"));
  await type("hello");
  await page.keyboard.press("Enter");
  await waitReply("[IN_PAN_7] hai");
  expect((await copied("#copy")).plain).toBe("PAN: [IN_PAN_7] hai");
  await pause(300);
  expect(await message()).toContain("[IN_PAN_7] is only a token");
  if (shots) await page.screenshot({ path: `${shots}/copied-lost.png` });
});

test("a token whose value is gone gives a warning", async () => {
  await type("mera pan \\<IN_PAN_9> hai");
  await pause(500);
  expect(await message()).toContain("[IN_PAN_9] is only a token");
  if (shots) await page.screenshot({ path: `${shots}/lost.png` });
});

test("two tabs never give one token to two values", async () => {
  const other = await open();
  await type("pan XYZPE9876K", other);
  await page.bringToFront();
  await type("pan ABCPE1234F");
  await Promise.all([page.keyboard.press("Enter"), other.keyboard.press("Enter")]);
  const all = [...(await waitSent(1)), ...(await waitSent(1, other))].sort();
  expect(all).toEqual(["pan [IN_PAN_1]", "pan [IN_PAN_2]"]);
  await other.close();
});
