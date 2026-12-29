import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import {
  DealStatus,
  type Deal,
  type DealId,
} from "@orinex-soroban/client";
import { StrKey } from "@stellar/stellar-sdk";
import type { Signer } from "@stellar/stellar-sdk/contract";

import { CopyButton } from "./CopyButton";
import {
  AlertIcon,
  CheckIcon,
  CloseIcon,
  WalletIcon,
} from "./icons";
import {
  actionErrorMessage,
  createConsoleClient,
  type ActionOptions,
  type ActionReceipt,
  type ConsoleClient,
  type TxPhase,
} from "../lib/client";
import type { AppEnv } from "../lib/env";
import { shortenMiddle } from "../lib/format";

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

interface ErrorFeedback {
  readonly action: string;
  readonly message: string;
}

const PHASE_LABELS: Readonly<Record<TxPhase, string>> = {
  simulating: "Simulating the transaction…",
  signing: "Waiting for the wallet signature…",
  submitting: "Submitting the transaction to the network…",
  confirming: "Waiting for the network to confirm the transaction…",
};

const PHASE_STEPS: ReadonlyArray<{
  readonly phase: TxPhase;
  readonly name: string;
}> = [
  { phase: "simulating", name: "Simulate" },
  { phase: "signing", name: "Sign" },
  { phase: "submitting", name: "Submit" },
  { phase: "confirming", name: "Confirm" },
];

const MAX_I128 = (1n << 127n) - 1n;

function formatDeadline(unixSeconds: bigint): string {
  const date = new Date(Number(unixSeconds) * 1000);
  if (Number.isNaN(date.getTime())) {
    return `${unixSeconds.toString()} unix seconds`;
  }
  return date.toLocaleString();
}

/** Role tag and a short explanation for the current wallet. */
function RoleNote({
  role,
  children,
}: {
  readonly role: string;
  readonly children: ReactNode;
}) {
  return (
    <p className="role-note">
      <span className="role-tag">You are the {role}</span>
      <span>{children}</span>
    </p>
  );
}

/** One action: title and description on the left, button on the right. */
function ActionRow({
  title,
  description,
  children,
}: {
  readonly title: string;
  readonly description: string;
  readonly children: ReactNode;
}) {
  return (
    <div className="action-row">
      <div className="action-copy">
        <h4>{title}</h4>
        <p>{description}</p>
      </div>
      {children}
    </div>
  );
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
  const [errorFeedback, setErrorFeedback] = useState<ErrorFeedback | null>(
    null,
  );
  const [success, setSuccess] = useState<SuccessFeedback | null>(null);

  const [tab, setTab] = useState<"create" | "deal">(
    deal === null ? "create" : "deal",
  );

  const [payee, setPayee] = useState("");
  const [arbiter, setArbiter] = useState("");
  const [amount, setAmount] = useState("");
  const [deadline, setDeadline] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const [createErrorField, setCreateErrorField] = useState<string | null>(
    null,
  );
  const headingRef = useRef<HTMLHeadingElement>(null);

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

  const dealKey = deal === null ? null : deal.id.toString();
  useEffect(() => {
    setTab(dealKey === null ? "create" : "deal");
  }, [dealKey]);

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
      setErrorFeedback({
        action: label,
        message: "Connect your wallet before you send a transaction.",
      });
      return;
    }

    setErrorFeedback(null);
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
        setErrorFeedback({ action: label, message: actionErrorMessage(caught) });
      }
    } finally {
      if (mountedRef.current) {
        setPhase(null);
        setPendingAction(null);
        if (document.activeElement === document.body) {
          headingRef.current?.focus();
        }
      }
    }
  }

  function failCreate(field: string | null, message: string): void {
    setCreateError(message);
    setCreateErrorField(field);
    if (field !== null) {
      document.getElementById(field)?.focus();
    }
  }

  function handleCreateSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setCreateError(null);
    setCreateErrorField(null);

    if (signer === null || address === null) {
      failCreate(null, "Connect your wallet before you create a deal.");
      return;
    }

    const payer = address;
    const payeeValue = payee.trim();
    const arbiterValue = arbiter.trim();

    if (!StrKey.isValidEd25519PublicKey(payeeValue)) {
      failCreate("create-payee", "Payee must be a valid Stellar account address (G…).");
      return;
    }
    if (!StrKey.isValidEd25519PublicKey(arbiterValue)) {
      failCreate("create-arbiter", "Arbiter must be a valid Stellar account address (G…).");
      return;
    }
    if (
      payeeValue === arbiterValue ||
      payeeValue === payer ||
      arbiterValue === payer
    ) {
      failCreate("create-payee", "Payer, payee, and arbiter must be three different addresses.");
      return;
    }

    const amountValue = amount.trim();
    if (!/^\d+$/.test(amountValue)) {
      failCreate(
        "create-amount",
        "Enter the amount as a whole number of base units greater than zero.",
      );
      return;
    }
    const amountBig = BigInt(amountValue);
    if (amountBig <= 0n) {
      failCreate(
        "create-amount",
        "Enter the amount as a whole number of base units greater than zero.",
      );
      return;
    }
    if (amountBig > MAX_I128) {
      failCreate("create-amount", "That amount is too large for the contract.");
      return;
    }

    const deadlineDate = new Date(deadline);
    if (deadline.trim() === "" || Number.isNaN(deadlineDate.getTime())) {
      failCreate("create-deadline", "Choose a deadline date and time.");
      return;
    }
    const deadlineSeconds = Math.floor(deadlineDate.getTime() / 1000);
    if (deadlineSeconds <= Math.floor(Date.now() / 1000)) {
      failCreate("create-deadline", "Choose a deadline in the future.");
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
  const phaseIndex = phase === null ? -1 : PHASE_STEPS.findIndex((step) => step.phase === phase);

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
      const finalLabel = status === DealStatus.Released ? "Released" : "Refunded";
      return (
        <div className="final-state">
          <span className="final-icon">
            <CheckIcon />
          </span>
          <h3>This deal is {finalLabel.toLowerCase()}.</h3>
          <p>
            Deal #{loadedDeal.id.toString()} is final. No more actions are
            available.
          </p>
        </div>
      );
    }

    if (!canSign || address === null) {
      return (
        <div className="soft-panel soft-panel-connect">
          <WalletIcon />
          <div>
            <strong>Wallet not connected</strong>
            <p>Connect your wallet to act on this deal.</p>
          </div>
        </div>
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
          <div className="soft-panel">
            <strong>Waiting for the payer</strong>
            <p>
              Only the payer can fund a deal in Created status. The connected
              wallet is not the payer.
            </p>
          </div>
        );
      }
      return (
        <div>
          <RoleNote role="payer">
            Funding moves the deal amount into the contract.
          </RoleNote>
          <div className="action-group">
            <ActionRow
              title="Fund deal"
              description="Locks the full amount in escrow until the deal is released, refunded, or resolved."
            >
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={busy || deadlinePassed}
                onClick={() =>
                  startDealAction("Fund deal", (client, activeSigner, options) =>
                    client.fundDeal(activeSigner, loadedDeal.id, options),
                  )
                }
              >
                Fund deal
              </button>
            </ActionRow>
          </div>
          {deadlinePassed && (
            <p className="form-warn">
              The funding deadline has passed. This deal can no longer be
              funded.
            </p>
          )}
        </div>
      );
    }

    if (status === DealStatus.Funded) {
      if (isPayer) {
        return (
          <div>
            <RoleNote role="payer">
              Release pays the payee minus the protocol fee. A dispute freezes
              the deal for the arbiter.
            </RoleNote>
            <div className="action-group">
              <ActionRow
                title="Release funds"
                description="Pays the payee the deal amount minus the protocol fee."
              >
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={busy}
                  onClick={() =>
                    startDealAction(
                      "Release funds",
                      (client, activeSigner, options) =>
                        client.release(activeSigner, loadedDeal.id, options),
                    )
                  }
                >
                  Release to payee
                </button>
              </ActionRow>
              <ActionRow
                title="Raise dispute"
                description="Freezes the deal until the arbiter resolves it."
              >
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={busy}
                  onClick={() =>
                    startDealAction(
                      "Raise dispute",
                      (client, activeSigner, options) =>
                        client.raiseDispute(activeSigner, loadedDeal.id, options),
                    )
                  }
                >
                  Raise dispute
                </button>
              </ActionRow>
              <ActionRow
                title="Reclaim after deadline"
                description={
                  deadlinePassed
                    ? "The deadline has passed. You can reclaim the full amount."
                    : `Available after ${formatDeadline(loadedDeal.deadline)}.`
                }
              >
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={busy || !deadlinePassed}
                  onClick={() =>
                    startDealAction(
                      "Reclaim after deadline",
                      (client, activeSigner, options) =>
                        client.refundExpired(activeSigner, loadedDeal.id, options),
                    )
                  }
                >
                  Reclaim
                </button>
              </ActionRow>
            </div>
          </div>
        );
      }
      if (isPayee) {
        return (
          <div>
            <RoleNote role="payee">
              Refunding cancels the deal and returns the full amount to the
              payer. A dispute freezes the deal for the arbiter.
            </RoleNote>
            <div className="action-group">
              <ActionRow
                title="Refund to payer"
                description="Cancels the deal and returns the full amount to the payer."
              >
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={busy}
                  onClick={() =>
                    startDealAction(
                      "Refund to payer",
                      (client, activeSigner, options) =>
                        client.refund(activeSigner, loadedDeal.id, options),
                    )
                  }
                >
                  Refund to payer
                </button>
              </ActionRow>
              <ActionRow
                title="Raise dispute"
                description="Freezes the deal until the arbiter resolves it."
              >
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={busy}
                  onClick={() =>
                    startDealAction(
                      "Raise dispute",
                      (client, activeSigner, options) =>
                        client.raiseDispute(activeSigner, loadedDeal.id, options),
                    )
                  }
                >
                  Raise dispute
                </button>
              </ActionRow>
            </div>
          </div>
        );
      }
      if (isArbiter) {
        return (
          <div className="soft-panel">
            <strong>You are the arbiter</strong>
            <p>
              You can act after the payer or payee raises a dispute. No action
              is available now.
            </p>
          </div>
        );
      }
      return (
        <div className="soft-panel">
          <strong>No actions for this wallet</strong>
          <p>
            The connected wallet is not a party to this deal. No actions are
            available for it.
          </p>
        </div>
      );
    }

    if (status === DealStatus.Disputed) {
      if (!isArbiter) {
        return (
          <div className="soft-panel">
            <strong>Waiting for the arbiter</strong>
            <p>
              Only the deal's arbiter can resolve this dispute. The connected
              wallet is not the arbiter.
            </p>
          </div>
        );
      }
      return (
        <div>
          <RoleNote role="arbiter">Your decision is final.</RoleNote>
          <div className="action-group">
            <ActionRow
              title="Release to payee"
              description="Sends the amount to the payee minus the protocol fee."
            >
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={busy}
                onClick={() =>
                  startDealAction(
                    "Release to payee",
                    (client, activeSigner, options) =>
                      client.resolveDispute(
                        activeSigner,
                        loadedDeal.id,
                        true,
                        options,
                      ),
                  )
                }
              >
                Release to payee
              </button>
            </ActionRow>
            <ActionRow
              title="Refund to payer"
              description="Returns the full amount to the payer."
            >
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={busy}
                onClick={() =>
                  startDealAction(
                    "Refund to payer",
                    (client, activeSigner, options) =>
                      client.resolveDispute(
                        activeSigner,
                        loadedDeal.id,
                        false,
                        options,
                      ),
                  )
                }
              >
                Refund to payer
              </button>
            </ActionRow>
          </div>
        </div>
      );
    }

    return (
      <div className="soft-panel">
        <strong>No actions available</strong>
        <p>No actions are available for this deal status.</p>
      </div>
    );
  }

  return (
    <section
      className="card action-card"
      aria-labelledby="action-form-heading"
      aria-busy={busy}
    >
      <div className="card-head">
        <div>
          <p className="eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            Action desk
          </p>
          <h2 id="action-form-heading" ref={headingRef} tabIndex={-1}>
            Send an action
          </h2>
        </div>
      </div>

      <div className="segmented" role="tablist" aria-label="Action workflow">
        <button
          type="button"
          role="tab"
          id="tab-create"
          aria-selected={tab === "create"}
          aria-controls="panel-create"
          className={`segment${tab === "create" ? " is-active" : ""}`}
          onClick={() => setTab("create")}
          disabled={busy}
        >
          New agreement
        </button>
        <button
          type="button"
          role="tab"
          id="tab-deal"
          aria-selected={tab === "deal"}
          aria-controls="panel-deal"
          className={`segment${tab === "deal" ? " is-active" : ""}`}
          onClick={() => setTab("deal")}
          disabled={busy || deal === null}
        >
          {deal === null ? "Deal actions" : `Deal #${deal.id.toString()}`}
        </button>
      </div>

      {busy && pendingAction !== null && phase !== null && (
        <div className="tx-panel tx-panel-progress" role="status" aria-live="polite">
          <div className="tx-progress-head">
            <span className="tx-kicker">
              <span className="spinner spinner-accent" aria-hidden="true" />
              {pendingAction}
            </span>
            <span className="tx-phase-label">{PHASE_LABELS[phase]}</span>
          </div>
          <div className="tx-rail" aria-hidden="true">
            <span
              style={{
                width: `${Math.round(((phaseIndex + 1) / PHASE_STEPS.length) * 100)}%`,
              }}
            />
          </div>
          <ol className="tx-steps" aria-hidden="true">
            {PHASE_STEPS.map((step, index) => {
              const state =
                index < phaseIndex ? "done" : index === phaseIndex ? "active" : "";
              return (
                <li
                  key={step.phase}
                  className={`tx-step${state === "" ? "" : ` ${state}`}`}
                >
                  <span className="tx-step-dot" aria-hidden="true">
                    {state === "done" ? (
                      <CheckIcon />
                    ) : state === "active" ? (
                      <span className="spinner" />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <span className="tx-step-name">{step.name}</span>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {!busy && errorFeedback !== null && (
        <div className="tx-panel tx-panel-error" role="alert">
          <div className="tx-panel-row">
            <span className="tx-icon tx-icon-error">
              <AlertIcon />
            </span>
            <div className="tx-panel-copy">
              <strong>{errorFeedback.action} failed</strong>
              <p>{errorFeedback.message}</p>
            </div>
            <button
              type="button"
              className="icon-btn"
              aria-label="Dismiss error"
              onClick={() => setErrorFeedback(null)}
            >
              <CloseIcon />
            </button>
          </div>
        </div>
      )}

      {success !== null && (
        <div className="tx-panel tx-panel-success" role="status">
          <div className="tx-panel-row">
            <span className="tx-icon tx-icon-success">
              <CheckIcon />
            </span>
            <div className="tx-panel-copy">
              <strong>{success.action} confirmed</strong>
              <p>The transaction is on the network. Contract state refreshes automatically.</p>
            </div>
            <button
              type="button"
              className="icon-btn"
              aria-label="Dismiss confirmation"
              onClick={() => setSuccess(null)}
            >
              <CloseIcon />
            </button>
          </div>
          <div className="hash-row">
            <span className="meta-label">Transaction hash</span>
            <span className="hash-value">{success.hash}</span>
            <CopyButton text={success.hash} label="Copy transaction hash" />
          </div>
        </div>
      )}

      {tab === "create" && (
        <div
          className="tab-panel"
          id="panel-create"
          role="tabpanel"
          aria-labelledby="tab-create"
        >
          {address === null && (
            <div className="soft-panel soft-panel-connect">
              <WalletIcon />
              <div>
                <strong>Wallet not connected</strong>
                <p>
                  Connect Freighter to set the payer and create a deal. You can
                  fill the form now.
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleCreateSubmit} noValidate>
            <div className="form-grid">
              <div className="field field-full">
                <label htmlFor="create-payee">Payee address</label>
                <input
                  id="create-payee"
                  name="payee"
                  className="input input-mono"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="G…"
                  value={payee}
                  onChange={(event) => setPayee(event.target.value)}
                  aria-invalid={createErrorField === "create-payee"}
                  aria-describedby={createErrorField === "create-payee" ? "create-error" : undefined}
                />
              </div>
              <div className="field field-full">
                <label htmlFor="create-arbiter">Arbiter address</label>
                <input
                  id="create-arbiter"
                  name="arbiter"
                  className="input input-mono"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="G…"
                  value={arbiter}
                  onChange={(event) => setArbiter(event.target.value)}
                  aria-invalid={createErrorField === "create-arbiter"}
                  aria-describedby={createErrorField === "create-arbiter" ? "create-error" : undefined}
                />
              </div>
              <div className="field">
                <label htmlFor="create-amount">Amount (base units)</label>
                <input
                  id="create-amount"
                  name="amount"
                  className="input input-mono"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="10000000"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  aria-invalid={createErrorField === "create-amount"}
                  aria-describedby={createErrorField === "create-amount" ? "create-error create-amount-hint" : "create-amount-hint"}
                />
              </div>
              <div className="field">
                <label htmlFor="create-deadline">Deadline</label>
                <input
                  id="create-deadline"
                  name="deadline"
                  className="input"
                  type="datetime-local"
                  step={1}
                  value={deadline}
                  onChange={(event) => setDeadline(event.target.value)}
                  aria-invalid={createErrorField === "create-deadline"}
                  aria-describedby={createErrorField === "create-deadline" ? "create-error" : undefined}
                />
              </div>
            </div>

            <div className="payer-row">
              <span className="meta-label">Payer</span>
              {address === null ? (
                <span className="muted">Connect your wallet to set the payer</span>
              ) : (
                <span className="address-value">
                  <span className="mono" title={address}>
                    {shortenMiddle(address, 6, 4)}
                  </span>
                </span>
              )}
            </div>

            <p className="form-hint" id="create-amount-hint">
              Enter the amount as a whole number in the escrowed token's smallest
              unit. The contract does not use decimals.
            </p>

            {createError !== null && (
              <p className="alert alert-error" role="alert" id="create-error">
                <AlertIcon />
                <span>{createError}</span>
              </p>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={!canSign || busy}
            >
              {pendingAction === "Create deal" ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  Creating deal…
                </>
              ) : (
                <>Create deal</>
              )}
            </button>
          </form>
        </div>
      )}

      {tab === "deal" && (
        <div
          className="tab-panel"
          id="panel-deal"
          role="tabpanel"
          aria-labelledby="tab-deal"
        >
          {deal === null ? (
            <div className="soft-panel">
              <strong>No deal loaded</strong>
              <p>
                Load a deal in the deal explorer to see the actions available
                for it.
              </p>
            </div>
          ) : (
            renderDealActions(deal)
          )}
        </div>
      )}
    </section>
  );
}
