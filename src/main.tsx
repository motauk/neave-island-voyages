import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { registerOffline } from "./pwa";
import { installTestHook } from "./testHook";
import "./styles/tokens.css";
import "./styles/lock.css";
import "./styles/app.css";

installTestHook();
registerOffline();

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
