import "./font.css";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./style.css";

const root = createRoot(document.getElementById("root")!);
flushSync(() => root.render(<App />));

// The page is drawn after the browser looks for "#results", so go there now.
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
