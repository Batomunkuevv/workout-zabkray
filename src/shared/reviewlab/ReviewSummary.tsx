import { typographHtml } from '@shared/lib/Typograph';
import { Typography } from '@shared/ui/Typography';
import styles from './reviews.module.scss';

const bullet = /^(?:[-*•]\s+)?[✓✔]\s*|^[-*•]\s+/u;

export function ReviewSummary({ text }: { text: string }) {
  const lines = text.split(/\r?\n/u).map(line => line.trim()).filter(Boolean);
  const points = lines.filter(line => bullet.test(line)).map(line => line.replace(bullet, ''));
  const notes = lines.filter(line => !bullet.test(line));

  return (
    <article className={styles.summary}>
      <header className={styles.summaryHeader}>
        <Typography as="h3" tone="inverse" className={styles.summaryTitle}>
          <span aria-hidden="true" className={styles.summaryIcon}>✦</span>
          ИИ-анализ отзывов
        </Typography>
        <p className={styles.summaryCaption}>Сводка по всем площадкам</p>
      </header>
      <div className={styles.summaryBody}>
        {points.length > 0 && (
          <ul className={styles.summaryPoints}>
            {points.map((point, index) => (
              <li key={index} className={styles.summaryPoint}>
                <span aria-hidden="true" className={styles.summaryCheck}>✓</span>
                <span>{typographHtml(point)}</span>
              </li>
            ))}
          </ul>
        )}
        {notes.length > 0 && (
          <Typography tone="inverse" className={styles.summaryNote}>{notes.join(' ')}</Typography>
        )}
      </div>
    </article>
  );
}
