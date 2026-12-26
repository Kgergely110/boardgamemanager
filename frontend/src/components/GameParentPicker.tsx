import { useState, type FocusEvent, type KeyboardEvent } from "react";
import { Button, Input } from "./ui";
import type { Game } from "../types";

interface GameParentPickerProps {
  id: string;
  games: Game[];
  value: string;
  onChange: (gameId: string) => void;
}

const maxVisibleOptions = 8;

export function GameParentPicker({ id, games, value, onChange }: GameParentPickerProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const selectedGame = games.find((game) => game.id === value);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const matchingGames = normalizedQuery
    ? games.filter((game) =>
      game.name.toLocaleLowerCase().includes(normalizedQuery)
      || game.maker.toLocaleLowerCase().includes(normalizedQuery),
    )
    : [];
  const visibleGames = matchingGames.slice(0, maxVisibleOptions);
  const listboxId = `${id}-options`;
  const activeGame = visibleGames[activeIndex];
  const expanded = open && normalizedQuery.length > 0;

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
      setOpen(false);
      if (!value) setQuery("");
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      if (!value) setQuery("");
      return;
    }
    if (event.key === "Enter") {
      if (open) {
        event.preventDefault();
        if (activeGame) {
          onChange(activeGame.id);
          setQuery("");
          setOpen(false);
        }
      }
      return;
    }
    if (!visibleGames.length) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => (
        index + (event.key === "ArrowDown" ? 1 : -1) + visibleGames.length
      ) % visibleGames.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(visibleGames.length - 1);
    }
  }

  return (
    <div className="game-parent-picker" onBlur={handleBlur}>
      <label className="field-label" htmlFor={id}>Expansion of</label>
      <div className="game-parent-picker__input-wrap">
        <Input
          aria-activedescendant={expanded && activeGame ? `${id}-option-${activeGame.id}` : undefined}
          aria-autocomplete="list"
          aria-controls={expanded ? listboxId : undefined}
          aria-expanded={expanded}
          aria-haspopup="listbox"
          autoComplete="off"
          id={id}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
            setOpen(true);
            if (value) onChange("");
          }}
          onFocus={() => {
            setQuery("");
            setOpen(true);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Standalone game"
          role="combobox"
          type="search"
          value={open ? query : selectedGame ? `${selectedGame.name} · ${selectedGame.maker}` : query}
        />
        {selectedGame && !open && (
          <Button
            aria-label={`Clear expansion parent ${selectedGame.name}`}
            className="game-parent-picker__clear"
            onClick={() => {
              onChange("");
              setQuery("");
            }}
            size="sm"
            type="button"
            variant="quiet"
          >
            Clear
          </Button>
        )}
      </div>
      {expanded && (
        <div className="game-parent-picker__menu">
          {visibleGames.length > 0 ? (
            <>
              <ul className="game-parent-picker__options" id={listboxId} role="listbox">
                {visibleGames.map((game, index) => (
                  <li
                    aria-selected={value === game.id}
                    className={`game-parent-picker__option${activeIndex === index ? " is-active" : ""}`}
                    id={`${id}-option-${game.id}`}
                    key={game.id}
                    onClick={() => {
                      onChange(game.id);
                      setQuery("");
                      setOpen(false);
                    }}
                    onMouseDown={(event) => event.preventDefault()}
                    onPointerMove={() => setActiveIndex(index)}
                    role="option"
                  >
                    <strong>{game.name}</strong>
                    <span>{game.maker}</span>
                  </li>
                ))}
              </ul>
              {matchingGames.length > visibleGames.length && (
                <p className="game-parent-picker__hint" role="status">
                  Showing {visibleGames.length} of {matchingGames.length} matches. Refine your search.
                </p>
              )}
            </>
          ) : (
            <p className="game-parent-picker__empty" role="status">
              {normalizedQuery ? "No matching games." : "Type a game title or publisher to search."}
            </p>
          )}
        </div>
      )}
      <input name="expansionOfId" type="hidden" value={value} />
    </div>
  );
}
