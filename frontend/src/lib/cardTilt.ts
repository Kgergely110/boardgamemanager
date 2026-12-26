import type { PointerEvent as ReactPointerEvent } from "react";

export function updateCardTilt(event: ReactPointerEvent<HTMLElement>, maxRotation = 12): void {
  if (event.pointerType === "touch") return;
  const bounds = event.currentTarget.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  const x = (event.clientX - bounds.left) / bounds.width;
  const y = (event.clientY - bounds.top) / bounds.height;
  event.currentTarget.style.setProperty("--card-rotate-x", `${((0.5 - y) * maxRotation * 2).toFixed(2)}deg`);
  event.currentTarget.style.setProperty("--card-rotate-y", `${((x - 0.5) * maxRotation * 2).toFixed(2)}deg`);
  event.currentTarget.style.setProperty("--card-glow-x", `${(x * 100).toFixed(1)}%`);
  event.currentTarget.style.setProperty("--card-glow-y", `${(y * 100).toFixed(1)}%`);
  event.currentTarget.style.setProperty("--card-shadow-x", `${((0.5 - x) * 24).toFixed(1)}px`);
  event.currentTarget.style.setProperty("--card-shadow-y", `${((0.5 - y) * 24).toFixed(1)}px`);
}

export function resetCardTilt(event: ReactPointerEvent<HTMLElement>): void {
  event.currentTarget.style.setProperty("--card-rotate-x", "0deg");
  event.currentTarget.style.setProperty("--card-rotate-y", "0deg");
  event.currentTarget.style.setProperty("--card-glow-x", "50%");
  event.currentTarget.style.setProperty("--card-glow-y", "50%");
  event.currentTarget.style.setProperty("--card-shadow-x", "0px");
  event.currentTarget.style.setProperty("--card-shadow-y", "0px");
}
