import { z } from "zod";
import { CATEGORIES, FILE_TYPES, MAX_FILE_BYTES } from "./constants";

const text = (max: number) => z.string().trim().max(max);
const optionalHttps = z
  .union([z.literal(""), z.url({ protocol: /^https$/, message: "must be an https:// link" }).max(500)])
  .nullish()
  .transform((v) => v || null);

/** Accepts a bare 11-character ID or any normal YouTube link. */
export function parseYouTubeId(input: string): string | null {
  const value = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value;
  try {
    const url = new URL(value.startsWith("http") ? value : `https://${value}`);
    const host = url.hostname.replace(/^(www|m|music)\./, "");
    let id: string | null | undefined;
    if (host === "youtu.be") id = url.pathname.split("/")[1];
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      id = url.searchParams.get("v") ?? url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1];
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export const videoSchema = z.object({
  youtube_video_id: z.string().transform((v, ctx) => {
    const id = parseYouTubeId(v);
    if (!id) {
      ctx.addIssue({ code: "custom", message: "enter a YouTube link or an 11-character video ID" });
      return z.NEVER;
    }
    return id;
  }),
  title: text(200).min(1, "is required"),
  description: text(5000).default(""),
  thumbnail_url: optionalHttps,
  duration_seconds: z.number().int().min(1, "is required").max(86400),
  is_published: z.boolean().default(false),
});

export const toolkitSchema = z
  .object({
    title: text(160).min(1, "is required"),
    slug: text(80).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "use lowercase letters, numbers and single hyphens"),
    description: text(5000).default(""),
    video_id: z.uuid().nullable(),
    unlock_rule: z.enum(["milestone", "signed_in", "lead_youtube"]).default("signed_in"),
    is_published: z.boolean().default(false),
  })
  .refine((t) => !t.is_published || t.video_id || t.unlock_rule !== "milestone", {
    message: "choose a video before publishing, or choose another unlock rule",
    path: ["video_id"],
  });

export const leadSchema = z.object({
  full_name: text(120).min(2, "please enter your name"),
  email: z.string().trim().toLowerCase().email("please enter a valid email address").max(320),
  phone: text(30)
    .min(7, "please enter a valid phone number")
    .regex(/^[0-9+\-\s().]{7,30}$/, "please enter a valid phone number"),
  toolkit_id: z.uuid().optional(),
});

export const resourceSchema = z.object({
  toolkit_id: z.uuid(),
  title: text(160).min(1, "is required"),
  description: text(2000).default(""),
  preview_points: z.array(text(200).min(1)).max(12).default([]),
  thumbnail_url: optionalHttps,
  category: z.enum(CATEGORIES),
});

export const uploadRequestSchema = z.object({
  file_name: z.string().min(1).max(255),
  file_size: z.number().int().positive().max(MAX_FILE_BYTES, "must be 25 MB or smaller"),
});

export const uploadPathSchema = z
  .string()
  .regex(new RegExp(`^uploads/[0-9a-f-]{36}\\.(${FILE_TYPES.join("|")})$`), "is not a valid upload");

export const quizSchema = z.object({
  is_active: z.boolean(),
  passing_score: z.number().int().min(1).max(100),
  questions: z
    .array(
      z
        .object({
          question: text(500).min(1, "is required"),
          options: z.array(text(300).min(1, "is required")).min(2).max(6),
          correct_index: z.number().int().min(0),
          explanation: text(1000).default(""),
        })
        .refine((q) => q.correct_index < q.options.length, "choose the correct option"),
    )
    .max(30),
}).refine((q) => !q.is_active || q.questions.length > 0, { message: "add a question before turning the quiz on", path: ["questions"] });

export const heartbeatSchema = z.object({
  video_id: z.uuid(),
  session_id: z.uuid().nullable(),
  position: z.number().finite().min(0).max(86400),
  playing: z.boolean(),
  playback_rate: z.number().finite().min(0.1).max(4).default(1),
});

export const quizSubmitSchema = z.object({
  quiz_id: z.uuid(),
  answers: z.array(z.number().int().min(0).max(10)).min(1).max(30),
});

export const userUpdateSchema = z
  .object({
    role: z.enum(["user", "admin"]).optional(),
    account_status: z.enum(["active", "suspended"]).optional(),
    grant_toolkit_id: z.uuid().optional(),
    revoke_toolkit_id: z.uuid().optional(),
  })
  .refine((v) => Object.values(v).filter((x) => x !== undefined).length === 1, "send exactly one change");
