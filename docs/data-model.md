# Data model

The page uses three Artifact runtime capabilities: `db` (shared, persistent), `room` (live, ephemeral), `user` (identity, edit rights).

## db collections

| Path | Shape | Writers |
|---|---|---|
| `meta/session` | `{title, activeId, hidden, locked, showResults, joinUrl}` | editors |
| `questions/<id>` | `{type: "poll"\|"words"\|"scale", prompt, options: string[], scale: {max, minLabel, maxLabel}\|null, order, round}` | editors |
| `responses/<userId>` | `{answers: {<questionId>: {v, round, at}}, at}` | that viewer only |

- `v`: poll → option index; words → up to 3 strings (≤25 chars); scale → integer 1..max.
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

Q&A with upvotes (`qa/<id>` + `qa/<id>/votes/{self}`), quiz mode with correct answers and a leaderboard, CSV export via the `downloads` capability.
