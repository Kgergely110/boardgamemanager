import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  LabelHTMLAttributes,
  ReactNode,
} from "react";
import { forwardRef, useRef } from "react";
import { Link, type LinkProps } from "react-router-dom";
import { PulsingGridLoader } from "./PulsingGridLoader";
import { Button as ShadcnButton, type ButtonProps as ShadcnButtonProps } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./ui/dialog";
export { Input } from "./ui/input";
export type { InputProps } from "./ui/input";
export { Select } from "./ui/select";
export type { SelectProps } from "./ui/select";
export { Textarea } from "./ui/textarea";
export type { TextareaProps } from "./ui/textarea";
import { cn } from "../lib/utils";

type ButtonVariant =
  | NonNullable<ShadcnButtonProps["variant"]>
  | "primary"
  | "quiet"
  | "danger";
type ButtonSize = NonNullable<ShadcnButtonProps["size"]>;
type FeedbackTone = "error" | "success" | "info";

const legacyButtonVariantClasses = new Set([
  "button--primary",
  "button--quiet",
  "button--danger",
  "button--finish",
]);

function getButtonVariant(variant?: ButtonVariant, className?: string): ShadcnButtonProps["variant"] {
  if (variant === "primary") return "default";
  if (variant === "quiet") return "outline";
  if (variant === "danger") return "destructive";
  if (variant) return variant;

  const legacyVariantClass = className?.split(/\s+/).find((name) => legacyButtonVariantClasses.has(name));
  switch (legacyVariantClass) {
    case "button--primary":
      return "default";
    case "button--quiet":
      return "outline";
    case "button--danger":
      return "destructive";
    case "button--finish":
      return "finish";
    default:
      return "unstyled";
  }
}

function getButtonClassName(className?: string): string {
  return cn(
    "button",
    className?.split(/\s+/).filter((name) => !legacyButtonVariantClasses.has(name)).join(" "),
  );
}

function classNames(...values: Array<string | undefined>): string {
  return values.filter(Boolean).join(" ");
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  busy?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ busy = false, children, className, size, variant, ...props }, ref) => (
    <ShadcnButton
      {...props}
      aria-busy={busy || props["aria-busy"] || undefined}
      className={getButtonClassName(className)}
      ref={ref}
      size={size}
      variant={getButtonVariant(variant, className)}
    >
      {busy && <PulsingGridLoader inline label="" size="xs" />}
      {children}
    </ShadcnButton>
  ),
);
Button.displayName = "Button";

export interface ButtonLinkProps extends LinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function ButtonLink({ className, size, variant, ...props }: ButtonLinkProps) {
  return (
    <ShadcnButton
      asChild
      className={getButtonClassName(className)}
      size={size}
      variant={getButtonVariant(variant, className)}
    >
      <Link {...props} />
    </ShadcnButton>
  );
}

export interface PanelProps extends HTMLAttributes<HTMLElement> {
  as?: "article" | "div" | "section";
}

export function Panel({ as: Element = "div", className, ...props }: PanelProps) {
  return <Element className={classNames("ui-panel", className)} {...props} />;
}

export interface EyebrowProps extends HTMLAttributes<HTMLSpanElement> {}

function sentenceCaseLabel(value: string): string {
  if (value !== value.toLocaleUpperCase()) return value;
  const lower = value.toLocaleLowerCase();
  const normalized = lower.replace(/^(\p{L})/u, (letter) => letter.toLocaleUpperCase());
  return normalized.replace(/\b(api|pdf|rpg|url)\b/gi, (acronym) => acronym.toLocaleUpperCase());
}

export function Eyebrow({ children, className, ...props }: EyebrowProps) {
  const label = typeof children === "string" ? sentenceCaseLabel(children) : children;
  return <span className={classNames("eyebrow", className)} {...props}>{label}</span>;
}

export interface TextProps extends HTMLAttributes<HTMLElement> {
  as?: "p" | "span" | "small";
  tone?: "default" | "muted";
}

export function Text({ as: Element = "p", className, tone = "default", ...props }: TextProps) {
  return <Element className={classNames("ui-text", `ui-text--${tone}`, className)} {...props} />;
}

export interface FieldProps extends LabelHTMLAttributes<HTMLLabelElement> {
  label: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
}

export function Field({ className, label, hint, children, ...props }: FieldProps) {
  return (
    <label className={classNames("ui-field", className)} {...props}>
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-note">{hint}</span>}
    </label>
  );
}

export interface ConfirmationDialogProps {
  title: string;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  busy?: boolean;
  destructive?: boolean;
  error?: string;
  onDismissError?: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationDialog({
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  busy = false,
  destructive = true,
  error,
  onDismissError,
  onConfirm,
  onCancel,
}: ConfirmationDialogProps) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  return (
    <Dialog open onOpenChange={(open) => {
      if (!open && !busy) onCancel();
    }}>
      <DialogContent
        className="max-w-[440px]"
        onEscapeKeyDown={(event) => {
          if (busy) event.preventDefault();
        }}
        onInteractOutside={(event) => {
          if (busy) event.preventDefault();
        }}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          cancelButtonRef.current?.focus();
        }}
        role="alertdialog"
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {error && (
          <div className="confirmation-dialog__error" role="alert">
            <span>{error}</span>
            {onDismissError && (
              <Button className="border-current text-[var(--negative-text)]" onClick={onDismissError} size="sm" variant="outline" type="button">
                Dismiss
              </Button>
            )}
          </div>
        )}
        <DialogFooter className="mt-2">
          <Button ref={cancelButtonRef} disabled={busy} onClick={onCancel} type="button" variant="quiet">
            {cancelLabel}
          </Button>
          <Button
            busy={busy}
            disabled={busy}
            onClick={onConfirm}
            type="button"
            variant={destructive ? "danger" : "primary"}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export interface ListProps extends HTMLAttributes<HTMLElement> {
  as?: "ol" | "ul";
}

export function List({ as: Element = "ul", className, ...props }: ListProps) {
  return <Element className={classNames("ui-list", className)} {...props} />;
}

export interface FeedbackMessageProps {
  message: string;
  tone?: FeedbackTone;
  onDismiss: () => void;
  onRetry?: () => void;
  className?: string;
  retryLabel?: string;
}

export function FeedbackMessage({
  message,
  tone = "error",
  onDismiss,
  onRetry,
  className,
  retryLabel = "Try again",
}: FeedbackMessageProps) {
  return (
    <div
      className={classNames("feedback-message", `feedback-message--${tone}`, className)}
      role={tone === "error" ? "alert" : "status"}
    >
      <span>{message}</span>
      <div className="feedback-message__actions">
        {onRetry && (
          <Button className="feedback-message__action" onClick={onRetry} type="button">
            {retryLabel}
          </Button>
        )}
        <Button
          aria-label="Dismiss message"
          className="feedback-message__action"
          onClick={onDismiss}
          type="button"
        >
          Dismiss
        </Button>
      </div>
    </div>
  );
}
