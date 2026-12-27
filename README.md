# AppStorePulse x402 · Apple App Store ASO & Review Pain-Point Observatory

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-appstorepulse-x402-5337e4be/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-appstorepulse-x402-5337e4be)

Live, zero-API-key Apple App Store product intelligence, ASO SERP saturation ranker, and 1–2 star customer review pain-point miner for indie iOS builders, growth teams, and autonomous AI agents.

## Links

- **Live:** [appstore.psyverse.fun](https://appstore.psyverse.fun)
- **MCP Endpoint:** `https://appstore.psyverse.fun/mcp`
- **A2A Agent Card:** [appstore.psyverse.fun/.well-known/agent-card.json](https://appstore.psyverse.fun/.well-known/agent-card.json)
- **x402 Discovery:** [appstore.psyverse.fun/.well-known/x402.json](https://appstore.psyverse.fun/.well-known/x402.json)
- **Bundle Hub ($59 All-Kit):** [sovereign-ai.psyverse.fun](https://sovereign-ai.psyverse.fun)
- **GitHub:** [github.com/gewenbo01-debug/appstorepulse-x402](https://github.com/gewenbo01-debug/appstorepulse-x402)

## Endpoints

| Endpoint | Method | Price | Output |
| :--- | :--- | :--- | :--- |
| `/api/appstore/product` | GET / POST | `$0.002` Base USDC | Full official iTunes Lookup metadata, ASO keyword density, release cadence & SHA-256 receipt |
| `/api/appstore/search` | GET / POST | `$0.003` Base USDC | Live App Store SERP top-N competitor ranker, pricing split & entry-difficulty score |
| `/api/appstore/reviews-miner` | GET / POST | `$0.004` Base USDC | Apple RSS 1–2★ churn complaint clustering, verbatim quotes & feature request extraction |
| `/api/scan` | GET / POST | Free | Quick live product, SERP, or review preview for interactive UI & CLI |
| `/mcp` | POST | Free + x402 | 6 read-only annotated MCP tools (`audit_appstore_product`, `search_appstore_competitors`, `mine_appstore_reviews`, + paid x402 variants) |

## Quick CLI / Local `stdio` MCP

```bash
npx -y github:gewenbo01-debug/appstorepulse-x402 --product 389801252 --country us
npx -y github:gewenbo01-debug/appstorepulse-x402 --search "ai note taker" --country us
npx -y github:gewenbo01-debug/appstorepulse-x402 --reviews 389801252 --country us
npx -y github:gewenbo01-debug/appstorepulse-x402 --stdio
```

## About

Part of the [Psyverse](https://psyverse.fun) portfolio by [Gewenbo](https://psyverse.fun).
