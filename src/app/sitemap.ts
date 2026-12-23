import { getAppUrl } from "@/lib/site";
import type { MetadataRoute } from "next";

const sitemap = (): MetadataRoute.Sitemap =>
    ["", "/register", "/login", "/privacy"].map((path) => ({
        url: `${getAppUrl()}${path}`,
    }));

export default sitemap;
