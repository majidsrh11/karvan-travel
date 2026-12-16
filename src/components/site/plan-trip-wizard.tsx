"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { api } from "@/lib/api/client";
import { cn } from "@/lib/cn";

const STEPS = ["destinations", "dates", "travelers", "budget", "contact"] as const;

/**
 * Plan-a-trip wizard (brief §8.7). Five steps with a summary card, validation on
 * each step, and a real submit: the request becomes a Lead in the mock database,
 * so it shows up in the admin pipeline — one journey, not a dead form.
 */
export function PlanTripWizard({ destinations }: { destinations: { id: string; label: string }[] }) {
  const t = useTranslations("planTrip");
  const locale = useLocale();
  const fa = locale === "fa";
  const [step, setStep] = React.useState(0);
  const [state, setState] = React.useState<"idle" | "sending" | "sent">("idle");
  const [picked, setPicked] = React.useState<string[]>([]);
  const [dates, setDates] = React.useState({ from: "", to: "", flexible: true });
  const [travelers, setTravelers] = React.useState({ adults: 2, children: 0 });
  const [budget, setBudget] = React.useState(250000);
  const [contact, setContact] = React.useState({ name: "", email: "", notes: "" });

  const canContinue =
    step === 0
      ? picked.length > 0
      : step === 1
        ? Boolean(dates.flexible || dates.from)
        : step === 2
          ? travelers.adults >= 1
          : step === 3
            ? budget > 0
            : contact.name.trim().length > 1 && /@/.test(contact.email);

  async function submit() {
    setState("sending");
    try {
      await api.leads.create({
        name: contact.name,
        email: contact.email,
        destination: picked
          .map((id) => destinations.find((d) => d.id === id)?.label ?? id)
          .join(", "),
        travelers: travelers.adults + travelers.children,
        budgetCents: budget,
        message: [dates.flexible ? "flexible dates" : `${dates.from} → ${dates.to}`, contact.notes]
          .filter(Boolean)
          .join(" · "),
      });
      setState("sent");
    } catch {
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <p role="status" className="rounded-[var(--radius-card)] border border-success/40 bg-success/10 p-6 font-sans text-base">
        {t("sent")}
      </p>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <form
        className="flex flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (step < STEPS.length - 1) setStep(step + 1);
          else void submit();
        }}
      >
        <div>
          <p className="text-overline text-primary">
            {t("step", { current: step + 1, total: STEPS.length })}
          </p>
          <h2 className="mt-2 font-display text-2xl">{t(STEPS[step])}</h2>
        </div>

        {step === 0 ? (
          <div className="flex flex-wrap gap-2">
            {destinations.map((destination) => {
              const active = picked.includes(destination.id);
              return (
                <button
                  key={destination.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setPicked((previous) =>
                      previous.includes(destination.id)
                        ? previous.filter((id) => id !== destination.id)
                        : [...previous, destination.id],
                    )
                  }
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-sans text-sm",
                    active
                      ? "border-primary bg-primary-soft text-primary"
                      : "border-border text-muted-foreground hover:border-foreground/30",
                  )}
                >
                  {active ? <Check className="size-3.5" aria-hidden="true" /> : null}
                  {destination.label}
                </button>
              );
            })}
          </div>
        ) : null}

        {step === 1 ? (
          <div className="flex flex-col gap-3">
            <label className="flex items-center gap-2 font-sans text-sm">
              <input
                type="checkbox"
                checked={dates.flexible}
                onChange={(event) => setDates({ ...dates, flexible: event.target.checked })}
                className="size-4 accent-[var(--primary)]"
              />
              {fa ? "تاریخ‌ها انعطاف‌پذیر است" : "My dates are flexible"}
            </label>
            {!dates.flexible ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1 font-sans text-sm">
                  <span className="text-muted-foreground">{fa ? "از" : "From"}</span>
                  <input
                    type="date"
                    value={dates.from}
                    onChange={(event) => setDates({ ...dates, from: event.target.value })}
                    className="h-11 rounded-[var(--radius-control)] border border-input bg-card px-3 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                  />
                </label>
                <label className="flex flex-col gap-1 font-sans text-sm">
                  <span className="text-muted-foreground">{fa ? "تا" : "To"}</span>
                  <input
                    type="date"
                    value={dates.to}
                    onChange={(event) => setDates({ ...dates, to: event.target.value })}
                    className="h-11 rounded-[var(--radius-control)] border border-input bg-card px-3 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                  />
                </label>
              </div>
            ) : null}
          </div>
        ) : null}

        {step === 2 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 font-sans text-sm">
              <span className="text-muted-foreground">{fa ? "بزرگسال" : "Adults"}</span>
              <input
                type="number"
                min={1}
                max={12}
                value={travelers.adults}
                onChange={(event) => setTravelers({ ...travelers, adults: Number(event.target.value) })}
                className="h-11 rounded-[var(--radius-control)] border border-input bg-card px-3 tabular focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              />
            </label>
            <label className="flex flex-col gap-1 font-sans text-sm">
              <span className="text-muted-foreground">{fa ? "کودک" : "Children"}</span>
              <input
                type="number"
                min={0}
                max={8}
                value={travelers.children}
                onChange={(event) => setTravelers({ ...travelers, children: Number(event.target.value) })}
                className="h-11 rounded-[var(--radius-control)] border border-input bg-card px-3 tabular focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              />
            </label>
          </div>
        ) : null}

        {step === 3 ? (
          <div>
            <label className="flex flex-col gap-1 font-sans text-sm">
              <span className="text-muted-foreground">{t("budget")}</span>
              <input
                type="range"
                min={50000}
                max={1000000}
                step={25000}
                value={budget}
                onChange={(event) => setBudget(Number(event.target.value))}
                className="w-full accent-[var(--primary)]"
              />
              <output className="mt-1 font-display text-2xl tabular">
                ${Math.round(budget / 100).toLocaleString("en-US")}
              </output>
            </label>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 font-sans text-sm">
              <span className="text-muted-foreground">{t("contact")}</span>
              <input
                required
                value={contact.name}
                onChange={(event) => setContact({ ...contact, name: event.target.value })}
                className="h-11 rounded-[var(--radius-control)] border border-input bg-card px-3 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              />
            </label>
            <input
              required
              type="email"
              value={contact.email}
              onChange={(event) => setContact({ ...contact, email: event.target.value })}
              className="h-11 rounded-[var(--radius-control)] border border-input bg-card px-3 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            />
            <textarea
              rows={3}
              value={contact.notes}
              onChange={(event) => setContact({ ...contact, notes: event.target.value })}
              className="resize-y rounded-[var(--radius-control)] border border-input bg-card px-3 py-2 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            />
          </div>
        ) : null}

        <div className="flex gap-2">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="h-11 rounded-[var(--radius-control)] border border-border px-5 font-sans text-sm font-semibold hover:bg-muted"
            >
              {t("back")}
            </button>
          ) : null}
          <button
            type="submit"
            disabled={!canContinue || state === "sending"}
            className="h-11 rounded-[var(--radius-control)] bg-primary px-6 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-45"
          >
            {step === STEPS.length - 1 ? t("submit") : t("next")}
          </button>
        </div>
      </form>

      <aside className="rounded-[var(--radius-card)] border border-border bg-card p-5 lg:sticky lg:top-24 lg:self-start">
        <p className="font-display text-lg">{fa ? "خلاصهٔ درخواست" : "Your request"}</p>
        <dl className="mt-3 space-y-2 font-sans text-sm">
          <Row label={t("destinations")} value={picked.length ? picked.length.toString() : "—"} />
          <Row
            label={t("dates")}
            value={dates.flexible ? (fa ? "انعطاف‌پذیر" : "Flexible") : dates.from || "—"}
          />
          <Row
            label={t("travelers")}
            value={`${travelers.adults + travelers.children}`}
          />
          <Row label={t("budget")} value={`$${Math.round(budget / 100).toLocaleString("en-US")}`} />
        </dl>
      </aside>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="tabular font-medium">{value}</dd>
    </div>
  );
}
