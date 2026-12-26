import { Eye, EyeOff, KeyRound, UserRound } from "lucide-react";
import { Button, Eyebrow, FeedbackMessage, Input } from "./ui";
import { ApiActivityIndicator } from "./ApiActivityIndicator";
import { type FormEvent, useState } from "react";
import { LibraryMark } from "./LibraryIcon";
import { api, getErrorMessage } from "../lib/api";
import { AuthResponse } from "../types";

interface AuthPanelProps {
  setupRequired: boolean;
  onAuthenticated: (result: AuthResponse) => void | Promise<void>;
}

type AuthField = "fullName" | "username" | "password";
type AuthFieldErrors = Partial<Record<AuthField, string>>;

function getFieldError(field: AuthField, value: string): string {
  if (!value.trim()) {
    return field === "fullName" ? "Enter your name." : `Enter your ${field === "username" ? "username" : "password"}.`;
  }
  if (field === "username" && value.length < 3) return "Username must be at least 3 characters.";
  if (field === "username" && !/^[a-zA-Z0-9._-]+$/.test(value)) {
    return "Use only letters, numbers, dots, underscores, and hyphens.";
  }
  if (field === "password" && value.length < 8) return "Password must be at least 8 characters.";
  return "";
}

export function AuthPanel({ setupRequired, onAuthenticated }: AuthPanelProps) {
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const nextFieldErrors: AuthFieldErrors = {};
    if (setupRequired) {
      const fullNameError = getFieldError("fullName", fullName);
      if (fullNameError) nextFieldErrors.fullName = fullNameError;
    }
    const usernameError = getFieldError("username", username);
    if (usernameError) nextFieldErrors.username = usernameError;
    const passwordError = getFieldError("password", password);
    if (passwordError) nextFieldErrors.password = passwordError;
    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length) return;

    setSubmitting(true);
    try {
      const { data } = await api.post<AuthResponse>(
        setupRequired ? "/auth/setup" : "/auth/login",
        setupRequired ? { fullName, username, password } : { username, password },
      );
      await onAuthenticated(data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="entry-page">
      <ApiActivityIndicator />
      <div className="entry-art" aria-hidden="true">
        <LibraryMark className="entry-art__seal" />
        <div className="entry-art__shelf entry-art__shelf--one">
          <i /><i /><i /><i /><i /><i />
        </div>
        <div className="entry-art__shelf entry-art__shelf--two">
          <i /><i /><i /><i /><i />
        </div>
        <div className="entry-art__shelf entry-art__shelf--three">
          <i /><i /><i /><i /><i /><i /><i />
        </div>
        <p>Every game has a place.<br />Every night, a story.</p>
      </div>

      <section className="entry-card">
        <header className="entry-card__heading">
          <div aria-hidden="true" className="entry-card__icon"><UserRound /></div>
          <div>
            <Eyebrow>Board game manager</Eyebrow>
            <h1>{setupRequired ? "Create your account" : "Welcome back"}</h1>
          </div>
        </header>
        <p className="entry-copy">
          {setupRequired
            ? "Set up the first account to start organizing your collection."
            : "Access your games, notes, and play history."}
        </p>

        <form className="entry-form" noValidate onSubmit={handleSubmit}>
          {setupRequired && (
            <div className="entry-field">
              <label htmlFor="auth-full-name">Name</label>
              <Input
                autoComplete="name"
                aria-describedby={fieldErrors.fullName ? "auth-full-name-error" : undefined}
                aria-invalid={Boolean(fieldErrors.fullName)}
                id="auth-full-name"
                maxLength={80}
                onBlur={(event) => {
                  const value = event.currentTarget.value;
                  setFieldErrors((current) => ({
                    ...current,
                    fullName: getFieldError("fullName", value),
                  }));
                }}
                onChange={(event) => {
                  setFullName(event.target.value);
                  setError("");
                }}
                required
                value={fullName}
              />
              {fieldErrors.fullName && <span className="entry-field-error" id="auth-full-name-error">{fieldErrors.fullName}</span>}
            </div>
          )}
          <div className="entry-field">
            <label htmlFor="auth-username">Username</label>
            <div className="entry-input-wrap">
              <UserRound aria-hidden="true" className="entry-input-icon" />
              <Input
                autoComplete="username"
                aria-describedby={fieldErrors.username ? "auth-username-error" : undefined}
                aria-invalid={Boolean(fieldErrors.username)}
                id="auth-username"
                maxLength={32}
                minLength={3}
                onBlur={(event) => {
                  const value = event.currentTarget.value;
                  setFieldErrors((current) => ({
                    ...current,
                    username: getFieldError("username", value),
                  }));
                }}
                onChange={(event) => {
                  setUsername(event.target.value);
                  setError("");
                }}
                pattern="(?:[a-zA-Z0-9._]|-)+"
                required
                value={username}
              />
            </div>
            {fieldErrors.username && <span className="entry-field-error" id="auth-username-error">{fieldErrors.username}</span>}
          </div>
          <div className="entry-field">
            <label htmlFor="auth-password">Password</label>
            <div className="entry-input-wrap">
              <KeyRound aria-hidden="true" className="entry-input-icon" />
              <Input
                autoComplete={setupRequired ? "new-password" : "current-password"}
                aria-describedby={fieldErrors.password ? "auth-password-error" : setupRequired ? "auth-password-hint" : undefined}
                aria-invalid={Boolean(fieldErrors.password)}
                id="auth-password"
                maxLength={128}
                minLength={8}
                onBlur={(event) => {
                  const value = event.currentTarget.value;
                  setFieldErrors((current) => ({
                    ...current,
                    password: getFieldError("password", value),
                  }));
                }}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError("");
                }}
                required
                type={showPassword ? "text" : "password"}
                value={password}
              />
              <button
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="entry-password-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                type="button"
              >
                {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
              </button>
            </div>
            {fieldErrors.password
              ? <span className="entry-field-error" id="auth-password-error">{fieldErrors.password}</span>
              : setupRequired && <span className="entry-field-hint" id="auth-password-hint">At least 8 characters.</span>}
          </div>
          {error && (
            <FeedbackMessage className="form-error" message={error} onDismiss={() => setError("")} />
          )}
          <Button busy={submitting} className="mt-1 w-full" disabled={submitting} size="lg" variant="primary">
            {submitting
              ? setupRequired ? "Creating account…" : "Signing in…"
              : setupRequired ? "Create account" : "Sign in"}
          </Button>
        </form>
      </section>
    </main>
  );
}
