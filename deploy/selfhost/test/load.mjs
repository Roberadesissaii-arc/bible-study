// A short, steady load on a self-hosted install, as many visitors reading at once would make (lifecycle.sh resources).
//   node load.mjs <base> <anon-key> <seconds> <concurrent>
// Mixes the site's page, the app's readiness (app + database), a public table through PostgREST, and Auth's health.
// Prints requests per second, latency percentiles and errors. Not a benchmark of anything but this machine.
const [base, anon, seconds = "60", concurrent = "32"] = process.argv.slice(2);
const routes = [
  ["page", "/", {}],
  ["ready", "/api/ready", {}],
  ["rest", "/rest/v1/published_plans?select=*&limit=50", { apikey: anon, Authorization: `Bearer ${anon}` }],
  ["auth", "/auth/v1/health", { apikey: anon }],
];
const until = Date.now() + Number(seconds) * 1000;
const stats = Object.fromEntries(routes.map(([n]) => [n, { ms: [], errors: 0 }]));
await Promise.all(Array.from({ length: Number(concurrent) }, async (_, w) => {
  for (let i = w; Date.now() < until; i++) {
    const [name, path, headers] = routes[i % routes.length];
    const t = performance.now();
    try {
      const r = await fetch(`${base}${path}`, { headers });
      await r.arrayBuffer();
      if (r.ok) stats[name].ms.push(performance.now() - t); else stats[name].errors++;
    } catch { stats[name].errors++; }
  }
}));
const pct = (a, p) => a.length ? a.sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))].toFixed(0) : "-";
let total = 0, errors = 0;
for (const [name, s] of Object.entries(stats)) {
  total += s.ms.length; errors += s.errors;
  console.log(`${name.padEnd(6)} ${String(s.ms.length).padStart(6)} ok  ${String(s.errors).padStart(4)} errors  p50 ${pct(s.ms, 0.5)} ms  p95 ${pct(s.ms, 0.95)} ms  p99 ${pct(s.ms, 0.99)} ms`);
}
console.log(`${concurrent} at once for ${seconds} s: ${(total / Number(seconds)).toFixed(0)} requests/s, ${errors} errors`);
process.exit(errors > total * 0.01 ? 1 : 0);
