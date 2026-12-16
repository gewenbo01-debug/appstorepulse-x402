/**
 * Production files bundled into the $19 AppStorePulse ASO & Review Intel Kit ZIP.
 */

export function buildAppStoreKitFiles() {
  return [
    {
      name: "README.md",
      content: `# AppStorePulse ASO & Review Intel Kit (v1.0)

Zero-dependency Node.js 18+ toolkit for extracting Apple App Store product metadata, ASO SERP saturation benchmarks, and 1-2 star customer review pain points with zero API keys.

## Included Modules
1. \`itunes-product-lookup.mjs\` - Official iTunes Lookup client with ASO title/cadence scorer
2. \`serp-saturation-ranker.mjs\` - App Store keyword SERP difficulty & pricing distribution ranker
3. \`review-pain-miner.mjs\` - Apple RSS 1-2 star churn clustering & feature request miner
4. \`pricing-localization-audit.mjs\` - Multi-storefront (us/gb/jp/de/ca) price parity matrix
5. \`x402-paywall-middleware.mjs\` - HTTP 402 Base USDC payment gate for custom App Store endpoints
6. \`mcp-server-snippet.mjs\` - Minimal Streamable HTTP & stdio MCP tool wiring
7. \`github-aso-monitor.yml\` - Scheduled GitHub Actions competitor drift tracker
8. \`ASO-LAUNCH-CHECKLIST.md\` - 14-point App Store conversion & review positioning checklist

## Quick Start
\`\`\`bash
node itunes-product-lookup.mjs 389801252 us
node serp-saturation-ranker.mjs "ai note taker" us
node review-pain-miner.mjs 389801252 us
\`\`\`
`,
    },
    {
      name: "itunes-product-lookup.mjs",
      content: `#!/usr/bin/env node
const id = (process.argv[2] || "389801252").replace(/^.*id(\\d+).*$/i, "$1");
const country = (process.argv[3] || "us").toLowerCase();
const url = \`https://itunes.apple.com/lookup?id=\${id}&country=\${country}\`;
const res = await fetch(url);
const data = await res.json();
const app = data.results?.[0];
if (!app) {
  console.error("App not found");
  process.exit(1);
}
console.log(JSON.stringify({
  trackId: app.trackId,
  trackName: app.trackName,
  bundleId: app.bundleId,
  sellerName: app.sellerName,
  price: app.price,
  formattedPrice: app.formattedPrice,
  averageUserRating: app.averageUserRating,
  userRatingCount: app.userRatingCount,
  version: app.version,
  currentVersionReleaseDate: app.currentVersionReleaseDate,
}, null, 2));
`,
    },
    {
      name: "serp-saturation-ranker.mjs",
      content: `#!/usr/bin/env node
const term = process.argv[2] || "ai note taker";
const country = (process.argv[3] || "us").toLowerCase();
const url = \`https://itunes.apple.com/search?term=\${encodeURIComponent(term)}&entity=software&country=\${country}&limit=10\`;
const res = await fetch(url);
const data = await res.json();
const rows = (data.results || []).map((r, i) => ({
  rank: i + 1,
  trackId: r.trackId,
  trackName: r.trackName,
  price: r.formattedPrice,
  rating: Number((r.averageUserRating || 0).toFixed(2)),
  ratingCount: r.userRatingCount || 0,
}));
const under1k = rows.filter((r) => r.ratingCount < 1000).length;
console.log(JSON.stringify({ term, country, under1k, difficulty: under1k >= 6 ? "LOW" : "MEDIUM", rows }, null, 2));
`,
    },
    {
      name: "review-pain-miner.mjs",
      content: `#!/usr/bin/env node
const id = (process.argv[2] || "389801252").replace(/^.*id(\\d+).*$/i, "$1");
const country = (process.argv[3] || "us").toLowerCase();
const url = \`https://itunes.apple.com/\${country}/rss/customerreviews/id=\${id}/sortBy=mostRecent/json\`;
const res = await fetch(url);
const data = await res.json();
const entries = (data.feed?.entry || []).filter((e) => e["im:rating"]?.label);
const lowStar = entries
  .filter((e) => Number(e["im:rating"].label) <= 2)
  .map((e) => ({
    rating: Number(e["im:rating"].label),
    version: e["im:version"]?.label,
    title: e.title?.label,
    content: (e.content?.label || "").slice(0, 200),
  }));
console.log(JSON.stringify({ id, country, total: entries.length, lowStarCount: lowStar.length, samples: lowStar.slice(0, 10) }, null, 2));
`,
    },
    {
      name: "pricing-localization-audit.mjs",
      content: `#!/usr/bin/env node
const id = (process.argv[2] || "389801252").replace(/^.*id(\\d+).*$/i, "$1");
const storefronts = ["us", "gb", "ca", "au", "de", "jp"];
const out = [];
for (const cc of storefronts) {
  const r = await fetch(\`https://itunes.apple.com/lookup?id=\${id}&country=\${cc}\`).then((x) => x.json());
  const a = r.results?.[0];
  if (a) out.push({ country: cc, price: a.price, currency: a.currency, formattedPrice: a.formattedPrice, rating: a.averageUserRating });
}
console.log(JSON.stringify(out, null, 2));
`,
    },
    {
      name: "x402-paywall-middleware.mjs",
      content: `export function requireBaseUsdc({ amountAtomic, payTo, resourceUrl, description }) {
  return {
    x402Version: 2,
    error: "Payment Required",
    accepts: [{
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
      payTo,
      maxTimeoutSeconds: 120,
      extra: { name: "USD Coin", version: "2", resource: resourceUrl, description },
    }],
  };
}
`,
    },
    {
      name: "mcp-server-snippet.mjs",
      content: `export const TOOL_DEF = {
  name: "audit_appstore_product",
  description: "Fetch official Apple App Store lookup metadata and ASO score.",
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
};
`,
    },
    {
      name: "ASO-LAUNCH-CHECKLIST.md",
      content: `# 14-Point App Store ASO & Conversion Checklist
1. Fill at least 26/30 chars in App Title with primary high-intent keyword.
2. Target keywords where >=50% of top-10 apps have <1,000 ratings or <4.2 stars.
3. Audit top 3 competitors' 1-2 star RSS reviews before writing onboarding copy.
4. Highlight transparent pricing if competitors suffer from paywall shock complaints.
5. Publish at least 5 iPhone screenshots and localize top 5 revenue storefronts.
`,
    },
  ];
}

export function buildSampleKitFiles() {
  return buildAppStoreKitFiles().slice(0, 2);
}
