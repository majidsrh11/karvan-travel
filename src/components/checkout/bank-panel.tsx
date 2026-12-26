"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";

/**
 * Bank-transfer instructions (brief §8.15). Each value is copyable, because that
 * is the only interaction a bank-transfer panel needs — the reference is what
 * makes the payment match up.
 */
export function BankPanel({
  labels,
  reference,
  amountLabel,
  copied,
  onCopy,
}: {
  labels: {
    title: string;
    lede: string;
    name: string;
    iban: string;
    swift: string;
    reference: string;
    amount: string;
    copy: string;
    copied: string;
  };
  reference: string;
  amountLabel: string;
  copied: string | null;
  onCopy: (value: string, key: string) => void;
}) {
  const rows = [
    { key: "beneficiary", label: labels.name, value: "Karvan Journeys Ltd", mono: false },
    { key: "iban", label: labels.iban, value: "GB33 BUKB 2020 1545 5500 01", mono: true },
    { key: "swift", label: labels.swift, value: "BUKBGB22", mono: true },
    { key: "ref", label: labels.reference, value: `KRN-${reference}`, mono: true },
  ];

  return (
    <div className="mt-4 rounded-[var(--radius-card)] border border-border bg-card p-4">
      <h2 className="font-sans text-sm font-semibold">{labels.title}</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">{labels.lede}</p>
      <dl className="mt-3 space-y-2 font-sans text-sm">
        {rows.map((row) => (
          <div key={row.key} className="flex items-center justify-between gap-3">
            <dt className="shrink-0 text-muted-foreground">{row.label}</dt>
            <dd className="flex min-w-0 items-center gap-2">
              <span
                className={row.mono ? "truncate font-mono text-xs" : "truncate text-xs"}
                dir="ltr"
              >
                {row.value}
              </span>
              <button
                type="button"
                onClick={() => onCopy(row.value, row.key)}
                aria-label={`${labels.copy}: ${row.label}`}
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-border hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
              >
                {copied === row.key ? (
                  <Check className="size-3" aria-hidden="true" />
                ) : (
                  <Copy className="size-3" aria-hidden="true" />
                )}
              </button>
            </dd>
          </div>
        ))}
        <div className="flex items-center justify-between gap-3 border-t border-border pt-2">
          <dt className="text-muted-foreground">{labels.amount}</dt>
          <dd className="tabular font-semibold">{amountLabel}</dd>
        </div>
      </dl>
    </div>
  );
}
