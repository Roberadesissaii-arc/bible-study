// robots.txt and sitemap.xml for the hosted site. Both need the public address (SITE_URL, e.g. https://example.org);
// without it robots.txt still answers (no sitemap line) and sitemap.xml is a 404, never the app's HTML.
const PUBLIC_PAGES = ["/", "/read", "/library", "/plans", "/practice", "/atlas", "/privacy", "/terms"];
const PRIVATE_PREFIXES = ["/api/", "/admin", "/check", "/me", "/notes", "/studio", "/play", "/tv"];

const clean = (site: string | undefined) => {
  if (!site) return null;
  try { const u = new URL(site); return u.protocol === "https:" || u.hostname === "localhost" ? u.origin : null; } catch { return null; }
};

export function robotsTxt(site?: string): string {
  const origin = clean(site);
  return ["User-agent: *", ...PRIVATE_PREFIXES.map((p) => `Disallow: ${p}`), "Allow: /", ...(origin ? [`Sitemap: ${origin}/sitemap.xml`] : []), ""].join("\n");
}

export function sitemapXml(site?: string): string | null {
  const origin = clean(site);
  if (!origin) return null;
  const urls = PUBLIC_PAGES.map((p) => `  <url><loc>${origin}${p}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
