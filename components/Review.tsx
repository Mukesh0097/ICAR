import { Check, ChevronDown, ExternalLink, TriangleAlert, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { LABELS, type QuestionSnapshot } from "@/lib/types";
import { cn } from "@/lib/utils";

const letter = (i: number) => "ABCD"[i];

export function Source({ q }: { q: Pick<QuestionSnapshot, "label" | "pyq" | "check"> }) {
  return (
    <span className="flex flex-wrap items-center gap-2 text-xs">
      <Badge>{LABELS[q.label]}</Badge>
      {q.pyq && <a className="inline-flex items-center gap-1 underline" href={q.pyq.sourceUrl} target="_blank" rel="noreferrer">{q.pyq.exam} {q.pyq.year}<ExternalLink className="size-3" /></a>}
      {q.check.status === "doubtful" && <Badge tone="warning"><TriangleAlert />Doubtful key{q.check.note ? `: ${q.check.note}` : ""}</Badge>}
    </span>
  );
}

export const Letter = ({ i, className }: { i: number; className?: string }) =>
  <span className={cn("grid size-6 shrink-0 place-items-center rounded-md border text-xs font-semibold", className)}>{letter(i)}</span>;

export function Answered({ q, selected }: { q: QuestionSnapshot; selected?: number | null }) {
  return (
    <>
      <ul className="mt-3 space-y-2">
        {q.options.map((o, i) => (
          <li key={i} className={cn("flex items-center gap-3 rounded-lg border px-3 py-2 text-sm",
            i === q.answer ? "border-success/50 bg-success/10" : i === selected && "border-danger/50 bg-danger/10")}>
            <Letter i={i} />
            <span className="flex-1">{o}{i === selected && <span className="ml-2 text-xs text-muted-foreground">your answer</span>}</span>
            {i === q.answer ? <Check className="size-4 text-success" aria-label="Correct answer" />
              : i === selected && <X className="size-4 text-danger" aria-label="Wrong" />}
          </li>
        ))}
      </ul>
      <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-sm leading-relaxed">{q.explanation}</p>
    </>
  );
}

/** A native disclosure, so it works without any script. */
export function Reveal({ q }: { q: QuestionSnapshot }) {
  return (
    <details className="group mt-3">
      <summary className="flex w-fit list-none items-center gap-1 text-sm font-medium text-primary [&::-webkit-details-marker]:hidden">
        Show answer<ChevronDown className="size-4 transition-transform group-open:rotate-180" />
      </summary>
      <Answered q={q} />
    </details>
  );
}
