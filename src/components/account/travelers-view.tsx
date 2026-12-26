"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Download, FileText, Plus, Trash2, User, Users } from "lucide-react";
import { api } from "@/lib/api/client";
import { formatDate } from "@/lib/format";
import { maskPassport, passportStatus } from "@/lib/account/logic";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/toggle";
import {
  EmptyState,
  ErrorPanel,
  LoadingPanel,
  PageHeader,
  Panel,
  Select,
  StatusPill,
  useAccountQuery,
  ACCOUNT_CUSTOMER_ID,
} from "./ui";
import type { AccountDocument, NewDocumentInput } from "@/lib/schemas/account";
import type { Traveler } from "@/lib/schemas";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

type Relationship = Traveler["relationship"];

interface TravelerForm {
  id: string | null;
  firstName: string;
  lastName: string;
  relationship: Relationship;
  dateOfBirth: string;
  nationality: string;
  passportLast4: string;
  passportExpiry: string;
  dietary: string;
}

const EMPTY_TRAVELER: TravelerForm = {
  id: null,
  firstName: "",
  lastName: "",
  relationship: "friend",
  dateOfBirth: "1990-01-01",
  nationality: "IR",
  passportLast4: "",
  passportExpiry: "2030-01-01",
  dietary: "",
};

const EMPTY_DOC: NewDocumentInput = {
  travelerId: null,
  kind: "passport",
  title: "",
  fileName: "",
  expiresAt: null,
};

function downloadText(filename: string, text: string) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function TravelersView() {
  const t = useTranslations("account");
  const locale = useLocale();
  const hydrated = React.useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  const [travelerForm, setTravelerForm] = React.useState<TravelerForm | null>(null);
  const [travelerError, setTravelerError] = React.useState<string | null>(null);
  const [docForm, setDocForm] = React.useState<NewDocumentInput | null>(null);
  const [noExpiry, setNoExpiry] = React.useState(false);
  const [confirmTraveler, setConfirmTraveler] = React.useState<string | null>(null);
  const [confirmDoc, setConfirmDoc] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);

  const query = useAccountQuery(async () => {
    if (!hydrated) return null;
    const [travelers, documents] = await Promise.all([
      api.accountTravelers.list(ACCOUNT_CUSTOMER_ID),
      api.documents.list(ACCOUNT_CUSTOMER_ID),
    ]);
    return { travelers, documents };
  }, [hydrated]);

  if (!hydrated) return <LoadingPanel />;
  if (query.error) return <ErrorPanel onRetry={query.reload} />;
  if (query.loading || !query.data) return <LoadingPanel />;

  const { travelers, documents } = query.data;
  const todayISO = new Date().toISOString().slice(0, 10);

  function editTraveler(traveler: Traveler) {
    setTravelerError(null);
    setTravelerForm({
      id: traveler.id,
      firstName: traveler.firstName,
      lastName: traveler.lastName,
      relationship: traveler.relationship,
      dateOfBirth: traveler.dateOfBirth,
      nationality: traveler.nationality,
      passportLast4: traveler.passportLast4,
      passportExpiry: traveler.passportExpiry,
      dietary: traveler.dietary ?? "",
    });
  }

  async function saveTraveler(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!travelerForm || busy) return;
    if (
      travelerForm.firstName.trim().length < 1 ||
      travelerForm.lastName.trim().length < 1 ||
      !/^\d{4}$/u.test(travelerForm.passportLast4)
    ) {
      setTravelerError(t("travelers.invalidTraveler"));
      return;
    }
    setBusy(true);
    try {
      const id = travelerForm.id ?? `trav-local-${Date.now().toString(36)}`;
      await api.accountTravelers.save(ACCOUNT_CUSTOMER_ID, {
        id,
        customerId: ACCOUNT_CUSTOMER_ID,
        firstName: travelerForm.firstName.trim(),
        lastName: travelerForm.lastName.trim(),
        relationship: travelerForm.relationship,
        dateOfBirth: travelerForm.dateOfBirth,
        nationality: travelerForm.nationality.trim().toUpperCase().slice(0, 2) || "IR",
        passportLast4: travelerForm.passportLast4,
        passportExpiry: travelerForm.passportExpiry,
        dietary: travelerForm.dietary.trim() || undefined,
      });
      setMessage(travelerForm.id ? t("travelers.travelerUpdated") : t("travelers.travelerAdded"));
      setTravelerForm(null);
      query.reload();
    } finally {
      setBusy(false);
    }
  }

  async function removeTraveler(id: string) {
    await api.accountTravelers.remove(id);
    setConfirmTraveler(null);
    setMessage(t("travelers.travelerRemoved"));
    query.reload();
  }

  async function saveDocument(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!docForm || busy) return;
    setBusy(true);
    try {
      await api.documents.add(ACCOUNT_CUSTOMER_ID, {
        ...docForm,
        title: docForm.title.trim() || docForm.fileName.trim(),
        fileName: docForm.fileName.trim() || "document.pdf",
        expiresAt: noExpiry ? null : docForm.expiresAt,
      });
      setDocForm(null);
      setNoExpiry(false);
      setMessage(t("travelers.docAdded"));
      query.reload();
    } finally {
      setBusy(false);
    }
  }

  async function removeDocument(id: string) {
    await api.documents.remove(id);
    setConfirmDoc(null);
    setMessage(t("travelers.docRemoved"));
    query.reload();
  }

  function expiryLabel(doc: AccountDocument) {
    if (!doc.expiresAt) return null;
    const status = passportStatus(doc.expiresAt, todayISO);
    return (
      <StatusPill
        status={status}
        label={
          status === "ok"
            ? t("travelers.expiryOk")
            : status === "expiring"
              ? t("travelers.expiryWarn")
              : t("travelers.expiryExpired")
        }
      />
    );
  }

  const docKindLabel = (kind: AccountDocument["kind"]) =>
    t(`travelers.doc${kind.charAt(0).toUpperCase()}${kind.slice(1)}` as never);

  return (
    <div>
      <PageHeader
        title={t("travelers.title")}
        lede={t("travelers.lede")}
        action={
          <Button
            onClick={() => {
              setTravelerError(null);
              setTravelerForm({ ...EMPTY_TRAVELER });
            }}
          >
            <Plus className="size-4" aria-hidden="true" />
            {t("travelers.addTraveler")}
          </Button>
        }
      />

      {message ? (
        <p role="status" className="mb-4 font-sans text-sm text-success">
          {message}
        </p>
      ) : null}

      {/* Co-traveler form */}
      {travelerForm ? (
        <Panel
          title={travelerForm.id ? t("travelers.editTraveler") : t("travelers.addTraveler")}
          className="mb-5"
        >
          <form onSubmit={saveTraveler} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
            <Field label={t("travelers.firstName")} htmlFor="trav-first">
              <Input
                id="trav-first"
                value={travelerForm.firstName}
                onChange={(event) => setTravelerForm({ ...travelerForm, firstName: event.target.value })}
              />
            </Field>
            <Field label={t("travelers.lastName")} htmlFor="trav-last">
              <Input
                id="trav-last"
                value={travelerForm.lastName}
                onChange={(event) => setTravelerForm({ ...travelerForm, lastName: event.target.value })}
              />
            </Field>
            <div className="flex flex-col gap-1.5">
              <span className="font-sans text-sm font-medium">{t("travelers.relationship")}</span>
              <Select
                value={travelerForm.relationship}
                onChange={(value) =>
                  setTravelerForm({ ...travelerForm, relationship: value as Relationship })
                }
                options={[
                  { value: "partner", label: t("travelers.relPartner") },
                  { value: "friend", label: t("travelers.relFriend") },
                  { value: "child", label: t("travelers.relChild") },
                  { value: "parent", label: t("travelers.relParent") },
                ]}
              />
            </div>
            <Field label={t("travelers.dob")} htmlFor="trav-dob">
              <Input
                id="trav-dob"
                type="date"
                value={travelerForm.dateOfBirth}
                onChange={(event) => setTravelerForm({ ...travelerForm, dateOfBirth: event.target.value })}
              />
            </Field>
            <Field label={t("travelers.nationality")} htmlFor="trav-nationality">
              <Input
                id="trav-nationality"
                dir="ltr"
                maxLength={2}
                className="uppercase"
                value={travelerForm.nationality}
                onChange={(event) => setTravelerForm({ ...travelerForm, nationality: event.target.value })}
              />
            </Field>
            <Field
              label={t("travelers.passportLast4")}
              htmlFor="trav-passport"
              error={travelerError ?? undefined}
            >
              <Input
                id="trav-passport"
                dir="ltr"
                inputMode="numeric"
                maxLength={4}
                value={travelerForm.passportLast4}
                onChange={(event) =>
                  setTravelerForm({ ...travelerForm, passportLast4: event.target.value.replace(/\D/gu, "") })
                }
              />
            </Field>
            <Field label={t("travelers.passportExpiry")} htmlFor="trav-expiry">
              <Input
                id="trav-expiry"
                type="date"
                value={travelerForm.passportExpiry}
                onChange={(event) => setTravelerForm({ ...travelerForm, passportExpiry: event.target.value })}
              />
            </Field>
            <Field label={t("travelers.dietary")} htmlFor="trav-dietary">
              <Input
                id="trav-dietary"
                value={travelerForm.dietary}
                placeholder={t("travelers.dietaryPlaceholder")}
                onChange={(event) => setTravelerForm({ ...travelerForm, dietary: event.target.value })}
              />
            </Field>
            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" loading={busy}>
                {t("common.save")}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setTravelerForm(null)}>
                {t("common.cancel")}
              </Button>
            </div>
          </form>
        </Panel>
      ) : null}

      <Panel title={t("travelers.profilesTitle")} subtitle={t("travelers.profilesSubtitle")}>
        {travelers.length === 0 ? (
          <EmptyState icon={<Users className="size-5" aria-hidden="true" />} title={t("travelers.profilesEmpty")} />
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {travelers.map((traveler) => {
              const status = passportStatus(traveler.passportExpiry, todayISO);
              return (
                <li key={traveler.id} className="rounded-[var(--radius-card)] border border-border p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex size-10 items-center justify-center rounded-full bg-primary-soft text-primary">
                        <User className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-sans text-sm font-semibold">
                          {traveler.firstName} {traveler.lastName}
                        </p>
                        <p className="font-sans text-xs text-muted-foreground">
                          {traveler.relationship === "self"
                            ? t("travelers.relSelf")
                            : t(`travelers.rel${traveler.relationship.charAt(0).toUpperCase()}${traveler.relationship.slice(1)}` as never)}
                        </p>
                      </div>
                    </div>
                    <StatusPill
                      status={status}
                      label={
                        status === "ok"
                          ? t("travelers.expiryOk")
                          : status === "expiring"
                            ? t("travelers.expiryWarn")
                            : t("travelers.expiryExpired")
                      }
                    />
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-2 font-sans text-xs">
                    <div>
                      <dt className="text-muted-foreground">{t("travelers.nationality")}</dt>
                      <dd className="font-medium">{traveler.nationality}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{t("travelers.passportMasked")}</dt>
                      <dd className="font-mono font-medium">{maskPassport(traveler.passportLast4)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{t("travelers.passportExpiry")}</dt>
                      <dd className="font-medium">{formatDate(traveler.passportExpiry, locale)}</dd>
                    </div>
                    {traveler.dietary ? (
                      <div>
                        <dt className="text-muted-foreground">{t("travelers.dietary")}</dt>
                        <dd className="font-medium">{traveler.dietary}</dd>
                      </div>
                    ) : null}
                  </dl>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => editTraveler(traveler)}>
                      {t("common.edit")}
                    </Button>
                    {confirmTraveler === traveler.id ? (
                      <Button size="sm" variant="destructive" onClick={() => void removeTraveler(traveler.id)}>
                        {t("common.confirm")}
                      </Button>
                    ) : (
                      <button
                        type="button"
                        aria-label={t("common.delete")}
                        title={t("travelers.deleteConfirm")}
                        onClick={() => setConfirmTraveler(traveler.id)}
                        className="inline-flex size-9 items-center justify-center rounded-full border border-border text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      {/* Document vault */}
      <div className="mt-5">
        <Panel
          title={t("travelers.docsTitle")}
          subtitle={t("travelers.docsSubtitle")}
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setNoExpiry(false);
                setDocForm({ ...EMPTY_DOC });
              }}
            >
              <Plus className="size-3.5" aria-hidden="true" />
              {t("travelers.addDocument")}
            </Button>
          }
        >
          {docForm ? (
            <form onSubmit={saveDocument} className="mb-5 grid grid-cols-1 gap-4 rounded-[var(--radius-card)] border border-border p-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <span className="font-sans text-sm font-medium">{t("travelers.docKind")}</span>
                <Select
                  value={docForm.kind}
                  onChange={(value) => setDocForm({ ...docForm, kind: value as AccountDocument["kind"] })}
                  options={[
                    { value: "passport", label: t("travelers.docPassport") },
                    { value: "visa", label: t("travelers.docVisa") },
                    { value: "vaccination", label: t("travelers.docVaccination") },
                    { value: "insurance", label: t("travelers.docInsurance") },
                    { value: "ticket", label: t("travelers.docTicket") },
                    { value: "voucher", label: t("travelers.docVoucher") },
                  ]}
                />
              </div>
              <Field label={t("travelers.docTitle")} htmlFor="doc-title">
                <Input
                  id="doc-title"
                  value={docForm.title}
                  onChange={(event) => setDocForm({ ...docForm, title: event.target.value })}
                  placeholder={t("travelers.docTitlePlaceholder")}
                />
              </Field>
              <Field label={t("travelers.docFile")} htmlFor="doc-file">
                <Input
                  id="doc-file"
                  dir="ltr"
                  value={docForm.fileName}
                  onChange={(event) => setDocForm({ ...docForm, fileName: event.target.value })}
                  placeholder={t("travelers.docFilePlaceholder")}
                />
              </Field>
              <Field label={t("travelers.docExpiry")} htmlFor="doc-expiry">
                <Input
                  id="doc-expiry"
                  type="date"
                  disabled={noExpiry}
                  value={docForm.expiresAt ?? ""}
                  onChange={(event) => setDocForm({ ...docForm, expiresAt: event.target.value || null })}
                />
              </Field>
              <label className="inline-flex items-center gap-2 font-sans text-sm">
                <Checkbox
                  checked={noExpiry}
                  onCheckedChange={(checked) => setNoExpiry(Boolean(checked))}
                  aria-label={t("travelers.docNoExpiry")}
                />
                {t("travelers.docNoExpiry")}
              </label>
              <div className="flex gap-2 sm:col-span-2">
                <Button type="submit" loading={busy}>
                  {t("common.save")}
                </Button>
                <Button type="button" variant="ghost" onClick={() => setDocForm(null)}>
                  {t("common.cancel")}
                </Button>
              </div>
            </form>
          ) : null}

          {documents.length === 0 ? (
            <EmptyState icon={<FileText className="size-5" aria-hidden="true" />} title={t("travelers.docsEmpty")} />
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {documents.map((doc) => (
                <li key={doc.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <FileText className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-sans text-sm font-semibold">{doc.title}</p>
                    <p className="font-sans text-xs text-muted-foreground">
                      {docKindLabel(doc.kind)} · <span dir="ltr">{doc.fileName}</span>
                      {doc.expiresAt ? ` · ${t("common.expiry")} ${formatDate(doc.expiresAt, locale)}` : ""}
                    </p>
                  </div>
                  {expiryLabel(doc)}
                  <span className="font-sans text-[11px] text-muted-foreground">
                    {doc.offlineReady ? t("travelers.docOffline") : t("travelers.docOnline")}
                  </span>
                  <button
                    type="button"
                    aria-label={t("travelers.docDownload")}
                    onClick={() => downloadText(doc.fileName, `${doc.title}\n${doc.fileName}\n${doc.expiresAt ?? ""}`)}
                    className="inline-flex size-9 items-center justify-center rounded-full border border-border hover:bg-muted"
                  >
                    <Download className="size-3.5" aria-hidden="true" />
                  </button>
                  {confirmDoc === doc.id ? (
                    <Button size="sm" variant="destructive" onClick={() => void removeDocument(doc.id)}>
                      {t("common.confirm")}
                    </Button>
                  ) : (
                    <button
                      type="button"
                      aria-label={t("travelers.docRemove")}
                      title={t("travelers.docRemoveConfirm")}
                      onClick={() => setConfirmDoc(doc.id)}
                      className="inline-flex size-9 items-center justify-center rounded-full border border-border text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
