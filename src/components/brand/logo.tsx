import * as React from "react";
import { cn } from "@/lib/cn";

export type LogoVariant = "full" | "mark" | "mono" | "inverted";

export interface LogoProps extends React.SVGProps<SVGSVGElement> {
  variant?: LogoVariant;
  /** Size of the monogram square; the wordmark scales with it. */
  size?: number;
}

/**
 * Karvan brand mark. The monogram is a stylised "K" drawn as a route line
 * that leans into a waypoint dot — the word kārvān gave the world "caravan".
 * Original artwork (brief §2). Variants:
 *  - `full`     monogram + wordmark, brand colours
 *  - `mark`     monogram only
 *  - `mono`     single-colour (currentColor), for any background
 *  - `inverted` for night bands: sand wordmark + saffron dot
 */
export function Logo({
  variant = "full",
  size = 36,
  className,
  ...props
}: LogoProps) {
  const showWordmark = variant === "full" || variant === "inverted";
  const isMono = variant === "mono";
  const isInverted = variant === "inverted";

  const tileFill = isMono
    ? "none"
    : isInverted
      ? "var(--night, #0B1620)"
      : "var(--primary)";
  const strokeColor = isMono
    ? "currentColor"
    : isInverted
      ? "var(--background, #FBF8F3)"
      : "var(--primary-foreground, #FFFFFF)";
  const dotColor = isMono ? "currentColor" : "var(--accent, #F2A33A)";
  const wordColor = isMono
    ? "currentColor"
    : isInverted
      ? "var(--background, #FBF8F3)"
      : "var(--foreground)";

  const width = showWordmark ? size * 4.1 : size;
  const height = size;

  return (
    <svg
      role="img"
      aria-label="Karvan"
      viewBox={showWordmark ? `0 0 ${width} ${height}` : `0 0 ${size} ${size}`}
      width={width}
      height={height}
      className={cn("shrink-0", className)}
      {...props}
    >
      <g>
        <rect
          x="0"
          y="0"
          width={size}
          height={size}
          rx={size * 0.26}
          fill={tileFill}
          stroke={isMono ? "currentColor" : undefined}
          strokeWidth={isMono ? 1.5 : undefined}
        />
        {/* the "K" as a route line: down the spine, then two legs */}
        <path
          d={`M ${size * 0.31} ${size * 0.23} L ${size * 0.31} ${size * 0.77} `}
          fill="none"
          stroke={strokeColor}
          strokeWidth={size * 0.085}
          strokeLinecap="round"
        />
        <path
          d={`M ${size * 0.66} ${size * 0.27} L ${size * 0.36} ${size * 0.5} L ${size * 0.69} ${size * 0.76}`}
          fill="none"
          stroke={strokeColor}
          strokeWidth={size * 0.085}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* waypoint dot at the end of the route */}
        <circle cx={size * 0.69} cy={size * 0.76} r={size * 0.075} fill={dotColor} />
        <circle
          cx={size * 0.69}
          cy={size * 0.76}
          r={size * 0.15}
          fill="none"
          stroke={dotColor}
          strokeOpacity={0.35}
          strokeWidth={size * 0.03}
        />
      </g>
      {showWordmark ? (
        <text
          x={size * 1.22}
          y={size * 0.7}
          fill={wordColor}
          style={{
            fontFamily: "var(--font-display, Georgia, serif)",
            fontSize: size * 0.72,
            letterSpacing: "-0.01em",
          }}
        >
          Karvan
        </text>
      ) : null}
    </svg>
  );
}
