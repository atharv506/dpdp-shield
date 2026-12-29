// The only place that holds the real values. Tabs ask it for tokens and for values.
import { assign, type Counters, type Item, type Values } from "./vault";

export type Request =
  | { ask: "tokens"; items: Item[] }
  | { ask: "values"; tokens: string[] }
  | { ask: "count" }
  | { ask: "forget" };

const load = async () => ({
  values: ((await chrome.storage.session.get("values")).values ?? {}) as Values,
  counters: ((await chrome.storage.local.get("counters")).counters ?? {}) as Counters,
});

async function answer(request: Request): Promise<unknown> {
  const { values, counters } = await load();
  switch (request.ask) {
    case "tokens": {
      const tokens = assign(request.items, values, counters);
      await chrome.storage.local.set({ counters });
      await chrome.storage.session.set({ values });
      return tokens;
    }
    case "values":
      return Object.fromEntries(request.tokens.filter((t) => values[t]).map((t) => [t, values[t].value]));
    case "count":
      return Object.keys(values).length;
    case "forget":
      await chrome.storage.session.remove("values");
      await chrome.storage.local.set({ forgotAt: Date.now() }); // tells open tabs to forget too
      return 0;
  }
}

// One request at a time, so two tabs never get the same new token.
let queue: Promise<unknown> = Promise.resolve();
chrome.runtime.onMessage.addListener((request: Request, _sender, reply) => {
  queue = queue.then(() => answer(request)).then(reply, () => reply(null));
  return true; // the reply comes later
});

const showState = (enabled: boolean) => {
  void chrome.action.setBadgeBackgroundColor({ color: "#b3261e" });
  void chrome.action.setBadgeText({ text: enabled ? "" : "OFF" });
};
void chrome.storage.local.get("enabled").then((s) => showState(s.enabled !== false));
chrome.storage.onChanged.addListener((changes) => {
  if (changes.enabled) showState(changes.enabled.newValue !== false);
});
