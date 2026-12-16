/**
 * 5-Chain EVM USDC/USDT Transfer Verifier + HMAC-SHA256 Kit Token + Pure-Node ZIP Builder.
 */

import crypto from "node:crypto";
import { EVM_PAYMENT_CHAINS, LICENSE_SIGNING_SECRET, PAY_TO_ADDRESS, PRICING } from "./config.js";
import { buildAppStoreKitFiles, buildSampleKitFiles } from "./kitFiles.js";

const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function buildZipBuffer(files = buildAppStoreKitFiles(), rootDir = "appstore-aso-intel-kit/") {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(`${rootDir}${file.name}`, "utf8");
    const dataBuf = Buffer.from(file.content, "utf8");
    const crc = crc32(dataBuf);

    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0x5421, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(dataBuf.length, 18);
    local.writeUInt32LE(dataBuf.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    nameBuf.copy(local, 30);

    const central = Buffer.alloc(46 + nameBuf.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0x5421, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(dataBuf.length, 20);
    central.writeUInt32LE(dataBuf.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    nameBuf.copy(central, 46);

    localParts.push(local, dataBuf);
    centralParts.push(central);
    offset += local.length + dataBuf.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

export function buildSampleZipBuffer() {
  return buildZipBuffer(buildSampleKitFiles(), "appstore-aso-starter-sample/");
}

export function getKitManifest() {
  const files = buildAppStoreKitFiles();
  return {
    kitName: "AppStorePulse ASO & Review Intel Kit v1.0",
    zipFilename: "appstore-aso-intel-kit-v1.0.zip",
    priceUsd: PRICING.kitUsd,
    fileCount: files.length,
    totalLines: files.reduce((s, f) => s + f.content.split("\n").length, 0),
    files: files.map((f) => ({ name: f.name, bytes: Buffer.byteLength(f.content, "utf8") })),
  };
}

export function signKitToken({ chain, txHash, token, amountUsd }) {
  const payload = Buffer.from(
    JSON.stringify({
      chain,
      txHash: txHash.toLowerCase(),
      token,
      amountUsd,
      iat: Date.now(),
    }),
    "utf8"
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", LICENSE_SIGNING_SECRET)
    .update(payload)
    .digest("base64url");
  return `ASP-${payload}.${sig}`;
}

export function verifyKitToken(token) {
  if (!token || typeof token !== "string" || !token.startsWith("ASP-")) return null;
  const raw = token.slice(4);
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  const expected = crypto
    .createHmac("sha256", LICENSE_SIGNING_SECRET)
    .update(payload)
    .digest("base64url");
  if (expected.length !== sig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return null;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

export function parseReceiptForStablecoinPayment(receipt, chainCfg) {
  if (!receipt || receipt.status !== "0x1" || !Array.isArray(receipt.logs)) return null;
  const targetAddress = PAY_TO_ADDRESS.toLowerCase().replace(/^0x/, "").padStart(64, "0");

  for (const log of receipt.logs) {
    const tokenEntry = Object.entries(chainCfg.tokens).find(
      ([, meta]) => meta.address.toLowerCase() === String(log.address || "").toLowerCase()
    );
    if (!tokenEntry) continue;
    const topics = Array.isArray(log.topics) ? log.topics : [];
    if (String(topics[0] || "").toLowerCase() !== TRANSFER_TOPIC) continue;
    if (String(topics[2] || "").toLowerCase().replace(/^0x/, "").padStart(64, "0") !== targetAddress) {
      continue;
    }
    const rawVal = BigInt(log.data || "0x0");
    const [symbol, meta] = tokenEntry;
    const usdAmount = Number(rawVal) / 10 ** meta.decimals;
    if (rawVal >= BigInt(PRICING.kitAtomic)) {
      return { token: symbol, amountAtomic: rawVal.toString(), amountUsd: usdAmount };
    }
  }
  return null;
}

async function rpcFetch(rpcUrls, txHash, fetchImpl = fetch) {
  let lastErr = null;
  for (const rpcUrl of rpcUrls) {
    try {
      const resp = await fetchImpl(rpcUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "eth_getTransactionReceipt",
          params: [txHash],
        }),
      });
      if (!resp.ok) continue;
      const json = await resp.json();
      if (json && "result" in json) return json.result;
    } catch (err) {
      lastErr = err;
    }
  }
  if (lastErr) throw lastErr;
  return null;
}

export async function verifyOnChainStablecoinOrder({ chain = "base", txHash, fetchImpl = fetch }) {
  const key = String(chain || "base").toLowerCase();
  const chainCfg = EVM_PAYMENT_CHAINS[key];
  if (!chainCfg) throw new Error(`Unsupported chain: ${chain}`);
  if (!/^0x[a-fA-F0-9]{64}$/.test(String(txHash || "").trim())) {
    throw new Error("Invalid transaction hash format (expected 0x + 64 hex chars)");
  }
  const receipt = await rpcFetch(chainCfg.rpcUrls || [chainCfg.rpcUrl], txHash.trim(), fetchImpl);
  if (!receipt) {
    return { verified: false, error: `Transaction receipt not found on ${chainCfg.name}` };
  }
  const hit = parseReceiptForStablecoinPayment(receipt, chainCfg);
  if (!hit) {
    return {
      verified: false,
      error: `No >= $${PRICING.kitUsd} USDC/USDT transfer to ${PAY_TO_ADDRESS} found on ${chainCfg.name}`,
    };
  }
  const downloadToken = signKitToken({
    chain: key,
    txHash: txHash.trim(),
    token: hit.token,
    amountUsd: hit.amountUsd,
  });
  return {
    verified: true,
    chain: chainCfg.name,
    txHash: txHash.trim(),
    explorerUrl: `${chainCfg.explorer}${txHash.trim()}`,
    ...hit,
    downloadToken,
    downloadUrl: `/api/download-kit?token=${encodeURIComponent(downloadToken)}`,
  };
}
