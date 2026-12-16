#!/usr/bin/env node
/**
 * AppStorePulse x402 CLI & Local stdio MCP Server.
 */

import readline from "node:readline";
import { DEFAULT_APP_ID, DEFAULT_COUNTRY, DEFAULT_SEARCH_TERM } from "../src/config.js";
import {
  analyzeAppProduct,
  analyzeAppSearch,
  getSampleProduct,
  getSampleReviews,
  getSampleSearch,
  mineAppReviews,
} from "../src/appStoreEngine.js";
import { handleMcpJsonRpc } from "../src/mcp.js";

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--stdio") out.stdio = true;
    else if (a === "--sample") out.sample = true;
    else if (a === "--product") out.product = argv[++i] || DEFAULT_APP_ID;
    else if (a === "--search") out.search = argv[++i] || DEFAULT_SEARCH_TERM;
    else if (a === "--reviews") out.reviews = argv[++i] || DEFAULT_APP_ID;
    else if (a === "--country") out.country = argv[++i] || DEFAULT_COUNTRY;
    else if (a === "--limit") out.limit = Number(argv[++i] || 10);
    else if (a === "--help" || a === "-h") out.help = true;
  }
  return out;
}

async function runStdio() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const rpc = JSON.parse(trimmed);
      const reply = await handleMcpJsonRpc(rpc);
      if (reply) process.stdout.write(`${JSON.stringify(reply)}\n`);
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.stdio) {
    await runStdio();
    return;
  }
  if (args.sample) {
    console.log(JSON.stringify({
      product: getSampleProduct(),
      search: getSampleSearch(),
      reviews: getSampleReviews(),
    }, null, 2));
    return;
  }
  if (args.product) {
    console.log(JSON.stringify(await analyzeAppProduct({ id: args.product, country: args.country }), null, 2));
    return;
  }
  if (args.search) {
    console.log(
      JSON.stringify(await analyzeAppSearch({ term: args.search, country: args.country, limit: args.limit }), null, 2)
    );
    return;
  }
  if (args.reviews) {
    console.log(JSON.stringify(await mineAppReviews({ id: args.reviews, country: args.country }), null, 2));
    return;
  }
  console.log(`Usage:
  appstorepulse-x402 --stdio
  appstorepulse-x402 --sample
  appstorepulse-x402 --product 389801252 --country us
  appstorepulse-x402 --search "ai note taker" --country us --limit 10
  appstorepulse-x402 --reviews 389801252 --country us`);
}

main().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
