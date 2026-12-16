# Installing AppStorePulse x402 MCP Server

Add live Apple App Store product intelligence, ASO SERP saturation ranking, and 1-2 star review pain-point mining to Claude Desktop, Cursor, Cline, or any MCP client without API keys.

## Option 1: Remote Streamable HTTP (Zero Install)

```json
{
  "mcpServers": {
    "appstorepulse": {
      "url": "https://appstore.psyverse.fun/mcp"
    }
  }
}
```

## Option 2: Local `stdio` via `npx`

```json
{
  "mcpServers": {
    "appstorepulse": {
      "command": "npx",
      "args": ["-y", "github:gewenbo01-debug/appstorepulse-x402", "--stdio"]
    }
  }
}
```

## CLI Quick Test

```bash
npx -y github:gewenbo01-debug/appstorepulse-x402 --product 389801252 --country us
npx -y github:gewenbo01-debug/appstorepulse-x402 --search "ai note taker" --country us
npx -y github:gewenbo01-debug/appstorepulse-x402 --reviews 389801252 --country us
```
