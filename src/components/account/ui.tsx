"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { DEMO_ACCOUNTS } from "@/lib/auth/validation";

/** The single demo traveler the account area reads and writes (L-037). */
export const ACCOUNT_CUSTOMER_ID = DEMO_ACCOUNTS.traveler.customerId;

/* ------------------------------------------------------------- data hook */

export interface QueryState<T> {
  data: T | null;
  loading: boolean;
  error: boolean;
  reload: () => void;
}

/**
 * Minimal async loader. The account area mounts no QueryProvider (the brief
 * warns about that), so every client view reads through `api` with plain state
 * and a `reload` trigger for after a mutation.
 */
export function useAccountQuery<T>(
  load: () => Promise<T>,
  deps: React.DependencyList = [],
): QueryState<T> {
  const [state, setState] = React.useState<{ data: T | null; loading: boolean; error: boolean }>({
    data: null,
    loading: true,
    error: false,
  });
  const [tick, setTick] = React.useState(0);

  React.useEffect(() => {
    let active = true;
    load().then(
      (data) => {
        if (active) setState({ data, loading: false, error: false });
      },
      () => {
        if (active) setState((prev) => ({ ...prev, loading: false, error: true }));
      },
    );
    return () => {
      active = false;
    };
    // The caller passes the deps that should re-run the loader.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, ...deps]);

  const reload = React.useCallback(() => {
    setState((prev) => ({ ...prev, loading: prev.data === null, error: false }));
    setTick((value) => value + 1);
  }, []);

  return { ...state, reload };
}

/* ---------------------------------------------------------------- pieces */

export function PageHeader({
  title,
  lede,
  action,
}: {
  title: string;
  lede?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-3xl leading-tight sm:text-4xl">{title}</h1>
        {lede ? <p className="mt-1.5 font-sans text-sm text-muted-foreground">{lede}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function Panel({
  title,
  subtitle,
  action,
  children,
  className,
}: {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("min-w-0 p-5 sm:p-6", className)}>
      {title || action ? (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title ? <h2 className="font-display text-xl leading-tight">{title}</h2> : null}
            {subtitle ? (
              <p className="mt-1 font-sans text-sm text-muted-foreground">{subtitle}</p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      ) : null}
      {children}
    </Card>
  );
}

export function ProgressRing({
  value,
  size = 72,
  stroke = 7,
  label,
  children,
  tone = "primary",
}: {
  /** 0–1 */
  value: number;
  size?: number;
  stroke?: number;
  label?: string;
  children?: React.ReactNode;
  tone?: "primary" | "accent";
}) {
  const pct = Math.max(0, Math.min(1, value));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - pct);
  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={label}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className="stroke-muted"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={tone === "accent" ? "stroke-[var(--accent)]" : "stroke-primary"}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center font-sans text-xs font-semibold">
        {children}
      </span>
    </div>
  );
}

export function Sparkline({
  points,
  className,
}: {
  points: number[];
  className?: string;
}) {
  if (points.length < 2) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const width = 96;
  const height = 32;
  const path = points
    .map((point, index) => {
      const x = (index / (points.length - 1)) * width;
      const y = height - ((point - min) / span) * (height - 4) - 2;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={cn("h-8 w-24", className)}
      aria-hidden="true"
      role="img"
    >
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

const STATUS_TONE: Record<string, "success" | "warning" | "destructive" | "default" | "muted"> = {
  confirmed: "success",
  "fully-paid": "success",
  completed: "success",
  succeeded: "success",
  paid: "success",
  booked: "success",
  resolved: "success",
  approved: "success",
  valid: "success",
  ok: "success",
  pending: "warning",
  "deposit-paid": "warning",
  requested: "warning",
  expiring: "warning",
  invited: "warning",
  "signed-up": "default",
  cancelled: "destructive",
  failed: "destructive",
  rejected: "destructive",
  expired: "destructive",
  refunded: "muted",
};

export function StatusPill({
  status,
  label,
  className,
}: {
  status: string;
  label?: string;
  className?: string;
}) {
  const t = useTranslations("account");
  const tone = STATUS_TONE[status] ?? "default";
  return (
    <Badge variant={tone} className={className}>
      {label ?? t(`status.${status}` as never)}
    </Badge>
  );
}

export function EmptyState({
  icon,
  title,
  lede,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  lede?: string;
  action?: React.ReactNode;
}) {
  return (
    <div data-empty-state="" className="flex flex-col items-center justify-center rounded-[var(--radius-card)] border border-dashed border-border bg-muted/30 px-6 py-12 text-center">
      {icon ? (
        <span className="mb-3 inline-flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
          {icon}
        </span>
      ) : null}
      <p className="font-display text-xl">{title}</p>
      {lede ? (
        <p className="mt-1.5 max-w-sm font-sans text-sm text-muted-foreground">{lede}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function LoadingPanel({ rows = 3 }: { rows?: number }) {
  const t = useTranslations("account");
  return (
    <div aria-busy="true" aria-label={t("loading")} className="flex flex-col gap-4">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-4 w-80 max-w-full" />
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-28 w-full rounded-[var(--radius-card)]" />
      ))}
    </div>
  );
}

export function ErrorPanel({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations("account");
  return (
    <div role="alert" data-error-panel="" className="flex flex-col items-center gap-3 rounded-[var(--radius-card)] border border-destructive/30 bg-destructive/5 px-6 py-10 text-center">
      <AlertTriangle className="size-6 text-destructive" aria-hidden="true" />
      <div>
        <p className="font-display text-xl">{t("errorTitle")}</p>
        <p className="mt-1 font-sans text-sm text-muted-foreground">{t("errorLede")}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RefreshCw className="size-3.5" aria-hidden="true" />
        {t("retry")}
      </Button>
    </div>
  );
}

export function StarRating({
  value,
  label,
  onChange,
}: {
  value: number;
  label: string;
  onChange?: (next: number) => void;
}) {
  const interactive = Boolean(onChange);
  return (
    <div className="inline-flex items-center gap-0.5" role={interactive ? "group" : "img"} aria-label={label}>
      {[1, 2, 3, 4, 5].map((star) =>
        interactive ? (
          <button
            key={star}
            type="button"
            onClick={() => onChange?.(star)}
            aria-label={`${label} ${star}`}
            aria-pressed={value >= star}
            className="inline-flex size-8 items-center justify-center rounded-full text-accent transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
          >
            <svg viewBox="0 0 20 20" className="size-4" aria-hidden="true">
              <path
                d="M10 1.6l2.5 5.2 5.7.8-4.1 4 1 5.6L10 14.6 4.9 17.2l1-5.6-4.1-4 5.7-.8z"
                fill={value >= star ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="1.4"
              />
            </svg>
          </button>
        ) : (
          <svg key={star} viewBox="0 0 20 20" className="size-4 text-accent" aria-hidden="true">
            <path
              d="M10 1.6l2.5 5.2 5.7.8-4.1 4 1 5.6L10 14.6 4.9 17.2l1-5.6-4.1-4 5.7-.8z"
              fill={value >= star ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="1.4"
            />
          </svg>
        ),
      )}
    </div>
  );
}

/** Native select styled to match the design system. */
export function Select({
  id,
  value,
  onChange,
  options,
  className,
  "aria-label": ariaLabel,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <select
      id={id}
      value={value}
      aria-label={ariaLabel}
      onChange={(event) => onChange(event.target.value)}
      className={cn(
        "min-h-11 w-full rounded-[var(--radius-control)] border border-input bg-card px-3.5 py-2.5 font-sans text-sm text-foreground",
        "focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]",
        className,
      )}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

/** Toggle-like tab strip (no Radix/Tabs needed for simple client filters). */
export function PillTabs({
  tabs,
  active,
  onChange,
  ariaLabel,
}: {
  tabs: { id: string; label: string; count?: number }[];
  active: string;
  onChange: (id: string) => void;
  ariaLabel: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="flex w-full gap-1 overflow-x-auto rounded-[var(--radius-control)] bg-muted p-1 sm:w-fit"
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active === tab.id}
          onClick={() => onChange(tab.id)}
          className={cn(
            "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-[10px] px-3.5 py-1.5 font-sans text-sm font-medium transition-colors",
            "text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--ring)]",
            active === tab.id && "bg-card text-foreground shadow-sm",
          )}
        >
          {tab.label}
          {tab.count !== undefined ? (
            <span className="tabular text-[11px] text-muted-foreground">{tab.count}</span>
          ) : null}
        </button>
      ))}
    </div>
  );
}
