import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap",
    "font-sans text-sm font-semibold",
    "rounded-[var(--radius-control)]",
    "transition-[background-color,border-color,color,box-shadow,transform] duration-[var(--duration-1)] ease-[var(--ease-karvan)]",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
    "disabled:pointer-events-none disabled:opacity-45",
    "active:translate-y-px",
    "select-none",
    // 44px minimum touch target on small screens
    "min-h-11 px-4 sm:min-h-0",
  ].join(" "),
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground shadow-sm hover:brightness-110",
        secondary:
          "bg-accent text-accent-foreground shadow-sm hover:brightness-105",
        outline:
          "border border-border bg-card text-foreground hover:bg-muted",
        ghost: "text-foreground hover:bg-muted",
        soft: "bg-primary-soft text-primary hover:brightness-[0.97]",
        destructive:
          "bg-destructive text-white shadow-sm hover:brightness-110",
        link: "text-primary underline-offset-4 hover:underline min-h-0 px-0",
      },
      size: {
        sm: "h-9 px-3 text-xs",
        md: "h-11 px-5 text-sm",
        lg: "h-13 px-7 text-base",
        icon: "size-11 p-0",
      },
      state: {
        default: "",
        loading: "cursor-wait",
        error: "border border-destructive",
        success: "border border-success",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
      state: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Shows an inline spinner and disables the button. */
  loading?: boolean;
}

/**
 * Karvan button. Every interactive state from brief §5.6 is covered:
 * default, hover, focus-visible, active, disabled, loading, error, success.
 */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    { className, variant, size, state, loading, disabled, children, ...props },
    ref,
  ) {
    const resolvedState = loading ? "loading" : state;
    return (
      <button
        ref={ref}
        type={props.type ?? "button"}
        className={cn(buttonVariants({ variant, size, state: resolvedState }), className)}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        data-loading={loading ? "" : undefined}
        {...props}
      >
        {loading ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : null}
        {children}
      </button>
    );
  },
);

export { buttonVariants };
