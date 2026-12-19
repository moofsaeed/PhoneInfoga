import type { MetadataRoute } from "next";
import { isFreeLesson } from "@/lib/access";
import { getAllLessons } from "@/lib/lessons";
import { SITE_URL } from "@/lib/site";

const PUBLIC = ["", "/method", "/levels", "/placement", "/free", "/pricing", "/faq", "/help", "/lessons"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const free = (await getAllLessons()).filter(isFreeLesson).map((l) => `/lesson/${l.id}`);
  return [...PUBLIC, ...free].map((path) => ({ url: `${SITE_URL}${path}` }));
}
