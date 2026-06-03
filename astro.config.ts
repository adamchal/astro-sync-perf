import { defineConfig } from "astro/config";

// The adapter is selected via the ADAPTER env var so the same project can be
// synced against every popular adapter for an apples-to-apples comparison.
// See `bench.mjs` and the README. `ADAPTER=none` (the default) uses no adapter.
const adapters = {
	node: async () => (await import("@astrojs/node")).default({ mode: "standalone" }),
	cloudflare: async () => (await import("@astrojs/cloudflare")).default(),
	vercel: async () => (await import("@astrojs/vercel")).default(),
	netlify: async () => (await import("@astrojs/netlify")).default(),
};

const name = process.env.ADAPTER ?? "none";
const adapter = name !== "none" ? await adapters[name]() : undefined;

export default defineConfig({
	output: "static",
	adapter,
});
