"use client";

import * as React from "react";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { Accordion as BaseAccordion } from "@base-ui/react/accordion";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/cn";

/* ------------------------------------------------------------------ Tabs */

export function Tabs({
  className,
  ...props
}: React.ComponentProps<typeof BaseTabs.Root>) {
  return <BaseTabs.Root className={cn("flex flex-col gap-4", className)} {...props} />;
}

export function TabsList({
  className,
  ...props
}: React.ComponentProps<typeof BaseTabs.List>) {
  return (
    <BaseTabs.List
      className={cn(
        "relative inline-flex items-center gap-1 rounded-[var(--radius-control)] bg-muted p-1",
        className,
      )}
      {...props}
    />
  );
}

export function TabsTab({
  className,
  ...props
}: React.ComponentProps<typeof BaseTabs.Tab>) {
  return (
    <BaseTabs.Tab
      className={cn(
        "relative z-10 inline-flex min-h-9 items-center justify-center rounded-[10px] px-4 py-1.5",
        "font-sans text-sm font-medium text-muted-foreground",
        "transition-colors duration-[var(--duration-1)] ease-[var(--ease-karvan)]",
        "hover:text-foreground",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
        "data-[active]:bg-card data-[active]:text-foreground data-[active]:shadow-sm",
        className,
      )}
      {...props}
    />
  );
}

export function TabsPanel({
  className,
  ...props
}: React.ComponentProps<typeof BaseTabs.Panel>) {
  return (
    <BaseTabs.Panel
      className={cn(
        "rounded-[var(--radius-card)] border border-border bg-card p-5",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
        className,
      )}
      {...props}
    />
  );
}

/* ------------------------------------------------------------- Accordion */

export function Accordion({
  className,
  ...props
}: React.ComponentProps<typeof BaseAccordion.Root>) {
  return (
    <BaseAccordion.Root
      className={cn(
        "divide-y divide-border rounded-[var(--radius-card)] border border-border bg-card",
        className,
      )}
      {...props}
    />
  );
}

export function AccordionItem({
  className,
  ...props
}: React.ComponentProps<typeof BaseAccordion.Item>) {
  return <BaseAccordion.Item className={cn("group", className)} {...props} />;
}

export function AccordionTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof BaseAccordion.Trigger>) {
  return (
    <BaseAccordion.Header className="flex">
      <BaseAccordion.Trigger
        className={cn(
          "flex min-h-12 flex-1 items-center justify-between gap-4 px-5 py-3.5 text-start",
          "font-sans text-sm font-semibold text-foreground",
          "transition-colors duration-[var(--duration-1)] ease-[var(--ease-karvan)] hover:bg-muted/50",
          "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ring)]",
          className,
        )}
        {...props}
      >
        {children}
        <ChevronDown
          className="size-4 shrink-0 text-muted-foreground transition-transform duration-[var(--duration-2)] ease-[var(--ease-karvan)] group-data-[open]:rotate-180"
          aria-hidden="true"
        />
      </BaseAccordion.Trigger>
    </BaseAccordion.Header>
  );
}

export function AccordionPanel({
  className,
  ...props
}: React.ComponentProps<typeof BaseAccordion.Panel>) {
  return (
    <BaseAccordion.Panel
      className={cn(
        "h-[var(--accordion-panel-height)] overflow-hidden text-sm text-muted-foreground",
        "transition-[height] duration-[var(--duration-2)] ease-[var(--ease-karvan)]",
        "data-[starting-style]:h-0 data-[ending-style]:h-0",
        className,
      )}
      {...props}
    />
  );
}

/* ---------------------------------------------------------------- Dialog */

export function Dialog(props: React.ComponentProps<typeof BaseDialog.Root>) {
  return <BaseDialog.Root {...props} />;
}

export function DialogTrigger(props: React.ComponentProps<typeof BaseDialog.Trigger>) {
  return <BaseDialog.Trigger {...props} />;
}

export function DialogContent({
  className,
  children,
  title,
  description,
  closeLabel = "Close",
}: {
  className?: string;
  children: React.ReactNode;
  title: string;
  description?: string;
  closeLabel?: string;
}) {
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop
        className={cn(
          "fixed inset-0 z-50 bg-[color:color-mix(in_oklch,var(--foreground)_40%,transparent)] backdrop-blur-sm",
          "transition-opacity duration-[var(--duration-2)] data-[ending-style]:opacity-0 data-[starting-style]:opacity-0",
        )}
      />
      <BaseDialog.Viewport className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <BaseDialog.Popup
          className={cn(
            "w-full max-w-lg rounded-[var(--radius-card)] border border-border bg-card p-6 shadow-xl",
            "transition-[opacity,transform] duration-[var(--duration-2)] ease-[var(--ease-karvan)]",
            "data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
            "data-[ending-style]:scale-95 data-[ending-style]:opacity-0",
            className,
          )}
        >
          <div className="mb-4 flex items-start justify-between gap-4">
            <BaseDialog.Title className="font-display text-2xl leading-tight">
              {title}
            </BaseDialog.Title>
            <BaseDialog.Close
              aria-label={closeLabel}
              className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
            >
              <X className="size-4" aria-hidden="true" />
            </BaseDialog.Close>
          </div>
          {description ? (
            <BaseDialog.Description className="mb-4 text-sm text-muted-foreground">
              {description}
            </BaseDialog.Description>
          ) : null}
          {children}
        </BaseDialog.Popup>
      </BaseDialog.Viewport>
    </BaseDialog.Portal>
  );
}

/* --------------------------------------------------------------- Tooltip */

export function TooltipProvider(
  props: React.ComponentProps<typeof BaseTooltip.Provider>,
) {
  return <BaseTooltip.Provider delay={200} {...props} />;
}

export function Tooltip({
  content,
  children,
}: {
  content: string;
  children: React.ReactNode;
}) {
  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger render={<span tabIndex={0} />}>{children}</BaseTooltip.Trigger>
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner sideOffset={6}>
          <BaseTooltip.Popup
            role="tooltip"
            className={cn(
              "max-w-64 rounded-lg bg-foreground px-2.5 py-1.5 font-sans text-xs text-background shadow-md",
              "transition-opacity duration-[var(--duration-1)] data-[starting-style]:opacity-0 data-[ending-style]:opacity-0",
            )}
          >
            {content}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
