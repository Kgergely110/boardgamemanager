import { Eyebrow, FeedbackMessage, Panel } from "./ui";
import { PulsingGridLoader } from "./PulsingGridLoader";
import { Activity, ChevronDown, Clock3, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";
import { CollectionPulse as CollectionPulseData } from "../types";

interface CollectionPulseProps {
  data: CollectionPulseData | null;
  loading: boolean;
  error: string;
  onDismiss: () => void;
  onRetry: () => void;
}

function formattedDate(value: string): string {
  return new Date(value).toLocaleDateString(undefined, {
    month: "short",
    year: "numeric",
  });
}

export function CollectionPulse({ data, loading, error, onDismiss, onRetry }: CollectionPulseProps) {
  const [expanded, setExpanded] = useState(false);
  const maxTagCount = Math.max(1, ...(data?.popularTags.map((tag) => tag.gameCount) ?? []));

  return (
    <Panel as="section" className="collection-pulse" aria-labelledby="collection-pulse-title">
      <details
        className="collection-pulse__details"
        onToggle={(event) => setExpanded(event.currentTarget.open)}
        open={expanded}
      >
        <summary className="collection-pulse__heading">
          <div>
            <Eyebrow><Activity aria-hidden="true" /> Collection pulse</Eyebrow>
            <h2 id="collection-pulse-title">A little life in the stacks</h2>
            <p>
              {data
                ? `${data.totalGames} titles · ${data.playedRecently} played lately · ${data.neverPlayed} never played`
                : "An inventory snapshot and a 90-day look at table activity."}
            </p>
          </div>
          <span className="collection-pulse__scope">
            All shelves <ChevronDown aria-hidden="true" />
          </span>
        </summary>
        {loading && !data ? (
          <PulsingGridLoader className="collection-pulse__status" label="Taking the pulse of your collection…" size="sm" />
        ) : data ? (
          <div className="collection-pulse__body">
          <div className="collection-pulse__stats">
            <Panel as="article">
              <span>Played in the last {data.windowDays} days</span>
              <strong>{data.playedRecently}</strong>
              <small>of {data.totalGames} collection titles</small>
            </Panel>
            <Panel as="article">
              <span>Never played</span>
              <strong>{data.neverPlayed}</strong>
              <small>{data.neverPlayed === 1 ? "title waiting for a first outing" : "titles waiting for a first outing"}</small>
            </Panel>
            <Panel as="article">
              <span>Resting 90+ days</span>
              <strong>{data.restingGameCount}</strong>
              <small>played before, but not recently</small>
            </Panel>
          </div>

          <div className="collection-pulse__columns">
            <section className="collection-pulse__list" aria-labelledby="collection-pulse-recent-title">
              <header>
                <h3 id="collection-pulse-recent-title"><Activity aria-hidden="true" /> Most played lately</h3>
                <span>90 days</span>
              </header>
              {data.recentGames.length ? (
                <ul>
                  {data.recentGames.map((game) => (
                    <li key={game.id}>
                      <Link to={`/games/${game.id}`}>{game.name}</Link>
                      <small>{game.plays} {game.plays === 1 ? "play" : "plays"}</small>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="collection-pulse__empty">No library games were logged in this period.</p>
              )}
            </section>

            <section className="collection-pulse__list" aria-labelledby="collection-pulse-quiet-title">
              <header>
                <h3 id="collection-pulse-quiet-title"><Clock3 aria-hidden="true" /> Quiet corners</h3>
                <span>{data.restingGameCount + data.neverPlayed} titles</span>
              </header>
              {data.neverPlayedGames.length > 0 && (
                <div className="collection-pulse__quiet-group">
                  <h4>Waiting for a first play</h4>
                  <ul>
                    {data.neverPlayedGames.map((game) => (
                      <li key={game.id}><Link to={`/games/${game.id}`}>{game.name}</Link><small>Never played</small></li>
                    ))}
                  </ul>
                  {data.neverPlayed > data.neverPlayedGames.length && (
                    <small className="collection-pulse__more">and {data.neverPlayed - data.neverPlayedGames.length} more</small>
                  )}
                </div>
              )}
              {data.restingGames.length > 0 ? (
                <div className="collection-pulse__quiet-group">
                  <h4>Last played longest ago</h4>
                  <ul>
                    {data.restingGames.map((game) => (
                      <li key={game.id}>
                        <Link to={`/games/${game.id}`}>{game.name}</Link>
                        <small>Last played {formattedDate(game.lastPlayedAt)}</small>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : data.neverPlayedGames.length === 0 ? (
                <p className="collection-pulse__empty">Every title has seen recent table time.</p>
              ) : null}
            </section>

            <section className="collection-pulse__list collection-pulse__tags" aria-labelledby="collection-pulse-tags-title">
              <header>
                <h3 id="collection-pulse-tags-title"><Sparkles aria-hidden="true" /> Collection character</h3>
                <span>By tag</span>
              </header>
              {data.popularTags.length ? (
                <ul>
                  {data.popularTags.map((tag) => (
                    <li aria-label={`${tag.name.toLowerCase()}: ${tag.gameCount} games`} key={tag.id}>
                      <span className="collection-pulse__tag-name">#{tag.name.toLowerCase()}</span>
                      <span className="collection-pulse__tag-meter" aria-hidden="true">
                        <span
                          style={{
                            width: `${Math.max(4, (tag.gameCount / maxTagCount) * 100)}%`,
                            ...(tag.color ? { backgroundColor: tag.color } : {}),
                          }}
                        />
                      </span>
                      <small>{tag.gameCount}</small>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="collection-pulse__empty">Add tags to games to see how your collection is shaped.</p>
              )}
              <small className="collection-pulse__note">Games can have several tags, so these counts overlap.</small>
            </section>
          </div>
          </div>
      ) : null}
      </details>
      {error && (
        <FeedbackMessage
          className="collection-pulse__error"
          message={error}
          onDismiss={onDismiss}
          onRetry={onRetry}
        />
      )}
    </Panel>
  );
}
