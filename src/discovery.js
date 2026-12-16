/**
 * Machine-readable discovery documents for AppStorePulse x402.
 */

import {
  APPSTORE_GUIDES,
  BASE_USDC_ADDRESS,
  CANONICAL_URL,
  DEFAULT_APP_ID,
  DEFAULT_COUNTRY,
  DEFAULT_SEARCH_TERM,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import { getSampleProduct, getSampleReviews, getSampleSearch } from "./appStoreEngine.js";
import { buildPaymentRequiredBody } from "./x402.js";

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  const productChallenge = buildPaymentRequiredBody({
    amountAtomic: PRICING.productAtomic,
    resourceUrl: `${baseUrl}/api/appstore/product`,
    description: "Full Apple App Store product profile, ASO score, update cadence & SHA-256 receipt ($0.002 Base USDC).",
    bazaarMeta: {
      name: "AppStorePulse Product Audit",
      method: "GET",
      queryParams: { id: DEFAULT_APP_ID, country: DEFAULT_COUNTRY },
      outputExample: getSampleProduct(),
    },
  });

  const searchChallenge = buildPaymentRequiredBody({
    amountAtomic: PRICING.searchAtomic,
    resourceUrl: `${baseUrl}/api/appstore/search`,
    description: "Live App Store SERP competitor saturation ranker & pricing gap verdict ($0.003 Base USDC).",
    bazaarMeta: {
      name: "AppStorePulse SERP Competitor Ranker",
      method: "GET",
      queryParams: { term: DEFAULT_SEARCH_TERM, country: DEFAULT_COUNTRY, limit: "10" },
      outputExample: getSampleSearch(),
    },
  });

  const reviewsChallenge = buildPaymentRequiredBody({
    amountAtomic: PRICING.reviewsAtomic,
    resourceUrl: `${baseUrl}/api/appstore/reviews-miner`,
    description: "Apple RSS 1-2 star customer review churn clustering & feature request miner ($0.004 Base USDC).",
    bazaarMeta: {
      name: "AppStorePulse Review Pain Miner",
      method: "GET",
      queryParams: { id: DEFAULT_APP_ID, country: DEFAULT_COUNTRY },
      outputExample: getSampleReviews(),
    },
  });

  return {
    x402Version: 2,
    service: SERVICE_NAME,
    serviceId: SERVICE_ID,
    version: SERVICE_VERSION,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    resources: [
      `${baseUrl}/api/appstore/product`,
      `${baseUrl}/api/appstore/search`,
      `${baseUrl}/api/appstore/reviews-miner`,
    ],
    endpoints: [
      { path: "/api/appstore/product", method: "GET", priceUsd: "0.002", amountAtomic: PRICING.productAtomic },
      { path: "/api/appstore/search", method: "GET", priceUsd: "0.003", amountAtomic: PRICING.searchAtomic },
      { path: "/api/appstore/reviews-miner", method: "GET", priceUsd: "0.004", amountAtomic: PRICING.reviewsAtomic },
    ],
    freeEndpoints: [
      "/api/health",
      "/api/scan",
      "/api/sample/product",
      "/api/sample/search",
      "/api/sample/reviews",
      "/api/sample-kit",
      "/mcp",
    ],
    sampleUrl: `${baseUrl}/api/sample/product`,
    accepts: [
      ...productChallenge.accepts,
      ...searchChallenge.accepts,
      ...reviewsChallenge.accepts,
    ],
    extensions: productChallenge.extensions,
    mcp: `${baseUrl}/mcp`,
    agentCard: `${baseUrl}/.well-known/agent-card.json`,
    openapi: `${baseUrl}/openapi.json`,
    llms: `${baseUrl}/llms.txt`,
  };
}

export function buildMcpManifest(baseUrl = CANONICAL_URL) {
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json",
    name: `io.github.gewenbo01-debug/${SERVICE_ID}`,
    title: SERVICE_NAME,
    version: SERVICE_VERSION,
    description:
      "Zero-API-key Apple App Store product intelligence, live ASO SERP saturation ranker, and 1-2 star customer review pain-point miner.",
    url: baseUrl,
    remotes: [{ type: "streamable-http", url: `${baseUrl}/mcp` }],
  };
}

export function buildMcpServerCard(baseUrl = CANONICAL_URL) {
  return {
    serverInfo: {
      name: SERVICE_ID,
      title: SERVICE_NAME,
      version: SERVICE_VERSION,
      description:
        "Zero-API-key Apple App Store product intelligence, live ASO SERP saturation ranker, and 1-2 star review pain-point miner via MCP & x402.",
      websiteUrl: baseUrl,
    },
    transport: {
      type: "streamable-http",
      endpoint: `${baseUrl}/mcp`,
    },
    capabilities: { tools: true, resources: false, prompts: false },
    payment: {
      protocol: "x402",
      network: "eip155:8453",
      asset: "USDC",
      payTo: PAY_TO_ADDRESS,
    },
  };
}

export function buildA2aAgentCard(baseUrl = CANONICAL_URL) {
  return {
    name: SERVICE_NAME,
    description:
      "Autonomous Apple App Store ASO & review intelligence oracle. Fetches live iTunes Lookup metadata, scores App Store SERP entry difficulty, and clusters 1-2 star customer review churn drivers.",
    url: `${baseUrl}/api/appstore/product`,
    version: SERVICE_VERSION,
    provider: { organization: "Psyverse", url: "https://psyverse.fun" },
    documentationUrl: `${baseUrl}/llms.txt`,
    capabilities: { streaming: false, pushNotifications: false },
    defaultInputModes: ["application/json", "text/plain"],
    defaultOutputModes: ["application/json"],
    skills: [
      {
        id: "appstore-aso-and-reviews-intel",
        name: "Apple App Store Product, SERP & Review Pain-Point Miner",
        description:
          "Inspect live App Store app profiles, rank keyword SERP competition, and cluster 1-2 star RSS customer reviews with zero API keys.",
        tags: ["appstore", "itunes", "aso", "reviews", "competitors", "base-usdc", "x402"],
        examples: [
          "id=389801252&country=us",
          "term=ai+note+taker&country=us&limit=10",
        ],
      },
    ],
    payment: {
      protocol: "x402",
      priceUsd: "0.002",
      network: "eip155:8453",
      asset: "USDC",
      payTo: PAY_TO_ADDRESS,
    },
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  return {
    openapi: "3.1.0",
    info: {
      title: `${SERVICE_NAME} API`,
      version: SERVICE_VERSION,
      description:
        "Zero-API-key Apple App Store product lookup, ASO SERP saturation ranker, and 1-2 star customer review pain-point miner.",
      "x-guidance":
        "Use FREE GET /api/scan or /api/sample/* first. Call PAID GET/POST /api/appstore/product ($0.002), /api/appstore/search ($0.003), or /api/appstore/reviews-miner ($0.004) via Base USDC x402.",
      contact: {
        name: "Psyverse",
        url: PAYMENT_PORTAL,
      },
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: {
          summary: "Service health and endpoint pricing",
          security: [],
          responses: { 200: { description: "OK" } },
        },
      },
      "/api/scan": {
        get: {
          summary: "Free live preview across product lookup, SERP search, or review pain-point mining",
          security: [],
          parameters: [
            { name: "mode", in: "query", schema: { type: "string", enum: ["product", "search", "reviews"], default: "product" } },
            { name: "id", in: "query", schema: { type: "string", default: DEFAULT_APP_ID } },
            { name: "term", in: "query", schema: { type: "string", default: DEFAULT_SEARCH_TERM } },
            { name: "country", in: "query", schema: { type: "string", default: "us" } },
          ],
          responses: { 200: { description: "Live App Store preview result" } },
        },
      },
      "/api/appstore/product": {
        get: {
          summary: "Paid x402 ($0.002 Base USDC) Apple App Store product profile & ASO audit",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: BASE_USDC_ADDRESS } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          parameters: [
            { name: "id", in: "query", required: false, schema: { type: "string", default: DEFAULT_APP_ID } },
            { name: "country", in: "query", required: false, schema: { type: "string", default: DEFAULT_COUNTRY } },
          ],
          responses: {
            200: { description: "Verified App Store product audit with SHA-256 receipt" },
            402: { description: "x402 Payment Required" },
          },
        },
      },
      "/api/appstore/search": {
        get: {
          summary: "Paid x402 ($0.003 Base USDC) App Store SERP competitor ranker & entry difficulty",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: BASE_USDC_ADDRESS } }],
            price: { mode: "fixed", amount: "0.003", currency: "USD" },
          },
          parameters: [
            { name: "term", in: "query", required: false, schema: { type: "string", default: DEFAULT_SEARCH_TERM } },
            { name: "country", in: "query", required: false, schema: { type: "string", default: DEFAULT_COUNTRY } },
            { name: "limit", in: "query", required: false, schema: { type: "integer", default: 10 } },
          ],
          responses: {
            200: { description: "Verified SERP saturation benchmark" },
            402: { description: "x402 Payment Required" },
          },
        },
      },
      "/api/appstore/reviews-miner": {
        get: {
          summary: "Paid x402 ($0.004 Base USDC) 1-2 star App Store customer review pain-point miner",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: BASE_USDC_ADDRESS } }],
            price: { mode: "fixed", amount: "0.004", currency: "USD" },
          },
          parameters: [
            { name: "id", in: "query", required: false, schema: { type: "string", default: DEFAULT_APP_ID } },
            { name: "country", in: "query", required: false, schema: { type: "string", default: DEFAULT_COUNTRY } },
          ],
          responses: {
            200: { description: "Verified churn pain clusters and feature requests" },
            402: { description: "x402 Payment Required" },
          },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  const guideLines = APPSTORE_GUIDES.map((g) => `- [${g.title}](${baseUrl}/guides/${g.slug})`).join("\n");
  return `# ${SERVICE_NAME}

> Zero-API-key Apple App Store product intelligence, live ASO SERP saturation ranker, and 1-2 star customer review pain-point miner via Base USDC x402 & MCP.

## Paid x402 Endpoints (Base USDC / eip155:8453)
- GET/POST ${baseUrl}/api/appstore/product?id=389801252&country=us — $0.002 USDC
- GET/POST ${baseUrl}/api/appstore/search?term=ai+note+taker&country=us&limit=10 — $0.003 USDC
- GET/POST ${baseUrl}/api/appstore/reviews-miner?id=389801252&country=us — $0.004 USDC

## Free Endpoints & MCP
- MCP Streamable HTTP: ${baseUrl}/mcp
- Free Live Scanner: ${baseUrl}/api/scan?mode=product&id=389801252&country=us
- OpenAPI: ${baseUrl}/openapi.json
- A2A Agent Card: ${baseUrl}/.well-known/agent-card.json
- x402 Discovery: ${baseUrl}/.well-known/x402.json

## Guides
${guideLines}
`;
}

export function buildSitemapXml(baseUrl = CANONICAL_URL) {
  const urls = [
    `${baseUrl}/`,
    `${baseUrl}/report?id=${DEFAULT_APP_ID}&country=${DEFAULT_COUNTRY}`,
    ...APPSTORE_GUIDES.map((g) => `${baseUrl}/guides/${g.slug}`),
  ];
  const entries = urls
    .map((u) => `  <url><loc>${u}</loc><changefreq>weekly</changefreq></url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>`;
}
