import { type FormEvent, useMemo, useState } from "react";
import { Button, ConfirmationDialog, FeedbackMessage, Input } from "./ui";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { api, getErrorMessage } from "../lib/api";
import { Tag } from "../types";

export type TagManagerChange =
  | { type: "renamed"; tag: Tag }
  | { type: "deleted"; tagId: string }
  | { type: "unusedDeleted" };

interface UnusedTagPreview {
  count: number;
  tags: Array<{ id: string; name: string }>;
}

interface TagManagerDialogProps {
  open: boolean;
  tags: Tag[];
  onOpenChange: (open: boolean) => void;
  onTagsChanged: (change: TagManagerChange) => void;
}

export function TagManagerDialog({
  open,
  tags,
  onOpenChange,
  onTagsChanged,
}: TagManagerDialogProps) {
  const [filter, setFilter] = useState("");
  const [renamingTagId, setRenamingTagId] = useState<string | null>(null);
  const [tagNameDraft, setTagNameDraft] = useState("");
  const [tagSaving, setTagSaving] = useState(false);
  const [pendingDeleteTag, setPendingDeleteTag] = useState<Tag | null>(null);
  const [tagDeleting, setTagDeleting] = useState(false);
  const [tagError, setTagError] = useState("");
  const [notice, setNotice] = useState("");
  const [unusedPreview, setUnusedPreview] = useState<UnusedTagPreview | null>(null);
  const [unusedPreviewLoading, setUnusedPreviewLoading] = useState(false);
  const [unusedPreviewError, setUnusedPreviewError] = useState("");
  const [unusedDeleteOpen, setUnusedDeleteOpen] = useState(false);
  const [unusedDeleting, setUnusedDeleting] = useState(false);
  const [unusedDeleteError, setUnusedDeleteError] = useState("");

  const matchingTags = useMemo(() => {
    const query = filter.trim().toLocaleLowerCase();
    return tags.filter((tag) => tag.name.toLocaleLowerCase().includes(query));
  }, [filter, tags]);
  const visibleTags = matchingTags.slice(0, 4);

  async function saveTagName(event: FormEvent<HTMLFormElement>, tag: Tag) {
    event.preventDefault();
    const name = tagNameDraft.trim().replace(/^#+\s*/, "").toLowerCase();
    if (!name || name.length > 40) {
      setTagError("Tag names must contain 1 to 40 characters.");
      return;
    }

    setTagSaving(true);
    setTagError("");
    try {
      const { data } = await api.patch<{ data: Tag }>(`/tags/${tag.id}`, { name });
      onTagsChanged({ type: "renamed", tag: data.data });
      setRenamingTagId(null);
      setTagNameDraft("");
      setNotice(`#${tag.name.toLowerCase()} was renamed to #${data.data.name.toLowerCase()}. Its associations were kept.`);
    } catch (requestError) {
      setTagError(getErrorMessage(requestError));
    } finally {
      setTagSaving(false);
    }
  }

  async function deleteTag() {
    if (!pendingDeleteTag || tagDeleting) return;
    const tag = pendingDeleteTag;
    setTagDeleting(true);
    setTagError("");
    try {
      await api.delete(`/tags/${tag.id}`);
      onTagsChanged({ type: "deleted", tagId: tag.id });
      setPendingDeleteTag(null);
      setNotice(`#${tag.name.toLowerCase()} was deleted.`);
    } catch (requestError) {
      setTagError(getErrorMessage(requestError));
    } finally {
      setTagDeleting(false);
    }
  }

  async function previewUnusedTags() {
    setUnusedPreviewLoading(true);
    setUnusedPreviewError("");
    try {
      const { data } = await api.get<{ data: UnusedTagPreview }>("/tags/unused");
      setUnusedPreview(data.data);
      setUnusedDeleteOpen(true);
      setUnusedDeleteError("");
    } catch (requestError) {
      setUnusedPreviewError(getErrorMessage(requestError));
    } finally {
      setUnusedPreviewLoading(false);
    }
  }

  async function deleteUnusedTags() {
    if (unusedDeleting) return;
    setUnusedDeleting(true);
    setUnusedDeleteError("");
    try {
      const { data } = await api.delete<{ data: { deletedCount: number } }>("/tags/unused");
      onTagsChanged({ type: "unusedDeleted" });
      setUnusedDeleteOpen(false);
      setNotice(`${data.data.deletedCount} unused ${data.data.deletedCount === 1 ? "tag was" : "tags were"} deleted.`);
    } catch (requestError) {
      setUnusedDeleteError(getErrorMessage(requestError));
    } finally {
      setUnusedDeleting(false);
    }
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (tagSaving || tagDeleting || unusedDeleting) return;
          onOpenChange(nextOpen);
          if (!nextOpen) {
            setRenamingTagId(null);
            setTagNameDraft("");
            setTagError("");
          }
        }}
      >
        <DialogContent className="tag-manager-dialog max-w-[640px]">
          <DialogHeader>
            <span className="eyebrow text-[var(--rust)]">COLLECTION VOCABULARY</span>
            <DialogTitle>Manage tags</DialogTitle>
            <DialogDescription>
              Rename a tag to update it everywhere it is used. Uppercase and lowercase names are distinct.
            </DialogDescription>
          </DialogHeader>
          <label className="tag-manager__filter">
            <span className="sr-only">Filter tags by name</span>
            <Input
              aria-label="Filter tags by name"
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Start typing a tag name…"
              type="search"
              value={filter}
            />
          </label>
          {tagError && !pendingDeleteTag && (
            <FeedbackMessage message={tagError} onDismiss={() => setTagError("")} />
          )}
          {notice && (
            <FeedbackMessage
              message={notice}
              onDismiss={() => setNotice("")}
              tone="success"
            />
          )}
          {visibleTags.length ? (
            <ul className="tag-manager__list">
              {visibleTags.map((tag) => (
                <li className="tag-manager__item" key={tag.id}>
                  {renamingTagId === tag.id ? (
                    <form className="tag-manager__rename" onSubmit={(event) => void saveTagName(event, tag)}>
                      <label className="sr-only" htmlFor={`tag-name-${tag.id}`}>New name for #{tag.name.toLowerCase()}</label>
                      <Input
                        autoFocus
                        id={`tag-name-${tag.id}`}
                        maxLength={40}
                        onChange={(event) => setTagNameDraft(event.target.value.toLowerCase())}
                        required
                        value={tagNameDraft}
                      />
                      <Button busy={tagSaving} disabled={tagSaving} type="submit">{tagSaving ? "Saving…" : "Save name"}</Button>
                      <Button
                        disabled={tagSaving}
                        onClick={() => {
                          setRenamingTagId(null);
                          setTagNameDraft("");
                          setTagError("");
                        }}
                        type="button"
                        variant="quiet"
                      >
                        Cancel
                      </Button>
                    </form>
                  ) : (
                    <>
                      <div className="tag-manager__identity">
                        <strong>#{tag.name.toLowerCase()}</strong>
                        <span>{tag.gameCount ?? 0} {tag.gameCount === 1 ? "game" : "games"}</span>
                      </div>
                      <div className="tag-manager__actions">
                        <Button
                          onClick={() => {
                            setTagNameDraft(tag.name.toLowerCase());
                            setRenamingTagId(tag.id);
                            setTagError("");
                          }}
                          type="button"
                          variant="quiet"
                        >
                          Rename
                        </Button>
                        <Button
                          onClick={() => {
                            setPendingDeleteTag(tag);
                            setTagError("");
                          }}
                          type="button"
                          variant="danger"
                        >
                          Delete
                        </Button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="tag-manager__empty">
              {filter.trim() ? "No tags match that name." : "No tags are currently assigned to active games."}
            </p>
          )}
          {matchingTags.length > visibleTags.length && (
            <p className="tag-manager__empty" role="status">
              Showing 4 of {matchingTags.length} matching tags. Search to narrow the list.
            </p>
          )}
          {unusedPreviewError && (
            <FeedbackMessage
              message={unusedPreviewError}
              onDismiss={() => setUnusedPreviewError("")}
            />
          )}
          <DialogFooter className="tag-manager__footer">
            <Button
              busy={unusedPreviewLoading}
              disabled={unusedPreviewLoading}
              onClick={() => void previewUnusedTags()}
              type="button"
              variant="danger"
            >
              {unusedPreviewLoading ? "Checking unused tags…" : "Delete unused tags"}
            </Button>
            <DialogClose asChild>
              <Button disabled={tagSaving || tagDeleting} type="button" variant="quiet">Done</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {pendingDeleteTag && (
        <ConfirmationDialog
          busy={tagDeleting}
          confirmLabel={tagDeleting ? "Deleting…" : "Delete tag"}
          description={`Delete #${pendingDeleteTag.name.toLowerCase()}? It is currently assigned to ${pendingDeleteTag.gameCount ?? 0} ${pendingDeleteTag.gameCount === 1 ? "game" : "games"}. Deleting it also removes the tag from any other records where it is used.`}
          destructive
          error={tagError}
          onCancel={() => {
            if (!tagDeleting) {
              setPendingDeleteTag(null);
              setTagError("");
            }
          }}
          onConfirm={() => void deleteTag()}
          onDismissError={() => setTagError("")}
          title="Delete this tag?"
        />
      )}
      {unusedDeleteOpen && (
        <ConfirmationDialog
          busy={unusedDeleting}
          confirmLabel={unusedDeleting ? "Deleting…" : "Delete unused tags"}
          description={(
            <div className="tag-manager__unused-preview">
              <p>
                {unusedPreview?.count ?? 0} {unusedPreview?.count === 1 ? "tag has" : "tags have"} no game associations and will be deleted. Tags still linked to archived games are kept.
              </p>
              {unusedPreview && unusedPreview.count > 0 && (
                <details>
                  <summary>Show the {unusedPreview.count} tags</summary>
                  <ul>
                    {unusedPreview.tags.map((tag) => <li key={tag.id}>#{tag.name.toLowerCase()}</li>)}
                  </ul>
                </details>
              )}
              <p>They will also be removed from wiki entries, wishlist items, and ambience sets.</p>
            </div>
          )}
          destructive
          error={unusedDeleteError}
          onCancel={() => {
            if (!unusedDeleting) {
              setUnusedDeleteOpen(false);
              setUnusedDeleteError("");
            }
          }}
          onConfirm={() => void deleteUnusedTags()}
          onDismissError={() => setUnusedDeleteError("")}
          title="Delete all unused tags?"
        />
      )}
    </>
  );
}
