import { Footer, Header } from "./ui";

export default function Privacy() {
  return (
    <>
      <div className="top slim">
        <Header />
        <div className="guide-title">
          <h1>Privacy</h1>
          <p>What each part of DPDP Shield does with your text.</p>
        </div>
      </div>
      <main className="guide plain">
        <article>
          <section id="extension">
            <h2>ChatGPT extension</h2>
            <p>The extension reads the text you type and the replies on chatgpt.com, to find and mask Indian IDs.</p>
            <ul>
              <li>All of this happens in your browser. It does not send your text or your IDs to us or to anyone else.</li>
              <li>Your messages still go to ChatGPT, with the IDs it finds masked. It can miss some.</li>
              <li>
                Real values are kept in your browser&rsquo;s memory so replies can show them. They are removed when you
                close the browser or press &ldquo;Forget saved values&rdquo;.
              </li>
              <li>
                It saves three small things on your computer: whether masking is on, how many tokens of each type it has used,
                and when you last pressed &ldquo;Forget saved values&rdquo;.
              </li>
              <li>It has no ads, no analytics and no accounts, and we do not sell or share any data.</li>
              <li>ChatGPT&rsquo;s own page can still see what you type in its box and what is shown on it.</li>
            </ul>
          </section>
          <section id="website">
            <h2>This website</h2>
            <p>
              The demo runs in your browser, and what you type is not sent anywhere. The site has no analytics. Our host,
              Render, handles visits and may keep normal server logs, such as IP addresses.
            </p>
          </section>
          <section id="api">
            <h2>Demo API</h2>
            <p>
              Text sent to the demo API reaches our server. In token mode it keeps the real values in memory so the
              reply can be restored. They can be used for 10 minutes and are removed when the next request comes in after that.
              They are not written to a database. It is for made-up numbers only.
            </p>
          </section>
          <p>Last changed on 29 December 2026. DPDP Shield is not connected to OpenAI.</p>
        </article>
      </main>
      <Footer />
    </>
  );
}
