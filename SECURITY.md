# Security policy

## Audit status

**The Orinex escrow contracts are unaudited, and so is this console.** The
contracts in [`orinex-core`](https://github.com/Orinex-Soroban/orinex-core) have
unit tests and a Stellar testnet deployment, and nothing more. Do not use this
console with real funds on mainnet before an independent audit of the contracts
and this frontend.

`orinex-console` never holds private keys or funds. It builds transactions with
`@orinex-soroban/client`, asks the user's Freighter wallet to sign them, and
submits them to the Soroban RPC endpoint configured for the build.

## Reporting a vulnerability

Do not open a public issue, PR, or discussion for a security problem.

Use GitHub's private reporting: **Security → Advisories → Report a
vulnerability** on this repository
(`https://github.com/Orinex-Soroban/orinex-console/security/advisories/new`).
That channel is private to the maintainers and gives us a place to coordinate a
fix and a disclosure timeline with you.

Include, as far as you can:

- The affected file, component, or commit hash, and a proof-of-concept input.
- The impact: transaction manipulation, signature phishing, wrong recipient or
  amount shown, secret leakage, XSS, or a misleading success/error state.
- Reproduction steps (wallet mode, network, contract ID, and browser version).
- Whether the issue is already public anywhere.

## Trust boundaries

### Wallet and signing

- Private keys and recovery phrases must stay in Freighter. The console must
  never ask for a secret key, seed phrase, or wallet password.
- Every signature request goes through `src/lib/wallet.ts`. UI components must
  not call `signTransaction` or `signAuthEntry` directly.
- Before connecting and before signing, the wallet's network passphrase must
  match the validated `PUBLIC_NETWORK_PASSPHRASE`. A mismatch is an error, never
  a silent switch to another network.
- The wallet shows the transaction it signs. The console must not send a
  different transaction than the action the user chose, must simulate before
  asking for a signature, and must show the resulting transaction hash only
  after the network confirms it.

### RPC endpoint and relay trust

- `PUBLIC_SOROBAN_RPC_URL` is selected at build time and is **not trusted
  blindly**. A malicious or faulty RPC node can hide deals, report stale state,
  or censor submissions. It cannot forge a signature, but it can make the UI
  show something different from the ledger.
- Read results are never treated as proof of payment. Users must verify
  transaction hashes and deal state on a block explorer before relying on them.
- Use an `https://` RPC URL for anything other than local development. A missing
  RPC URL must fail startup with a clear error. Production builds never fall
  back to `localhost` or any public default endpoint.
- `PUBLIC_RELAY_URL` points at the optional `orinex-relay` indexer. Indexed
  data is a convenience copy of on-chain state, not the source of truth. Relay
  responses must be treated as untrusted input, validated, and never allowed to
  block or replace direct RPC reads for signing decisions.

### XSS and untrusted data

- Every value decoded from the chain (addresses, deal fields, fee values, token
  names) and every error message from a wallet, RPC node, or relay is untrusted
  text. React escapes it by default. Do not use `dangerouslySetInnerHTML`,
  `innerHTML`, `eval`, or URL injection with on-chain values.
- Do not render on-chain strings as links unless the target URL is constructed
  from a validated hash or address on a known explorer domain.
- Do not load third-party scripts or analytics into the console without a
  security review. A dependency that can run script in this origin can change
  what the user signs.
- External links opened from the console must use `rel="noopener noreferrer"`.

### Build and environment

- Every `PUBLIC_*` and `VITE_*` value is compiled into the browser bundle and is
  public. Never put secrets, API keys with write access, or admin seeds in these
  variables.
- `PUBLIC_*` environment values are validated at startup in `src/lib/env.ts`.
  Invalid configuration shows an error screen and does not fall back to another
  network or endpoint.

### Dependencies

Dependencies are pinned in `package.json` and `package-lock.json`. The typed
client `@orinex-soroban/client` is pinned to a commit archive of
`Orinex-Soroban/orinex-client`. Report a vulnerable dependency with the
affected version and a minimal reproduction; do not open a public issue with an
exploit chain.

## Scope

In scope:

- `src/lib/wallet.ts` — wallet connection, network checks, signing callbacks.
- `src/lib/client.ts` — contract calls, simulation, signing, submission, error
  mapping, and transaction hash handling.
- `src/lib/env.ts` — validation and handling of public environment values.
- `src/components/**`, `src/App.tsx`, `src/main.tsx`, `index.html` — rendering
  of untrusted on-chain data, transaction confirmation UI, and state display.
- `scripts/**` — release and repository scripts that could publish a wrong
  artifact, wrong contract ID, or leak a secret.
- The deployed testnet contract recorded in `orinex-core` and consumed here.

Out of scope:

- Vulnerabilities in the Soroban contracts themselves. Report them to
  [`orinex-core`](https://github.com/Orinex-Soroban/orinex-core/security/advisories/new)
  and follow its `SECURITY.md`.
- Stellar network availability, RPC provider outages, and Freighter extension
  vulnerabilities (report those to the wallet vendor).
- Issues that require the user's secret key or a compromised browser extension.
- Dependency vulnerabilities already fixed in a newer pinned release (report
  the version, not an exploit chain).

## What we consider a real finding

- A way to make the console ask the user to sign a transaction that differs
  from the action shown (wrong contract, function, recipient, amount, or network).
- A way to display a fake success state or a fake transaction hash.
- A path that sends the user's address or signed payload to an unintended host.
- XSS or script injection through on-chain data, wallet error text, or relay
  data.
- A production build that silently uses `localhost` or another unintended RPC
  or contract ID when a required env variable is missing or invalid.
- A release script that tags or publishes a build with the wrong contract ID,
  or leaks secrets into the release body.
- A weak default that lets a wrong-network wallet sign without a clear error.

## Response

We aim to acknowledge a report within 72 hours, confirm or dispute the finding
with reasoning, and ship a fix before any public disclosure. Credit is given in
the advisory unless you ask otherwise.
