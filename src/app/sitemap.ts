import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/env";
import { siteConfig } from "@/lib/site-config";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: getSiteUrl(siteConfig.url),
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
    },
  ];
}
