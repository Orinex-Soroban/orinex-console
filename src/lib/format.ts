import type { Deal } from "@orinex-soroban/client";

/** Role of a connected address in a deal. */
export type DealRole = "Payer" | "Payee" | "Arbiter";

/** Shorten an address or hash in the middle without changing the ends. */
export function shortenMiddle(value: string, lead = 5, tail = 4): string {
  if (value.length <= lead + tail + 1) {
    return value;
  }
  return `${value.slice(0, lead)}…${value.slice(-tail)}`;
}

/** Return the connected wallet's role in a deal, or `null` for an observer. */
export function roleInDeal(
  address: string | null,
  deal: Pick<Deal, "payer" | "payee" | "arbiter">,
): DealRole | null {
  if (address === null) {
    return null;
  }
  if (address === deal.payer) {
    return "Payer";
  }
  if (address === deal.payee) {
    return "Payee";
  }
  if (address === deal.arbiter) {
    return "Arbiter";
  }
  return null;
}

/** Format fee basis points as a percentage, for example `2.5%`. */
export function formatFeePercent(feeBps: number): string {
  const percent = feeBps / 100;
  return `${percent.toLocaleString(undefined, { maximumFractionDigits: 2 })}%`;
}

/** Format fee basis points with the raw value, for example `2.5% · 250 bps`. */
export function formatFeeWithBps(feeBps: number): string {
  return `${formatFeePercent(feeBps)} · ${feeBps} bps`;
}

/** Format a Unix timestamp in seconds as a local date and time. */
export function formatTimestamp(unixSeconds: bigint): string {
  const milliseconds = Number(unixSeconds) * 1000;
  const date = new Date(milliseconds);
  if (!Number.isFinite(milliseconds) || Number.isNaN(date.getTime())) {
    return `${unixSeconds.toString()} unix seconds`;
  }
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/** Format a deadline as "in 2d 4h" or "3h ago". */
export function formatRelativeDeadline(
  unixSeconds: bigint,
  nowMs: number = Date.now(),
): string {
  const targetMs = Number(unixSeconds) * 1000;
  if (!Number.isFinite(targetMs)) {
    return "unknown";
  }

  const diff = targetMs - nowMs;
  const absolute = Math.abs(diff);
  const totalMinutes = Math.floor(absolute / 60_000);
  const days = Math.floor(totalMinutes / 1_440);
  const hours = Math.floor((totalMinutes % 1_440) / 60);
  const minutes = totalMinutes % 60;

  const parts: string[] = [];
  if (days > 0) {
    parts.push(`${days}d`);
  }
  if (hours > 0) {
    parts.push(`${hours}h`);
  }
  if (days === 0 && minutes > 0) {
    parts.push(`${minutes}m`);
  }

  const span = parts.length === 0 ? "under a minute" : parts.slice(0, 2).join(" ");
  return diff >= 0 ? `in ${span}` : `${span} ago`;
}
