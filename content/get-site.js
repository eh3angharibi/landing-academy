import { connection } from "next/server";
import { cache } from "react";
import defaults from "./site.json";
import { readPublishedContent } from "./database";
import { getAuthConfig } from "./auth";

export const getSite = cache(async () => {
  if (process.env.NEXT_PUBLIC_STATIC_SITE === "true") return defaults;
  await connection();
  return getAuthConfig() ? readPublishedContent().content : defaults;
});
