# Step 00 notes: readiness check

Route: On my own
Hours: total 6 (in class and at home together, not split)

## Tool versions

Checked on 2026-12-20 on Windows 11, in `learn-mcp/`:

| Tool | Version | OK? |
| --- | --- | --- |
| Node.js | 24.22.3 (installed with winget, it was missing) | Yes (24.22.1 or later) |
| npm | 11.19.1 | Yes |
| git | 2.55.0 | Yes |
| Cloudflare CLI (`npx cf --version`) | 1.2.0 | Yes |

Also installed: Microsoft Visual C++ Redistributable (Cloudflare's local runtime, workerd, crashed without an up-to-date copy).

## Setup

- Fork: `Zaib526/learn-mcp`, cloned locally, with `upstream` pointing at `panaversity/learn-mcp`.
- Claude project set up with the local `learn-mcp` folder. Claude does not commit or push.
- Bootcamp skills (`build-mcp-server`, `build-mcp-app`, `build-mcpb`) installed globally in `C:\Users\zaibu\.claude\skills\`.

## The seven checks

| Check | Passed? | What I read |
| --- | --- | --- |
| 1. Git and GitHub | Pending: I commit this file, tag `step-00-done` and push in GitHub Desktop | |
| 2. The terminal | Versions: passed (checked 2026-12-20). Environment variable question: reviewed with answers | Answer: an environment variable set with `$env:` lasts only for that PowerShell session, so a new window starts without it |
| 3. Reading TypeScript | Reviewed with answers | Answers in the README's "Check your answers"; to study: book 13.6, 14.4, 14.5, 14.8 |
| 4. HTTP, JSON and APIs | Reviewed with answers. `curl.exe -i` on the GitHub API returned `HTTP/1.1 200 OK`, `Content-Type: application/json; charset=utf-8`, `"default_branch": "main"` | To study: book 14.7 |
| 5. SQL basics | Reviewed with answers (result: one row, Karachi Foods, 500) | To study: book 19.2, 19.3 |
| 6. Keeping secrets safe | Reviewed with answers. `.gitignore` has `.dev.vars`, `.dev.vars.*` and `!.dev.vars.example` (lines 12 to 14) | Locally `.dev.vars`; deployed `cf workers secrets update NEON_URL`; after a leak, rotate the key first. To study: book 14.7, 17.8, field guide F0, F1, F6 |
| 7. Working with Claude in a Claude project | Reviewed with answers. Claude asked the `build-mcp-server` skill which deployment model fits a server that Claude and ChatGPT reach over the internet; it answered "remote HTTP server" without editing any files (2026-12-26) | To study: book 12.1, 12.3, 12.6, 12.8, 16.1 |

"Reviewed with answers" means I read the answers before answering in my own words. I will take these tests again myself and change each row to "Passed" when I can answer without help.

## Reflection

- What I learned: setup
- What was hard and how I got past it: TypeScript; reading the explained answers
- What I will learn next on my own: TypeScript
