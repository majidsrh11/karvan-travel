"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, Skeleton } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

/* ------------------------------------------------------------- data hook */

export interface QueryState<T> {
  data: T | null;
  loading: boolean;
  error: boolean;
  reload: () => void;
}

/**
 * Same minimal loader the account area uses: the console mounts no
 * QueryProvider, so client views read `api` with plain state (D-023).
 */
export function useAdminQuery<T>(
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
  children,
}: {
  title: string;
  lede?: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-3xl leading-tight sm:text-4xl">{title}</h1>
          {lede ? (
            <p className="mt-1.5 font-sans text-sm text-muted-foreground">{lede}</p>
          ) : null}
        </div>
        {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
      </div>
      {children}
    </div>
  );
}

export function Panel({
  title,
  subtitle,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <Card className={cn("flex min-w-0 flex-col p-5", className)}>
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
      <div className={cn("min-w-0 flex-1", bodyClassName)}>{children}</div>
    </Card>
  );
}

const TONE: Record<string, "success" | "warning" | "destructive" | "default" | "muted" | "accent"> = {
  confirmed: "success",
  "fully-paid": "success",
  completed: "success",
  guaranteed: "success",
  approved: "success",
  paid: "success",
  published: "success",
  won: "success",
  active: "success",
  pending: "warning",
  "deposit-paid": "warning",
  requested: "warning",
  "few-seats": "warning",
  invited: "warning",
  "on-request": "default",
  new: "default",
  draft: "muted",
  cancelled: "destructive",
  rejected: "destructive",
  "sold-out": "destructive",
  suspended: "destructive",
  lost: "destructive",
  hidden: "muted",
};

export function StatusPill({
  kind,
  status,
  label,
  className,
}: {
  kind: "booking" | "departure" | "channel" | "refund" | "review" | "lead" | "role";
  status: string;
  label?: string;
  className?: string;
}) {
  const t = useTranslations("admin");
  const tone = TONE[status] ?? "default";
  const text = label ?? t(`status.${kind}.${status}` as never);
  return (
    <Badge variant={tone} className={className}>
      {text}
    </Badge>
  );
}

export function EmptyState({
  icon,
  title,
  lede,
}: {
  icon?: React.ReactNode;
  title: string;
  lede?: string;
}) {
  return (
    <div data-empty-state="" className="flex flex-col items-center justify-center rounded-[var(--radius-card)] border border-dashed border-border bg-muted/30 px-6 py-10 text-center">
      {icon ? (
        <span className="mb-3 inline-flex size-11 items-center justify-center rounded-full bg-primary-soft text-primary">
          {icon}
        </span>
      ) : null}
      <p className="font-sans text-sm font-semibold">{title}</p>
      {lede ? <p className="mt-1 max-w-sm font-sans text-xs text-muted-foreground">{lede}</p> : null}
    </div>
  );
}

export function LoadingPanel({ rows = 3 }: { rows?: number }) {
  const t = useTranslations("admin");
  return (
    <div aria-busy="true" aria-label={t("loading")} className="flex flex-col gap-4">
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: rows }, (_, index) => (
          <Skeleton key={index} className="h-28 w-full rounded-[var(--radius-card)]" />
        ))}
      </div>
      <Skeleton className="h-64 w-full rounded-[var(--radius-card)]" />
    </div>
  );
}

export function ErrorPanel({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations("admin.dashboard");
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

/** Small delta chip used by the KPI cards. */
export function DeltaChip({ value }: { value: number }) {
  const positive = value >= 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-sans text-[11px] font-semibold tabular",
        positive ? "bg-success/15 text-success" : "bg-destructive/12 text-destructive",
      )}
    >
      <span aria-hidden="true">{positive ? "▲" : "▼"}</span>
      {Math.abs(value)}%
    </span>
  );
}
