# Contributing to orinex-console

Thanks for picking up an issue. This repo is the web console for the Orinex
Soroban escrow. The bar is simple: the production build passes, on-chain writes
stay on Soroban through the shared typed client, and nobody has to guess what
the user will sign.

## Before you start

- Read [`README.md`](README.md) for the console overview and
  [`SECURITY.md`](SECURITY.md) for the trust boundaries.
- Comment on the issue you intend to work on so two people do not duplicate
  work.
- If an issue is ambiguous, ask in the issue before writing code.

## Local setup

Requirements: Node.js 22.12 or newer and npm.

```bash
npm ci
cp .env.example .env.local
# Set the PUBLIC_* values in .env.local
npm run dev
```

`npm ci` installs pinned dependencies. The `@orinex-soroban/client` package is
not published to npm: it is installed from a commit archive of
`Orinex-Soroban/orinex-client` and compiled by the `postinstall` script. Do not
edit files under `node_modules/`. To update the client, change the tarball URL
and commit hash in `package.json` and `package-lock.json` in their own PR.

Never commit `.env`, `.env.local`, or any file with real secrets. Every
`PUBLIC_*` value is compiled into the browser bundle and is public.

## Verification

Run the same checks CI runs before you open a PR:

```bash
npm run typecheck
npm run build
```

- `npm run typecheck` runs `tsc --noEmit` with `strict: true` and the project's
  extra checks (`noUncheckedIndexedAccess`, `verbatimModuleSyntax`, and others).
- `npm run build` runs the typecheck and then `vite build`. A change is not
  ready if the production bundle fails.
- A production build needs valid public env values to be useful. Build once with
  your `.env.local` in place and confirm the app loads instead of showing the
  configuration error screen.

CI is defined in [`.github/workflows/ci.yml`](.github/workflows/ci.yml). The
job is `verify`, displayed as **Typecheck and build**. It runs on every push and
pull request to `main` and runs `npm ci`, `npm run typecheck`, and
`npm run build`. That check name (`Typecheck and build`) is the required status
check for branch protection.

### Lint

There is no ESLint configuration in this repo yet. The static gate today is
`npm run typecheck` under strict TypeScript. If you add ESLint, do it in its own
PR: add a flat config, a `lint` script in `package.json`, a lint step in CI, and
update this file. Do not silence a compiler or lint error to make a check pass;
fix the cause or explain the exception in the PR.

## Wallet and network UX rules

These rules are not optional. A frontend bug here can make a user sign the wrong
transaction.

- **No mock data in production paths.** Never hardcode balances, transaction
  hashes, addresses, or fake success states. Show loading, empty, and error
  states based on real RPC results.
- **One write path.** All on-chain writes go through `src/lib/client.ts` and
  `@orinex-soroban/client`. UI components must not build XDR, call RPC methods,
  or assemble transactions. They call typed action helpers and render results.
- **One signing path.** Wallet connection, `signTransaction`, and
  `signAuthEntry` stay in `src/lib/wallet.ts`. Never request a secret key or
  recovery phrase. Only Freighter signs; the console only prepares the
  transaction.
- **Validate environment at startup.** `src/lib/env.ts` checks every required
  `PUBLIC_*` value and fails with a clear error screen. Never fall back to
  `localhost`, a public RPC URL, or a default contract ID in a production build.
- **Guard the network.** Check the wallet's network passphrase against
  `PUBLIC_NETWORK_PASSPHRASE` before connecting and before signing. A mismatch
  must show a readable error and an instruction to switch Freighter. Never
  switch networks silently or sign for another network.
- **Show every action phase.** Every on-chain action must show all of these
  states: simulating, waiting for the wallet signature, submitting, confirming
  on the network, success with the real transaction hash, and a readable error.
  Keep buttons disabled while an action is in flight so the same action cannot
  be sent twice.
- **Explain failures in user terms.** Map contract error codes (`1`–`12`) and
  wallet errors (extension missing, locked, user declined, malformed response)
  to plain sentences. For `InvalidStatus`, tell the user to reload the deal
  instead of prompting an immediate retry.
- **Gate actions by role and status.** Only offer an action when the connected
  wallet has the right role and the deal has the right status, and state who
  can act when it does not. The contract is still the source of truth; the UI
  guard is there to prevent avoidable failed signatures.
- **Amounts are base units.** The contract uses `i128` in the token's smallest
  unit and has no decimals. Validate whole positive numbers, do not hardcode
  token decimals, and do not display invented balances.
- **Treat chain data as untrusted.** React escapes text by default. Do not use
  `dangerouslySetInnerHTML` with RPC, relay, wallet, or contract values. Build
  explorer links only from a validated hash or address on a known explorer
  domain, and use `rel="noopener noreferrer"` on external links.
- **Refresh after confirmation.** After a confirmed action, reload the
  summary and the current deal through the read hook. Do not patch local state
  with a guessed status.
- **Keep it accessible.** Use labelled inputs, real buttons, `role="status"`
  for progress and success messages, and `role="alert"` for errors.

See [`SECURITY.md`](SECURITY.md) for the XSS, RPC, and relay trust boundaries
behind these rules.

## Commit conventions

Use Conventional Commits, one logical unit per commit:

```text
feat(actions): add explorer link for confirmed transaction hashes
fix(wallet): reject signing when Freighter is on another network
docs(security): document RPC trust boundary
chore(ci): add lint step for the src tree
```

- Write the subject in the imperative mood, for example
  `fix(wallet): recheck network passphrase before signing`.
- Stage the specific files for the commit. Do not use `git add .` or
  `git add -A` after the initial scaffold.
- Do not batch unrelated changes. Keep components, lib modules, docs, and
  scripts in separate commits when they are separate changes.
- Reference the issue in the commit body when one exists (`Refs #12`).

## Pull requests

- Branch from `main` and open a pull request against `main`. Branch protection
  on `main` requires one approval, a passing **Typecheck and build** check, and
  resolved conversations. `scripts/set-metadata.sh` documents and applies the
  protection settings; it needs an admin-authenticated `gh` session.
- Describe what changed, why, and how you verified it. For UI changes, say what
  you checked with a real wallet on testnet and include screenshots or a short
  recording when the flow changes.
- Keep PRs small enough to review in one sitting.

## What not to submit

- Mock transactions, fake hashes, hardcoded balances, or a silent fallback to
  `localhost`.
- Raw XDR or RPC calls inside `src/components/`, `src/App.tsx`, or `src/main.tsx`.
- `dangerouslySetInnerHTML`, `eval`, or unvalidated URL construction with
  on-chain data.
- New public env variables that are not validated in `src/lib/env.ts` and
  documented in `.env.example` and `README.md`.
- Secrets in `PUBLIC_*` or `VITE_*` variables.
- Lint or type suppressions without an explanation in the PR.

## Security

Do not open a public issue for a vulnerability. Report it privately through
[`SECURITY.md`](SECURITY.md).
