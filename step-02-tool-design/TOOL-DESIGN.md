# Bad design vs good design: deleting a note

The bad version is in [examples/bad-tool.ts](examples/bad-tool.ts) (never registered). The good version is `delete_note` in [src/index.ts](src/index.ts).

| | Bad: `notes` | Good: `delete_note` |
| --- | --- | --- |
| Name | `notes`: doesn't say what it does. Clients that search tool names for the user's words ("delete", "remove") may never show it to the model | `delete_note`: a verb and a noun, in the words users say |
| Description | None, so the model guesses | Says what it does, that it can't be undone, when to use it and where to get the ID |
| Input schema | `action: string` and `data: any`: anything passes, so wrong calls fail late or do the wrong thing | One required `id`, checked as a UUID, with a description pointing to `list_notes` |
| One tool or many | One tool for every action, so a harmless list and a permanent delete share one schema and one set of hints | One tool per action, each with its own schema and hints |
| Annotations | None, so the host can't warn the user | `destructiveHint: true`, so Claude and ChatGPT can ask the user to confirm first |
| Output | `"ok"` text only | A short text summary plus `structuredContent` (`deletedId`) that code and widgets can read |
| Errors | Throws `ERR_BAD_ACTION`, which tells the model nothing | Returns `isError: true` with what went wrong and what to do next ("call list_notes to see the IDs") |

**Why the good version gets called correctly more often:** the model never reads our code. It chooses a tool only from its name, description and schema. The good version's name matches the user's words, its description says when to use it, and its schema makes a wrong call fail at once with a message the model can act on. The bad version leaves every one of those decisions to a guess.
