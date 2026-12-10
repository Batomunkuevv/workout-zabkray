export const REVIEW_BATCH_SIZE = 24;

export type ReviewSource = {
  type: string;
  label: string;
  count: number;
  rating: number | null;
  url: string | null;
};

export type Review = {
  id: string;
  author: string;
  photo: string | null;
  text: string;
  rating: number | null;
  date: string | null;
  type: string;
  url: string | null;
};

export type ReviewFeed = {
  sources: ReviewSource[];
  total: number;
  items: Review[];
  hasNextBatch: boolean;
  summary: string | null;
};
