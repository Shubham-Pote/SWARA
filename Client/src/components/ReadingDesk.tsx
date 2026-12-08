import { WorkspaceIcon } from "./WorkspaceIcon";
import spanishBookplate from "../assets/reading-bookplate-spanish.webp";
import japaneseBookplate from "../assets/reading-bookplate-japanese.webp";
import { readingFormats } from "../lib/reading";
import { readingPath } from "../lib/navigation";
import type { ReadingHistoryProps, ReadingStartProps } from "./Reading";
import "./reading-desk.css";

const completedDate = new Intl.DateTimeFormat("en", { dateStyle: "medium" });
const completedMonth = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" });
const completedDay = new Intl.DateTimeFormat("en", { day: "2-digit" });
const bookplates = { spanish: spanishBookplate, japanese: japaneseBookplate };

export function ReadingStart({ language, heading, article, actions, feedback, children }: ReadingStartProps) {
  return <section className="swara-paper reading-feature"
    aria-labelledby={article || heading ? "reading-feature-title" : undefined}>
    <div className="reading-feature-cover" aria-hidden="true">
      <img src={bookplates[language]} alt="" width="360" height="360" />
    </div>
    <div className="reading-feature-page">
      {(article || heading) && <h2 id="reading-feature-title" lang={article ? "en" : undefined}>{article?.title ?? heading}</h2>}
      {article?.preview && <p>{article.preview}</p>}
      {article && <ul className="reading-meta" aria-label="About this passage">
        {readingFormats[article.contentType] && <li>{readingFormats[article.contentType]}</li>}
        {article.difficulty && <li>{article.difficulty}</li>}
        {article.estimatedReadTime > 0 && <li><WorkspaceIcon name="clock" size={14} /> {article.estimatedReadTime} min</li>}
      </ul>}
      {children}
      {actions && <div className="reading-start-actions">{actions}</div>}
      {feedback}
    </div>
  </section>;
}

export function ReadingHistory({ history, totalCompleted, onFollow }: ReadingHistoryProps) {
  type Entry = ReadingHistoryProps["history"][number] & { date: Date | null };
  const months = new Map<string, Entry[]>();
  const undated: Entry[] = [];
  for (const item of history) {
    const timestamp = item.progress.completedAt ? Date.parse(item.progress.completedAt) : NaN;
    if (!Number.isFinite(timestamp)) {
      undated.push({ ...item, date: null });
      continue;
    }
    const date = new Date(timestamp);
    const month = completedMonth.format(date);
    const entries = months.get(month) ?? [];
    entries.push({ ...item, date });
    months.set(month, entries);
  }
  if (undated.length) months.set("Undated readings", undated);

  return <section className="reading-history reading-archive" aria-labelledby="reading-history-title">
    <header className="reading-history-head">
      <h2 id="reading-history-title">Completed readings</h2>
      {totalCompleted > 0 && <p>{totalCompleted} finished</p>}
    </header>
    {history.length ? Array.from(months, ([month, entries]) => <div className="reading-archive-month" key={month}>
      <h3>{month}</h3>
      <ul className="reading-history-list">
        {entries.map(({ article, progress, date }) =>
          <li key={article._id}>
            <a href={readingPath(article._id)} onClick={event => onFollow(event, article._id)}>
              {date && <time className="reading-archive-date" dateTime={date.toISOString()}>
                <span className="sr-only">{completedDate.format(date)}</span>
                <span aria-hidden="true">{completedDay.format(date)}</span>
              </time>}
              <strong className="reading-archive-title" lang="en">{article.title}</strong>
              {typeof progress.quizScore === "number" && !!article.comprehensionQuestions?.length &&
                <span className="reading-score"><span className="sr-only">Quiz score </span>{progress.quizScore}%</span>}
              <WorkspaceIcon name="arrow" size={16} />
            </a>
          </li>)}
      </ul>
    </div>) : <p className="reading-history-empty">Finished passages will appear here.</p>}
  </section>;
}
