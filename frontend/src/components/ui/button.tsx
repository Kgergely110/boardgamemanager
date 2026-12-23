import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "relative inline-flex h-11 min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-4 py-2 font-[var(--font-ui)] text-sm font-semibold tracking-[.01em] shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brass)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--paper)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-55 motion-reduce:transform-none motion-reduce:transition-none",
  {
    variants: {
      variant: {
        default: "border-[var(--forest)] bg-[var(--forest)] text-[#f7f0e4] shadow-[0_2px_4px_rgba(35,42,36,.22),inset_0_1px_0_rgba(255,255,255,.13)] hover:border-[var(--forest-light)] hover:bg-[var(--forest-light)] hover:shadow-[0_5px_12px_rgba(35,42,36,.2)] active:shadow-inner after:pointer-events-none after:absolute after:inset-[3px] after:rounded-[9px] after:border after:border-white/15 after:content-['']",
        destructive: "border-[var(--surface-border)] bg-[var(--negative-surface)] text-[var(--negative-text)] hover:border-[var(--negative-text)] hover:bg-[var(--negative-surface)]",
        outline: "border-[var(--surface-border)] bg-[var(--surface)] text-[var(--forest)] hover:border-[var(--brass)] hover:bg-[var(--surface-muted)]",
        secondary: "border-[var(--surface-border)] bg-[var(--surface-muted)] text-[var(--ink)] hover:border-[var(--brass)] hover:bg-[var(--accent-soft)]",
        ghost: "border-transparent bg-transparent text-[var(--forest)] shadow-none hover:translate-y-0 hover:bg-[var(--surface-muted)] hover:shadow-none",
        link: "h-auto min-h-0 border-transparent bg-transparent p-0 text-[var(--forest)] shadow-none underline-offset-4 hover:translate-y-0 hover:shadow-none hover:underline",
        finish: "border-[#bd8f80] bg-[#f4e9e3] text-[#804b3d] shadow-[0_2px_4px_rgba(65,42,34,.12)] hover:border-[#a76e5d] hover:bg-[#f0ddd5] hover:shadow-[0_4px_10px_rgba(65,42,34,.16)]",
        unstyled: "border-transparent bg-transparent text-current shadow-none hover:translate-y-0 hover:bg-transparent hover:shadow-none",
      },
      size: {
        default: "",
        sm: "h-10 min-h-10 rounded-lg px-3 text-[13px]",
        lg: "h-12 min-h-[48px] rounded-lg px-6",
        icon: "h-11 min-h-11 w-11 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ asChild = false, className, size, variant, ...props }, ref) => {
    const Component = asChild ? Slot : "button";
    return (
      <Component
        className={cn(buttonVariants({ className, size, variant }))}
        data-size={size ?? "default"}
        data-slot="button"
        data-variant={variant ?? "default"}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button };
