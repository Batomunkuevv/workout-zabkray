import type { MetadataRoute } from "next";

import { SITE_URL } from "@shared/lib/seo";

const isNoIndex = process.env.NEXT_PUBLIC_NO_INDEX === "true";

const trackingParams = [
    "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id",
    "yclid", "ymclid", "gclid", "dclid", "fbclid", "msclkid", "_openstat",
    "etext", "ybaip", "clckid",
];

export default function robots(): MetadataRoute.Robots {
    if (isNoIndex) {
        return {
            rules: {
                userAgent: "*",
                disallow: "/",
            },
        };
    }

    return {
        rules: {
            userAgent: "*",
            allow: "/",
            disallow: "/api/",
            other: { "Clean-param": trackingParams.join("&") },
        },
        sitemap: `${SITE_URL}/sitemap.xml`,
    };
}
