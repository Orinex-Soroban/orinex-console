import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

const container = document.getElementById("root");

if (container === null) {
  throw new Error('Missing root element: add <div id="root"></div> to index.html');
}

createRoot(container).render(
  <StrictMode>
    <main className="card">
      <h1>Orinex Console</h1>
    </main>
  </StrictMode>,
);
