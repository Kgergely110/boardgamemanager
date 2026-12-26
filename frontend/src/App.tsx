import { Button, Eyebrow, FeedbackMessage } from "./components/ui";
import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { AuthPanel } from "./components/AuthPanel";
import { ApiActivityIndicator } from "./components/ApiActivityIndicator";
import { DashboardAvailabilityProvider } from "./components/DashboardAvailability";
import { PulsingGridLoader } from "./components/PulsingGridLoader";
import { api, getErrorMessage, isUnauthorizedError, setAuthToken } from "./lib/api";
import { Ambience } from "./pages/Ambience";
import { Dashboard } from "./pages/Dashboard";
import { GameDetails } from "./pages/GameDetails";
import { Library } from "./pages/Library";
import { Loans } from "./pages/Loans";
import { LetsPlay } from "./pages/LetsPlay";
import { OngoingGame } from "./pages/OngoingGame";
import { PlayLogs } from "./pages/PlayLogs";
import { TagNetwork } from "./pages/TagNetwork";
import { Wiki } from "./pages/Wiki";
import { Wishlist } from "./pages/Wishlist";
import { scrollToPageTop } from "./lib/navigation";
import { AuthResponse, Player } from "./types";

type AppScreen = "loading" | "setup" | "login" | "library" | "offline";

function AuthenticatedApp({
  player,
  onLogout,
  dashboardAvailable,
}: {
  player: Player;
  onLogout: () => void;
  dashboardAvailable: boolean;
}) {
  const navigate = useNavigate();
  function logout() {
    navigate("/", { replace: true });
    onLogout();
  }

  return (
    <DashboardAvailabilityProvider available={dashboardAvailable}>
      <ApiActivityIndicator />
      <Routes>
        <Route
          path="/dashboard"
          element={dashboardAvailable
            ? <Dashboard player={player} onLogout={logout} />
            : <Navigate replace to="/" />}
        />
        <Route
          path="/"
          element={<Library player={player} onLogout={logout} />}
        />
        <Route path="/games/:gameId" element={<GameDetails player={player} onLogout={logout} />} />
        <Route path="/lets-play/ongoing/:ongoingGameId" element={<OngoingGame player={player} onLogout={logout} />} />
        <Route path="/lets-play" element={<LetsPlay player={player} onLogout={logout} />} />
        <Route path="/logs" element={<PlayLogs player={player} onLogout={logout} />} />
        <Route path="/wiki" element={<Wiki player={player} onLogout={logout} />} />
        <Route path="/ambience" element={<Ambience player={player} onLogout={logout} />} />
        <Route path="/tag-network" element={<TagNetwork player={player} onLogout={logout} />} />
        <Route path="/wishlist" element={<Wishlist player={player} onLogout={logout} />} />
        <Route path="/loans" element={<Loans player={player} onLogout={logout} />} />
        <Route path="*" element={<Library player={player} onLogout={logout} />} />
      </Routes>
    </DashboardAvailabilityProvider>
  );
}

function App() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [screen, setScreen] = useState<AppScreen>("loading");
  const [player, setPlayer] = useState<Player | null>(null);
  const [dashboardAvailable, setDashboardAvailable] = useState(false);
  const [setupRequired, setSetupRequired] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    scrollToPageTop();
  }, [pathname]);

  async function updateDashboardAvailability(): Promise<boolean> {
    try {
      const { data } = await api.get<{ data: { totalGames: number } }>("/games/count");
      const available = data.data.totalGames >= 10;
      setDashboardAvailable(available);
      return available;
    } catch (requestError) {
      console.error("Could not determine whether the dashboard is available", requestError);
      setDashboardAvailable(false);
      return false;
    }
  }

  async function refreshEntryState() {
    setScreen("loading");
    setError("");
    try {
      const { data } = await api.get<{ setupRequired: boolean }>("/auth/status");
      setSetupRequired(data.setupRequired);

      const token = sessionStorage.getItem("library-token");
      if (token) {
        try {
          const current = await api.get<{ player: Player }>("/auth/me");
          const available = await updateDashboardAvailability();
          setPlayer(current.data.player);
          setScreen("library");
          if (available && pathname === "/") navigate("/dashboard", { replace: true });
          return;
        } catch (requestError) {
          if (!isUnauthorizedError(requestError)) throw requestError;
          setAuthToken(null);
        }
      }

      setScreen(data.setupRequired ? "setup" : "login");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      setScreen("offline");
    }
  }

  useEffect(() => {
    void refreshEntryState();
  }, []);

  useEffect(() => {
    if (screen === "setup") {
      document.title = "The First Keeper | The Game Library";
    } else if (screen === "login") {
      document.title = "Welcome Back | The Game Library";
    } else if (screen === "offline") {
      document.title = "Library Offline | The Game Library";
    } else if (screen === "loading") {
      document.title = "Opening the Library | The Game Library";
    } else if (pathname === "/logs") {
      document.title = "The Chronicle | The Game Library";
    } else if (pathname.startsWith("/lets-play/ongoing/")) {
      document.title = "Game in Progress | The Game Library";
    } else if (pathname === "/lets-play") {
      document.title = "Let’s Play | The Game Library";
    } else if (pathname === "/wiki") {
      document.title = "The Field Guide | The Game Library";
    } else if (pathname === "/ambience") {
      document.title = "Game Atmospheres | The Game Library";
    } else if (pathname === "/tag-network") {
      document.title = "Tag Network | The Game Library";
    } else if (pathname === "/dashboard") {
      document.title = "Welcome to the Stacks | The Game Library";
    } else if (pathname === "/wishlist") {
      document.title = "The Wish List | The Game Library";
    } else if (pathname === "/loans") {
      document.title = "Loans | The Game Library";
    } else if (pathname.startsWith("/games/")) {
      document.title = "Game Dossier | The Game Library";
    } else {
      document.title = "The Stacks | The Game Library";
    }
  }, [pathname, screen]);

  async function handleAuthenticated(result: AuthResponse) {
    setAuthToken(result.token);
    const available = await updateDashboardAvailability();
    setPlayer(result.player);
    setScreen("library");
    navigate(available ? "/dashboard" : "/", { replace: true });
  }

  function handleLogout() {
    setPlayer(null);
    setDashboardAvailable(false);
    setScreen("login");
  }

  if (screen === "loading") {
    return <main className="boot-screen"><PulsingGridLoader label="Opening the library…" size="lg" /></main>;
  }

  if (screen === "offline") {
    return (
      <main className="boot-screen boot-screen--error">
        <Eyebrow>THE LIGHTS ARE LOW</Eyebrow>
        <h1>We can’t reach the library.</h1>
        {error && <FeedbackMessage message={error} onDismiss={() => setError("")} />}
        <Button className="button button--primary" onClick={() => void refreshEntryState()}>Try again</Button>
      </main>
    );
  }

  if (screen === "setup" || screen === "login") {
    return (
      <AuthPanel
        key={screen}
        onAuthenticated={handleAuthenticated}
        setupRequired={screen === "setup" && setupRequired}
      />
    );
  }

  return player
    ? <AuthenticatedApp player={player} onLogout={handleLogout} dashboardAvailable={dashboardAvailable} />
    : null;
}

export default App;
