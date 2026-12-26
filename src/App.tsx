import { useCallback, useMemo, useState } from "react";

import type { DealId } from "@orinex-soroban/client";

import { ActionForm } from "./components/ActionForm";
import { CopyButton } from "./components/CopyButton";
import { ContractStatus } from "./components/ContractStatus";
import { BrandMark } from "./components/icons";
import { WalletConnect } from "./components/WalletConnect";
import { useContractData } from "./hooks/useContractData";
import { formatFeePercent, shortenMiddle } from "./lib/format";
import type { AppEnv } from "./lib/env";
import { createWalletSigner } from "./lib/wallet";

export interface AppProps {
  readonly env: AppEnv;
}

/**
 * Console shell: wallet header, read-only contract state, and action forms.
 *
 * The connected address lives here so the status view and action form agree on
 * who is connected. Signing stays in `src/lib/wallet.ts`.
 */
export function App({ env }: AppProps) {
  const [address, setAddress] = useState<string | null>(null);
  const signer = useMemo(
    () => (address === null ? null : createWalletSigner(env, address)),
    [env, address],
  );

  const {
    summary,
    deal,
    requestedDealId,
    reloadSummary,
    reloadDeal,
    loadDeal,
  } = useContractData(env);

  const handleDealChanged = useCallback(
    (changedDealId?: DealId) => {
      reloadSummary();
      if (changedDealId !== undefined) {
        loadDeal(changedDealId);
      } else {
        reloadDeal();
      }
    },
    [loadDeal, reloadDeal, reloadSummary],
  );

  const snapshot = summary.data;
  const snapshotNote =
    summary.status === "error"
      ? "Could not read contract state right now."
      : summary.status === "loading"
        ? snapshot === null
          ? "Reading contract state…"
          : "Refreshing contract state…"
        : snapshot !== null
          ? "Read directly from the contract on Soroban RPC."
          : "No contract state loaded yet.";

  return (
    <>
      <a className="skip-link" href="#workspace">
        Skip to console
      </a>

      <header className="site-header">
        <div className="shell header-inner">
          <a className="brand" href="#top" aria-label="Orinex Console">
            <BrandMark className="brand-mark" />
            <span className="brand-name">orinex</span>
            <span className="brand-sub">console</span>
          </a>
          <div className="header-right">
            <span className="network-chip">
              <span className="network-dot" aria-hidden="true" />
              {env.network}
            </span>
            <WalletConnect
              env={env}
              address={address}
              onAddressChange={setAddress}
            />
          </div>
        </div>
      </header>

      <main id="top">
        <div className="shell">
          <section className="hero">
            <div className="hero-copy rise">
              <p className="eyebrow">
                <span className="eyebrow-dot" aria-hidden="true" />
                Escrow console
              </p>
              <h1 className="hero-title">
                Agreements,
                <br />
                <em>in escrow.</em>
              </h1>
              <p className="hero-lede">
                Inspect live deals and send signed actions on the Orinex escrow
                contract on {env.network}. Every value on this page is read from
                the contract.
              </p>
            </div>

            <aside className="snapshot rise rise-2" aria-label="Live contract snapshot">
              <div className="snapshot-top">
                <p className="eyebrow eyebrow-light">
                  <span className="live-dot" aria-hidden="true" />
                  Live snapshot
                </p>
                <span className="snapshot-net">{env.network}</span>
              </div>
              <div className="snapshot-metrics">
                <div className="snapshot-metric">
                  <span className="snapshot-label">Deals created</span>
                  <span
                    className={`snapshot-value${
                      snapshot === null ? " snapshot-value-muted" : ""
                    }`}
                  >
                    {snapshot === null ? "—" : snapshot.dealCount.toString()}
                  </span>
                </div>
                <div className="snapshot-metric">
                  <span className="snapshot-label">Protocol fee</span>
                  <span
                    className={`snapshot-value${
                      snapshot === null ? " snapshot-value-muted" : ""
                    }`}
                  >
                    {snapshot === null
                      ? "—"
                      : formatFeePercent(snapshot.config.fee_bps)}
                  </span>
                </div>
              </div>
              <div className="snapshot-foot">
                <span className="snapshot-label">Contract</span>
                <div className="snapshot-contract">
                  <span className="mono" title={env.contractId}>
                    {shortenMiddle(env.contractId, 6, 4)}
                  </span>
                  <CopyButton
                    text={env.contractId}
                    label="Copy contract ID"
                  />
                </div>
              </div>
              <p className="snapshot-note" role="status">
                {snapshotNote}
              </p>
            </aside>
          </section>

          <div className="workspace" id="workspace">
            <div className="workspace-main rise rise-1">
              <ContractStatus
                env={env}
                address={address}
                summary={summary}
                deal={deal}
                requestedDealId={requestedDealId}
                onLoadDeal={loadDeal}
                onReloadDeal={reloadDeal}
                onReloadSummary={reloadSummary}
              />
            </div>
            <div className="workspace-side rise rise-3">
              <ActionForm
                env={env}
                address={address}
                signer={signer}
                deal={deal.data}
                onDealChanged={handleDealChanged}
              />
            </div>
          </div>
        </div>
      </main>

      <footer className="site-footer">
        <div className="shell footer-inner">
          <div className="footer-brand">
            <BrandMark className="brand-mark brand-mark-sm" />
            <span>
              <strong>orinex</strong>{" "}
              <span className="muted">/ console</span>
            </span>
            <span className="footer-note">
              Unaudited testnet software. Review every transaction in Freighter
              before you sign.
            </span>
          </div>
          <nav className="footer-links" aria-label="Project repositories">
            <a
              href="https://github.com/Orinex-Soroban/orinex-core"
              target="_blank"
              rel="noreferrer"
            >
              orinex-core
            </a>
            <a
              href="https://github.com/Orinex-Soroban/orinex-client"
              target="_blank"
              rel="noreferrer"
            >
              orinex-client
            </a>
            <a
              href="https://github.com/Orinex-Soroban/orinex-relay"
              target="_blank"
              rel="noreferrer"
            >
              orinex-relay
            </a>
          </nav>
        </div>
      </footer>
    </>
  );
}

export default App;
