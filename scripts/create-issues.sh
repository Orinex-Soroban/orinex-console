#!/usr/bin/env bash
# Creates the planned issue backlog and labels for orinex-console in one run.
#
# Usage:
#   scripts/create-issues.sh            # create labels + issues
#   DRY_RUN=1 scripts/create-issues.sh  # show what would be created
#   REPO=owner/name scripts/create-issues.sh
#
# Safe to re-run: an issue whose title already exists (open or closed) is
# skipped. Requires an authenticated gh session with issue write access.
set -euo pipefail

REPO="${REPO:-Orinex-Soroban/orinex-console}"
DRY_RUN="${DRY_RUN:-0}"

if [ "$DRY_RUN" != "1" ]; then
  if ! command -v gh >/dev/null 2>&1; then
    echo "error: gh CLI not found" >&2
    exit 1
  fi
  if ! gh auth status >/dev/null 2>&1; then
    echo "error: gh is not authenticated (run: gh auth login)" >&2
    exit 1
  fi
fi

echo "repo: ${REPO}"
if [ "$DRY_RUN" = "1" ]; then
  echo "(dry run: nothing will be created)"
fi

ensure_label() {
  local name="$1" color="$2" description="$3"
  if [ "$DRY_RUN" = "1" ]; then
    echo "label: ${name}"
    return
  fi
  gh label create "$name" --repo "$REPO" --color "$color" --description "$description" --force >/dev/null
}

create_issue() {
  local title="$1" labels="$2" body="$3"
  if [ "$DRY_RUN" = "1" ]; then
    echo "would create: ${title}  [${labels}]"
    return
  fi

  local existing
  existing="$(gh issue list --repo "$REPO" --state all --search "${title} in:title" \
    --json number --jq 'map(.number) | first // empty')"
  if [ -n "$existing" ]; then
    echo "skip  #${existing} ${title}"
    return
  fi

  local url number
  url="$(gh issue create --repo "$REPO" --title "$title" --body "$body" --label "$labels")"
  number="${url##*/}"
  echo "create #${number} ${title}"
}

# ------------------------------------------------------------------ labels ---

ensure_label "frontend" "1D76DB" "React UI, state, and accessibility work"
ensure_label "wallet" "5319E7" "Wallet connection, signing, and network guards"
ensure_label "transactions" "0E8A16" "Transaction simulation, submission, and feedback"
ensure_label "testing" "FBCA04" "Unit, integration, and end-to-end tests"
ensure_label "docs" "0075CA" "Documentation and contributor guides"
ensure_label "infra" "D4C5F9" "CI, scripts, release, and repository tooling"
ensure_label "good first issue" "7057FF" "Scoped, low-context work suitable for a new contributor"

# ------------------------------------------------------------------ wallet ---

create_issue "feat(wallet): surface full Freighter error states in connect and action flows" "frontend,wallet" "$(cat <<'BODY'
## Summary
`src/lib/wallet.ts` maps some Freighter failures, but the coverage is partial:
extension missing, locked wallet, declined connection, declined signature,
wrong network, malformed or empty signed payloads, and unexpected API errors
are not all distinguished. Users need a clear next step for each case and a
retry path in `WalletConnect.tsx` and `ActionForm.tsx`.

## Acceptance Criteria
- [ ] `src/lib/wallet.ts` returns a readable `WalletError` for: Freighter
      missing, locked or unavailable, connection declined, signature declined,
      wrong network, malformed or empty response, and unknown API errors
- [ ] A declined signature says clearly that no funds moved
- [ ] A wrong-network error names the configured `PUBLIC_STELLAR_NETWORK` and
      tells the user to switch Freighter; it never switches networks silently
- [ ] `WalletConnect` clears stale errors on a new attempt and shows a clear
      retry path
- [ ] `ActionForm` shows wallet errors in the same error region as contract
      errors and re-enables buttons afterwards
- [ ] No raw Freighter error object or stack trace is shown to the user
- [ ] Manual testnet check covers decline at connect, decline at sign, locked
      extension, and wrong network; paste the results in the PR

## Tech Stack
React 19, TypeScript strict, `@stellar/freighter-api` 6.0.2,
`src/lib/wallet.ts`, `src/components/WalletConnect.tsx`,
`src/components/ActionForm.tsx`
BODY
)"

create_issue "feat(wallet): guard network and account changes after connect" "frontend,wallet" "$(cat <<'BODY'
## Summary
`connectWallet` checks the Freighter network passphrase, but a user can switch
network or account in Freighter after connecting. Today the console notices only
when the next signature is requested. Watch for changes, re-check before each
action, and make a mismatch impossible to miss.

## Acceptance Criteria
- [ ] After connect, the console detects Freighter account or network changes
      (for example `WatchWalletChanges`, or a re-check on window focus before
      each action)
- [ ] When the passphrase no longer matches `PUBLIC_NETWORK_PASSPHRASE`, show a
      persistent error banner and disable all write actions until Freighter is
      back on the configured network
- [ ] Network mismatch on connect and on signing both produce readable errors
      and never switch networks silently
- [ ] If the active account changes, either update the connected address and
      clear pending action feedback, or disconnect cleanly
- [ ] Loaded deals, form drafts, and action targets are not silently retargeted
      to a different account
- [ ] Manual check with Freighter network switching and account switching is
      recorded in the PR

## Tech Stack
React 19, TypeScript strict, `@stellar/freighter-api` 6.0.2,
`src/lib/wallet.ts`, `src/components/WalletConnect.tsx`, `src/App.tsx`
BODY
)"

# ------------------------------------------------------------ transactions ---

create_issue "feat(tx): link confirmed transaction hashes to Stellar Expert" "frontend,transactions,good first issue" "$(cat <<'BODY'
## Summary
After an action confirms, `ActionForm` shows the transaction hash as plain
text. Add an explorer link built from the validated network so users can check
the transaction themselves, while keeping the full hash visible as text.

## Acceptance Criteria
- [ ] A helper maps `env.network` correctly:
      `testnet` to `https://stellar.expert/explorer/testnet/tx/<hash>` and
      `mainnet` to `https://stellar.expert/explorer/public/tx/<hash>`
- [ ] The helper validates the hash before building the URL and lives in
      `src/lib/` rather than in a component
- [ ] The success notice includes the explorer link with `target="_blank"` and
      `rel="noopener noreferrer"`
- [ ] The full hash stays visible as selectable text, not only inside the link
- [ ] No explorer link is shown for failed, rejected, or unconfirmed actions
- [ ] Manual testnet check confirms the link opens the correct transaction in
      Stellar Expert; record it in the PR

## Tech Stack
React 19, TypeScript strict, `src/components/ActionForm.tsx`,
`src/lib/client.ts`
BODY
)"

create_issue "feat(relay): show indexed deal history when PUBLIC_RELAY_URL is set" "frontend,transactions" "$(cat <<'BODY'
## Summary
`PUBLIC_RELAY_URL` is validated in `src/lib/env.ts` and documented in the
README, but the console does not read from `orinex-relay` yet. Add an optional
read-only view with indexed deal history while keeping Soroban RPC as the
source of truth for state, action gating, and signing.

## Acceptance Criteria
- [ ] Confirm the `orinex-relay` endpoint and response shape in this issue
      before writing code
- [ ] When `PUBLIC_RELAY_URL` is unset, behaviour is unchanged and the console
      makes no relay request
- [ ] When set, a read helper in `src/lib/` fetches indexed history and exposes
      loading, empty, and readable error states
- [ ] Relay data is clearly labelled as indexed history and shown separately
      from direct RPC reads
- [ ] Relay data never replaces RPC deal state for action gating or signing
- [ ] Responses are treated as untrusted: validate shapes, build links only
      from validated values, and do not use `dangerouslySetInnerHTML`
- [ ] Manual check against a local or testnet `orinex-relay` instance is
      recorded in the PR

## Tech Stack
React 19, TypeScript strict, `orinex-relay` HTTP API,
`src/lib/env.ts`, `PUBLIC_RELAY_URL`
BODY
)"

# ----------------------------------------------------------------- testing ---

create_issue "test(e2e): add opt-in testnet lifecycle checks for the console" "testing,infra" "$(cat <<'BODY'
## Summary
The console has no automated tests yet. The highest-risk paths are live Soroban
flows: create, fund, release, payee refund, dispute resolution, and deadline
reclaim. Add an opt-in end-to-end check that runs on testnet and never touches
mainnet.

## Acceptance Criteria
- [ ] A script (for example `scripts/e2e-testnet.sh`) or test suite runs only
      when explicitly enabled (for example `E2E_TESTNET=1`) and refuses to run
      for `mainnet`
- [ ] Uses a testnet-only identity and a dedicated contract from env; no secret
      keys are committed, printed, or written to logs
- [ ] Exercises create -> fund -> release, plus at least one of dispute
      resolution or `refund_expired`, asserting final status and balances
- [ ] Never retries blindly after `InvalidStatus`; reloads deal state instead
- [ ] Exits non-zero on failure with a readable message and prints the
      transaction hash of each step
- [ ] README and CONTRIBUTING explain how maintainers run it; it is not part of
      the default CI job

## Tech Stack
bash or Node 22.12+, `@orinex-soroban/client`, `@stellar/stellar-sdk` 17.5.0,
Stellar testnet
BODY
)"

# ------------------------------------------------------------------- infra ---

create_issue "chore(lint): add ESLint flat config and a lint script" "infra,good first issue" "$(cat <<'BODY'
## Summary
There is no ESLint configuration or `lint` script in this repository; CI and
CONTRIBUTING currently cover typecheck and build only. Add an ESLint flat
config for React and TypeScript so common mistakes are caught in CI.

## Acceptance Criteria
- [ ] Add a flat config (`eslint.config.js` or `.mjs`) for TypeScript and the
      React hooks rules, using pinned devDependencies
- [ ] Add a `lint` script to `package.json` and update `package-lock.json`
- [ ] Add a Lint step to `.github/workflows/ci.yml` in the existing `verify`
      job; keep the job's displayed name accurate and update
      `scripts/set-metadata.sh` if the required check name changes
- [ ] `npm run lint`, `npm run typecheck`, and `npm run build` pass on a clean
      checkout
- [ ] Update the Lint section in `CONTRIBUTING.md` and the commands/CI sections
      in `README.md`

## Tech Stack
ESLint 9 flat config, TypeScript 7.1.2, React 19.3.1, GitHub Actions
BODY
)"

echo
echo "Done. Created or skipped issues for ${REPO}."
