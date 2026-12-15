import * as React from "react";

/**
 * Small hand-drawn social marks. lucide-react 1.x removed brand icons
 * (Instagram/YouTube/X/…), so these are drawn here instead of shipping a
 * second icon package. Kept intentionally simple: `currentColor`, 1em.
 */
type IconProps = React.SVGProps<SVGSVGElement>;

function base(props: IconProps) {
  return {
    viewBox: "0 0 24 24",
    width: "1em",
    height: "1em",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    ...props,
  };
}

export function InstagramMark(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17" cy="7" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function YoutubeMark(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <path d="M10.5 9.5l4.5 2.5-4.5 2.5z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function TiktokMark(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M14 4v9.5a3.5 3.5 0 1 1-3.5-3.5" />
      <path d="M14 4c.4 2.2 1.9 3.7 4 4" />
    </svg>
  );
}

export function XMark(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4.5 4.5l15 15M19.5 4.5l-15 15" />
    </svg>
  );
}

export function PinterestMark(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M10 19l2.2-7.5" />
      <path d="M9.2 13.2c-.6-1.4-.2-3.3 1.4-4.1 1.8-.9 4-.1 4.4 1.9.4 2.3-1.2 4.2-3.3 4-.8-.1-1.3-.6-1.5-1.2" />
    </svg>
  );
}

export function WhatsappMark(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M20 12a8 8 0 1 1-3.1-6.3L20 4.6l-1.2 3.2A7.9 7.9 0 0 1 20 12z" />
      <path d="M9.2 9.1c0 2.6 2.1 4.7 4.7 4.7l.9-1.2-1.6-.8-.8.6a3.4 3.4 0 0 1-1.8-1.8l.6-.8-.8-1.6z" />
    </svg>
  );
}

export const SOCIAL_ICONS = {
  instagram: InstagramMark,
  youtube: YoutubeMark,
  tiktok: TiktokMark,
  x: XMark,
  pinterest: PinterestMark,
  whatsapp: WhatsappMark,
} as const;
