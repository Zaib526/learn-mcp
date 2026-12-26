import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "learn-mcp-step-02",
		// Today's date in UTC. Node.js compatibility (needed by agents/mcp/server
		// for AsyncLocalStorage) is on by default from 2026-08-04, so no flag.
		compatibilityDate: "2026-12-26",
		entrypoint,
		observability: {
			enabled: true,
			logs: { enabled: true },
			traces: { enabled: true, headSamplingRate: 0.05 },
			issues: { enabled: true },
		},
		env: {
			// The notes live here, not in the Worker's memory, so every copy of
			// the Worker sees the same notes. Namespace: learn-mcp-step-02-notes.
			NOTES: bindings.kv({ id: "5c6bc14f2303470caa1bde09de80b28b" }),
		},
	},
});
