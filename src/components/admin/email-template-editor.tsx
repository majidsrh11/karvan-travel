"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ArrowDown, ArrowUp, ArrowLeft, Monitor, Plus, Send, Smartphone, Trash2 } from "lucide-react";
import {
  EMAIL_SAMPLE_VALUES,
  EMAIL_TEMPLATES,
  EMAIL_TEMPLATE_STORAGE_PREFIX,
  EMAIL_VARIABLES,
  fillEmailVariables,
  type EmailBlock,
  type EmailBlockType,
  type EmailTemplateContent,
} from "@/config/email-templates";
import { EmptyState, PageHeader, Panel } from "./ui";
import { useHydrated } from "./opsutil";

type LocaleKey = "en" | "fa";
type Device = "desktop" | "mobile";

function readStored(id: string): { en: EmailTemplateContent; fa: EmailTemplateContent } | null {
  try {
    const raw = window.localStorage.getItem(`${EMAIL_TEMPLATE_STORAGE_PREFIX}${id}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { en?: EmailTemplateContent; fa?: EmailTemplateContent };
    return parsed.en && parsed.fa ? { en: parsed.en, fa: parsed.fa } : null;
  } catch {
    return null;
  }
}

/**
 * Email template editor (row 63): visual block list (heading, paragraph, button,
 * detail), variable chips, EN/FA editing with RTL preview, desktop/mobile device
 * preview and a simulated "send test". Edits persist in this browser only.
 */
export function EmailTemplateEditor({ templateId }: { templateId: string }) {
  const t = useTranslations("admin.emailTemplates");
  const hydrated = useHydrated();

  const template = EMAIL_TEMPLATES.find((item) => item.id === templateId) ?? EMAIL_TEMPLATES[0]!;
  const [content, setContent] = React.useState<{ en: EmailTemplateContent; fa: EmailTemplateContent }>(
    () => readStored(template.id) ?? { en: template.en, fa: template.fa },
  );
  const [localeTab, setLocaleTab] = React.useState<LocaleKey>("en");
  const [device, setDevice] = React.useState<Device>("desktop");
  const [selectedBlock, setSelectedBlock] = React.useState<string | null>(
    () => (readStored(template.id) ?? { en: template.en }).en.blocks[0]?.id ?? null,
  );
  const [status, setStatus] = React.useState<"idle" | "saved">("idle");
  const [testEmail, setTestEmail] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [sentTo, setSentTo] = React.useState<string | null>(null);
  const blockSeq = React.useRef(0);

  if (!hydrated) {
    return <div className="h-64 animate-pulse rounded-[var(--radius-card)] bg-muted" aria-hidden="true" />;
  }

  const current = content[localeTab];
  const rtl = localeTab === "fa";
  const name =
    template.nameKey === "templates.bookingConfirmation"
      ? t("templates.bookingConfirmation")
      : template.nameKey === "templates.paymentReceipt"
        ? t("templates.paymentReceipt")
        : template.nameKey === "templates.refundNotice"
          ? t("templates.refundNotice")
          : t("templates.proposal");

  function updateLocale(patch: Partial<EmailTemplateContent>) {
    setContent((prev) => ({ ...prev, [localeTab]: { ...prev[localeTab], ...patch } }));
    setStatus("idle");
    setSentTo(null);
  }

  function updateBlock(id: string, patch: Partial<EmailBlock>) {
    updateLocale({
      blocks: current.blocks.map((block) => (block.id === id ? { ...block, ...patch } : block)),
    });
  }

  function moveBlock(index: number, direction: -1 | 1) {
    const next = [...current.blocks];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target]!, next[index]!];
    updateLocale({ blocks: next });
  }

  function removeBlock(id: string) {
    updateLocale({ blocks: current.blocks.filter((block) => block.id !== id) });
    if (selectedBlock === id) setSelectedBlock(null);
  }

  function addBlock(type: EmailBlockType) {
    const block: EmailBlock = {
      id: `blk-new-${blockSeq.current++}-${current.blocks.length}`,
      type,
      text: type === "heading" ? "New heading" : type === "button" ? "Click here" : "New text",
      ...(type === "detail" ? { label: "Label" } : {}),
      ...(type === "button" ? { url: "/account/trips" } : {}),
    };
    updateLocale({ blocks: [...current.blocks, block] });
    setSelectedBlock(block.id);
  }

  function insertVariable(variable: string) {
    const target = selectedBlock ?? current.blocks[current.blocks.length - 1]?.id;
    if (!target) return;
    const block = current.blocks.find((item) => item.id === target);
    if (!block) return;
    updateBlock(target, { text: `${block.text}{{${variable}}}` });
  }

  function save() {
    try {
      window.localStorage.setItem(
        `${EMAIL_TEMPLATE_STORAGE_PREFIX}${template.id}`,
        JSON.stringify(content),
      );
    } catch {
      // Storage blocked: the edits still work for this page.
    }
    setStatus("saved");
  }

  function resetTemplate() {
    try {
      window.localStorage.removeItem(`${EMAIL_TEMPLATE_STORAGE_PREFIX}${template.id}`);
    } catch {
      // ignore
    }
    setContent({ en: template.en, fa: template.fa });
    setStatus("idle");
  }

  function sendTest(event: React.FormEvent) {
    event.preventDefault();
    if (!testEmail.trim()) return;
    setSending(true);
    setSentTo(null);
    window.setTimeout(() => {
      setSending(false);
      setSentTo(testEmail.trim());
    }, 500);
  }

  return (
    <>
      <PageHeader
        title={name}
        lede={t("lede")}
        action={
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={resetTemplate}
              className="inline-flex min-h-9 items-center rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
            >
              {t("reset")}
            </button>
            <button
              type="button"
              onClick={save}
              className="inline-flex min-h-9 items-center rounded-full bg-primary px-4 font-sans text-xs font-semibold text-primary-foreground hover:brightness-110"
            >
              {t("save")}
            </button>
            <Link
              href="/admin/settings/email-templates"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 font-sans text-xs font-semibold hover:bg-muted"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" /> {t("back")}
            </Link>
          </div>
        }
      />

      {status === "saved" ? (
        <p role="status" className="mb-3 font-sans text-xs font-medium text-success">
          {t("saved")}
        </p>
      ) : null}

      <div className="grid items-start gap-4 xl:grid-cols-[1.15fr_1fr]">
        <div className="flex flex-col gap-4">
          <Panel bodyClassName="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div role="group" aria-label={t("locale")} className="inline-flex rounded-full border border-border p-0.5">
                {(["en", "fa"] as LocaleKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={localeTab === key}
                    onClick={() => {
                      setLocaleTab(key);
                      setSelectedBlock(content[key].blocks[0]?.id ?? null);
                    }}
                    className={`rounded-full px-3 py-1 font-sans text-xs font-semibold ${
                      localeTab === key ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {t(key)}
                  </button>
                ))}
              </div>
              <div role="group" aria-label={t("device")} className="inline-flex rounded-full border border-border p-0.5">
                <button
                  type="button"
                  aria-pressed={device === "desktop"}
                  onClick={() => setDevice("desktop")}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-sans text-xs font-semibold ${
                    device === "desktop" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                  }`}
                >
                  <Monitor className="size-3.5" aria-hidden="true" /> {t("desktop")}
                </button>
                <button
                  type="button"
                  aria-pressed={device === "mobile"}
                  onClick={() => setDevice("mobile")}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-sans text-xs font-semibold ${
                    device === "mobile" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                  }`}
                >
                  <Smartphone className="size-3.5" aria-hidden="true" /> {t("mobile")}
                </button>
              </div>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-sans text-[11px] font-semibold text-muted-foreground">{t("subject")}</span>
              <input
                value={current.subject}
                onChange={(event) => updateLocale({ subject: event.target.value })}
                dir={rtl ? "rtl" : "ltr"}
                className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-sans text-[11px] font-semibold text-muted-foreground">{t("preheader")}</span>
              <input
                value={current.preheader}
                onChange={(event) => updateLocale({ preheader: event.target.value })}
                dir={rtl ? "rtl" : "ltr"}
                className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              />
            </label>
          </Panel>

          <Panel
            title={t("blocks")}
            bodyClassName="flex flex-col gap-3"
            action={
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["heading", t("addHeading")],
                    ["paragraph", t("addParagraph")],
                    ["detail", t("addDetail")],
                    ["button", t("addButton")],
                  ] as [EmailBlockType, string][]
                ).map(([type, label]) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => addBlock(type)}
                    className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 font-sans text-[11px] font-semibold hover:bg-muted"
                  >
                    <Plus className="size-3" aria-hidden="true" /> {label}
                  </button>
                ))}
              </div>
            }
          >
            {current.blocks.length === 0 ? (
              <EmptyState title={t("emptyBlocks")} />
            ) : (
              <ol className="flex flex-col gap-2.5">
                {current.blocks.map((block, index) => {
                  const selected = selectedBlock === block.id;
                  return (
                    <li
                      key={block.id}
                      onClick={() => setSelectedBlock(block.id)}
                      className={`rounded-[var(--radius-control)] border p-3 ${
                        selected ? "border-primary bg-primary-soft/40" : "border-border"
                      }`}
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="font-sans text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          {t(`types.${block.type}`)}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={(event) => {
                              event.stopPropagation();
                              moveBlock(index, -1);
                            }}
                            aria-label={t("moveUp")}
                            className="inline-flex size-7 items-center justify-center rounded-full border border-border hover:bg-muted disabled:opacity-35"
                          >
                            <ArrowUp className="size-3" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={index === current.blocks.length - 1}
                            onClick={(event) => {
                              event.stopPropagation();
                              moveBlock(index, 1);
                            }}
                            aria-label={t("moveDown")}
                            className="inline-flex size-7 items-center justify-center rounded-full border border-border hover:bg-muted disabled:opacity-35"
                          >
                            <ArrowDown className="size-3" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              removeBlock(block.id);
                            }}
                            aria-label={t("removeBlock")}
                            className="inline-flex size-7 items-center justify-center rounded-full border border-border text-destructive hover:bg-muted"
                          >
                            <Trash2 className="size-3" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      {block.type === "detail" ? (
                        <div className="mb-2 flex flex-col gap-1">
                          <span className="font-sans text-[11px] text-muted-foreground">{t("label")}</span>
                          <input
                            value={block.label ?? ""}
                            onClick={(event) => event.stopPropagation()}
                            onChange={(event) => updateBlock(block.id, { label: event.target.value })}
                            className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm"
                          />
                        </div>
                      ) : null}
                      <label className="flex flex-col gap-1">
                        <span className="font-sans text-[11px] text-muted-foreground">
                          {block.type === "button" ? t("buttonText") : t("text")}
                        </span>
                        <textarea
                          value={block.text}
                          rows={block.type === "paragraph" ? 3 : 1}
                          dir={rtl ? "rtl" : "ltr"}
                          onClick={(event) => event.stopPropagation()}
                          onFocus={() => setSelectedBlock(block.id)}
                          onChange={(event) => updateBlock(block.id, { text: event.target.value })}
                          className="w-full rounded-[var(--radius-control)] border border-border bg-background p-2.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                        />
                      </label>
                      {block.type === "button" ? (
                        <label className="mt-2 flex flex-col gap-1">
                          <span className="font-sans text-[11px] text-muted-foreground">{t("buttonUrl")}</span>
                          <input
                            value={block.url ?? ""}
                            onClick={(event) => event.stopPropagation()}
                            onChange={(event) => updateBlock(block.id, { url: event.target.value })}
                            className="min-h-9 rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm"
                          />
                        </label>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            )}
          </Panel>

          <Panel title={t("variables")} bodyClassName="flex flex-col gap-2">
            <p className="font-sans text-xs text-muted-foreground">{t("variablesHint")}</p>
            <div className="flex flex-wrap gap-1.5">
              {EMAIL_VARIABLES.map((variable) => (
                <button
                  key={variable}
                  type="button"
                  onClick={() => insertVariable(variable)}
                  className="rounded-full border border-border bg-background px-2.5 py-1 font-mono text-[11px] hover:border-primary hover:text-primary"
                >
                  {`{{${variable}}}`}
                </button>
              ))}
            </div>
          </Panel>
        </div>

        <div className="flex flex-col gap-4 xl:sticky xl:top-4">
          <Panel title={t("preview")} bodyClassName="flex flex-col gap-3">
            <p className="truncate font-sans text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">{t("previewSubject")}:</span>{" "}
              {fillEmailVariables(current.subject)}
            </p>
            <div className="flex justify-center overflow-x-auto rounded-[var(--radius-control)] bg-muted/60 p-3">
              <div
                dir={rtl ? "rtl" : "ltr"}
                style={{ maxWidth: device === "mobile" ? 340 : 560 }}
                className="w-full overflow-hidden rounded-[var(--radius-control)] border border-border bg-card shadow-sm transition-[max-width] duration-[var(--duration-2)] ease-[var(--ease-karvan)]"
              >
                <div className="border-b border-border bg-primary px-5 py-3">
                  <p className="font-display text-lg text-primary-foreground">Karvan Journeys</p>
                </div>
                <div className="flex flex-col gap-3 px-5 py-4">
                  <p className="hidden font-sans text-[11px] text-muted-foreground sm:block">
                    {fillEmailVariables(current.preheader)}
                  </p>
                  {current.blocks.map((block) => {
                    const text = fillEmailVariables(block.text);
                    if (block.type === "heading") {
                      return (
                        <p key={block.id} className="font-display text-xl leading-tight">
                          {text}
                        </p>
                      );
                    }
                    if (block.type === "paragraph") {
                      return (
                        <p key={block.id} className="font-sans text-sm leading-relaxed text-muted-foreground">
                          {text}
                        </p>
                      );
                    }
                    if (block.type === "detail") {
                      return (
                        <div key={block.id} className="flex items-center justify-between gap-3 border-b border-border/60 pb-2 font-sans text-xs">
                          <span className="text-muted-foreground">{fillEmailVariables(block.label ?? "")}</span>
                          <span className="font-semibold">{text}</span>
                        </div>
                      );
                    }
                    return (
                      <span
                        key={block.id}
                        className="inline-flex w-fit items-center rounded-full bg-primary px-4 py-2 font-sans text-xs font-semibold text-primary-foreground"
                      >
                        {text}
                      </span>
                    );
                  })}
                </div>
                <div className="border-t border-border px-5 py-3 font-sans text-[10px] text-muted-foreground">
                  Karvan Journeys · karvanjourneys.example
                </div>
              </div>
            </div>
            <p className="font-sans text-[11px] text-muted-foreground">
              {t("sampleValues", {
                customer: EMAIL_SAMPLE_VALUES.customerName,
                ref: EMAIL_SAMPLE_VALUES.bookingRef,
              })}
            </p>
          </Panel>

          <Panel title={t("sendTest")} bodyClassName="flex flex-col gap-2">
            <form onSubmit={sendTest} className="flex flex-wrap items-end gap-2">
              <label className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="font-sans text-[11px] font-semibold text-muted-foreground">{t("sendTo")}</span>
                <input
                  type="email"
                  required
                  value={testEmail}
                  onChange={(event) => setTestEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="min-h-9 w-full rounded-[var(--radius-control)] border border-border bg-background px-2.5 font-sans text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                />
              </label>
              <button
                type="submit"
                disabled={sending}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-4 font-sans text-xs font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-45"
              >
                <Send className="size-3.5" aria-hidden="true" /> {sending ? t("sending") : t("send")}
              </button>
            </form>
            {sentTo ? (
              <p role="status" className="font-sans text-xs font-medium text-success">
                {t("sentDemo", { email: sentTo })}
              </p>
            ) : null}
            <p className="font-sans text-[11px] text-muted-foreground">{t("sendNote")}</p>
          </Panel>
        </div>
      </div>
    </>
  );
}
