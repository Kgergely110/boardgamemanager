import { useState, type CSSProperties, type HTMLAttributes, type PointerEvent as ReactPointerEvent } from "react";
import { updateCardTilt, resetCardTilt } from "../lib/cardTilt";

interface ThreeDCardProps extends Omit<HTMLAttributes<HTMLDivElement>, "onPointerEnter" | "onPointerLeave" | "onPointerMove"> {
  maxRotation?: number;
  disabled?: boolean;
}

interface ThreeDCardLayerProps extends HTMLAttributes<HTMLDivElement> {
  depth?: number;
}

export function ThreeDCard({
  children,
  className = "",
  disabled = false,
  maxRotation = 10,
  ...props
}: ThreeDCardProps) {
  const [active, setActive] = useState(false);

  function onPointerEnter(event: ReactPointerEvent<HTMLDivElement>) {
    if (!disabled && event.pointerType !== "touch") setActive(true);
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!disabled) updateCardTilt(event, maxRotation);
  }

  function onPointerLeave(event: ReactPointerEvent<HTMLDivElement>) {
    resetCardTilt(event);
    setActive(false);
  }

  return (
    <div
      {...props}
      className={`three-d-card${active && !disabled ? " is-active" : ""}${className ? ` ${className}` : ""}`}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onPointerMove={onPointerMove}
    >
      {children}
      <span aria-hidden="true" className="three-d-card__glow" />
      <span aria-hidden="true" className="three-d-card__edge" />
    </div>
  );
}

export function ThreeDCardLayer({ children, depth = 1, style, ...props }: ThreeDCardLayerProps) {
  const layerStyle: CSSProperties = {
    ...style,
    transform: `translateZ(${depth * 40}px)`,
  };
  return <div {...props} className={`three-d-card__layer${props.className ? ` ${props.className}` : ""}`} style={layerStyle}>{children}</div>;
}
