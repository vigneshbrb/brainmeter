# Data model

The page uses three Artifact runtime capabilities: `db` (shared, persistent), `room` (live, ephemeral), `user` (identity, edit rights).

## db collections

| Path | Shape | Writers |
|---|---|---|
| `meta/session` | `{title, activeId, hidden, locked, showResults, joinUrl}` | editors |
| `questions/<id>` | `{type: "poll"\|"words"\|"scale"\|"qa", prompt, options: string[], scale: {max, minLabel, maxLabel}\|null, order, round, mod?: {answered: {<entryKey>: 1}, hidden: {<entryKey>: 1}}}` | editors |
| `responses/<userId>` | `{answers: {<questionId>: {v, round, at}}, asks: {<entryId>: {qid, round, text, at}}, votes: {<entryKey>: 1}, at}` | that viewer only |

- `v`: poll → option index; words → up to 3 strings (≤25 chars); scale → integer 1..max.
- Q&A: an audience question lives in its author's `asks`; its `entryKey` is `<userId>:<entryId>`. Upvotes live in each voter's `votes`, so one vote per person per entry is enforced by the data shape. Presenters moderate through `questions/<id>.mod` (answered / hidden). Max 5 asks per person per round, 200 chars. Own questions cannot be upvoted. Authors stay anonymous on screen.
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

Quiz mode with correct answers and a leaderboard, CSV export via the `downloads` capability.
