/**
 * Soroban client setup and contract actions for the console.
 *
 * The typed client comes from `@orinex-soroban/client`. This module builds it
 * from validated environment values and wraps every call so that:
 * - reads return decoded contract values;
 * - writes report their phase and return the transaction hash;
 * - every failure is an {@link ActionError} with a readable message.
 *
 * UI components call these helpers and never build XDR or talk to RPC direct.
 */
import {
  createPrimaryContractClient,
  DEAL_STATUS_NAMES,
  parseContractError,
  type Config as ProtocolConfig,
  type Deal,
  type DealId,
  type DealStatus,
  type PrimaryContractClient,
  type PrimaryResult,
  type SdkContractError,
} from "@orinex-soroban/client";
import type {
  AssembledTransaction,
  MethodOptions,
  Result,
  SentTransaction,
  Signer,
  Watcher,
} from "@stellar/stellar-sdk/contract";

import type { AppEnv } from "./env";

/** Progress reported while an on-chain action runs. */
export type TxPhase = "simulating" | "signing" | "submitting" | "confirming";

/** Per-action callbacks. */
export interface ActionOptions {
  /** Called before each phase so the UI can show live status. */
  readonly onPhase?: (phase: TxPhase) => void;
}

/** Successful write result, including the transaction hash. */
export interface ActionReceipt<T> {
  readonly hash: string;
  readonly value: T;
}

/** Input for `createDeal`. The payer is always the connected wallet. */
export interface CreateDealInput {
  readonly payee: string;
  readonly arbiter: string;
  readonly amount: bigint;
  readonly deadline: bigint;
}

/** Typed facade over the Orinex `primary` escrow contract. */
export interface ConsoleClient {
  readonly env: AppEnv;
  getConfig(): Promise<ProtocolConfig>;
  getDealCount(): Promise<DealId>;
  getDeal(dealId: DealId): Promise<Deal>;
  createDeal(
    signer: Signer,
    input: CreateDealInput,
    options?: ActionOptions,
  ): Promise<ActionReceipt<DealId>>;
  fundDeal(
    signer: Signer,
    dealId: DealId,
    options?: ActionOptions,
  ): Promise<ActionReceipt<void>>;
  release(
    signer: Signer,
    dealId: DealId,
    options?: ActionOptions,
  ): Promise<ActionReceipt<void>>;
  refund(
    signer: Signer,
    dealId: DealId,
    options?: ActionOptions,
  ): Promise<ActionReceipt<void>>;
  raiseDispute(
    signer: Signer,
    dealId: DealId,
    options?: ActionOptions,
  ): Promise<ActionReceipt<void>>;
  resolveDispute(
    signer: Signer,
    dealId: DealId,
    releaseToPayee: boolean,
    options?: ActionOptions,
  ): Promise<ActionReceipt<void>>;
  refundExpired(
    signer: Signer,
    dealId: DealId,
    options?: ActionOptions,
  ): Promise<ActionReceipt<void>>;
}

/** Error with a message that can be shown to the user as-is. */
export class ActionError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "ActionError";
  }
}

const MAX_U64 = (1n << 64n) - 1n;

/** Readable guidance for each contract error variant (codes 1-12). */
const CONTRACT_ERROR_HINTS: Readonly<Record<string, string>> = {
  AlreadyInitialized: "This contract is already initialized.",
  NotInitialized: "This contract has not been initialized yet. Its admin must initialize it before use.",
  InvalidFeeBps: "The fee must be between 0 and 1,000 basis points (10%).",
  InvalidAmount: "Enter an amount greater than zero.",
  InvalidDeadline: "The deadline must be in the future.",
  InvalidParty: "Payer, payee, and arbiter must be three different addresses.",
  DealNotFound: "No deal exists with that ID. Check the ID and try again.",
  InvalidStatus:
    "This deal is not in a state that allows that action. Reload the deal to see its current status.",
  ArithmeticOverflow: "The amount is too large for the contract to process.",
  DealExpired: "The deadline has passed. This deal can no longer be funded.",
  DealNotExpired: "The deadline has not passed yet. Try again after the deadline.",
  Unauthorized:
    "The connected wallet is not allowed to do this action for this deal. Connect the wallet that has the required role.",
};

const WALLET_DECLINED_PATTERN =
  /declin|denied|reject|cancel|user (?:abort|refus)/i;

function errorMessageOf(error: unknown): string | undefined {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  if (typeof error === "object" && error !== null) {
    const record = error as Record<string, unknown>;
    if (typeof record.message === "string") {
      return record.message;
    }
    if ("error" in record) {
      return errorMessageOf(record.error);
    }
    if ("cause" in record) {
      return errorMessageOf(record.cause);
    }
  }
  return undefined;
}

/** Convert any thrown value into an {@link ActionError}. */
export function toActionError(error: unknown): ActionError {
  if (error instanceof ActionError) {
    return error;
  }

  const contractError = parseContractError(error);
  if (contractError !== undefined) {
    return new ActionError(
      CONTRACT_ERROR_HINTS[contractError.variant] ?? contractError.message,
      { cause: error },
    );
  }

  const raw = errorMessageOf(error)?.trim() ?? "";
  if (raw !== "" && WALLET_DECLINED_PATTERN.test(raw)) {
    return new ActionError(
      "The wallet did not sign the transaction. No funds moved.",
      { cause: error },
    );
  }
  return new ActionError(
    raw !== ""
      ? raw
      : "The request failed. Check your network connection and try again.",
    { cause: error },
  );
}

/** Readable message for any error. */
export function actionErrorMessage(error: unknown): string {
  return toActionError(error).message;
}

function isResult<T = unknown>(value: unknown): value is Result<T, SdkContractError> {
  return (
    typeof value === "object" &&
    value !== null &&
    "isOk" in value &&
    typeof (value as { isOk?: unknown }).isOk === "function"
  );
}

function unwrapResult<T>(result: PrimaryResult<T>): T {
  if (result.isOk()) {
    return result.unwrap();
  }
  throw toActionError(result.unwrapErr());
}

function assertDealId(dealId: DealId): DealId {
  if (typeof dealId !== "bigint" || dealId < 0n || dealId > MAX_U64) {
    throw new ActionError("Deal ID must be a whole number in the unsigned 64-bit range.");
  }
  return dealId;
}

function normalizeDeal(deal: Deal): Deal {
  const status = deal.status as number;
  if (!Object.hasOwn(DEAL_STATUS_NAMES, status)) {
    throw new ActionError(`Unknown deal status: ${String(status)}`);
  }
  return { ...deal, status: status as DealStatus };
}

function signerMethodOptions(signer: Signer): MethodOptions {
  return {
    publicKey: signer.address,
    signTransaction: signer.signTransaction,
    signAuthEntry: signer.signAuthEntry,
  };
}

/**
 * Create the console's typed client from validated environment values.
 *
 * Creating the client loads the contract spec from the configured RPC, so it
 * is asynchronous. Reads need no signer; writes pass their signer per call.
 */
export async function createConsoleClient(env: AppEnv): Promise<ConsoleClient> {
  let contract: PrimaryContractClient;
  try {
    contract = await createPrimaryContractClient({
      contractId: env.contractId,
      rpcUrl: env.rpcUrl,
      networkPassphrase: env.networkPassphrase,
    });
  } catch (error) {
    throw toActionError(error);
  }

  async function read<T>(
    call: () => Promise<AssembledTransaction<PrimaryResult<T>>>,
  ): Promise<T> {
    try {
      const tx = await call();
      return unwrapResult(tx.result);
    } catch (error) {
      throw toActionError(error);
    }
  }

  async function readBare<T>(
    call: () => Promise<AssembledTransaction<T>>,
  ): Promise<T> {
    try {
      const tx = await call();
      const result: unknown = tx.result;
      return isResult(result) ? (unwrapResult(result) as T) : (result as T);
    } catch (error) {
      throw toActionError(error);
    }
  }

  async function submit<T>(
    call: () => Promise<AssembledTransaction<PrimaryResult<T>>>,
    options?: ActionOptions,
  ): Promise<ActionReceipt<T>> {
    let tx: AssembledTransaction<PrimaryResult<T>>;
    try {
      options?.onPhase?.("simulating");
      tx = await call();
      const simulated: unknown = tx.result;
      if (isResult(simulated) && simulated.isErr()) {
        throw toActionError(simulated.unwrapErr());
      }
    } catch (error) {
      throw toActionError(error);
    }

    try {
      options?.onPhase?.("signing");
      await tx.sign();
    } catch (error) {
      throw toActionError(error);
    }

    let sent: SentTransaction<PrimaryResult<T>>;
    try {
      options?.onPhase?.("submitting");
      const watcher: Watcher = {
        onSubmitted: () => options?.onPhase?.("confirming"),
        onProgress: () => options?.onPhase?.("confirming"),
      };
      sent = await tx.send(watcher);
    } catch (error) {
      throw toActionError(error);
    }

    const hash =
      sent.sendTransactionResponse?.hash ?? sent.getTransactionResponse?.txHash;
    if (typeof hash !== "string" || hash.length === 0) {
      throw new ActionError(
        "The network did not return a transaction hash. Check a block explorer before you retry.",
      );
    }

    try {
      const result: unknown = sent.result;
      const value = isResult(result)
        ? (unwrapResult(result) as T)
        : (result as T);
      return { hash, value };
    } catch (error) {
      throw toActionError(error);
    }
  }

  async function submitVoid(
    call: () => Promise<AssembledTransaction<PrimaryResult<null>>>,
    options?: ActionOptions,
  ): Promise<ActionReceipt<void>> {
    const { hash } = await submit(call, options);
    return { hash, value: undefined };
  }

  return {
    env,

    getConfig() {
      return read(() => contract.get_config());
    },

    async getDeal(dealId) {
      const id = assertDealId(dealId);
      const deal = await read(() => contract.get_deal({ deal_id: id }));
      return normalizeDeal(deal);
    },

    getDealCount() {
      return readBare(() => contract.get_deal_count());
    },

    createDeal(signer, input, options) {
      const params = signerMethodOptions(signer);
      return submit(
        () =>
          contract.create_deal(
            {
              payer: signer.address,
              payee: input.payee,
              arbiter: input.arbiter,
              amount: input.amount,
              deadline: input.deadline,
            },
            params,
          ),
        options,
      );
    },

    fundDeal(signer, dealId, options) {
      const id = assertDealId(dealId);
      const params = signerMethodOptions(signer);
      return submitVoid(
        () => contract.fund_deal({ payer: signer.address, deal_id: id }, params),
        options,
      );
    },

    release(signer, dealId, options) {
      const id = assertDealId(dealId);
      const params = signerMethodOptions(signer);
      return submitVoid(
        () => contract.release({ payer: signer.address, deal_id: id }, params),
        options,
      );
    },

    refund(signer, dealId, options) {
      const id = assertDealId(dealId);
      const params = signerMethodOptions(signer);
      return submitVoid(
        () => contract.refund({ payee: signer.address, deal_id: id }, params),
        options,
      );
    },

    raiseDispute(signer, dealId, options) {
      const id = assertDealId(dealId);
      const params = signerMethodOptions(signer);
      return submitVoid(
        () => contract.raise_dispute({ caller: signer.address, deal_id: id }, params),
        options,
      );
    },

    resolveDispute(signer, dealId, releaseToPayee, options) {
      const id = assertDealId(dealId);
      const params = signerMethodOptions(signer);
      return submitVoid(
        () =>
          contract.resolve_dispute(
            { deal_id: id, release_to_payee: releaseToPayee },
            params,
          ),
        options,
      );
    },

    refundExpired(signer, dealId, options) {
      const id = assertDealId(dealId);
      const params = signerMethodOptions(signer);
      return submitVoid(
        () =>
          contract.refund_expired({ payer: signer.address, deal_id: id }, params),
        options,
      );
    },
  };
}
