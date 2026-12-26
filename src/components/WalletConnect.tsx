import { useEffect, useRef, useState } from "react";

import { CopyButton } from "./CopyButton";
import { AlertIcon, WalletIcon } from "./icons";
import type { AppEnv } from "../lib/env";
import { shortenMiddle } from "../lib/format";
import { connectWallet, restoreWallet } from "../lib/wallet";

export interface WalletConnectProps {
  readonly env: AppEnv;
  /** Connected account address, or `null` when no wallet is connected. */
  readonly address: string | null;
  /** Called with the account address on connect, or `null` on disconnect. */
  readonly onAddressChange: (address: string | null) => void;
}

type Mode = "idle" | "restoring" | "connecting";

/**
 * Wallet connection control.
 *
 * Tries to restore an already-approved Freighter connection on first load.
 * All wallet calls stay in `src/lib/wallet.ts`; this view only shows state.
 */
export function WalletConnect({
  env,
  address,
  onAddressChange,
}: WalletConnectProps) {
  const [mode, setMode] = useState<Mode>("idle");
  const [error, setError] = useState<string | null>(null);
  const skipRestoreRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (address !== null || skipRestoreRef.current) {
      return;
    }

    let cancelled = false;
    setMode("restoring");
    restoreWallet(env)
      .then((connection) => {
        if (cancelled || connection === null) {
          return;
        }
        if (mountedRef.current) {
          onAddressChange(connection.address);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled && mountedRef.current) {
          setMode((current) => (current === "restoring" ? "idle" : current));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [address, env, onAddressChange]);

  async function handleConnect(): Promise<void> {
    setError(null);
    setMode("connecting");
    try {
      const connection = await connectWallet(env);
      if (!mountedRef.current) {
        return;
      }
      skipRestoreRef.current = false;
      onAddressChange(connection.address);
    } catch (caught) {
      if (mountedRef.current) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Could not connect the wallet. Try again.",
        );
      }
    } finally {
      if (mountedRef.current) {
        setMode("idle");
      }
    }
  }

  function handleDisconnect(): void {
    skipRestoreRef.current = true;
    setError(null);
    onAddressChange(null);
  }

  const busy = mode !== "idle";

  return (
    <div className="wallet-connect">
      {address === null ? (
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => void handleConnect()}
          disabled={busy}
        >
          {mode === "connecting" ? (
            <>
              <span className="spinner" aria-hidden="true" />
              Connecting…
            </>
          ) : mode === "restoring" ? (
            <>
              <span className="spinner" aria-hidden="true" />
              Checking wallet…
            </>
          ) : (
            <>
              <WalletIcon />
              Connect Freighter
            </>
          )}
        </button>
      ) : (
        <div className="wallet-chip">
          <span className="wallet-status" aria-hidden="true" />
          <span className="sr-only">Connected wallet:</span>
          <span className="wallet-address mono" title={address}>
            {shortenMiddle(address, 4, 4)}
          </span>
          <CopyButton text={address} label="Copy wallet address" />
          <button
            type="button"
            className="wallet-disconnect"
            onClick={handleDisconnect}
          >
            Disconnect
          </button>
        </div>
      )}
      {error !== null && (
        <p className="header-alert" role="alert">
          <AlertIcon />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
