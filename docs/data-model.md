# Data model

The page uses four Artifact runtime capabilities: `db` (shared, persistent), `room` (live, ephemeral), `user` (identity, edit rights, and with scope `profile` real display names), `downloads` (presenter CSV export; the button shows only for editors).

## db collections

| Path | Shape | Writers |
|---|---|---|
| `meta/session` | `{title, activeId, hidden, locked, showResults, joinUrl, startedAt, board, presentationId}` | editors |
| `presentations/<pid>` | `{name, date: "YYYY-MM-DD", createdAt}` | editors |
| `questions/<id>` | `{type: "poll"\|"words"\|"scale"\|"qa"\|"quiz"\|"leaderboard", prompt, options: string[], scale: {max, minLabel, maxLabel}\|null, quiz: {correct, limit}\|null, pid, order, round, mod?: {answered: {<entryKey>: 1}, hidden: {<entryKey>: 1}}}` | editors |
| `responses/<userId>` | `{name?, answers: {<questionId>: {v, round, at, ms?}}, asks: {<entryId>: {qid, round, text, at}}, votes: {<entryKey>: 1}, at}` | that viewer only |

- `v`: poll / quiz → option index; words → up to 3 strings (≤25 chars); scale → integer 1..max.
- Q&A: an audience question lives in its author's `asks`; its `entryKey` is `<userId>:<entryId>`. Upvotes live in each voter's `votes`, so one vote per person per entry is enforced by the data shape. Presenters moderate through `questions/<id>.mod` (answered / hidden). Max 5 asks per person per round, 200 chars. Own questions cannot be upvoted. Authors stay anonymous on screen.
- Quiz: `quiz.correct` = option index, `quiz.limit` = 10/20/30/60 s. `ms` = time from the phone first showing the question to the tap (measured on the phone; no shared clock). Points: correct → `round(1000 - 500 * ms/limit)`, wrong or later than limit+1 s → 0. Changing `correct` rescores live. `name` = optional nickname (≤24 chars) offered before the first quiz answer; shown on stage and phones ("Anonymous player" if skipped).
- Winners panel (presenter only, under the stage on quiz and leaderboard slides): rank, real claude.ai name, nickname, correct, points. Real names come from `user.profiles(ids)` at render time and are never stored. Only editors call it. Viewers outside the organization, or with names withheld by policy, show as "Not available".
- Leaderboard: computed client-side from every response doc: sum of quiz points over all `quiz` questions at their current round; ties broken by total answer time. `leaderboard` questions are slides (no answers): stage shows top 10, phones show own rank. `session.board` swaps a quiz question's stage to the leaderboard. `session.startedAt` (presenter clock) drives the stage countdown and resets each phone's timer; `locked` ends the timer.
- Presentations: every question carries `pid`; questions without one belong to the virtual presentation `legacy` (create a `presentations/legacy` doc to name it). `session.presentationId` (default `legacy`) is the live one: the stage, editor, phones and leaderboard only see its questions. "New presentation" can copy another's questions with fresh ids and round 1, so answers never mix across weeks. Answers stay in each viewer's `responses/<uid>` keyed by question id; at ~1–2 KB per person per week the 256 KiB document limit lasts roughly two years before old answers need pruning.
- CSV (Presentations → Results → Download CSV): presentation header, leaderboard (rank, real name, nickname, correct, answered, points), then one row per option / word / rating / Q&A entry. Viewer text starting with = + - @ is prefixed with ' so spreadsheets don't run it.
- `round`: "Clear responses" increments `question.round`. Answers with an older round are ignored, so nobody needs to delete other people's documents.
- One response document per viewer keeps the store far below the 5,000-document cap.

## Access rules (declared at publish)

```json
[
  {"path": "", "read": "view", "write": "admin"},
  {"path": "responses", "read": "view", "write": "admin"},
  {"path": "responses/{self}", "write": "interact"}
]
```

Everyone reads everything (live results). Only editors change the session and questions. Each viewer writes only their own response document.

## room

- Topic `reaction` (open to `interact`): `{k: "love"|"agree"|"wow"}`. Floats an icon on the presenter stage. Not stored.
- Presence: `{role: "presenter"|"audience"}`. Peer count drives the "here" pill and the "In the room" counter.

## Roadmap ideas

Team quizzes, CSV export via the `downloads` capability.
