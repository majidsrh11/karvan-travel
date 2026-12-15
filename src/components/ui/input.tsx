import * as React from "react";
import { cn } from "@/lib/cn";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
  valid?: boolean;
}

const inputBase = [
  "flex w-full min-h-11 rounded-[var(--radius-control)] border bg-card px-3.5 py-2.5",
  "font-sans text-sm text-foreground placeholder:text-muted-foreground/70",
  "transition-[border-color,box-shadow] duration-[var(--duration-1)] ease-[var(--ease-karvan)]",
  "border-input",
  "hover:border-foreground/30",
  "focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]",
  "disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60",
  "file:me-3 file:rounded-md file:border-0 file:bg-muted file:px-2 file:py-1 file:text-xs file:font-medium",
  "aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-destructive/25",
].join(" ");

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  function Input({ className, invalid, valid, ...props }, ref) {
    return (
      <input
        ref={ref}
        className={cn(
          inputBase,
          valid && "border-success focus-visible:border-success",
          className,
        )}
        aria-invalid={invalid || undefined}
        {...props}
      />
    );
  },
);

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }
>(function Textarea({ className, invalid, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(inputBase, "min-h-28 resize-y py-3", className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
});

export function Label({
  className,
  required,
  children,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }) {
  return (
    <label
      className={cn(
        "inline-flex items-center gap-1 font-sans text-sm font-medium text-foreground",
        className,
      )}
      {...props}
    >
      {children}
      {required ? (
        <span className="text-destructive" aria-hidden="true">
          *
        </span>
      ) : null}
    </label>
  );
}

export interface FieldProps {
  label: string;
  htmlFor: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}

/** Labelled field with error / hint wired through aria-describedby. */
export function Field({
  label,
  htmlFor,
  required,
  error,
  hint,
  children,
  className,
}: FieldProps) {
  const errorId = error ? `${htmlFor}-error` : undefined;
  const hintId = hint && !error ? `${htmlFor}-hint` : undefined;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={htmlFor} required={required}>
        {label}
      </Label>
      {React.isValidElement(children)
        ? React.cloneElement(
            children as React.ReactElement<Record<string, unknown>>,
            {
              id: htmlFor,
              "aria-describedby": errorId ?? hintId,
              invalid: Boolean(error),
            },
          )
        : children}
      {error ? (
        <p id={errorId} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
