'use client';

import Image from 'next/image';
import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from '@shared/ui/Icon';
import { Typography } from '@shared/ui/Typography';
import { ReviewSourceIcon } from './ReviewSourceIcon';
import type { Review, ReviewSource } from './types';
import styles from './reviews.module.scss';

const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const previewLines = 6;

function ReviewText({ text, visible }: { text: string; visible: boolean }) {
  const id = useId();
  const content = useRef<HTMLQuoteElement>(null);
  const [height, setHeight] = useState<{ full: number; preview: number } | null>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const quote = content.current;
    if (!quote) return;
    const measure = () => {
      const full = quote.scrollHeight;
      const preview = previewLines * parseFloat(getComputedStyle(quote).lineHeight);
      setHeight(current => current?.full === full && current.preview === preview ? current : { full, preview });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(quote);
    return () => observer.disconnect();
  }, [text]);

  useEffect(() => {
    if (!visible) setExpanded(false);
  }, [visible]);

  const overflows = height !== null && height.full > height.preview + 1;
  return (
    <div>
      <div id={id} className={styles.quoteClip}
        style={height ? { maxHeight: expanded ? height.full : height.preview } : undefined}>
        <blockquote ref={content} className={styles.blockquote}>
          <Typography as="span" className={styles.quote}>{text}</Typography>
        </blockquote>
      </div>
      {overflows && <button type="button" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(open => !open)}
        className={styles.toggle}>
        {expanded ? 'Свернуть' : 'Ещё'}
        <span aria-hidden="true" className={styles.chevron} />
      </button>}
    </div>
  );
}

export function ReviewCard({ review, source, visible = true }: { review: Review; source?: ReviewSource; visible?: boolean }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const reviewUrl = review.url !== source?.url ? review.url : null;
  const url = reviewUrl ?? source?.url;
  const sourceName = source?.label ?? review.type;
  const action = reviewUrl ? 'Отзыв' : 'Все отзывы';
  const destination = review.type === 'yaSprav' ? 'в Яндексе' : review.type === 'doubleGis' ? 'в 2ГИС' : `· ${sourceName}`;
  const initials = review.author.trim().split(/\s+/).slice(0, 2).map(word => [...word][0]).join('');
  const stars = review.rating === null ? null : Math.round(review.rating);

  return (
    <article inert={!visible} className={styles.card}>
      <header className={styles.cardHeader}>
        <span aria-hidden="true" className={styles.avatar}>
          {initials}
          {review.photo && !photoFailed && <Image src={review.photo} alt="" width={48} height={48} unoptimized
            referrerPolicy="no-referrer" draggable={false} onError={() => setPhotoFailed(true)} className={styles.photo} />}
        </span>
        <div className={styles.authorBlock}>
          <Typography as="h3" className={styles.author}>{review.author}</Typography>
          {review.date && <time dateTime={review.date} className={styles.date}>{dateFormat.format(new Date(review.date))}</time>}
        </div>
      </header>
      <div className={styles.cardBody}>
        {stars !== null && <span role="img" aria-label={`Оценка ${review.rating} из 5`} className={styles.stars}>
          <span aria-hidden="true">{'★'.repeat(stars)}<span className={styles.emptyStars}>{'☆'.repeat(5 - stars)}</span></span>
        </span>}
        {review.text && <ReviewText text={review.text} visible={visible} />}
      </div>
      <footer className={styles.cardFooter}>
        {url ? (
          <a href={url} className={styles.reviewLink}>
            <ReviewSourceIcon type={review.type} />
            <span>{action} {destination}</span>
            <Icon name="arrowUpRight" className={styles.sourceArrow} />
          </a>
        ) : (
          <span className={styles.sourceLabel}>
            <ReviewSourceIcon type={review.type} />{sourceName}
          </span>
        )}
      </footer>
    </article>
  );
}
