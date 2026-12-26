import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Eyebrow, FeedbackMessage } from "../components/ui";
import { LibraryNavigation, LibraryRail, LibraryTopbar } from "../components/LibraryChrome";
import { PulsingGridLoader } from "../components/PulsingGridLoader";
import { api, getErrorMessage } from "../lib/api";
import type { Game, Player, Tag } from "../types";

interface TagNetworkProps {
  player: Player;
  onLogout: () => void;
}

interface GraphTag {
  tag: Tag;
  x: number;
  y: number;
  connectionCount?: number;
}

interface GraphGame {
  game: Game;
  x: number;
  y: number;
  tags: Tag[];
  radius?: number;
}

const graphWidth = 960;
const graphHeight = 780;
const graphCenter = { x: graphWidth / 2, y: graphHeight / 2 };
const maxGraphGames = 80;
const defaultTagCount = 12;
const defaultGameCount = 10;
const gameCountOptions = [10, 20, 40, 80];
const maxSelectedTags = 24;
const maxTagSuggestions = 10;

function nodeKey(type: "tag" | "game", id: string): string {
  return `${type}:${id}`;
}

function onActivateWithKeyboard(event: KeyboardEvent<SVGGElement>, action: () => void): void {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    action();
  }
}

function buildGraph(tags: Tag[], games: Game[]): { tags: GraphTag[]; games: GraphGame[]; totalGames: number } {
  const graphTags = tags.map((tag, index) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * index) / Math.max(tags.length, 1);
    return {
      tag,
      x: graphCenter.x + Math.cos(angle) * 148,
      y: graphCenter.y + Math.sin(angle) * 148,
      angle,
    };
  });
  const tagPositions = new Map(graphTags.map((item) => [item.tag.id, item]));
  const topTagIds = new Set(tags.map((tag) => tag.id));
  const matchingGames = games
    .map((game) => ({
      game,
      tags: game.tags.filter((tag) => topTagIds.has(tag.id)),
    }))
    .filter((item) => item.tags.length > 0)
    .sort((left, right) =>
      right.tags.length - left.tags.length || left.game.name.localeCompare(right.game.name),
    );
  const totalGames = matchingGames.length;
  const groupIndexes = new Map<string, number>();
  const graphGames = matchingGames.slice(0, maxGraphGames).map(({ game, tags: linkedTags }) => {
    const primaryTag = linkedTags
      .slice()
      .sort((left, right) => (right.gameCount ?? 0) - (left.gameCount ?? 0))[0];
    const primaryId = primaryTag?.id ?? linkedTags[0]?.id ?? "";
    const groupIndex = groupIndexes.get(primaryId) ?? 0;
    groupIndexes.set(primaryId, groupIndex + 1);

    const vector = linkedTags.reduce(
      (sum, tag) => {
        const position = tagPositions.get(tag.id);
        return position
          ? { x: sum.x + Math.cos(position.angle), y: sum.y + Math.sin(position.angle) }
          : sum;
      },
      { x: 0, y: 0 },
    );
    const angle = Math.hypot(vector.x, vector.y) > 0.001
      ? Math.atan2(vector.y, vector.x)
      : -Math.PI / 2;
    const spread = ((groupIndex % 9) - 4) * 0.052;
    const hash = Array.from(game.id).reduce((value, character) => value * 31 + character.charCodeAt(0), 0);
    const jitter = ((Math.abs(hash) % 100) / 100 - 0.5) * 0.045;
    const ring = Math.floor(groupIndex / 9) % 3;
    const radius = 246 + ring * 37;
    const nodeAngle = angle + spread + jitter;

    return {
      game,
      tags: linkedTags,
      x: graphCenter.x + Math.cos(nodeAngle) * radius,
      y: graphCenter.y + Math.sin(nodeAngle) * radius,
    };
  });

  return {
    tags: graphTags.map(({ tag, x, y }) => ({ tag, x, y })),
    games: graphGames,
    totalGames,
  };
}

function buildGameCentricGraph(
  tags: Tag[],
  games: Game[],
  gameLimit: number,
): { tags: GraphTag[]; games: GraphGame[]; totalGames: number } {
  const selectedTagIds = new Set(tags.map((tag) => tag.id));
  const matchingGames = games
    .map((game) => ({
      game,
      tags: game.tags.filter((tag) => selectedTagIds.has(tag.id)),
    }))
    .filter((item) => item.tags.length > 0)
    .sort((left, right) =>
      right.tags.length - left.tags.length || left.game.name.localeCompare(right.game.name),
    );
  const totalGames = matchingGames.length;
  const visibleGames = matchingGames.slice(0, Math.min(gameLimit, maxGraphGames));
  const connectionCounts = new Map<string, number>();
  visibleGames.forEach(({ tags: linkedTags }) => {
    linkedTags.forEach((tag) => {
      connectionCounts.set(tag.id, (connectionCounts.get(tag.id) ?? 0) + 1);
    });
  });
  const visibleTags = tags.filter((tag) => connectionCounts.has(tag.id));
  const graphTags = visibleTags.map((tag, index) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * index) / Math.max(visibleTags.length, 1);
    return {
      tag,
      x: graphCenter.x + Math.cos(angle) * 330,
      y: graphCenter.y + Math.sin(angle) * 330,
      connectionCount: connectionCounts.get(tag.id) ?? 0,
    };
  });
  const graphGames = visibleGames.map(({ game, tags: linkedTags }, index) => {
    const ringSize = 16;
    const ringIndex = Math.floor(index / ringSize);
    const gamesInRing = Math.min(ringSize, visibleGames.length - ringIndex * ringSize);
    const angle = -Math.PI / 2 + (2 * Math.PI * (index % ringSize)) / gamesInRing + ringIndex * 0.13;
    const radius = 140 + ringIndex * 40;
    return {
      game,
      tags: linkedTags,
      x: graphCenter.x + Math.cos(angle) * radius,
      y: graphCenter.y + Math.sin(angle) * radius,
      radius: Math.min(24, 13 + linkedTags.length * 1.4),
    };
  });

  return { tags: graphTags, games: graphGames, totalGames };
}

export function TagNetwork({ player, onLogout }: TagNetworkProps) {
  const navigate = useNavigate();
  const [games, setGames] = useState<Game[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [selectedTagIds, setSelectedTagIds] = useState<string[] | null>(null);
  const [tagSearch, setTagSearch] = useState("");
  const [selectedTagId, setSelectedTagId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [graphMode, setGraphMode] = useState<"tags" | "games">("tags");
  const [gameLimit, setGameLimit] = useState(defaultGameCount);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    Promise.all([
      api.get<{ data: Game[] }>("/games"),
      api.get<{ data: Tag[] }>("/tags"),
    ])
      .then(([gameResponse, tagResponse]) => {
        if (!active) return;
        setGames(gameResponse.data.data);
        setTags(tagResponse.data.data);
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

  const sortedTags = useMemo(
    () => tags.slice().sort((left, right) =>
      (right.gameCount ?? 0) - (left.gameCount ?? 0) || left.name.localeCompare(right.name),
    ),
    [tags],
  );
  const activeTagIds = selectedTagIds ?? sortedTags.slice(0, defaultTagCount).map((tag) => tag.id);
  const activeTagIdSet = new Set(activeTagIds);
  const selectedTags = sortedTags.filter((tag) => activeTagIdSet.has(tag.id));
  const matchingTags = tagSearch.trim()
    ? sortedTags
      .filter((tag) => !activeTagIdSet.has(tag.id) && tag.name.toLowerCase().includes(tagSearch.trim().toLowerCase()))
      .slice(0, maxTagSuggestions)
    : [];
  const graph = useMemo(
    () => graphMode === "games"
      ? buildGameCentricGraph(selectedTags, games, gameLimit)
      : buildGraph(selectedTags, games),
    [games, gameLimit, graphMode, selectedTags],
  );
  const mostUsedTagCount = sortedTags[0]?.gameCount ?? 0;
  const selectedMostUsedTagCount = selectedTags[0]?.gameCount ?? 0;
  const taggedGamesCount = games.filter((game) => game.tags.length > 0).length;
  const activeNodeId = hoveredNodeId
    ?? (selectedTagId ? nodeKey("tag", selectedTagId) : null);
  const focusedTag = activeNodeId?.startsWith("tag:")
    ? selectedTags.find((tag) => nodeKey("tag", tag.id) === activeNodeId) ?? null
    : null;
  const focusedGame = activeNodeId?.startsWith("game:")
    ? graph.games.find((item) => nodeKey("game", item.game.id) === activeNodeId)?.game ?? null
    : null;
  const focusedGameTagIds = new Set(focusedGame?.tags.map((tag) => tag.id) ?? []);
  const relatedGameIds = new Set(
    focusedTag
      ? games.filter((game) => game.tags.some((tag) => tag.id === focusedTag.id)).map((game) => game.id)
      : focusedGame
        ? graphMode === "games"
          ? graph.games
            .filter((item) => item.game.id === focusedGame.id || item.tags.some((tag) => focusedGameTagIds.has(tag.id)))
            .map((item) => item.game.id)
          : [focusedGame.id]
        : [],
  );
  const relatedTagIds = new Set(
    focusedGame
      ? focusedGame.tags.filter((tag) => selectedTags.some((selectedTag) => selectedTag.id === tag.id)).map((tag) => tag.id)
      : focusedTag
        ? [focusedTag.id]
        : [],
  );
  const selectedTag = selectedTagId ? sortedTags.find((tag) => tag.id === selectedTagId) ?? null : null;

  function addTag(tagId: string) {
    setSelectedTagIds((current) => {
      const currentIds = current ?? sortedTags.slice(0, defaultTagCount).map((tag) => tag.id);
      if (currentIds.includes(tagId) || currentIds.length >= maxSelectedTags) return currentIds;
      return [...currentIds, tagId];
    });
    setTagSearch("");
  }

  function removeTag(tagId: string) {
    setSelectedTagIds((current) => {
      const currentIds = current ?? sortedTags.slice(0, defaultTagCount).map((tag) => tag.id);
      return currentIds.filter((id) => id !== tagId);
    });
    if (selectedTagId === tagId) setSelectedTagId(null);
  }

  return (
    <div className="library-shell tag-network-shell">
      <LibraryRail player={player} onLogout={onLogout}>
        <LibraryNavigation activePage="tag-network" />
      </LibraryRail>
      <main className="library-main tag-network-main">
        <LibraryTopbar section="Reference" page="Tag network" />
        <header className="library-heading tag-network-heading">
          <div>
            <Eyebrow>THE COLLECTION, CONNECTED</Eyebrow>
            <h1>Tag network</h1>
            <p>Follow the labels that bring games together, and find the busiest ideas in your stacks.</p>
          </div>
        </header>

        {error && (
          <FeedbackMessage
            message={error}
            onDismiss={() => setError("")}
            onRetry={() => setRetry((value) => value + 1)}
          />
        )}

        <div className="tag-network__stats" aria-label="Collection tag statistics">
          <article><span>Tagged games</span><strong>{taggedGamesCount}</strong></article>
          <article><span>Active tags</span><strong>{sortedTags.length}</strong></article>
          <article>
            <span>Busiest tag</span>
            <strong>{sortedTags[0] ? `#${sortedTags[0].name.toLowerCase()}` : "—"}</strong>
            <small>{mostUsedTagCount} {mostUsedTagCount === 1 ? "game" : "games"}</small>
          </article>
        </div>

        {sortedTags.length > 0 && (
          <section aria-labelledby="tag-network-filter-title" className="tag-network__filter">
            <header>
              <div>
                <Eyebrow>SHAPE THE VIEW</Eyebrow>
                <h2 id="tag-network-filter-title">Choose tags</h2>
                <p>
                  Selected tags shape the network; the ranking follows the chosen view. Choose up to {maxSelectedTags}.
                </p>
              </div>
              <div className="tag-network__filter-actions">
                <span>{selectedTags.length} of {maxSelectedTags} selected</span>
                <Button
                  onClick={() => {
                    setSelectedTagIds(null);
                    setSelectedTagId(null);
                  }}
                  type="button"
                  variant="quiet"
                >
                  Reset to popular
                </Button>
              </div>
            </header>
            <label className="tag-network__search">
              <span>Search tags</span>
              <input
                autoComplete="off"
                onChange={(event) => setTagSearch(event.target.value)}
                placeholder="Type a tag name…"
                type="search"
                value={tagSearch}
              />
            </label>
            {tagSearch.trim() && (
              <ul aria-label="Matching tags" className="tag-network__suggestions">
                {matchingTags.length > 0 ? matchingTags.map((tag) => (
                  <li key={tag.id}>
                    <button
                      disabled={selectedTags.length >= maxSelectedTags}
                      onClick={() => addTag(tag.id)}
                      type="button"
                    >
                      <strong>#{tag.name.toLowerCase()}</strong>
                      <span>{tag.gameCount ?? 0} games</span>
                    </button>
                  </li>
                )) : (
                  <li className="tag-network__no-matches">
                    {selectedTags.length >= maxSelectedTags
                      ? `Remove a tag before adding another. The graph is limited to ${maxSelectedTags} tags.`
                      : "No matching tags."}
                  </li>
                )}
              </ul>
            )}
            <div aria-label="Selected tags" className="tag-network__selected-tags">
              {selectedTags.length > 0 ? selectedTags.map((tag) => (
                <span className="tag-network__chip" key={tag.id}>
                  <span>#{tag.name.toLowerCase()}</span>
                  <button
                    aria-label={`Remove tag ${tag.name.toLowerCase()}`}
                    onClick={() => removeTag(tag.id)}
                    type="button"
                  >
                    ×
                  </button>
                </span>
              )) : <span className="tag-network__no-selection">No tags selected. Search above to add tags to the graph.</span>}
            </div>
          </section>
        )}

        {loading ? (
          <PulsingGridLoader className="tag-network__loading" label="Tracing connections through the stacks…" size="lg" />
        ) : sortedTags.length === 0 ? (
          <section className="tag-network__empty">
            <Eyebrow>NO THREADS TO FOLLOW</Eyebrow>
            <h2>Your network is waiting for its first tag.</h2>
            <p>Add tags to games and they’ll begin to connect here.</p>
            <Link className="button button--primary" to="/">Visit your collection</Link>
          </section>
        ) : (
          <section className="tag-network__layout" aria-label={graphMode === "games" ? "Game similarities" : "Tag connections"}>
            <div className="tag-network__visual">
              <header className="tag-network__visual-heading">
                <div>
                  <Eyebrow>SHARED CLASSIFICATIONS</Eyebrow>
                  <h2>{graphMode === "games" ? "Similar games" : "Where games meet"}</h2>
                </div>
                <div className="tag-network__visual-controls">
                  <div aria-label="Graph view" className="tag-network__view-toggle" role="group">
                    <button
                      aria-pressed={graphMode === "tags"}
                      className={graphMode === "tags" ? "is-active" : ""}
                      onClick={() => {
                        setGraphMode("tags");
                        setSelectedTagId(null);
                        setHoveredNodeId(null);
                      }}
                      type="button"
                    >
                      Tags
                    </button>
                    <button
                      aria-pressed={graphMode === "games"}
                      className={graphMode === "games" ? "is-active" : ""}
                      onClick={() => {
                        setGraphMode("games");
                        setSelectedTagId(null);
                        setHoveredNodeId(null);
                      }}
                      type="button"
                    >
                      Games
                    </button>
                  </div>
                  {graphMode === "games" && (
                    <label className="tag-network__game-limit">
                      <span>Top games</span>
                      <select
                        aria-label="Number of top games to show"
                        onChange={(event) => {
                          setGameLimit(Number(event.target.value));
                          setSelectedTagId(null);
                          setHoveredNodeId(null);
                        }}
                        value={gameLimit}
                      >
                        {gameCountOptions.map((count) => (
                          <option key={count} value={count}>{count}</option>
                        ))}
                      </select>
                    </label>
                  )}
                  <span>{graph.games.length} games in view</span>
                </div>
              </header>
              {graph.totalGames > graph.games.length && (
                <p className="tag-network__limit-note">
                  Showing {graph.games.length} of {graph.totalGames} games connected to the selected tags
                  {graphMode === "games" ? ", ranked by the number of selected tags." : "."}
                </p>
              )}
              {selectedTag && (
                <div className="tag-network__selection" role="status">
                  <span>Following <strong>#{selectedTag.name.toLowerCase()}</strong></span>
                  <Button onClick={() => setSelectedTagId(null)} type="button" variant="quiet">Clear focus</Button>
                </div>
              )}
              {graph.games.length === 0 ? (
                <div className="tag-network__graph-empty">
                  {selectedTags.length > 0 ? "No games share the selected tags." : "Select at least one tag to show its game connections."}
                </div>
              ) : (
                <div className="tag-network__graph-scroll">
                  <svg
                    aria-label={graphMode === "games" ? "Games connected to their shared tags" : "Games connected by shared tags"}
                    className="tag-network__graph"
                    role="group"
                    viewBox={`0 0 ${graphWidth} ${graphHeight}`}
                  >
                  <title>{graphMode === "games" ? "Most-tagged games and their shared tags" : "Games connected by shared tags"}</title>
                  <desc>
                    {graphMode === "games"
                      ? "Game nodes are ranked by selected tags. Tags connect similar games."
                      : "Tag hubs connect to the games that use them. Larger hubs appear on more games."}
                  </desc>
                  <circle className="tag-network__orbit" cx={graphCenter.x} cy={graphCenter.y} r="148" />
                  <circle className="tag-network__orbit tag-network__orbit--outer" cx={graphCenter.x} cy={graphCenter.y} r="294" />
                  {graph.games.flatMap((graphGame) => graphGame.tags.map((tag) => {
                    const graphTag = graph.tags.find((item) => item.tag.id === tag.id);
                    if (!graphTag) return null;
                    const isHighlighted = activeNodeId === null
                      || relatedGameIds.has(graphGame.game.id)
                      || relatedTagIds.has(tag.id);
                    return (
                      <line
                        className={`tag-network__edge${isHighlighted ? " is-highlighted" : " is-muted"}`}
                        key={`${graphGame.game.id}-${tag.id}`}
                        x1={graphTag.x}
                        x2={graphGame.x}
                        y1={graphTag.y}
                        y2={graphGame.y}
                      />
                    );
                  }))}
                  {graph.games.map(({ game, x, y, radius, tags: linkedTags }) => {
                    const isHighlighted = activeNodeId === null
                      || relatedGameIds.has(game.id)
                      || linkedTags.some((tag) => relatedTagIds.has(tag.id));
                    const id = nodeKey("game", game.id);
                    return (
                      <g
                        aria-label={`${game.name}, connected to ${linkedTags.map((tag) => `#${tag.name.toLowerCase()}`).join(", ")}`}
                        className={`tag-network__game-node${activeNodeId === id ? " is-focused" : ""}${isHighlighted ? "" : " is-muted"}`}
                        key={game.id}
                        onBlur={() => setHoveredNodeId(null)}
                        onClick={() => navigate(`/games/${game.id}`)}
                        onFocus={() => setHoveredNodeId(id)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            navigate(`/games/${game.id}`);
                          }
                        }}
                        onPointerEnter={() => setHoveredNodeId(id)}
                        onPointerLeave={() => setHoveredNodeId(null)}
                        role="link"
                        tabIndex={0}
                      >
                        <title>{game.name} · {linkedTags.map((tag) => `#${tag.name.toLowerCase()}`).join(" · ")}</title>
                        <circle
                          cx={x}
                          cy={y}
                          r={graphMode === "games"
                            ? (radius ?? 13) + (activeNodeId === id ? 2 : 0)
                            : activeNodeId === id ? 10 : 7}
                        />
                        {activeNodeId === id && (
                          <text className="tag-network__node-label" x={x} y={y - 15}>{game.name}</text>
                        )}
                      </g>
                    );
                  })}
                  {graph.tags.map(({ tag, x, y, connectionCount }) => {
                    const isHighlighted = activeNodeId === null
                      || relatedTagIds.has(tag.id)
                      || (focusedTag?.id === tag.id);
                    const id = nodeKey("tag", tag.id);
                    const count = connectionCount ?? tag.gameCount ?? 0;
                    const radius = Math.min(34, 17 + Math.sqrt(count) * 2.2);
                    return (
                      <g
                        aria-label={`Tag ${tag.name.toLowerCase()}, used by ${count} games in this view`}
                        aria-pressed={selectedTagId === tag.id}
                        className={`tag-network__tag-node${activeNodeId === id ? " is-focused" : ""}${isHighlighted ? "" : " is-muted"}`}
                        key={tag.id}
                        onBlur={() => setHoveredNodeId(null)}
                        onClick={() => setSelectedTagId((current) => current === tag.id ? null : tag.id)}
                        onFocus={() => setHoveredNodeId(id)}
                        onKeyDown={(event) => onActivateWithKeyboard(event, () => {
                          setSelectedTagId((current) => current === tag.id ? null : tag.id);
                        })}
                        onPointerEnter={() => setHoveredNodeId(id)}
                        onPointerLeave={() => setHoveredNodeId(null)}
                        role="button"
                        tabIndex={0}
                      >
                        <title>#{tag.name.toLowerCase()} · {count} games</title>
                        <circle className="tag-network__tag-halo" cx={x} cy={y} r={radius + 7} />
                        <circle className="tag-network__tag-core" cx={x} cy={y} r={radius} />
                        <text className="tag-network__tag-count" x={x} y={y + 5}>
                          {count}
                        </text>
                        {activeNodeId === id && (
                          <text className="tag-network__node-label" x={x} y={y - radius - 13}>
                            #{tag.name.toLowerCase()}
                          </text>
                        )}
                      </g>
                    );
                  })}
                  <g className="tag-network__center" aria-hidden="true">
                    <circle cx={graphCenter.x} cy={graphCenter.y} r="37" />
                    <text x={graphCenter.x} y={graphCenter.y - 2}>{graphMode === "games" ? "SHARED" : "THE"}</text>
                    <text x={graphCenter.x} y={graphCenter.y + 13}>{graphMode === "games" ? "TAGS" : "STACKS"}</text>
                  </g>
                  </svg>
                </div>
              )}
              <footer className="tag-network__legend">
                {graphMode === "games" ? (
                  <>
                    <span><i className="tag-network__legend-game" /> Game · size reflects selected tags</span>
                    <span><i className="tag-network__legend-tag" /> Tag · connects similar games</span>
                  </>
                ) : (
                  <>
                    <span><i className="tag-network__legend-tag" /> Tag · size reflects game count</span>
                    <span><i className="tag-network__legend-game" /> Game · select to open dossier</span>
                  </>
                )}
              </footer>
            </div>

            <aside className="tag-network__ranking">
              <header>
                <Eyebrow>BUSIEST NODES</Eyebrow>
                <h2>{graphMode === "games" ? "Most-tagged games" : "Most-used tags"}</h2>
                <p>
                  {graphMode === "games"
                    ? "Open a game dossier, or follow its connections in the network."
                    : "Choose a tag to trace its game connections."}
                </p>
              </header>
              <ol>
                {graphMode === "games" ? graph.games.map(({ game, tags: linkedTags }, index) => {
                  const count = linkedTags.length;
                  const maximum = graph.games[0]?.tags.length ?? 0;
                  const barSize = maximum ? (count / maximum) * 100 : 0;
                  return (
                    <li key={game.id}>
                      <button
                        aria-label={`Open game dossier for ${game.name}`}
                        onClick={() => navigate(`/games/${game.id}`)}
                        type="button"
                      >
                        <span className="tag-network__rank">{String(index + 1).padStart(2, "0")}</span>
                        <span className="tag-network__rank-main">
                          <strong>{game.name}</strong>
                          <span className="tag-network__bar"><i style={{ width: `${barSize}%` }} /></span>
                        </span>
                        <small>{count} tags</small>
                      </button>
                    </li>
                  );
                }) : selectedTags.map((tag, index) => {
                  const count = tag.gameCount ?? 0;
                  const barSize = selectedMostUsedTagCount ? (count / selectedMostUsedTagCount) * 100 : 0;
                  return (
                    <li key={tag.id}>
                      <button
                        aria-pressed={selectedTagId === tag.id}
                        className={selectedTagId === tag.id ? "is-selected" : ""}
                        onClick={() => setSelectedTagId((current) => current === tag.id ? null : tag.id)}
                        type="button"
                      >
                        <span className="tag-network__rank">{String(index + 1).padStart(2, "0")}</span>
                        <span className="tag-network__rank-main">
                          <strong>#{tag.name.toLowerCase()}</strong>
                          <span className="tag-network__bar"><i style={{ width: `${barSize}%` }} /></span>
                        </span>
                        <small>{count}</small>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </aside>
          </section>
        )}
        <footer className="library-footer"><span>Every tag is a thread through the collection.</span></footer>
      </main>
    </div>
  );
}
