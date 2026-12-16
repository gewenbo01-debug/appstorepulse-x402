/**
 * Core configuration for AppStorePulse x402.
 */

export const SERVICE_ID = "appstorepulse-x402";
export const SERVICE_NAME = "AppStorePulse x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://appstore.psyverse.fun";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/appstorepulse-x402";
export const GLAMA_CONNECTOR_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/appstorepulse-x402";
export const GLAMA_BADGE_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/appstorepulse-x402/badges/score.svg";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";

export const LICENSE_SIGNING_SECRET =
  process.env.APPSTORE_LICENSE_SECRET || "appstorepulse-x402-aso-kit-secret-2026";

export const PRICING = {
  productAtomic: "2000", // $0.002 USDC on Base
  searchAtomic: "3000", // $0.003 USDC on Base
  reviewsAtomic: "4000", // $0.004 USDC on Base
  kitUsd: 19,
  kitAtomic: 19_000_000,
};

export const DEFAULT_APP_ID = "389801252"; // Instagram (reliable public App Store benchmark)
export const DEFAULT_COUNTRY = "us";
export const DEFAULT_SEARCH_TERM = "ai note taker";

export const EVM_PAYMENT_CHAINS = {
  base: {
    name: "Base Mainnet",
    chainId: 8453,
    nativeSymbol: "ETH",
    rpcUrl: "https://mainnet.base.org",
    rpcUrls: [
      "https://mainnet.base.org",
      "https://base-rpc.publicnode.com",
      "https://1rpc.io/base",
    ],
    tokens: {
      USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
    },
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: 42161,
    nativeSymbol: "ETH",
    rpcUrl: "https://arb1.arbitrum.io/rpc",
    rpcUrls: [
      "https://arb1.arbitrum.io/rpc",
      "https://arbitrum-one-rpc.publicnode.com",
      "https://1rpc.io/arb",
    ],
    tokens: {
      USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
      USDT: { address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
    },
    explorer: "https://arbiscan.io/tx/",
  },
  optimism: {
    name: "Optimism",
    chainId: 10,
    nativeSymbol: "ETH",
    rpcUrl: "https://mainnet.optimism.io",
    rpcUrls: [
      "https://mainnet.optimism.io",
      "https://optimism-rpc.publicnode.com",
      "https://1rpc.io/op",
    ],
    tokens: {
      USDC: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
      USDT: { address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
    },
    explorer: "https://optimistic.etherscan.io/tx/",
  },
  polygon: {
    name: "Polygon PoS",
    chainId: 137,
    nativeSymbol: "POL",
    rpcUrl: "https://polygon-bor-rpc.publicnode.com",
    rpcUrls: [
      "https://polygon-bor-rpc.publicnode.com",
      "https://1rpc.io/matic",
      "https://polygon-rpc.com",
    ],
    tokens: {
      USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
      USDT: { address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
    },
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    name: "Ethereum Mainnet",
    chainId: 1,
    nativeSymbol: "ETH",
    rpcUrl: "https://ethereum-rpc.publicnode.com",
    rpcUrls: [
      "https://ethereum-rpc.publicnode.com",
      "https://1rpc.io/eth",
      "https://cloudflare-eth.com",
    ],
    tokens: {
      USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
      USDT: { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    },
    explorer: "https://etherscan.io/tx/",
  },
};

export const APPSTORE_GUIDES = [
  {
    slug: "apple-app-store-lookup-api-guide",
    title: "Zero-Key Apple App Store Product Lookup API & ASO Audit Guide",
    description:
      "How AI agents and indie iOS builders extract bundle IDs, pricing, update cadence, and ASO keyword saturation using official iTunes endpoints.",
    faqs: [
      {
        q: "Does AppStorePulse require an App Store Connect API key?",
        a: "No. AppStorePulse queries Apple's public iTunes Lookup, Search, and RSS Customer Reviews feeds directly with zero OAuth tokens or API keys.",
      },
      {
        q: "Can I pass an apps.apple.com URL instead of a numeric trackId?",
        a: "Yes. Any standard Apple App Store URL containing id123456789 is automatically normalized to its numeric trackId before calling Apple's lookup service.",
      },
    ],
  },
  {
    slug: "app-store-review-pain-point-mining",
    title: "Mining 1-2 Star App Store Reviews for High-Converting SaaS Ideas",
    description:
      "Cluster recent negative iOS reviews into paywall shock, crash bugs, sync failures, and missing feature requests in one deterministic call.",
    faqs: [
      {
        q: "Why mine 1-2 star App Store reviews before launching a competing app?",
        a: "Low-star reviews reveal exact user churn reasons—such as aggressive weekly paywalls or broken iCloud sync—so you can position your MVP against verified competitor weaknesses.",
      },
      {
        q: "How many recent reviews does /api/appstore/reviews-miner analyze?",
        a: "It pulls Apple's official most-recent customer review RSS feed (up to 50 recent entries per storefront) and computes star distributions, churn clusters, and verbatim quotes.",
      },
    ],
  },
  {
    slug: "app-store-serp-saturation-score",
    title: "App Store SERP Saturation Scoring for Indie iOS Founders",
    description:
      "Measure keyword entry difficulty using top-N rating counts, paid vs free distribution, and long-tail competitor gaps.",
    faqs: [
      {
        q: "What indicates a low-difficulty App Store keyword niche?",
        a: "Keywords where top-10 results include multiple apps under 1,000 ratings or below 4.2 average stars leave room for a focused, fast-shipping indie entrant.",
      },
      {
        q: "Which storefronts are supported?",
        a: "Any valid two-letter Apple storefront code (us, gb, ca, au, de, jp, fr, kr, sg, etc.) works across lookup, search, and reviews.",
      },
    ],
  },
  {
    slug: "app-store-pricing-monetization-audit",
    title: "Auditing App Store Pricing Models & Regional Storefront Gaps",
    description:
      "Compare upfront paid apps vs free-with-IAP competitors and export clean monetization benchmarks for pricing localization.",
    faqs: [
      {
        q: "How does AppStorePulse classify app monetization?",
        a: "It inspects Apple's official price, formattedPrice, currency, and advisory signals to distinguish paid-upfront tools from free distribution funnels.",
      },
      {
        q: "Can agents automate daily competitor monitoring via x402 or MCP?",
        a: "Yes. Call /api/appstore/product ($0.002) or connect https://appstore.psyverse.fun/mcp to track release cadence and rating drift automatically.",
      },
    ],
  },
  {
    slug: "x402-app-store-intelligence-mcp",
    title: "Integrating AppStorePulse MCP & x402 Base USDC Payments",
    description:
      "Connect Claude Desktop, Cursor, Cline, or autonomous x402 buyers to live App Store intelligence in under 60 seconds.",
    faqs: [
      {
        q: "How much do the x402 paid routes cost?",
        a: "Product lookup is $0.002 USDC, SERP competitor ranking is $0.003 USDC, and 1-2 star review mining is $0.004 USDC on Base mainnet (eip155:8453).",
      },
      {
        q: "Is a local stdio MCP mode available without network fees?",
        a: "Yes. Run npx -y github:gewenbo01-debug/appstorepulse-x402 --stdio to expose all App Store research tools locally over stdio.",
      },
    ],
  },
];
