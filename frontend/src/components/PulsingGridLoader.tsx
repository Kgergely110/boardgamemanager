import type { HTMLAttributes } from "react";

type LoaderSize = "xs" | "sm" | "md" | "lg";

interface PulsingGridLoaderProps extends HTMLAttributes<HTMLSpanElement> {
  label: string;
  size?: LoaderSize;
  inline?: boolean;
}

export function PulsingGridLoader({
  label,
  size = "md",
  inline = false,
  className = "",
  ...props
}: PulsingGridLoaderProps) {
  const Element = inline ? "span" : "div";
  const classNames = [
    "pulsing-grid-loader",
    `pulsing-grid-loader--${size}`,
    inline ? "pulsing-grid-loader--inline" : "",
    className,
  ].filter(Boolean).join(" ");

  return (
    <Element
      aria-hidden={label ? undefined : true}
      aria-label={label || undefined}
      aria-live={label ? "polite" : undefined}
      className={classNames}
      role={label ? "status" : undefined}
      {...props}
    >
      <span aria-hidden="true" className="pulsing-grid-loader__grid">
        {Array.from({ length: 9 }, (_, index) => <span key={index} />)}
      </span>
      {label && <span className="pulsing-grid-loader__label">{label}</span>}
    </Element>
  );
}
