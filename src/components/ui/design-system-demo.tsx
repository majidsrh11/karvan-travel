"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Progress,
  Skeleton,
} from "@/components/ui/card";
import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
  Dialog,
  DialogContent,
  DialogTrigger,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
  Tooltip,
  TooltipProvider,
} from "@/components/ui/overlays";
import { Checkbox, Switch } from "@/components/ui/toggle";
import { CountUp, Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";

/** The interactive half of /design-system. Client-only because of state. */
export function DesignSystemDemo() {
  const t = useTranslations("designSystem");
  const b = t.raw("buttonLabels") as Record<string, string>;
  const fl = t.raw("fieldLabels") as Record<string, string>;
  const bl = t.raw("badgeLabels") as Record<string, string>;
  const tabsText = t.raw("tabContent") as Record<string, string>;

  return (
    <div className="flex flex-col gap-14">
      {/* Buttons */}
      <Section id="buttons" title={t("sections.buttons")}>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary">{b.primary}</Button>
          <Button variant="secondary">{b.secondary}</Button>
          <Button variant="outline">{b.outline}</Button>
          <Button variant="ghost">{b.ghost}</Button>
          <Button variant="soft">{b.soft}</Button>
          <Button variant="destructive">{b.destructive}</Button>
          <Button variant="link">{b.link}</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm">{b.primary}</Button>
          <Button size="md">{b.primary}</Button>
          <Button size="lg">{b.primary}</Button>
          <Button loading>{b.loading}</Button>
          <Button disabled>{b.disabled}</Button>
          <Button state="error" variant="outline">{b.error}</Button>
          <Button state="success" variant="outline">{b.success}</Button>
        </div>
      </Section>

      {/* Inputs */}
      <Section id="inputs" title={t("sections.inputs")}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={fl.name} htmlFor="ds-name" required>
            <Input placeholder={fl.namePlaceholder} />
          </Field>
          <Field label={fl.email} htmlFor="ds-email" hint={fl.emailHint}>
            <Input type="email" placeholder="sara@example.com" />
          </Field>
          <Field label={fl.email} htmlFor="ds-email-err" error={fl.emailError}>
            <Input type="email" defaultValue="not-an-email" />
          </Field>
          <Field label={fl.notes} htmlFor="ds-notes">
            <Textarea placeholder={fl.notes} />
          </Field>
        </div>
      </Section>

      {/* Badges */}
      <Section id="badges" title={t("sections.badges")}>
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{bl.bestSeller}</Badge>
          <Badge variant="accent">{bl.signature}</Badge>
          <Badge variant="highlight">{bl.deals}</Badge>
          <Badge variant="outline">{bl.new}</Badge>
          <Badge variant="success">{bl.guaranteed}</Badge>
          <Badge variant="warning">{bl.pending}</Badge>
          <Badge variant="destructive">{bl.deals}</Badge>
          <Badge variant="muted">{bl.new}</Badge>
        </div>
      </Section>

      {/* Cards & surfaces */}
      <Section id="surfaces" title={t("sections.surfaces")}>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Card interactive>
            <CardHeader>
              <CardTitle>{t("cardSummary")}</CardTitle>
              <CardDescription>{t("cardSummaryText")}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Progress value={64} label={t("aria.progress")} />
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-16" />
              </div>
            </CardContent>
            <CardFooter>
              <Button size="sm" variant="soft">{t("cardAction")}</Button>
            </CardFooter>
          </Card>

          <div className="grain relative overflow-hidden rounded-[var(--radius-card)] bg-night p-6 text-night-foreground">
            <p className="text-overline opacity-70">{t("surfaces.nightOverline")}</p>
            <p className="mt-2 font-display text-2xl">{t("surfaces.nightTitle")}</p>
          </div>

          <div className="topo rounded-[var(--radius-card)] border border-border bg-card p-6">
            <p className="text-overline text-muted-foreground">{t("surfaces.topoOverline")}</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {t("rtl.body")}
            </p>
          </div>
        </div>
      </Section>

      {/* Tabs & accordion */}
      <Section id="tabs" title={t("sections.tabs")}>
        <div className="grid gap-6 lg:grid-cols-2">
          <Tabs defaultValue="overview">
            <TabsList>
              <TabsTab value="overview">{t("tabs.overview")}</TabsTab>
              <TabsTab value="itinerary">{t("tabs.itinerary")}</TabsTab>
              <TabsTab value="dates">{t("tabs.dates")}</TabsTab>
            </TabsList>
            <TabsPanel value="overview">{tabsText.overview}</TabsPanel>
            <TabsPanel value="itinerary">{tabsText.itinerary}</TabsPanel>
            <TabsPanel value="dates">{tabsText.dates}</TabsPanel>
          </Tabs>

          <Accordion>
            <AccordionItem value="q1">
              <AccordionTrigger>{t("accordion.q1")}</AccordionTrigger>
              <AccordionPanel>
                <p className="px-5 pb-4">{t("accordion.a1")}</p>
              </AccordionPanel>
            </AccordionItem>
            <AccordionItem value="q2">
              <AccordionTrigger>{t("accordion.q2")}</AccordionTrigger>
              <AccordionPanel>
                <p className="px-5 pb-4">{t("accordion.a2")}</p>
              </AccordionPanel>
            </AccordionItem>
          </Accordion>
        </div>
      </Section>

      {/* Dialog, tooltip, toggles */}
      <Section id="overlays" title={t("sections.overlays")}>
        <div className="flex flex-wrap items-center gap-6">
          <Dialog>
            <DialogTrigger
              render={<Button variant="outline">{t("dialog.trigger")}</Button>}
            />
            <DialogContent
              title={t("dialog.title")}
              description={t("dialog.description")}
              closeLabel={t("dialog.close")}
            >
              <div className="flex justify-end gap-2">
                <Button variant="primary">{t("dialog.confirm")}</Button>
              </div>
            </DialogContent>
          </Dialog>

          <TooltipProvider>
            <Tooltip content={t("tooltipText")}>
              <span className="cursor-help font-sans text-sm text-muted-foreground underline decoration-dotted underline-offset-4">
                {t("tooltipTrigger")}
              </span>
            </Tooltip>
          </TooltipProvider>

          <label className="flex items-center gap-2 font-sans text-sm">
            <Checkbox defaultChecked aria-label={t("toggles.newsletter")} />
            {t("toggles.newsletter")}
          </label>
          <label className="flex items-center gap-2 font-sans text-sm">
            <Switch aria-label={t("toggles.sms")} />
            {t("toggles.sms")}
          </label>
        </div>
      </Section>

      {/* Motion */}
      <Section id="motion" title={t("sections.motion")}>
        <div className="flex flex-col gap-6">
          <Stagger className="grid gap-4 sm:grid-cols-3">
            <StaggerItem>
              <Reveal className="rounded-[var(--radius-card)] border border-border bg-card p-5">
                <p className="font-display text-3xl">
                  <CountUp to={12480} suffix="+" />
                </p>
                <p className="text-sm text-muted-foreground">
                  {t("motion.stats.travellers")}
                </p>
              </Reveal>
            </StaggerItem>
            <StaggerItem>
              <Reveal delay={0.05} className="rounded-[var(--radius-card)] border border-border bg-card p-5">
                <p className="font-display text-3xl">
                  <CountUp to={4.9} decimals={1} />
                </p>
                <p className="text-sm text-muted-foreground">
                  {t("motion.stats.rating")}
                </p>
              </Reveal>
            </StaggerItem>
            <StaggerItem>
              <Reveal delay={0.1} className="rounded-[var(--radius-card)] border border-border bg-card p-5">
                <p className="font-display text-3xl">
                  <CountUp to={140} />
                </p>
                <p className="text-sm text-muted-foreground">
                  {t("motion.stats.experts")}
                </p>
              </Reveal>
            </StaggerItem>
          </Stagger>
          <p className="text-sm text-muted-foreground">{t("motion.revealBody")}</p>
        </div>
      </Section>

      {/* Chart palette */}
      <Section id="chart" title={t("sections.chart")}>
        <div className="flex flex-wrap gap-4">
          {(
            [
              ["turquoise", "var(--chart-turquoise)"],
              ["saffron", "var(--chart-saffron)"],
              ["lapis", "var(--chart-lapis)"],
              ["pomegranate", "var(--chart-pomegranate)"],
              ["sage", "var(--chart-sage)"],
              ["clay", "var(--chart-clay)"],
            ] as const
          ).map(([key, value]) => (
            <div key={key} className="flex items-center gap-2">
              <span
                className="size-8 rounded-lg"
                style={{ backgroundColor: value }}
                aria-hidden="true"
              />
              <span className="font-sans text-sm">{t(`chart.${key}`)}</span>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex flex-col gap-5">
      <h2 id={`${id}-title`} className="font-display text-3xl">
        {title}
      </h2>
      {children}
    </section>
  );
}
