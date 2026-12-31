"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { SaveBar, SwitchField, TextField, useSave } from "./form";

type Question = { question: string; options: string[]; correct_index: number; explanation: string };
export type QuizDraft = { is_active: boolean; passing_score: number; questions: Question[] };

const blank = (): Question => ({ question: "", options: ["", ""], correct_index: 0, explanation: "" });

export function QuizEditor({ toolkitId, initial }: { toolkitId: string; initial: QuizDraft | null }) {
  const { busy, error, save } = useSave();
  const [quiz, setQuiz] = useState<QuizDraft>(initial ?? { is_active: false, passing_score: 60, questions: [] });
  const edit = (i: number, patch: Partial<Question>) => setQuiz((q) => ({ ...q, questions: q.questions.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));

  return (
    <form className="max-w-2xl space-y-6" onSubmit={(e) => { e.preventDefault(); void save(`/api/admin/toolkits/${toolkitId}/quiz`, "PUT", quiz); }}>
      <SwitchField label="Quiz is on" checked={quiz.is_active} onChecked={(is_active) => setQuiz({ ...quiz, is_active })} />
      <div className="max-w-40"><TextField label="Score to pass (%)" type="number" min={1} max={100} value={quiz.passing_score || ""} onValue={(v) => setQuiz({ ...quiz, passing_score: Math.round(Number(v)) })} required /></div>
      {quiz.questions.map((q, i) => (
        <fieldset key={i} className="space-y-4 rounded-lg border p-5">
          <legend className="px-2 font-display font-semibold">Question {i + 1}</legend>
          <TextField label="Question" value={q.question} onValue={(question) => edit(i, { question })} maxLength={500} required />
          <div>
            <p className="mb-2 text-sm font-medium">Options (select the correct one)</p>
            <RadioGroup value={String(q.correct_index)} onValueChange={(v) => edit(i, { correct_index: Number(v) })} className="gap-2">
              {q.options.map((option, j) => (
                <div key={j} className="flex items-center gap-3">
                  <RadioGroupItem value={String(j)} aria-label={`Option ${j + 1} is correct`} />
                  <Input value={option} aria-label={`Option ${j + 1}`} maxLength={300} required onChange={(e) => edit(i, { options: q.options.map((o, k) => (k === j ? e.target.value : o)) })} />
                  <Button type="button" variant="ghost" size="icon" aria-label={`Remove option ${j + 1}`} disabled={q.options.length <= 2} onClick={() => edit(i, { options: q.options.filter((_, k) => k !== j), correct_index: q.correct_index === j ? 0 : q.correct_index > j ? q.correct_index - 1 : q.correct_index })}><X /></Button>
                </div>
              ))}
            </RadioGroup>
            {q.options.length < 6 && <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => edit(i, { options: [...q.options, ""] })}><Plus /> Add option</Button>}
          </div>
          <TextField label="Explanation shown after passing" value={q.explanation ?? ""} onValue={(explanation) => edit(i, { explanation })} maxLength={1000} />
          <Button type="button" variant="ghost" size="sm" onClick={() => setQuiz({ ...quiz, questions: quiz.questions.filter((_, j) => j !== i) })}>Remove question {i + 1}</Button>
        </fieldset>
      ))}
      {quiz.questions.length < 30 && <Button type="button" variant="outline" onClick={() => setQuiz({ ...quiz, questions: [...quiz.questions, blank()] })}><Plus /> Add question</Button>}
      <SaveBar busy={busy} error={error} label="Save quiz" />
    </form>
  );
}
