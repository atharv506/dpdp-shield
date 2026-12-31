import type { ReactNode } from "react";
import { API, GITHUB, NAMES } from "./content";
import examples from "./examples.json";
import { Code, Footer, Header } from "./ui";

const show = (data: unknown) =>
  JSON.stringify(data, null, 2)
    // keep short lists such as reasons on one line
    .replace(/\[\n\s+("[^\]]*?")\n\s+\]/g, (_all, items: string) => `[${items.replace(/\s*\n\s*/g, " ")}]`);

/** The same POST request written for three tools. */
function request(path: string, body: object, use: string) {
  const json = show(body);
  return [
    { label: "curl", code: `curl ${API}${path} \\\n  -H "Content-Type: application/json" \\\n  -d '${json}'` },
    {
      label: "Python",
      code: `import requests\n\nresponse = requests.post(\n    "${API}${path}",\n    json=${json.replace(/\n/g, "\n    ")},\n    timeout=90,  # a sleeping free server needs about a minute\n)\nresponse.raise_for_status()\nprint(response.json()["${use}"])`,
    },
    {
      label: "JavaScript",
      code: `// Run this on your server, not in a web page\nconst response = await fetch("${API}${path}", {\n  method: "POST",\n  headers: { "Content-Type": "application/json" },\n  body: JSON.stringify(${json.replace(/\n/g, "\n  ")}),\n});\nif (!response.ok) throw new Error(\`DPDP Shield: \${response.status}\`);\nconst { ${use} } = await response.json();`,
    },
  ];
}

const CHECKS: Record<string, [check: string, clue: string]> = {
  IN_AADHAAR: ["12 digits with a correct check digit", "Not needed"],
  IN_PAN: ["Valid structure and holder letter", "Only if typed with spaces or dashes"],
  IN_UPI: ["name@handle, with no dot after the handle", "Only if the handle is not a known one"],
  IN_PHONE: ["10 digits starting with 6 to 9", "Only if stuck to letters"],
  IN_GSTIN: ["State code, PAN inside, check character", "Not needed"],
  IN_IFSC: ["4 letters, a zero, 6 letters or digits", "Only if not in capitals"],
  IN_VOTER: ["3 letters and 7 digits", "Only if not in capitals, or near a word like “order”"],
  IN_BANK_ACCOUNT: ["9 to 18 digits", "Always; a nearby IFSC code counts"],
  IN_CARD: ["15 or 16 digits with a correct check digit", "Only if stuck to letters"],
};

const SECTIONS = [
  ["start", "Quick start"],
  ["redact", "Mask a message"],
  ["restore", "Restore a reply"],
  ["errors", "Errors and limits"],
  ["modes", "Masking modes"],
  ["types", "What it finds"],
  ["library", "Python library"],
  ["presidio", "Presidio plug-in"],
  ["host", "Run your own"],
  ["safety", "Use it safely"],
];

function Section({ id, children }: { id: string; children: ReactNode }) {
  return (
    <section id={id}>
      <h2>{SECTIONS.find(([key]) => key === id)![1]}</h2>
      {children}
    </section>
  );
}

const Endpoint = ({ method, path }: { method: string; path: string }) => (
  <p className="endpoint">
    <b>{method}</b> <code>{path}</code>
  </p>
);

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="scroll" tabIndex={0}>
      <table>
        <thead>
          <tr>{head.map((h) => <th scope="col" key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const c = (text: string) => <code>{text}</code>;

export default function Developers() {
  return (
    <>
      <div className="top slim">
        <Header />
        <div className="guide-title">
          <h1>Developer guide</h1>
          <p>Mask Indian IDs before a message reaches your AI, and put them back in its reply.</p>
        </div>
      </div>

      <main className="guide">
        <nav className="contents" aria-label="On this page">
          {SECTIONS.map(([id, title]) => (
            <a key={id} href={`#${id}`}>{title}</a>
          ))}
        </nav>

        <article>
          <Section id="start">
            <p>There are two calls, one on each side of your AI call:</p>
            <ol>
              <li>
                Send the user's message to {c("/v1/redact")}. You get back masked text and a {c("session_id")}.
              </li>
              <li>Send only the masked text to your AI.</li>
              <li>
                Send the AI's reply and the {c("session_id")} to {c("/v1/restore")}. You get the reply with the real
                values in it.
              </li>
            </ol>
            <p>
              The demo API is at {c(API)}. It needs no key. You can also{" "}
              <a href={`${API}/docs`}>try each call in your browser</a>.
            </p>
            <p className="notice">
              The demo is public and runs on a free server. Send it made-up numbers only. After 15 quiet minutes it goes
              to sleep, and the next call takes about a minute and may return an HTML loading page instead of JSON. If so, try again.
            </p>
          </Section>

          <Section id="redact">
            <Endpoint method="POST" path="/v1/redact" />
            <p>Finds personal data in a message and replaces it.</p>
            <Table
              head={["Field", "Type", "Meaning"]}
              rows={[
                [c("text"), "string, required", "The message, up to 20,000 characters."],
                [c("mode"), "string, optional", <>{c("token")} (default), {c("mask")} or {c("last4")}.</>],
              ]}
            />
            <Code tabs={request("/v1/redact", examples.redact.request, "text")} />
            <h3>Response</h3>
            <Code tabs={[{ label: "200 OK", code: show(examples.redact.response) }]} />
            <Table
              head={["Field", "Meaning"]}
              rows={[
                [c("text"), "The masked message. This is the only part to send to your AI."],
                [c("entities"), "What was found. The real value is never included."],
                [<>{c("start")}, {c("end")}</>, "Where it was in your original message. The end position is not included."],
                [c("score"), "0.6 for the right shape, 0.8 for strong evidence, 0.95 with a clue word nearby. It is a ranking, not a probability."],
                [c("reasons"), "Why it was flagged."],
                [c("session_id"), "Needed to restore the reply. It works for 10 minutes."],
              ]}
            />
          </Section>

          <Section id="restore">
            <Endpoint method="POST" path="/v1/restore" />
            <p>Replaces each token in the AI's reply with the real value.</p>
            <Table
              head={["Field", "Type", "Meaning"]}
              rows={[
                [c("text"), "string, required", "The AI's reply, up to 20,000 characters."],
                [c("session_id"), "string, required", <>The ID that {c("/v1/redact")} returned.</>],
              ]}
            />
            <Code tabs={request("/v1/restore", examples.restore.request, "text")} />
            <h3>Response</h3>
            <Code tabs={[{ label: "200 OK", code: show(examples.restore.response) }]} />
            <p>
              Tokens must come back exactly as they were sent. If your AI tends to change them, tell it in your prompt
              to copy anything like {c("<IN_PAN_1>")} without changes.
            </p>
          </Section>

          <Section id="errors">
            <Table
              head={["Status", "When", "What to do"]}
              rows={[
                [c("404"), <>The {c("session_id")} is wrong, older than 10 minutes, or the server restarted.</>, "Mask the message again."],
                [c("413"), "The whole request is over 300,000 bytes.", "Send a shorter text."],
                [c("422"), "A field is missing, too long or not allowed.", <>Read {c("detail")} in the response; it names the field and does not repeat your text.</>],
              ]}
            />
            <Code tabs={[{ label: "404 Not Found", code: show(examples.expired.response) }]} />
            <ul>
              <li>Each request can have up to 20,000 characters of text.</li>
              <li>The server remembers the latest 1,000 sessions, in memory only.</li>
              <li>
                Call the API from your server. Browsers block calls to it from other websites, because it does not send
                CORS headers.
              </li>
            </ul>
          </Section>

          <Section id="modes">
            <p>For the message {c(examples.modesInput)}:</p>
            <Table
              head={["Mode", "Result", "Can be restored"]}
              rows={examples.modes.map((m) => [c(m.mode), c(m.text), m.mode === "token" ? "Yes" : "No"])}
            />
            <p>
              In {c("token")} mode the same value always gets the same token within one message, so the AI can tell that
              two mentions are the same person.
            </p>
          </Section>

          <Section id="types">
            <Table
              head={["Type", "Name", "What is checked", "Clue word needed?"]}
              rows={Object.entries(CHECKS).map(([type, [check, clue]]) => [c(type), NAMES[type], check, clue])}
            />
            <p>
              Clue words are in English, Hinglish and Hindi, such as <i>aadhar</i>, <i>khata</i> or <i>मोबाइल</i>. They
              must be within 40 characters of the value. For the current list of types, call {c("GET /v1/entities")}.
            </p>
            <p>It does not find names, addresses or emails, or a card’s expiry date and CVV.</p>
          </Section>

          <Section id="library">
            <p>
              The library does the same work inside your own Python app, so nothing leaves your server. It needs Python
              3.11 or newer and has no dependencies. It is not on PyPI yet, so install it from <a href={GITHUB}>the code on GitHub</a>:
            </p>
            <Code tabs={[{ label: "Terminal", code: `git clone ${GITHUB}\ncd dpdp-shield\npython -m pip install .` }]} />
            <Code tabs={[{ label: "Python", code: examples.library }]} />
            <p>
              {c("safe.mapping")} holds the real values. Keep it in memory, and never log it or send it to the AI.
            </p>
          </Section>

          <Section id="presidio">
            <p>
              If you already use Microsoft Presidio, add every DPDP Shield detector to it as one recognizer. This brings
              UPI IDs, IFSC codes and Indian bank accounts, which Presidio has no built-in detector for.
            </p>
            <Code
              tabs={[
                { label: "Python", code: examples.presidio },
                { label: "Install", code: 'python -m pip install ".[presidio]"\npython -m spacy download en_core_web_lg' },
              ]}
            />
          </Section>

          <Section id="host">
            <p>For real data, run the API on your own server. With <a href={GITHUB}>the code from GitHub</a> and Docker:</p>
            <Code
              tabs={[{ label: "Terminal", code: "docker build -t dpdp-shield .\ndocker run --rm -p 8000:8000 dpdp-shield" }]}
            />
            <p>
              Open {c("http://127.0.0.1:8000/docs")} to try it. The API has no login, so put it behind your own
              authentication. Run a single worker, because sessions live in that process's memory.
            </p>
          </Section>

          <Section id="safety">
            <ul>
              <li>Send your AI only {c("text")}, never the whole response or the original message.</li>
              <li>
                Expect some misses. In our test it found 93% of IDs, so about 1 in 15 got through. Do not make it your
                only protection.
              </li>
              <li>It was tested on made-up messages only, so check it on your own kind of text first.</li>
              <li>It is one safeguard. Using it does not make an app DPDP compliant.</li>
            </ul>
          </Section>
        </article>
      </main>

      <Footer />
    </>
  );
}
