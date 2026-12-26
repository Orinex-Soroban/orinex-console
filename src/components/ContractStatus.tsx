import { useState, type FormEvent } from "react";

import {
  DEAL_STATUS_NAMES,
  DealStatus,
  type Address,
  type Deal,
  type DealId,
} from "@orinex-soroban/client";

import { CopyButton } from "./CopyButton";
import {
  AlertIcon,
  CheckIcon,
  ImagePlaceholderIcon,
  RefreshIcon,
  SearchIcon,
} from "./icons";
import type { ResourceState, ContractSummary } from "../hooks/useContractData";
import type { AppEnv } from "../lib/env";
import {
  formatFeeWithBps,
  formatRelativeDeadline,
  formatTimestamp,
  roleInDeal,
  shortenMiddle,
} from "../lib/format";

export interface ContractStatusProps {
  readonly env: AppEnv;
  /** Connected wallet address, or `null` when no wallet is connected. */
  readonly address: string | null;
  readonly summary: ResourceState<ContractSummary>;
  readonly deal: ResourceState<Deal>;
  readonly requestedDealId: DealId | null;
  readonly onLoadDeal: (dealId: DealId) => void;
  readonly onReloadDeal: () => void;
  readonly onReloadSummary: () => void;
}

function statusTone(status: DealStatus): string {
  switch (status) {
    case DealStatus.Created:
      return "tone-warn";
    case DealStatus.Released:
      return "tone-ok";
    case DealStatus.Disputed:
      return "tone-danger";
    case DealStatus.Funded:
    case DealStatus.Refunded:
    default:
      return "tone-neutral";
  }
}

type StepState = "done" | "active" | "upcoming" | "warn";

interface TimelineStep {
  readonly label: string;
  readonly meta: string;
  readonly state: StepState;
}

function buildTimeline(deal: Deal): TimelineStep[] {
  const created: TimelineStep = {
    label: "Deal created",
    meta: formatTimestamp(deal.created_at),
    state: "done",
  };

  switch (deal.status) {
    case DealStatus.Created:
      return [
        created,
        {
          label: "Awaiting funding",
          meta: "The payer funds the deal before the deadline.",
          state: "active",
        },
        {
          label: "Release or reclaim",
          meta: "After funding, the payer releases to the payee or reclaims after the deadline.",
          state: "upcoming",
        },
      ];
    case DealStatus.Funded:
      return [
        created,
        {
          label: "Funded",
          meta: "Amount locked in the contract.",
          state: "done",
        },
        {
          label: "Awaiting outcome",
          meta: "The payer releases, the payee refunds, or a party raises a dispute.",
          state: "active",
        },
      ];
    case DealStatus.Disputed:
      return [
        created,
        {
          label: "Funded",
          meta: "Amount locked in the contract.",
          state: "done",
        },
        {
          label: "Disputed",
          meta: "Frozen until the arbiter makes a decision.",
          state: "warn",
        },
        {
          label: "Arbiter decision",
          meta: "The arbiter releases to the payee or refunds the payer.",
          state: "upcoming",
        },
      ];
    case DealStatus.Released:
      return [
        created,
        {
          label: "Funded",
          meta: "Amount locked in the contract.",
          state: "done",
        },
        {
          label: "Released to payee",
          meta: "The payee received the amount minus the protocol fee.",
          state: "done",
        },
      ];
    case DealStatus.Refunded:
    default:
      return [
        created,
        {
          label: "Funded",
          meta: "Amount locked in the contract.",
          state: "done",
        },
        {
          label: "Refunded to payer",
          meta: "The full amount returned to the payer.",
          state: "done",
        },
      ];
  }
}

function AddressValue({ address }: { readonly address: Address }) {
  return (
    <span className="address-value">
      <span className="mono" title={address}>
        {shortenMiddle(address, 6, 4)}
      </span>
      <CopyButton text={address} label="Copy address" />
    </span>
  );
}

/**
 * Read-only view of the contract configuration and a deal inspector.
 *
 * Shows real contract state loaded through {@link useContractData}. While a
 * refresh is running the last good values stay visible with a status note.
 */
export function ContractStatus({
  env,
  address,
  summary,
  deal,
  requestedDealId,
  onLoadDeal,
  onReloadDeal,
  onReloadSummary,
}: ContractStatusProps) {
  const [dealIdInput, setDealIdInput] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);

  function handleLookup(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const raw = dealIdInput.trim();
    if (!/^\d+$/.test(raw)) {
      setInputError("Enter a whole deal ID, for example 1.");
      return;
    }

    let dealId: bigint;
    try {
      dealId = BigInt(raw);
    } catch {
      setInputError("Enter a whole deal ID, for example 1.");
      return;
    }
    if (dealId < 1n) {
      setInputError("Deal IDs start at 1.");
      return;
    }
    if (dealId > (1n << 64n) - 1n) {
      setInputError("That deal ID is too large for the contract.");
      return;
    }

    setInputError(null);
    onLoadDeal(dealId);
  }

  const summaryBusy = summary.status === "loading";
  const showSummaryData = summary.data !== null;

  return (
    <div className="stack">
      <section className="card" aria-labelledby="contract-status-heading">
        <div className="card-head">
          <div>
            <p className="eyebrow">
              <span className="eyebrow-dot" aria-hidden="true" />
              Contract
            </p>
            <h2 id="contract-status-heading">Protocol parameters</h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onReloadSummary}
            disabled={summaryBusy}
          >
            <RefreshIcon />
            {summaryBusy ? "Refreshing…" : "Refresh"}
          </button>
        </div>

        <div className="protocol-contract">
          <span className="meta-label">Contract ID</span>
          <span className="address-value">
            <span className="mono" title={env.contractId}>
              {shortenMiddle(env.contractId, 8, 6)}
            </span>
            <CopyButton text={env.contractId} label="Copy contract ID" />
          </span>
        </div>

        {summary.error !== null && (
          <p className="alert alert-error" role="alert">
            <AlertIcon />
            <span>Could not read contract state: {summary.error}</span>
          </p>
        )}

        {summaryBusy && showSummaryData && (
          <p className="sync-note" role="status">
            Refreshing contract state…
          </p>
        )}

        {summaryBusy && !showSummaryData && (
          <div className="param-grid" aria-hidden="true">
            {[0, 1, 2, 3].map((item) => (
              <div className="param" key={item}>
                <span className="skeleton skeleton-label" />
                <span className="skeleton skeleton-value" />
              </div>
            ))}
            <span className="sr-only" role="status">
              Reading contract state…
            </span>
          </div>
        )}

        {summary.data !== null && (
          <dl className="param-grid">
            <div className="param">
              <dt>Admin</dt>
              <dd>
                <AddressValue address={summary.data.config.admin} />
              </dd>
            </div>
            <div className="param">
              <dt>Escrowed token</dt>
              <dd>
                <AddressValue address={summary.data.config.token} />
              </dd>
            </div>
            <div className="param">
              <dt>Fee recipient</dt>
              <dd>
                <AddressValue address={summary.data.config.fee_recipient} />
              </dd>
            </div>
            <div className="param">
              <dt>Protocol fee</dt>
              <dd className="mono">
                {formatFeeWithBps(summary.data.config.fee_bps)}
              </dd>
            </div>
            <div className="param">
              <dt>Deals created</dt>
              <dd className="mono">{summary.data.dealCount.toString()}</dd>
            </div>
          </dl>
        )}

        <p className="card-footnote">
          Read from the contract on {env.network}. Values update after every
          confirmed transaction.
        </p>
      </section>

      <section className="card" aria-labelledby="deal-explorer-heading">
        <div className="card-head">
          <div>
            <p className="eyebrow">
              <span className="eyebrow-dot" aria-hidden="true" />
              Deal explorer
            </p>
            <h2 id="deal-explorer-heading">Inspect an agreement</h2>
          </div>
        </div>

        <form className="lookup-form" onSubmit={handleLookup} noValidate>
          <div className="lookup-field">
            <label className="sr-only" htmlFor="deal-id">
              Deal ID
            </label>
            <SearchIcon className="lookup-icon" />
            <input
              id="deal-id"
              name="deal-id"
              className="input input-mono lookup-input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="Deal ID, e.g. 1"
              value={dealIdInput}
              onChange={(event) => setDealIdInput(event.target.value)}
              aria-invalid={inputError !== null}
              aria-describedby={inputError === null ? undefined : "deal-id-error"}
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary btn-sm"
            disabled={deal.status === "loading"}
          >
            {deal.status === "loading" ? (
              <>
                <span className="spinner" aria-hidden="true" />
                Loading…
              </>
            ) : (
              <>Load deal</>
            )}
          </button>
        </form>

        {inputError !== null && (
          <p className="field-error" id="deal-id-error" role="alert">
            {inputError}
          </p>
        )}

        {summary.data?.dealCount === 0n && requestedDealId === null && (
          <p className="card-footnote">
            No deals have been created on this contract yet.
          </p>
        )}

        {requestedDealId === null && (
          <div className="empty-state">
            <span className="empty-mark">
              <ImagePlaceholderIcon />
            </span>
            <h3>No deal loaded</h3>
            <p>
              Enter a deal ID above to inspect its parties, amount, deadline,
              and lifecycle.
            </p>
          </div>
        )}

        {requestedDealId !== null && (
          <div>
            {deal.status === "loading" && deal.data === null && (
              <div className="deal-skeleton" aria-hidden="true">
                <span className="skeleton skeleton-title" />
                <span className="skeleton skeleton-block" />
                <span className="skeleton skeleton-block" />
                <span className="sr-only" role="status">
                  Reading deal #{requestedDealId.toString()}…
                </span>
              </div>
            )}

            {deal.status === "loading" && deal.data !== null && (
              <p className="sync-note" role="status" style={{ marginTop: 18 }}>
                Refreshing deal #{requestedDealId.toString()}…
              </p>
            )}

            {deal.error !== null && (
              <p className="alert alert-error" role="alert" style={{ marginTop: 18 }}>
                <AlertIcon />
                <span>
                  Could not load deal #{requestedDealId.toString()}: {deal.error}
                  <br />
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={onReloadDeal}
                  >
                    Try again
                  </button>
                </span>
              </p>
            )}

            {deal.data !== null && (
              <DealDetails deal={deal.data} address={address} />
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function DealDetails({
  deal,
  address,
}: {
  readonly deal: Deal;
  readonly address: string | null;
}) {
  const role = roleInDeal(address, deal);
  const timeline = buildTimeline(deal);
  const parties: ReadonlyArray<{
    readonly role: string;
    readonly value: Address;
  }> = [
    { role: "Payer", value: deal.payer },
    { role: "Payee", value: deal.payee },
    { role: "Arbiter", value: deal.arbiter },
  ];

  return (
    <div className="deal-panel">
      <div className="deal-top">
        <div className="deal-title-row">
          <span className="deal-number">
            Deal <span className="mono">#{deal.id.toString()}</span>
          </span>
          <span className={`pill ${statusTone(deal.status)}`}>
            <span className="pill-dot" aria-hidden="true" />
            {DEAL_STATUS_NAMES[deal.status]}
          </span>
          {role !== null && (
            <span className="role-tag">You are the {role}</span>
          )}
        </div>
      </div>

      <div className="deal-summary">
        <div className="deal-metric">
          <span className="meta-label">Amount</span>
          <div className="amount-value">
            <span className="mono">{deal.amount.toString()}</span>
            <span className="amount-unit">base units</span>
          </div>
        </div>
        <div className="deal-metric">
          <span className="meta-label">Deadline</span>
          <div className="deadline-value">{formatTimestamp(deal.deadline)}</div>
          <div className="deadline-relative">
            {formatRelativeDeadline(deal.deadline)}
          </div>
        </div>
      </div>

      <dl className="parties">
        {parties.map((party) => (
          <div className="party" key={party.role}>
            <dt className="party-role">
              {party.role}
              {address !== null && address === party.value && (
                <span className="you-tag">You</span>
              )}
            </dt>
            <dd className="party-address">
              <AddressValue address={party.value} />
            </dd>
          </div>
        ))}
      </dl>

      <div className="timeline-wrap">
        <span className="meta-label">Lifecycle</span>
        <ol className="timeline">
          {timeline.map((step) => (
            <li key={step.label} className={`timeline-step is-${step.state}`}>
              <span className="timeline-marker" aria-hidden="true">
                {step.state === "warn" ? (
                  <AlertIcon />
                ) : step.state !== "upcoming" ? (
                  <CheckIcon />
                ) : null}
              </span>
              <div className="timeline-body">
                <span className="timeline-label">{step.label}</span>
                <span className="timeline-meta">{step.meta}</span>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
