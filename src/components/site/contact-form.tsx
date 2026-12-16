"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { api } from "@/lib/api/client";
import { cn } from "@/lib/cn";

/**
 * Contact form (brief §8.12). Submits through the service layer, which means a
 * demo visitor's message is stored in the mock db and visible in the admin
 * support inbox — the same journey a real deployment would take.
 */
export function ContactForm() {
  const t = useTranslations("contact");
  const [state, setState] = React.useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = React.useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const message = String(form.get("message") ?? "").trim();
    if (!name || !email || !message) {
      setError("Please fill in your name, email and message.");
      return;
    }
    setError(null);
    setState("sending");
    try {
      await api.leads.create({
        name,
        email,
        destination: String(form.get("topic") ?? "general"),
        travelers: 1,
        budgetCents: 0,
        message,
      });
      setState("sent");
    } catch {
      setError("Something went wrong. Please try again.");
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <p role="status" className="rounded-[var(--radius-card)] border border-success/40 bg-success/10 p-5 font-sans text-sm">
        {t("sent")}
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-border bg-card p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("name")} name="name" required autoComplete="name" />
        <Field label={t("email")} name="email" type="email" required autoComplete="email" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 font-sans text-sm">
          <span className="font-medium">{t("topic")}</span>
          <select
            name="topic"
            className="h-11 rounded-[var(--radius-control)] border border-input bg-card px-3 text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            <option value="general">General</option>
            <option value="booking">A booking</option>
            <option value="custom">Custom trip</option>
            <option value="press">Press</option>
          </select>
        </label>
        <Field label={t("bookingRef")} name="bookingRef" />
      </div>
      <label className="flex flex-col gap-1 font-sans text-sm">
        <span className="font-medium">{t("message")}</span>
        <textarea
          name="message"
          required
          rows={5}
          className="resize-y rounded-[var(--radius-control)] border border-input bg-card px-3 py-2 text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
        />
      </label>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={state === "sending"}
        className={cn(
          "inline-flex h-11 items-center justify-center rounded-[var(--radius-control)] bg-primary px-5",
          "font-sans text-sm font-semibold text-primary-foreground hover:brightness-110",
          "disabled:opacity-50",
        )}
      >
        {state === "sending" ? "…" : t("send")}
      </button>
    </form>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  autoComplete,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  autoComplete?: string;
}) {
  const id = `contact-${name}`;
  return (
    <label htmlFor={id} className="flex flex-col gap-1 font-sans text-sm">
      <span className="font-medium">
        {label}
        {required ? <span className="ms-1 text-destructive">*</span> : null}
      </span>
      <input
        id={id}
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        className="h-11 rounded-[var(--radius-control)] border border-input bg-card px-3 text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
      />
    </label>
  );
}
