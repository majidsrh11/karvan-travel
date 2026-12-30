import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

/**
 * Page hero shared by every interior page (brief §5.4: vary compositions, but
 * keep one consistent opening). Editorial: overline, serif title, short lede,
 * optional breadcrumb and actions. No photo here — pages that need a cinematic
 * hero use `DestinationHero` or the tour gallery instead, so the site does not
 * repeat the same "photo + centred title" block on every route.
 */
export function PageHero({
  overline,
  title,
  lede,
  breadcrumb,
  actions,
  tone = "light",
  className,
}: {
  overline?: string;
  title: string;
  lede?: string;
  breadcrumb?: { label: string; href?: string }[];
  actions?: React.ReactNode;
  tone?: "light" | "night";
  className?: string;
}) {
  const night = tone === "night";

  return (
    <header
      className={cn(
        "relative overflow-hidden",
        night ? "bg-night text-night-foreground" : "bg-background text-foreground",
        className,
      )}
    >
      {night ? (
        <>
          <div className="topo absolute inset-0 opacity-30" aria-hidden="true" />
          <div className="grain absolute inset-0" aria-hidden="true" />
        </>
      ) : null}

      <div className="relative mx-auto w-full max-w-[1320px] px-4 pb-12 pt-10 sm:px-6 sm:pb-16 sm:pt-14">
        {breadcrumb && breadcrumb.length > 0 ? (
          <nav aria-label="Breadcrumb" className="mb-6">
            <ol className="flex flex-wrap items-center gap-1.5 text-xs">
              {breadcrumb.map((crumb, index) => (
                <li key={`${crumb.label}-${index}`} className="flex items-center gap-1.5">
                  {crumb.href ? (
                    <Link
                      href={crumb.href}
                      className={cn(
                        "underline-offset-4 hover:underline",
                        night ? "text-night-foreground/65" : "text-muted-foreground",
                      )}
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className={night ? "text-night-foreground" : "text-foreground"}>
                      {crumb.label}
                    </span>
                  )}
                  {index < breadcrumb.length - 1 ? (
                    <span aria-hidden="true" className="opacity-40">
                      /
                    </span>
                  ) : null}
                </li>
              ))}
            </ol>
          </nav>
        ) : null}

        {overline ? (
          <p className={cn("text-overline", night ? "text-accent" : "text-primary")}>{overline}</p>
        ) : null}

        <div className="mt-2 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-3xl">
            <h1 className="font-display text-display-lg">{title}</h1>
            {lede ? (
              <p className={cn("mt-3 max-w-2xl text-base sm:text-lg", night ? "text-night-foreground/75" : "text-muted-foreground")}>
                {lede}
              </p>
            ) : null}
          </div>
          {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
        </div>
      </div>
    </header>
  );
}

/** Section heading used inside pages, with an optional trailing link. */
export function SectionHeading({
  overline,
  title,
  action,
  className,
}: {
  overline?: string;
  title: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-8 flex flex-wrap items-end justify-between gap-3", className)}>
      <div>
        {overline ? <p className="text-overline text-primary">{overline}</p> : null}
        <h2 className="mt-2 font-display text-display-lg">{title}</h2>
      </div>
      {action}
    </div>
  );
}

/** Empty state used by every list page (brief §4: no dead ends). */
export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div data-empty-state="" className="rounded-[var(--radius-card)] border border-dashed border-border bg-card px-6 py-14 text-center">
      <p className="font-display text-2xl">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{body}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}
