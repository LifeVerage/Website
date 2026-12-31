import { NextResponse } from "next/server";
import { ApiError, requireAdminApi, route } from "@/lib/api";
import { serverEnv } from "@/lib/env.server";
import { parseYouTubeId } from "@/lib/validation";
import { parseIsoDuration } from "@/lib/youtube/duration";

/** Fills the video form. Uses the Data API when a key is set, otherwise YouTube's public oEmbed (title only). */
export const GET = route(async (request) => {
  await requireAdminApi(request);
  const id = parseYouTubeId(new URL(request.url).searchParams.get("video") ?? "");
  if (!id) throw new ApiError(400, "invalid_input", "Enter a YouTube link or an 11-character video ID.");
  const notFound = new ApiError(404, "not_found", "YouTube did not find a public video with this link.");
  const thumbnail_url = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  const get = (url: string) =>
    fetch(url, { signal: AbortSignal.timeout(8000), cache: "no-store" }).catch(() => {
      throw new ApiError(502, "youtube_unreachable", "YouTube could not be reached. You can fill in the details yourself.");
    });

  if (serverEnv.youtubeApiKey) {
    const response = await get(`https://www.googleapis.com/youtube/v3/videos?${new URLSearchParams({ part: "snippet,contentDetails,status", id, key: serverEnv.youtubeApiKey })}`);
    if (response.ok) {
      const item = (await response.json()).items?.[0];
      if (!item) throw notFound;
      return NextResponse.json({
        youtube_video_id: id,
        title: item.snippet.title,
        description: item.snippet.description ?? "",
        duration_seconds: parseIsoDuration(item.contentDetails.duration),
        thumbnail_url,
        embeddable: item.status?.embeddable !== false,
      });
    }
    console.error("[youtube] Data API error", response.status); // e.g. quota used up: fall through to oEmbed
  }
  const response = await get(`https://www.youtube.com/oembed?${new URLSearchParams({ url: `https://www.youtube.com/watch?v=${id}`, format: "json" })}`);
  if (!response.ok) throw notFound;
  const data = await response.json();
  return NextResponse.json({ youtube_video_id: id, title: data.title, description: null, duration_seconds: null, thumbnail_url, embeddable: true });
});
