"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Copy, Gift, Share2, Sparkles, Star, TrendingUp, UserPlus } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatDate, formatNumber, formatPrice } from "@/lib/format";
import { nextTierInfo, tierForPoints } from "@/lib/account/logic";
import { QrCode } from "@/components/checkout/qr-code";
import { Button } from "@/components/ui/button";
import {
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  Panel,
  ProgressRing,
  StatusPill,
  useAccountQuery,
  ACCOUNT_CUSTOMER_ID,
} from "./ui";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const CATALOG = [
  { id: "welcome", points: 500, titleKey: "catalogWelcome" },
  { id: "upgrade", points: 1200, titleKey: "catalogUpgrade" },
  { id: "dinner", points: 1500, titleKey: "catalogDinner" },
  { id: "transfer", points: 800, titleKey: "catalogTransfer" },
] as const;

export function RewardsView() {
  const t = useTranslations("account");
  const locale = useLocale();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const [copied, setCopied] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const query = useAccountQuery(async () => {
    if (!hydrated) return null;
    const [entries, referral, giftCards] = await Promise.all([
      api.rewards.entries(ACCOUNT_CUSTOMER_ID),
      api.rewards.referral(ACCOUNT_CUSTOMER_ID),
      api.accountPayments.giftCards(ACCOUNT_CUSTOMER_ID),
    ]);
    return { entries, referral, giftCards };
  }, [hydrated]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const { entries, referral, giftCards } = query.data;
  const points = entries.reduce((sum, entry) => sum + entry.points, 0);
  const tier = nextTierInfo(points);
  const currentTier = tierForPoints(points);
  const tierLabel = (id: string) => (id === "nomad-elite" ? t("tier.nomadElite") : t(`tier.${id}` as never));
  const referralLink = `${window.location.origin}/register?ref=${referral.code}`;

  const tiers = [
    { id: "explorer", benefitKey: "benefitExplorer", min: 0 },
    { id: "voyager", benefitKey: "benefitVoyager", min: 1000 },
    { id: "nomad-elite", benefitKey: "benefitNomadElite", min: 3000 },
  ] as const;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setMessage(t("rewards.copied"));
    } catch {
      setMessage(t("rewards.referralLink"));
    }
  }

  async function redeem(id: string, cost: number) {
    if (points < cost || busyId) return;
    setBusyId(id);
    try {
      await api.rewards.redeem(ACCOUNT_CUSTOMER_ID, cost, id);
      setMessage(t("rewards.redeemed"));
      query.reload();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <PageHeader title={t("rewards.title")} lede={t("rewards.lede")} />

      {message ? (
        <p role="status" className="mb-4 font-sans text-sm text-success">
          {message}
        </p>
      ) : null}

      {/* Tier hero */}
      <section className="relative overflow-hidden rounded-[var(--radius-media)] bg-night p-6 text-night-foreground shadow-sm sm:p-8">
        <div className="absolute -end-16 -top-16 size-64 rounded-full bg-[var(--accent)]/25 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-overline text-night-foreground/70">{t("rewards.tierTitle")}</p>
            <h2 className="mt-1 font-display text-4xl sm:text-5xl">{tierLabel(currentTier.id)}</h2>
            <p className="mt-2 font-sans text-sm text-night-foreground/80">
              {tier.next
                ? t("rewards.toNext", {
                    points: formatNumber(tier.pointsToNext, locale),
                    tier: tierLabel(tier.next.id),
                  })
                : t("rewards.maxTier")}
            </p>
            <dl className="mt-4 flex flex-wrap gap-6 font-sans text-sm">
              <div>
                <dt className="text-[11px] text-night-foreground/65">{t("rewards.currentPoints")}</dt>
                <dd className="font-display text-2xl tabular">{formatNumber(points, locale)}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-night-foreground/65">{t("rewards.nextTier")}</dt>
                <dd className="font-display text-2xl">{tier.next ? tierLabel(tier.next.id) : "—"}</dd>
              </div>
            </dl>
          </div>
          <ProgressRing value={tier.progress} size={124} stroke={10} tone="accent" label={t("rewards.progressLabel")}>
            <span className="text-night-foreground text-sm font-semibold tabular">
              {formatNumber(Math.round(tier.progress * 100), locale)}%
            </span>
          </ProgressRing>
        </div>
      </section>

      {/* Benefits */}
      <section className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
        {tiers.map((item) => (
          <Panel
            key={item.id}
            className={item.id === currentTier.id ? "border-primary ring-2 ring-[var(--ring)]" : undefined}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xl">{tierLabel(item.id)}</h3>
              {item.id === currentTier.id ? <StatusPill status="confirmed" label={t("rewards.tierTitle")} /> : null}
            </div>
            <p className="mt-1 font-sans text-xs text-muted-foreground">
              {formatNumber(item.min, locale)}+ {t("rewards.pointsLabel", { points: "" })}
            </p>
            <p className="mt-3 font-sans text-sm">{t(`rewards.${item.benefitKey}` as never)}</p>
          </Panel>
        ))}
      </section>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Points history */}
        <Panel title={t("rewards.historyTitle")} subtitle={t("rewards.historySubtitle")}>
          {entries.length === 0 ? (
            <p className="font-sans text-sm text-muted-foreground">{t("rewards.historyEmpty")}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {entries.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate font-sans text-sm">{locale === "fa" ? entry.reason.fa : entry.reason.en}</p>
                    <p className="font-sans text-xs text-muted-foreground">
                      {formatDate(entry.createdAt.slice(0, 10), locale)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 font-sans text-sm font-semibold tabular ${
                      entry.points >= 0 ? "text-success" : "text-destructive"
                    }`}
                  >
                    {entry.points >= 0 ? "+" : "−"}
                    {formatNumber(Math.abs(entry.points), locale)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* Ways to earn */}
        <Panel title={t("rewards.earnTitle")} subtitle={t("rewards.earnSubtitle")}>
          <ul className="flex flex-col gap-3">
            {[
              { icon: Sparkles, key: "earn1" },
              { icon: Star, key: "earn2" },
              { icon: TrendingUp, key: "earn3" },
              { icon: UserPlus, key: "earn4" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.key} className="flex items-center gap-3 rounded-[var(--radius-control)] border border-border p-3">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <p className="font-sans text-sm">{t(`rewards.${item.key}` as never)}</p>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      {/* Redeem catalog */}
      <div className="mt-5">
        <Panel title={t("rewards.redeemTitle")} subtitle={t("rewards.redeemSubtitle")}>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {CATALOG.map((item) => {
              const affordable = points >= item.points;
              return (
                <li key={item.id} className="flex flex-col justify-between gap-3 rounded-[var(--radius-card)] border border-border p-4">
                  <div>
                    <span className="inline-flex size-9 items-center justify-center rounded-full bg-accent/20 text-accent-foreground">
                      <Gift className="size-4" aria-hidden="true" />
                    </span>
                    <p className="mt-2 font-sans text-sm font-semibold">{t(`rewards.${item.titleKey}` as never)}</p>
                    <p className="mt-1 font-sans text-xs text-muted-foreground tabular">
                      {t("rewards.pointsLabel", { points: formatNumber(item.points, locale) })}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={affordable ? "primary" : "outline"}
                    disabled={!affordable}
                    loading={busyId === item.id}
                    onClick={() => void redeem(item.id, item.points)}
                  >
                    {affordable ? t("rewards.redeem") : t("rewards.insufficient")}
                  </Button>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      {/* Referral */}
      <div id="referral" className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel title={t("rewards.referralTitle")} subtitle={t("rewards.referralSubtitle")}>
          <label className="flex flex-col gap-1.5 font-sans text-xs font-medium text-muted-foreground">
            {t("rewards.referralLink")}
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                readOnly
                value={referralLink}
                dir="ltr"
                aria-label={t("rewards.referralLink")}
                className="min-h-11 min-w-0 flex-1 rounded-[var(--radius-control)] border border-input bg-muted/50 px-3.5 font-mono text-xs text-foreground"
              />
              <Button onClick={() => void copyLink()}>
                <Copy className="size-4" aria-hidden="true" />
                {copied ? t("rewards.copied") : t("rewards.copy")}
              </Button>
              <span className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-border px-4 font-sans text-sm font-semibold">
                <Share2 className="size-4" aria-hidden="true" />
                {t("rewards.share")}
              </span>
            </div>
          </label>
          <p className="mt-3 font-sans text-xs text-muted-foreground">{t("rewards.referralNote")}</p>

          <h3 className="mt-5 font-sans text-sm font-semibold">{t("rewards.friendsTitle")}</h3>
          {referral.friends.length === 0 ? (
            <p className="mt-2 font-sans text-sm text-muted-foreground">{t("rewards.friendsEmpty")}</p>
          ) : (
            <ul className="mt-2 flex flex-col divide-y divide-border">
              {referral.friends.map((friend) => (
                <li key={friend.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                  <div>
                    <p className="font-sans text-sm font-semibold">{friend.name}</p>
                    <p className="font-sans text-xs text-muted-foreground">
                      {formatDate(friend.invitedAt.slice(0, 10), locale)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {friend.rewardPoints > 0 ? (
                      <span className="font-sans text-xs font-semibold text-success tabular">
                        {t("rewards.friendReward", { points: formatNumber(friend.rewardPoints, locale) })}
                      </span>
                    ) : null}
                    <StatusPill status={friend.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="flex flex-col gap-5">
          <Panel className="flex flex-col items-center text-center">
            <QrCode value={referralLink} size={148} label={t("rewards.qrCaption")} />
            <p className="mt-2 font-sans text-xs text-muted-foreground">{t("rewards.qrCaption")}</p>
            <p className="mt-1 font-mono text-sm tracking-wide">{referral.code}</p>
          </Panel>
          <Panel title={t("payments.giftTitle")}>
            {giftCards.length === 0 ? (
              <p className="font-sans text-sm text-muted-foreground">{t("payments.giftEmpty")}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {giftCards.map((card) => (
                  <li key={card.id} className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs">{card.code}</span>
                    <span className="font-sans text-sm font-semibold tabular">{formatPrice(card.balanceCents, { locale })}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
