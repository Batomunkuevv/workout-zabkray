import Image from 'next/image';
import styles from './reviews.module.scss';

const logos: Record<string, string> = {
  yaSprav: '/images/review-sources/yandex-maps.svg',
  doubleGis: '/images/review-sources/2gis.svg',
};

export function ReviewSourceIcon({ type }: { type: string }) {
  const src = logos[type];
  if (!src) return null;
  return <Image alt="" width={24} height={24} src={src} unoptimized draggable={false} className={styles.sourceIcon} />;
}
