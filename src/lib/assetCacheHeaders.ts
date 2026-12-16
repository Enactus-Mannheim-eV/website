/**
 * Cache policy for the files under public/ that are images and video.
 * Next fingerprints everything under /_next/static, but a file in public/
 * keeps its name, and Vercel serves those with `max-age=0, must-revalidate`:
 * every returning visitor revalidates each of the 80-odd images on the
 * homepage. A day of freshness plus a week of stale-while-revalidate removes
 * those round trips without making a swapped photo wait for a deploy-sized
 * delay, which a year-long `immutable` would. To publish a replacement
 * immediately, use a new file name (docs/content-guide.md).
 *
 * /downloads is left out on purpose: the schedule PDF is replaced under the
 * same name, and a stale copy there is worse than an extra request.
 */
export const CACHED_ASSET_FOLDERS = ["video", "brand", "projects", "events", "image", "sdg", "stars", "og"] as const;

export const ASSET_CACHE_CONTROL = "public, max-age=86400, stale-while-revalidate=604800";

export const ASSET_CACHE_HEADER_RULES = CACHED_ASSET_FOLDERS.map((folder) => ({
  source: `/${folder}/:path*`,
  headers: [{ key: "Cache-Control", value: ASSET_CACHE_CONTROL }],
}));
