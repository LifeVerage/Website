type Page = { items?: { snippet?: { resourceId?: { channelId?: string } } }[]; nextPageToken?: string };

/** Compares the viewer's own subscriptions with one channel ID. "unavailable" covers private or blocked data. */
export async function checkSubscription(accessToken: string, channelId: string, fetcher: typeof fetch = fetch): Promise<"subscribed" | "not_found" | "unavailable"> {
  let pageToken: string | undefined;
  for (let page = 0; page < 40; page++) {
    const url = new URL("https://www.googleapis.com/youtube/v3/subscriptions");
    url.search = new URLSearchParams({
      part: "snippet",
      mine: "true",
      maxResults: "50",
      forChannelId: channelId, // asks for as little of the person's list as possible
      ...(pageToken && { pageToken }),
    }).toString();
    let data: Page;
    try {
      const response = await fetcher(url, { headers: { authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10000), cache: "no-store" });
      if (!response.ok) return "unavailable"; // includes 403 subscriptionForbidden, quota errors and accounts without a channel
      data = await response.json();
    } catch {
      return "unavailable";
    }
    if (data.items?.some((item) => item.snippet?.resourceId?.channelId === channelId)) return "subscribed";
    pageToken = data.nextPageToken;
    if (!pageToken) return "not_found";
  }
  return "unavailable";
}
