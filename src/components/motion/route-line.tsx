import { cn } from "@/lib/cn";

/**
 * Decorative great-circle route line with a travelling dot (brief §2).
 * Draw it inside any relative box; it stretches to fill its parent.
 * `dir` is automatically reversed in RTL because the path is symmetric.
 */
export function RouteLine({
  className,
  stroke = "var(--accent)",
  animated = true,
}: {
  className?: string;
  stroke?: string;
  animated?: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 400 120"
      preserveAspectRatio="none"
      fill="none"
      className={cn("pointer-events-none w-full", className)}
    >
      <path
        id="karvan-route"
        d="M 20 100 C 110 10, 250 10, 380 92"
        stroke={stroke}
        strokeWidth="1.5"
        strokeDasharray="6 6"
        strokeLinecap="round"
        opacity="0.7"
      />
      {animated ? (
        <circle r="3.5" fill={stroke}>
          <animateMotion
            dur="6s"
            repeatCount="indefinite"
            keyPoints="0;1"
            keyTimes="0;1"
            calcMode="linear"
            path="M 20 100 C 110 10, 250 10, 380 92"
          />
        </circle>
      ) : null}
      {/* waypoint dots at both ends */}
      <circle cx="20" cy="100" r="4" fill="var(--primary)" />
      <circle cx="380" cy="92" r="4" fill="var(--primary)" />
    </svg>
  );
}
