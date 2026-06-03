// Measures `astro sync` (type generation) across the popular adapters.
//
// For each adapter it does one discarded warm-up run (Vite re-optimizes its
// dependency cache whenever the resolved config changes, e.g. when this script
// switches adapters), then runs `astro sync` RUNS more times and reports the
// median of the parsed `[types] Generated` timing. Warm, steady-state numbers
// reflect what you actually feel running `sync` / `build` / `check` repeatedly.
//
// Usage: node bench.mjs            (all adapters)
//        node bench.mjs cloudflare (a subset)

import { spawnSync } from "node:child_process";

const ALL = ["none", "node", "cloudflare", "vercel", "netlify"];
const adapters = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
const RUNS = 5;

function sync(adapter) {
	const res = spawnSync("node", ["node_modules/astro/bin/astro.mjs", "sync"], {
		env: { ...process.env, ADAPTER: adapter },
		encoding: "utf8",
	});
	const out = `${res.stdout ?? ""}${res.stderr ?? ""}`;
	// "[types] Generated 1.62s" / "[types] Generated 25ms" -> milliseconds
	const m = out.match(/\[types\]\s+Generated\s+([\d.]+)(ms|s)\b/);
	if (!m) {
		console.error(`\n[${adapter}] could not parse sync output:\n${out}`);
		process.exit(1);
	}
	return m[2] === "s" ? parseFloat(m[1]) * 1000 : parseFloat(m[1]);
}

const fmt = (ms) => (ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${Math.round(ms)} ms`);
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

const rows = [];
for (const adapter of adapters) {
	sync(adapter); // discarded warm-up: lets Vite settle its optimizeDeps cache
	const samples = [];
	for (let i = 0; i < RUNS; i++) {
		const ms = sync(adapter);
		samples.push(ms);
		process.stderr.write(`${adapter} run ${i + 1}/${RUNS}: ${fmt(ms)}\n`);
	}
	rows.push({ adapter, median: median(samples) });
}

const baseline = rows.find((r) => r.adapter === "none")?.median;

console.log(`\n| Adapter | \`astro sync\` (types generated) | vs. \`none\` |`);
console.log(`|---|--:|--:|`);
for (const r of rows) {
	const label = r.adapter === "none" ? "none (no adapter)" : `\`@astrojs/${r.adapter}\``;
	const ratio = r.adapter === "none" ? "1×" : baseline ? `${(r.median / baseline).toFixed(0)}×` : "—";
	console.log(`| ${label} | ${fmt(r.median)} | ${ratio} |`);
}
console.log(`\nMedian of ${RUNS} warm runs each.`);
