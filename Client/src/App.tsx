import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { MouseEvent, PointerEvent } from "react";
import { flushSync } from "react-dom";
import { Dashboard } from "./components/Dashboard";
import { ApiError, changeLanguage, loadProfile } from "./lib/companion";
import type { Language, Profile } from "./lib/companion";
import { AccountPage } from "./components/AccountPage";
import { AppSidebar } from "./components/AppSidebar";
import { SidebarIcon } from "./components/SidebarIcon";
import { CompanionSelect } from "./components/CompanionSelect";
import { WorkspaceHeader } from "./components/WorkspaceHeader";
import { Button } from "./components/ui/button";
import { accountDestination, accountModeAt, accountPath, pageAt, pagePaths, readingArticleAt, readingPath, roomFor, type Page } from "./lib/navigation";
import { readingDiscussionPrompt, type ReadingArticle } from "./lib/reading";
import { appendToDraft } from "./lib/conversationDraft";
import "./index.css";
import "./shell.css";
import { LandingPage } from "./components/LandingPage";

const tokenKey = "swara.companion.token";
const languageKey = "swara.practice.language";
const workspaceTitles = { dashboard: "Dashboard", reading: "Reading Desk", notes: "Notebook" };
const Reading = lazy(() => import("./components/Reading"));
const Notes = lazy(() => import("./components/Notes"));
const CompanionRoom = lazy(() => import("./components/CompanionRoom"));

function readDraft(room: string) {
  try { return sessionStorage.getItem(`swara.companion.draft:${room}`) ?? ""; }
  catch { return ""; }
}

export function App() {
  const main = useRef<HTMLElement>(null);
  const touchControl = useRef<Element | null>(null);
  const [route, setRoute] = useState(() => location.pathname + location.search);
  const { pathname, search } = new URL(route, location.origin);
  const accountMode = accountModeAt(pathname);
  const destination = accountDestination(new URLSearchParams(search).get("next"));
  const [sidebarArrival, setSidebarArrival] = useState(false);
  const page = pageAt(pathname);
  const workspaceTitle = page === "dashboard" || page === "reading" || page === "notes" ? workspaceTitles[page] : null;
  const articleId = readingArticleAt(pathname);
  const previousPath = useRef(pathname);
  const [token, setToken] = useState(() => {
    try { return sessionStorage.getItem(tokenKey); }
    catch { return null; }
  });
  const [profile, setProfile] = useState<Profile | null>(null);
  const [guestLanguage, setGuestLanguage] = useState<Language>(() => {
    try { return localStorage.getItem(languageKey) === "japanese" ? "japanese" : "spanish"; }
    catch { return "spanish"; }
  });
  const [switching, setSwitching] = useState(false);
  const [accountNotice, setAccountNotice] = useState("");
  const [profileRetry, setProfileRetry] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const language = profile?.currentLanguage ?? guestLanguage;
  const activeLanguage = roomFor(page) ?? language;
  const restoring = !!token && !profile && !accountNotice;
  const landing = pathname === "/" && !token && !accountNotice;
  const accountUnavailable = !!token && !profile && !restoring;
  const recovery = pathname.startsWith("/companion/") ? "companion" : "dashboard";

  useEffect(() => {
    function readRoute() {
      setSidebarArrival(false);
      setRoute(location.pathname + location.search);
    }
    window.addEventListener("popstate", readRoute);
    return () => window.removeEventListener("popstate", readRoute);
  }, []);

  useLayoutEffect(() => {
    const title = landing ? "Practice Spanish and Japanese" : !profile || accountMode ? (accountMode === "signUp" ? "Create an account" : "Sign in")
      : page === "dashboard" ? "Dashboard" : page === "reading" ? "Reading Desk" : page === "notes" ? "Notebook"
      : page === "companion" ? "Choose your companion" : page === "not-found" ? "Page unavailable" : "Companion Room";
    document.title = `${title} · SWARA`;
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [accountMode, landing, page, pathname, profile]);

  useLayoutEffect(() => {
    if (profile && accountMode) window.history.replaceState(null, "", destination);
    else if (!token && !accountMode && !landing) {
      window.history.replaceState(null, "", accountPath("signIn", route + location.hash));
    } else return;
    setRoute(location.pathname + location.search);
  }, [accountMode, destination, landing, profile, route, token]);

  function navigate(next: Page, nextArticle?: string, fromSidebar = false) {
    const nextPath = next === "reading" && nextArticle ? readingPath(nextArticle) : pagePaths[next];
    if (nextPath === pathname) {
      if (next === "notes" && location.hash) location.hash = "";
      return;
    }
    window.history.pushState({ from: page }, "", nextPath);
    const nextLanguage = roomFor(next);
    const update = () => {
      setSidebarArrival(fromSidebar && next !== page);
      setRoute(nextPath);
    };
    if (page === "companion" && nextLanguage && document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.startViewTransition(() => flushSync(update));
    } else update();
  }

  function follow(event: MouseEvent<HTMLAnchorElement>, next: Page, nextArticle?: string, fromSidebar = false) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    event.preventDefault();
    navigate(next, nextArticle, fromSidebar);
    return true;
  }

  const signOut = useCallback(() => {
    try { sessionStorage.removeItem(tokenKey); } catch { /* Storage can be unavailable. */ }
    setToken(null);
    setProfile(null);
    setAccountNotice("");
  }, []);

  const expired = useCallback(() => {
    signOut();
    setAccountNotice("Your session expired. Sign in to continue.");
  }, [signOut]);

  const rememberLanguage = useCallback((next: Language) => {
    setGuestLanguage(next);
    try { localStorage.setItem(languageKey, next); } catch { /* The session keeps the preference. */ }
  }, []);

  useEffect(() => {
    if (!token || profile) return;
    const controller = new AbortController();
    loadProfile(token, controller.signal).then(({ user }) => {
      if (controller.signal.aborted) return;
      setProfile(user);
      rememberLanguage(user.currentLanguage);
    }).catch(error => {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && error.status === 401) expired();
      else setAccountNotice("Could not load your account.");
    });
    return () => controller.abort();
  }, [profile, token, expired, profileRetry, rememberLanguage]);

  async function chooseLanguage(next: Language, fromHeader = false) {
    if (next === language || switching || !token || !profile) return;
    const source = location.href;
    function leaveLanguageDetail() {
      if (!fromHeader || source !== location.href) return;
      if (page === "reading" && articleId) navigate("reading");
      if (page === "notes" && location.hash) history.replaceState(null, "", pathname + location.search);
    }
    setAccountNotice("");
    setSwitching(true);
    try {
      const { user } = await changeLanguage(token, next);
      leaveLanguageDetail();
      setProfile(user);
      rememberLanguage(user.currentLanguage);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) expired();
      else setAccountNotice("Could not switch languages. Choose a language to try again.");
    } finally {
      setSwitching(false);
    }
  }

  const owner = profile?.id ?? "guest";
  const room = `${owner}:${activeLanguage}`;
  const draftFor = (key: string) => drafts[key] ?? readDraft(key);
  const draft = draftFor(room);
  function updateDraft(key: string, text: string) {
    setDrafts(current => ({ ...current, [key]: text }));
    try {
      if (text) sessionStorage.setItem(`swara.companion.draft:${key}`, text);
      else sessionStorage.removeItem(`swara.companion.draft:${key}`);
      return true;
    } catch { return false; }
  }
  function setDraft(text: string) { return updateDraft(room, text); }

  function discussReading(article: ReadingArticle, addPrompt: boolean) {
    const target = article.language;
    if (target !== language) return false;
    const targetRoom = `${owner}:${target}`;
    if (addPrompt) {
      const current = draftFor(targetRoom);
      const prompt = readingDiscussionPrompt(article);
      if (!current.includes(prompt)) {
        const next = appendToDraft(current, prompt);
        if (next === null) return false;
        updateDraft(targetRoom, next);
      }
    }
    navigate(target);
    return true;
  }

  const header = workspaceTitle && !articleId && <WorkspaceHeader title={workspaceTitle} language={language} busy={switching}
    disabled={!!token && !profile} onLanguage={next => void chooseLanguage(next, true)} />;
  const notice = accountNotice && <p className="account-notice" role="status">{accountNotice} {token && !profile &&
    <button type="button" onClick={() => { setAccountNotice(""); setProfileRetry(count => count + 1); }}>Retry</button>}</p>;

  function endTouchPress(event: PointerEvent) {
    if (event.pointerType !== "touch" || !event.isPrimary) return;
    touchControl.current?.removeAttribute("data-touch-pressed");
    touchControl.current = null;
  }

  function startTouchPress(event: PointerEvent) {
    if (event.pointerType !== "touch" || !event.isPrimary || !(event.target instanceof Element)) return;
    endTouchPress(event);
    const control = event.target.closest("button, a, summary");
    if (!control || control.matches(':disabled, [aria-disabled="true"], [aria-busy="true"]')) return;
    // Touch browsers can delay :active until pointer release.
    control.setAttribute("data-touch-pressed", "");
    touchControl.current = control;
  }

  function acceptSession(next: string, user: Profile) {
    try { sessionStorage.setItem(tokenKey, next); } catch { /* Keep the session in memory. */ }
    for (const id of ["spanish", "japanese"] as const) {
      const guest = `guest:${id}`;
      const target = `${user.id}:${id}`;
      const text = draftFor(guest);
      if (!text.trim() || draftFor(target).trim()) continue;
      if (updateDraft(target, text)) updateDraft(guest, "");
    }
    setToken(next);
    setProfile(user);
    rememberLanguage(user.currentLanguage);
    setAccountNotice("");
  }

  if (landing) return <LandingPage />;
  if (!profile || accountMode) {
    const mode = accountMode ?? "signIn";
    return <AccountPage key={mode} mode={mode} language={roomFor(pageAt(destination.split(/[?#]/)[0]!)) ?? activeLanguage}
      alternate={accountPath(mode === "signIn" ? "signUp" : "signIn", destination)}
      notice={accountNotice}
      status={restoring || !!profile ? "checking" : accountUnavailable ? "unavailable" : "ready"}
      onAccess={acceptSession} onSignOut={signOut}
      onRetry={() => { setAccountNotice(""); setProfileRetry(count => count + 1); }}
      onSwitch={(event, target) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        window.history.pushState(null, "", target);
        setRoute(location.pathname + location.search);
      }} />;
  }

  return (
    <div className="app-shell" data-page={page} data-language={activeLanguage} data-workspace={!!workspaceTitle || undefined}
      data-reading-article={articleId ? true : undefined}
      onPointerDown={startTouchPress} onPointerUp={endTouchPress} onPointerCancel={endTouchPress} onLostPointerCapture={endTouchPress}>
      <a className="skip-link" href="#main" onClick={event => {
        event.preventDefault();
        main.current?.focus();
        main.current?.scrollIntoView();
      }}>Skip to main content</a>
      {page !== "spanish" && page !== "japanese" && <AppSidebar page={page} follow={(event, next) => follow(event, next, undefined, true)} account={
        <button type="button" className="rail-action" aria-label="Sign out" disabled={switching} onClick={signOut}>
          <SidebarIcon name="signOut" /><span className="rail-label" aria-hidden="true">Sign out</span>
        </button>
      } />}
      <main id="main" className={workspaceTitle ? "wrap workspace workspace-frame" : "wrap workspace"}
        ref={main} tabIndex={-1} data-sidebar-arrival={sidebarArrival || undefined} onAnimationEnd={event => {
          if (event.animationName === "sidebar-arrive" && event.target instanceof Element && event.target.parentElement === event.currentTarget) {
            setSidebarArrival(false);
          }
        }}>
        {header}{notice}
        {page === "dashboard" ? <Dashboard key={profile?.id ?? "guest"} token={profile ? token : null} language={language}
          displayName={profile?.displayName}
          restoring={restoring} accountUnavailable={accountUnavailable} hasDraft={!!draft.trim()} onSignIn={signOut} onExpired={expired}
          onRead={(event, id) => follow(event, "reading", id)}
          onPractice={prompt => {
            if (prompt && !draft.trim()) setDraft(prompt);
            navigate(language);
          }} /> :
          page === "reading" ? <Suspense fallback={<p className="route-loading" role="status">Opening the Reading Desk…</p>}>
            <Reading articleId={articleId} key={`${room}:${articleId ?? "desk"}`}
              token={profile ? token : null} restoring={restoring} accountUnavailable={accountUnavailable} language={language}
              onSignIn={signOut} onExpired={expired}
              onSwitchLanguage={chooseLanguage} switching={switching}
              onOpen={id => navigate("reading", id)} onFollow={(event, id) => follow(event, "reading", id)}
              hasDraft={target => !!draftFor(`${owner}:${target}`).trim()} onDiscuss={discussReading} />
          </Suspense> :
          page === "notes" ? <Suspense fallback={<p className="route-loading" role="status">Opening your notebook…</p>}>
            <Notes key={profile?.id ?? "guest"} accountId={profile?.id} token={profile ? token : null}
              language={language} restoring={restoring} accountUnavailable={accountUnavailable}
              onSignIn={signOut} onExpired={expired}
              onRead={(event, id) => follow(event, "reading", id)} />
          </Suspense> :
          page === "companion" ? <CompanionSelect language={language} follow={follow} /> :
          page === "not-found" ? <section className="route-loading route-recovery">
            <h1>Page unavailable</h1>
            <p>This link may have changed.</p>
            <Button asChild className="swara-action"><a href={pagePaths[recovery]} onClick={event => follow(event, recovery)}>
              {recovery === "companion" ? "Choose a companion" : "Back to Dashboard"}
            </a></Button>
          </section> :
          <Suspense fallback={<p className="route-loading" role="status">Opening the Companion Room…</p>}>
            <CompanionRoom key={room} language={activeLanguage} token={profile ? token : null} restoring={restoring}
            draft={draft} setDraft={setDraft} accountUnavailable={accountUnavailable}
            guestDraft={profile ? draftFor(`guest:${activeLanguage}`) : ""}
            onGuestDraftUsed={() => updateDraft(`guest:${activeLanguage}`, "")}
            onBack={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              if (history.state?.from === "companion") history.back();
              else { history.replaceState(null, "", pagePaths.companion); setRoute(pagePaths.companion); }
            }}
            onSignIn={signOut} onExpired={expired} />
          </Suspense>}
      </main>
    </div>
  );
}

export default App;
