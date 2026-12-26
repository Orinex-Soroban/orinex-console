import { useEffect, useRef, useState } from "react";

import { AlertIcon, CheckIcon, CopyIcon } from "./icons";

type CopyState = "idle" | "copied" | "failed";

export interface CopyButtonProps {
  /** Text placed on the clipboard. */
  readonly text: string;
  /** Accessible name for the button, for example "Copy payer address". */
  readonly label: string;
  readonly className?: string;
}

/** Small icon button that copies text and confirms with a tooltip. */
export function CopyButton({ text, label, className }: CopyButtonProps) {
  const [state, setState] = useState<CopyState>("idle");
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  async function handleCopy(): Promise<void> {
    let next: CopyState = "copied";
    try {
      if (navigator.clipboard === undefined) {
        throw new Error("Clipboard API is not available");
      }
      await navigator.clipboard.writeText(text);
    } catch {
      next = "failed";
    }

    setState(next);
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = window.setTimeout(() => setState("idle"), 1600);
  }

  const classes = className === undefined
    ? "icon-btn copy-btn"
    : `icon-btn copy-btn ${className}`;

  return (
    <button
      type="button"
      className={classes}
      onClick={() => void handleCopy()}
      aria-label={state === "copied" ? `${label} (copied)` : label}
      title={label}
    >
      {state === "copied" ? (
        <CheckIcon />
      ) : state === "failed" ? (
        <AlertIcon />
      ) : (
        <CopyIcon />
      )}
      <span
        className={`copy-tip${state === "failed" ? " copy-tip-error" : ""}${
          state !== "idle" ? " is-visible" : ""
        }`}
        aria-hidden="true"
      >
        {state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : ""}
      </span>
      <span className="sr-only" role="status" aria-live="polite">
        {state === "copied"
          ? "Copied to clipboard"
          : state === "failed"
            ? "Copy failed"
            : ""}
      </span>
    </button>
  );
}
