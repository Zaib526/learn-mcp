# Step 01 notes

Live `/mcp` URL: _not deployed yet (add it here after `cf deploy`)_

## What this server is

A minimal remote MCP server on Cloudflare Workers with two read-only tools:

- `greet`: takes a required `name` and returns a greeting.
- `get_time`: takes an optional IANA `timezone` (for example `Asia/Karachi`) and returns the current time; an unknown zone returns a clear, recoverable error.

`src/index.ts` creates the `createMcpHandler` once at module level. On every request it calls `createServer()`, which builds a fresh `McpServer` and registers the tools, so no request data is kept between requests.

## Files

- `src/index.ts`: the Worker and the MCP server (Zod 4 schemas for every input and output).
- `cloudflare.config.ts`: Worker name `learn-mcp-step-01`, compatibility date 2026-12-20 (UTC), logs and traces on.
- `vite.config.ts`: builds the Worker with Cloudflare's Vite plugin.
- `vitest.config.ts` and `test/index.test.ts`: tests that run inside the Workers runtime.
- `tsconfig.json`: TypeScript 7, type-check only (`noEmit`), `moduleResolution: "bundler"`.

## Run, test and deploy

```powershell
npm install
npm run dev         # local server at http://localhost:8787/mcp
npm test            # 3 tests, including 20 concurrent greet calls
npm run typecheck   # cf workers types && tsc
npm run deploy      # cf deploy (needs npx cf auth login first)
```

Inspect locally: run `npx @modelcontextprotocol/inspector`, choose **Streamable HTTP**, enter `http://localhost:8787/mcp` and click **Connect**.

## Why the McpServer is built inside the factory

A Worker isolate serves many requests at once, and anything at module level lives as long as the isolate. If one `McpServer` were created at module level, concurrent requests would share it and its in-flight request state, so one user's reply could carry another user's data. The 20-concurrent-requests test checks that each reply has its own name.

## Practice answers

Practice: _(write your 15 answers here before opening the answers)_

## Reflection

- What I learned:
- What was hard and how I got past it:
- What I will learn next on my own:
