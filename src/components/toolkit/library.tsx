"use client";

import { useDeferredValue, useState } from "react";
import { Search } from "lucide-react";
import type { Toolkit } from "@/lib/queries";
import { CATEGORIES } from "@/lib/constants";
import { Empty } from "@/components/site/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ResourceRow } from "./resource-row";
import { ToolkitCard } from "./toolkit-card";

const ALL = "All categories";

export function Library({ toolkits, unlockedIds }: { toolkits: Toolkit[]; unlockedIds: string[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(ALL);
  const words = useDeferredValue(query).toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (...text: string[]) => words.every((w) => text.join(" ").toLowerCase().includes(w));
  const filtering = words.length > 0 || category !== ALL;

  const resources = toolkits
    .flatMap((t) => t.resources.map((resource) => ({ resource, toolkit: t })))
    .filter(({ resource: r, toolkit: t }) => (category === ALL || r.category === category) && matches(r.title, r.description, r.category, r.file_type, t.title));
  const shownToolkits = filtering
    ? toolkits.filter((t) => matches(t.title, t.description, t.video?.title ?? "") && (category === ALL || t.resources.some((r) => r.category === category)))
    : toolkits;
  const used = new Set(toolkits.flatMap((t) => t.resources.map((r) => r.category)));

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search aria-hidden className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" aria-label="Search toolkits and resources" placeholder="Search toolkits and resources" className="pl-10" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger aria-label="Category" className="w-full sm:w-60"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{ALL}</SelectItem>
            {CATEGORIES.map((c) => <SelectItem key={c} value={c} disabled={!used.has(c)}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {shownToolkits.length === 0 && resources.length === 0 ? (
        <div className="mt-10">
          <Empty title="Nothing matches that search" action={<Button variant="outline" onClick={() => { setQuery(""); setCategory(ALL); }}>Clear search</Button>}>
            Try a shorter word, or choose another category.
          </Empty>
        </div>
      ) : (
        <>
          {shownToolkits.length > 0 && (
            <section className="mt-10" aria-label="Toolkits">
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{shownToolkits.map((t) => <ToolkitCard key={t.id} toolkit={t} />)}</div>
            </section>
          )}
          {resources.length > 0 && (
            <section className="mt-16">
              <h2 className="text-2xl">{filtering ? `Matching resources (${resources.length})` : "Every resource"}</h2>
              <ul className="mt-4 border-t">
                {resources.map(({ resource, toolkit }) => (
                  <ResourceRow key={resource.id} resource={resource} unlocked={unlockedIds.includes(toolkit.id)} toolkit={{ title: toolkit.title, slug: toolkit.slug }} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </>
  );
}
