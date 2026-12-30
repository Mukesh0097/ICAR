# Gap analysis and plan against the master spec

Audited on 30 December 2026.

## What exists
- Next.js, TypeScript, MongoDB (Mongoose). Content is JSON in `content/`, seeded on each production build.
- 112 topics (paper → subject → unit → topic), topic notes, 6,137 four-option questions.
- Timed tests with negative marking, wrong-answer re-practice, per-topic completion status, performance page, backup.

## Gaps

| Area | Spec asks | Now |
|---|---|---|
| Syllabus | Verified official source, T-3 and T-4 mapped separately, versions, subtopics | Paraphrased from a scanned PDF, one shared mapping, no versions, no subtopics |
| Chapters | Textbook depth | 95 to 895 words per topic (median 268); 59 topics are under 300 words |
| References | Bibliography per topic, verification status | None |
| Explanations | Meaningful for every answer | Was 1,189 questions that only restated the answer ("The answer is X."), now rewritten (AI-written, not checked against sources). Many other explanations are still very short |
| PYQs | Verified, with exam, year, paper, question number, key | None |
| Categories | PYQ, adapted, exam-pattern, conceptual | Everything is "practice" |
| Difficulty | Four levels | Three, set by the generator |
| Verification | Source-based | 36 questions checked by hand, the rest self-checked by AI |
| Topic page | Learn, revision, important points, PYQs, practice, tests; contents, bookmarks, search | Notes, practice, exam types |
| Revision centre | Notes, flashcards, spaced revision | Wrong-answer list only |
| Analytics | Difficulty-wise results, recommendations | Subject and topic accuracy, weak topics |
| Planner | Daily and weekly targets, schedule | None |
| Pipeline | Source-based generation with review states | Hand-run scripts, no review states |

## Plan
Each phase ships with tests.

1. **Foundation:** content status, sources and question provenance in the data model, enforced by `check-content`.
2. **Study tools:** topic tabs, contents, previous/next, bookmarks, search, revision centre with spaced revision.
3. **Practice and analytics:** quick quizzes from the whole topic bank, difficulty-wise results, recommendations, planner.
4. **Syllabus:** done except subtopics. The official 2026 scheme is recorded in `config/syllabus.ts`; it gives one syllabus
   for both T-3 and T-4, and its ten IT units and four Preliminary subjects match the app.
5. **Content:** rewrite chapters and question explanations subject by subject from cited sources. This is the largest phase by far.

## Deliberate choices
- **MongoDB stays.** The spec also says to follow the existing stack; many-to-many links are stored as ID arrays.
- **Nothing is marked verified** unless a named source was checked against it.
- **No PYQ labels** without the original paper.
