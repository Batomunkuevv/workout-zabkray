'use client';

import { useCallback, useEffect, useState } from 'react';
import type { ReviewFeed } from './types';

type FeedPage = { feed: ReviewFeed; batch: number };
type Request = { source: string; batch: number };

export function useReviewFeed(initial: ReviewFeed | null, endpoint: string) {
  const [pages, setPages] = useState<Record<string, FeedPage>>(initial ? { '': { feed: initial, batch: 0 } } : {});
  const [request, setRequest] = useState<Request>({ source: '', batch: 0 });
  const [previousSource, setPreviousSource] = useState('');
  const [failure, setFailure] = useState<Request | null>(null);
  const page = pages[request.source];
  const pending = !page || page.batch < request.batch;
  const failed = failure === request;

  useEffect(() => {
    if (!pending) return;
    const controller = new AbortController();
    const { source, batch } = request;

    async function load() {
      try {
        const query = new URLSearchParams({ source, batch: String(batch) });
        const response = await fetch(endpoint + '?' + query, { signal: controller.signal });
        if (response.status === 404 && batch > 0) {
          // A moderation change can remove the last page between requests.
          if (!controller.signal.aborted) setPages(current => {
            const previous = current[source].feed;
            return { ...current, [source]: { batch, feed: { ...previous, total: previous.items.length, hasNextBatch: false } } };
          });
          return;
        }
        if (!response.ok) throw new Error('Review feed unavailable');
        const next: ReviewFeed = await response.json();
        if (controller.signal.aborted) return;
        setPages(current => {
          const previous = batch > 0 ? current[source].feed.items : [];
          const ids = new Set(previous.map(review => review.id));
          const items = [...previous, ...next.items.filter(review => !ids.has(review.id))];
          return { ...current, [source]: { batch, feed: { ...next, items } } };
        });
      } catch {
        if (!controller.signal.aborted) setFailure(request);
      }
    }

    void load();
    return () => controller.abort();
  }, [endpoint, pending, request]);

  const shownSource = page ? request.source : previousSource;
  const loadMore = useCallback(() => {
    if (!pending && page?.feed.hasNextBatch) setRequest({ source: request.source, batch: page.batch + 1 });
  }, [page, pending, request.source]);

  return {
    source: request.source,
    shownSource,
    feed: pages[shownSource]?.feed,
    pending: pending && !failed,
    failed,
    select(source: string) {
      if (source !== request.source) {
        setPreviousSource(shownSource);
        setRequest({ source, batch: 0 });
      }
    },
    loadMore,
    retry() { setRequest({ ...request }); },
  };
}
