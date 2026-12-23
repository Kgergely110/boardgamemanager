import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => (
    <input
      className={cn(
        "h-11 min-h-11 w-full min-w-0 rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] px-3 py-2 text-base text-[var(--ink)] shadow-sm shadow-black/5 outline-none transition-[border-color,box-shadow] placeholder:text-[var(--muted)] focus-visible:border-[var(--rail-accent)] focus-visible:ring-2 focus-visible:ring-[var(--rail-accent)]/25 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--paper)] disabled:cursor-not-allowed disabled:opacity-55 aria-invalid:border-[var(--rust)] aria-invalid:ring-2 aria-invalid:ring-[var(--rust)]/20 file:border-0 file:bg-transparent file:font-medium file:text-[var(--ink)] sm:text-sm motion-reduce:transition-none",
        className,
      )}
      data-slot="input"
      ref={ref}
      type={type}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export { Input };
