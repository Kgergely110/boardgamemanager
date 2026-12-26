import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Button, Eyebrow, FeedbackMessage, Input, Select, Textarea } from "../components/ui";
import { LibraryNavigation, LibraryRail, LibraryTopbar } from "../components/LibraryChrome";
import { PulsingGridLoader } from "../components/PulsingGridLoader";
import { LibraryIcon } from "../components/LibraryIcon";
import { api, getErrorMessage } from "../lib/api";
import { getActiveLoans } from "../lib/loans";
import { Game, GameLoan, LoanDirection, Player } from "../types";

type LoanStatus = "ACTIVE" | "RETURNED" | "ALL";
type LoanDirectionFilter = "ALL" | LoanDirection;

interface LoanPageResponse {
  data: GameLoan[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

interface LoanDraft {
  direction: LoanDirection;
  gameId: string;
  title: string;
  counterparty: string;
  dueAt: string;
  notes: string;
}

const emptyDraft = (): LoanDraft => ({
  direction: "BORROWED",
  gameId: "",
  title: "",
  counterparty: "",
  dueAt: "",
  notes: "",
});

function dateOnly(value: string | null): string {
  return value ? new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "";
}

function apiDate(value: string): string | null {
  return value ? new Date(`${value}T23:59:59`).toISOString() : null;
}

function dateInputValue(value: string): string {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function isOverdue(loan: GameLoan): boolean {
  if (loan.returnedAt || !loan.dueAt) return false;
  const due = new Date(loan.dueAt);
  const today = new Date();
  due.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  return due < today;
}

export function Loans({ player, onLogout }: { player: Player; onLogout: () => void }) {
  const [searchParams] = useSearchParams();
  const [loans, setLoans] = useState<GameLoan[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [activeLentGameIds, setActiveLentGameIds] = useState<string[]>([]);
  const [status, setStatus] = useState<LoanStatus>("ACTIVE");
  const [direction, setDirection] = useState<LoanDirectionFilter>(() => {
    const requestedDirection = searchParams.get("direction");
    if (requestedDirection === "LENT" || requestedDirection === "BORROWED") return requestedDirection;
    return searchParams.has("lendGame") ? "LENT" : "ALL";
  });
  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const [page, setPage] = useState(1);
  const [pageData, setPageData] = useState<LoanPageResponse["pagination"] | null>(null);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [gameLoadError, setGameLoadError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingLoan, setEditingLoan] = useState<GameLoan | null>(null);
  const [draft, setDraft] = useState<LoanDraft>(emptyDraft);
  const [saving, setSaving] = useState(false);
  const [busyLoanId, setBusyLoanId] = useState("");
  const [pendingDelete, setPendingDelete] = useState<GameLoan | null>(null);
  const [deleting, setDeleting] = useState(false);
  const handledLendGame = useRef(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    setGameLoadError("");
    const params = new URLSearchParams({ status, page: String(page), pageSize: "50" });
    if (direction !== "ALL") params.set("direction", direction);
    if (query.trim()) params.set("q", query.trim());
    Promise.allSettled([
      api.get<LoanPageResponse>(`/loans?${params.toString()}`),
      api.get<{ data: Game[] }>("/games"),
      getActiveLoans("LENT"),
    ])
      .then(([loanResult, gameResult, lentResult]) => {
        if (!active) return;
        if (loanResult.status === "fulfilled") {
          setLoans(loanResult.value.data.data);
          setPageData(loanResult.value.data.pagination);
        } else {
          setLoadError(getErrorMessage(loanResult.reason));
        }
        if (gameResult.status === "fulfilled") setGames(gameResult.value.data.data);
        else setGameLoadError(getErrorMessage(gameResult.reason));
        if (lentResult.status === "fulfilled") {
          setActiveLentGameIds(lentResult.value.flatMap((loan) => loan.gameId ? [loan.gameId] : []));
        } else {
          setGameLoadError(getErrorMessage(lentResult.reason));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [direction, page, query, revision, status]);

  useEffect(() => {
    const gameId = searchParams.get("lendGame");
    if (!gameId || handledLendGame.current) return;
    handledLendGame.current = true;
    setDirection("LENT");
    setDraft({ ...emptyDraft(), direction: "LENT", gameId });
    setEditorOpen(true);
  }, [searchParams]);

  const availableGames = useMemo(
    () => games.filter((game) => !activeLentGameIds.includes(game.id)),
    [activeLentGameIds, games],
  );
  const overdueCount = loans.filter(isOverdue).length;

  function openCreate() {
    setEditingLoan(null);
    setDraft(emptyDraft());
    setError("");
    setNotice("");
    setEditorOpen(true);
  }

  function openEdit(loan: GameLoan) {
    setEditingLoan(loan);
    setDraft({
      direction: loan.direction,
      gameId: loan.gameId ?? "",
      title: loan.direction === "BORROWED" ? loan.title : "",
      counterparty: loan.counterparty,
      dueAt: loan.dueAt ? dateInputValue(loan.dueAt) : "",
      notes: loan.notes ?? "",
    });
    setError("");
    setNotice("");
    setEditorOpen(true);
  }

  async function saveLoan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const body = editingLoan
      ? {
          ...(editingLoan.direction === "BORROWED" ? { title: draft.title.trim() } : {}),
          counterparty: draft.counterparty.trim(),
          dueAt: apiDate(draft.dueAt),
          notes: draft.notes.trim() || null,
        }
      : {
          direction: draft.direction,
          ...(draft.direction === "LENT" ? { gameId: draft.gameId } : { title: draft.title.trim() }),
          counterparty: draft.counterparty.trim(),
          dueAt: apiDate(draft.dueAt),
          notes: draft.notes.trim() || null,
        };
    try {
      if (editingLoan) {
        await api.patch(`/loans/${editingLoan.id}`, body);
        setNotice("Loan updated.");
      } else {
        await api.post("/loans", body);
        setNotice("Loan recorded.");
      }
      setEditorOpen(false);
      setEditingLoan(null);
      setRevision((value) => value + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function updateReturnStatus(loan: GameLoan) {
    setBusyLoanId(loan.id);
    setError("");
    setNotice("");
    try {
      await api.patch(`/loans/${loan.id}`, {
        returnedAt: loan.returnedAt ? null : new Date().toISOString(),
      });
      setNotice(loan.returnedAt ? "Loan reopened." : "Game marked as returned.");
      setRevision((value) => value + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusyLoanId("");
    }
  }

  async function deleteLoan() {
    if (!pendingDelete) return;
    setDeleting(true);
    setError("");
    try {
      await api.delete(`/loans/${pendingDelete.id}`);
      setNotice("Loan record deleted.");
      setPendingDelete(null);
      setRevision((value) => value + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="library-shell loans-shell">
      <LibraryRail player={player} onLogout={onLogout}>
        <LibraryNavigation activePage="loans" />
      </LibraryRail>
      <main className="library-main loans-main">
        <LibraryTopbar section="Game night" page="Loans" />
        <section className="loans-heading">
          <div>
            <Eyebrow>OUT ON AN ADVENTURE</Eyebrow>
            <h1>Game loans</h1>
            <p>Keep track of games lent out and games borrowed from others.</p>
          </div>
          <Button className="button button--primary" onClick={openCreate} type="button">
            ＋ Record a loan
          </Button>
        </section>

        {notice && <FeedbackMessage className="loans-feedback" message={notice} onDismiss={() => setNotice("")} tone="success" />}
        {error && <FeedbackMessage className="loans-feedback" message={error} onDismiss={() => setError("")} />}
        {gameLoadError && (
          <FeedbackMessage
            className="loans-feedback"
            message={`Collection game choices are unavailable. ${gameLoadError}`}
            onDismiss={() => setGameLoadError("")}
            onRetry={() => setRevision((value) => value + 1)}
          />
        )}

        {editorOpen && (
          <section aria-labelledby="loan-editor-title" className="loan-editor">
            <header className="loan-editor__heading">
              <div>
                <Eyebrow>THE LOAN LEDGER</Eyebrow>
                <h2 id="loan-editor-title">{editingLoan ? "Edit loan" : "Record a loan"}</h2>
              </div>
              <Button aria-label="Close loan editor" className="button button--quiet" onClick={() => setEditorOpen(false)} type="button">Close</Button>
            </header>
            <form onSubmit={(event) => void saveLoan(event)}>
              {!editingLoan && (
                <label>
                  Loan direction *
                  <Select
                    onChange={(event) => setDraft((current) => ({ ...current, direction: event.target.value as LoanDirection, gameId: "", title: "" }))}
                    value={draft.direction}
                  >
                    <option value="BORROWED">Borrowed from someone</option>
                    <option value="LENT">Lent from my collection</option>
                  </Select>
                </label>
              )}
              {draft.direction === "LENT" ? (
                <label>
                  Game in my collection *
                  <Select
                    required
                    value={draft.gameId}
                    onChange={(event) => setDraft((current) => ({ ...current, gameId: event.target.value }))}
                  >
                    <option value="">Choose a game</option>
                    {editingLoan?.game && !availableGames.some((game) => game.id === editingLoan.gameId) && (
                      <option value={editingLoan.game.id}>{editingLoan.game.name}</option>
                    )}
                    {availableGames.map((game) => <option key={game.id} value={game.id}>{game.name}</option>)}
                  </Select>
                </label>
              ) : (
                <label>
                  Borrowed game title *
                  <input maxLength={120} required value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} />
                </label>
              )}
              <label>
                {draft.direction === "LENT" ? "Lent to" : "Borrowed from"} *
                <input autoComplete="name" maxLength={100} required value={draft.counterparty} onChange={(event) => setDraft((current) => ({ ...current, counterparty: event.target.value }))} />
              </label>
              <label>
                Expected return date
                <input type="date" value={draft.dueAt} onChange={(event) => setDraft((current) => ({ ...current, dueAt: event.target.value }))} />
              </label>
              <label className="loan-editor__notes">
                Note
                <Textarea className="min-h-[78px] text-sm leading-relaxed" maxLength={2000} rows={3} value={draft.notes} onChange={(event) => setDraft((current) => ({ ...current, notes: event.target.value }))} />
              </label>
              {error && <FeedbackMessage message={error} onDismiss={() => setError("")} />}
              <div className="loan-editor__actions">
                <Button className="button button--quiet" disabled={saving} onClick={() => setEditorOpen(false)} type="button">Cancel</Button>
                <Button busy={saving} className="button button--primary" disabled={saving} type="submit">{saving ? "Saving…" : editingLoan ? "Save changes" : "Record loan"}</Button>
              </div>
            </form>
          </section>
        )}

        <section aria-label="Filter game loans" className="loans-tools">
          <div aria-label="Loan status" className="loans-status-tabs" role="group">
            {([
              ["ACTIVE", "Current loans"],
              ["RETURNED", "Returned"],
              ["ALL", "All loans"],
            ] as const).map(([value, label]) => (
              <Button aria-pressed={status === value} className={status === value ? "is-selected" : ""} key={value} onClick={() => { setStatus(value); setPage(1); }} type="button">
                {label}
              </Button>
            ))}
          </div>
          <form className="loans-search" onSubmit={(event) => { event.preventDefault(); setPage(1); setRevision((value) => value + 1); }}>
            <label>
              <span className="sr-only">Search loans</span>
              <Input aria-label="Search loans" maxLength={120} placeholder="Search game or person…" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} />
            </label>
            <label>
              <span className="sr-only">Loan direction</span>
              <Select aria-label="Loan direction" value={direction} onChange={(event) => { setDirection(event.target.value as LoanDirectionFilter); setPage(1); }}>
                <option value="ALL">Both directions</option>
                <option value="BORROWED">Borrowed from others</option>
                <option value="LENT">Lent from my collection</option>
              </Select>
            </label>
            <Button className="button button--quiet" type="submit">Search</Button>
          </form>
          {status === "ACTIVE" && overdueCount > 0 && (
            <p className="loans-overdue-summary" role="status">{overdueCount} {overdueCount === 1 ? "loan is" : "loans are"} past the expected return date.</p>
          )}
        </section>

        {loadError ? (
          <section className="loans-empty">
            <FeedbackMessage message={loadError} onDismiss={() => setLoadError("")} onRetry={() => setRevision((value) => value + 1)} />
          </section>
        ) : loading ? (
          <div className="loans-empty"><PulsingGridLoader label="Opening the loan ledger…" size="lg" /></div>
        ) : loans.length ? (
          <section aria-label="Game loans" className="loan-list" aria-live="polite">
            {loans.map((loan) => {
              const overdue = isOverdue(loan);
              return (
                <article className={`loan-card${overdue ? " loan-card--overdue" : ""}`} key={loan.id}>
                  <div className="loan-card__main">
                    <div className="loan-card__identity">
                      <LibraryIcon name="loans" />
                      <div>
                        <Eyebrow>{loan.direction === "BORROWED" ? `BORROWED FROM ${loan.counterparty}` : `LENT TO ${loan.counterparty}`}</Eyebrow>
                        <h2>{loan.title}</h2>
                      </div>
                    </div>
                    <p className="loan-card__dates">
                      {loan.direction === "BORROWED" ? "Borrowed" : "Lent"} {dateOnly(loan.loanedAt)}
                      {loan.dueAt ? ` · Due ${dateOnly(loan.dueAt)}` : ""}
                      {loan.returnedAt ? ` · Returned ${dateOnly(loan.returnedAt)}` : ""}
                    </p>
                    {overdue && <p className="loan-card__overdue">Overdue · expected back {dateOnly(loan.dueAt)}</p>}
                    {loan.notes && <p className="loan-card__notes">{loan.notes}</p>}
                  </div>
                  <div className="loan-card__actions">
                    <span
                      aria-label={`Loan status: ${loan.returnedAt ? "returned" : loan.direction === "LENT" ? "out on loan" : "borrowed"}`}
                      className={`loan-card__status${loan.returnedAt ? " is-returned" : loan.direction === "LENT" ? " is-lent" : ""}`}
                    >
                      <span aria-hidden="true" className="loan-card__status-mark" />
                      {loan.returnedAt ? "Returned" : loan.direction === "LENT" ? "Out on loan" : "Borrowed"}
                    </span>
                    <Button className="button button--quiet" disabled={busyLoanId === loan.id} onClick={() => openEdit(loan)} type="button">Edit</Button>
                    <Button busy={busyLoanId === loan.id} className="button button--quiet" disabled={busyLoanId === loan.id} onClick={() => void updateReturnStatus(loan)} type="button">
                      {busyLoanId === loan.id ? "Saving…" : loan.returnedAt ? "Reopen loan" : "Mark returned"}
                    </Button>
                    {pendingDelete?.id === loan.id ? (
                      <div className="loan-card__confirm">
                        <span>Delete this loan record?</span>
                        <Button className="button button--quiet" disabled={deleting} onClick={() => setPendingDelete(null)} type="button">Keep record</Button>
                        <Button busy={deleting} className="button button--danger" disabled={deleting} onClick={() => void deleteLoan()} type="button">{deleting ? "Deleting…" : "Delete"}</Button>
                      </div>
                    ) : (
                      <Button className="button button--quiet loan-card__delete" onClick={() => setPendingDelete(loan)} type="button">Delete</Button>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        ) : (
          <section className="loans-empty">
            <LibraryIcon name="loans" className="loans-empty__icon" />
            <h2>{status === "RETURNED" ? "No returned loans yet" : "No loans to show"}</h2>
            <p>{status === "ACTIVE" ? "Record a game you lent out or borrowed to keep its whereabouts close at hand." : "Try another filter or record a loan to start your ledger."}</p>
            {status === "ACTIVE" && <Button className="button button--quiet" onClick={openCreate} type="button">Record a loan</Button>}
          </section>
        )}

        {pageData && pageData.totalPages > 1 && (
          <nav aria-label="Loan pages" className="loans-pagination">
            <Button className="button button--quiet" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)} type="button">← Previous</Button>
            <span>Page {page} of {pageData.totalPages} · {pageData.total} loans</span>
            <Button className="button button--quiet" disabled={page >= pageData.totalPages || loading} onClick={() => setPage((value) => value + 1)} type="button">Next →</Button>
          </nav>
        )}
        <footer className="library-footer"><span>Every game finds its way home</span></footer>
      </main>
    </div>
  );
}
