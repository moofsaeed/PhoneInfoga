/**
 * The public address of the site, for metadata, the sitemap and robots.txt (server side).
 * Same variable as the payment return URLs (SITE_URL); falls back to the Vercel address.
 */
export const SITE_URL = (process.env.SITE_URL?.trim() || "https://read-to-speak-mu.vercel.app").replace(/\/+$/, "");
