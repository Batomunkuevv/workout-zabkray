import type { MetadataRoute } from "next";

import { LEGAL_DOCUMENTS } from "@entities/legal";
import { TRAINERS, TRAINERS_HREF, getTrainerHref } from "@entities/trainers";
import { SITE_URL } from "@shared/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
    const paths = [
        "",
        "/athletes",
        TRAINERS_HREF,
        ...TRAINERS.map((trainer) => getTrainerHref(trainer.id)),
        "/contacts",
        ...LEGAL_DOCUMENTS.map(({ href }) => href),
    ];

    return paths.map((path) => ({ url: `${SITE_URL}${path}` }));
}
