/**
 * Freighter wallet connection and signing helpers.
 *
 * All wallet interaction stays in this module: the UI connects through
 * {@link connectWallet} and signs through the {@link Signer} built by
 * {@link createWalletSigner}. Signing always uses the app's validated network
 * passphrase and connected address.
 */
import {
  getAddress as freighterGetAddress,
  getNetwork as freighterGetNetwork,
  isConnected as freighterIsConnected,
  requestAccess as freighterRequestAccess,
  signAuthEntry as freighterSignAuthEntry,
  signTransaction as freighterSignTransaction,
} from "@stellar/freighter-api";
import { StrKey } from "@stellar/stellar-sdk";
import type {
  SignAuthEntry,
  SignTransaction,
  Signer,
} from "@stellar/stellar-sdk/contract";

import type { AppEnv } from "./env";

/** A connected wallet account. */
export interface WalletConnection {
  readonly address: string;
}

/** Error with a message that can be shown to the user as-is. */
export class WalletError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "WalletError";
  }
}

const WALLET_DECLINED_PATTERN =
  /declin|denied|reject|cancel|user (?:abort|refus)/i;

function errorMessageOf(error: unknown): string | undefined {
  if (typeof error === "string") {
    const trimmed = error.trim();
    return trimmed === "" ? undefined : trimmed;
  }
  if (error instanceof Error) {
    return error.message.trim() === "" ? undefined : error.message;
  }
  if (typeof error === "object" && error !== null) {
    const record = error as Record<string, unknown>;
    if (typeof record.message === "string") {
      return errorMessageOf(record.message);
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

function toWalletError(error: unknown, fallback: string): WalletError {
  if (error instanceof WalletError) {
    return error;
  }
  const raw = errorMessageOf(error);
  if (raw !== undefined && WALLET_DECLINED_PATTERN.test(raw)) {
    return new WalletError(
      "The request was declined in Freighter. No funds moved.",
      { cause: error },
    );
  }
  return new WalletError(raw ?? fallback, { cause: error });
}

function isValidAccount(address: string): boolean {
  return StrKey.isValidEd25519PublicKey(address);
}

async function readWalletNetwork(env: AppEnv): Promise<void> {
  let result;
  try {
    result = await freighterGetNetwork();
  } catch (error) {
    throw toWalletError(
      error,
      "Could not read the active network from Freighter. Unlock Freighter and try again.",
    );
  }
  if (result.error !== undefined) {
    throw toWalletError(
      result.error,
      "Could not read the active network from Freighter. Unlock Freighter and try again.",
    );
  }
  if (result.networkPassphrase !== env.networkPassphrase) {
    throw new WalletError(
      `Freighter is on a different Stellar network. Switch it to ${env.network} and try again.`,
    );
  }
}

/**
 * Restore a connection that Freighter already approved, without a popup.
 * Returns `null` when no usable connection exists.
 */
export async function restoreWallet(env: AppEnv): Promise<WalletConnection | null> {
  try {
    const connected = await freighterIsConnected();
    if (connected.error !== undefined || !connected.isConnected) {
      return null;
    }
    const account = await freighterGetAddress();
    if (account.error !== undefined) {
      return null;
    }
    const address = account.address.trim();
    if (!isValidAccount(address)) {
      return null;
    }
    await readWalletNetwork(env);
    return { address };
  } catch {
    return null;
  }
}

/**
 * Ask the user to connect Freighter and check that it uses the app's network.
 *
 * @throws WalletError with a readable message when Freighter is missing,
 *   declines the request, or is on another network.
 */
export async function connectWallet(env: AppEnv): Promise<WalletConnection> {
  let connected;
  try {
    connected = await freighterIsConnected();
  } catch (error) {
    throw toWalletError(
      error,
      "Could not reach Freighter. Reload the page and try again.",
    );
  }
  if (connected.error !== undefined) {
    throw toWalletError(
      connected.error,
      "Could not reach Freighter. Reload the page and try again.",
    );
  }
  if (!connected.isConnected) {
    throw new WalletError(
      "Freighter was not detected. Install the Freighter extension and reload the page.",
    );
  }

  let access;
  try {
    access = await freighterRequestAccess();
  } catch (error) {
    throw toWalletError(
      error,
      "Freighter could not complete the connection request. Try again.",
    );
  }
  if (access.error !== undefined) {
    throw toWalletError(
      access.error,
      "Freighter could not complete the connection request. Try again.",
    );
  }
  const address = access.address.trim();
  if (!isValidAccount(address)) {
    throw new WalletError(
      "Freighter did not return a valid Stellar account address. Unlock Freighter and try again.",
    );
  }

  await readWalletNetwork(env);
  return { address };
}

/**
 * Build an SDK signer for the connected address.
 *
 * Both callbacks ask Freighter to sign for `env.networkPassphrase` and the
 * connected address. Errors become readable {@link WalletError}s.
 */
export function createWalletSigner(env: AppEnv, address: string): Signer {
  const networkPassphrase = env.networkPassphrase;

  const signTransaction: SignTransaction = async (xdr, opts) => {
    if (
      opts?.networkPassphrase !== undefined &&
      opts.networkPassphrase !== networkPassphrase
    ) {
      throw new WalletError(
        "The transaction is for a different Stellar network. Reload the page and try again.",
      );
    }

    let result;
    try {
      result = await freighterSignTransaction(xdr, {
        networkPassphrase,
        address,
      });
    } catch (error) {
      throw toWalletError(
        error,
        "Freighter could not sign the transaction. Unlock Freighter and try again.",
      );
    }
    if (result.error !== undefined) {
      throw toWalletError(result.error, "Freighter did not sign the transaction.");
    }
    if (typeof result.signedTxXdr !== "string" || result.signedTxXdr.length === 0) {
      throw new WalletError("Freighter returned an empty signature. Try again.");
    }
    return {
      signedTxXdr: result.signedTxXdr,
      signerAddress: result.signerAddress || address,
    };
  };

  const signAuthEntry: SignAuthEntry = async (authEntry, opts) => {
    if (
      opts?.networkPassphrase !== undefined &&
      opts.networkPassphrase !== networkPassphrase
    ) {
      throw new WalletError(
        "The authorization request is for a different Stellar network. Reload the page and try again.",
      );
    }

    let result;
    try {
      result = await freighterSignAuthEntry(authEntry, {
        networkPassphrase,
        address,
      });
    } catch (error) {
      throw toWalletError(
        error,
        "Freighter could not sign the authorization entry. Unlock Freighter and try again.",
      );
    }
    if (result.error !== undefined) {
      throw toWalletError(
        result.error,
        "Freighter did not sign the authorization entry.",
      );
    }
    if (typeof result.signedAuthEntry !== "string" || result.signedAuthEntry.length === 0) {
      throw new WalletError(
        "Freighter returned no signed authorization entry. Try again.",
      );
    }
    return {
      signedAuthEntry: result.signedAuthEntry,
      signerAddress: result.signerAddress || address,
    };
  };

  return { address, signTransaction, signAuthEntry };
}
