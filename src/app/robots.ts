import { getAppUrl } from "@/lib/site";
import type { MetadataRoute } from "next";

const robots = (): MetadataRoute.Robots => ({
    rules: {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/mode", "/repertoire", "/puzzles", "/games"],
    },
    sitemap: `${getAppUrl()}/sitemap.xml`,
});

export default robots;
