import { LABELS, type QuestionSnapshot } from "@/lib/types";

const letter = (i: number) => "ABCD"[i];

export function Source({ q }: { q: Pick<QuestionSnapshot, "label" | "pyq" | "check"> }) {
  return (
    <span className="flex flex-wrap items-center gap-2 text-xs">
      <span className="tag">{LABELS[q.label]}</span>
      {q.pyq && <a className="underline" href={q.pyq.sourceUrl} target="_blank" rel="noreferrer">{q.pyq.exam} {q.pyq.year}</a>}
      {q.check.status === "doubtful" && <span className="tag text-amber-600">Doubtful key{q.check.note ? `: ${q.check.note}` : ""}</span>}
    </span>
  );
}

export function Answered({ q, selected }: { q: QuestionSnapshot; selected?: number | null }) {
  return (
    <>
      <ul className="mt-2 space-y-1">
        {q.options.map((o, i) => (
          <li key={i} className={`rounded-lg px-2 py-1 ${i === q.answer ? "bg-green-500/15" : i === selected ? "bg-red-500/15" : ""}`}>
            {letter(i)}. {o}{i === q.answer && " ✓"}{i === selected && " (your answer)"}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm">{q.explanation}</p>
    </>
  );
}
