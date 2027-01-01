import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin, rateLimit, readJson, route, visitorKey } from "@/lib/api";
import { getProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { answerFromKnowledgeBase, MARCUS_SYSTEM_PROMPT } from "@/lib/marcus-kb";

const schema = z.object({
  question: z.string().trim().min(3, "Please enter a question.").max(800),
  country: z.enum(["US", "CA"]).default("US"),
});

export const POST = route(async (request) => {
  assertSameOrigin(request);
  await rateLimit(`marcus:${visitorKey(request)}`, 20, 600);
  const { question, country } = await readJson(request, schema);
  const profile = await getProfile();

  const kb = answerFromKnowledgeBase(question, country);
  let answer = kb.answer;
  let provider = "knowledge_base";

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (apiKey) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.3,
          max_tokens: 350,
          messages: [
            { role: "system", content: `${MARCUS_SYSTEM_PROMPT}\nUser country context: ${country === "CA" ? "Canada (CAD)" : "United States (USD)"}.` },
            { role: "user", content: question },
          ],
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (res.ok) {
        const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        const text = data.choices?.[0]?.message?.content?.trim();
        if (text) {
          answer = text;
          provider = "openai";
        }
      }
    } catch {
      // Fallback cleanly to verified LifeVerage Knowledge Base
    }
  }

  await db
    .run("insert into ai_conversations (id, user_id, country, question, answer, provider) values (?, ?, ?, ?, ?, ?)", [
      randomUUID(),
      profile?.id ?? null,
      country,
      question,
      answer,
      provider,
    ])
    .catch(() => null);

  return NextResponse.json({ answer, links: kb.links, provider });
});
