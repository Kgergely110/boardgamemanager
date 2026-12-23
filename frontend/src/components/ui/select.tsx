import * as React from "react";
import { cn } from "@/lib/utils";

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {}

const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, ...props }, ref) => (
    <select
      className={cn(
        "h-11 min-h-11 w-full min-w-0 rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] px-3 py-2 text-base text-[var(--ink)] shadow-sm shadow-black/5 outline-none transition-[border-color,box-shadow] focus-visible:border-[var(--rail-accent)] focus-visible:ring-2 focus-visible:ring-[var(--rail-accent)]/25 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--paper)] disabled:cursor-not-allowed disabled:opacity-55 aria-invalid:border-[var(--rust)] aria-invalid:ring-2 aria-invalid:ring-[var(--rust)]/20 sm:text-sm motion-reduce:transition-none",
        className,
      )}
      data-slot="select"
      ref={ref}
      {...props}
    />
  ),
);
Select.displayName = "Select";

export { Select };
