import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { FormEvent, MouseEvent } from "react";
import { ArrowRight, AudioWaveform, Eye, EyeOff } from "lucide-react";
import study from "../assets/account-study.webp";
import entrance from "../assets/account-entrance.webp";
import { ApiError, signIn, type Language, type Profile } from "../lib/companion";
import type { AccountMode } from "../lib/navigation";
import "./account.css";

type Props = {
  mode: AccountMode;
  language: Language;
  alternate: string;
  notice: string;
  status: "checking" | "unavailable" | "ready";
  onSwitch: (event: MouseEvent<HTMLAnchorElement>, target: string) => void;
  onRetry: () => void;
  onSignOut: () => void;
  onAccess: (token: string, user: Profile) => void;
};

export function AccountPage({ mode, language, alternate, notice, status, onSwitch, onRetry, onSignOut, onAccess }: Props) {
  const creating = mode === "signUp";
  const [practice, setPractice] = useState(language);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const alert = useRef<HTMLParagraphElement>(null);
  const submission = useRef<AbortController | null>(null);

  useLayoutEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  useLayoutEffect(() => { if (error) alert.current?.focus(); }, [error]);
  useEffect(() => () => submission.current?.abort(), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submission.current) return;
    const fields = new FormData(event.currentTarget);
    const controller = new AbortController();
    submission.current = controller;
    setBusy(true);
    setError("");
    try {
      const session = await signIn(String(fields.get("email")), String(fields.get("password")), creating ? {
        displayName: String(fields.get("name")).trim(),
        currentLanguage: practice,
      } : undefined, controller.signal);
      if (!controller.signal.aborted) onAccess(session.token, session.user);
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof ApiError ? cause.message : "Could not reach SWARA. Try again.");
    } finally {
      submission.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  const title = status === "checking" ? "Opening SWARA" : status === "unavailable" ? "Couldn’t load your account"
    : creating ? "Come say hello" : "The light’s still on";

  return (
    <main className="account-page swara-paper app-shell" data-account-mode={mode} data-guide={creating ? practice : language}>
      <div className="account-art" aria-hidden="true"><img src={creating ? entrance : study} alt="" fetchPriority="high" /></div>
      <div className="account-panel">
        <div className="account-inner">
          <div className="account-brand"><AudioWaveform size={21} aria-hidden="true" /> SWARA</div>
          <h1 ref={heading} tabIndex={-1}>{title}</h1>
          {status === "checking" ? <p className="account-intro" role="status">Checking your session…</p>
            : status === "unavailable" ? <>
              <p className="account-intro">Try reconnecting, or sign in with another account.</p>
              <div className="account-recovery">
                <button className="swara-action account-submit" type="button" onClick={onRetry}>Try again <ArrowRight size={18} aria-hidden="true" /></button>
                <button className="account-link" type="button" onClick={onSignOut}>Use another account</button>
              </div>
            </> : <>
              <p className="account-intro">{creating ? "Choose Spanish or Japanese to get started." : "Sign in to pick up where you left off."}</p>
              {notice && <p className="account-message" role="status">{notice}</p>}
              <form onSubmit={submit} aria-busy={busy}>
                <fieldset className="account-fields" disabled={busy}>
                  {creating && <label htmlFor="account-name">Display name
                    <input id="account-name" name="name" autoComplete="name" required minLength={2} maxLength={100} placeholder="Your name" />
                  </label>}
                  <label htmlFor="account-email">Email address
                    <input id="account-email" name="email" type="email" autoComplete="username" required placeholder="you@example.com" />
                  </label>
                  <div className="account-field">
                    <div className="account-field-heading">
                      <label htmlFor="account-password">Password</label>
                      {creating && <p id="account-password-help" className="account-hint">At least 6 characters.</p>}
                    </div>
                    <div className="account-password">
                      <input id="account-password" name="password" type={showPassword ? "text" : "password"}
                        autoComplete={creating ? "new-password" : "current-password"} required minLength={creating ? 6 : undefined}
                        aria-describedby={creating ? "account-password-help" : undefined} />
                      <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
                      </button>
                    </div>
                  </div>
                  {creating && <fieldset className="account-languages">
                    <legend>Practice language</legend>
                    {(["spanish", "japanese"] as const).map(value => <label key={value}>
                      <input type="radio" name="language" value={value} checked={practice === value} onChange={() => setPractice(value)} />
                      {value === "spanish" ? "Spanish" : "Japanese"}
                    </label>)}
                  </fieldset>}
                </fieldset>
                {error && <p ref={alert} tabIndex={-1} className="account-message account-error" role="alert">{error}</p>}
                <button type="submit" className="swara-action account-submit" disabled={busy}>
                  {busy ? (creating ? "Creating your account…" : "Signing in…") : (creating ? "Create account" : "Sign in")}
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </form>
              <p className="account-alternate">
                {creating ? "Already have an account?" : "New to SWARA?"}{" "}
                <a className="account-link" href={busy ? undefined : alternate} aria-disabled={busy || undefined}
                  onClick={event => { if (!busy) onSwitch(event, alternate); }}>
                  {creating ? "Sign in" : "Create an account"}
                </a>
              </p>
            </>}
        </div>
      </div>
    </main>
  );
}
