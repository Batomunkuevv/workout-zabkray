import { FEDERATION_PLACE } from "@entities/contacts";
import { getReviewFeed } from "@shared/reviewlab/server";

const REVIEWLAB_WIDGET_ID = "6b166db97ef280bc2bdc5dd4";

export const YANDEX_REVIEWS_URL = `https://yandex.ru/maps/org/${FEDERATION_PLACE.yandexOrgId}/reviews/`;

const reviewsPages = new Map([
    ["yaSprav", YANDEX_REVIEWS_URL],
    ["doubleGis", "https://2gis.ru/chita/firm/70000001059387802/tab/reviews"],
]);

export const getFederationReviewFeed = async (source = "", batch = 0) => {
    const feed = await getReviewFeed(REVIEWLAB_WIDGET_ID, source, batch);
    if (!feed) return null;

    return {
        ...feed,
        sources: feed.sources.map((platform) => ({
            ...platform,
            url: reviewsPages.get(platform.type) ?? platform.url,
        })),
        items: feed.items.map((review) => {
            const platform = feed.sources.find((item) => item.type === review.type);
            return review.url === platform?.url ? { ...review, url: null } : review;
        }),
    };
};
