# Drips Wave submission — Orinex

Checked on **2026-12-26** against the official Drips docs and the current
Drips Wave app source. Ready-to-paste answers for the repository application
form are in [Application form answers](#application-form-answers).

## Sources checked

- [Participating in a Wave (maintainers)](https://docs.drips.network/wave/maintainers/participating-in-a-wave)
- [Repo application limits](https://docs.drips.network/wave/maintainers/repo-application-limits)
- [Drips Wave terms and rules](https://docs.drips.network/wave/terms-and-rules)
- [Stellar Wave program page](https://www.drips.network/wave/stellar)
- [Wave 6 changelog](https://www.drips.network/blog/posts/wave-6-changelog)
- Drips Wave app application form source:
  [`apply-to-wave-program/[waveProgramId]/form/+page.svelte`](https://github.com/drips-network/app/blob/main/src/routes/(pages)/wave/(flows)/maintainer-onboarding/apply-to-wave-program/%5BwaveProgramId%5D/form/+page.svelte)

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
| `orinex-client` | Yes | No | MIT | Add issues before applying | Yes |
| `orinex-relay` | Yes | No | Add license before applying | Add issues before applying | Yes |

Before you submit:

- [ ] Add an open-source license file to `orinex-relay`. It has no license file today.
- [ ] Open scoped issues in `orinex-client` and `orinex-relay`, with clear
      "done when" criteria and labels.
- [ ] Update the "Planned issues" answer below with the real issue numbers and
      counts for `orinex-client` and `orinex-relay`.

Because you select more than one repo, the **Repo relationship** question is
required. The fork questions are not shown because none of the four repos is a
fork.

## Requirements checklist

- [x] Public, active GitHub repositories under the `Orinex-Soroban` organization (all four).
- [x] Open source license for `orinex-core`, `orinex-console`, and `orinex-client` (MIT).
- [ ] Add an open-source license file to `orinex-relay` (it has none today).
- [x] Scoped open issues ready for `orinex-console` (18) and `orinex-core` (12).
- [ ] Open scoped issues in `orinex-client` and `orinex-relay` before applying.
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
   links, and submit. Make sure the license and issues for `orinex-client` and
   `orinex-relay` are in place first.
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

The `orinex-client` and `orinex-relay` parts are drafts. Replace the bracketed
placeholders with the real issue numbers and counts after you open those
issues, then check the character count again (limit 5,000).

```text
Orinex is an escrow platform for Stellar. We will post scoped issues across four related repos: orinex-core (Soroban escrow contracts), orinex-client (typed TypeScript client), orinex-console (web console), and orinex-relay (off-chain event indexer). All four repos are public and open source. We have 30 open issues ready in orinex-core and orinex-console (13 marked "good first issue"), plus new issues in orinex-client and orinex-relay for this Wave. Each issue has clear "done when" criteria in the description.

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

orinex-client ([N] open issues): typed TypeScript client and contract bindings
- [Draft: replace with the real issue numbers and titles after you open them.] Planned work includes tests for the typed client, clearer error mapping for RPC and simulation failures, regenerating and checking contract bindings, network config validation, usage examples, and API documentation.

orinex-relay ([N] open issues): off-chain Soroban RPC event poller and indexer
- [Draft: replace with the real issue numbers and titles after you open them.] Planned work includes event polling and backfill, retry and error handling, storage for indexed deal history, tests for the indexer, run and deployment docs, and a query API for the console history view.

Work types include bug fixes, new features, tests, CI and scripts, security, accessibility, documentation, and repo templates.
```

### 3. Repo relationship (only if you select more than one repo)

Question: "You selected multiple repos. Please describe how they are related to
each other."

```text
All four selected repos are parts of one product: Orinex, an escrow application for Stellar built on Soroban. orinex-core holds the Rust Soroban escrow contracts (the primary contract is deployed on testnet at CA43UELWFPN2YF2H77XIVCWR7KMBG66VHMKOOHO2YMD4Q5ODDGDRABZV), plus tests, Wasm build scripts, and network deployment manifests. orinex-client is the typed TypeScript client @orinex-soroban/client with generated contract bindings and network configs; the console and other integrators use it to read and write the contract. orinex-console is the public web interface: it reads protocol config, deal count, and deals from Soroban RPC and sends wallet-signed actions (create, fund, release, refund, raise dispute, resolve dispute, refund expired) through orinex-client. orinex-relay is the optional off-chain worker: it polls Soroban RPC events and indexes deal history for the console history view when PUBLIC_RELAY_URL is set. Contract changes in orinex-core drive the bindings in orinex-client, which the console uses, and the relay indexes events from the same contract. All four ship together as one escrow stack, so contributors can work from contract tests and deployment checks to client bindings, console features, and indexer work.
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

For `orinex-client` and `orinex-relay`, set the complexity after you open the
issues: Trivial for docs and templates, Medium for tests and standard features,
High for new integrations or refactors.

## Notes before you submit

- The form requires you to confirm that all information is accurate. Check that
  `orinex-relay` has a license file and that `orinex-client` and `orinex-relay`
  have open issues, and that the "Planned issues" answer matches those issues.
- The terms prohibit low-quality, untested, or not-understood LLM-generated
  contributions. The console was built with an AI coding assistant under the
  owner's direction, so be ready to review and explain the code yourself.
- During a Wave, check the dashboard daily to assign contributors quickly.
  Merge or resolve PRs before the Wave ends. Leave two-way reviews within
  14 days of an issue closing.
- Unresolved issues stay in the program for the next Wave unless you remove
  them.
