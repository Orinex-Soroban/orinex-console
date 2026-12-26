import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

import {
  DealStatus,
  type Deal,
  type DealId,
} from "@orinex-soroban/client";
import { StrKey } from "@stellar/stellar-sdk";
import type { Signer } from "@stellar/stellar-sdk/contract";

import {
  actionErrorMessage,
  createConsoleClient,
  type ActionOptions,
  type ActionReceipt,
  type ConsoleClient,
  type TxPhase,
} from "../lib/client";
import type { AppEnv } from "../lib/env";

export interface ActionFormProps {
  readonly env: AppEnv;
  /** Connected account address, or `null` when no wallet is connected. */
  readonly address: string | null;
  /** Signer for the connected account, or `null`. */
  readonly signer: Signer | null;
  /** Deal loaded in the status view, if any. */
  readonly deal: Deal | null;
  /** Called after a confirmed action so the app can refresh state. */
  readonly onDealChanged: (dealId?: DealId) => void;
}

interface SuccessFeedback {
  readonly action: string;
  readonly hash: string;
}

const PHASE_LABELS: Readonly<Record<TxPhase, string>> = {
  simulating: "Simulating the transaction…",
  signing: "Waiting for the wallet signature…",
  submitting: "Submitting the transaction to the network…",
  confirming: "Waiting for the network to confirm the transaction…",
};

const MAX_I128 = (1n << 127n) - 1n;

function formatDeadline(unixSeconds: bigint): string {
  const date = new Date(Number(unixSeconds) * 1000);
  if (Number.isNaN(date.getTime())) {
    return `${unixSeconds.toString()} unix seconds`;
  }
  return date.toLocaleString();
}

/**
 * Primary action flow for the Orinex escrow contract.
 *
 * Create a deal as the connected payer, or act on the loaded deal according to
 * its status and the connected wallet's role. Every action reports simulation,
 * signing, submission, confirmation, success (with transaction hash), and a
 * readable error. All contract calls go through `src/lib/client.ts`.
 */
export function ActionForm({
  env,
  address,
  signer,
  deal,
  onDealChanged,
}: ActionFormProps) {
  const [phase, setPhase] = useState<TxPhase | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [success, setSuccess] = useState<SuccessFeedback | null>(null);

  const [payee, setPayee] = useState("");
  const [arbiter, setArbiter] = useState("");
  const [amount, setAmount] = useState("");
  const [deadline, setDeadline] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const clientRef = useRef<{
    readonly env: AppEnv;
    readonly promise: Promise<ConsoleClient>;
  } | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const getClient = useCallback((): Promise<ConsoleClient> => {
    const current = clientRef.current;
    if (current !== null && current.env === env) {
      return current.promise;
    }
    const promise = createConsoleClient(env);
    clientRef.current = { env, promise };
    void promise.catch(() => {
      if (clientRef.current?.promise === promise) {
        clientRef.current = null;
      }
    });
    return promise;
  }, [env]);

  async function runAction<T>(
    label: string,
    run: (
      client: ConsoleClient,
      activeSigner: Signer,
      options: ActionOptions,
    ) => Promise<ActionReceipt<T>>,
    onDone?: (value: T) => void,
  ): Promise<void> {
    if (signer === null) {
      setActionError("Connect your wallet before you send a transaction.");
      return;
    }

    setActionError(null);
    setSuccess(null);
    setPendingAction(label);
    setPhase("simulating");

    try {
      const client = await getClient();
      const receipt = await run(client, signer, {
        onPhase: (next) => {
          if (mountedRef.current) {
            setPhase(next);
          }
        },
      });
      if (!mountedRef.current) {
        return;
      }
      setSuccess({ action: label, hash: receipt.hash });
      onDone?.(receipt.value);
    } catch (caught) {
      if (mountedRef.current) {
        setActionError(actionErrorMessage(caught));
      }
    } finally {
      if (mountedRef.current) {
        setPhase(null);
        setPendingAction(null);
      }
    }
  }

  function handleCreateSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setCreateError(null);

    if (signer === null || address === null) {
      setCreateError("Connect your wallet before you create a deal.");
      return;
    }

    const payer = address;
    const payeeValue = payee.trim();
    const arbiterValue = arbiter.trim();

    if (!StrKey.isValidEd25519PublicKey(payeeValue)) {
      setCreateError("Payee must be a valid Stellar account address (G…).");
      return;
    }
    if (!StrKey.isValidEd25519PublicKey(arbiterValue)) {
      setCreateError("Arbiter must be a valid Stellar account address (G…).");
      return;
    }
    if (
      payeeValue === arbiterValue ||
      payeeValue === payer ||
      arbiterValue === payer
    ) {
      setCreateError("Payer, payee, and arbiter must be three different addresses.");
      return;
    }

    const amountValue = amount.trim();
    if (!/^\d+$/.test(amountValue)) {
      setCreateError(
        "Enter the amount as a whole number of base units greater than zero.",
      );
      return;
    }
    const amountBig = BigInt(amountValue);
    if (amountBig <= 0n) {
      setCreateError(
        "Enter the amount as a whole number of base units greater than zero.",
      );
      return;
    }
    if (amountBig > MAX_I128) {
      setCreateError("That amount is too large for the contract.");
      return;
    }

    const deadlineDate = new Date(deadline);
    if (deadline.trim() === "" || Number.isNaN(deadlineDate.getTime())) {
      setCreateError("Choose a deadline date and time.");
      return;
    }
    const deadlineSeconds = Math.floor(deadlineDate.getTime() / 1000);
    if (deadlineSeconds <= Math.floor(Date.now() / 1000)) {
      setCreateError("Choose a deadline in the future.");
      return;
    }

    const deadlineBig = BigInt(deadlineSeconds);

    void runAction(
      "Create deal",
      (client, activeSigner, options) =>
        client.createDeal(
          activeSigner,
          {
            payee: payeeValue,
            arbiter: arbiterValue,
            amount: amountBig,
            deadline: deadlineBig,
          },
          options,
        ),
      (createdDealId) => {
        setPayee("");
        setArbiter("");
        setAmount("");
        setDeadline("");
        onDealChanged(createdDealId);
      },
    );
  }

  const busy = phase !== null;
  const canSign = signer !== null && address !== null;

  function startDealAction(
    label: string,
    run: (
      client: ConsoleClient,
      activeSigner: Signer,
      options: ActionOptions,
    ) => Promise<ActionReceipt<void>>,
  ): void {
    void runAction(label, run, () => onDealChanged());
  }

  function renderDealActions(loadedDeal: Deal) {
    const status = loadedDeal.status;
    if (status === DealStatus.Released || status === DealStatus.Refunded) {
      return (
        <p className="muted">
          This deal is final ({status === DealStatus.Released ? "Released" : "Refunded"}).
          No more actions are available.
        </p>
      );
    }

    if (!canSign || address === null) {
      return (
        <p className="notice info">
          Connect your wallet to act on this deal.
        </p>
      );
    }

    const isPayer = address === loadedDeal.payer;
    const isPayee = address === loadedDeal.payee;
    const isArbiter = address === loadedDeal.arbiter;
    const nowSeconds = BigInt(Math.floor(Date.now() / 1000));
    const deadlinePassed = nowSeconds >= loadedDeal.deadline;

    if (status === DealStatus.Created) {
      if (!isPayer) {
        return (
          <p className="muted">
            Only the payer can fund a deal in Created status. The connected wallet
            is not the payer.
          </p>
        );
      }
      return (
        <div>
          <p className="muted" style={{ marginBottom: 10 }}>
            You are the payer. Funding moves the deal amount into the contract.
          </p>
          <div className="actions">
            <button
              type="button"
              disabled={busy || deadlinePassed}
              onClick={() =>
                startDealAction("Fund deal", (client, activeSigner, options) =>
                  client.fundDeal(activeSigner, loadedDeal.id, options),
                )
              }
            >
              Fund deal
            </button>
          </div>
          {deadlinePassed && (
            <p className="notice info">
              The funding deadline has passed. This deal can no longer be funded.
            </p>
          )}
        </div>
      );
    }

    if (status === DealStatus.Funded) {
      if (isPayer) {
        return (
          <div>
            <p className="muted" style={{ marginBottom: 10 }}>
              You are the payer. Release pays the payee minus the protocol fee.
              A dispute freezes the deal for the arbiter.
            </p>
            <div className="actions">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  startDealAction("Release funds", (client, activeSigner, options) =>
                    client.release(activeSigner, loadedDeal.id, options),
                  )
                }
              >
                Release funds to payee
              </button>
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={() =>
                  startDealAction("Raise dispute", (client, activeSigner, options) =>
                    client.raiseDispute(activeSigner, loadedDeal.id, options),
                  )
                }
              >
                Raise dispute
              </button>
              <button
                type="button"
                className="secondary"
                disabled={busy || !deadlinePassed}
                onClick={() =>
                  startDealAction("Reclaim after deadline", (client, activeSigner, options) =>
                    client.refundExpired(activeSigner, loadedDeal.id, options),
                  )
                }
              >
                Reclaim after deadline
              </button>
            </div>
            <p className="muted" style={{ marginTop: 10 }}>
              {deadlinePassed
                ? "The deadline has passed. You can reclaim the full amount."
                : `Reclaim becomes available after ${formatDeadline(loadedDeal.deadline)}.`}
            </p>
          </div>
        );
      }
      if (isPayee) {
        return (
          <div>
            <p className="muted" style={{ marginBottom: 10 }}>
              You are the payee. Refunding cancels the deal and returns the full
              amount to the payer. A dispute freezes the deal for the arbiter.
            </p>
            <div className="actions">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  startDealAction("Refund to payer", (client, activeSigner, options) =>
                    client.refund(activeSigner, loadedDeal.id, options),
                  )
                }
              >
                Refund to payer
              </button>
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={() =>
                  startDealAction("Raise dispute", (client, activeSigner, options) =>
                    client.raiseDispute(activeSigner, loadedDeal.id, options),
                  )
                }
              >
                Raise dispute
              </button>
            </div>
          </div>
        );
      }
      if (isArbiter) {
        return (
          <p className="muted">
            You are the arbiter. You can act after the payer or payee raises a dispute.
          </p>
        );
      }
      return (
        <p className="muted">
          The connected wallet is not a party to this deal. No actions are
          available for it.
        </p>
      );
    }

    if (status === DealStatus.Disputed) {
      if (!isArbiter) {
        return (
          <p className="muted">
            Only the deal's arbiter can resolve this dispute. The connected wallet
            is not the arbiter.
          </p>
        );
      }
      return (
        <div>
          <p className="muted" style={{ marginBottom: 10 }}>
            You are the arbiter. Your decision is final.
          </p>
          <div className="actions">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                startDealAction("Release to payee", (client, activeSigner, options) =>
                  client.resolveDispute(activeSigner, loadedDeal.id, true, options),
                )
              }
            >
              Release to payee
            </button>
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={() =>
                startDealAction("Refund to payer", (client, activeSigner, options) =>
                  client.resolveDispute(activeSigner, loadedDeal.id, false, options),
                )
              }
            >
              Refund to payer
            </button>
          </div>
        </div>
      );
    }

    return <p className="muted">No actions are available for this deal status.</p>;
  }

  return (
    <section className="card" aria-labelledby="action-form-heading">
      <h2 id="action-form-heading">Contract actions</h2>

      {address === null && (
        <p className="notice info">
          Connect Freighter to create deals and send actions.
        </p>
      )}

      {busy && pendingAction !== null && phase !== null && (
        <p className="notice info" role="status" aria-live="polite">
          <strong>{pendingAction}:</strong> {PHASE_LABELS[phase]}
        </p>
      )}

      {actionError !== null && (
        <p className="notice error" role="alert">
          {actionError}
        </p>
      )}

      {success !== null && (
        <p className="notice success" role="status">
          <strong>{success.action} succeeded.</strong> Transaction hash:{" "}
          <span className="mono">{success.hash}</span>
        </p>
      )}

      <h3 style={{ fontSize: "1rem", margin: "16px 0 10px" }}>Create deal</h3>
      <form onSubmit={handleCreateSubmit} noValidate>
        <div className="grid">
          <div className="field">
            <label htmlFor="create-payee">Payee address</label>
            <input
              id="create-payee"
              name="payee"
              type="text"
              autoComplete="off"
              spellCheck={false}
              placeholder="G…"
              value={payee}
              onChange={(event) => setPayee(event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="create-arbiter">Arbiter address</label>
            <input
              id="create-arbiter"
              name="arbiter"
              type="text"
              autoComplete="off"
              spellCheck={false}
              placeholder="G…"
              value={arbiter}
              onChange={(event) => setArbiter(event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="create-amount">Amount (base units)</label>
            <input
              id="create-amount"
              name="amount"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="10000000"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="create-deadline">Deadline</label>
            <input
              id="create-deadline"
              name="deadline"
              type="datetime-local"
              step={1}
              value={deadline}
              onChange={(event) => setDeadline(event.target.value)}
            />
          </div>
        </div>

        <p className="muted" style={{ marginBottom: 12 }}>
          Payer:{" "}
          {address === null ? (
            "connect your wallet to set the payer"
          ) : (
            <span className="mono">{address}</span>
          )}
          . Enter the amount as a whole number in the escrowed token's smallest
          unit; the contract does not use decimals.
        </p>

        {createError !== null && (
          <p className="notice error" role="alert">
            {createError}
          </p>
        )}

        <div className="actions">
          <button type="submit" disabled={!canSign || busy}>
            {pendingAction === "Create deal" ? "Creating deal…" : "Create deal"}
          </button>
        </div>
      </form>

      <h3 style={{ fontSize: "1rem", margin: "20px 0 10px" }}>
        {deal === null ? "Deal actions" : `Actions for deal #${deal.id.toString()}`}
      </h3>
      {deal === null ? (
        <p className="muted">
          Load a deal in Contract state to see the actions available for it.
        </p>
      ) : (
        renderDealActions(deal)
      )}
    </section>
  );
}
