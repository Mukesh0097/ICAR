# ICAR T-3 / T-4 study site (Information Technology)

A single-user study site: syllabus checklist, topic notes, timed tests with negative marking, spaced revision,
bookmarks, search, a weekly study plan and performance tracking. See `docs/gap-analysis.md` for what is still missing.
Next.js (App Router), TypeScript, Tailwind CSS, MongoDB with Mongoose.

## Run locally

Needs Node 20.12 or newer and a MongoDB database.

```bash
npm install
cp .env.example .env.local   # fill in MONGODB_URI and APP_PASSWORD
npm run seed                 # loads content/ into the database
npm run dev                  # http://localhost:3000
```

## MongoDB Atlas 

1. Sign up at https://www.mongodb.com/cloud/atlas and create a **Free (M0)** cluster in Mumbai (ap-south-1).
2. **Database Access**: add a database user with a long password and read/write access.
3. **Network Access**: add `0.0.0.0/0`. Vercel has no fixed IP address, so the database password is your protection.
4. **Connect > Drivers**: copy the connection string, put in the password, and add `/icar` before the `?`.
5. Put it in `.env.local` as `MONGODB_URI`, then run `npm run seed`.

## Deploy to Vercel

1. Sign in at https://vercel.com with GitHub, choose **Add New > Project**, and import this repository.
2. Under **Environment Variables** add `MONGODB_URI` and `APP_PASSWORD` (long; this is the only lock on a public URL).
3. Deploy, open the URL and sign in.

Every production build loads `content/` into the database, so you never seed by hand there. Preview and local builds skip it.
If seeding fails, the build stops with a `[seed] FAILED` line in the build log and the previous deployment stays live.

`vercel.json` runs the functions in Mumbai (`bom1`), next to the database.

## Adding study content

| What | Where |
|---|---|
| Subjects, units, topics | `content/syllabus.json` |
| Notes for a topic | `content/topics/<topic-id>.json` |
| Questions | `content/questions/*.json` |
| Full mocks and PYQ papers | `content/tests.json` |

Each question has one `pool`: `bank` (shown on the topic page), `topic-test`, `subject-test`, `mock` or `pyq`.
Topic and subject tests are built from the pools automatically. Run `npm run check-content`, then `npm run seed`.
Seeding never writes or deletes attempts, progress or the wrong-answer list.

Question labels: `official-pyq` (needs year, exam, source, paper and number), `memory-pyq`, `adapted-pyq` (needs a
reference to the original), `practice`, `conceptual` and `predicted`. Notes carry a `status` and a list of `sources`;
they cannot be `verified` or `published` without one.

The check fails if a PYQ has no source, if a test borrows a question from another pool, if the same question appears
twice, or if a full mock has the wrong number of questions.

## Settings

Marks, timing and negative marking are only in `config/exam.ts`.

## Tests

```bash
npm test
npm run typecheck
```

## What is not done yet

- **Study notes:** all 112 topics are written in depth with 50 or more questions per topic.
- **Questions:** 6137. The first 36 were checked by hand. The rest are AI-drafted and self-checked, with no second review.
- **PYQs:** none. No past papers have been sourced, so no PYQ section or PYQ paper appears.
- **Mocks:** 0 of 10 Prelims and 0 of 10 Mains full mocks. There are two 4-question sample mocks.
- **Deployment:** tested locally against MongoDB 8.0, not yet on Vercel or Atlas.
- **Syllabus:** follows the 2026 ICAR scheme recorded in `config/syllabus.ts`, one syllabus for both T-3 and T-4. Topic
  names are paraphrased from the scanned PDF; General English topic splits are our own. No official subtopic list yet.
- **Sign-in:** wrong passwords are delayed by one second, with no lockout. Use a long password.
