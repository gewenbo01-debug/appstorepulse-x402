/**
 * Zero-API-key Apple App Store Product Lookup, SERP Saturation & Review Pain-Point Engine.
 */

import crypto from "node:crypto";
import { DEFAULT_APP_ID, DEFAULT_COUNTRY, DEFAULT_SEARCH_TERM } from "./config.js";

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "your", "you", "that", "this", "from", "into", "more", "best",
  "app", "ios", "iphone", "ipad", "apple", "free", "pro", "plus", "all", "one", "new", "make",
  "use", "using", "can", "will", "have", "has", "are", "was", "not", "but", "our", "out",
]);

const PAIN_RULES = [
  {
    category: "paywall_pricing",
    label: "Aggressive Paywall / Subscription Shock",
    pattern: /\b(paywall|subscription|subscribe|expensive|overpriced|scam|money|charge|charged|cancel|refund|trial|weekly|price|cost|greedy|pay)\b/i,
  },
  {
    category: "crashes_bugs",
    label: "Crashes, Freezes & Broken Releases",
    pattern: /\b(crash|crashes|crashing|freeze|frozen|bug|bugs|broken|glitch|error|stuck|blank|loading|won'?t open|doesn'?t work)\b/i,
  },
  {
    category: "sync_auth",
    label: "Login, Account & iCloud Sync Failures",
    pattern: /\b(login|log in|sign in|account|sync|icloud|backup|lost data|deleted|password|verify|verification|banned|locked)\b/i,
  },
  {
    category: "ads_spam",
    label: "Excessive Ads & Notification Spam",
    pattern: /\b(ads|adverts|advertisement|spam|pop-?up|popup|annoying|notifications)\b/i,
  },
  {
    category: "ux_performance",
    label: "Slow Performance, Battery & UI Friction",
    pattern: /\b(slow|lag|laggy|battery|drain|clunky|confusing|ugly|interface|update ruined|worse|terrible)\b/i,
  },
];

const FEATURE_REQUEST_RE = /\b(wish|please add|would love|need a|missing|should have|bring back|support for|dark mode|widget|export|offline)\b/i;

export function parseAppId(raw) {
  const s = String(raw || "").trim();
  if (!s) throw new Error("Missing App Store id or apps.apple.com URL");
  const fromUrl = s.match(/id(\d{5,15})/i);
  if (fromUrl) return fromUrl[1];
  if (/^\d{5,15}$/.test(s)) return s;
  throw new Error("Invalid App Store app id: expected 5-15 digits or apps.apple.com/.../id<digits> URL");
}

export function normalizeCountry(raw) {
  const c = String(raw || DEFAULT_COUNTRY).trim().toLowerCase();
  if (!/^[a-z]{2}$/.test(c)) {
    throw new Error("Invalid country code: expected 2-letter ISO storefront code such as 'us' or 'gb'");
  }
  return c;
}

export function normalizeTerm(raw) {
  const t = String(raw || "").trim();
  if (t.length < 2 || t.length > 120) {
    throw new Error("Search term must be between 2 and 120 characters");
  }
  return t;
}

export function normalizeLimit(raw, fallback = 10) {
  if (raw === undefined || raw === null || raw === "") return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1 || n > 25) {
    throw new Error("Limit must be an integer between 1 and 25");
  }
  return Math.round(n);
}

function makeReceipt(payload) {
  return crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

async function fetchJsonSafe(url, fetchImpl = fetch, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetchImpl(url, {
      method: "GET",
      headers: {
        "User-Agent": "AppStorePulse-x402/1.0 (+https://appstore.psyverse.fun)",
        Accept: "application/json",
      },
      signal: controller.signal,
    });
    if (!resp.ok) {
      throw new Error(`Upstream Apple iTunes API returned HTTP ${resp.status}`);
    }
    return await resp.json();
  } finally {
    clearTimeout(timer);
  }
}

function extractKeywords(text, limit = 12) {
  const words = String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));
  const counts = new Map();
  for (const w of words) {
    counts.set(w, (counts.get(w) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([keyword, count]) => ({ keyword, count }));
}

function daysBetween(isoDate, nowMs = Date.now()) {
  if (!isoDate) return null;
  const t = Date.parse(isoDate);
  if (!Number.isFinite(t)) return null;
  return Math.max(0, Math.round((nowMs - t) / 86_400_000));
}

export function scoreAppProductData(app, country = DEFAULT_COUNTRY, nowMs = Date.now()) {
  if (!app || !app.trackId) {
    throw new Error("App Store trackId not found in storefront");
  }

  const title = String(app.trackName || "");
  const titleLen = title.length;
  const rating = Number(app.averageUserRating || 0);
  const ratingCount = Number(app.userRatingCount || 0);
  const currentVersionRating = Number(app.averageUserRatingForCurrentVersion || rating);
  const price = Number(app.price || 0);
  const daysSinceRelease = daysBetween(app.releaseDate, nowMs);
  const daysSinceUpdate = daysBetween(app.currentVersionReleaseDate, nowMs);
  const screenshotCount = Array.isArray(app.screenshotUrls) ? app.screenshotUrls.length : 0;
  const ipadScreenshotCount = Array.isArray(app.ipadScreenshotUrls) ? app.ipadScreenshotUrls.length : 0;
  const descLen = String(app.description || "").length;
  const genres = Array.isArray(app.genres) ? app.genres : [];

  let asoScore = 0;
  if (titleLen >= 12 && titleLen <= 30) asoScore += 22;
  else if (titleLen > 0) asoScore += 12;

  if (rating >= 4.5) asoScore += 22;
  else if (rating >= 4.0) asoScore += 15;
  else if (rating > 0) asoScore += 8;

  if (ratingCount >= 10_000) asoScore += 20;
  else if (ratingCount >= 500) asoScore += 14;
  else if (ratingCount >= 25) asoScore += 8;

  if (daysSinceUpdate !== null && daysSinceUpdate <= 30) asoScore += 20;
  else if (daysSinceUpdate !== null && daysSinceUpdate <= 90) asoScore += 12;
  else asoScore += 4;

  if (screenshotCount >= 5) asoScore += 16;
  else if (screenshotCount >= 3) asoScore += 10;
  else asoScore += 4;

  asoScore = Math.min(100, asoScore);

  const opportunities = [];
  if (titleLen < 20) opportunities.push("Title underuses Apple's 30-char ASO keyword budget.");
  if (daysSinceUpdate !== null && daysSinceUpdate > 60) {
    opportunities.push(`Stale update cadence (${daysSinceUpdate} days since last release) — active challenger advantage.`);
  }
  if (rating > 0 && rating < 4.2) {
    opportunities.push(`Sub-4.2 star rating (${rating.toFixed(2)}) signals high user frustration to exploit.`);
  }
  if (screenshotCount < 5) {
    opportunities.push(`Only ${screenshotCount} iPhone screenshots published (10 allowed).`);
  }
  if (opportunities.length === 0) {
    opportunities.push("Strong ASO baseline — differentiate via narrower long-tail workflow or pricing model.");
  }

  const core = {
    trackId: String(app.trackId),
    bundleId: app.bundleId || "",
    trackName: title,
    sellerName: app.sellerName || app.artistName || "",
    country,
    trackViewUrl: app.trackViewUrl || `https://apps.apple.com/${country}/app/id${app.trackId}`,
    primaryGenre: app.primaryGenreName || genres[0] || "",
    genres,
    price,
    currency: app.currency || "USD",
    formattedPrice: app.formattedPrice || (price === 0 ? "Free" : `$${price}`),
    monetizationModel: price > 0 ? "PAID_UPFRONT" : "FREE_WITH_IAP_OR_ADS",
    averageUserRating: Number(rating.toFixed(2)),
    userRatingCount: ratingCount,
    currentVersionRating: Number(currentVersionRating.toFixed(2)),
    version: app.version || "",
    minimumOsVersion: app.minimumOsVersion || "",
    fileSizeMB: app.fileSizeBytes ? Number((Number(app.fileSizeBytes) / (1024 * 1024)).toFixed(1)) : null,
    contentAdvisoryRating: app.contentAdvisoryRating || "",
    releaseDate: app.releaseDate || null,
    currentVersionReleaseDate: app.currentVersionReleaseDate || null,
    daysSinceRelease,
    daysSinceUpdate,
    titleCharUtilization: `${titleLen}/30`,
    descriptionLength: descLen,
    screenshotCount,
    ipadScreenshotCount,
    topKeywords: extractKeywords(`${title} ${app.description || ""}`, 10),
    asoReadinessScore: asoScore,
    asoGrade: asoScore >= 85 ? "A" : asoScore >= 70 ? "B" : asoScore >= 50 ? "C" : "D",
    opportunities,
  };

  return {
    ...core,
    auditReceipt: makeReceipt(core),
    source: "itunes.apple.com/lookup",
    fetchedAt: new Date(nowMs).toISOString(),
  };
}

export function scoreAppSearchData(term, country, results, nowMs = Date.now()) {
  const list = Array.isArray(results) ? results : [];
  const ranked = list.map((item, idx) => ({
    rank: idx + 1,
    trackId: String(item.trackId),
    trackName: item.trackName || "",
    sellerName: item.sellerName || item.artistName || "",
    bundleId: item.bundleId || "",
    primaryGenre: item.primaryGenreName || "",
    price: Number(item.price || 0),
    formattedPrice: item.formattedPrice || "Free",
    averageUserRating: Number(Number(item.averageUserRating || 0).toFixed(2)),
    userRatingCount: Number(item.userRatingCount || 0),
    version: item.version || "",
    daysSinceUpdate: daysBetween(item.currentVersionReleaseDate, nowMs),
    trackViewUrl: item.trackViewUrl || "",
  }));

  const count = ranked.length;
  const freeCount = ranked.filter((r) => r.price === 0).length;
  const paidCount = count - freeCount;
  const paidPrices = ranked.filter((r) => r.price > 0).map((r) => r.price).sort((a, b) => a - b);
  const medianPaidPriceUsd =
    paidPrices.length === 0 ? 0 : paidPrices[Math.floor(paidPrices.length / 2)];
  const avgRating =
    count === 0
      ? 0
      : Number((ranked.reduce((s, r) => s + r.averageUserRating, 0) / count).toFixed(2));
  const under1kCount = ranked.filter((r) => r.userRatingCount < 1000).length;
  const staleCount = ranked.filter((r) => r.daysSinceUpdate !== null && r.daysSinceUpdate > 90).length;
  const lowRatedCount = ranked.filter((r) => r.averageUserRating > 0 && r.averageUserRating < 4.2).length;

  let difficulty = "MEDIUM";
  if (count === 0 || under1kCount >= Math.ceil(count * 0.6) || lowRatedCount >= 3) {
    difficulty = "LOW";
  } else if (under1kCount <= 1 && avgRating >= 4.55) {
    difficulty = "HIGH";
  }

  const core = {
    term,
    country,
    resultCount: count,
    marketSummary: {
      freeApps: freeCount,
      paidUpfrontApps: paidCount,
      medianPaidPriceUsd,
      averageRating: avgRating,
      competitorsUnder1kRatings: under1kCount,
      staleAppsOver90Days: staleCount,
      sub42RatingApps: lowRatedCount,
      marketEntryDifficulty: difficulty,
      nicheVerdict:
        difficulty === "LOW"
          ? "Favorable entry gap: weak rating moats or stale incumbents in top results."
          : difficulty === "HIGH"
            ? "Crowded incumbents: target a narrower vertical workflow or unserved country storefront."
            : "Balanced SERP: compete via 1-2 star review pain-point differentiation and faster release velocity.",
    },
    competitors: ranked,
  };

  return {
    ...core,
    auditReceipt: makeReceipt(core),
    source: "itunes.apple.com/search",
    fetchedAt: new Date(nowMs).toISOString(),
  };
}

export function scoreAppReviewsData(appId, country, feedJson, nowMs = Date.now()) {
  const rawEntries = Array.isArray(feedJson?.feed?.entry)
    ? feedJson.feed.entry
    : feedJson?.feed?.entry
      ? [feedJson.feed.entry]
      : [];

  // Apple RSS puts app metadata in entry[0] when it lacks im:rating
  const reviews = rawEntries
    .filter((e) => e && e["im:rating"]?.label)
    .map((e) => ({
      id: e.id?.label || "",
      author: e.author?.name?.label || "Anonymous",
      rating: Number(e["im:rating"]?.label || 0),
      version: e["im:version"]?.label || "",
      title: e.title?.label || "",
      content: e.content?.label || "",
      updated: e.updated?.label || null,
    }));

  const histogram = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 };
  for (const r of reviews) {
    const k = String(Math.min(5, Math.max(1, Math.round(r.rating || 5))));
    histogram[k] += 1;
  }

  const lowStar = reviews.filter((r) => r.rating <= 2);
  const clusters = PAIN_RULES.map((rule) => {
    const matched = lowStar.filter((r) => rule.pattern.test(`${r.title} ${r.content}`));
    return {
      category: rule.category,
      label: rule.label,
      mentions: matched.length,
      sampleQuotes: matched.slice(0, 2).map((m) => ({
        rating: m.rating,
        version: m.version,
        excerpt: `${m.title}: ${m.content}`.slice(0, 180),
      })),
    };
  })
    .filter((c) => c.mentions > 0)
    .sort((a, b) => b.mentions - a.mentions);

  const featureRequests = reviews
    .filter((r) => FEATURE_REQUEST_RE.test(`${r.title} ${r.content}`))
    .slice(0, 6)
    .map((r) => ({
      rating: r.rating,
      version: r.version,
      excerpt: `${r.title}: ${r.content}`.slice(0, 200),
    }));

  const total = reviews.length;
  const negativeSharePct = total ? Number(((lowStar.length / total) * 100).toFixed(1)) : 0;
  const positiveCount = histogram["4"] + histogram["5"];
  const positiveSharePct = total ? Number(((positiveCount / total) * 100).toFixed(1)) : 0;

  const core = {
    trackId: appId,
    country,
    reviewsAnalyzed: total,
    starHistogram: histogram,
    negativeSharePct,
    positiveSharePct,
    topPainClusters: clusters,
    featureRequests,
    productOpportunitySummary:
      clusters.length > 0
        ? `Primary churn driver: ${clusters[0].label} (${clusters[0].mentions}/${lowStar.length || total} low-star reviews).`
        : "Low complaint density in recent RSS window — inspect keyword SERP for broader category gaps.",
    recentLowStarSamples: lowStar.slice(0, 5).map((r) => ({
      rating: r.rating,
      version: r.version,
      title: r.title,
      excerpt: r.content.slice(0, 220),
    })),
  };

  return {
    ...core,
    auditReceipt: makeReceipt(core),
    source: "itunes.apple.com/rss/customerreviews",
    fetchedAt: new Date(nowMs).toISOString(),
  };
}

export async function analyzeAppProduct({ id = DEFAULT_APP_ID, country = DEFAULT_COUNTRY, fetchImpl = fetch } = {}) {
  const appId = parseAppId(id);
  const cc = normalizeCountry(country);
  const url = `https://itunes.apple.com/lookup?id=${encodeURIComponent(appId)}&country=${encodeURIComponent(cc)}`;
  const data = await fetchJsonSafe(url, fetchImpl);
  const app = Array.isArray(data?.results) ? data.results[0] : null;
  if (!app) {
    throw new Error(`No App Store listing found for id=${appId} in country=${cc}`);
  }
  return scoreAppProductData(app, cc);
}

export async function analyzeAppSearch({
  term = DEFAULT_SEARCH_TERM,
  country = DEFAULT_COUNTRY,
  limit = 10,
  fetchImpl = fetch,
} = {}) {
  const q = normalizeTerm(term);
  const cc = normalizeCountry(country);
  const lim = normalizeLimit(limit, 10);
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=software&country=${encodeURIComponent(cc)}&limit=${lim}`;
  const data = await fetchJsonSafe(url, fetchImpl);
  return scoreAppSearchData(q, cc, data?.results || []);
}

export async function mineAppReviews({ id = DEFAULT_APP_ID, country = DEFAULT_COUNTRY, fetchImpl = fetch } = {}) {
  const appId = parseAppId(id);
  const cc = normalizeCountry(country);
  const url = `https://itunes.apple.com/${encodeURIComponent(cc)}/rss/customerreviews/id=${encodeURIComponent(appId)}/sortBy=mostRecent/json`;
  const data = await fetchJsonSafe(url, fetchImpl);
  return scoreAppReviewsData(appId, cc, data);
}

export function getSampleProduct() {
  return scoreAppProductData(
    {
      trackId: 389801252,
      bundleId: "com.burbn.instagram",
      trackName: "Instagram",
      sellerName: "Instagram, Inc.",
      primaryGenreName: "Photo & Video",
      genres: ["Photo & Video", "Social Networking"],
      price: 0,
      currency: "USD",
      formattedPrice: "Free",
      averageUserRating: 4.71,
      userRatingCount: 28500000,
      averageUserRatingForCurrentVersion: 4.71,
      version: "361.0.0",
      minimumOsVersion: "15.1",
      fileSizeBytes: "294912000",
      contentAdvisoryRating: "12+",
      releaseDate: "2010-10-06T07:00:00Z",
      currentVersionReleaseDate: "2026-12-10T18:00:00Z",
      description: "Create and share photos, reels, stories, messaging, and creator video edits.",
      screenshotUrls: ["1", "2", "3", "4", "5"],
      ipadScreenshotUrls: [],
    },
    "us",
    Date.parse("2026-12-16T00:00:00Z")
  );
}

export function getSampleSearch() {
  return scoreAppSearchData(
    "ai note taker",
    "us",
    [
      {
        trackId: 6449100001,
        trackName: "VoiceNote AI Transcribe",
        sellerName: "Indie Labs LLC",
        bundleId: "com.indielabs.voicenote",
        primaryGenreName: "Productivity",
        price: 0,
        formattedPrice: "Free",
        averageUserRating: 4.12,
        userRatingCount: 640,
        version: "2.4.1",
        currentVersionReleaseDate: "2026-08-01T00:00:00Z",
      },
      {
        trackId: 6449100002,
        trackName: "MinuteFlow Meeting Notes",
        sellerName: "MinuteFlow Inc",
        bundleId: "com.minuteflow.app",
        primaryGenreName: "Business",
        price: 4.99,
        formattedPrice: "$4.99",
        averageUserRating: 4.65,
        userRatingCount: 820,
        version: "3.1.0",
        currentVersionReleaseDate: "2026-12-01T00:00:00Z",
      },
    ],
    Date.parse("2026-12-16T00:00:00Z")
  );
}

export function getSampleReviews() {
  return scoreAppReviewsData(
    "389801252",
    "us",
    {
      feed: {
        entry: [
          {
            id: { label: "r1" },
            author: { name: { label: "AlexDev" } },
            "im:rating": { label: "1" },
            "im:version": { label: "3.1.0" },
            title: { label: "Weekly paywall is way too expensive" },
            content: { label: "Forced subscription paywall on launch and still crashes on export. Please add offline mode." },
            updated: { label: "2026-12-15T12:00:00Z" },
          },
          {
            id: { label: "r2" },
            author: { name: { label: "SamPM" } },
            "im:rating": { label: "5" },
            "im:version": { label: "3.1.0" },
            title: { label: "Fast transcription" },
            content: { label: "Great accuracy, would love an iPad widget." },
            updated: { label: "2026-12-14T12:00:00Z" },
          },
        ],
      },
    },
    Date.parse("2026-12-16T00:00:00Z")
  );
}
