import "./font.css";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import Developers from "./Developers";
import "./style.css";

const root = createRoot(document.getElementById("root")!);
flushSync(() => root.render(<Developers />));

// The page is drawn after the browser looks for "#errors" and so on, so go there now.
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
