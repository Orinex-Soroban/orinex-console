import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./App";
import { EnvError, loadEnv, type AppEnv } from "./lib/env";

const container = document.getElementById("root");

if (container === null) {
  throw new Error('Missing root element: add <div id="root"></div> to index.html');
}

let env: AppEnv | null = null;
let envError: EnvError | null = null;

try {
  env = loadEnv();
} catch (error) {
  if (error instanceof EnvError) {
    envError = error;
  } else {
    throw error;
  }
}

function ConfigProblem({ error }: { readonly error: EnvError }) {
  return (
    <main className="card" role="alert">
      <h1>Configuration error</h1>
      <p className="subtitle" style={{ marginTop: 8 }}>
        The console cannot start because its public environment is incomplete
        or invalid. Copy <code>.env.example</code> to <code>.env</code>, set the
        values, and restart the dev server or rebuild the app.
      </p>
      <ul style={{ marginTop: 14, paddingLeft: 20 }}>
        {error.problems.map((problem) => (
          <li key={problem} className="mono" style={{ marginBottom: 6 }}>
            {problem}
          </li>
        ))}
      </ul>
    </main>
  );
}

createRoot(container).render(
  <StrictMode>
    {env !== null ? (
      <App env={env} />
    ) : envError !== null ? (
      <ConfigProblem error={envError} />
    ) : null}
  </StrictMode>,
);
