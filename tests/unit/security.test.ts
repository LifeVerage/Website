import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decryptToken, encryptToken } from "@/lib/crypto";
import { safePath } from "@/lib/safe-path";
import { heartbeatSchema, parseYouTubeId, quizSchema, resourceSchema, toolkitSchema, uploadPathSchema, uploadRequestSchema, videoSchema } from "@/lib/validation";

it("round-trips tokens and rejects tampering, another user or another key", () => {
  const key = randomBytes(32).toString("base64");
  const stored = encryptToken("1//refresh-token", "user-a", key);
  expect(stored).not.toContain("refresh-token");
  expect(decryptToken(stored, "user-a", key)).toBe("1//refresh-token");
  expect(() => decryptToken(stored, "user-b", key)).toThrow();
  expect(() => decryptToken(stored, "user-a", randomBytes(32).toString("base64"))).toThrow();
  const parts = stored.split(".");
  parts[3] = Buffer.from("x".repeat(16)).toString("base64url");
  expect(() => decryptToken(parts.join("."), "user-a", key)).toThrow();
  expect(() => encryptToken("x", "u", "short")).toThrow();
});

it("only follows same-site return paths", () => {
  expect(safePath("/toolkit/a?x=1#y")).toBe("/toolkit/a?x=1#y");
  for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", "/\t/evil.com", "", null, "evil"]) {
    expect(safePath(bad), String(bad)).toBe("/dashboard");
  }
});

describe("input validation", () => {
  it("reads YouTube links", () => {
    for (const link of ["M7lc1UVf-VE", "https://www.youtube.com/watch?v=M7lc1UVf-VE&t=3", "https://youtu.be/M7lc1UVf-VE?si=x", "youtube.com/shorts/M7lc1UVf-VE", "https://www.youtube.com/embed/M7lc1UVf-VE"]) {
      expect(parseYouTubeId(link), link).toBe("M7lc1UVf-VE");
    }
    for (const bad of ["https://evil.com/watch?v=M7lc1UVf-VE", "short", "https://youtube.com/watch", "<script>"]) expect(parseYouTubeId(bad)).toBeNull();
  });
  it("rejects unsafe or impossible values", () => {
    const video = { youtube_video_id: "M7lc1UVf-VE", title: "A", duration_seconds: 10 };
    expect(videoSchema.safeParse(video).success).toBe(true);
    expect(videoSchema.safeParse({ ...video, thumbnail_url: "javascript:alert(1)" }).success).toBe(false);
    expect(videoSchema.safeParse({ ...video, duration_seconds: 0 }).success).toBe(false);
    const toolkit = { title: "A", slug: "a-b", video_id: null };
    expect(toolkitSchema.parse(toolkit).unlock_rule).toBe("signed_in");
    expect(toolkitSchema.safeParse({ ...toolkit, slug: "../x" }).success).toBe(false);
    expect(toolkitSchema.safeParse({ ...toolkit, unlock_rule: "milestone", is_published: true }).success).toBe(false);
    expect(resourceSchema.safeParse({ toolkit_id: crypto.randomUUID(), title: "A", category: "Other" }).success).toBe(false);
    expect(uploadPathSchema.safeParse(`uploads/${crypto.randomUUID()}.pdf`).success).toBe(true);
    for (const p of ["uploads/../x.pdf", `uploads/${crypto.randomUUID()}.exe`, "seed/x.pdf"]) expect(uploadPathSchema.safeParse(p).success).toBe(false);
    expect(uploadRequestSchema.safeParse({ file_name: "a.pdf", file_size: 26 * 1024 * 1024 }).success).toBe(false);
    const beat = { video_id: crypto.randomUUID(), session_id: null, position: 1, playing: true };
    expect(heartbeatSchema.safeParse(beat).success).toBe(true);
    for (const position of [-1, NaN, Infinity, "5"]) expect(heartbeatSchema.safeParse({ ...beat, position }).success).toBe(false);
    expect(quizSchema.safeParse({ is_active: true, passing_score: 60, questions: [] }).success).toBe(false);
    expect(quizSchema.safeParse({ is_active: true, passing_score: 60, questions: [{ question: "q", options: ["a", "b"], correct_index: 2 }] }).success).toBe(false);
  });
});
