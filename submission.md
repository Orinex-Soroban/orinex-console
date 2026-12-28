# Drips Wave submission — Orinex

Checked on **2026-12-28** against the official Drips docs, the current
Drips Wave app source, and the four `Orinex-Soroban` GitHub repositories.
Ready-to-paste answers for the repository application form are in
[Application form answers](#application-form-answers).

## Sources checked

- [Participating in a Wave (maintainers)](https://docs.drips.network/wave/maintainers/participating-in-a-wave)
- [Repo application limits](https://docs.drips.network/wave/maintainers/repo-application-limits)
- [Drips Wave terms and rules](https://docs.drips.network/wave/terms-and-rules)
- [Stellar Wave program page](https://www.drips.network/wave/stellar)
- [Wave 6 changelog](https://www.drips.network/blog/posts/wave-6-changelog)
- Drips Wave app application form source:
  [`apply-to-wave-program/[waveProgramId]/form/+page.svelte`](https://github.com/drips-network/app/blob/main/src/routes/(pages)/wave/(flows)/maintainer-onboarding/apply-to-wave-program/%5BwaveProgramId%5D/form/+page.svelte)
- GitHub repo data for all four repos (license, fork status, description,
  open issues, labels, and issue acceptance criteria), checked with `gh` on
  2026-12-28.

## What the form asks

The repo application flow in the Drips Wave app has these steps:

1. **Application limits** (shown when the program sets limits). No answer
   needed. As of Wave 6, the Stellar Wave limit is 5 repo applications per Wave
   cycle, per user and per org. Rejected applications still use a slot.
2. **Pick repos to apply.** Choose the repositories. The app asks you to apply
   related repos (backend, frontend, contracts for the same product) together.
3. **Application form.** KYC identity verification must be complete before you
   can submit. The questions are:
   - Previous participation (multi-select, optional)
   - Planned issues (required, 1–5,000 characters)
   - Repo relationship (required only if you select more than one repo, 1–5,000 characters)
   - Upstream relationship (required only if a selected repo is a fork, 1–5,000 characters)
   - Fork justification (required only if a selected repo is a fork, 1–5,000 characters)
   - Supporting links (optional, up to 10 URLs)

## Repo selection

Select all **four** related repositories together: `orinex-core`,
`orinex-client`, `orinex-console`, and `orinex-relay`. The app advises applying
related repos (backend, frontend, contracts for the same product) together.
Orinex is one escrow stack.

| Repo | Public | Fork | License | Open issues | Select? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `orinex-console` | Yes | No | MIT | 18 (10 `good first issue`) | Yes |
| `orinex-core` | Yes | No | MIT | 12 (3 `good first issue`) | Yes |
| `orinex-client` | Yes | No | MIT | 15 (2 `good first issue`) | Yes |
| `orinex-relay` | Yes | No | MIT | 15 (1 `good first issue`) | Yes |

Total: 60 open issues across the four repos, 16 marked `good first issue`.
All 60 issues have acceptance criteria in the description.

Before you submit:

- [x] `orinex-relay` has a MIT license file.
- [x] Scoped issues are open in `orinex-client` (15) and `orinex-relay` (15),
      with acceptance criteria and labels.
- [x] The "Planned issues" answer below lists the real issue numbers and
      counts for all four repos.

Because you select more than one repo, the **Repo relationship** question is
required. The fork questions are not shown because none of the four repos is a
fork.

## Requirements checklist

- [x] Public, active GitHub repositories under the `Orinex-Soroban` organization (all four, none is a fork).
- [x] Open source license for all four repos: `orinex-core`, `orinex-client`, `orinex-console`, and `orinex-relay` (MIT).
- [x] Scoped open issues ready for `orinex-console` (18), `orinex-core` (12), `orinex-client` (15), and `orinex-relay` (15).
- [x] Live demo of the console: <https://orinex-console.vercel.app> (checked: HTTP 200).
- [x] Testnet contract deployed: `CA43UELWFPN2YF2H77XIVCWR7KMBG66VHMKOOHO2YMD4Q5ODDGDRABZV`.
- [ ] Install the Drips Wave GitHub App on the `Orinex-Soroban` organization.
- [ ] Complete KYC identity verification in the Drips Wave app.
- [ ] Apply the repos to the **Stellar Wave** program and wait for organizer approval.

Timing: the Stellar Wave runs monthly, about 7 days per Wave. Wave 12 ran
Dec 16–23, 2026. The program page showed no active or upcoming Wave on
2026-12-26. Check the app or the [Drips Wave newsletter](https://www.drips.network/wave/newsletter)
for the next cycle.

After approval, add issues to the Wave in **Maintainers → Issues** and set
each issue's complexity. Complexity set on GitHub defaults to Trivial.

| Complexity | Points | Best for |
| :--- | :--- | :--- |
| Trivial | 100 | Typos, small fixes, minor copy changes |
| Medium | 150 | Standard features, involved bug fixes |
| High | 200 | Complex features, refactors, new integrations |

## How to apply

1. Sign in at <https://www.drips.network/wave> with the GitHub account that
   administers the `Orinex-Soroban` organization.
2. Complete KYC under **Settings → Profile** (or the **Verify identity** prompt
   in the form).
3. Go to **Maintainers → Orgs and Repos** and install the Drips Wave GitHub
   App on `Orinex-Soroban`. Give it access to the public repositories you plan
   to apply.
4. Sync the repos, then apply `orinex-core`, `orinex-client`, `orinex-console`,
   and `orinex-relay` to the **Stellar Wave** program.
5. Paste the answers below into the application form, add the supporting
   links, and submit. The licenses and issues for all four repos are in place.
6. Wait for the email or in-app approval notice. Status also shows on the
   **Orgs and Repos** dashboard.

If a repo is rejected, it cannot be re-applied. Appeal from **Maintainers →
Orgs and Repos → Appeal** in the app. The first appeal is allowed two weeks
after rejection, each repo can be appealed at most three times, and appeals
need substantive changes.

## Application form answers

### 1. Previous participation

Question: "Have you previously participated in any of the following programs?
Select all that apply."

Options: A previous Drips Wave; OnlyDust Stellar Missions; Stellar Community
Fund; A Stellar Hackathon; Another Stellar ecosystem program.

Answer: select only the programs the applicant has really taken part in. If
none apply, leave all options unchecked. The form says inaccurate information
may lead to rejection, so do not guess.

### 2. Planned issues (required, max 5,000 characters)

This answer is 4,769 characters. Check the character count again if you edit it
(limit 5,000).

```text
Orinex is an escrow platform for Stellar. We will post scoped issues across four related repos: orinex-core (Soroban escrow contracts), orinex-client (typed TypeScript client), orinex-console (web console), and orinex-relay (off-chain event indexer). All four repos are public and open source. We have 60 open issues ready across the four repos (16 marked "good first issue"). Each issue has clear acceptance criteria in the description.

orinex-console (18 open issues): React + TypeScript + Vite web console
- Wallet flows: show full Freighter error states in connect and action flows (#1); guard against network or account changes after connect (#2); show the connected wallet's role in a loaded deal (#9).
- Transaction and deal features: link confirmed transaction hashes to Stellar Expert (#3); show indexed deal history from orinex-relay when PUBLIC_RELAY_URL is set (#4); add a refresh control for the loaded deal (#7); read token decimals and show readable amounts (#10); add admin fee controls (#8); clarify deadline timezone and range when creating a deal (#18); deep-link the selected deal with a URL query parameter (#17).
- Client and network errors: classify RPC and simulation failures as readable errors (#13).
- Accessibility and security: harden keyboard and screen-reader feedback for actions (#11); add a build-time Content-Security-Policy for RPC and script origins (#12).
- Testing and tooling: add opt-in testnet lifecycle checks (#5); add Vitest unit tests for env validation and error mapping (#16); add ESLint flat config and a lint script (#6); add issue and pull request templates (#15).
- Documentation: add payer, payee, and arbiter walkthrough guides (#14).

orinex-core (12 open issues): Rust + Wasm Soroban escrow contracts
- Contract features: add an admin transfer entrypoint (#1); add per-party deal listing for clients (#3); extract a shared payout path from release and dispute resolution (#2).
- Contract tests: fuzz fee arithmetic across the i128 range (#6); add fee property tests for dispute resolution (#5); cover TTL extension on every read and write path (#4).
- Deployment and scripts: verify that the on-chain wasm hash matches the local artifact (#7); smoke-test dispute and expiry flows against testnet (#8).
- CI and docs: cache the stellar-cli download in the wasm job (#9); add issue and PR templates (#10); publish the GitBook site and link it from the README (#11); add a mainnet readiness checklist (#12).

orinex-client (15 open issues): typed TypeScript client and contract bindings
- Bindings and networks: sync primary contract bindings with orinex-core (#1); validate network configuration manifests (#2); support additional orinex-core network deployment manifests (#10).
- Client and errors: validate write inputs before Soroban RPC simulation (#5); add dry-run simulation methods for write calls (#6); add token amount formatting and parsing helpers (#7); classify transient Soroban RPC errors for retries (#8); add typed contract event decoding helpers for orinex-relay (#9); add a bounded deal range read helper (#11).
- Tests and CI: add unit tests for uncovered write and error paths (#3); add test coverage reporting and thresholds (#4); add Dependabot and high-severity npm audit checks (#14); add an npm publish workflow with provenance for tagged releases (#13).
- Documentation: add runnable Soroban RPC read and write examples (#12); generate a typed API reference with TypeDoc (#15).

orinex-relay (15 open issues): off-chain Soroban RPC event poller and indexer
- Cursor and retries: recover the RPC cursor after gaps, retention loss, and invalid cursors (#1); harden bounded backoff and retry for Soroban RPC getEvents (#2); classify non-retryable Soroban RPC errors and fail fast with guidance (#3); fail fast when START_LEDGER predates the Soroban RPC retention window (#4).
- State and storage: add state schema migrations for versioned relay state (#5); deep-validate relay state records when loading relay-state.json (#6); add a single-writer lock for the state file (#7); bound processedEvents and rejectedEvents growth with safe compaction (#8); add backup and restore tooling for the relay state file (#9).
- Tests: expand idempotency and Soroban event decoding test coverage (#10); add startup config validation tests for loadConfig (#11).
- Operations and docs: redact secrets, RPC credentials, and URL userinfo in structured logs (#12); add an optional health and readiness endpoint with cursor lag status (#13); add a container image and stateful deployment example (#14); add lint and format checks to CI and keep branch protection docs in sync (#15).

Work types include bug fixes, new features, tests, CI and scripts, security, accessibility, documentation, and repo templates.
```

### 3. Repo relationship (only if you select more than one repo)

Question: "You selected multiple repos. Please describe how they are related to
each other."

```text
All four selected repos are parts of one product: Orinex, an escrow application for Stellar built on Soroban. orinex-core holds the Rust Soroban escrow contracts (the primary contract is deployed on testnet at CA43UELWFPN2YF2H77XIVCWR7KMBG66VHMKOOHO2YMD4Q5ODDGDRABZV), plus tests, Wasm build scripts, and network deployment manifests. orinex-client is the typed TypeScript client @orinex-soroban/client with generated contract bindings and network configs; the console and other integrators use it to read and write the contract. orinex-console is the public web interface: it reads protocol config, deal count, and deals from Soroban RPC and sends wallet-signed actions (create, fund, release, refund, raise dispute, resolve dispute, refund expired) through orinex-client. orinex-relay is the optional off-chain worker: it polls Soroban RPC getEvents for the same contract, decodes typed events with orinex-client, resumes from a saved cursor, and indexes deal history for the console history view when PUBLIC_RELAY_URL is set. Contract changes in orinex-core drive the bindings in orinex-client, which the console uses, and the relay indexes events from the same contract. All four ship together as one escrow stack, so contributors can work from contract tests and deployment checks to client bindings, console features, and indexer work.
```

### 4. Upstream relationship (only for forks)

Not shown for this application. None of the four repos is a fork. If it
appears, the repo selection includes a fork; remove the fork from the selection
or answer with the fork's upstream repo and its relationship.

### 5. Fork justification (only for forks)

Not shown for this application. None of the four repos is a fork.

### 6. Supporting links (up to 10)

Add these one at a time with **Add link**:

1. `https://github.com/Orinex-Soroban/orinex-console`
2. `https://orinex-console.vercel.app`
3. `https://github.com/Orinex-Soroban/orinex-core`
4. `https://github.com/Orinex-Soroban/orinex-client`
5. `https://github.com/Orinex-Soroban/orinex-relay`
6. `https://github.com/Orinex-Soroban/orinex-console/releases/tag/v0.1.0`
7. `https://stellar.expert/explorer/testnet/contract/CA43UELWFPN2YF2H77XIVCWR7KMBG66VHMKOOHO2YMD4Q5ODDGDRABZV`
8. `https://github.com/Orinex-Soroban/orinex-console/issues`
9. `https://github.com/Orinex-Soroban/orinex-core/issues`
10. `https://github.com/Orinex-Soroban/orinex-console/blob/main/CONTRIBUTING.md`

## Suggested issue complexity after approval

These are suggestions based on each issue's scope. Set them in
**Maintainers → Issues** in the Drips app.

### orinex-console

| Issue | Title | Suggested |
| :--- | :--- | :--- |
| #1 | Surface full Freighter error states in connect and action flows | Medium |
| #2 | Guard network and account changes after connect | Medium |
| #3 | Link confirmed transaction hashes to Stellar Expert | Trivial |
| #4 | Show indexed deal history when PUBLIC_RELAY_URL is set | High |
| #5 | Opt-in testnet lifecycle checks for the console | High |
| #6 | Add ESLint flat config and a lint script | Medium |
| #7 | Add a refresh control for the loaded deal | Trivial |
| #8 | Add admin fee controls to the console | High |
| #9 | Show the connected wallet role in a loaded deal | Medium |
| #10 | Read token decimals and show readable deal amounts | Medium |
| #11 | Harden keyboard and screen-reader feedback for actions | Medium |
| #12 | Add a build-time Content-Security-Policy for RPC and script origins | High |
| #13 | Classify RPC and simulation failures as readable errors | Medium |
| #14 | Add payer, payee, and arbiter walkthroughs | Medium |
| #15 | Add issue and pull request templates | Trivial |
| #16 | Add Vitest and cover env validation and error mapping | Medium |
| #17 | Deep-link the selected deal with a URL query parameter | Medium |
| #18 | Clarify deadline timezone and range in create deal | Trivial |

### orinex-core

| Issue | Title | Suggested |
| :--- | :--- | :--- |
| #1 | Add admin transfer entrypoint | High |
| #2 | Extract shared payout path from release and dispute resolution | High |
| #3 | Add per-party deal listing for clients | High |
| #4 | Cover TTL extension on every read and write path | Medium |
| #5 | Fee property tests for the dispute resolution path | Medium |
| #6 | Fuzz fee arithmetic across the i128 range | Medium |
| #7 | Verify the on-chain wasm hash matches the local artifact | Medium |
| #8 | Smoke-test the dispute and expiry flows against testnet | Medium |
| #9 | Cache the stellar-cli download in the wasm job | Trivial |
| #10 | Add issue and pull request templates | Trivial |
| #11 | Publish the GitBook site and link it from the README | Medium |
| #12 | Add a mainnet readiness checklist | Medium |

### orinex-client

| Issue | Title | Suggested |
| :--- | :--- | :--- |
| #1 | Sync primary contract bindings with orinex-core | High |
| #2 | Validate network configuration manifests | Medium |
| #3 | Unit tests for uncovered write and error paths | Medium |
| #4 | Test coverage reporting and thresholds | Medium |
| #5 | Validate write inputs before Soroban RPC simulation | Medium |
| #6 | Dry-run simulation methods for write calls | Medium |
| #7 | Token amount formatting and parsing helpers | Medium |
| #8 | Classify transient Soroban RPC errors for retries | Medium |
| #9 | Typed contract event decoding helpers for orinex-relay | High |
| #10 | Support additional orinex-core network deployment manifests | Medium |
| #11 | Bounded deal range read helper | Medium |
| #12 | Runnable Soroban RPC read and write examples | Trivial |
| #13 | npm publish workflow with provenance for tagged releases | Medium |
| #14 | Dependabot and high-severity npm audit checks | Trivial |
| #15 | Typed API reference with TypeDoc | Medium |

### orinex-relay

| Issue | Title | Suggested |
| :--- | :--- | :--- |
| #1 | Recover the RPC cursor after gaps, retention loss, and invalid cursors | High |
| #2 | Bounded backoff and retry for Soroban RPC getEvents | Medium |
| #3 | Classify non-retryable Soroban RPC errors and fail fast with guidance | Medium |
| #4 | Fail fast when START_LEDGER predates the retention window | Medium |
| #5 | State schema migrations for versioned relay state | High |
| #6 | Deep-validate relay state records when loading relay-state.json | Medium |
| #7 | Single-writer lock for the state file | High |
| #8 | Bound processedEvents and rejectedEvents growth with safe compaction | High |
| #9 | Backup and restore tooling for the relay state file | Medium |
| #10 | Expand idempotency and Soroban event decoding test coverage | Medium |
| #11 | Startup config validation tests for loadConfig | Trivial |
| #12 | Redact secrets, RPC credentials, and URL userinfo in structured logs | Medium |
| #13 | Optional health and readiness endpoint with cursor lag status | High |
| #14 | Container image and stateful deployment example | Medium |
| #15 | Lint and format checks in CI and branch protection docs | Medium |

## Notes before you submit

- The form requires you to confirm that all information is accurate. The four
  repos are public, none is a fork, all have a MIT license, and all have open
  issues with acceptance criteria. If the issues change, update the "Planned
  issues" answer and the complexity tables.
- The terms prohibit low-quality, untested, or not-understood LLM-generated
  contributions. The console was built with an AI coding assistant under the
  owner's direction, so be ready to review and explain the code yourself.
- During a Wave, check the dashboard daily to assign contributors quickly.
  Merge or resolve PRs before the Wave ends. Leave two-way reviews within
  14 days of an issue closing.
- Unresolved issues stay in the program for the next Wave unless you remove
  them.
