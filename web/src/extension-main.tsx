import "./font.css";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import Extension from "./Extension";
import "./style.css";

const root = createRoot(document.getElementById("root")!);
flushSync(() => root.render(<Extension />));

// The page is drawn after the browser looks for "#install" and so on, so go there now.
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
