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

  local existing title_escaped
  # Match the whole title so search syntax such as "(" or ":" cannot cause a
  # duplicate or a false skip.
  title_escaped="${title//\\/\\\\}"
  title_escaped="${title_escaped//\"/\\\"}"
  existing="$(gh issue list --repo "$REPO" --state all --limit 500 \
    --json number,title \
    --jq "map(select(.title == \"${title_escaped}\")) | first | .number // empty")"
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
ensure_label "accessibility" "008672" "Keyboard, screen reader, and visual accessibility"
ensure_label "security" "B60205" "Trust boundaries, CSP, and secret-handling checks"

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

create_issue "feat(status): add a refresh control for the loaded deal" "frontend,good first issue" "$(cat <<'BODY'
## Summary
After a deal loads, the deal inspector has no way to refresh it without looking
up the same ID again. `useContractData` already exposes `reloadDeal`, and the
hook keeps the current deal visible while refreshing. Add an explicit refresh
control so users can re-check status after another party acts.

## Acceptance Criteria
- [ ] When a deal is loaded, `ContractStatus` shows a "Refresh deal" button that
      calls `reloadDeal`
- [ ] The current deal stays visible with a "Refreshing deal #N..." status while
      the request runs, and the button is disabled while busy
- [ ] A successful refresh replaces the details with fresh RPC data; a failure
      shows a readable error and keeps the last known details visible
- [ ] Refresh is disabled when no deal has been requested
- [ ] The control is keyboard accessible and has a clear accessible name

## Tech Stack
React 19, TypeScript strict, `src/hooks/useContractData.ts`,
`src/components/ContractStatus.tsx`
BODY
)"

create_issue "feat(admin): add admin fee controls to the console" "frontend,transactions" "$(cat <<'BODY'
## Summary
The `primary` contract exposes `set_fee_bps` and `set_fee_recipient`, and the
address in `config.admin` can call them. The console only reads config today.
Add admin controls so the admin can update the fee (0-1000 bps) and fee recipient
with the same simulate, sign, and confirm feedback as deal actions.

## Acceptance Criteria
- [ ] `src/lib/client.ts` exposes typed `setFeeBps(signer, feeBps)` and
      `setFeeRecipient(signer, address)` helpers built on the typed Orinex client
- [ ] A UI panel appears only when a wallet is connected and its address equals
      `config.admin`; other wallets see a short explanation, not disabled inputs
- [ ] `fee_bps` validates as an integer from 0 to 1000 and the recipient as a
      valid Stellar account address (`G...`)
- [ ] Both actions show simulating, signing, submitting, confirming, success with
      the transaction hash, and readable errors
- [ ] After confirmation the summary refreshes with the new config values
- [ ] A non-admin wallet cannot trigger the calls from the UI; a forced call
      shows a readable `Unauthorized` message
- [ ] Manual testnet check of an admin update is recorded in the PR

## Tech Stack
React 19, TypeScript strict, `@orinex-soroban/client`,
`src/lib/client.ts`, `src/components/ActionForm.tsx`
BODY
)"

create_issue "feat(ui): show the connected wallet role in a loaded deal" "frontend,wallet,good first issue" "$(cat <<'BODY'
## Summary
`ActionForm` decides available actions from the connected address and the deal's
payer, payee, and arbiter fields, but the deal view does not show which role the
connected wallet has. Add a clear role indicator in the deal details so users
understand why an action is or is not available.

## Acceptance Criteria
- [ ] Deal details or the action panel shows the connected wallet role as Payer,
      Payee, Arbiter, or Observer, using exact address equality
- [ ] The role updates when the wallet connects, disconnects, or switches account
- [ ] No role badge is shown when no wallet is connected
- [ ] Address comparison is exact and case-sensitive; no prefix or fuzzy matching
- [ ] The indicator is plain accessible text and does not expose data the page
      does not already show

## Tech Stack
React 19, TypeScript strict, `src/components/ContractStatus.tsx`,
`src/components/ActionForm.tsx`, `src/App.tsx`
BODY
)"

create_issue "feat(status): read token decimals and show human-readable deal amounts" "frontend,transactions" "$(cat <<'BODY'
## Summary
Deal amounts and the create form use base units, and the contract does not store
token decimals. `orinex-core` warns that decimals must be read from the token
contract and never hardcoded. Read the SEP-41 token metadata and show formatted
amounts while keeping exact base-unit input.

## Acceptance Criteria
- [ ] A read helper in `src/lib/client.ts` (or `src/lib/token.ts`, using
      `@stellar/stellar-sdk`) reads `decimals()` and `symbol()` from the token
      contract at `config.token` and caches the result per token address
- [ ] Deal details show the amount formatted with the token decimals and symbol,
      plus a way to see the exact base-unit value
- [ ] The create form still accepts exact base units and shows a readable preview
      using the read decimals and symbol
- [ ] If the token metadata read fails, the UI shows base units with a readable
      note; no decimals value is guessed or hardcoded
- [ ] Manual check against the testnet deployment shows the correct XLM SAC
      decimals and symbol

## Tech Stack
React 19, TypeScript strict, `@stellar/stellar-sdk` 17.5.0,
`src/lib/client.ts`, `src/components/ContractStatus.tsx`,
`src/components/ActionForm.tsx`
BODY
)"

create_issue "feat(a11y): harden keyboard and screen-reader feedback for actions" "frontend,accessibility,good first issue" "$(cat <<'BODY'
## Summary
The action and status views use labels, `role="status"`, and `role="alert"`, but
feedback is split across several notices and some errors are not tied to their
inputs. Improve keyboard and screen-reader support without changing the visual
flow.

## Acceptance Criteria
- [ ] Inputs in `ActionForm` and `ContractStatus` are associated with their error
      and hint text using `aria-describedby` and `aria-invalid`
- [ ] The actions card sets `aria-busy="true"` while a transaction is in flight
- [ ] Phase changes are announced once through a live region; remove duplicate
      announcements from nested status elements
- [ ] Focus stays on a usable control after an action finishes and moves to the
      first invalid field after a failed validation
- [ ] All interactive controls work with the keyboard only and keep a visible
      focus indicator at 200% zoom
- [ ] A manual screen-reader check (VoiceOver, NVDA, or similar) is recorded in
      the PR

## Tech Stack
React 19, TypeScript strict, `src/components/ActionForm.tsx`,
`src/components/ContractStatus.tsx`, `src/components/WalletConnect.tsx`
BODY
)"

create_issue "security(ui): add a build-time Content-Security-Policy for RPC and script origins" "security,infra" "$(cat <<'BODY'
## Summary
`SECURITY.md` names XSS and third-party scripts as trust-boundary risks, but the
app ships no Content-Security-Policy. Add a production CSP that allows only the
app origin, the configured Soroban RPC URL, and the optional relay URL.

## Acceptance Criteria
- [ ] A Vite `transformIndexHtml` hook (or equivalent build-only step) injects a
      CSP meta tag into the production `dist/index.html` and leaves the dev
      server unchanged
- [ ] `script-src 'self'`, `object-src 'none'`, `base-uri 'self'`, and
      `frame-ancestors 'none'` are set; no `'unsafe-eval'` is added
- [ ] `connect-src` allows only `'self'`, the validated
      `PUBLIC_SOROBAN_RPC_URL` origin, and the validated `PUBLIC_RELAY_URL`
      origin when it is set
- [ ] `style-src` accounts for the base styles in `index.html` without allowing
      script injection
- [ ] The production build loads and connects with Freighter on testnet; note
      any wallet-extension caveat in the PR
- [ ] `SECURITY.md` documents the policy and the deployment headers maintainers
      should send

## Tech Stack
Vite 8, TypeScript strict, `vite.config.ts`, `index.html`, `SECURITY.md`
BODY
)"

create_issue "fix(client): classify RPC and simulation failures as readable errors" "transactions" "$(cat <<'BODY'
## Summary
`toActionError` maps contract errors and wallet declines, but other failures
(unreachable RPC, HTTP 5xx, timeouts, malformed simulation responses, missing
signatures) pass raw SDK or fetch text to the UI. Users need a clear cause and
next step without losing useful detail.

## Acceptance Criteria
- [ ] Network failures (fetch rejected, offline) tell the user the RPC endpoint
      could not be reached and suggest checking the connection
- [ ] RPC HTTP errors and timeouts produce a readable message that names the
      endpoint without printing stack traces
- [ ] Non-contract simulation failures (for example archived entries or an invalid
      response) are distinguished from wallet rejections
- [ ] Known contract errors (codes 1-12) and wallet decline messages keep their
      current specific guidance
- [ ] No private key, signed XDR, or full request body appears in a user-facing
      error message
- [ ] Manual checks for an unreachable RPC URL and a declined wallet signature
      are recorded in the PR

## Tech Stack
TypeScript strict, `@orinex-soroban/client`, `@stellar/stellar-sdk` 17.5.0,
`src/lib/client.ts`
BODY
)"

create_issue "docs(guides): add payer, payee, and arbiter walkthroughs" "docs,good first issue" "$(cat <<'BODY'
## Summary
The README lists the actions, but a new user has no step-by-step walkthrough for
the escrow lifecycle. Add short guides for each role that match the actual UI
labels and contract rules.

## Acceptance Criteria
- [ ] Add docs under `docs/` covering payer, payee, and arbiter flows: connect
      wallet, check network, create, fund, release, refund, raise and resolve a
      dispute, and reclaim after the deadline
- [ ] Steps match the current UI text and contract constraints (deadline before
      funding, base-unit amounts, role requirements, no fee on refund)
- [ ] Explain what each role sees and which actions are unavailable to other roles
- [ ] Explain how to check a transaction hash on Stellar Expert and where the
      testnet contract IDs come from
- [ ] Examples use real testnet data only; no mock hashes or fake balances
- [ ] Link the guides from `README.md`

## Tech Stack
Markdown, `orinex-core` contract reference, current console UI
BODY
)"

create_issue "chore(repo): add issue and pull request templates" "infra,good first issue" "$(cat <<'BODY'
## Summary
Contributors currently open issues and pull requests with no template. Add
structured templates that collect wallet, network, and verification details, and
point security reports to the private channel.

## Acceptance Criteria
- [ ] Add `.github/ISSUE_TEMPLATE/bug_report.yml` with wallet, network, contract
      ID, browser, steps, expected and actual result, and a warning not to paste
      secrets
- [ ] Add `.github/ISSUE_TEMPLATE/feature_request.yml` covering the problem,
      proposed flow, affected role (payer, payee, arbiter, admin), and acceptance
      criteria
- [ ] Both templates tell reporters to use `SECURITY.md` instead for
      vulnerabilities
- [ ] Add `.github/PULL_REQUEST_TEMPLATE.md` with summary, issue reference,
      checks run (`npm run typecheck`, `npm run build`), and manual wallet/network
      test notes
- [ ] YAML templates are valid and render in GitHub's issue picker
- [ ] No application code changes

## Tech Stack
GitHub issue forms (YAML), Markdown
BODY
)"

create_issue "test(unit): add Vitest and cover env validation and error mapping" "testing,infra,good first issue" "$(cat <<'BODY'
## Summary
There is no test runner in orinex-console. Add Vitest and cover the pure logic
that guards funds and configuration: `loadEnv`, `toActionError` and
`actionErrorMessage`, and the amount and deadline validation currently inline in
`ActionForm`.

## Acceptance Criteria
- [ ] Add Vitest as a pinned devDependency, a `test` script, and a config that can
      run in Node where possible
- [ ] Environment tests cover: all values valid; each missing required value; bad
      network; passphrase mismatch; invalid contract ID; invalid optional relay
      URL; no localhost fallback
- [ ] Error mapping tests cover at least `Unauthorized`, `InvalidStatus`,
      `DealExpired`, `DealNotExpired`, and `InvalidParty`, plus a declined-wallet
      message, and assert no raw error object leaks into the message
- [ ] Amount and deadline validation moves to testable helpers in `src/lib/` and
      has boundary tests (zero, negative, non-integer, past deadline, oversized)
- [ ] Add a Test step to `.github/workflows/ci.yml`; if the job display name
      changes, update `REQUIRED_CHECK` in `scripts/set-metadata.sh` and
      `CONTRIBUTING.md`
- [ ] `npm test`, `npm run typecheck`, and `npm run build` pass on a clean checkout

## Tech Stack
Vitest, TypeScript 7.1.2, Node 22.12+, `src/lib/env.ts`, `src/lib/client.ts`
BODY
)"

create_issue "feat(status): deep-link the selected deal with a URL query parameter" "frontend,good first issue" "$(cat <<'BODY'
## Summary
A loaded deal is lost on page refresh and cannot be shared. Sync the selected
deal ID with a `?deal=<id>` query parameter so links open the same deal directly,
while keeping malformed values safe.

## Acceptance Criteria
- [ ] On first load, a valid positive integer `deal` query parameter loads that
      deal through `loadDeal`
- [ ] Looking up a deal updates the URL with `history.replaceState` (or router
      equivalent); browser back and forward do not break other state
- [ ] Invalid values (non-numeric, zero, too large) are ignored with a readable
      inline message and no RPC call
- [ ] Other query parameters are preserved; no secrets or addresses are written
      to the URL
- [ ] A direct link to a missing deal shows the existing `DealNotFound` guidance
- [ ] Manual reload and copy-link checks are recorded in the PR

## Tech Stack
React 19, TypeScript strict, `src/components/ContractStatus.tsx`,
`src/hooks/useContractData.ts`, `src/App.tsx`
BODY
)"

create_issue "feat(actions): clarify deadline timezone and range in create deal" "frontend,good first issue" "$(cat <<'BODY'
## Summary
The create form uses `<input type="datetime-local">` and parses it with
`new Date()`, but the UI does not say which timezone is used, and very large
dates can produce invalid Unix timestamps. Show the local timezone and a readable
UTC and Unix-seconds preview, and bound the input to a valid future range.

## Acceptance Criteria
- [ ] The deadline field states that the value uses the browser's local timezone
      and shows the resulting UTC time and Unix seconds before submit
- [ ] The minimum accepted deadline is the current time; past or empty values show
      a clear inline error
- [ ] The maximum is bounded so the value fits the contract's `u64` seconds field;
      out-of-range values are rejected before any simulation
- [ ] Validation lives in a pure helper covered by tests (or the Vitest issue)
      and is reused by the submit handler
- [ ] No amount or deadline value is guessed or silently clamped
- [ ] Manual check covers a normal future deadline and a past deadline error

## Tech Stack
React 19, TypeScript strict, `src/components/ActionForm.tsx`, `src/lib/`
BODY
)"

echo
echo "Done. Created or skipped issues for ${REPO}."
