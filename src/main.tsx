import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./App";
import { AlertIcon, BrandMark } from "./components/icons";
import { EnvError, loadEnv, type AppEnv } from "./lib/env";
import "./styles.css";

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
    <main className="config-screen">
      <section className="config-card" role="alert">
        <div className="brand">
          <BrandMark className="brand-mark" />
          <span className="brand-name">orinex</span>
          <span className="brand-sub">console</span>
        </div>
        <div className="config-icon">
          <AlertIcon width={18} height={18} />
        </div>
        <h1>Configuration needs attention.</h1>
        <p>
          The console cannot start because its public environment is incomplete
          or invalid.
        </p>
        <div className="config-code">
          {error.problems.map((problem) => (
            <div key={problem}>{problem}</div>
          ))}
        </div>
        <p className="config-hint">
          Locally, copy <code>.env.example</code> to <code>.env.local</code>, set
          the values, and restart the dev server. On Vercel, set the{" "}
          <code>PUBLIC_*</code> variables with visibility <code>config</code>{" "}
          (not secret), then redeploy.
        </p>
      </section>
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
