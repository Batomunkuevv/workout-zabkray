'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { Swiper as SwiperInstance } from 'swiper';
import { A11y } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';

import { Icon } from '@shared/ui/Icon';
import { ReviewSummary } from './ReviewSummary';
import { ReviewCard } from './ReviewCard';
import { ReviewSourceIcon } from './ReviewSourceIcon';
import type { ReviewFeed } from './types';
import { useReviewFeed } from './useReviewFeed';
import styles from './reviews.module.scss';

const breakpoints = {
  480: { slidesPerView: 1.35, spaceBetween: 16 },
  768: { slidesPerView: 2, spaceBetween: 18 },
  1280: { slidesPerView: 3, spaceBetween: 20 },
};

export function ReviewBoard({ initialFeed, endpoint, action }: { initialFeed: ReviewFeed | null; endpoint: string; action?: ReactNode }) {
  const { source, shownSource, feed, pending, failed, select, loadMore, retry } = useReviewFeed(initialFeed, endpoint);
  const trackId = useId();
  const swiper = useRef<SwiperInstance | null>(null);
  const [index, setIndex] = useState(0);
  const [perView, setPerView] = useState(1);
  const [ready, setReady] = useState(false);
  const [atEnd, setAtEnd] = useState(true);
  const [speed, setSpeed] = useState(520);
  const items = feed?.items ?? [];
  const sources = feed?.sources ?? [];
  const switching = source !== shownSource;

  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setSpeed(preference.matches ? 0 : 520);
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!switching && !pending && !failed && feed?.hasNextBatch && index >= items.length - 7) loadMore();
  }, [switching, pending, failed, feed, index, items.length, loadMore]);

  function sync(instance: SwiperInstance) {
    swiper.current = instance;
    setIndex(instance.activeIndex);
    setPerView(Math.floor(Number(instance.params.slidesPerView)));
    setAtEnd(instance.isEnd || instance.isLocked);
  }

  return (
    <div>
      {feed?.summary && <ReviewSummary text={feed.summary} />}
      <div className={styles.grid}>
        <div role="group" aria-label="Источник отзывов" className={styles.filters}>
          <button type="button" className={styles.filter} aria-pressed={source === ''} onClick={() => select('')}>
            Все<span className={styles.desktopLabel}> отзывы</span>
          </button>
          {sources.filter(platform => platform.count > 0).map(platform => (
            <button type="button" key={platform.type} className={styles.filter} aria-pressed={source === platform.type}
              aria-label={platform.label + (platform.rating === null ? '' : ', оценка ' + platform.rating.toFixed(1).replace('.', ','))}
              onClick={() => select(platform.type)}>
              <ReviewSourceIcon type={platform.type} />
              <span>{platform.type === 'yaSprav' ? <>Яндекс<span className={styles.desktopLabel}> Карты</span></> : platform.label}</span>
              {platform.rating !== null && <span className={styles.rating}>{platform.rating.toFixed(1).replace('.', ',')}</span>}
            </button>
          ))}
        </div>
        <div id={trackId} className={styles.slides} aria-busy={pending}>
          {items.length > 0 ? (
            <Swiper key={shownSource} className={styles.track} modules={[A11y]} slidesPerView={1.08}
              spaceBetween={12} breakpoints={breakpoints} speed={speed} grabCursor watchSlidesProgress
              a11y={{ containerRole: 'region', containerMessage: 'Отзывы', slideLabelMessage: 'Отзыв {{index}}', wrapperLiveRegion: false }}
              onSwiper={instance => { sync(instance); setReady(true); }} onSlideChange={sync} onSlidesUpdated={sync} onResize={sync} onUpdate={sync}
              onKeyDown={event => {
                if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                  event.preventDefault();
                  if (event.key === 'ArrowLeft') swiper.current?.slidePrev();
                  else swiper.current?.slideNext();
                }
              }}>
              {items.map(review => (
                <SwiperSlide key={review.id} className={styles.slide}>
                  {({ isVisible }) => <ReviewCard review={review} visible={!ready || isVisible} source={sources.find(platform => platform.type === review.type)} />}
                </SwiperSlide>
              ))}
            </Swiper>
          ) : (
            <div className={styles.empty} role="status">
              {failed ? 'Сейчас не удалось загрузить отзывы.' : pending ? 'Загружаем отзывы…' : 'Пока нет опубликованных отзывов.'}
            </div>
          )}
          {failed && <div role="status" className={styles.error}>
            {items.length > 0 && (switching ? 'Не удалось переключить площадку.' : 'Не удалось загрузить следующие отзывы.')}
            <button type="button" onClick={retry} className={styles.retry}>Попробовать ещё раз</button>
          </div>}
        </div>
        <div className={styles.controls}>
          {items.length > 0 && <span role="status" aria-atomic="true" className={styles.counter}>
            <span className={styles.srOnly}>Отзывы </span>{index + 1}{perView > 1 && items.length - index > 1 && '–' + Math.min(index + perView, items.length)} / {feed?.total}
          </span>}
          <button type="button" aria-label="Предыдущий отзыв" aria-controls={trackId} disabled={!items.length || index === 0 || switching}
            onClick={() => swiper.current?.slidePrev()} className={styles.arrow}><Icon name="arrowUpRight" className={styles.previous} /></button>
          <button type="button" aria-label="Следующий отзыв" aria-controls={trackId} disabled={!items.length || atEnd || switching}
            onClick={() => swiper.current?.slideNext()} className={styles.arrow}><Icon name="arrowUpRight" className={styles.next} /></button>
        </div>
        {action && <div className={styles.action}>{action}</div>}
      </div>
    </div>
  );
}
