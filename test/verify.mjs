import assert from "node:assert/strict";
import http from "node:http";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  analyzeAppProduct,
  analyzeAppSearch,
  getSampleProduct,
  getSampleReviews,
  getSampleSearch,
  mineAppReviews,
  normalizeCountry,
  normalizeLimit,
  normalizeTerm,
  parseAppId,
} from "../src/appStoreEngine.js";
import { EVM_PAYMENT_CHAINS, PAY_TO_ADDRESS } from "../src/config.js";
import { handleHttpRequest } from "../src/router.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  getKitManifest,
  parseReceiptForStablecoinPayment,
  signKitToken,
  verifyKitToken,
  verifyOnChainStablecoinOrder,
} from "../src/txVerifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");

// 1. Input normalization
assert.equal(parseAppId("389801252"), "389801252");
assert.equal(parseAppId("https://apps.apple.com/us/app/instagram/id389801252?uo=4"), "389801252");
assert.throws(() => parseAppId("not-an-app-id"), /Invalid App Store app id/);
assert.equal(normalizeCountry("GB"), "gb");
assert.throws(() => normalizeCountry("usa"), /Invalid country code/);
assert.equal(normalizeTerm("  ai note taker  "), "ai note taker");
assert.equal(normalizeLimit(undefined, 10), 10);
assert.throws(() => normalizeLimit(99), /between 1 and 25/);
assert.equal(normalizeLimit("12"), 12);

// 2. Deterministic offline engine & mock fetch tests
const sProd = getSampleProduct();
assert.equal(sProd.trackId, "389801252");
assert.ok(sProd.asoReadinessScore >= 80);
assert.match(sProd.auditReceipt, /^[a-f0-9]{64}$/);

const sSearch = getSampleSearch();
assert.equal(sSearch.resultCount, 2);
assert.equal(sSearch.marketSummary.paidUpfrontApps, 1);
assert.equal(sSearch.marketSummary.freeApps, 1);

const sRev = getSampleReviews();
assert.equal(sRev.reviewsAnalyzed, 2);
assert.equal(sRev.topPainClusters[0].category, "paywall_pricing");
assert.ok(sRev.featureRequests.length >= 1);

const mockFetch = async (url) => ({
  ok: true,
  status: 200,
  json: async () => {
    if (url.includes("/lookup?")) {
      return {
        results: [
          {
            trackId: 12345678,
            trackName: "Mock Focus App",
            bundleId: "com.mock.focus",
            sellerName: "Mock Studio",
            price: 2.99,
            formattedPrice: "$2.99",
            averageUserRating: 4.1,
            userRatingCount: 420,
            releaseDate: "2025-01-01T00:00:00Z",
            currentVersionReleaseDate: "2026-06-01T00:00:00Z",
            screenshotUrls: ["a", "b"],
            description: "Focus timer for deep work sessions",
          },
        ],
      };
    }
    if (url.includes("/search?")) {
      return {
        results: [
          {
            trackId: 12345678,
            trackName: "Mock Focus App",
            price: 2.99,
            formattedPrice: "$2.99",
            averageUserRating: 4.1,
            userRatingCount: 420,
            currentVersionReleaseDate: "2026-06-01T00:00:00Z",
          },
        ],
      };
    }
    return {
      feed: {
        entry: [
          {
            id: { label: "x1" },
            author: { name: { label: "Bob" } },
            "im:rating": { label: "1" },
            "im:version": { label: "1.0" },
            title: { label: "Crashes on launch" },
            content: { label: "App crashes constantly after update, wish it had offline export." },
          },
        ],
      },
    };
  },
});

const liveMockProd = await analyzeAppProduct({ id: "12345678", country: "us", fetchImpl: mockFetch });
assert.equal(liveMockProd.monetizationModel, "PAID_UPFRONT");
const liveMockSearch = await analyzeAppSearch({ term: "focus timer", country: "us", limit: 5, fetchImpl: mockFetch });
assert.equal(liveMockSearch.marketSummary.marketEntryDifficulty, "LOW");
const liveMockRev = await mineAppReviews({ id: "12345678", country: "us", fetchImpl: mockFetch });
assert.equal(liveMockRev.topPainClusters[0].category, "crashes_bugs");

// 3. ZIP, HMAC token & 5-chain stablecoin receipt verification
const manifest = getKitManifest();
assert.equal(manifest.fileCount, 8);
const fullZip = buildZipBuffer();
const sampleZip = buildSampleZipBuffer();
assert.equal(fullZip.subarray(0, 4).toString("hex"), "504b0304");
assert.equal(sampleZip.subarray(0, 4).toString("hex"), "504b0304");

const token = signKitToken({ chain: "arbitrum", txHash: "0x" + "a".repeat(64), token: "USDT", amountUsd: 19 });
const decoded = verifyKitToken(token);
assert.equal(decoded.chain, "arbitrum");
assert.equal(verifyKitToken(token + "x"), null);

const paddedTarget = "0x" + PAY_TO_ADDRESS.toLowerCase().replace(/^0x/, "").padStart(64, "0");
const arbCfg = EVM_PAYMENT_CHAINS.arbitrum;
const parsedHit = parseReceiptForStablecoinPayment(
  {
    status: "0x1",
    logs: [
      {
        address: arbCfg.tokens.USDT.address,
        topics: [
          "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
          "0x" + "1".repeat(64),
          paddedTarget,
        ],
        data: "0x" + BigInt(19_000_000).toString(16).padStart(64, "0"),
      },
    ],
  },
  arbCfg
);
assert.equal(parsedHit.token, "USDT");
assert.equal(parsedHit.amountUsd, 19);

const txRes = await verifyOnChainStablecoinOrder({
  chain: "arbitrum",
  txHash: "0x" + "b".repeat(64),
  fetchImpl: async () => ({
    ok: true,
    json: async () => ({
      result: {
        status: "0x1",
        logs: [
          {
            address: arbCfg.tokens.USDT.address,
            topics: [
              "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
              "0x" + "1".repeat(64),
              paddedTarget,
            ],
            data: "0x" + BigInt(19_500_000).toString(16).padStart(64, "0"),
          },
        ],
      },
    }),
  }),
});
assert.equal(txRes.verified, true);
assert.ok(txRes.downloadUrl.includes("/api/download-kit?token=ASP-"));

// 4. Full HTTP Server + 402 + Discovery + MCP tests
const server = http.createServer((req, res) => {
  handleHttpRequest(req, res).catch((e) => {
    res.writeHead(500);
    res.end(e.message);
  });
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;

try {
  for (const p of [
    "/",
    "/sitemap.xml",
    "/robots.txt",
    "/llms.txt",
    "/openapi.json",
    "/.well-known/x402.json",
    "/.well-known/mcp.json",
    "/.well-known/mcp/server-card.json",
    "/.well-known/agent-card.json",
    "/api/health",
    "/api/sample/product",
    "/api/sample/search",
    "/api/sample/reviews",
    "/api/sample-kit",
    "/api/kit-manifest",
    "/guides/apple-app-store-lookup-api-guide",
  ]) {
    const r = await fetch(`${base}${p}`);
    assert.equal(r.status, 200, `Expected 200 for ${p}`);
  }
  const headHome = await fetch(`${base}/`, { method: "HEAD" });
  assert.equal(headHome.status, 200);
  const headSitemap = await fetch(`${base}/sitemap.xml`, { method: "HEAD" });
  assert.equal(headSitemap.status, 200);

  for (const paid of ["/api/appstore/product", "/api/appstore/search", "/api/appstore/reviews-miner"]) {
    const r = await fetch(`${base}${paid}`);
    assert.equal(r.status, 402, `Expected 402 for ${paid}`);
    assert.ok(r.headers.get("payment-required"), `Missing PAYMENT-REQUIRED on ${paid}`);
    const body = await r.json();
    assert.equal(body.x402Version, 2);
    assert.ok(body.extensions?.bazaar?.discoverable);
  }

  const mcpList = await fetch(`${base}/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
  });
  assert.equal(mcpList.status, 200);
  const mcpData = await mcpList.json();
  assert.equal(mcpData.result.tools.length, 6);
  for (const t of mcpData.result.tools) {
    assert.equal(t.annotations.readOnlyHint, true);
  }

  const mcpPaidNoHeader = await fetch(`${base}/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: { name: "paid_appstore_product", arguments: { id: "389801252" } },
    }),
  });
  const mcpPaidJson = await mcpPaidNoHeader.json();
  assert.equal(mcpPaidJson.result.isError, true);

  // Download ZIP using verified token
  const dl = await fetch(`${base}${txRes.downloadUrl}`);
  assert.equal(dl.status, 200);
  const dlBuf = Buffer.from(await dl.arrayBuffer());
  assert.equal(dlBuf.subarray(0, 4).toString("hex"), "504b0304");
} finally {
  server.close();
}

// 5. CLI --stdio & --sample roundtrip
const cliSample = spawnSync("node", ["bin/cli.mjs", "--sample"], { cwd: PROJECT_ROOT, encoding: "utf8" });
assert.equal(cliSample.status, 0);
assert.ok(JSON.parse(cliSample.stdout).product.trackId === "389801252");

const cliStdio = spawnSync("node", ["bin/cli.mjs", "--stdio"], {
  cwd: PROJECT_ROOT,
  input:
    JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" }) +
    "\n" +
    JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }) +
    "\n",
  encoding: "utf8",
});
assert.equal(cliStdio.status, 0);
const stdioLines = cliStdio.stdout.trim().split("\n").map((l) => JSON.parse(l));
assert.equal(stdioLines.length, 2);
assert.equal(stdioLines[1].result.tools.length, 6);

console.log("ALL AppStorePulse x402 tests PASSED!");
