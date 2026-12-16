"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Faq } from "@/lib/schemas";
import { cn } from "@/lib/cn";

/**
 * Searchable, categorised FAQ (brief §8.1 section 13 / §12 row 14). The
 * reference had ten questions in a two-column accordion with no way to find one.
 * Here the category chips and the search both filter the same seeded list, and
 * an empty result offers the contact card instead of a blank panel.
 */
export function FaqSearch({ faqs, locale }: { faqs: Faq[]; locale: string }) {
  const t = useTranslations("faq");
  const fa = locale === "fa";
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState<string | null>(null);
  const [open, setOpen] = React.useState<string | null>(faqs[0]?.id ?? null);

  const categories = React.useMemo(
    () => [...new Set(faqs.map((faq) => faq.category))],
    [faqs],
  );

  const visible = faqs.filter((faq) => {
    if (category && faq.category !== category) return false;
    if (!query.trim()) return true;
    const needle = query.trim().toLowerCase();
    const question = (fa ? faq.question.fa : faq.question.en).toLowerCase();
    const answer = (fa ? faq.answer.fa : faq.answer.en).toLowerCase();
    return question.includes(needle) || answer.includes(needle);
  });

  return (
    <section className="mx-auto w-full max-w-[1320px] px-4 py-16 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div>
          <p className="text-overline text-primary">{t("overline")}</p>
          <h2 className="mt-2 font-display text-display-lg">{t("title")}</h2>

          <div className="mt-6 flex flex-col gap-3">
            <div className="flex items-center gap-2 rounded-[var(--radius-control)] border border-input bg-card px-3">
              <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <label htmlFor="faq-search" className="sr-only">
                {t("search")}
              </label>
              <input
                id="faq-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("search")}
                className="h-11 w-full bg-transparent font-sans text-sm focus-visible:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={category === null}
                onClick={() => setCategory(null)}
                className={cn(
                  "rounded-full border px-3 py-1 font-sans text-xs",
                  category === null
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-border text-muted-foreground hover:border-foreground/30",
                )}
              >
                {t("all")}
              </button>
              {categories.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={category === value}
                  onClick={() => setCategory(category === value ? null : value)}
                  className={cn(
                    "rounded-full border px-3 py-1 font-sans text-xs capitalize",
                    category === value
                      ? "border-primary bg-primary-soft text-primary"
                      : "border-border text-muted-foreground hover:border-foreground/30",
                  )}
                >
                  {value.replace("-", " ")}
                </button>
              ))}
            </div>
          </div>

          {visible.length === 0 ? (
            <p className="mt-6 font-sans text-sm text-muted-foreground">{t("empty")}</p>
          ) : (
            <ul className="mt-6 divide-y divide-border rounded-[var(--radius-card)] border border-border bg-card">
              {visible.map((faq) => {
                const isOpen = open === faq.id;
                return (
                  <li key={faq.id}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpen(isOpen ? null : faq.id)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-start font-sans text-sm font-semibold hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ring)]"
                    >
                      {fa ? faq.question.fa : faq.question.en}
                      <span aria-hidden="true" className="text-muted-foreground">
                        {isOpen ? "−" : "+"}
                      </span>
                    </button>
                    {isOpen ? (
                      <p className="px-5 pb-4 font-sans text-sm text-muted-foreground">
                        {fa ? faq.answer.fa : faq.answer.en}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[var(--radius-card)] border border-border bg-primary-soft p-5">
            <p className="font-display text-xl">{t("stillNeedHelp")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("stillNeedHelpBody")}</p>
            <Link
              href="/contact"
              className="mt-4 inline-flex h-10 items-center rounded-[var(--radius-control)] bg-primary px-4 font-sans text-sm font-semibold text-primary-foreground hover:brightness-110"
            >
              {t("contactUs")}
            </Link>
          </div>
        </aside>
      </div>
    </section>
  );
}
