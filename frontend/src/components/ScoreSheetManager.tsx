import { FormEvent, useEffect, useState } from "react";
import { Button, ConfirmationDialog, Eyebrow, FeedbackMessage } from "./ui";
import { PulsingGridLoader } from "./PulsingGridLoader";
import { api, getErrorMessage } from "../lib/api";
import { createLocalId } from "../lib/localId";
import { ScoreSheet, ScoreSheetColumn } from "../types";

interface ScoreColumnDraft {
  key: string;
  name: string;
  emoji: string;
  weight: string;
}

interface ScoreSheetDraft {
  columns: ScoreColumnDraft[];
  bonusLabel: string;
}

function toDraft(sheet: ScoreSheet | null): ScoreSheetDraft {
  return {
    columns: sheet?.columns.map((column) => ({
      key: column.id,
      name: column.name,
      emoji: column.emoji ?? "",
      weight: String(column.weight),
    })) ?? [{ key: createLocalId(), name: "Points", emoji: "", weight: "1" }],
    bonusLabel: sheet?.bonusLabel ?? "",
  };
}

export function ScoreSheetManager({ gameId }: { gameId: string }) {
  const [scoreSheet, setScoreSheet] = useState<ScoreSheet | null>(null);
  const [draft, setDraft] = useState<ScoreSheetDraft>(() => toDraft(null));
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api.get<{ data: ScoreSheet | null }>(`/games/${gameId}/score-sheet`)
      .then(({ data }) => {
        if (!active) return;
        setScoreSheet(data.data);
        setDraft(toDraft(data.data));
      })
      .catch((requestError: unknown) => {
        if (active) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [gameId]);

  function startEditing() {
    setDraft(toDraft(scoreSheet));
    setError("");
    setNotice("");
    setEditing(true);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data } = await api.put<{ data: ScoreSheet }>(`/games/${gameId}/score-sheet`, {
        columns: draft.columns.map((column) => ({
          name: column.name.trim(),
          emoji: column.emoji.trim() || null,
          weight: Number(column.weight),
        })),
        bonusLabel: draft.bonusLabel.trim() || null,
      });
      setScoreSheet(data.data);
      setDraft(toDraft(data.data));
      setEditing(false);
      setNotice("Score sheet saved.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError("");
    try {
      await api.delete(`/games/${gameId}/score-sheet`);
      setScoreSheet(null);
      setDraft(toDraft(null));
      setConfirmDelete(false);
      setEditing(false);
      setNotice("Score sheet removed. Existing play logs keep their saved breakdowns.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  function updateColumn(key: string, changes: Partial<ScoreColumnDraft>) {
    setDraft((current) => ({
      ...current,
      columns: current.columns.map((column) =>
        column.key === key ? { ...column, ...changes } : column,
      ),
    }));
  }

  function moveColumn(index: number, direction: -1 | 1) {
    setDraft((current) => {
      const destination = index + direction;
      if (destination < 0 || destination >= current.columns.length) return current;
      const columns = [...current.columns];
      [columns[index], columns[destination]] = [columns[destination]!, columns[index]!];
      return { ...current, columns };
    });
  }

  return (
    <>
      <section aria-labelledby="score-sheet-title" className="dossier-section game-score-sheet" id="scoring">
        <div className="dossier-section__heading">
          <div>
            <Eyebrow>POINTS AT YOUR TABLE</Eyebrow>
            <h2 id="score-sheet-title">Score sheet</h2>
          </div>
          {scoreSheet && !editing && (
            <div className="game-score-sheet__actions">
              <Button className="button button--quiet" onClick={startEditing} type="button">Edit score sheet</Button>
              <Button className="button button--quiet game-score-sheet__remove" onClick={() => setConfirmDelete(true)} type="button">Remove</Button>
            </div>
          )}
        </div>

        {loading ? (
          <PulsingGridLoader className="game-score-sheet__empty" label="Checking the scorebook…" size="sm" />
        ) : editing ? (
          <form className="game-score-sheet__editor" onSubmit={(event) => void save(event)}>
            <p>Each total is the sum of category points multiplied by their weights, plus the optional personal bonus.</p>
            <div className="game-score-sheet__columns">
              {draft.columns.map((column, index) => (
                <fieldset className="game-score-sheet__column" key={column.key}>
                  <legend>Category {index + 1}</legend>
                  <label>
                    <span className="field-label">Name</span>
                    <input maxLength={40} onChange={(event) => updateColumn(column.key, { name: event.target.value })} required value={column.name} />
                  </label>
                  <label>
                    <span className="field-label">Emoji</span>
                    <input aria-label={`Emoji for category ${index + 1}`} maxLength={12} onChange={(event) => updateColumn(column.key, { emoji: event.target.value })} placeholder="Optional" value={column.emoji} />
                  </label>
                  <label>
                    <span className="field-label">Weight</span>
                    <input max={100} min={0} onChange={(event) => updateColumn(column.key, { weight: event.target.value })} required type="number" value={column.weight} />
                  </label>
                  <div className="game-score-sheet__column-actions">
                    <Button aria-label={`Move category ${index + 1} up`} className="button button--quiet" disabled={index === 0 || busy} onClick={() => moveColumn(index, -1)} type="button">↑</Button>
                    <Button aria-label={`Move category ${index + 1} down`} className="button button--quiet" disabled={index === draft.columns.length - 1 || busy} onClick={() => moveColumn(index, 1)} type="button">↓</Button>
                    <Button aria-label={`Remove category ${index + 1}`} className="button button--quiet game-score-sheet__remove" disabled={draft.columns.length === 1 || busy} onClick={() => setDraft((current) => ({ ...current, columns: current.columns.filter((item) => item.key !== column.key) }))} type="button">Remove</Button>
                  </div>
                </fieldset>
              ))}
            </div>
            <Button className="button button--quiet" disabled={draft.columns.length >= 12 || busy} onClick={() => setDraft((current) => ({
              ...current,
              columns: [...current.columns, { key: createLocalId(), name: "", emoji: "", weight: "1" }],
            }))} type="button">＋ Add category</Button>
            <label className="game-score-sheet__bonus">
              <span className="field-label">Optional per-player bonus</span>
              <input maxLength={40} onChange={(event) => setDraft((current) => ({ ...current, bonusLabel: event.target.value }))} placeholder="e.g. Personal goal" value={draft.bonusLabel} />
              <small>Leave blank if this game has no individual bonus points.</small>
            </label>
            {error && <FeedbackMessage className="notice notice--error" message={error} onDismiss={() => setError("")} />}
            <div className="game-score-sheet__form-actions">
              <Button className="button button--quiet" disabled={busy} onClick={() => { setEditing(false); setDraft(toDraft(scoreSheet)); setError(""); }} type="button">Cancel</Button>
              <Button busy={busy} className="button button--primary" disabled={busy} type="submit">{busy ? "Saving…" : "Save score sheet"}</Button>
            </div>
          </form>
        ) : scoreSheet ? (
          <div className="game-score-sheet__summary">
            <p>Final total is calculated as:</p>
            <div className="game-score-sheet__chips">
              {scoreSheet.columns.map((column: ScoreSheetColumn) => (
                <span key={column.id}>{column.emoji && <span aria-hidden="true">{column.emoji} </span>}{column.name} <small>× {column.weight}</small></span>
              ))}
              {scoreSheet.bonusLabel && <span>{scoreSheet.bonusLabel} <small>added once</small></span>}
            </div>
            <p className="game-score-sheet__formula">Add the weighted category values{scoreSheet.bonusLabel ? `, then add each player’s ${scoreSheet.bonusLabel.toLocaleLowerCase()}` : ""}.</p>
          </div>
        ) : (
          <div className="game-score-sheet__empty">
            <p>No score sheet yet. Add one to record category points and calculate totals automatically in play logs.</p>
            <Button className="button button--primary" onClick={startEditing} type="button">＋ Add score sheet</Button>
          </div>
        )}
        {notice && <FeedbackMessage className="notice" message={notice} onDismiss={() => setNotice("")} tone="success" />}
        {error && !editing && <FeedbackMessage className="notice notice--error" message={error} onDismiss={() => setError("")} />}
      </section>

      {confirmDelete && (
        <ConfirmationDialog
          busy={busy}
          confirmLabel="Remove score sheet"
          description="Remove this game's score sheet? Existing play logs will keep their saved score breakdowns."
          error={error}
          onCancel={() => { setConfirmDelete(false); setError(""); }}
          onConfirm={() => void remove()}
          onDismissError={() => setError("")}
          title="Remove score sheet?"
        />
      )}
    </>
  );
}
