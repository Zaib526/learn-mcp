import { defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "learn-mcp-step-01",
		// Today's date in UTC. Node.js compatibility (needed by agents/mcp/server
		// for AsyncLocalStorage) is on by default from 2026-08-04, so no flag.
		compatibilityDate: "2026-12-20",
		entrypoint,
		observability: {
			enabled: true,
			logs: { enabled: true },
			traces: { enabled: true, headSamplingRate: 0.05 },
			issues: { enabled: true },
		},
	},
});
