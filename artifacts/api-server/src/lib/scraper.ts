import { logger } from "./logger";

export type Store = "amazon" | "flipkart";

export interface ScrapedProduct {
  store: Store;
  title: string;
  imageUrl: string | null;
  currentPrice: number;
  currency: string;
  productUrl: string;
  productKey: string;
}

const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4.1 Safari/605.1.15",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
];

function pickUserAgent(): string {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)] as string;
}

export class ScraperError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export function detectStore(rawUrl: string): Store | null {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    if (host.includes("amazon.")) return "amazon";
    if (host.includes("flipkart.")) return "flipkart";
    return null;
  } catch {
    return null;
  }
}

function extractAmazonAsin(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    const path = u.pathname;
    const patterns = [
      /\/dp\/([A-Z0-9]{10})(?:[/?]|$)/i,
      /\/gp\/product\/([A-Z0-9]{10})(?:[/?]|$)/i,
      /\/product\/([A-Z0-9]{10})(?:[/?]|$)/i,
    ];
    for (const p of patterns) {
      const m = path.match(p);
      if (m && m[1]) return m[1].toUpperCase();
    }
    return null;
  } catch {
    return null;
  }
}

function canonicalAmazonUrl(rawUrl: string): { url: string; key: string } {
  const asin = extractAmazonAsin(rawUrl);
  if (asin) {
    return { url: `https://www.amazon.in/dp/${asin}`, key: `amazon:${asin}` };
  }
  try {
    const u = new URL(rawUrl);
    u.search = "";
    return {
      url: u.toString(),
      key: `amazon:${u.hostname}${u.pathname}`.toLowerCase(),
    };
  } catch {
    return { url: rawUrl, key: `amazon:${rawUrl}`.toLowerCase() };
  }
}

function canonicalFlipkartUrl(rawUrl: string): { url: string; key: string } {
  try {
    const u = new URL(rawUrl);
    const pid = u.searchParams.get("pid");
    const itm = u.pathname.match(/\/p\/(itm[a-z0-9]+)/i);
    const cleanedSearch = new URLSearchParams();
    if (pid) cleanedSearch.set("pid", pid);
    u.search = cleanedSearch.toString();
    const key = pid
      ? `flipkart:${pid}`
      : itm && itm[1]
      ? `flipkart:${itm[1].toLowerCase()}`
      : `flipkart:${u.hostname}${u.pathname}`.toLowerCase();
    return { url: u.toString(), key };
  } catch {
    return { url: rawUrl, key: `flipkart:${rawUrl}`.toLowerCase() };
  }
}

export function canonicalizeUrl(
  rawUrl: string,
  store: Store,
): { url: string; key: string } {
  return store === "amazon"
    ? canonicalAmazonUrl(rawUrl)
    : canonicalFlipkartUrl(rawUrl);
}

async function fetchHtml(url: string, attempt = 0): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": pickUserAgent(),
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        "Accept-Language": "en-IN,en;q=0.9",
        "Accept-Encoding": "gzip, deflate, br",
        "Cache-Control": "no-cache",
        Pragma: "no-cache",
        "Sec-Fetch-Dest": "document",
        "Sec-Fetch-Mode": "navigate",
        "Sec-Fetch-Site": "none",
        "Upgrade-Insecure-Requests": "1",
      },
      redirect: "follow",
      signal: controller.signal,
    });
    if (res.status === 503 || res.status === 429) {
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 800 + attempt * 600));
        return fetchHtml(url, attempt + 1);
      }
      throw new ScraperError(
        "BLOCKED",
        `Store returned ${res.status} (rate limited or blocked)`,
      );
    }
    if (!res.ok) {
      throw new ScraperError(
        "HTTP_ERROR",
        `Store returned HTTP ${res.status}`,
      );
    }
    return await res.text();
  } catch (err) {
    if (err instanceof ScraperError) throw err;
    if (attempt < 2) {
      await new Promise((r) => setTimeout(r, 600 + attempt * 500));
      return fetchHtml(url, attempt + 1);
    }
    throw new ScraperError(
      "NETWORK",
      err instanceof Error ? err.message : "Network error",
    );
  } finally {
    clearTimeout(timeout);
  }
}

function decodeHtml(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(parseInt(n, 10)))
    .replace(/&nbsp;/g, " ");
}

function parseRupeePrice(raw: string): number | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/[\u20B9$₹]/g, "")
    .replace(/[Rr][Ss]\.?/g, "")
    .replace(/[,\s]/g, "")
    .trim();
  const m = cleaned.match(/(\d+(?:\.\d+)?)/);
  if (!m || !m[1]) return null;
  const n = Number(m[1]);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}

function firstMatch(html: string, patterns: RegExp[]): string | null {
  for (const p of patterns) {
    const m = html.match(p);
    if (m && m[1]) return m[1];
  }
  return null;
}

function parseAmazon(html: string): { title: string; price: number; image: string | null } {
  const title = firstMatch(html, [
    /<span[^>]*id=["']productTitle["'][^>]*>([\s\S]*?)<\/span>/i,
    /<meta[^>]*name=["']title["'][^>]*content=["']([^"']+)["']/i,
    /<title>([^<]+)<\/title>/i,
  ]);

  const priceRaw =
    firstMatch(html, [
      /<span[^>]*class=["'][^"']*a-price-whole[^"']*["'][^>]*>([\s\S]*?)<\/span>/i,
    ]) ||
    firstMatch(html, [
      /<span[^>]*class=["'][^"']*a-offscreen[^"']*["'][^>]*>([\s\S]*?)<\/span>/i,
      /id=["']priceblock_(?:ourprice|dealprice|saleprice)["'][^>]*>([\s\S]*?)<\/span>/i,
      /"priceAmount"\s*:\s*([0-9.]+)/,
      /"price"\s*:\s*"([^"]+)"/,
    ]);

  const image =
    firstMatch(html, [
      /<img[^>]*id=["']landingImage["'][^>]*data-old-hires=["']([^"']+)["']/i,
      /<img[^>]*id=["']landingImage["'][^>]*src=["']([^"']+)["']/i,
      /"hiRes"\s*:\s*"([^"]+)"/,
      /"large"\s*:\s*"([^"]+)"/,
      /<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i,
    ]);

  const cleanedTitle = title ? decodeHtml(title.trim()).replace(/\s+/g, " ") : "";
  const price = priceRaw ? parseRupeePrice(decodeHtml(priceRaw)) : null;

  if (!cleanedTitle) {
    throw new ScraperError("PARSE_TITLE", "Could not find product title");
  }
  if (!price) {
    throw new ScraperError(
      "PARSE_PRICE",
      "Could not find a current price (the product may be out of stock)",
    );
  }

  return { title: cleanedTitle, price, image: image ? decodeHtml(image) : null };
}

function parseFlipkart(html: string): { title: string; price: number; image: string | null } {
  const title = firstMatch(html, [
    /<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i,
    /<span[^>]*class=["'][^"']*VU-ZEz[^"']*["'][^>]*>([\s\S]*?)<\/span>/i,
    /<h1[^>]*>([\s\S]*?)<\/h1>/i,
    /<title>([^<]+)<\/title>/i,
  ]);

  const priceRaw =
    firstMatch(html, [
      /<div[^>]*class=["'][^"']*Nx9bqj[^"']*["'][^>]*>([\s\S]*?)<\/div>/i,
      /<div[^>]*class=["'][^"']*_30jeq3[^"']*["'][^>]*>([\s\S]*?)<\/div>/i,
      /"price"\s*:\s*\{[^}]*"value"\s*:\s*([0-9.]+)/,
      /"finalPrice"\s*:\s*\{[^}]*"value"\s*:\s*([0-9.]+)/,
      /"sellingPrice"\s*:\s*([0-9.]+)/,
      /"finalPrice"\s*:\s*([0-9.]+)/,
      /"price"\s*:\s*"([^"]+)"/,
    ]);

  const image =
    firstMatch(html, [
      /<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i,
      /<img[^>]*class=["'][^"']*DByuf4[^"']*["'][^>]*src=["']([^"']+)["']/i,
      /<img[^>]*class=["'][^"']*_396cs4[^"']*["'][^>]*src=["']([^"']+)["']/i,
    ]);

  let cleanedTitle = title ? decodeHtml(title.trim()).replace(/\s+/g, " ") : "";
  cleanedTitle = cleanedTitle.replace(/\s*\|\s*Flipkart\.com\s*$/, "");
  cleanedTitle = cleanedTitle.replace(/^Buy\s+/i, "");

  const price = priceRaw ? parseRupeePrice(decodeHtml(priceRaw)) : null;

  if (!cleanedTitle) {
    throw new ScraperError("PARSE_TITLE", "Could not find product title");
  }
  if (!price) {
    throw new ScraperError(
      "PARSE_PRICE",
      "Could not find a current price (the product may be out of stock)",
    );
  }

  return { title: cleanedTitle, price, image: image ? decodeHtml(image) : null };
}

export async function scrapeProduct(rawUrl: string): Promise<ScrapedProduct> {
  const store = detectStore(rawUrl);
  if (!store) {
    throw new ScraperError(
      "UNSUPPORTED_STORE",
      "Only Amazon India and Flipkart product links are supported right now",
    );
  }
  const { url, key } = canonicalizeUrl(rawUrl, store);
  logger.info({ url, store }, "Scraping product");
  const html = await fetchHtml(url);
  const parsed = store === "amazon" ? parseAmazon(html) : parseFlipkart(html);
  return {
    store,
    title: parsed.title,
    imageUrl: parsed.image,
    currentPrice: parsed.price,
    currency: "INR",
    productUrl: url,
    productKey: key,
  };
}

export async function fetchCurrentPrice(
  productUrl: string,
  store: Store,
): Promise<number> {
  const html = await fetchHtml(productUrl);
  const parsed = store === "amazon" ? parseAmazon(html) : parseFlipkart(html);
  return parsed.price;
}
