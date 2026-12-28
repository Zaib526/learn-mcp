# Step 03 notes: Resources and Prompts

Live `/mcp` URL: https://learn-mcp-step-03.zaibunnisa82-ai.workers.dev/mcp
Route: On my own
Hours: total 4 (in class and at home together, not split)

## What changed from step 02

The step 02 notes server now offers notes in all three MCP ways. Step 03 has its own Worker, `learn-mcp-step-03`, and its own KV namespace, `learn-mcp-step-03-notes`, so step 02 keeps working while it is graded.

| Feature | Kind | Who decides to use it |
| --- | --- | --- |
| `list_notes`, `get_note`, `create_note`, `delete_note` | Tools | The **model** calls them when the conversation needs them |
| `note://{id}` (one per note, the note's text as plain text) | Resource | The **host app or the person** attaches it to a chat |
| `summarize_notes` (optional `tag`: call, meeting, follow_up or other) | Prompt | The **person** picks it, often from a slash or "+" menu |

- `resources/list` returns up to 100 notes as `note://{id}` entries with the title as the name. `resources/read` returns the note's text, wrapped in `<note_text>` and labelled as data, the same way `get_note` does. An unknown or deleted note gives a "resource not found" error.
- `create_note` and `delete_note` send `notifications/resources/list_changed` through the handler's `notify.resourcesChanged()`, so a client that is listening can refresh its list of notes.
- `summarize_notes` returns one user message. It tells the model to page through `list_notes`, filter by the tag, read each note with `get_note` or its attached resource, and summarize by customer. A tag that isn't one of the four categories is refused.

## Run, test and deploy

```powershell
npm install
npm run dev         # MCP endpoint: http://localhost:5173/mcp
npm test            # 8 tests: tools, the create/list/read/delete loop, paging, errors, concurrency, resources, the prompt
npm run typecheck   # cf workers types && tsc
npm run deploy      # cf deploy
```

## Watching the list-changed notification

The notification only reaches a client that has a `subscriptions/listen` stream open **on the same copy of the handler**. The handler keeps listeners in an in-process event bus, which lives in one Worker isolate's memory. On Cloudflare, the request that creates a note may run in a different isolate, or a different data centre, from the one holding the stream, so a deployed listener can miss it. That is fine for this step: the notification is only a hint to refresh, the notes themselves are always read from KV, and a client that misses it still sees the change the next time it lists resources. A shared bus, for example a Durable Object, would deliver it everywhere. That is step 11's topic.

Locally, `npm run dev` runs one isolate, so you can watch it arrive. In Git Bash, with the dev server running:

```bash
META='"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28","io.modelcontextprotocol/clientInfo":{"name":"curl","version":"1.0"},"io.modelcontextprotocol/clientCapabilities":{}}'

# 1. In one terminal: hold a listen stream open (it prints events as they arrive)
curl -N http://localhost:5173/mcp -H "content-type: application/json" -H "accept: application/json, text/event-stream" -H "mcp-protocol-version: 2026-07-28" -H "mcp-method: subscriptions/listen" -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"subscriptions/listen\",\"params\":{$META,\"notifications\":{\"resourcesListChanged\":true}}}"

# 2. In a second terminal (set META there too): create a note while the stream is open
curl http://localhost:5173/mcp -H "content-type: application/json" -H "accept: application/json, text/event-stream" -H "mcp-protocol-version: 2026-07-28" -H "mcp-method: tools/call" -H "mcp-name: create_note" -d "{\"jsonrpc\":\"2.0\",\"id\":2,\"method\":\"tools/call\",\"params\":{$META,\"name\":\"create_note\",\"arguments\":{\"title\":\"Demo note\",\"body\":\"Made-up note for the listen demo.\"}}}"
```

What I saw on the listen stream (27 December 2026): first `notifications/subscriptions/acknowledged`, then `notifications/resources/list_changed` as soon as the note was created.

## Why MCP prompts are rarely used, and how a skill differs

Prompts need a person to find and pick them in each app's menu, and clients show them in different places, or not at all. So most people never see them, and the model can't use one on its own when it would help. A prompt is also fixed text that is fetched only at the moment it is picked.

A skill served over MCP (step 10) is picked by the **model**, not the person. Only its short description is loaded at first, and the full instructions load only when the task needs them. Because the model chooses it from the description, it works the same way in any client that supports skills, without anyone opening a menu. That makes skills the better way to ship reusable know-how. This server keeps one small prompt so the primitive is understood.

## Tool, resource or prompt? A review of every feature

- **`list_notes`, `get_note`: tools.** The model needs them in the middle of a task, for example to find a note's ID before reading or deleting it. They stay tools. `get_note` overlaps with the `note://{id}` resource on purpose: the tool is for the model, the resource is for the person attaching a note.
- **`create_note`, `delete_note`: tools.** They change data, so they must be tools, with annotations the host uses to ask before deleting. A resource must never change anything.
- **`note://{id}`: resource.** It is plain data with a fixed address that a person attaches as context. Nothing about it needs the model to decide.
- **`summarize_notes`: prompt.** A manager picks it to start a weekly summary, so it is a person-chosen template. It belongs here, but in step 10 it would be better as a skill the model can load without being asked.
- **What could move:** nothing needs to move now. Later, a "this week's notes" view could be a resource template with a date in its address, and the summary procedure could become a skill.

## How to try it in each app

The step 03 connector address is the live URL above.

- **claude.ai or Claude Desktop:** add it as a custom connector. On the Free plan, remove the step 02 connector first. To attach a note, use the "+" button in the message box, open the connector and choose a note. To run the prompt, use the same "+" menu (or type `/`) and pick "Summarize my notes".
- **ChatGPT:** add it in Plugins with the same URL. ChatGPT mainly uses tools. If it doesn't show resources or prompts, write down what it does show.
- **The MCP Inspector:** run `npx @modelcontextprotocol/inspector`, connect with Streamable HTTP to the URL, then open the **Resources** tab (list, then read a `note://` entry) and the **Prompts** tab (get `summarize_notes`, with or without `tag`).

## Test results

**MCP Inspector (v2.21.0), 28 December 2026, against the live URL:**

- `inspector-resource.png`: the Resources tab lists both Karachi Foods notes and the "Account note" template. Reading `note://07f30b11-…` returns the note's text, wrapped in `<note_text>`.
- `inspector-prompt.png`: the Prompts tab shows "Summarize my notes". Running it with `tag` = `call` returns the user message that tells the model to use `list_notes`, `get_note` and the `note://` resources.
- Claude: the step 03 connector saved the Karachi Foods notes through `create_note` (27 and 28 December). `claude.png` shows Claude using `learn-mcp-step-03` to read both notes and report their contents.
- **ChatGPT (28 December 2026):** with the step 03 connector added in Plugins, ChatGPT used the notes tools to find and read both Karachi Foods notes in full (`chatgpt.png` shows note 1 and `chatgpt-note-2.png` shows note 2). It did not show the `note://` resources or the `summarize_notes` prompt anywhere I could find, so ChatGPT reaches the notes only through tools today. Both were checked in the MCP Inspector instead (`inspector-resource.png`, `inspector-prompt.png`).

## Practice

Practice:

## Reflection

- What I learned: how to add and save data
- What was hard and how I got past it: adding and saving data; I got past it with AI help
- What I will learn next on my own: build an MCP app
