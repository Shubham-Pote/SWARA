import { WorkspaceIcon } from "./WorkspaceIcon";
import { motion, useReducedMotion } from "motion/react";
import { readingPath } from "../lib/navigation";
import type { ReadingHistoryProps, ReadingStartProps } from "./Reading";

const completedDate = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

export function ReadingStart({ article, heading, actions, feedback, children }: ReadingStartProps) {
  const reduced = useReducedMotion();
  return <motion.div className="reading-start"
    initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .22 }}>
    {article ? <h2 lang="en">{article.title}</h2> : heading === "Readings unavailable" && <h2>{heading}</h2>}
    {article?.preview && <p>{article.preview}</p>}
    {children}
    {actions && <div className="reading-start-actions">
      {actions}
      {article && <span className="reading-duration"><WorkspaceIcon name="clock" size={15} /> {article.estimatedReadTime} min</span>}
    </div>}
    {feedback}
  </motion.div>;
}

export function ReadingHistory({ history, totalCompleted, onFollow }: ReadingHistoryProps) {
  return <section className="reading-history" aria-labelledby="reading-history-title">
    <header className="reading-history-head">
      <h2 id="reading-history-title">Completed readings</h2>
      {totalCompleted > 0 && <p>{totalCompleted} finished</p>}
    </header>
    {history.length ? <ul className="reading-history-list">
      {history.map(({ article, progress }) => <li key={article._id}>
        <a href={readingPath(article._id)} onClick={event => onFollow(event, article._id)}>
          <WorkspaceIcon name="reading" size={18} />
          <span><strong lang="en">{article.title}</strong>{progress.completedAt && Number.isFinite(Date.parse(progress.completedAt)) &&
            <time dateTime={progress.completedAt}>{completedDate.format(new Date(progress.completedAt))}</time>}</span>
          {typeof progress.quizScore === "number" && !!article.comprehensionQuestions?.length &&
            <span className="reading-score"><span className="sr-only">Quiz score </span>{progress.quizScore}%</span>}
          <WorkspaceIcon name="arrow" size={17} />
        </a>
      </li>)}
    </ul> : <p className="reading-history-empty">Finished passages and quiz scores will appear here.</p>}
  </section>;
}
