import { env, exports } from "cloudflare:workers";
import { describe, expect, it, vi } from "vite-plus/test";

const MCP_URL = "https://example.com/mcp";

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

const call = (id: number, name: string, args: object) =>
	mcpRequest(id, "tools/call", { name, arguments: args }).then((reply) => reply.result);

// The first request also loads the Worker, which can take a few seconds on a cold start.
describe("learn-mcp-step-03 notes", { timeout: 30_000 }, () => {
	it("lists the four notes tools with the right annotations", async () => {
		const { result } = await mcpRequest(1, "tools/list", {});
		const byName = Object.fromEntries(
			result.tools.map((tool: { name: string }) => [tool.name, tool]),
		);
		expect(Object.keys(byName).sort()).toEqual([
			"create_note",
			"delete_note",
			"get_note",
			"list_notes",
		]);
		expect(byName.list_notes.annotations.readOnlyHint).toBe(true);
		expect(byName.get_note.annotations.readOnlyHint).toBe(true);
		expect(byName.delete_note.annotations.destructiveHint).toBe(true);
	});

	it("creates, lists, reads and deletes a note", async () => {
		const created = await call(10, "create_note", {
			title: "Karachi Foods wants a price list",
			body: "Called Ali at Karachi Foods. He wants a price list on Friday.",
			category: "call",
		});
		const id = created.structuredContent.note.id;
		expect(id).toMatch(/^[0-9a-f-]{36}$/);

		const listed = await call(11, "list_notes", {});
		expect(listed.structuredContent.notes.map((n: { id: string }) => n.id)).toContain(id);
		// The list shows summaries only, never the full body.
		expect(JSON.stringify(listed.structuredContent)).not.toContain("He wants a price list");

		const read = await call(12, "get_note", { id });
		expect(read.structuredContent.note.body).toContain("price list on Friday");
		expect(read.content[0].text).toContain("<note_text>");

		const deleted = await call(13, "delete_note", { id });
		expect(deleted.structuredContent.deletedId).toBe(id);

		const gone = await call(14, "get_note", { id });
		expect(gone.isError).toBe(true);
		expect(gone.content[0].text).toContain("list_notes");
	});

	it("pages through notes with a cursor", async () => {
		for (let i = 0; i < 3; i++) {
			await call(20 + i, "create_note", { title: `Note ${i}`, body: `Body ${i}` });
		}
		const first = await call(30, "list_notes", { limit: 2 });
		expect(first.structuredContent.notes).toHaveLength(2);
		expect(first.structuredContent.nextCursor).toBeTypeOf("string");
	});

	it("returns recoverable errors for bad input", async () => {
		const missing = await call(40, "delete_note", { id: crypto.randomUUID() });
		expect(missing.isError).toBe(true);

		const badId = await call(41, "get_note", { id: "not-an-id" });
		expect(badId.isError).toBe(true);

		const badCategory = await call(42, "create_note", { title: "x", body: "y", category: "gossip" });
		expect(badCategory.isError).toBe(true);
	});

	it("returns a recoverable error for a cursor that isn't valid", async () => {
		// Cloudflare's live KV rejects a bad cursor, but the local KV accepts any text,
		// so the test makes KV fail with the same error the live server gave.
		const list = vi.spyOn(env.NOTES, "list");
		try {
			list.mockRejectedValueOnce(new Error("KV GET failed: 400 Invalid cursor"));
			const reply = await call(50, "list_notes", { cursor: "not-a-real-cursor" });
			expect(reply.isError).toBe(true);
			expect(reply.content[0].text).toBe(
				"That cursor isn't valid. Call list_notes without a cursor to start again.",
			);

			// Any other KV failure must not be blamed on the cursor.
			list.mockRejectedValueOnce(new Error("KV GET failed: 500 Internal error"));
			const outage = await call(51, "list_notes", { cursor: "not-a-real-cursor" });
			expect(outage.isError).toBe(true);
			expect(outage.content[0].text).not.toContain("cursor isn't valid");
		} finally {
			list.mockRestore();
		}
	});

	it("keeps no state between 20 concurrent requests", async () => {
		const titles = Array.from({ length: 20 }, (_, i) => `Concurrent ${i}`);
		const replies = await Promise.all(
			titles.map((title, i) => call(100 + i, "create_note", { title, body: "parallel" })),
		);
		replies.forEach((reply, i) => expect(reply.structuredContent.note.title).toBe(titles[i]));
	});
	it("publishes each note as a note://{id} resource", async () => {
		const created = await call(200, "create_note", {
			title: "Lahore Traders late payment",
			body: "Follow up with Lahore Traders about their late payment.",
			category: "follow_up",
		});
		const id = created.structuredContent.note.id;
		const uri = `note://${id}`;

		const templates = await mcpRequest(201, "resources/templates/list", {});
		expect(templates.result.resourceTemplates[0].uriTemplate).toBe("note://{id}");

		const listed = await mcpRequest(202, "resources/list", {});
		const entry = listed.result.resources.find((r: { uri: string }) => r.uri === uri);
		expect(entry.name).toBe("Lahore Traders late payment");

		const read = await mcpRequest(203, "resources/read", { uri });
		expect(read.result.contents[0].text).toContain("late payment");
		expect(read.result.contents[0].text).toContain("<note_text>");

		// After a delete, reading the resource is a clear "not found" error.
		await call(204, "delete_note", { id });
		const gone = await mcpRequest(205, "resources/read", { uri });
		expect(gone.error).toBeDefined();
	});

	it("offers the summarize_notes prompt with an optional tag", async () => {
		const listed = await mcpRequest(300, "prompts/list", {});
		const prompt = listed.result.prompts.find((p: { name: string }) => p.name === "summarize_notes");
		expect(prompt.arguments).toEqual([expect.objectContaining({ name: "tag", required: false })]);

		const all = await mcpRequest(301, "prompts/get", { name: "summarize_notes", arguments: {} });
		expect(all.result.messages[0].content.text).toContain("list_notes");

		const calls = await mcpRequest(302, "prompts/get", {
			name: "summarize_notes",
			arguments: { tag: "call" },
		});
		expect(calls.result.messages[0].content.text).toContain('category is "call"');

		const bad = await mcpRequest(303, "prompts/get", {
			name: "summarize_notes",
			arguments: { tag: "gossip" },
		});
		expect(bad.error).toBeDefined();
	});
});
