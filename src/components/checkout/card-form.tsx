"use client";

import * as React from "react";
import { Field, Input } from "@/components/ui/input";
import { cardBrand, formatCardNumber } from "@/lib/checkout/steps";
import { CardPreview, formatExpiry } from "./card-preview";

/**
 * The card form half of the payment step (brief §8.15): number, name, expiry,
 * CVC with brand detection, and the live preview that flips to its back while the
 * CVC has focus. Field ids are fixed (`card-number`, …) so a QA script and a
 * password manager can both find them.
 */
/**
 * Field clones its direct child to add `id`, `aria-describedby` and `invalid`.
 * The number input needs a wrapper for the brand badge, so this component passes
 * those props through to the real `<input>` instead of a `<div>`.
 */
function NumberInput({
  brandLabel,
  ...props
}: React.ComponentProps<typeof Input> & { brandLabel: string }) {
  return (
    <div className="relative">
      <Input {...props} />
      <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center font-sans text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        {brandLabel}
      </span>
    </div>
  );
}

export function CardForm({
  number,
  name,
  expiry,
  cvc,
  onChange,
  errors,
  translateError,
  labels,
}: {
  number: string;
  name: string;
  expiry: string;
  cvc: string;
  onChange: (patch: { cardNumber?: string; cardName?: string; cardExpiry?: string; cardCvc?: string }) => void;
  errors: Record<string, string>;
  translateError: (code: string) => string;
  labels: {
    number: string;
    name: string;
    expiry: string;
    cvc: string;
    hint: string;
    brands: { visa: string; mastercard: string; amex: string; unknown: string };
  };
}) {
  const [flipped, setFlipped] = React.useState(false);
  const brand = cardBrand(number);
  const err = (key: string) => (errors[key] ? translateError(errors[key]) : undefined);

  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,1fr)_260px]">
      <div className="order-2 flex flex-col gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4 sm:order-1">
        <Field label={labels.number} htmlFor="card-number" required error={err("cardNumber")}>
          <NumberInput
            dir="ltr"
            inputMode="numeric"
            autoComplete="cc-number"
            placeholder="4242 4242 4242 4242"
            className="pe-20 font-mono"
            brandLabel={labels.brands[brand]}
            value={number}
            onFocus={() => setFlipped(false)}
            onChange={(event) => onChange({ cardNumber: formatCardNumber(event.target.value) })}
          />
        </Field>

        <Field label={labels.name} htmlFor="card-name" required error={err("cardName")}>
          <Input
            autoComplete="cc-name"
            className="uppercase"
            value={name}
            onFocus={() => setFlipped(false)}
            onChange={(event) => onChange({ cardName: event.target.value })}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label={labels.expiry} htmlFor="card-expiry" required error={err("cardExpiry")}>
            <Input
              dir="ltr"
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="MM/YY"
              className="font-mono"
              value={expiry}
              onFocus={() => setFlipped(false)}
              onChange={(event) => onChange({ cardExpiry: formatExpiry(event.target.value) })}
            />
          </Field>
          <Field label={labels.cvc} htmlFor="card-cvc" required error={err("cardCvc")}>
            <Input
              dir="ltr"
              inputMode="numeric"
              autoComplete="cc-csc"
              placeholder="123"
              className="font-mono"
              value={cvc}
              onFocus={() => setFlipped(true)}
              onBlur={() => setFlipped(false)}
              onChange={(event) =>
                onChange({ cardCvc: event.target.value.replace(/\D/gu, "").slice(0, 4) })
              }
            />
          </Field>
        </div>

        <p className="text-[11px] text-muted-foreground">{labels.hint}</p>
      </div>

      <CardPreview
        flipped={flipped}
        number={number}
        name={name}
        expiry={expiry}
        cvc={cvc}
        brandLabel={labels.brands[brand]}
      />
    </div>
  );
}
