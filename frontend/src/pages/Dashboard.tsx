import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { LibraryNavigation, LibraryRail, LibraryTopbar } from "../components/LibraryChrome";
import { PulsingGridLoader } from "../components/PulsingGridLoader";
import { Eyebrow, FeedbackMessage } from "../components/ui";
import { api, getErrorMessage } from "../lib/api";
import type { Game, Player } from "../types";

interface DashboardProps {
  player: Player;
  onLogout: () => void;
}

export function Dashboard({ player, onLogout }: DashboardProps) {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api.get<{ data: Game[] }>("/games/featured")
      .then(({ data }) => {
        if (active) setGames(data.data);
      })
      .catch((requestError: unknown) => {
        if (active) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retry]);

  return (
    <div className="library-shell dashboard-shell">
      <LibraryRail player={player} onLogout={onLogout}>
        <LibraryNavigation activePage="dashboard" />
      </LibraryRail>
      <main className="library-main dashboard-main">
        <LibraryTopbar section="Home" page="Welcome to the stacks" />
        <header className="dashboard-heading">
          <h1>Welcome back, {player.fullName.split(/\s+/)[0]}.</h1>
        </header>

        {error && (
          <FeedbackMessage
            message={error}
            onDismiss={() => setError("")}
            onRetry={() => setRetry((value) => value + 1)}
          />
        )}
        {loading ? (
          <PulsingGridLoader className="dashboard-loading" label="Choosing games from the collection…" size="lg" />
        ) : games.length === 0 ? (
          <section className="dashboard-empty">
            <Eyebrow>THE SHELVES ARE QUIET</Eyebrow>
            <h2>No games to display just now.</h2>
            <Link className="button button--primary" to="/">Browse all games</Link>
          </section>
        ) : (
          <section
            aria-label="Featured games"
            aria-roledescription="carousel"
            className="dashboard-carousel"
          >
            <div className="dashboard-carousel__heading">
              <h2>From your shelves</h2>
            </div>
            <div className="dashboard-carousel__stage">
              <div className="dashboard-carousel__ring">
                {games.map((game, index) => (
                  <Link
                    aria-label={`${game.name} by ${game.maker} — open game details`}
                    aria-roledescription="slide"
                    className={`dashboard-carousel__card dashboard-carousel__card--tone-${index % 5}`}
                    key={game.id}
                    style={{
                      "--slide-angle": `${(360 / games.length) * index}deg`,
                    } as CSSProperties}
                    to={`/games/${game.id}`}
                  >
                    <span className="dashboard-carousel__box">
                      <span className="dashboard-carousel__card-inner">
                        {game.imageUrl ? (
                          <img alt="" className="dashboard-carousel__cover" loading="lazy" src={game.imageUrl} />
                        ) : (
                          <span aria-hidden="true" className="dashboard-carousel__cover-placeholder">
                            <span>{game.name.slice(0, 1).toLocaleUpperCase()}</span>
                            <i />
                          </span>
                        )}
                        <span className="dashboard-carousel__caption">
                          <span>{game.maker}</span>
                          <strong>{game.name}</strong>
                          {game.expansionOf && <small>Expansion for {game.expansionOf.name}</small>}
                        </span>
                      </span>
                      <span aria-hidden="true" className="dashboard-carousel__box-side dashboard-carousel__box-side--right" />
                      <span aria-hidden="true" className="dashboard-carousel__box-side dashboard-carousel__box-side--left" />
                      <span aria-hidden="true" className="dashboard-carousel__box-side dashboard-carousel__box-side--top" />
                      <span aria-hidden="true" className="dashboard-carousel__box-side dashboard-carousel__box-side--bottom" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
