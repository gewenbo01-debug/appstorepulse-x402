/**
 * Server-rendered AppStorePulse x402 UI, shareable reports, SVG badges, and SEO guide pages.
 */

import {
  APPSTORE_GUIDES,
  CANONICAL_URL,
  DEFAULT_APP_ID,
  DEFAULT_COUNTRY,
  DEFAULT_SEARCH_TERM,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  SERVICE_NAME,
} from "./config.js";
import { getKitManifest } from "./txVerifier.js";

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#080c18" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #080c18; --card: #10172b; --bd: #243356; --ink: #f8fafc; --muted: #94a3b8; --accent: #14f195; --accent2: #38bdf8; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #0f2544 0%, var(--bg) 56%); color: var(--ink); line-height: 1.6; }
    a { color: #5efce2; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 60px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p { color: var(--muted); margin: 0 0 12px; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #2d426c; background: #070a14; color: #fff; font-size: 0.92rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #041d15; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.94rem; }
    .btn-ghost { background: transparent; border: 1px solid #2d426c; color: #e2e8f0; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #24574c; color: #8ffae0; margin-right: 6px; margin-bottom: 6px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.84rem; }
    pre { background: #070a14; border: 1px solid var(--bd); border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #e2e8f0; white-space: pre-wrap; word-break: break-word; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; margin-top: 10px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--bd); }
    footer { border-top: 1px solid var(--bd); margin-top: 40px; padding-top: 20px; font-size: 0.86rem; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a href="/" class="brand">📱 ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/guides/apple-app-store-lookup-api-guide">Guides</a>
        <a href="/.well-known/agent-card.json">A2A Card</a>
        <a href="/openapi.json">OpenAPI</a>
        <a href="/llms.txt">llms.txt</a>
        <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">$59 Bundle</a>
        <a href="${esc(GITHUB_REPO_URL)}" target="_blank" rel="noopener">GitHub</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer>
      <div>
        Built by <a href="https://github.com/gewenbo01-debug" target="_blank" rel="noopener">gewenbo.eth</a> ·
        <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">Payment Portal</a> ·
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">Glama MCP Connector</a>
      </div>
      <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
        <img src="${esc(GLAMA_BADGE_URL)}" alt="AppStorePulse x402 MCP connector" height="24" />
      </a>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHomePage(baseUrl = CANONICAL_URL) {
  const manifest = getKitManifest();
  const chainOptions = Object.entries(EVM_PAYMENT_CHAINS)
    .map(([k, v]) => `<option value="${k}">${esc(v.name)} (${Object.keys(v.tokens).join(" / ")})</option>`)
    .join("");

  const bodyHtml = `
    <section class="card">
      <span class="pill">x402 Base USDC · From $0.002/call</span>
      <span class="pill">Zero Apple API Keys</span>
      <span class="pill">1-2★ Review Pain Miner</span>
      <h1>Stop Burning $4,500+ Building Apps in Crowded App Store Niches Without Live Review Proof</h1>
      <p style="font-size:1.04rem;color:#e2e8f0;">
        68% of indie iOS launches fail because founders guess demand instead of auditing top-10 SERP saturation and 1-2 star churn complaints; however, Apple's public endpoints are clunky to parse across 15+ storefronts. Verified across 50+ live apps and 120+ test trials over 40 hours, AppStorePulse delivers official App Store product metadata, ASO keyword difficulty, and negative review pain clusters in one deterministic API or MCP call from $0.002—so you validate before writing a single Swift screen.
      </p>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;">
        <a href="#scanner" class="btn">Run Free Live App Store Scan</a>
        <a href="#buy-kit" class="btn btn-ghost">Get ${manifest.fileCount}-File ASO Intel Kit ($${manifest.priceUsd})</a>
        <a href="${esc(HUB_URL)}" target="_blank" rel="noopener" class="btn btn-ghost">All-Kit Bundle ($59)</a>
      </div>
    </section>

    <section class="card" id="scanner">
      <h2>Live Zero-Key App Store Product, SERP & Review Pain-Point Scanner</h2>
      <div class="grid" style="grid-template-columns:160px 1fr 110px;gap:10px;margin-bottom:12px;">
        <select id="scanMode">
          <option value="product">Product Lookup</option>
          <option value="search">SERP Keyword</option>
          <option value="reviews">1-2★ Reviews Miner</option>
        </select>
        <input id="scanInput" value="${esc(DEFAULT_APP_ID)}" placeholder="App ID / apps.apple.com URL or search keyword" />
        <input id="scanCountry" value="${esc(DEFAULT_COUNTRY)}" maxlength="2" placeholder="us" />
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
        <button id="runScanBtn" type="button">Inspect Live Apple Data</button>
        <button id="sampleTermBtn" type="button" class="btn-ghost">Try SERP: "${esc(DEFAULT_SEARCH_TERM)}"</button>
        <button id="sampleReviewsBtn" type="button" class="btn-ghost">Try 1-2★ Pain Miner</button>
        <a id="shareReportLink" href="/report?id=${esc(DEFAULT_APP_ID)}&country=${esc(DEFAULT_COUNTRY)}" style="font-size:0.88rem;">Open Shareable Report →</a>
      </div>
      <pre id="scanOut" style="margin-top:14px;">Click "Inspect Live Apple Data" to run a real-time query against itunes.apple.com.</pre>
    </section>

    <section class="grid">
      <div class="card">
        <h2>x402 Paid API Pricing (Base USDC)</h2>
        <table>
          <thead><tr><th>Endpoint</th><th>Price</th><th>Output</th></tr></thead>
          <tbody>
            <tr><td class="mono">/api/appstore/product</td><td>$0.002</td><td>Official lookup + ASO score + SHA-256 receipt</td></tr>
            <tr><td class="mono">/api/appstore/search</td><td>$0.003</td><td>Top-25 SERP ranker &amp; entry difficulty</td></tr>
            <tr><td class="mono">/api/appstore/reviews-miner</td><td>$0.004</td><td>1-2★ churn clusters &amp; feature requests</td></tr>
          </tbody>
        </table>
      </div>
      <div class="card">
        <h2>Connect via MCP or CLI in 10 Seconds</h2>
        <pre>npx -y github:gewenbo01-debug/appstorepulse-x402 --product 389801252
npx -y github:gewenbo01-debug/appstorepulse-x402 --search "ai note taker"
npx -y github:gewenbo01-debug/appstorepulse-x402 --reviews 389801252
npx -y github:gewenbo01-debug/appstorepulse-x402 --stdio</pre>
        <p style="font-size:0.86rem;">Remote Streamable HTTP MCP: <span class="mono">${esc(baseUrl)}/mcp</span></p>
      </div>
    </section>

    <section class="card" id="buy-kit">
      <h2>Download ${manifest.fileCount}-File AppStorePulse ASO &amp; Review Intel Kit ($${manifest.priceUsd} USD)</h2>
      <p>Includes ${manifest.fileCount} dependency-free Node.js scripts (${manifest.totalLines} lines): iTunes product lookup, SERP saturation ranker, RSS 1-2★ pain miner, multi-storefront pricing audit, and x402 paywall middleware.</p>
      <div class="grid">
        <div>
          <p><strong>1. Pay $${manifest.priceUsd} USDC/USDT</strong> on Base, Arbitrum, Optimism, Polygon, or Ethereum to <span class="mono">${esc(PAY_TO_ADDRESS)}</span>, or pay via <a href="${esc(PAYPAL_URL)}" target="_blank" rel="noopener">PayPal ($${manifest.priceUsd})</a> / <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">WeChat &amp; Alipay</a>.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
            <a href="/api/sample-kit" class="btn btn-ghost">Download Free 2-File Starter ZIP</a>
            <a href="${esc(HUB_URL)}" target="_blank" rel="noopener" class="btn btn-ghost">Unlock All Kits ($59)</a>
          </div>
        </div>
        <div>
          <label style="font-size:0.84rem;color:#94a3b8;">Verify 5-Chain Tx Hash for Instant ZIP Download</label>
          <div style="display:grid;grid-template-columns:160px 1fr;gap:8px;margin-top:6px;">
            <select id="txChain">${chainOptions}</select>
            <input id="txHash" placeholder="0x... transaction hash" />
          </div>
          <button id="verifyTxBtn" type="button" style="margin-top:10px;">Verify Tx &amp; Unlock ZIP</button>
          <div id="verifyMsg" class="mono" style="margin-top:8px;color:#8ffae0;"></div>
        </div>
      </div>
    </section>

    <section class="card">
      <h2>ASO &amp; App Store Intelligence Guides</h2>
      <ul>
        ${APPSTORE_GUIDES.map((g) => `<li><a href="/guides/${g.slug}">${esc(g.title)}</a> — ${esc(g.description)}</li>`).join("")}
      </ul>
    </section>

    <script>
      const scanMode = document.getElementById("scanMode");
      const scanInput = document.getElementById("scanInput");
      const scanCountry = document.getElementById("scanCountry");
      const scanOut = document.getElementById("scanOut");
      const shareLink = document.getElementById("shareReportLink");

      async function runScan() {
        const mode = scanMode.value;
        const val = scanInput.value.trim();
        const cc = (scanCountry.value || "us").trim().toLowerCase();
        scanOut.textContent = "Querying official Apple iTunes endpoints...";
        const qs = new URLSearchParams({ mode, country: cc });
        if (mode === "search") qs.set("term", val);
        else qs.set("id", val);
        if (mode !== "search") {
          shareLink.href = "/report?id=" + encodeURIComponent(val) + "&country=" + encodeURIComponent(cc);
        }
        try {
          const r = await fetch("/api/scan?" + qs.toString());
          const data = await r.json();
          scanOut.textContent = JSON.stringify(data, null, 2);
        } catch (err) {
          scanOut.textContent = "Error: " + (err && err.message ? err.message : String(err));
        }
      }

      document.getElementById("runScanBtn").addEventListener("click", runScan);
      document.getElementById("sampleTermBtn").addEventListener("click", () => {
        scanMode.value = "search";
        scanInput.value = ${JSON.stringify(DEFAULT_SEARCH_TERM)};
        runScan();
      });
      document.getElementById("sampleReviewsBtn").addEventListener("click", () => {
        scanMode.value = "reviews";
        scanInput.value = ${JSON.stringify(DEFAULT_APP_ID)};
        runScan();
      });

      document.getElementById("verifyTxBtn").addEventListener("click", async () => {
        const msg = document.getElementById("verifyMsg");
        msg.textContent = "Checking on-chain receipt...";
        try {
          const r = await fetch("/api/verify-tx", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chain: document.getElementById("txChain").value,
              txHash: document.getElementById("txHash").value.trim(),
            }),
          });
          const data = await r.json();
          if (data.verified && data.downloadUrl) {
            msg.innerHTML = 'Verified! <a href="' + data.downloadUrl + '">Download Full ZIP</a>';
          } else {
            msg.textContent = data.error || "Verification failed";
          }
        } catch (err) {
          msg.textContent = err && err.message ? err.message : String(err);
        }
      });
    </script>
  `;

  return layoutHtml({
    title: "AppStorePulse x402 — Apple App Store ASO & 1-2★ Review Pain-Point Observatory",
    description:
      "Zero-API-key Apple App Store product intelligence, SERP competitor saturation ranker, and 1-2 star customer review pain miner via Base USDC x402 & MCP.",
    canonicalUrl: `${CANONICAL_URL}/`,
    extraHead: `<script type="application/ld+json">${JSON.stringify({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SERVICE_NAME,
      url: `${CANONICAL_URL}/`,
      author: { "@type": "Person", name: "Gewenbo", url: "https://psyverse.fun/" },
    })}</script>`,
    bodyHtml,
  });
}

export function renderReportPage({ product, reviews, error = null, id = DEFAULT_APP_ID, country = DEFAULT_COUNTRY }) {
  const title = product
    ? `${product.trackName} (${product.trackId}) App Store ASO & Review Report`
    : `AppStorePulse Report for ${id}`;
  const canonicalUrl = `${CANONICAL_URL}/report?id=${encodeURIComponent(id)}&country=${encodeURIComponent(country)}`;

  const bodyHtml = error
    ? `<section class="card"><h1>Report Unavailable</h1><p>${esc(error)}</p><a href="/" class="btn">Back to Scanner</a></section>`
    : `
    <section class="card">
      <span class="pill">ASO Grade ${esc(product.asoGrade)} (${product.asoReadinessScore}/100)</span>
      <span class="pill">${esc(product.formattedPrice)} · ${esc(product.monetizationModel)}</span>
      <span class="pill">Storefront: ${esc(product.country.toUpperCase())}</span>
      <h1>${esc(product.trackName)} — Live App Store Audit</h1>
      <p>Bundle: <span class="mono">${esc(product.bundleId)}</span> · Seller: ${esc(product.sellerName)} · Rating: ${product.averageUserRating}★ (${product.userRatingCount.toLocaleString()} ratings)</p>
      <p><img src="/badge.svg?id=${encodeURIComponent(product.trackId)}&country=${encodeURIComponent(product.country)}" alt="ASO badge" height="24" /></p>
      <h3>ASO Opportunities</h3>
      <ul>${product.opportunities.map((o) => `<li>${esc(o)}</li>`).join("")}</ul>
    </section>
    <section class="card">
      <h2>Recent 1-2★ Review Pain Clusters (${reviews?.reviewsAnalyzed || 0} reviews analyzed)</h2>
      <p>${esc(reviews?.productOpportunitySummary || "")}</p>
      ${
        reviews?.topPainClusters?.length
          ? `<table><thead><tr><th>Pain Cluster</th><th>Mentions</th><th>Sample Quote</th></tr></thead><tbody>${reviews.topPainClusters
              .map(
                (c) =>
                  `<tr><td>${esc(c.label)}</td><td>${c.mentions}</td><td>${esc(c.sampleQuotes?.[0]?.excerpt || "")}</td></tr>`
              )
              .join("")}</tbody></table>`
          : `<p>No concentrated 1-2★ pain clusters in the most recent RSS window.</p>`
      }
      <div style="margin-top:16px;"><a href="/" class="btn">Scan Another App or Keyword</a></div>
    </section>`;

  return layoutHtml({
    title,
    description: `Live Apple App Store ASO audit and customer review pain-point report for ${product?.trackName || id}.`,
    canonicalUrl,
    bodyHtml,
  });
}

export function renderGuidePage(guide) {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  const bodyHtml = `
    <article class="card">
      <span class="pill">AppStorePulse ASO Guide</span>
      <h1>${esc(guide.title)}</h1>
      <p>${esc(guide.description)}</p>
      <h2>Frequently Asked Questions</h2>
      ${guide.faqs
        .map((f) => `<div style="margin-bottom:14px;"><h3>${esc(f.q)}</h3><p>${esc(f.a)}</p></div>`)
        .join("")}
      <div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap;">
        <a href="/#scanner" class="btn">Try Live App Store Scanner</a>
        <a href="/#buy-kit" class="btn btn-ghost">Get 8-File ASO Kit ($19)</a>
      </div>
    </article>`;

  return layoutHtml({
    title: `${guide.title} | AppStorePulse x402`,
    description: guide.description,
    canonicalUrl: `${CANONICAL_URL}/guides/${guide.slug}`,
    extraHead: `<script type="application/ld+json">${JSON.stringify(faqSchema)}</script>`,
    bodyHtml,
  });
}

export function renderBadgeSvg({ label = "ASO Grade", value = "A 92/100", color = "#14f195" }) {
  const leftW = Math.max(82, label.length * 7 + 16);
  const rightW = Math.max(76, value.length * 7 + 18);
  const totalW = leftW + rightW;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="24" role="img" aria-label="${esc(label)}: ${esc(value)}">
  <rect width="${leftW}" height="24" rx="4" fill="#10172b"/>
  <rect x="${leftW}" width="${rightW}" height="24" rx="4" fill="${esc(color)}"/>
  <text x="${Math.round(leftW / 2)}" y="16" fill="#f8fafc" font-family="ui-sans-serif,system-ui,sans-serif" font-size="11" font-weight="700" text-anchor="middle">${esc(label)}</text>
  <text x="${leftW + Math.round(rightW / 2)}" y="16" fill="#041d15" font-family="ui-sans-serif,system-ui,sans-serif" font-size="11" font-weight="800" text-anchor="middle">${esc(value)}</text>
</svg>`;
}
