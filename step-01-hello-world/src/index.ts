import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";

// One Zod schema per tool input and output: it gives the TypeScript type,
// the runtime check and the JSON Schema the client sees.
const GreetInput = z.object({
	name: z
		.string()
		.trim()
		.min(1)
		.max(100)
		.describe("The name of the person to greet, for example \"Ayesha\"."),
});
const GreetOutput = z.object({ greeting: z.string() });

const GetTimeInput = z.object({
	timezone: z
		.string()
		.max(64)
		.optional()
		.describe(
			"An IANA time zone name such as \"Asia/Karachi\" or \"Europe/London\". Leave it out for UTC.",
		),
});
const GetTimeOutput = z.object({
	timezone: z.string(),
	iso: z.string(),
	formatted: z.string(),
});

/** True if the runtime knows this IANA time zone name. */
function isValidTimeZone(timeZone: string): boolean {
	try {
		new Intl.DateTimeFormat("en-US", { timeZone });
		return true;
	} catch {
		return false;
	}
}

// The factory runs once per request, so every request gets its own
// McpServer and nothing about one request can leak into another.
function createServer(): McpServer {
	const server = new McpServer({ name: "learn-mcp-step-01", version: "1.0.0" });

	server.registerTool(
		"greet",
		{
			title: "Greet someone",
			description:
				"Say hello to a person by name. Use this when the user asks you to greet, welcome or say hi to someone.",
			inputSchema: GreetInput,
			outputSchema: GreetOutput,
			annotations: { readOnlyHint: true, openWorldHint: false },
		},
		async ({ name }) => {
			const output = { greeting: `Hello, ${name}! Welcome to Stockroom.` };
			return {
				content: [{ type: "text", text: output.greeting }],
				structuredContent: output,
			};
		},
	);

	server.registerTool(
		"get_time",
		{
			title: "Get the current time",
			description:
				"Get the current date and time, in UTC or in a given IANA time zone. Use this when the user asks what time or date it is, anywhere in the world. Convert a city to its IANA zone first, for example Lahore to \"Asia/Karachi\".",
			inputSchema: GetTimeInput,
			outputSchema: GetTimeOutput,
			annotations: { readOnlyHint: true, openWorldHint: false },
		},
		async ({ timezone }) => {
			const zone = timezone ?? "UTC";
			if (!isValidTimeZone(zone)) {
				// A clear, recoverable error the model can fix by retrying.
				return {
					isError: true,
					content: [
						{
							type: "text",
							text: `"${zone}" is not a known IANA time zone. Try a name like "Asia/Karachi" or "America/New_York".`,
						},
					],
				};
			}
			const now = new Date();
			const formatted = new Intl.DateTimeFormat("en-GB", {
				timeZone: zone,
				dateStyle: "full",
				timeStyle: "long",
			}).format(now);
			const output = { timezone: zone, iso: now.toISOString(), formatted };
			return {
				content: [{ type: "text", text: `It is ${formatted} (${zone}).` }],
				structuredContent: output,
			};
		},
	);

	return server;
}

// Created once, when the Worker starts. It holds no request data:
// it only calls createServer for each request to /mcp.
const handler = createMcpHandler(createServer, { route: "/mcp" });

export default {
	fetch(request, env, ctx): Promise<Response> | Response {
		const url = new URL(request.url);
		if (url.pathname === "/mcp") {
			return handler(request, env, ctx);
		}
		if (url.pathname === "/") {
			return new Response("learn-mcp-step-01 is running. MCP endpoint: /mcp\n");
		}
		return new Response("Not found", { status: 404 });
	},
} satisfies ExportedHandler;
