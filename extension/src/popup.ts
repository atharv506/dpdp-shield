const enabled = document.querySelector<HTMLInputElement>("#enabled")!;
const saved = document.querySelector("#saved")!;

const show = (n: number) => {
  saved.textContent = `${n} real ${n === 1 ? "value" : "values"} kept in this browser's memory until you close it.`;
};

void chrome.storage.local.get("enabled").then((s) => (enabled.checked = s.enabled !== false));
void chrome.runtime.sendMessage({ ask: "count" }).then(show);
enabled.addEventListener("change", () => chrome.storage.local.set({ enabled: enabled.checked }));
document.querySelector("#forget")!.addEventListener("click", () => {
  void chrome.runtime.sendMessage({ ask: "forget" }).then(show);
});
document.querySelector("#version")!.textContent = `Version ${chrome.runtime.getManifest().version}`;
