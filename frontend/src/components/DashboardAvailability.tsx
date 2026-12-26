import { createContext, type ReactNode, useContext } from "react";

const DashboardAvailabilityContext = createContext(false);

export function DashboardAvailabilityProvider({
  available,
  children,
}: {
  available: boolean;
  children: ReactNode;
}) {
  return (
    <DashboardAvailabilityContext.Provider value={available}>
      {children}
    </DashboardAvailabilityContext.Provider>
  );
}

export function useDashboardAvailability(): boolean {
  return useContext(DashboardAvailabilityContext);
}
