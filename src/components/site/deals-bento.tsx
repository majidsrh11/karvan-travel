import * as React from "react";

/**
 * Deals bento (brief §8.1 section 3): one large tile and three small ones, each
 * with a discount stamp and a real "from" price. The reference had two flat
 * promo tiles; this mixes tile sizes so the eye has somewhere to land.
 */
export function DealsBento({
  tiles,
}: {
  tiles: { id: string; title: string; body: string; href: string; stamp: string; from?: string }[];
}) {
  if (tiles.length === 0) return null;
  const [feature, ...rest] = tiles;

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:grid-rows-2">
      <a
        href={feature.href}
        className="group relative flex min-h-64 flex-col justify-end overflow-hidden rounded-[var(--radius-media)] bg-night p-6 text-night-foreground sm:col-span-2 sm:row-span-2"
      >
        <span className="topo absolute inset-0 opacity-40" aria-hidden="true" />
        <span className="grain absolute inset-0" aria-hidden="true" />
        <span className="relative inline-flex w-fit rounded-full bg-accent px-3 py-1 font-sans text-xs font-bold text-accent-foreground">
          {feature.stamp}
        </span>
        <span className="relative mt-3 font-display text-3xl leading-tight">{feature.title}</span>
        <span className="relative mt-2 max-w-md text-sm text-night-foreground/75">{feature.body}</span>
        {feature.from ? (
          <span className="relative mt-4 font-display text-xl tabular">{feature.from}</span>
        ) : null}
      </a>

      {rest.map((tile) => (
        <a
          key={tile.id}
          href={tile.href}
          className="group relative flex min-h-32 flex-col justify-end overflow-hidden rounded-[var(--radius-card)] border border-border bg-card p-5 hover:border-primary/40"
        >
          <span className="absolute end-3 top-3 rounded-full bg-highlight px-2 py-0.5 font-sans text-[11px] font-bold text-highlight-foreground">
            {tile.stamp}
          </span>
          <span className="font-display text-lg leading-tight">{tile.title}</span>
          <span className="mt-1 line-clamp-2 text-xs text-muted-foreground">{tile.body}</span>
          {tile.from ? (
            <span className="mt-2 font-sans text-sm font-semibold tabular">{tile.from}</span>
          ) : null}
        </a>
      ))}
    </div>
  );
}
