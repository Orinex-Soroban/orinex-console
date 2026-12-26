# orinex-console

Web interface for wallet connection, Soroban transaction signing, and contract state inspection for Orinex.

![CI](https://github.com/orinex-soroban/orinex-console/actions/workflows/ci.yml/badge.svg)
![License](https://img.shields.io/badge/license-MIT-blue.svg)

## Overview

`orinex-console` is the frontend application for Orinex. It connects user wallets, builds and submits transactions via `@orinex-soroban/client`, and optionally reads indexed history from `orinex-relay`.

## Prerequisites

- Node.js 20+
- A Stellar-compatible browser wallet (e.g., Freighter) configured for the target network

## Quick Start

```bash
npm install
cp .env.example .env.local
# Edit .env.local with your RPC URL, network passphrase, and contract ID
npm run dev
```

## Environment Variables

| Variable | Required | Description |
| :--- | :--- | :--- |
| `PUBLIC_STELLAR_NETWORK` | Yes | `testnet` or `mainnet` |
| `PUBLIC_SOROBAN_RPC_URL` | Yes | Soroban RPC endpoint |
| `PUBLIC_NETWORK_PASSPHRASE` | Yes | Stellar network passphrase |
| `PUBLIC_CONTRACT_ID` | Yes | Deployed `orinex-core` contract ID (`C...`) |
| `PUBLIC_RELAY_URL` | No | Optional `orinex-relay` API URL |

## Repository Structure

- `src/lib/` — Environment validation, SDK client setup, and wallet adapter
- `src/hooks/` — React hooks for reading contract state
- `src/components/` — Wallet connect, status views, and transaction forms
- `.github/workflows/` — Lint, typecheck, and build CI

## Contributing

See `CONTRIBUTING.md` for setup steps, commit style, and PR review guidelines.

## Maintainers

| Name | Handle | Contact |
| :--- | :--- | :--- |
| Maintainer | `@handle` | Telegram / Email |

## License

MIT
