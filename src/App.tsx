import { useCallback, useMemo, useState } from "react";

import type { DealId } from "@orinex-soroban/client";

import { ActionForm } from "./components/ActionForm";
import { ContractStatus } from "./components/ContractStatus";
import { WalletConnect } from "./components/WalletConnect";
import { useContractData } from "./hooks/useContractData";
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

  return (
    <>
      <header className="app-header">
        <div>
          <h1>Orinex Console</h1>
          <p className="subtitle">
            Inspect escrow deals and send signed actions on {env.network}.
          </p>
        </div>
        <WalletConnect
          env={env}
          address={address}
          onAddressChange={setAddress}
        />
      </header>

      <main>
        <ContractStatus
          env={env}
          summary={summary}
          deal={deal}
          requestedDealId={requestedDealId}
          onLoadDeal={loadDeal}
          onReloadDeal={reloadDeal}
          onReloadSummary={reloadSummary}
        />
        <ActionForm
          env={env}
          address={address}
          signer={signer}
          deal={deal.data}
          onDealChanged={handleDealChanged}
        />
      </main>
    </>
  );
}

export default App;
