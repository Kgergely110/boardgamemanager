import { useApiRequestActivity } from "../lib/apiActivity";
import { PulsingGridLoader } from "./PulsingGridLoader";

export function ApiActivityIndicator() {
  const isActive = useApiRequestActivity();
  if (!isActive) return null;

  return (
    <div aria-live="polite" className="api-activity-indicator" role="status">
      <PulsingGridLoader inline label="" size="xs" />
      <span>Updating the library…</span>
    </div>
  );
}
