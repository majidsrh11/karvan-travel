"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Copy,
  Download,
  KeyRound,
  Laptop,
  Lock,
  Shield,
  Smartphone,
  Trash2,
  User,
} from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import { formatDate } from "@/lib/format";
import {
  DEMO_ACCOUNTS,
  PASSWORD_RULES,
  passwordStrength,
} from "@/lib/auth/validation";
import { useSession } from "@/lib/auth/session";
import { CURRENCIES } from "@/lib/format";
import { QrCode } from "@/components/checkout/qr-code";
import { Avatar } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Checkbox, Switch } from "@/components/ui/toggle";
import {
  accountPreferencesSchema,
  accountProfileSchema,
  type AccountPreferences,
  type AccountProfile,
  type AccountSecurity,
} from "@/lib/schemas/account";
import {
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  Panel,
  Select,
  StatusPill,
  useAccountQuery,
  ACCOUNT_CUSTOMER_ID,
} from "./ui";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

function useHydrated() {
  return React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);
}

/* ------------------------------------------------------------------ profile */

export function ProfileView() {
  const t = useTranslations("account");
  const hydrated = useHydrated();
  const [draft, setDraft] = React.useState<AccountProfile | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const query = useAccountQuery(async () => {
    if (!hydrated) return null;
    return api.settings.profile(ACCOUNT_CUSTOMER_ID);
  }, [hydrated]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const profile = draft ?? query.data;

  function update(patch: Partial<AccountProfile>) {
    setDraft({ ...profile, ...patch });
    setMessage(null);
    setError(null);
  }

  function onAvatar(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => update({ avatar: typeof reader.result === "string" ? reader.result : null });
    reader.readAsDataURL(file);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = accountProfileSchema.safeParse(profile);
    if (!parsed.success) {
      setError(t("settings.invalidProfile"));
      return;
    }
    setBusy(true);
    try {
      await api.settings.saveProfile(ACCOUNT_CUSTOMER_ID, parsed.data);
      setDraft(null);
      setMessage(t("settings.profileSaved"));
      query.reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title={t("settings.profileTitle")} lede={t("settings.profileSubtitle")} />
      {message ? (
        <p role="status" className="mb-4 font-sans text-sm text-success">
          {message}
        </p>
      ) : null}

      <Panel className="max-w-2xl">
        <form onSubmit={save} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-wrap items-center gap-4">
            <Avatar name={`${profile.firstName} ${profile.lastName}`} src={profile.avatar ?? undefined} size={72} />
            <div className="flex flex-col gap-2">
              <p className="font-sans text-sm font-medium">{t("settings.avatar")}</p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[var(--radius-control)] border border-border px-4 font-sans text-sm font-semibold hover:bg-muted">
                  <User className="size-4" aria-hidden="true" />
                  {t("settings.avatarUpload")}
                  <input
                    type="file"
                    accept="image/*"
                    aria-label={t("settings.avatarUpload")}
                    className="sr-only"
                    onChange={onAvatar}
                  />
                </label>
                {profile.avatar ? (
                  <Button type="button" variant="ghost" size="sm" onClick={() => update({ avatar: null })}>
                    {t("settings.avatarRemove")}
                  </Button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={t("settings.firstName")} htmlFor="profile-first">
              <Input
                id="profile-first"
                value={profile.firstName}
                onChange={(event) => update({ firstName: event.target.value })}
              />
            </Field>
            <Field label={t("settings.lastName")} htmlFor="profile-last">
              <Input
                id="profile-last"
                value={profile.lastName}
                onChange={(event) => update({ lastName: event.target.value })}
              />
            </Field>
            <Field label={t("settings.email")} htmlFor="profile-email" hint={t("settings.emailHint")}>
              <Input
                id="profile-email"
                type="email"
                dir="ltr"
                value={profile.email}
                onChange={(event) => update({ email: event.target.value })}
              />
            </Field>
            <Field label={t("settings.phone")} htmlFor="profile-phone">
              <Input
                id="profile-phone"
                dir="ltr"
                value={profile.phone}
                onChange={(event) => update({ phone: event.target.value })}
              />
            </Field>
            <Field label={t("settings.country")} htmlFor="profile-country">
              <Input
                id="profile-country"
                dir="ltr"
                maxLength={2}
                className="uppercase"
                value={profile.country}
                onChange={(event) => update({ country: event.target.value.toUpperCase() })}
              />
            </Field>
            <Field label={t("settings.airport")} htmlFor="profile-airport" hint={t("settings.airportHint")}>
              <Input
                id="profile-airport"
                dir="ltr"
                maxLength={3}
                className="uppercase"
                value={profile.airport}
                onChange={(event) => update({ airport: event.target.value.toUpperCase() })}
              />
            </Field>
          </div>

          <Field label={t("settings.bio")} htmlFor="profile-bio">
            <Textarea
              id="profile-bio"
              value={profile.bio}
              placeholder={t("settings.bioPlaceholder")}
              onChange={(event) => update({ bio: event.target.value })}
            />
          </Field>

          {error ? (
            <p role="alert" className="font-sans text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <div>
            <Button type="submit" loading={busy}>
              {t("common.save")}
            </Button>
          </div>
        </form>
      </Panel>
    </div>
  );
}

/* ----------------------------------------------------------------- security */

const TWO_FACTOR_SECRET = "KARVAN7SARA2FA4DEMO";
const RECOVERY_CODES = [
  "K7NP-2QX9",
  "R4LM-8VTA",
  "B3WD-6HJS",
  "T9CE-5YUR",
  "M2FK-7ZPG",
  "A8XN-3DLQ",
];

export function SecurityView() {
  const t = useTranslations("account");
  const locale = useLocale();
  const hydrated = useHydrated();

  const [draft, setDraft] = React.useState<AccountSecurity | null>(null);
  const [current, setCurrent] = React.useState("");
  const [next, setNext] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [passwordMessage, setPasswordMessage] = React.useState<{ text: string; ok: boolean } | null>(null);
  const [setupOpen, setSetupOpen] = React.useState(false);
  const [otp, setOtp] = React.useState("");
  const [twoFactorError, setTwoFactorError] = React.useState<string | null>(null);
  const [twoFactorMessage, setTwoFactorMessage] = React.useState<string | null>(null);
  const [codesCopied, setCodesCopied] = React.useState(false);
  const [sessionMessage, setSessionMessage] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const query = useAccountQuery(async () => {
    if (!hydrated) return null;
    return api.settings.security(ACCOUNT_CUSTOMER_ID);
  }, [hydrated]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const security = draft ?? query.data;
  const strength = passwordStrength(next);
  const strengthLabel =
    strength === "strong"
      ? t("settings.strengthStrong")
      : strength === "fair"
        ? t("settings.strengthFair")
        : strength === "weak"
          ? t("settings.strengthWeak")
          : t("settings.strengthEmpty");

  function updatePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (current !== DEMO_ACCOUNTS.traveler.password) {
      setPasswordMessage({ text: t("settings.passwordWrong"), ok: false });
      return;
    }
    if (next.length < PASSWORD_RULES.minLength) {
      setPasswordMessage({ text: t("settings.passwordTooShort"), ok: false });
      return;
    }
    if (next !== confirm) {
      setPasswordMessage({ text: t("settings.passwordMismatch"), ok: false });
      return;
    }
    setPasswordMessage({ text: t("settings.passwordUpdated"), ok: true });
    setCurrent("");
    setNext("");
    setConfirm("");
  }

  async function enableTwoFactor(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{6}$/u.test(otp.trim())) {
      setTwoFactorError(t("settings.twoFactorInvalid"));
      return;
    }
    setBusy(true);
    try {
      const saved = await api.settings.saveSecurity(ACCOUNT_CUSTOMER_ID, { twoFactorEnabled: true });
      setDraft(saved);
      setSetupOpen(false);
      setTwoFactorError(null);
      setOtp("");
      setTwoFactorMessage(t("settings.twoFactorEnabled"));
      query.reload();
    } finally {
      setBusy(false);
    }
  }

  async function disableTwoFactor() {
    setBusy(true);
    try {
      const saved = await api.settings.saveSecurity(ACCOUNT_CUSTOMER_ID, { twoFactorEnabled: false });
      setDraft(saved);
      setTwoFactorMessage(t("settings.twoFactorDisabled"));
      query.reload();
    } finally {
      setBusy(false);
    }
  }

  async function signOutSession(id: string) {
    setBusy(true);
    try {
      const saved = await api.settings.saveSecurity(ACCOUNT_CUSTOMER_ID, {
        sessions: security.sessions.filter((session) => session.id !== id),
      });
      setDraft(saved);
      setSessionMessage(t("settings.sessionSignedOut"));
      query.reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title={t("settings.tabSecurity")} lede={t("settings.lede")} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Password */}
        <Panel title={t("settings.passwordTitle")} subtitle={t("settings.passwordSubtitle")}>
          <form onSubmit={updatePassword} className="flex flex-col gap-4" noValidate>
            <Field label={t("settings.currentPassword")} htmlFor="sec-current">
              <Input
                id="sec-current"
                type="password"
                dir="ltr"
                autoComplete="current-password"
                value={current}
                onChange={(event) => setCurrent(event.target.value)}
              />
            </Field>
            <Field label={t("settings.newPassword")} htmlFor="sec-new">
              <Input
                id="sec-new"
                type="password"
                dir="ltr"
                autoComplete="new-password"
                value={next}
                onChange={(event) => setNext(event.target.value)}
              />
            </Field>
            <div>
              <div className="flex items-center gap-2 font-sans text-xs text-muted-foreground">
                <span>{t("settings.strength")}:</span>
                <span
                  className={
                    strength === "strong"
                      ? "font-semibold text-success"
                      : strength === "fair"
                        ? "font-semibold text-warning"
                        : strength === "weak"
                          ? "font-semibold text-destructive"
                          : ""
                  }
                >
                  {strengthLabel}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <div
                  className={`h-full rounded-full transition-[width] ${
                    strength === "strong"
                      ? "w-full bg-success"
                      : strength === "fair"
                        ? "w-2/3 bg-warning"
                        : strength === "weak"
                          ? "w-1/3 bg-destructive"
                          : "w-0"
                  }`}
                />
              </div>
            </div>
            <Field label={t("settings.confirmPassword")} htmlFor="sec-confirm">
              <Input
                id="sec-confirm"
                type="password"
                dir="ltr"
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
              />
            </Field>
            {passwordMessage ? (
              <p
                role="status"
                className={`font-sans text-sm ${passwordMessage.ok ? "text-success" : "text-destructive"}`}
              >
                {passwordMessage.text}
              </p>
            ) : null}
            <div>
              <Button type="submit">
                <Lock className="size-4" aria-hidden="true" />
                {t("settings.updatePassword")}
              </Button>
            </div>
          </form>
        </Panel>

        {/* Two-factor */}
        <Panel title={t("settings.twoFactorTitle")}>
          {security.twoFactorEnabled ? (
            <>
              <p className="inline-flex items-center gap-2 font-sans text-sm font-semibold text-success">
                <Shield className="size-4" aria-hidden="true" />
                {t("settings.twoFactorOn")}
              </p>
              {twoFactorMessage ? (
                <p role="status" className="mt-2 font-sans text-sm text-muted-foreground">
                  {twoFactorMessage}
                </p>
              ) : null}
              <div className="mt-4">
                <Button variant="outline" loading={busy} onClick={() => void disableTwoFactor()}>
                  {t("settings.twoFactorDisable")}
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="font-sans text-sm text-muted-foreground">{t("settings.twoFactorOff")}</p>
              {!setupOpen ? (
                <div className="mt-4">
                  <Button onClick={() => setSetupOpen(true)}>
                    <KeyRound className="size-4" aria-hidden="true" />
                    {t("settings.twoFactorSetup")}
                  </Button>
                </div>
              ) : (
                <form onSubmit={enableTwoFactor} className="mt-4 flex flex-col gap-4" noValidate>
                  <div className="flex flex-col items-center gap-2 rounded-[var(--radius-control)] border border-border p-4 sm:flex-row sm:items-start">
                    <QrCode
                      value={`otpauth://totp/Karvan:sara.ahmadi@example.com?secret=${TWO_FACTOR_SECRET}&issuer=Karvan`}
                      size={120}
                      label={t("settings.twoFactorScan")}
                    />
                    <div className="min-w-0 text-center sm:text-start">
                      <p className="font-sans text-sm">{t("settings.twoFactorScan")}</p>
                      <p className="mt-2 font-sans text-xs text-muted-foreground">{t("settings.twoFactorKey")}</p>
                      <p className="font-mono text-sm tracking-wide" dir="ltr">
                        {TWO_FACTOR_SECRET}
                      </p>
                      <p className="mt-3 font-sans text-xs text-muted-foreground">{t("settings.twoFactorRecovery")}</p>
                      <div className="mt-1 grid grid-cols-2 gap-1 font-mono text-xs" dir="ltr">
                        {RECOVERY_CODES.map((code) => (
                          <span key={code} className="rounded bg-muted px-1.5 py-0.5">
                            {code}
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(RECOVERY_CODES.join("\n")).then(
                            () => setCodesCopied(true),
                            () => undefined,
                          );
                        }}
                        className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
                      >
                        <Copy className="size-3.5" aria-hidden="true" />
                        {codesCopied ? t("settings.twoFactorCodesCopied") : t("settings.twoFactorCopy")}
                      </button>
                    </div>
                  </div>
                  <Field
                    label={t("settings.twoFactorConfirm")}
                    htmlFor="sec-otp"
                    error={twoFactorError ?? undefined}
                  >
                    <Input
                      id="sec-otp"
                      dir="ltr"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder={t("settings.twoFactorConfirmPlaceholder")}
                      value={otp}
                      onChange={(event) => setOtp(event.target.value.replace(/\D/gu, ""))}
                    />
                  </Field>
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" loading={busy}>
                      {t("settings.twoFactorEnable")}
                    </Button>
                    <Button type="button" variant="ghost" onClick={() => setSetupOpen(false)}>
                      {t("common.cancel")}
                    </Button>
                  </div>
                </form>
              )}
            </>
          )}
        </Panel>
      </div>

      {/* Sessions + history */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title={t("settings.sessionsTitle")} subtitle={t("settings.sessionsSubtitle")}>
          {sessionMessage ? (
            <p role="status" className="mb-3 font-sans text-sm text-success">
              {sessionMessage}
            </p>
          ) : null}
          <ul className="flex flex-col divide-y divide-border">
            {security.sessions.map((session) => (
              <li key={session.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <span className="inline-flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    {session.device.toLowerCase().includes("iphone") ? (
                      <Smartphone className="size-4" aria-hidden="true" />
                    ) : (
                      <Laptop className="size-4" aria-hidden="true" />
                    )}
                  </span>
                  <div>
                    <p className="font-sans text-sm font-semibold">{session.device}</p>
                    <p className="font-sans text-xs text-muted-foreground">
                      {session.location} · {formatDate(session.lastActiveAt.slice(0, 10), locale)}
                    </p>
                  </div>
                </div>
                {session.current ? (
                  <StatusPill status="confirmed" label={t("settings.currentSession")} />
                ) : (
                  <Button size="sm" variant="outline" loading={busy} onClick={() => void signOutSession(session.id)}>
                    {t("settings.signOutSession")}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title={t("settings.historyTitle")}>
          <ul className="flex flex-col divide-y divide-border">
            {security.loginHistory.map((event) => (
              <li key={event.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="font-sans text-sm font-medium">{event.device}</p>
                  <p className="font-sans text-xs text-muted-foreground">
                    {event.location} · {formatDate(event.at.slice(0, 10), locale)}
                  </p>
                </div>
                <StatusPill
                  status={event.success ? "succeeded" : "failed"}
                  label={event.success ? t("settings.historySuccess") : t("settings.historyFailed")}
                />
              </li>
            ))}
          </ul>
        </Panel>
      </div>

    </div>
  );
}

/* -------------------------------------------------------------- preferences */

const INTERESTS = [
  "culture",
  "food",
  "adventure",
  "beach",
  "wildlife",
  "wellness",
  "photography",
  "shopping",
] as const;

export function PreferencesView() {
  const t = useTranslations("account");
  const hydrated = useHydrated();
  const [draft, setDraft] = React.useState<AccountPreferences | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const query = useAccountQuery(async () => {
    if (!hydrated) return null;
    return api.settings.preferences(ACCOUNT_CUSTOMER_ID);
  }, [hydrated]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const prefs = draft ?? query.data;

  function update(patch: Partial<AccountPreferences>) {
    setDraft({ ...prefs, ...patch });
    setMessage(null);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = accountPreferencesSchema.safeParse(prefs);
    if (!parsed.success) return;
    setBusy(true);
    try {
      await api.settings.savePreferences(ACCOUNT_CUSTOMER_ID, parsed.data);
      setDraft(null);
      setMessage(t("settings.preferencesSaved"));
      query.reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title={t("settings.preferencesTitle")} lede={t("settings.preferencesSubtitle")} />
      {message ? (
        <p role="status" className="mb-4 font-sans text-sm text-success">
          {message}
        </p>
      ) : null}

      <Panel className="max-w-2xl">
        <form onSubmit={save} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="pref-language" className="font-sans text-sm font-medium">{t("settings.language")}</label>
            <Select
              id="pref-language"
              value={prefs.language}
              onChange={(value) => update({ language: value as AccountPreferences["language"] })}
              options={[
                { value: "en", label: t("settings.languageEn") },
                { value: "fa", label: t("settings.languageFa") },
              ]}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="pref-currency" className="font-sans text-sm font-medium">{t("settings.currency")}</label>
            <Select
              id="pref-currency"
              value={prefs.currency}
              onChange={(value) => update({ currency: value as AccountPreferences["currency"] })}
              options={CURRENCIES.map((currency) => ({
                value: currency.code,
                label: `${currency.code} — ${currency.label.en}`,
              }))}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="pref-calendar" className="font-sans text-sm font-medium">{t("settings.calendar")}</label>
            <Select
              id="pref-calendar"
              value={prefs.calendar}
              onChange={(value) => update({ calendar: value as AccountPreferences["calendar"] })}
              options={[
                { value: "gregory", label: t("settings.calendarGregory") },
                { value: "persian", label: t("settings.calendarPersian") },
              ]}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="pref-units" className="font-sans text-sm font-medium">{t("settings.units")}</label>
            <Select
              id="pref-units"
              value={prefs.units}
              onChange={(value) => update({ units: value as AccountPreferences["units"] })}
              options={[
                { value: "metric", label: t("settings.unitsMetric") },
                { value: "imperial", label: t("settings.unitsImperial") },
              ]}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="pref-seat" className="font-sans text-sm font-medium">{t("settings.seat")}</label>
            <Select
              id="pref-seat"
              value={prefs.seat}
              onChange={(value) => update({ seat: value as AccountPreferences["seat"] })}
              options={[
                { value: "window", label: t("settings.seatWindow") },
                { value: "aisle", label: t("settings.seatAisle") },
                { value: "no-preference", label: t("settings.seatNone") },
              ]}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="pref-room" className="font-sans text-sm font-medium">{t("settings.room")}</label>
            <Select
              id="pref-room"
              value={prefs.room}
              onChange={(value) => update({ room: value as AccountPreferences["room"] })}
              options={[
                { value: "double", label: t("settings.roomDouble") },
                { value: "twin", label: t("settings.roomTwin") },
                { value: "single", label: t("settings.roomSingle") },
              ]}
            />
          </div>

          <div className="sm:col-span-2">
            <p className="font-sans text-sm font-medium">{t("settings.interests")}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {INTERESTS.map((interest) => {
                const key = `interest${interest.charAt(0).toUpperCase()}${interest.slice(1)}`;
                const checked = prefs.interests.includes(interest);
                return (
                  <label
                    key={interest}
                    className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border px-3 font-sans text-sm ${
                      checked ? "border-primary bg-primary-soft text-primary" : "border-border"
                    }`}
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(value) => {
                        const nextList = value
                          ? [...prefs.interests, interest]
                          : prefs.interests.filter((item) => item !== interest);
                        update({ interests: nextList });
                      }}
                      aria-label={t(`settings.${key}` as never)}
                    />
                    {t(`settings.${key}` as never)}
                  </label>
                );
              })}
            </div>
          </div>

          <Field label={t("settings.dietary")} htmlFor="pref-dietary" className="sm:col-span-2">
            <Input
              id="pref-dietary"
              value={prefs.dietary}
              onChange={(event) => update({ dietary: event.target.value })}
            />
          </Field>

          <label className="inline-flex items-center gap-3 font-sans text-sm sm:col-span-2">
            <Switch
              checked={prefs.marketing}
              onCheckedChange={(checked) => update({ marketing: Boolean(checked) })}
              aria-label={t("settings.marketing")}
            />
            {t("settings.marketing")}
          </label>

          <div className="sm:col-span-2">
            <Button type="submit" loading={busy}>
              {t("common.save")}
            </Button>
          </div>
        </form>
      </Panel>
    </div>
  );
}

/* ------------------------------------------------------------------ privacy */

export function PrivacyView() {
  const t = useTranslations("account");
  const hydrated = useHydrated();
  const router = useRouter();
  const signOut = useSession((state) => state.signOut);
  const [typed, setTyped] = React.useState("");
  const [message, setMessage] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  if (!hydrated) return <LoadingPanel />;

  async function downloadData() {
    setBusy(true);
    try {
      const [profile, preferences, bookings, collections, wishlist, documents, transactions, reviews] =
        await Promise.all([
          api.settings.profile(ACCOUNT_CUSTOMER_ID),
          api.settings.preferences(ACCOUNT_CUSTOMER_ID),
          api.bookings.list(ACCOUNT_CUSTOMER_ID),
          api.wishlist.collections(ACCOUNT_CUSTOMER_ID),
          api.wishlist.items(ACCOUNT_CUSTOMER_ID),
          api.documents.list(ACCOUNT_CUSTOMER_ID),
          api.accountPayments.transactions(ACCOUNT_CUSTOMER_ID),
          api.reviews.mine(ACCOUNT_CUSTOMER_ID),
        ]);
      const payload = {
        exportedAt: new Date().toISOString(),
        profile,
        preferences,
        bookings,
        collections,
        wishlist,
        documents,
        transactions,
        reviews,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "karvan-my-data.json";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setMessage(t("settings.downloadReady"));
    } finally {
      setBusy(false);
    }
  }

  async function deleteAccount() {
    if (typed !== "DELETE") return;
    setBusy(true);
    try {
      await api.settings.deleteAccount(ACCOUNT_CUSTOMER_ID);
      signOut();
      router.push("/");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title={t("settings.privacyTitle")} lede={t("settings.privacySubtitle")} />

      {message ? (
        <p role="status" className="mb-4 font-sans text-sm text-success">
          {message}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title={t("settings.downloadTitle")}>
          <p className="font-sans text-sm text-muted-foreground">{t("settings.downloadLede")}</p>
          <div className="mt-4">
            <Button loading={busy} onClick={() => void downloadData()}>
              <Download className="size-4" aria-hidden="true" />
              {t("settings.downloadButton")}
            </Button>
          </div>
        </Panel>

        <Panel className="border-destructive/40">
          <h2 className="inline-flex items-center gap-2 font-display text-xl">
            <Trash2 className="size-5 text-destructive" aria-hidden="true" />
            {t("settings.deleteTitle")}
          </h2>
          <p className="mt-1.5 font-sans text-sm text-muted-foreground">{t("settings.deleteLede")}</p>
          <div className="mt-4 flex flex-col gap-3">
            <Field
              label={t("settings.deleteType")}
              htmlFor="privacy-delete"
              error={typed.length > 0 && typed !== "DELETE" ? t("settings.deleteMismatch") : undefined}
            >
              <Input
                id="privacy-delete"
                dir="ltr"
                autoComplete="off"
                placeholder={t("settings.deletePlaceholder")}
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
              />
            </Field>
            <div>
              <Button variant="destructive" disabled={typed !== "DELETE"} loading={busy} onClick={() => void deleteAccount()}>
                {t("settings.deleteButton")}
              </Button>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}
