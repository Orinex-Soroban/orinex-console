<div align="center">

# orinex-console

**Web console for inspecting Orinex Soroban escrow deals and sending signed contract actions.**

[![CI](https://github.com/Orinex-Soroban/orinex-console/actions/workflows/ci.yml/badge.svg)](https://github.com/Orinex-Soroban/orinex-console/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-orange.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](tsconfig.json)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](package.json)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](vite.config.ts)
[![Soroban](https://img.shields.io/badge/Soroban-escrow-7B2BF9?logo=stellar&logoColor=white)](https://github.com/Orinex-Soroban/orinex-core)

</div>

---

## Overview

`orinex-console` is the frontend application for Orinex. It is a Soroban console
for the escrow contract in [`orinex-core`](https://github.com/Orinex-Soroban/orinex-core):

- Connects the user's Freighter wallet and checks that it uses the configured
  Stellar network before connecting and before signing.
- Reads protocol config, deal count, and individual deals directly from Soroban
  RPC through the typed client in
  [`orinex-client`](https://github.com/Orinex-Soroban/orinex-client).
- Sends every escrow action as a simulated, wallet-signed Soroban transaction
  through the same typed client, then waits for confirmation and shows the real
  transaction hash.
- Shows readable errors for contract failures, wallet problems, and network
  mismatches. It never asks for a secret key and never shows mock balances or
  fake transaction hashes.
- Fails startup with a clear configuration screen when a required `PUBLIC_*`
  value is missing or invalid. There is no fallback to `localhost` or to a
  default RPC endpoint.

> **Unaudited:** the Orinex contracts and this console have not been audited.
> Do not use them with real funds on mainnet before an independent audit. See
> [`SECURITY.md`](SECURITY.md).

## How the Orinex repositories fit together

| Repository | Role in the console |
| :--- | :--- |
| [`orinex-core`](https://github.com/Orinex-Soroban/orinex-core) | Rust Soroban escrow contracts. Source of the deployed contract ID, ABI, error codes `1`–`12`, and network deployment manifests. |
| [`orinex-client`](https://github.com/Orinex-Soroban/orinex-client) | `@orinex-soroban/client`, the typed TypeScript client. `src/lib/client.ts` creates it from validated env values; because it is not published to npm, it is installed from a pinned commit archive and built by `postinstall`. Reads decode contract values; writes simulate, sign, submit, and wait; contract errors are decoded. |
| [`orinex-relay`](https://github.com/Orinex-Soroban/orinex-relay) | Optional off-chain event poller and indexer. `PUBLIC_RELAY_URL` is reserved for indexed history views; the console validates it if set, but current reads and all signing decisions come from Soroban RPC directly. |

### Testnet deployment

The current `orinex-core` testnet deployment is recorded in
[`deployments/testnet.json`](https://github.com/Orinex-Soroban/orinex-core/blob/main/deployments/testnet.json):

| Item | Value |
| :--- | :--- |
| Network | `testnet` (passphrase: `Test SDF Network ; September 2015`) |
| Soroban RPC | `https://soroban-testnet.stellar.org` |
| Primary escrow contract | [`CA43UELWFPN2YF2H77XIVCWR7KMBG66VHMKOOHO2YMD4Q5ODDGDRABZV`](https://stellar.expert/explorer/testnet/contract/CA43UELWFPN2YF2H77XIVCWR7KMBG66VHMKOOHO2YMD4Q5ODDGDRABZV) |
| Escrowed asset (XLM SAC) | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` |
| Protocol fee | 250 bps (2.5%) |

Always point `PUBLIC_CONTRACT_ID` at the contract you intend to use. Do not
assume this deployment is permanent.

## What you can do

| Flow | Contract call | Signer |
| :--- | :--- | :--- |
| Inspect config and deal count | `get_config`, `get_deal_count` | none (read) |
| Look up a deal by ID | `get_deal` | none (read) |
| Create a deal | `create_deal` | payer (connected wallet) |
| Fund a created deal | `fund_deal` | payer |
| Release funds to the payee | `release` | payer |
| Cancel a funded deal | `refund` | payee |
| Raise a dispute | `raise_dispute` | payer or payee |
| Resolve a dispute | `resolve_dispute` | arbiter |
| Reclaim funds after the deadline | `refund_expired` | payer |

Each write action reports these phases: simulating, waiting for the wallet
signature, submitting, and confirming. On success the console shows the
transaction hash returned by the network; on failure it shows a readable
message.

New to the escrow? Follow the [payer](docs/guides/payer.md),
[payee](docs/guides/payee.md) or [arbiter](docs/guides/arbiter.md) walkthrough, or
start with the [overview](docs/guides/README.md).

## Environment variables

Copy `.env.example` to `.env.local` and edit it. Vite exposes variables with the
`PUBLIC_` (and `VITE_`) prefix to the browser. All values are public and are
inlined into the production bundle.

| Variable | Required | Description | Example |
| :--- | :--- | :--- | :--- |
| `PUBLIC_STELLAR_NETWORK` | Yes | `testnet` or `mainnet`. Must match the passphrase and the wallet network. | `testnet` |
| `PUBLIC_SOROBAN_RPC_URL` | Yes | Soroban RPC endpoint (http or https URL; use https outside local development). | `https://soroban-testnet.stellar.org` |
| `PUBLIC_NETWORK_PASSPHRASE` | Yes | Stellar network passphrase for the selected network. | `Test SDF Network ; September 2015` |
| `PUBLIC_CONTRACT_ID` | Yes | Deployed `orinex-core` escrow contract ID (`C...`). | `CA43UELWFPN2YF2H77XIVCWR7KMBG66VHMKOOHO2YMD4Q5ODDGDRABZV` |
| `PUBLIC_RELAY_URL` | No | Base URL for indexed history from `orinex-relay`. Reserved for indexer views; validated when set. | `https://relay.example.com` |

`src/lib/env.ts` validates every value at startup. A missing or malformed value
stops the app with a configuration error screen; no default or `localhost`
fallback is used.

## Quick start

Requirements:

- Node.js 22.12 or newer
- A Stellar-compatible browser wallet (Freighter) configured for the target
  network

```bash
git clone https://github.com/Orinex-Soroban/orinex-console.git
cd orinex-console
npm install
cp .env.example .env.local
# Edit .env.local with your network, RPC URL, network passphrase, and contract ID
npm run dev
```

Vite prints the local URL (usually `http://localhost:5173`). Make sure Freighter
is on the same network as `PUBLIC_STELLAR_NETWORK`; the console rejects a
mismatch with a readable error.

Other commands:

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Start the Vite dev server. |
| `npm run typecheck` | Run `tsc --noEmit` with strict TypeScript. |
| `npm run build` | Typecheck and build the production bundle into `dist/`. |
| `npm run preview` | Serve the production build locally. |

## Repository structure

```text
orinex-console/
├── .github/workflows/ci.yml      # typecheck and build on push and PR
├── index.html                    # Vite HTML entry: fonts, meta, favicon
├── vite.config.ts                # React plugin and PUBLIC_ env prefix
├── src/
│   ├── main.tsx                  # startup env validation and root render
│   ├── App.tsx                   # shell: header, snapshot, workspace, footer
│   ├── styles.css                # paper theme, motion, responsive layout
│   ├── lib/
│   │   ├── env.ts                # public env validation, no fallbacks
│   │   ├── client.ts             # typed Orinex client and action wrappers
│   │   ├── format.ts             # address, role, fee, and date formatting
│   │   └── wallet.ts             # Freighter connect, network check, signing
│   ├── hooks/useContractData.ts  # contract and deal read state
│   └── components/
│       ├── WalletConnect.tsx     # connect, restore, disconnect UI
│       ├── ContractStatus.tsx    # protocol parameters and deal inspector
│       ├── ActionForm.tsx        # create deal and deal action flows
│       ├── CopyButton.tsx        # copy button with tooltip and live status
│       └── icons.tsx             # shared icons and brand mark
├── scripts/
│   ├── create-issues.sh          # bulk gh issue backlog for Wave contributors
│   ├── set-metadata.sh           # repo topics and branch protection guide
│   └── release-v0.1.0.sh         # build check, tag, and release notes
├── CONTRIBUTING.md
├── SECURITY.md
└── LICENSE
```

## CI and branch protection

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push and
pull request to `main`. Its job `verify` is named **Typecheck and build** and
runs:

```bash
npm ci
npm run typecheck
npm run build
```

The required status check for branch protection is `Typecheck and build`.
`scripts/set-metadata.sh` sets the repository topics and applies or documents
the branch protection rule (one approval, strict up-to-date check, resolved
conversations, no force pushes or deletions). Run it with an admin-scoped `gh`
session; use `DRY_RUN=1` to preview and `APPLY_PROTECTION=0` to skip the
protection call.

## Maintainer scripts

| Script | Purpose |
| :--- | :--- |
| `scripts/create-issues.sh` | Create labels and the Wave backlog with `gh`. Covers wallet error states, explorer links for transaction hashes, network mismatch guards, opt-in testnet end-to-end checks, lint setup, and relay history. Skips issues whose title already exists. `DRY_RUN=1` previews, `REPO=owner/name` overrides the repo. |
| `scripts/set-metadata.sh` | Set the repository description and topics (`stellar`, `soroban`, `react`, `typescript`, `dapp`, `orinex`), document the required CI check, and apply branch protection to `main`. |
| `scripts/release-v0.1.0.sh` | Load and validate the public env values, run a locked install and production build, verify the bundle contains the contract ID, tag `v0.1.0`, and publish a GitHub release whose body lists the deployed Soroban contract IDs from `orinex-core`. `DRY_RUN=1` runs the checks and prints the notes without touching git or GitHub. |

All three scripts are safe to read before you run them. None of them commit
secrets or `.env` files.

## Contributing

Read [`CONTRIBUTING.md`](CONTRIBUTING.md) first. The short version:

- Claim an issue by commenting on it. Issues are grouped under labels such as
  `frontend`, `wallet`, `transactions`, `testing`, `docs`, `infra`, and
  `good first issue`.
- Run `npm run typecheck` and `npm run build` before you open a PR.
- Follow the wallet and network UX rules: all writes through
  `src/lib/client.ts` and `@orinex-soroban/client`, all signing through
  `src/lib/wallet.ts`, no mocks, no `localhost` fallbacks, and explicit states
  for every action.
- Use conventional commits (`type(scope): description`), one logical unit per
  commit, and stage only the files for that commit.

## Security

The contracts are **unaudited**. Report vulnerabilities privately through
[`SECURITY.md`](SECURITY.md) — not in a public issue. That document also covers
the XSS, RPC endpoint, relay, and wallet trust boundaries.

## Maintainers

| Name | Handle | Contact |
| :--- | :--- | :--- |
| Orinex | [@Deyanju23](https://github.com/Deyanju23) | [Issues & requests](https://github.com/Orinex-Soroban/orinex-console/issues) |

## License

MIT — see [`LICENSE`](LICENSE).

## Contributors

<a href="https://github.com/Orinex-Soroban/orinex-console/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=Orinex-Soroban/orinex-console" alt="Contributors" />
</a>
