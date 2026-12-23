import * as React from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => (
    <textarea
      className={cn(
        "min-h-24 w-full min-w-0 resize-y rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] px-3 py-2.5 text-base leading-relaxed text-[var(--ink)] shadow-sm shadow-black/5 outline-none transition-[border-color,box-shadow] placeholder:text-[var(--muted)] focus-visible:border-[var(--rail-accent)] focus-visible:ring-2 focus-visible:ring-[var(--rail-accent)]/25 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--paper)] disabled:cursor-not-allowed disabled:opacity-55 aria-invalid:border-[var(--rust)] aria-invalid:ring-2 aria-invalid:ring-[var(--rust)]/20 sm:text-sm motion-reduce:transition-none",
        className,
      )}
      data-slot="textarea"
      ref={ref}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";

export { Textarea };
