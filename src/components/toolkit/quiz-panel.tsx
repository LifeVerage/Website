"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import type { Quiz } from "@/lib/queries";
import { apiRequest } from "@/lib/client-api";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

type Graded = { score: number; correct: number; total: number; passed: boolean; explanations: string[] | null };

export function QuizPanel({ quiz, available }: { quiz: Quiz; available: boolean }) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Graded | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (quiz.passed && !result) {
    return <p className="flex items-center gap-2 text-success"><Check aria-hidden className="size-5" /> You have passed this quiz.</p>;
  }
  if (!available) {
    return <p className="text-muted-foreground">{quiz.questions.length} short questions open here once you reach the halfway milestone. You need {quiz.passing_score}% to pass and can try more than once.</p>;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (Object.keys(answers).length < quiz.questions.length) return setError("Answer every question first.");
    setBusy(true);
    setError(null);
    const response = await apiRequest<Graded>("/api/learning/quiz", { method: "POST", body: { quiz_id: quiz.id, answers: quiz.questions.map((_, i) => answers[i]) } });
    setBusy(false);
    if (!response.ok) return setError(response.message);
    setResult(response.data);
    if (response.data.passed) router.refresh();
  }

  if (result?.passed) {
    return (
      <div role="status">
        <p className="flex items-center gap-2 font-medium text-success"><Check aria-hidden className="size-5" /> Passed with {result.score}% ({result.correct} of {result.total} correct)</p>
        <ol className="mt-4 space-y-4">
          {quiz.questions.map((q, i) => (
            <li key={i}><p className="font-medium">{q.question}</p>{result.explanations?.[i] && <p className="mt-1 text-sm text-muted-foreground">{result.explanations[i]}</p>}</li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-7">
      {quiz.questions.map((q, i) => (
        <fieldset key={i}>
          <legend className="mb-3 font-medium">{i + 1}. {q.question}</legend>
          <RadioGroup
            className="gap-2"
            value={answers[i] === undefined ? "" : String(answers[i])}
            onValueChange={(v) => { setAnswers((a) => ({ ...a, [i]: Number(v) })); setError(null); }}
          >
            {q.options.map((option, j) => (
              <label key={j} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-4 py-2.5 text-sm transition-colors hover:border-input has-data-[state=checked]:border-brass">
                <RadioGroupItem value={String(j)} /> {option}
              </label>
            ))}
          </RadioGroup>
        </fieldset>
      ))}
      {result && <p role="status" className="text-sm">You scored {result.score}% and need {quiz.passing_score}%. Review the video and try again.</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />} Check my answers</Button>
    </form>
  );
}
