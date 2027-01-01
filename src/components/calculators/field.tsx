"use client";

import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

export type FieldSpec = {
  label: string;
  min: number;
  max: number;
  step?: number;
  unit?: "$" | "%" | "years" | "months";
  /** Upper end of the slider when it is more useful than the hard maximum. */
  sliderMax?: number;
  integer?: boolean;
  hint?: string;
  slider?: boolean;
};

const describe = (n: number, unit: FieldSpec["unit"]) =>
  unit === "$" ? formatCurrency(n) : unit === "%" ? `${n}%` : unit ? `${n} ${unit}` : String(n);

function validate(text: string, spec: FieldSpec): { value: number | null; error: string | null } {
  const trimmed = text.replace(/,/g, "").trim();
  if (trimmed === "") return { value: null, error: "Enter a number." };
  const value = Number(trimmed);
  if (!Number.isFinite(value)) return { value: null, error: "Use digits only." };
  if (value < spec.min) return { value: null, error: `Enter ${describe(spec.min, spec.unit)} or more.` };
  if (value > spec.max) return { value: null, error: `Enter ${describe(spec.max, spec.unit)} or less.` };
  if (spec.integer && !Number.isInteger(value)) return { value: null, error: "Use a whole number." };
  return { value, error: null };
}

/** Keeps what was typed and the validated number separately, so half-typed input never reaches a formula. */
export function useField(initial: number, spec: FieldSpec) {
  const [text, setText] = useState(String(initial));
  const { value, error } = validate(text, spec);
  return { text, setText, value, error, spec };
}

export function NumberField({ field, className }: { field: ReturnType<typeof useField>; className?: string }) {
  const { text, setText, value, error, spec } = field;
  const id = useId();
  const sliderMax = spec.sliderMax ?? spec.max;
  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-4">
        <Label htmlFor={id} className="text-sm leading-snug">{spec.label}</Label>
        <div className="relative w-36 shrink-0">
          {spec.unit === "$" && <span aria-hidden className="absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground">$</span>}
          <Input
            id={id}
            inputMode="decimal"
            autoComplete="off"
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error || spec.hint ? `${id}-note` : undefined}
            className={cn("nums text-right", spec.unit === "$" && "pl-7", spec.unit && spec.unit !== "$" && (spec.unit === "%" ? "pr-8" : "pr-16"))}
          />
          {spec.unit && spec.unit !== "$" && (
            <span aria-hidden className="absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">{spec.unit}</span>
          )}
        </div>
      </div>
      {spec.slider !== false && (
        <Slider
          className="mt-3 py-2"
          aria-label={spec.label}
          min={spec.min}
          max={sliderMax}
          step={spec.step ?? 1}
          value={[Math.min(value ?? spec.min, sliderMax)]}
          onValueChange={([v]) => setText(String(v))}
        />
      )}
      {(error || spec.hint) && (
        <p id={`${id}-note`} className={cn("mt-1.5 text-xs text-muted-foreground", error && "text-destructive")}>{error ?? spec.hint}</p>
      )}
    </div>
  );
}
