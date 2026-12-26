"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Bell, CheckCheck, CreditCard, Heart, Info, Plane } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Checkbox, Switch } from "@/components/ui/toggle";
import {
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_CHANNELS,
  type NotificationPreference,
} from "@/lib/schemas/account";
import type { Notification } from "@/lib/schemas";
import {
  EmptyState,
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  Panel,
  PillTabs,
  useAccountQuery,
  ACCOUNT_CUSTOMER_ID,
} from "./ui";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

type TabId = "all" | "booking" | "payment" | "deal" | "system";

const KIND_ICON: Record<string, typeof Bell> = {
  booking: Plane,
  payment: CreditCard,
  deal: Heart,
  system: Info,
};

export function NotificationsView() {
  const t = useTranslations("account");
  const locale = useLocale();
  const fa = locale === "fa";
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const [tab, setTab] = React.useState<TabId>("all");
  const [draft, setDraft] = React.useState<NotificationPreference | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const query = useAccountQuery(async () => {
    if (!hydrated) return null;
    const [notifications, prefs] = await Promise.all([
      api.notifications.list(ACCOUNT_CUSTOMER_ID),
      api.notifications.prefs(ACCOUNT_CUSTOMER_ID),
    ]);
    return { notifications, prefs };
  }, [hydrated]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const { notifications, prefs: savedPrefs } = query.data;
  const prefs = draft ?? savedPrefs;
  const todayISO = new Date().toISOString().slice(0, 10);
  const yesterdayISO = new Date(Date.parse(`${todayISO}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

  const unread = notifications.filter((item) => !item.read).length;
  const visible = notifications.filter((item) => tab === "all" || item.kind === tab);
  const groups: { label: string; items: Notification[] }[] = [
    { label: t("notifications.today"), items: visible.filter((item) => item.createdAt.slice(0, 10) >= todayISO) },
    {
      label: t("notifications.yesterday"),
      items: visible.filter((item) => item.createdAt.slice(0, 10) === yesterdayISO),
    },
    { label: t("notifications.earlier"), items: visible.filter((item) => item.createdAt.slice(0, 10) < yesterdayISO) },
  ].filter((group) => group.items.length > 0);

  async function markAllRead() {
    setBusy(true);
    try {
      await api.notifications.markAllRead(ACCOUNT_CUSTOMER_ID);
      setMessage(t("notifications.markedAll"));
      query.reload();
    } finally {
      setBusy(false);
    }
  }

  async function markRead(id: string) {
    await api.notifications.markRead(id);
    query.reload();
  }

  function toggleCell(category: string, channel: string, checked: boolean) {
    const next: NotificationPreference = {
      ...prefs,
      matrix: {
        ...prefs.matrix,
        [category]: {
          ...prefs.matrix[category as keyof typeof prefs.matrix],
          [channel]: checked,
        },
      },
    };
    setDraft(next);
    setMessage(null);
  }

  async function savePrefs() {
    setBusy(true);
    try {
      await api.notifications.savePrefs(ACCOUNT_CUSTOMER_ID, prefs);
      setDraft(null);
      setMessage(t("notifications.prefsSaved"));
      query.reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title={t("notifications.title")} lede={t("notifications.lede")} />

      {message ? (
        <p role="status" className="mb-4 font-sans text-sm text-success">
          {message}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        {/* Center */}
        <Panel
          title={t("notifications.centerTitle")}
          action={
            <Button variant="outline" size="sm" loading={busy} disabled={unread === 0} onClick={() => void markAllRead()}>
              <CheckCheck className="size-3.5" aria-hidden="true" />
              {t("notifications.markAllRead")}
            </Button>
          }
        >
          <PillTabs
            ariaLabel={t("notifications.centerTitle")}
            active={tab}
            onChange={(id) => setTab(id as TabId)}
            tabs={[
              { id: "all", label: t("notifications.tabAll") },
              { id: "booking", label: t("notifications.tabBooking") },
              { id: "payment", label: t("notifications.tabPayment") },
              { id: "deal", label: t("notifications.tabDeal") },
              { id: "system", label: t("notifications.tabSystem") },
            ]}
          />
          {groups.length === 0 ? (
            <EmptyState icon={<Bell className="size-5" aria-hidden="true" />} title={t("notifications.empty")} />
          ) : (
            <div className="mt-4 flex flex-col gap-5">
              {groups.map((group) => (
                <section key={group.label}>
                  <h3 className="mb-1.5 font-sans text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {group.label}
                  </h3>
                  <ul className="flex flex-col divide-y divide-border">
                    {group.items.map((item) => {
                      const Icon = KIND_ICON[item.kind] ?? Bell;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => {
                              if (!item.read) void markRead(item.id);
                            }}
                            className="flex w-full items-start gap-3 rounded-[10px] px-1 py-3 text-start hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
                          >
                            <span
                              className={`mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full ${
                                item.read ? "bg-muted text-muted-foreground" : "bg-primary-soft text-primary"
                              }`}
                            >
                              <Icon className="size-4" aria-hidden="true" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span
                                className={`block font-sans text-sm ${item.read ? "text-muted-foreground" : "font-semibold"}`}
                              >
                                {fa ? item.title.fa : item.title.en}
                              </span>
                              <span className="mt-0.5 block font-sans text-xs text-muted-foreground">
                                {formatDate(item.createdAt.slice(0, 10), locale)} ·{" "}
                                {item.read ? t("status.read") : t("messages.unread")}
                              </span>
                            </span>
                            {!item.read ? (
                              <span className="mt-2 inline-block size-2 shrink-0 rounded-full bg-highlight" aria-hidden="true" />
                            ) : null}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </Panel>

        {/* Preferences matrix */}
        <Panel title={t("notifications.prefsTitle")} subtitle={t("notifications.prefsSubtitle")}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[380px] border-collapse font-sans text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="py-2 pe-3 text-start font-medium">{t("notifications.category")}</th>
                  {NOTIFICATION_CHANNELS.map((channel) => (
                    <th key={channel} className="px-2 py-2 text-center font-medium">
                      {t(`notifications.channels.${channel}` as never)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {NOTIFICATION_CATEGORIES.map((category) => (
                  <tr key={category} className="border-b border-border last:border-0">
                    <th scope="row" className="py-3 pe-3 text-start font-medium">
                      {t(`notifications.categories.${category}` as never)}
                    </th>
                    {NOTIFICATION_CHANNELS.map((channel) => {
                      const categoryLabel = t(`notifications.categories.${category}` as never);
                      const channelLabel = t(`notifications.channels.${channel}` as never);
                      return (
                        <td key={channel} className="px-2 py-3 text-center">
                          <Checkbox
                            className="mx-auto"
                            checked={prefs.matrix[category][channel]}
                            onCheckedChange={(checked) => toggleCell(category, channel, Boolean(checked))}
                            aria-label={`${categoryLabel} — ${channelLabel}`}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 rounded-[var(--radius-control)] border border-border p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-sans text-sm font-semibold">{t("notifications.quietTitle")}</p>
                <p className="font-sans text-xs text-muted-foreground">{t("notifications.quietSubtitle")}</p>
              </div>
              <Switch
                checked={prefs.quietHoursEnabled}
                onCheckedChange={(checked) => {
                  setDraft({ ...prefs, quietHoursEnabled: Boolean(checked) });
                  setMessage(null);
                }}
                aria-label={t("notifications.quietEnable")}
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 font-sans text-xs font-medium text-muted-foreground">
                {t("notifications.quietStart")}
                <input
                  type="time"
                  value={prefs.quietStart}
                  disabled={!prefs.quietHoursEnabled}
                  onChange={(event) => {
                    setDraft({ ...prefs, quietStart: event.target.value });
                    setMessage(null);
                  }}
                  className="min-h-10 rounded-[var(--radius-control)] border border-input bg-card px-3 font-sans text-sm text-foreground disabled:opacity-50"
                />
              </label>
              <label className="flex flex-col gap-1 font-sans text-xs font-medium text-muted-foreground">
                {t("notifications.quietEnd")}
                <input
                  type="time"
                  value={prefs.quietEnd}
                  disabled={!prefs.quietHoursEnabled}
                  onChange={(event) => {
                    setDraft({ ...prefs, quietEnd: event.target.value });
                    setMessage(null);
                  }}
                  className="min-h-10 rounded-[var(--radius-control)] border border-input bg-card px-3 font-sans text-sm text-foreground disabled:opacity-50"
                />
              </label>
            </div>
          </div>

          <div className="mt-4">
            <Button onClick={() => void savePrefs()} loading={busy}>
              {t("common.save")}
            </Button>
          </div>
        </Panel>
      </div>
    </div>
  );
}
