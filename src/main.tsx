import "@fontsource-variable/geist";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/caveat/600.css";
import "@fontsource-variable/source-serif-4";
import "@fontsource-variable/source-serif-4/wght-italic.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/shell.css";
import "./styles/pages.css";
import "./styles/huddle.css";
import "./styles/games.css";
import "./styles/more.css";
import "./styles/home.css";
import "./styles/home3.css";
import "./styles/plans2.css";
import "./styles/atlas.css";
import "./styles/atlas2.css";
import "./styles/scenes.css";
import "./styles/people.css";
import "./styles/reader.css";
import "./styles/drama.css";
import "./styles/studio.css";
import "./styles/studio2.css";
import "./styles/studio3.css";
import "./styles/guide.css";
import "./styles/aihand.css";
import "./styles/ai-panel.css";
import "./styles/library.css";
import "./styles/person.css";
import "./styles/person2.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { startAccount } from "./lib/account";
import { startSync } from "./lib/sync";
import { startShare } from "./lib/share";

// cloud: sign in (as a guest at first) and keep this device's data in step with Supabase; no-ops when not configured
startAccount();
startSync();
startShare(); // Study together: shared studies for signed-in accounts

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
