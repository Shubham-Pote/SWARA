import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { WorkspaceIcon } from "./WorkspaceIcon";
import { Button } from "./ui/button";
import { ArticleReader, ReadingBack } from "./ArticleReader";
import { ApiError, type Language } from "../lib/companion";
import {
  assignReading, loadReadingShelf,
  type ReadingArticle, type ReadingShelf,
} from "../lib/reading";
import { readingPath, validReadingId } from "../lib/navigation";
import "./reading.css";
import { ReadingHistory, ReadingStart } from "./ReadingDesk";

type ReadingProps = {
  articleId: string | null;
  token: string | null;
  restoring: boolean;
  accountUnavailable: boolean;
  language: Language;
  onSignIn: () => void;
  onExpired: () => void;
  onSwitchLanguage: (language: Language) => Promise<void>;
  switching: boolean;
  onOpen: (id: string) => void;
  onFollow: (event: MouseEvent<HTMLAnchorElement>, id?: string) => boolean;
  hasDraft: (language: Language) => boolean;
  onDiscuss: (article: ReadingArticle, addPrompt: boolean) => boolean;
};

export type ReadingStartProps = {
  language: Language;
  heading?: string;
  article?: ReadingArticle;
  actions?: ReactNode;
  feedback?: ReactNode;
  children?: ReactNode;
};

export type ReadingHistoryProps = {
  history: ReadingShelf["completedArticles"];
  totalCompleted: number;
  onFollow: ReadingProps["onFollow"];
};

export default function Reading(props: ReadingProps) {
  const { articleId, token, restoring, accountUnavailable, language, onSignIn, onFollow } = props;
  if (articleId && (token || !validReadingId(articleId))) {
    return <ArticleReader articleId={articleId} token={token} language={language} onBack={onFollow}
      onExpired={props.onExpired} hasDraft={props.hasDraft} onDiscuss={props.onDiscuss}
      onSwitchLanguage={props.onSwitchLanguage} switching={props.switching} />;
  }
  if (articleId) return <section className="reading-wrap" aria-labelledby="reading-link-title">
    <ReadingBack onBack={onFollow} />
    <section className="reading-message" aria-busy={restoring}>
      <h1 id="reading-link-title">Open this reading</h1>
      {restoring ? <p role="status">Restoring your account…</p> : !accountUnavailable && <>
        <p>Sign in to view the passage and its study notes.</p>
        <Button className="swara-action reading-button" onClick={onSignIn}>Sign in to open this reading <WorkspaceIcon name="arrow" /></Button>
      </>}
    </section>
  </section>;

  return <section className="reading-wrap reading-desk" aria-labelledby="workspace-title">
      {token ? <ReadingShelfView {...props} token={token} /> : !accountUnavailable &&
        <ReadingStart language={language} heading="A passage at your own pace" actions={!restoring &&
          <Button className="swara-action reading-button" onClick={onSignIn}>Sign in to read <WorkspaceIcon name="arrow" /></Button>}>
          {restoring ? <p role="status">Restoring your account…</p>
            : <p>Read in {language === "spanish" ? "Spanish" : "Japanese"}, with English available when you need it.</p>}
        </ReadingStart>}
  </section>;
}

function ReadingShelfView({ token, language, onExpired, onOpen, onFollow }: ReadingProps & { token: string }) {
  const [shelf, setShelf] = useState<ReadingShelf | null>(null);
  const [loadError, setLoadError] = useState("");
  const [assignError, setAssignError] = useState("");
  const [loadingReading, setLoadingReading] = useState(false);
  const [revision, refresh] = useState(0);
  const assignment = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoadError("");
    loadReadingShelf(token, language, signal).then(value => {
      if (signal.aborted) return;
      setShelf(value);
      if (value.currentArticle) setAssignError("");
    }).catch(error => {
      if (signal.aborted) return;
      if (error instanceof ApiError && error.status === 401) onExpired();
      else setLoadError("Could not load your readings.");
    });
    return () => controller.abort();
  }, [token, language, revision, onExpired]);

  useEffect(() => () => assignment.current?.abort(), []);

  async function openNext() {
    if (!shelf || assignment.current) return;
    const controller = new AbortController();
    assignment.current = controller;
    setAssignError("");
    setLoadingReading(true);
    try {
      const { article } = await assignReading(token, language, shelf.totalCompleted > 0, controller.signal);
      if (!controller.signal.aborted) onOpen(article._id);
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && error.status === 401) onExpired();
      else {
        setAssignError(error instanceof ApiError ? error.message : "Could not prepare your reading. Try again.");
        if (error instanceof ApiError && (error.status === 400 || error.status === 409)) refresh(value => value + 1);
      }
    } finally {
      if (!controller.signal.aborted) {
        assignment.current = null;
        setLoadingReading(false);
      }
    }
  }

  if (loadError) return <ReadingStart language={language} heading="Readings unavailable"
    actions={<Button className="swara-action reading-button" onClick={() => refresh(value => value + 1)}>Try again</Button>}>
    <p role="alert">{loadError}</p>
  </ReadingStart>;
  if (!shelf) return <ReadingStart language={language}><p role="status">Loading your readings…</p></ReadingStart>;

  const current = shelf.currentArticle;
  const first = shelf.totalCompleted === 0;
  const history = [...shelf.completedArticles].sort((a, b) =>
    (Date.parse(b.progress.completedAt ?? "") || 0) - (Date.parse(a.progress.completedAt ?? "") || 0));
  return <>
    {current ? <ReadingStart language={language} article={current.article} actions={
        <Button asChild className="swara-action reading-button"><a href={readingPath(current.article._id)} onClick={event => onFollow(event, current.article._id)}>
          {current.progress.status === "reading" ? "Continue reading" : "Start reading"} <WorkspaceIcon name="arrow" />
        </a></Button>
      } /> : <ReadingStart language={language} heading={first ? "Your first passage" : "Your next passage"}
        feedback={assignError && <p className="reading-error" role="alert">{assignError}</p>} actions={<>
        <Button className="swara-action reading-button" onClick={openNext} aria-busy={loadingReading} aria-disabled={loadingReading}>
          {assignError ? "Try again" : first ? "Start first passage" : "Get next passage"}
          <WorkspaceIcon name={loadingReading ? "reading" : "arrow"} />
        </Button>
        <span className="reading-status" role="status">{loadingReading ? "Preparing your reading…" : ""}</span>
      </>}>
      {first && <p>Start with a short passage at your level.</p>}
    </ReadingStart>}

    <ReadingHistory history={history} totalCompleted={shelf.totalCompleted} onFollow={onFollow} />
  </>;
}
