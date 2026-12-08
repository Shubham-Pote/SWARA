import { useEffect, useState, type MouseEvent } from "react";
import { readingPath, validReadingId } from "../lib/navigation";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { WorkspaceIcon } from "./WorkspaceIcon";
import { ApiError, type Language } from "../lib/companion";
import { loadDashboard, nextPractice, practiceWeek, recentActivity, watchDashboardDay, type DashboardData } from "../lib/dashboard";
import { companions } from "../lib/companions";
import mariaArt from "../assets/maria-record.webp";
import akiraArt from "../assets/akira-book.webp";
import "./dashboard.css";
import { WeeklyTerrace } from "./WeeklyTerrace";

const activity = {
  exchange: { icon: "chat", label: "Conversation practice" },
  lesson: { icon: "lesson", label: "Lesson completed" },
  reading: { icon: "reading", label: "Reading completed" },
} as const;
const dateFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });

function Statistic({ value }: { value: number }) {
  const reduced = useReducedMotion();
  const number = useMotionValue(value);
  const text = useTransform(number, n => Math.round(n).toLocaleString());
  useEffect(() => {
    if (reduced) { number.set(value); return; }
    number.set(0);
    const controls = animate(number, value, { duration: .45, ease: "easeOut" });
    return () => controls.stop();
  }, [number, value, reduced]);
  return <><span className="sr-only">{value.toLocaleString()}</span><motion.span aria-hidden="true">{text}</motion.span></>;
}

export function Dashboard({ token, language, displayName, restoring, accountUnavailable, hasDraft, onSignIn, onExpired, onPractice, onRead }: {
  token: string | null;
  language: Language;
  displayName?: string;
  restoring: boolean;
  accountUnavailable: boolean;
  hasDraft: boolean;
  onSignIn: () => void;
  onExpired: () => void;
  onPractice: (prompt?: string) => void;
  onRead: (event: MouseEvent<HTMLAnchorElement>, id: string) => void;
}) {
  const [selectedDay, selectDay] = useState<string | null>(null);
  const reducedMotion = useReducedMotion();
  const [records, setRecords] = useState<Partial<Record<Language, DashboardData>>>({});
  const previous = records[language === "spanish" ? "japanese" : "spanish"];
  const [failedLanguage, setFailedLanguage] = useState<Language | null>(null);
  const failed = failedLanguage === language;
  const data = failed ? null : records[language] ?? null;
  const [revision, refresh] = useState(0);
  const companion = companions[language];
  const recent = data ? recentActivity(data.recent) : [];
  const practice = nextPractice(language, data);
  const firstName = displayName?.trim().split(/\s+/)[0];
  const greeting = language === "spanish"
    ? firstName ? `¡Hola, ${firstName}!` : "¡Hola!"
    : firstName ? `こんにちは、${firstName}さん。` : "こんにちは！";

  useEffect(() => {
    setFailedLanguage(null);
    if (!token) return;
    const controller = new AbortController();
    loadDashboard(token, language, controller.signal).then(result => {
      if (!controller.signal.aborted) setRecords(current => ({ ...current, [language]: result }));
    }).catch(error => {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && error.status === 401) onExpired();
      else setFailedLanguage(language);
    });
    return () => controller.abort();
  }, [token, language, onExpired, revision]);

  useEffect(() => { selectDay(null); }, [language]);
  useEffect(() => {
    if (token) return watchDashboardDay(() => refresh(value => value + 1));
  }, [token]);

  const week = data ? practiceWeek(data.today, data.activeDays) : [];
  const today = week.at(-1);
  const selected = week.find(day => day.key === selectedDay) ?? today;
  const practicedDays = week.filter(day => day.active).length;
  const level = Math.floor((data?.xp ?? 0) / 100) + 1;
  const badges = data ? [
    { name: "First exchange", unit: "exchange", icon: "chat", count: data.exchanges, goal: 1 },
    { name: "Three in a row", unit: "consecutive days", icon: "streak", count: data.bestStreak, goal: 3 },
    { name: "Five lessons", unit: "lessons", icon: "lesson", count: data.lessons, goal: 5 },
  ] as const : [];
  const hasRecord = data && (data.exchanges || data.lessons || data.readings || data.xp || data.bestStreak);
  return <section className="journal" data-language={language} aria-labelledby="workspace-title">
    <section className="swara-paper journal-session" aria-labelledby="session-title">
      <motion.div key={language} className="journal-prompt" initial={reducedMotion ? false : { opacity: .78, y: 4 }}
        animate={{ opacity: 1, y: 0 }} transition={{ duration: .24, ease: "easeOut" }}>
        <p className="journal-label"><WorkspaceIcon name="voice" size={17} />{hasDraft ? "Conversation draft" : "Suggested conversation"}</p>
        <h2 id="session-title">{hasDraft ? "Pick up where you left off" : practice.title}</h2>
        <p className="journal-prompt-copy">
          <span className="journal-greeting" lang={companion.locale}>{greeting}</span>{" "}
          {hasDraft ? "Your unsent message is ready to continue." : practice.topic
            ? <>Share one idea from <cite>{practice.topic}</cite>.</>
            : practice.detail}
        </p>
        <button type="button" className="swara-action journal-cta" onClick={() => onPractice(hasDraft ? undefined : practice.prompt)}>{hasDraft ? `Resume with ${companion.first}` : `Practice with ${companion.first}`}<WorkspaceIcon name="arrow" size={17} /></button>
      </motion.div>
      <div className="journal-art">
        <motion.img key={language} src={language === "spanish" ? mariaArt : akiraArt} alt=""
          initial={reducedMotion ? false : { opacity: .72 }} animate={{ opacity: 1 }} transition={{ duration: .24 }} />
        <span className="journal-place"><WorkspaceIcon name="location" size={13} />{companion.city}</span>
      </div>
    </section>
    {data && selected ? <>
      <section className="journal-week" aria-labelledby="rhythm-title">
        <WeeklyTerrace language={language} practicedDays={practicedDays} streak={data.streak} bestStreak={data.bestStreak} />
        <div className="journal-calendar">
          <div className="journal-calendar-heading"><strong>Last seven days</strong><span>UTC</span></div>
          <div className="journal-days" role="group" aria-label="Inspect a practice day">
            {week.map(day => <button type="button" key={day.key} className="journal-day" data-active={day.active} aria-pressed={selected.key === day.key} aria-label={`${day.key === data.today ? "Today, " : ""}${day.label}, ${day.active ? "practice recorded" : "no practice recorded"}`} onClick={() => selectDay(day.key === data.today ? null : day.key)}>
              <span className="journal-node">{day.active ? <WorkspaceIcon name="check" /> : day.key.slice(-2)}
                {day.key === selected.key && <motion.span aria-hidden="true" className="journal-selection" layoutId="practice-day-selection"
                  transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 460, damping: 36 }} />}
              </span>
              <span>{day.key === data.today ? "Today" : day.name}</span>
            </button>)}
          </div>
          <p className="journal-calendar-status" role="status">
            <time dateTime={selected.key}>{dateFormat.format(new Date(selected.key))}</time>
            <span>{selected.active ? "Practice recorded"
              : selected.key === data.today ? "No practice yet today" : "No practice recorded"}</span>
          </p>
        </div>
      </section>
      <div className="journal-details">
        <section aria-labelledby="activity-title">
          <h2 id="activity-title">Recent activity</h2>
          {recent.length ? <ol className="journal-events">{recent.map((event, index) => {
            const { icon, label } = activity[event.kind];
            const { articleId } = event;
            return <li key={`${event.at}-${index}`}>
              <span className="journal-event-mark"><WorkspaceIcon name={icon} /></span>
              <div>
                {event.kind === "exchange" ? <strong>{event.count} {event.count === 1 ? "exchange" : "exchanges"} with {companion.first}</strong>
                  : <strong>{event.kind === "reading" && articleId && validReadingId(articleId)
                    ? <a href={readingPath(articleId)} onClick={click => onRead(click, articleId)}>{event.title || label}</a>
                    : event.title || label}</strong>}
                {event.kind !== "exchange" && event.title && <small>{label}</small>}
              </div>
              <time dateTime={event.date}>{dateFormat.format(new Date(event.date))}</time>
            </li>;
          })}</ol> : <p className="journal-empty">Your conversations, completed lessons, and finished readings will appear here.</p>}
        </section>
        <section aria-labelledby="record-title">
          <h2 id="record-title">Learning record</h2>
          {hasRecord ? <>
            <div className="journal-level">
              <div className="journal-ring" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28"/><circle className="journal-level-fill" cx="32" cy="32" r="28" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - data.xp % 100}/></svg><WorkspaceIcon name="level" /></div>
              <div><strong>Level {level}</strong><p>{data.xp.toLocaleString()} lesson XP · {100 - data.xp % 100} XP to level {level + 1}</p></div>
            </div>
            <dl className="journal-totals">
              {([["Exchanges", data.exchanges], ["Lessons completed", data.lessons], ["Readings completed", data.readings], ["Best streak", data.bestStreak]] as const).map(([label, count]) =>
                <div key={label}>
                  <dt>{label}</dt>
                  <dd><Statistic value={count} />{label === "Best streak" && <small> {count === 1 ? "day" : "days"}</small>}</dd>
                </div>)}
            </dl>
          </> : <p className="journal-empty">Complete lessons to earn XP and level up.</p>}
          <h3>Milestones</h3>
          <ul className="journal-badges">{badges.map(({ name, unit, icon, count, goal }) => <li key={name} data-earned={count >= goal}>
            <WorkspaceIcon name={icon} size={15} />
            <strong>{name}</strong>
            <small>{count >= goal ? "Earned" : goal === 1 ? "Complete 1 exchange" : `${count} of ${goal} ${unit}`}</small>
          </li>)}</ul>
        </section>
      </div>
    </> : !accountUnavailable && <section className="journal-access" aria-busy={!!(restoring || (token && !failed))}>
      <span className="journal-seal"><WorkspaceIcon name="record" size={25} /></span>
      <div><h2>Your learning record</h2><p role="status">{failed ? "Your learning activity is temporarily unavailable." : previous ? "Loading this language’s practice record…" : restoring ? "Restoring your account…" : token ? "Loading your learning activity…" : "Sign in to save your practice and track your progress."}</p></div>
      {failed ? <button className="swara-action swara-action--quiet" onClick={() => refresh(value => value + 1)}>Retry</button> : !restoring && !token && <button className="swara-action swara-action--quiet" onClick={onSignIn}>Sign in <WorkspaceIcon name="arrow" size={15} /></button>}
    </section>}
  </section>;
}
