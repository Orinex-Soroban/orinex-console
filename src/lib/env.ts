/**
 * Validated public environment for the console.
 *
 * Vite exposes variables with the `PUBLIC_` prefix (see `vite.config.ts`) on
 * `import.meta.env`. `loadEnv` checks every value once at startup and never
 * replaces a missing value with a default. Missing or malformed configuration
 * throws {@link EnvError} so the app cannot run against an unintended network.
 */
import { Networks, StrKey } from "@stellar/stellar-sdk";

declare global {
  interface ImportMetaEnv {
    readonly PUBLIC_STELLAR_NETWORK?: string;
    readonly PUBLIC_SOROBAN_RPC_URL?: string;
    readonly PUBLIC_NETWORK_PASSPHRASE?: string;
    readonly PUBLIC_CONTRACT_ID?: string;
    readonly PUBLIC_RELAY_URL?: string;
  }
}

/** Stellar network names accepted by `PUBLIC_STELLAR_NETWORK`. */
export type StellarNetwork = "testnet" | "mainnet";

/** Validated configuration used by the client and the UI. */
export interface AppEnv {
  readonly network: StellarNetwork;
  readonly rpcUrl: string;
  readonly networkPassphrase: string;
  readonly contractId: string;
  /** Optional relay indexer base URL. */
  readonly relayUrl?: string;
}

/** Raw environment map. Values may be undefined or empty. */
export type EnvSource = Readonly<Record<string, string | undefined>>;

const EXPECTED_PASSPHRASE: Readonly<Record<StellarNetwork, string>> = {
  testnet: Networks.TESTNET,
  mainnet: Networks.PUBLIC,
};

/** Error thrown when one or more public environment variables are invalid. */
export class EnvError extends Error {
  readonly problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(
      `Invalid environment configuration:\n${problems
        .map((problem) => `  - ${problem}`)
        .join("\n")}`,
    );
    this.name = "EnvError";
    this.problems = problems;
  }
}

function read(source: EnvSource, name: string): string | undefined {
  const raw = source[name];
  if (raw === undefined) {
    return undefined;
  }
  const trimmed = raw.trim();
  return trimmed === "" ? undefined : trimmed;
}

function isStellarNetwork(value: string): value is StellarNetwork {
  return value === "testnet" || value === "mainnet";
}

function readHttpUrl(
  source: EnvSource,
  name: string,
  options: { required: boolean },
  problems: string[],
): string | undefined {
  const raw = read(source, name);
  if (raw === undefined) {
    if (options.required) {
      problems.push(`${name} is required (set it in your .env file)`);
    }
    return undefined;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      problems.push(`${name} must be an http or https URL (got "${raw}")`);
      return undefined;
    }
    if (parsed.hostname === "") {
      problems.push(`${name} must include a host (got "${raw}")`);
      return undefined;
    }
    return raw;
  } catch {
    problems.push(`${name} is not a valid URL (got "${raw}")`);
    return undefined;
  }
}

/**
 * Validate the public environment and return a frozen config.
 *
 * @throws EnvError when a required variable is missing or any variable is
 *   malformed. All problems are reported in one error.
 */
export function loadEnv(source: EnvSource = import.meta.env): AppEnv {
  const problems: string[] = [];

  const networkRaw = read(source, "PUBLIC_STELLAR_NETWORK");
  let network: StellarNetwork | undefined;
  if (networkRaw === undefined) {
    problems.push('PUBLIC_STELLAR_NETWORK is required (expected "testnet" or "mainnet")');
  } else if (!isStellarNetwork(networkRaw)) {
    problems.push(`PUBLIC_STELLAR_NETWORK must be "testnet" or "mainnet" (got "${networkRaw}")`);
  } else {
    network = networkRaw;
  }

  const rpcUrl = readHttpUrl(
    source,
    "PUBLIC_SOROBAN_RPC_URL",
    { required: true },
    problems,
  );

  const passphraseRaw = read(source, "PUBLIC_NETWORK_PASSPHRASE");
  let networkPassphrase: string | undefined;
  if (passphraseRaw === undefined) {
    problems.push("PUBLIC_NETWORK_PASSPHRASE is required");
  } else if (network !== undefined && passphraseRaw !== EXPECTED_PASSPHRASE[network]) {
    problems.push(
      `PUBLIC_NETWORK_PASSPHRASE does not match PUBLIC_STELLAR_NETWORK "${network}" (expected "${EXPECTED_PASSPHRASE[network]}")`,
    );
  } else {
    networkPassphrase = passphraseRaw;
  }

  const contractIdRaw = read(source, "PUBLIC_CONTRACT_ID");
  let contractId: string | undefined;
  if (contractIdRaw === undefined) {
    problems.push("PUBLIC_CONTRACT_ID is required (deployed Soroban contract id starting with C)");
  } else if (!StrKey.isValidContract(contractIdRaw)) {
    problems.push(`PUBLIC_CONTRACT_ID is not a valid contract id (got "${contractIdRaw}")`);
  } else {
    contractId = contractIdRaw;
  }

  const relayUrl = readHttpUrl(
    source,
    "PUBLIC_RELAY_URL",
    { required: false },
    problems,
  );

  if (
    problems.length > 0 ||
    network === undefined ||
    rpcUrl === undefined ||
    networkPassphrase === undefined ||
    contractId === undefined
  ) {
    throw new EnvError(problems.length > 0 ? problems : ["environment configuration is incomplete"]);
  }

  return Object.freeze({
    network,
    rpcUrl,
    networkPassphrase,
    contractId,
    ...(relayUrl === undefined ? {} : { relayUrl }),
  });
}
