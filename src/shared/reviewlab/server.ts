import 'server-only';

import { unstable_cache } from 'next/cache';
import { REVIEW_BATCH_SIZE, type Review, type ReviewFeed, type ReviewSource } from './types';

const cacheOptions = { revalidate: 24 * 60 * 60 };
const sourceNames: Record<string, string> = {
  yaSprav: 'Яндекс Карты', doubleGis: '2ГИС', googleMap: 'Google Maps', vkontakte: 'ВКонтакте',
  avito: 'Авито', zoon: 'Zoon', prodoctorov: 'ПроДокторов', otzovik: 'Отзовик', flamp: 'Flamp',
  sberHealth: 'СберЗдоровье', yclients: 'YCLIENTS', irecommend: 'IRecommend', naPopravku: 'НаПоправку',
  yell: 'Yell', yaBusiness: 'Яндекс Бизнес', yaService: 'Яндекс Услуги',
};

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function link(value: unknown): string | null {
  if (typeof value !== 'string' || !URL.canParse(value)) return null;
  const url = new URL(value);
  return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
}

function readRating(value: unknown): number | null {
  return typeof value === 'number' && value >= 1 && value <= 5 ? value : null;
}

// Coalesce simultaneous cold requests on one server. Next stores successful, validated results.
const pending = new Map<string, Promise<unknown>>();
async function readJson(widgetId: string, path: string): Promise<unknown> {
  const url = `https://app.reviewlab.ru/api/v1/widgets/widget/${encodeURIComponent(widgetId)}/${path}`;
  const existing = pending.get(url);
  if (existing) return existing;
  const request = fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(7000) })
    .then(response => {
      if (!response.ok) throw new Error(`ReviewLab returned HTTP ${response.status}`);
      return response.json();
    }).finally(() => pending.delete(url));
  pending.set(url, request);
  return request;
}

const getWidget = unstable_cache(async (widgetId: string) => {
  const raw = await readJson(widgetId, 'remote');
  if (!record(raw) || raw._id !== widgetId || !Array.isArray(raw.sources) ||
      !record(raw.reviewAmount) || typeof raw.totalReviewAmount !== 'number') {
    throw new Error('Invalid ReviewLab widget response');
  }
  const sources: ReviewSource[] = [];
  if (raw.disabled === true) return { sources, total: 0, summary: null };
  const reviewCard = record(raw.aiSummary) ? raw.aiSummary.reviewCard : null;
  const summary = typeof reviewCard === 'string' ? reviewCard.trim() || null : null;
  for (const source of raw.sources) {
    if (!record(source) || typeof source.type !== 'string' || sources.some(s => s.type === source.type)) continue;
    const type = source.type;
    const count = raw.reviewAmount[type];
    sources.push({
      type, label: sourceNames[type] ?? type, url: link(source.url),
      count: typeof count === 'number' ? count : 0, rating: readRating(raw[`${type}Rating`]),
    });
  }
  return { sources: sources.sort((a, b) => b.count - a.count), total: raw.totalReviewAmount, summary };
}, ['reviewlab-widget-v2'], cacheOptions);

const getBatch = unstable_cache(async (widgetId: string, source: string, batch: number) => {
  const query = new URLSearchParams({ limit: String(REVIEW_BATCH_SIZE), skip: String(batch * REVIEW_BATCH_SIZE) });
  if (source) query.set('type', source);
  const raw = await readJson(widgetId, `reviews/remote?${query}`);
  if (!Array.isArray(raw)) throw new Error('Invalid ReviewLab reviews response');
  const items: Review[] = [];
  for (const row of raw) {
    if (!record(row) || typeof row._id !== 'string' || typeof row.name !== 'string' || typeof row.type !== 'string' ||
        (typeof row.widget === 'string' && row.widget !== widgetId) || (source && row.type !== source)) {
      throw new Error('Unexpected review in ReviewLab response');
    }
    if (row.isHidden === true || row.type === 'ai') continue;
    items.push({
      id: row._id, author: row.name, type: row.type, text: typeof row.message === 'string' ? row.message.trim() : '',
      photo: link(row.photo), url: link(row.src), rating: readRating(row.rating),
      date: typeof row.date === 'string' && Number.isFinite(Date.parse(row.date)) ? row.date : null,
    });
  }
  return { items, received: raw.length };
}, ['reviewlab-reviews-v1'], cacheOptions);

export async function getReviewFeed(widgetId: string, source = '', batch = 0): Promise<ReviewFeed | null> {
  if (!Number.isSafeInteger(batch) || batch < 0) return null;
  const widget = await getWidget(widgetId);
  const platform = widget.sources.find(s => s.type === source);
  if (source && !platform) return null;
  const total = platform?.count ?? widget.total;
  const offset = batch * REVIEW_BATCH_SIZE;
  if (batch > 0 && offset >= total) return null;
  const { items, received } = total ? await getBatch(widgetId, source, batch) : { items: [], received: 0 };
  return { sources: widget.sources, total, items, hasNextBatch: received === REVIEW_BATCH_SIZE && offset + received < total, summary: widget.summary };
}
