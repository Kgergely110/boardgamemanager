import { useSyncExternalStore } from "react";

let activeRequestCount = 0;
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((listener) => listener());
}

export function beginApiRequest(): void {
  activeRequestCount += 1;
  notify();
}

export function endApiRequest(): void {
  activeRequestCount = Math.max(0, activeRequestCount - 1);
  notify();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function hasActiveRequests(): boolean {
  return activeRequestCount > 0;
}

export function useApiRequestActivity(): boolean {
  return useSyncExternalStore(subscribe, hasActiveRequests, hasActiveRequests);
}
