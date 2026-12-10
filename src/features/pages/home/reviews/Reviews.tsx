import { getFederationReviewFeed, YANDEX_REVIEWS_URL } from "@entities/reviews/server";
import { ReviewBoard } from "@shared/reviewlab/ReviewBoard";
import { Container, Icon, Typography } from "@shared/ui";

import styles from "./Reviews.module.scss";

export const Reviews = async () => {
    const initialFeed = await getFederationReviewFeed().catch((error) => {
        console.error("Cannot prerender ReviewLab feed", error);
        return null;
    });

    return (
        <section id="reviews" aria-labelledby="reviews-title" className={styles.section}>
            <Container>
                <header className={styles.header}>
                    <div className={styles.intro}>
                        <Typography id="reviews-title" variant="h2">Отзывы о Федерации</Typography>
                        <Typography variant="bodyLarge" className={styles.lead}>
                            Ученики и родители делятся впечатлениями о занятиях воркаутом в Чите.
                        </Typography>
                    </div>
                    <a href={YANDEX_REVIEWS_URL} className={styles.link}>
                        Читать на Яндекс Картах <Icon name="arrowUpRight" />
                    </a>
                </header>
                <ReviewBoard initialFeed={initialFeed} endpoint="/api/reviews" />
            </Container>
        </section>
    );
};
