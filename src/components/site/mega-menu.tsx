"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { PRIMARY_NAV, type NavItem } from "./nav-config";
import { useHoverIntent } from "./use-hover-intent";
import { cn } from "@/lib/cn";

export interface MegaMenuLinkProps {
  labelKey: string;
  href: string;
  descriptionKey?: string;
  onNavigate: () => void;
}

/**
 * The mega-menu panel (brief §7.1). One shared animated viewport: the panel is
 * rendered once per open trigger, with a max-height transition, so it never
 * jumps between menus. Keyboard: Escape closes and returns focus to the
 * trigger; Tab walks the links (they are real anchors).
 */
export function MegaMenu({ item }: { item: NavItem }) {
  const t = useTranslations("nav");
  const [activeGroup] = React.useState(0);
  const groups = item.menu ?? [];
  const group = groups[activeGroup];

  if (!group) return null;

  return (
    <div
      className={cn(
        "w-full overflow-hidden rounded-[var(--radius-card)] border border-border bg-popover shadow-xl",
        "animate-[fade-up_var(--duration-2)_var(--ease-karvan)_both]",
      )}
    >
      <div className="flex gap-8 p-6">
        <div className="grid flex-1 gap-6" style={{ gridTemplateColumns: `repeat(${group.columns.length}, minmax(0, 1fr))` }}>
          {group.columns.map((column) => (
            <div key={column.titleKey} className="flex flex-col gap-2">
              <p className="text-overline text-muted-foreground">
                {t(column.titleKey as never)}
              </p>
              <ul className="flex flex-col gap-0.5">
                {column.items.map((child) => (
                  <li key={child.labelKey}>
                    <Link
                      href={child.href}
                      className="group/link flex flex-col rounded-lg px-2 py-1.5 transition-colors duration-[var(--duration-1)] hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                    >
                      <span className="font-sans text-sm font-medium text-foreground">
                        {t(child.labelKey as never)}
                      </span>
                      {child.descriptionKey ? (
                        <span className="text-xs text-muted-foreground">
                          {t(child.descriptionKey as never)}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      {group.footerKey && group.footerHref ? (
        <div className="border-t border-border bg-muted/40 px-6 py-3">
          <Link
            href={group.footerHref}
            className="inline-flex items-center gap-1 font-sans text-sm font-semibold text-primary hover:underline"
          >
            {t(group.footerKey as never)}
            <ChevronDown className="size-3.5 -rotate-90 rtl:rotate-90" aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </div>
  );
}

export interface DesktopNavProps {
  /** Message namespace prefix; `nav` by default. */
  className?: string;
}

/**
 * The centre nav. Each mega-menu trigger is a button with `aria-expanded` and
 * `aria-haspopup`, opening on hover intent, click or Enter/Space, and closing
 * on Escape or when the pointer leaves both trigger and panel.
 */
export function DesktopNav({ className }: DesktopNavProps) {
  const t = useTranslations("nav");
  const [openIndex, setOpenIndex] = React.useState<number | null>(null);

  return (
    <nav aria-label={t("destinations")} className={cn("hidden lg:block", className)}>
      <ul className="flex items-center gap-1">
        {PRIMARY_NAV.map((item, index) => (
          <li key={item.labelKey} className="">
            {item.menu ? (
              <MenuTrigger
                item={item}
                open={openIndex === index}
                onOpen={() => setOpenIndex(index)}
                onClose={() => setOpenIndex(null)}
                label={t(item.labelKey as never)}
              />
            ) : (
              <Link
                href={item.href ?? "/"}
                className="inline-flex h-9 items-center rounded-full px-3 font-sans text-sm font-medium text-foreground/85 transition-colors duration-[var(--duration-1)] hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
              >
                {t(item.labelKey as never)}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

function MenuTrigger({
  item,
  open,
  onOpen,
  onClose,
  label,
}: {
  item: NavItem;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  label: string;
}) {
  const intent = useHoverIntent();
  const button = React.useRef<HTMLButtonElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);

  // Keep the parent's open state in sync with the hover intent.
  React.useEffect(() => {
    if (intent.open) onOpen();
  }, [intent.open, onOpen]);

  // Do not sync open -> intent here: calling closeNow() while open is still
  // false during the open transition kills the hover intent before the parent
  // re-renders. Closing is handled by wasIntentOpen below (hover leave) and by
  // the Escape / blur handlers.

  // Close the panel when the pointer leaves both trigger and panel.
  const onCloseRef = React.useRef(onClose);
  React.useEffect(() => {
    onCloseRef.current = onClose;
  });
  const wasIntentOpen = React.useRef(false);
  React.useEffect(() => {
    if (wasIntentOpen.current && !intent.open && open) onCloseRef.current();
    wasIntentOpen.current = intent.open;
  }, [intent.open, open]);

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape") {
      intent.closeNow();
      onClose();
      button.current?.focus();
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      onOpen();
      const first = panel.current?.querySelector<HTMLAnchorElement>("a");
      first?.focus();
    }
  }

  return (
    <div
      onPointerEnter={intent.onPointerEnter}
      onPointerLeave={intent.onPointerLeave}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) {
          intent.closeNow();
          onClose();
        }
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => (open ? onClose() : onOpen())}
        onKeyDown={onKeyDown}
        className={cn(
          "inline-flex h-9 items-center gap-1 rounded-full px-3 font-sans text-sm font-medium transition-colors duration-[var(--duration-1)]",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
          open ? "bg-muted text-foreground" : "text-foreground/85 hover:bg-muted hover:text-foreground",
        )}
      >
        {label}
        <ChevronDown
          className={cn(
            "size-3.5 text-muted-foreground transition-transform duration-[var(--duration-2)]",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      <div
        ref={panel}
        hidden={!open}
        onPointerEnter={intent.onPointerEnter}
        onPointerLeave={intent.onPointerLeave}
        className="absolute inset-x-0 top-full z-40 mt-2 hidden lg:block"
        style={{ left: "50%", transform: "translateX(-50%)", width: "min(1040px, 92vw)" }}
      >
        {open ? <MegaMenu item={item} /> : null}
      </div>
    </div>
  );
}

