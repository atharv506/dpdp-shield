import { GITHUB } from "./content";
import { Footer, Header, Screens } from "./ui";

const CONTENTS = [
  ["how", "How it works"],
  ["install", "Install it"],
  ["try", "Try it"],
  ["update", "Update or remove"],
  ["limits", "Know the limits"],
];
const c = (text: string) => <code>{text}</code>;

export default function Extension() {
  return (
    <>
      <div className="top slim">
        <Header />
        <div className="guide-title">
          <h1>DPDP Shield for ChatGPT</h1>
          <p>A free Chrome extension that masks Indian IDs when you press send.</p>
          <a className="button light" href="/dpdp-shield-chatgpt.zip" download>
            Download the extension
          </a>
        </div>
      </div>
      <main className="guide">
        <nav className="contents" aria-label="On this page">
          {CONTENTS.map(([id, label]) => (
            <a key={id} href={`#${id}`}>
              {label}
            </a>
          ))}
        </nav>
        <article>
          <section id="how">
            <h2>How it works</h2>
            <Screens />
            <ol>
              <li>You type your message in ChatGPT as usual and press send.</li>
              <li>The extension replaces each ID it finds with a token, such as {c("[IN_PAN_4]")}, and then sends the message.</li>
              <li>ChatGPT writes its reply using the tokens.</li>
              <li>You see your real values in the chat, marked in orange.</li>
            </ol>
            <p>
              It finds Aadhaar, PAN, UPI ID, phone, GSTIN, IFSC, voter ID, bank account and card numbers. It all happens in your
              browser, and nothing is sent to us.
            </p>
          </section>
          <section id="install">
            <h2>Install it</h2>
            <p>You need Chrome on a computer. It is not in the Chrome Web Store, so you add it by hand:</p>
            <ol>
              <li>
                <a href="/dpdp-shield-chatgpt.zip" download>
                  Download the zip file
                </a>
                .
              </li>
              <li>Right-click it, choose Extract All, and keep the folder somewhere safe. Chrome uses it every time it starts.</li>
              <li>Open {c("chrome://extensions")} in Chrome.</li>
              <li>Turn on Developer mode, at the top right.</li>
              <li>Click Load unpacked and pick the folder you extracted.</li>
              <li>Reload ChatGPT if it was already open.</li>
            </ol>
            <p className="notice">
              Extensions added this way are not checked by Google, and this one can read your chats on chatgpt.com. Download
              it only from this website or <a href={GITHUB}>our GitHub page</a>.
            </p>
          </section>
          <section id="try">
            <h2>Try it</h2>
            <p>Start with made-up numbers. Type this in a new chat:</p>
            <p>
              {c("mera pan ABCPE1234F aur phone 9876543210 hai. Bank ko KYC update ke liye ek formal email likho jisme dono likhe ho.")}
            </p>
            <ol>
              <li>Before you send, a message at the top should say &ldquo;2 private IDs will be masked when you send&rdquo;.</li>
              <li>Press Enter.</li>
              <li>Click &ldquo;Show what ChatGPT got&rdquo; to see the tokens. Click again to see your values.</li>
            </ol>
          </section>
          <section id="update">
            <h2>Update or remove</h2>
            <p>
              It does not update by itself. To update, download the new zip, replace the files in your folder, and click the
              reload arrow on DPDP Shield in {c("chrome://extensions")}. Click the shield icon to see which version you have.
            </p>
            <p>To remove it, click Remove on the same page and delete the folder.</p>
          </section>
          <section id="limits">
            <h2>Know the limits</h2>
            <ul>
              <li>It can miss IDs. If the &ldquo;will be masked&rdquo; message does not appear, do not send.</li>
              <li>It masks typed text only, not files, photos, voice or the phone app.</li>
              <li>ChatGPT&rsquo;s page can still see what you type in its box. The extension changes what is sent as your message.</li>
              <li>Do not type private IDs into the email box ChatGPT makes in a reply. They can&rsquo;t be masked there.</li>
              <li>Your real values are forgotten when you close the browser, so old chats then show the tokens.</li>
              <li>It can stop working when ChatGPT changes its page.</li>
              <li>It is a student project, not connected to OpenAI, and using it does not make anyone DPDP compliant.</li>
            </ul>
            <p>
              <a href="/privacy/#extension">Read what it does with your data</a>
            </p>
          </section>
        </article>
      </main>
      <Footer />
    </>
  );
}
