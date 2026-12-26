import { useState, type FocusEvent, type KeyboardEvent } from "react";
import { Button } from "./ui";
import type { Tag } from "../types";

interface TagMultiSelectProps {
  id: string;
  label: string;
  options: Tag[];
  selectedTags: Tag[];
  query: string;
  onQueryChange: (query: string) => void;
  onToggle: (tag: Tag) => void;
  onCreateTag?: (name: string) => void;
  createBusy?: boolean;
  disabled?: boolean;
  emptyText?: string;
}

const maxVisibleOptions = 10;

export function TagMultiSelect({
  id,
  label,
  options,
  selectedTags,
  query,
  onQueryChange,
  onToggle,
  onCreateTag,
  createBusy = false,
  disabled = false,
  emptyText = "No matching tags.",
}: TagMultiSelectProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const tagCandidate = query.trim().replace(/^#+\s*/, "").toLocaleLowerCase();
  const matchingOptions = tagCandidate
    ? options.filter((tag) => tag.name.toLocaleLowerCase().includes(tagCandidate))
    : [];
  const visibleOptions = matchingOptions.slice(0, maxVisibleOptions);
  const selectedIds = new Set(selectedTags.map((tag) => tag.id));
  const hasExactMatch = tagCandidate
    ? options.some((tag) => tag.name.toLocaleLowerCase() === tagCandidate)
    : false;
  const listboxId = `${id}-options`;
  const isExpanded = open && tagCandidate.length > 0;

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    const nextTarget = event.relatedTarget;
    if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
      setOpen(false);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (event.key === "Backspace" && !query && selectedTags.length > 0) {
      const lastSelectedTag = selectedTags[selectedTags.length - 1];
      if (lastSelectedTag) onToggle(lastSelectedTag);
      return;
    }
    if (event.key === "Enter" && isExpanded) {
      event.preventDefault();
      const activeOption = visibleOptions[activeIndex];
      if (activeOption && !disabled) onToggle(activeOption);
      return;
    }
    if (!visibleOptions.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => (index + 1) % visibleOptions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => (index - 1 + visibleOptions.length) % visibleOptions.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex(visibleOptions.length - 1);
    }
  }

  return (
    <div className="tag-multiselect" onBlur={handleBlur}>
      <div className="tag-multiselect__selected">
        <div className="tag-multiselect__selected-heading">
          <strong>Selected tags</strong>
          <span>{selectedTags.length}</span>
        </div>
        {selectedTags.length > 0 ? (
          <ul aria-label="Selected tags" className="tag-multiselect__chips">
            {selectedTags.map((tag) => (
              <li className="tag-multiselect__chip" key={tag.id}>
                <span>#{tag.name.toLowerCase()}</span>
                <Button
                  aria-label={`Remove tag ${tag.name.toLowerCase()}`}
                  disabled={disabled}
                  onClick={() => onToggle(tag)}
                  size="sm"
                  type="button"
                  variant="quiet"
                >
                  ×
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="tag-multiselect__no-selection">No tags selected yet.</p>
        )}
      </div>
      <div className="tag-multiselect__picker">
        <label htmlFor={id}>{label}</label>
        <input
          aria-activedescendant={isExpanded && visibleOptions[activeIndex] ? `${id}-option-${visibleOptions[activeIndex].id}` : undefined}
          aria-autocomplete="list"
          aria-controls={isExpanded ? listboxId : undefined}
          aria-expanded={isExpanded}
          aria-haspopup="listbox"
          autoComplete="off"
          disabled={disabled}
          id={id}
          onChange={(event) => {
            onQueryChange(event.target.value);
            setOpen(true);
            setActiveIndex(0);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search tags to add or remove…"
          role="combobox"
          type="search"
          value={query}
        />
        {isExpanded && (
          <div className="tag-multiselect__menu">
            {visibleOptions.length > 0 ? (
              <ul
                aria-label="Matching tags"
                aria-multiselectable="true"
                className="tag-multiselect__options"
                id={listboxId}
                role="listbox"
              >
                {visibleOptions.map((tag, index) => {
                  const selected = selectedIds.has(tag.id);
                  return (
                    <li
                      aria-selected={selected}
                      className={`tag-multiselect__option${selected ? " is-selected" : ""}${activeIndex === index ? " is-active" : ""}`}
                      id={`${id}-option-${tag.id}`}
                      key={tag.id}
                      onClick={() => !disabled && onToggle(tag)}
                      onMouseDown={(event) => event.preventDefault()}
                      onPointerMove={() => setActiveIndex(index)}
                      role="option"
                    >
                      <span aria-hidden="true" className="tag-multiselect__check" />
                      <span className="tag-multiselect__option-name">#{tag.name.toLowerCase()}</span>
                      {typeof tag.gameCount === "number" && (
                        <small>{tag.gameCount} {tag.gameCount === 1 ? "game" : "games"}</small>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="tag-multiselect__empty" role="status">{emptyText}</p>
            )}
            {matchingOptions.length > visibleOptions.length && (
              <p className="tag-multiselect__hint" role="status">
                Showing {visibleOptions.length} of {matchingOptions.length} matches. Refine your search.
              </p>
            )}
            {onCreateTag && tagCandidate && !hasExactMatch && (
              <Button
                busy={createBusy}
                className="tag-multiselect__create"
                disabled={disabled || createBusy}
                onClick={() => onCreateTag(tagCandidate)}
                onMouseDown={(event) => event.preventDefault()}
                type="button"
                variant="quiet"
              >
                {createBusy ? "Creating tag…" : `Create “#${tagCandidate}” and add`}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
