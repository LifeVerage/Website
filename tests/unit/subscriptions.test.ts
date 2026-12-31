import { expect, it, vi } from "vitest";
import { checkSubscription } from "@/lib/youtube/subscriptions";

const page = (ids: string[], nextPageToken?: string) => Response.json({ items: ids.map((channelId) => ({ snippet: { resourceId: { channelId } } })), nextPageToken });

it("follows pages until the channel is found", async () => {
  const fetcher = vi.fn().mockResolvedValueOnce(page(["UCa"], "p2")).mockResolvedValueOnce(page(["UCme"]));
  expect(await checkSubscription("t", "UCme", fetcher)).toBe("subscribed");
  expect(String(fetcher.mock.calls[0][0])).toContain("mine=true");
  expect(String(fetcher.mock.calls[1][0])).toContain("pageToken=p2");
});
it("reports not found, private data and network failures without throwing", async () => {
  expect(await checkSubscription("t", "UCme", vi.fn().mockResolvedValue(page([])))).toBe("not_found");
  expect(await checkSubscription("t", "UCme", vi.fn().mockResolvedValue(new Response("{}", { status: 403 })))).toBe("unavailable");
  expect(await checkSubscription("t", "UCme", vi.fn().mockRejectedValue(new Error("offline")))).toBe("unavailable");
});
