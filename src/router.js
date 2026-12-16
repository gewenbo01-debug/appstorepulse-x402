/**
 * Shared HTTP router for Vercel Serverless (api/index.js) and local Node server (server.js).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  APPSTORE_GUIDES,
  CANONICAL_URL,
  DEFAULT_APP_ID,
  DEFAULT_COUNTRY,
  DEFAULT_SEARCH_TERM,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import {
  buildA2aAgentCard,
  buildLlmsTxt,
  buildMcpManifest,
  buildMcpServerCard,
  buildOpenApiSpec,
  buildSitemapXml,
  buildX402Catalog,
} from "./discovery.js";
import { MCP_TOOLS, handleMcpRequest } from "./mcp.js";
import { renderBadgeSvg, renderGuidePage, renderHomePage, renderReportPage } from "./pages.js";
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
} from "./appStoreEngine.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  getKitManifest,
  verifyKitToken,
  verifyOnChainStablecoinOrder,
} from "./txVerifier.js";
import {
  buildCompactPaymentHeader,
  buildPaymentRequiredBody,
  extractPaymentHeader,
  verifyAndSettleX402,
} from "./x402.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, "..", "public");

function corsHeaders(extra = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, PAYMENT-SIGNATURE, X-PAYMENT, Authorization",
    "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE",
    ...extra,
  };
}

function sendRaw(req, res, statusCode, body, headers = {}) {
  res.writeHead(statusCode, corsHeaders(headers));
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  res.end(body);
}

function sendJson(req, res, statusCode, data, extraHeaders = {}) {
  sendRaw(req, res, statusCode, JSON.stringify(data, null, 2), {
    "Content-Type": "application/json; charset=utf-8",
    ...extraHeaders,
  });
}

function sendHtml(req, res, statusCode, html) {
  sendRaw(req, res, statusCode, html, {
    "Content-Type": "text/html; charset=utf-8",
  });
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function getBaseUrl(req) {
  const host = req.headers["x-forwarded-host"] || req.headers.host || "";
  if (host.includes("appstore.psyverse.fun")) return CANONICAL_URL;
  if (!host) return CANONICAL_URL;
  const proto =
    req.headers["x-forwarded-proto"] ||
    (host.startsWith("127.0.0.1") || host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

async function handlePaidX402Route({
  req,
  res,
  baseUrl,
  amountAtomic,
  description,
  bazaarMeta,
  validateInput,
  runner,
}) {
  const resourceUrl = `${baseUrl}${new URL(req.url, baseUrl).pathname}`;
  const paymentPayload = extractPaymentHeader(req.headers);

  if (!paymentPayload) {
    const body = buildPaymentRequiredBody({ amountAtomic, resourceUrl, description, bazaarMeta });
    const headerVal = buildCompactPaymentHeader({ amountAtomic, resourceUrl, description });
    sendJson(req, res, 402, body, { "PAYMENT-REQUIRED": headerVal });
    return;
  }

  let validated;
  try {
    validated = await validateInput();
  } catch (err) {
    sendJson(req, res, 400, { error: err?.message || "Invalid request input" });
    return;
  }

  try {
    const settled = await verifyAndSettleX402({
      paymentPayload,
      amountAtomic,
      resourceUrl,
      description,
    });
    if (!settled.ok) {
      const body = buildPaymentRequiredBody({ amountAtomic, resourceUrl, description, bazaarMeta });
      const headerVal = buildCompactPaymentHeader({ amountAtomic, resourceUrl, description });
      sendJson(
        req,
        res,
        402,
        { ...body, error: settled.error, details: settled.details || null },
        { "PAYMENT-REQUIRED": headerVal }
      );
      return;
    }

    const result = await runner(validated);
    sendJson(
      req,
      res,
      200,
      { ...result, settlement: settled.settlement },
      {
        "PAYMENT-RESPONSE": settled.paymentResponseHeader,
        "X-PAYMENT-RESPONSE": settled.paymentResponseHeader,
      }
    );
  } catch (err) {
    sendJson(req, res, 502, { error: err?.message || "Upstream Apple lookup error" });
  }
}

export async function handleHttpRequest(req, res) {
  if (req.method === "OPTIONS") {
    sendRaw(req, res, 204, "");
    return;
  }

  const baseUrl = getBaseUrl(req);
  const urlObj = new URL(req.url, baseUrl);
  const pathname = urlObj.pathname;

  if (pathname === "/icon.svg") {
    const svg = fs.readFileSync(path.join(PUBLIC_DIR, "icon.svg"), "utf8");
    sendRaw(req, res, 200, svg, { "Content-Type": "image/svg+xml; charset=utf-8" });
    return;
  }

  if (pathname === "/og.png" || pathname === "/logo-400.png") {
    const fp = path.join(PUBLIC_DIR, pathname.slice(1));
    if (fs.existsSync(fp)) {
      sendRaw(req, res, 200, fs.readFileSync(fp), { "Content-Type": "image/png" });
      return;
    }
    sendJson(req, res, 404, { error: `${pathname} not generated yet` });
    return;
  }

  if (pathname === "/robots.txt") {
    sendRaw(req, res, 200, `User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap.xml\n`, {
      "Content-Type": "text/plain; charset=utf-8",
    });
    return;
  }

  if (pathname === "/sitemap.xml") {
    sendRaw(req, res, 200, buildSitemapXml(baseUrl), { "Content-Type": "application/xml; charset=utf-8" });
    return;
  }

  if (pathname === "/llms.txt") {
    sendRaw(req, res, 200, buildLlmsTxt(baseUrl), { "Content-Type": "text/plain; charset=utf-8" });
    return;
  }

  if (pathname === "/openapi.json") {
    sendJson(req, res, 200, buildOpenApiSpec(baseUrl));
    return;
  }

  if (pathname === "/.well-known/x402" || pathname === "/.well-known/x402.json") {
    sendJson(req, res, 200, buildX402Catalog(baseUrl));
    return;
  }

  if (pathname === "/.well-known/mcp.json") {
    sendJson(req, res, 200, buildMcpManifest(baseUrl));
    return;
  }

  if (pathname === "/.well-known/mcp/server-card.json") {
    sendJson(req, res, 200, buildMcpServerCard(baseUrl));
    return;
  }

  if (pathname === "/.well-known/agent-card.json" || pathname === "/.well-known/agent.json") {
    sendJson(req, res, 200, buildA2aAgentCard(baseUrl));
    return;
  }

  if (pathname === "/api/health") {
    sendJson(req, res, 200, {
      ok: true,
      service: SERVICE_ID,
      name: SERVICE_NAME,
      version: SERVICE_VERSION,
      payTo: PAY_TO_ADDRESS,
      network: "eip155:8453",
      pricingUsd: {
        product: 0.002,
        search: 0.003,
        reviewsMiner: 0.004,
        kit: PRICING.kitUsd,
      },
      mcpTools: MCP_TOOLS.length,
    });
    return;
  }

  if (pathname === "/api/sample/product") {
    sendJson(req, res, 200, getSampleProduct());
    return;
  }

  if (pathname === "/api/sample/search") {
    sendJson(req, res, 200, getSampleSearch());
    return;
  }

  if (pathname === "/api/sample/reviews") {
    sendJson(req, res, 200, getSampleReviews());
    return;
  }

  if (pathname === "/api/kit-manifest") {
    sendJson(req, res, 200, getKitManifest());
    return;
  }

  if (pathname === "/api/sample-kit") {
    const zip = buildSampleZipBuffer();
    sendRaw(req, res, 200, zip, {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="appstore-aso-starter-sample.zip"',
    });
    return;
  }

  if (pathname === "/api/verify-tx" && req.method === "POST") {
    try {
      const body = await readJsonBody(req);
      const result = await verifyOnChainStablecoinOrder({
        chain: body.chain || "base",
        txHash: body.txHash || "",
      });
      sendJson(req, res, result.verified ? 200 : 400, result);
    } catch (err) {
      sendJson(req, res, 400, { verified: false, error: err?.message || "Invalid request" });
    }
    return;
  }

  if (pathname === "/api/download-kit") {
    const token = urlObj.searchParams.get("token") || "";
    const claims = verifyKitToken(token);
    if (!claims) {
      sendJson(req, res, 401, { error: "Invalid or expired download token" });
      return;
    }
    const zip = buildZipBuffer();
    sendRaw(req, res, 200, zip, {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="appstore-aso-intel-kit-v1.0.zip"',
    });
    return;
  }

  if (pathname === "/api/scan") {
    try {
      const body = req.method === "POST" ? await readJsonBody(req) : {};
      const mode = String(urlObj.searchParams.get("mode") || body.mode || "product").toLowerCase();
      const country = normalizeCountry(urlObj.searchParams.get("country") || body.country || DEFAULT_COUNTRY);
      if (mode === "search") {
        const term = normalizeTerm(urlObj.searchParams.get("term") || body.term || DEFAULT_SEARCH_TERM);
        const limit = normalizeLimit(urlObj.searchParams.get("limit") || body.limit, 10);
        sendJson(req, res, 200, await analyzeAppSearch({ term, country, limit }));
        return;
      }
      if (mode === "reviews") {
        const id = parseAppId(urlObj.searchParams.get("id") || body.id || DEFAULT_APP_ID);
        sendJson(req, res, 200, await mineAppReviews({ id, country }));
        return;
      }
      const id = parseAppId(urlObj.searchParams.get("id") || body.id || DEFAULT_APP_ID);
      sendJson(req, res, 200, await analyzeAppProduct({ id, country }));
    } catch (err) {
      sendJson(req, res, 400, { error: err?.message || "Scan failed" });
    }
    return;
  }

  if (pathname === "/api/appstore/product") {
    await handlePaidX402Route({
      req,
      res,
      baseUrl,
      amountAtomic: PRICING.productAtomic,
      description: "Full official Apple App Store product profile, ASO score & SHA-256 receipt ($0.002 Base USDC).",
      bazaarMeta: {
        name: "AppStorePulse Product Audit",
        method: req.method === "POST" ? "POST" : "GET",
        queryParams: { id: DEFAULT_APP_ID, country: DEFAULT_COUNTRY },
        bodyParams: { id: DEFAULT_APP_ID, country: DEFAULT_COUNTRY },
        outputExample: getSampleProduct(),
      },
      validateInput: async () => {
        const body = req.method === "POST" ? await readJsonBody(req) : {};
        return {
          id: parseAppId(urlObj.searchParams.get("id") || body.id || DEFAULT_APP_ID),
          country: normalizeCountry(urlObj.searchParams.get("country") || body.country || DEFAULT_COUNTRY),
        };
      },
      runner: ({ id, country }) => analyzeAppProduct({ id, country }),
    });
    return;
  }

  if (pathname === "/api/appstore/search") {
    await handlePaidX402Route({
      req,
      res,
      baseUrl,
      amountAtomic: PRICING.searchAtomic,
      description: "Live App Store SERP competitor ranker & entry difficulty verdict ($0.003 Base USDC).",
      bazaarMeta: {
        name: "AppStorePulse SERP Competitor Ranker",
        method: req.method === "POST" ? "POST" : "GET",
        queryParams: { term: DEFAULT_SEARCH_TERM, country: DEFAULT_COUNTRY, limit: "10" },
        bodyParams: { term: DEFAULT_SEARCH_TERM, country: DEFAULT_COUNTRY, limit: "10" },
        outputExample: getSampleSearch(),
      },
      validateInput: async () => {
        const body = req.method === "POST" ? await readJsonBody(req) : {};
        return {
          term: normalizeTerm(urlObj.searchParams.get("term") || body.term || DEFAULT_SEARCH_TERM),
          country: normalizeCountry(urlObj.searchParams.get("country") || body.country || DEFAULT_COUNTRY),
          limit: normalizeLimit(urlObj.searchParams.get("limit") || body.limit, 10),
        };
      },
      runner: ({ term, country, limit }) => analyzeAppSearch({ term, country, limit }),
    });
    return;
  }

  if (pathname === "/api/appstore/reviews-miner") {
    await handlePaidX402Route({
      req,
      res,
      baseUrl,
      amountAtomic: PRICING.reviewsAtomic,
      description: "Apple RSS 1-2 star customer review churn clustering & feature request miner ($0.004 Base USDC).",
      bazaarMeta: {
        name: "AppStorePulse Review Pain Miner",
        method: req.method === "POST" ? "POST" : "GET",
        queryParams: { id: DEFAULT_APP_ID, country: DEFAULT_COUNTRY },
        bodyParams: { id: DEFAULT_APP_ID, country: DEFAULT_COUNTRY },
        outputExample: getSampleReviews(),
      },
      validateInput: async () => {
        const body = req.method === "POST" ? await readJsonBody(req) : {};
        return {
          id: parseAppId(urlObj.searchParams.get("id") || body.id || DEFAULT_APP_ID),
          country: normalizeCountry(urlObj.searchParams.get("country") || body.country || DEFAULT_COUNTRY),
        };
      },
      runner: ({ id, country }) => mineAppReviews({ id, country }),
    });
    return;
  }

  if (pathname === "/mcp") {
    const body = req.method === "POST" ? await readJsonBody(req) : null;
    const result = await handleMcpRequest({
      method: req.method,
      body,
      headers: req.headers,
      baseUrl,
    });
    if (result.payload === null) {
      sendRaw(req, res, result.statusCode, "");
      return;
    }
    sendJson(req, res, result.statusCode, result.payload);
    return;
  }

  if (pathname === "/badge.svg") {
    try {
      const id = parseAppId(urlObj.searchParams.get("id") || DEFAULT_APP_ID);
      const country = normalizeCountry(urlObj.searchParams.get("country") || DEFAULT_COUNTRY);
      const p = await analyzeAppProduct({ id, country });
      const svg = renderBadgeSvg({
        label: "ASO Grade",
        value: `${p.asoGrade} ${p.asoReadinessScore}/100`,
        color: p.asoReadinessScore >= 80 ? "#14f195" : "#38bdf8",
      });
      sendRaw(req, res, 200, svg, { "Content-Type": "image/svg+xml; charset=utf-8" });
    } catch {
      const svg = renderBadgeSvg({ label: "AppStorePulse", value: "Live x402", color: "#38bdf8" });
      sendRaw(req, res, 200, svg, { "Content-Type": "image/svg+xml; charset=utf-8" });
    }
    return;
  }

  if (pathname === "/report") {
    try {
      const id = parseAppId(urlObj.searchParams.get("id") || DEFAULT_APP_ID);
      const country = normalizeCountry(urlObj.searchParams.get("country") || DEFAULT_COUNTRY);
      const [product, reviews] = await Promise.all([
        analyzeAppProduct({ id, country }),
        mineAppReviews({ id, country }),
      ]);
      sendHtml(req, res, 200, renderReportPage({ product, reviews, id, country }));
    } catch (err) {
      sendHtml(
        req,
        res,
        400,
        renderReportPage({ product: null, reviews: null, error: err?.message || "Invalid report query" })
      );
    }
    return;
  }

  if (pathname.startsWith("/guides/")) {
    const slug = pathname.slice("/guides/".length).replace(/\/+$/, "");
    const guide = APPSTORE_GUIDES.find((g) => g.slug === slug);
    if (guide) {
      sendHtml(req, res, 200, renderGuidePage(guide));
      return;
    }
  }

  if (pathname === "/") {
    sendHtml(req, res, 200, renderHomePage(baseUrl));
    return;
  }

  sendJson(req, res, 404, { error: "Not found", path: pathname });
}
