/**
 * Streamable HTTP & stdio MCP Server (JSON-RPC 2.0) for AppStorePulse x402.
 */

import {
  DEFAULT_APP_ID,
  DEFAULT_COUNTRY,
  DEFAULT_SEARCH_TERM,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import {
  analyzeAppProduct,
  analyzeAppSearch,
  mineAppReviews,
  normalizeCountry,
  normalizeLimit,
  normalizeTerm,
  parseAppId,
} from "./appStoreEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

export const MCP_TOOLS = [
  {
    name: "audit_appstore_product",
    description:
      "FREE. Fetch live official Apple App Store lookup metadata, monetization model, update cadence, and ASO readiness score for any trackId or apps.apple.com URL.",
    annotations: {
      title: "Free Apple App Store Product & ASO Audit",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        id: {
          type: "string",
          maxLength: 512,
          description: "Numeric App Store trackId (e.g. '389801252') or apps.apple.com URL",
        },
        country: {
          type: "string",
          minLength: 2,
          maxLength: 2,
          description: "Two-letter Apple storefront code (default: 'us')",
        },
      },
      required: ["id"],
    },
  },
  {
    name: "search_appstore_competitors",
    description:
      "FREE. Rank live Apple App Store SERP competitors for any keyword, computing price distribution, sub-1k rating opportunities, and entry difficulty.",
    annotations: {
      title: "Free App Store SERP Saturation Ranker",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        term: {
          type: "string",
          minLength: 2,
          maxLength: 120,
          description: "App Store search keyword (e.g. 'ai note taker')",
        },
        country: {
          type: "string",
          minLength: 2,
          maxLength: 2,
          description: "Two-letter Apple storefront code (default: 'us')",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 25,
          description: "Number of top results to inspect (1-25, default 10)",
        },
      },
      required: ["term"],
    },
  },
  {
    name: "mine_appstore_reviews",
    description:
      "FREE. Pull Apple's official recent customer reviews RSS feed for an App Store id and cluster 1-2 star churn complaints and feature requests.",
    annotations: {
      title: "Free App Store 1-2 Star Review Pain Miner",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        id: {
          type: "string",
          maxLength: 512,
          description: "Numeric App Store trackId or apps.apple.com URL",
        },
        country: {
          type: "string",
          minLength: 2,
          maxLength: 2,
          description: "Two-letter Apple storefront code (default: 'us')",
        },
      },
      required: ["id"],
    },
  },
  {
    name: "paid_appstore_product",
    description:
      "PAID ($0.002 Base USDC via x402). Machine-verified Apple App Store product intelligence with SHA-256 auditReceipt.",
    annotations: {
      title: "Paid Verified App Store Product Audit (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        id: { type: "string", maxLength: 512, description: "Numeric App Store trackId or URL" },
        country: { type: "string", minLength: 2, maxLength: 2, description: "Two-letter storefront code" },
      },
      required: ["id"],
    },
  },
  {
    name: "paid_appstore_search",
    description:
      "PAID ($0.003 Base USDC via x402). Machine-verified App Store SERP competitor ranker & entry difficulty with SHA-256 auditReceipt.",
    annotations: {
      title: "Paid Verified App Store SERP Ranker (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        term: { type: "string", minLength: 2, maxLength: 120, description: "App Store search keyword" },
        country: { type: "string", minLength: 2, maxLength: 2, description: "Two-letter storefront code" },
        limit: { type: "integer", minimum: 1, maximum: 25, description: "Top results count (1-25)" },
      },
      required: ["term"],
    },
  },
  {
    name: "paid_appstore_reviews",
    description:
      "PAID ($0.004 Base USDC via x402). Machine-verified 1-2 star App Store review pain-point miner with SHA-256 auditReceipt.",
    annotations: {
      title: "Paid Verified App Store Review Pain Miner (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        id: { type: "string", maxLength: 512, description: "Numeric App Store trackId or URL" },
        country: { type: "string", minLength: 2, maxLength: 2, description: "Two-letter storefront code" },
      },
      required: ["id"],
    },
  },
];

function okResult(data, settlement = null) {
  return {
    content: [{ type: "text", text: JSON.stringify(settlement ? { ...data, settlement } : data, null, 2) }],
    structuredContent: settlement ? { ...data, settlement } : data,
  };
}

function errResult(message, extra = null) {
  return {
    isError: true,
    content: [{ type: "text", text: JSON.stringify(extra ? { error: message, ...extra } : { error: message }, null, 2) }],
  };
}

export async function executeMcpToolCall({ name, args = {}, headers = {}, baseUrl = "https://appstore.psyverse.fun" }) {
  try {
    if (name === "audit_appstore_product") {
      const id = parseAppId(args.id || DEFAULT_APP_ID);
      const country = normalizeCountry(args.country || DEFAULT_COUNTRY);
      return okResult(await analyzeAppProduct({ id, country }));
    }

    if (name === "search_appstore_competitors") {
      const term = normalizeTerm(args.term || DEFAULT_SEARCH_TERM);
      const country = normalizeCountry(args.country || DEFAULT_COUNTRY);
      const limit = normalizeLimit(args.limit, 10);
      return okResult(await analyzeAppSearch({ term, country, limit }));
    }

    if (name === "mine_appstore_reviews") {
      const id = parseAppId(args.id || DEFAULT_APP_ID);
      const country = normalizeCountry(args.country || DEFAULT_COUNTRY);
      return okResult(await mineAppReviews({ id, country }));
    }

    const paidSpecs = {
      paid_appstore_product: {
        amountAtomic: PRICING.productAtomic,
        resourceUrl: `${baseUrl}/api/appstore/product`,
        description: "Verified Apple App Store product intelligence & ASO audit ($0.002 Base USDC).",
        run: async () =>
          analyzeAppProduct({
            id: parseAppId(args.id || DEFAULT_APP_ID),
            country: normalizeCountry(args.country || DEFAULT_COUNTRY),
          }),
      },
      paid_appstore_search: {
        amountAtomic: PRICING.searchAtomic,
        resourceUrl: `${baseUrl}/api/appstore/search`,
        description: "Verified App Store SERP competitor ranker ($0.003 Base USDC).",
        run: async () =>
          analyzeAppSearch({
            term: normalizeTerm(args.term || DEFAULT_SEARCH_TERM),
            country: normalizeCountry(args.country || DEFAULT_COUNTRY),
            limit: normalizeLimit(args.limit, 10),
          }),
      },
      paid_appstore_reviews: {
        amountAtomic: PRICING.reviewsAtomic,
        resourceUrl: `${baseUrl}/api/appstore/reviews-miner`,
        description: "Verified 1-2 star App Store review pain-point miner ($0.004 Base USDC).",
        run: async () =>
          mineAppReviews({
            id: parseAppId(args.id || DEFAULT_APP_ID),
            country: normalizeCountry(args.country || DEFAULT_COUNTRY),
          }),
      },
    };

    const spec = paidSpecs[name];
    if (!spec) {
      return errResult(`Unknown tool: ${name}`);
    }

    const paymentPayload = extractPaymentHeader(headers);
    if (!paymentPayload) {
      const challenge = buildPaymentRequiredBody({
        amountAtomic: spec.amountAtomic,
        resourceUrl: spec.resourceUrl,
        description: spec.description,
      });
      return errResult("x402 Payment Required", { paymentRequired: challenge });
    }

    const settled = await verifyAndSettleX402({
      paymentPayload,
      amountAtomic: spec.amountAtomic,
      resourceUrl: spec.resourceUrl,
      description: spec.description,
    });
    if (!settled.ok) {
      return errResult(settled.error, settled.details || null);
    }

    const output = await spec.run();
    return okResult(output, settled.settlement);
  } catch (err) {
    return errResult(err?.message || "Tool execution failed");
  }
}

export async function handleMcpJsonRpc(rpc, { headers = {}, baseUrl = "https://appstore.psyverse.fun" } = {}) {
  const id = rpc?.id ?? null;
  const method = rpc?.method;

  if (method === "notifications/initialized") {
    return null;
  }

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: rpc?.params?.protocolVersion || "2025-03-26",
        capabilities: { tools: { listChanged: false } },
        serverInfo: {
          name: SERVICE_ID,
          title: SERVICE_NAME,
          version: SERVICE_VERSION,
        },
      },
    };
  }

  if (method === "ping") {
    return { jsonrpc: "2.0", id, result: {} };
  }

  if (method === "tools/list") {
    return {
      jsonrpc: "2.0",
      id,
      result: { tools: MCP_TOOLS },
    };
  }

  if (method === "tools/call") {
    const toolName = rpc?.params?.name;
    const args = rpc?.params?.arguments || {};
    const result = await executeMcpToolCall({ name: toolName, args, headers, baseUrl });
    return { jsonrpc: "2.0", id, result };
  }

  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}

export async function handleMcpRequest({ method, body, headers, baseUrl }) {
  if (method === "GET") {
    return {
      statusCode: 200,
      payload: {
        ok: true,
        service: SERVICE_ID,
        transport: "streamable-http",
        tools: MCP_TOOLS.map((t) => ({ name: t.name, title: t.annotations.title })),
      },
    };
  }

  if (Array.isArray(body)) {
    const out = [];
    for (const item of body) {
      const r = await handleMcpJsonRpc(item, { headers, baseUrl });
      if (r) out.push(r);
    }
    return { statusCode: out.length ? 200 : 202, payload: out };
  }

  const res = await handleMcpJsonRpc(body, { headers, baseUrl });
  return { statusCode: res ? 200 : 202, payload: res };
}
