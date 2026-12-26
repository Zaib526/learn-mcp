// A deliberately BAD tool design, kept only for comparison with delete_note in
// src/index.ts. It is never registered on the server. See TOOL-DESIGN.md.
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

export function registerBadTool(server: McpServer): void {
	server.registerTool(
		"notes", // vague name: is it list, read, save or delete?
		{
			// No description: the model has to guess what this does and when.
			inputSchema: z.object({
				action: z.string(), // any string: "remove", "del", "erase"... which one works?
				data: z.any(), // no shape, no limits, no hint what goes here
			}),
			// No annotations: the host can't tell a harmless list from a permanent delete.
		},
		async ({ action }) => {
			// Throws an opaque error the model can't recover from.
			if (action !== "delete") throw new Error("ERR_BAD_ACTION");
			return { content: [{ type: "text", text: "ok" }] };
		},
	);
}
