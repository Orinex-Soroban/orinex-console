import { useState, type FormEvent } from "react";

import {
  DEAL_STATUS_NAMES,
  DealStatus,
  type Address,
  type Deal,
  type DealId,
} from "@orinex-soroban/client";

import type { ResourceState, ContractSummary } from "../hooks/useContractData";
import type { AppEnv } from "../lib/env";

export interface ContractStatusProps {
  readonly env: AppEnv;
  readonly summary: ResourceState<ContractSummary>;
  readonly deal: ResourceState<Deal>;
  readonly requestedDealId: DealId | null;
  readonly onLoadDeal: (dealId: DealId) => void;
  readonly onReloadDeal: () => void;
  readonly onReloadSummary: () => void;
}

function statusBadgeClass(status: DealStatus): string {
  switch (status) {
    case DealStatus.Created:
      return "badge warn";
    case DealStatus.Funded:
    case DealStatus.Released:
      return "badge ok";
    case DealStatus.Disputed:
      return "badge danger";
    case DealStatus.Refunded:
    default:
      return "badge";
  }
}

function formatFeeBps(feeBps: number): string {
  const percent = feeBps / 100;
  return `${percent.toLocaleString(undefined, { maximumFractionDigits: 2 })}% (${feeBps} bps)`;
}

function formatTimestamp(unixSeconds: bigint): string {
  const milliseconds = Number(unixSeconds) * 1000;
  const date = new Date(milliseconds);
  if (!Number.isFinite(milliseconds) || Number.isNaN(date.getTime())) {
    return `${unixSeconds.toString()} (unix seconds)`;
  }
  return `${date.toLocaleString()} (${unixSeconds.toString()} unix seconds)`;
}

function AddressValue({ address }: { readonly address: Address }) {
  return <span className="mono">{address}</span>;
}

/**
 * Read-only view of the contract configuration and a deal inspector.
 *
 * Shows real contract state loaded through {@link useContractData}. While a
 * refresh is running the last good values stay visible with a status note.
 */
export function ContractStatus({
  env,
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
    <section className="card" aria-labelledby="contract-status-heading">
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 14 }}>
        <h2 id="contract-status-heading">Contract state</h2>
        <div className="row">
          <span className="badge">{env.network}</span>
          <button
            type="button"
            className="secondary"
            onClick={onReloadSummary}
            disabled={summaryBusy}
          >
            {summaryBusy ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      <p className="muted" style={{ marginBottom: 12 }}>
        Contract: <span className="mono">{env.contractId}</span>
      </p>

      {summary.error !== null && (
        <p className="notice error" role="alert">
          Could not read contract state: {summary.error}
        </p>
      )}

      {summary.status === "loading" && !showSummaryData && (
        <p className="muted" role="status">
          Reading contract state…
        </p>
      )}

      {summary.status === "loading" && showSummaryData && (
        <p className="muted" role="status">
          Refreshing contract state…
        </p>
      )}

      {summary.data !== null && (
        <dl className="kv">
          <dt>Admin</dt>
          <dd>
            <AddressValue address={summary.data.config.admin} />
          </dd>
          <dt>Escrowed token</dt>
          <dd>
            <AddressValue address={summary.data.config.token} />
          </dd>
          <dt>Fee recipient</dt>
          <dd>
            <AddressValue address={summary.data.config.fee_recipient} />
          </dd>
          <dt>Protocol fee</dt>
          <dd>{formatFeeBps(summary.data.config.fee_bps)}</dd>
          <dt>Deals created</dt>
          <dd>{summary.data.dealCount.toString()}</dd>
        </dl>
      )}

      <hr
        style={{
          border: 0,
          borderTop: "1px solid var(--border)",
          margin: "18px 0",
        }}
      />

      <h3 style={{ fontSize: "1rem", marginBottom: 10 }}>Deal inspector</h3>
      {summary.data?.dealCount === 0n && (
        <p className="muted" style={{ marginBottom: 12 }}>
          No deals have been created on this contract yet.
        </p>
      )}

      <form onSubmit={handleLookup} noValidate>
        <div className="row" style={{ alignItems: "flex-end" }}>
          <div className="field" style={{ flex: "1 1 200px", marginBottom: 0 }}>
            <label htmlFor="deal-id">Deal ID</label>
            <input
              id="deal-id"
              name="deal-id"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="1"
              value={dealIdInput}
              onChange={(event) => setDealIdInput(event.target.value)}
              aria-invalid={inputError !== null}
              aria-describedby={inputError === null ? undefined : "deal-id-error"}
            />
          </div>
          <button type="submit" disabled={deal.status === "loading"}>
            {deal.status === "loading" ? "Loading deal…" : "Load deal"}
          </button>
        </div>
        {inputError !== null && (
          <p className="notice error" id="deal-id-error" role="alert">
            {inputError}
          </p>
        )}
      </form>

      {requestedDealId !== null && (
        <div style={{ marginTop: 16 }}>
          {deal.status === "loading" && deal.data === null && (
            <p className="muted" role="status">
              Reading deal #{requestedDealId.toString()}…
            </p>
          )}
          {deal.status === "loading" && deal.data !== null && (
            <p className="muted" role="status">
              Refreshing deal #{requestedDealId.toString()}…
            </p>
          )}
          {deal.error !== null && (
            <div>
              <p className="notice error" role="alert">
                Could not load deal #{requestedDealId.toString()}: {deal.error}
              </p>
              <div className="actions">
                <button type="button" className="secondary" onClick={onReloadDeal}>
                  Try again
                </button>
              </div>
            </div>
          )}
          {deal.data !== null && <DealDetails deal={deal.data} />}
        </div>
      )}
    </section>
  );
}

function DealDetails({ deal }: { readonly deal: Deal }) {
  return (
    <div
      style={{
        background: "var(--panel-2)",
        border: "1px solid var(--border)",
        borderRadius: 10,
        padding: 16,
      }}
    >
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
        <strong>Deal #{deal.id.toString()}</strong>
        <span className={statusBadgeClass(deal.status)}>
          {DEAL_STATUS_NAMES[deal.status]}
        </span>
      </div>
      <dl className="kv">
        <dt>Payer</dt>
        <dd>
          <AddressValue address={deal.payer} />
        </dd>
        <dt>Payee</dt>
        <dd>
          <AddressValue address={deal.payee} />
        </dd>
        <dt>Arbiter</dt>
        <dd>
          <AddressValue address={deal.arbiter} />
        </dd>
        <dt>Amount</dt>
        <dd>
          <span className="mono">{deal.amount.toString()}</span> base units
        </dd>
        <dt>Deadline</dt>
        <dd>{formatTimestamp(deal.deadline)}</dd>
        <dt>Created at</dt>
        <dd>{formatTimestamp(deal.created_at)}</dd>
      </dl>
    </div>
  );
}
