import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vite-plus/test";

const MCP_URL = "https://example.com/mcp";

/** Send one JSON-RPC request to /mcp and return the parsed JSON-RPC response. */
// Returns `any` on purpose: the tests poke into JSON-RPC replies of different shapes.
async function mcpRequest(id: number, method: string, params: unknown): Promise<any> {
	const response = await exports.default.fetch(MCP_URL, {
		method: "POST",
		headers: {
			"content-type": "application/json",
			accept: "application/json, text/event-stream",
			"mcp-protocol-version": "2025-11-25",
		},
		body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
	});
	expect(response.status).toBe(200);
	const text = await response.text();
	// The handler may answer as plain JSON or as one Server-Sent Event.
	const json = text.trimStart().startsWith("{")
		? text
		: text
				.split("\n")
				.filter((line) => line.startsWith("data:"))
				.map((line) => line.slice(5).trim())
				.join("");
	return JSON.parse(json);
}

// The first request also loads the Worker, which can take a few seconds on a cold start.
describe("learn-mcp-step-01", { timeout: 30_000 }, () => {
	it("lists greet and get_time", async () => {
		const reply = await mcpRequest(1, "tools/list", {});
		const names = reply.result.tools.map((tool: { name: string }) => tool.name);
		expect(names).toEqual(expect.arrayContaining(["greet", "get_time"]));
	});

	it("keeps no state between 20 concurrent requests", async () => {
		const names = Array.from({ length: 20 }, (_, i) => `User-${i}`);
		// Fire all 20 at once, so any state shared between requests would show up.
		const replies = await Promise.all(
			names.map((name, i) =>
				mcpRequest(i + 100, "tools/call", { name: "greet", arguments: { name } }),
			),
		);
		replies.forEach((reply, i) => {
			expect(reply.id).toBe(i + 100);
			expect(reply.result.structuredContent.greeting).toBe(
				`Hello, ${names[i]}! Welcome to Stockroom.`,
			);
		});
	});

	it("returns a recoverable error for an unknown time zone", async () => {
		const reply = await mcpRequest(200, "tools/call", {
			name: "get_time",
			arguments: { timezone: "Mars/Base" },
		});
		expect(reply.result.isError).toBe(true);
	});
});
