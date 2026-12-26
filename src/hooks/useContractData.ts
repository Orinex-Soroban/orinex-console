/**
 * Reads contract state for the console.
 *
 * Creates one typed client for the validated environment, loads the protocol
 * config and deal count, and loads a single deal on request. Late responses
 * from an older request are ignored.
 */
import { useCallback, useEffect, useRef, useState } from "react";

import type {
  Config as ProtocolConfig,
  Deal,
  DealId,
} from "@orinex-soroban/client";

import {
  actionErrorMessage,
  createConsoleClient,
  type ConsoleClient,
} from "../lib/client";
import type { AppEnv } from "../lib/env";

/** Protocol config plus the number of deals created so far. */
export interface ContractSummary {
  readonly config: ProtocolConfig;
  readonly dealCount: DealId;
}

/** State of one async read. */
export interface ResourceState<T> {
  readonly status: "idle" | "loading" | "ready" | "error";
  readonly data: T | null;
  readonly error: string | null;
}

export interface UseContractDataResult {
  readonly summary: ResourceState<ContractSummary>;
  readonly deal: ResourceState<Deal>;
  /** Deal ID of the latest lookup, including while it is loading. */
  readonly requestedDealId: DealId | null;
  readonly reloadSummary: () => void;
  readonly reloadDeal: () => void;
  readonly loadDeal: (dealId: DealId) => void;
}

const IDLE_STATE: ResourceState<never> = Object.freeze({
  status: "idle",
  data: null,
  error: null,
});

/**
 * Hook for reading Orinex contract state.
 *
 * The client is created lazily on the first read. A failed client creation is
 * not cached, so "Refresh" or a new lookup tries again.
 */
export function useContractData(env: AppEnv): UseContractDataResult {
  const clientRef = useRef<{
    readonly env: AppEnv;
    readonly promise: Promise<ConsoleClient>;
  } | null>(null);

  const [summary, setSummary] = useState<ResourceState<ContractSummary>>(IDLE_STATE);
  const [deal, setDeal] = useState<ResourceState<Deal>>(IDLE_STATE);
  const [requestedDealId, setRequestedDealId] = useState<DealId | null>(null);

  const summaryRequestRef = useRef(0);
  const dealRequestRef = useRef(0);
  const lastDealIdRef = useRef<DealId | null>(null);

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

  const reloadSummary = useCallback((): void => {
    const requestId = ++summaryRequestRef.current;
    setSummary((previous) => ({
      status: "loading",
      data: previous.data,
      error: null,
    }));

    void getClient()
      .then(async (client) => {
        const [config, dealCount] = await Promise.all([
          client.getConfig(),
          client.getDealCount(),
        ]);
        return { config, dealCount };
      })
      .then((loaded) => {
        if (requestId !== summaryRequestRef.current) {
          return;
        }
        setSummary({ status: "ready", data: loaded, error: null });
      })
      .catch((error: unknown) => {
        if (requestId !== summaryRequestRef.current) {
          return;
        }
        setSummary({
          status: "error",
          data: null,
          error: actionErrorMessage(error),
        });
      });
  }, [getClient]);

  const loadDeal = useCallback(
    (dealId: DealId): void => {
      lastDealIdRef.current = dealId;
      setRequestedDealId(dealId);
      const requestId = ++dealRequestRef.current;
      setDeal((previous) => ({
        status: "loading",
        data: previous.data !== null && previous.data.id === dealId ? previous.data : null,
        error: null,
      }));

      void getClient()
        .then((client) => client.getDeal(dealId))
        .then((loaded) => {
          if (requestId !== dealRequestRef.current) {
            return;
          }
          setDeal({ status: "ready", data: loaded, error: null });
        })
        .catch((error: unknown) => {
          if (requestId !== dealRequestRef.current) {
            return;
          }
          setDeal({
            status: "error",
            data: null,
            error: actionErrorMessage(error),
          });
        });
    },
    [getClient],
  );

  const reloadDeal = useCallback((): void => {
    const dealId = lastDealIdRef.current;
    if (dealId !== null) {
      loadDeal(dealId);
    }
  }, [loadDeal]);

  useEffect(() => {
    lastDealIdRef.current = null;
    setRequestedDealId(null);
    setDeal(IDLE_STATE);
    reloadSummary();

    return () => {
      summaryRequestRef.current += 1;
      dealRequestRef.current += 1;
    };
  }, [env, reloadSummary]);

  return {
    summary,
    deal,
    requestedDealId,
    reloadSummary,
    reloadDeal,
    loadDeal,
  };
}
