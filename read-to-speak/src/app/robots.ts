import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/me", "/auth/", "/dashboard", "/review", "/tests", "/achievements", "/settings", "/books/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
