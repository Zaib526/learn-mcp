# Step 02 notes

Live `/mcp` URL: https://learn-mcp-step-02.zaibunnisa82-ai.workers.dev/mcp
Route: On my own
Hours: total 1.5 (in class and at home together, not split)

## What changed from step 01

The `greet` and `get_time` demo tools are replaced by a notes toolset for Stockroom's sales reps, stored in Workers KV (namespace `learn-mcp-step-02-notes`, bound as `NOTES`):

| Tool | What it does | Annotations |
| --- | --- | --- |
| `list_notes` | Lists note titles, 10 at a time, with a `nextCursor` for more | `readOnlyHint` |
| `get_note` | Reads one note's full text by ID | `readOnlyHint` |
| `create_note` | Saves a note (title, body, category: call, meeting, follow_up or other) | not read-only, not destructive |
| `delete_note` | Permanently deletes one note by ID | `destructiveHint`, `idempotentHint` |

Every tool returns a short text summary plus `structuredContent`, and every failure (unknown ID, bad input) returns `isError: true` with what to do next instead of throwing. `get_note` wraps the note's text in `<note_text>` and labels it as data, so instructions hidden in a note aren't followed.

**Why not memory?** Cloudflare runs many copies of the Worker, and any copy can answer the next call. A note kept in one copy's memory would be missing when another copy answers, and lost when the copy shuts down. KV is shared by every copy. It is eventually consistent (a change can take up to a minute to reach other regions), which is fine for notes.

Bad vs good design: see [TOOL-DESIGN.md](TOOL-DESIGN.md) and [examples/bad-tool.ts](examples/bad-tool.ts).

## Run, test and deploy

```powershell
npm install
npm run dev         # MCP endpoint: the printed URL + /mcp (usually http://localhost:5173/mcp)
npm test            # 6 tests: tools and annotations, full create/list/read/delete, paging, errors, wrong cursor, 20 concurrent creates
npm run typecheck   # cf workers types && tsc
npm run deploy      # cf deploy
```

## Tool-selection test prompts

Try each in a new chat in Claude and in ChatGPT with only this step's connector switched on. None of them names a tool.

1. "Jot down that I called Ali at Karachi Foods and he wants a price list by Friday." → `create_note`
2. "What notes do I have so far?" → `list_notes`
3. "Show me everything in the Karachi Foods note." → `list_notes`, then `get_note`
4. "That price list note is done now, please get rid of it." → `list_notes`, then `delete_note` (the host should ask you to confirm)
5. "Remind me to follow up with Lahore Traders next Tuesday about their late payment." → `create_note` with category `follow_up`

**Tested on 26 December 2026:**

- Claude (`claude.png`): "Jot down that I called Ali at Karachi Foods..." → Claude used `create_note` ("Save a new account note") and saved a call note.
- ChatGPT (`chatgpt.png`): "Jot down that I met Sara at Multan Textiles and she wants a product demo on Monday." → saved a meeting note. Checked on the server: the note was created at 12:02 UTC. An earlier ChatGPT try with the Karachi Foods prompt said "saved", but no new note reached the server, so check the store, not only the reply.
- ChatGPT, 27 December 2026 (`chatgpt-list-notes.png`): "What notes do I have so far?" → used `list_notes` ("Listed saved account notes") and showed the 3 saved notes.

If a tool is never picked, put the user's words into the start of its description (for example add "remove" or "erase" to `delete_note`, or "jot down" and "log" to `create_note`).

## Practice answers

Practice: questions 1 to 15 reviewed with answers, not attempted.

## Reflection

- What I learned: that "saved" must be checked on the server
- What was hard and how I got past it: adding the connector; I got past it through AI
- What I will learn next on my own: MCP apps
