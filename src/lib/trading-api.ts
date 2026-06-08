import type { OrderResult, PlaceOrderPayload } from "./trading-types";

export interface SymbolExchangeInfo {
  minQty: string;
  maxQty: string;
  stepSize: string;
  minPrice: string;
  maxPrice: string;
  tickSize: string;
  quantityPrecision: number;
  pricePrecision: number;
}

const BINANCE_TESTNET_EXCHANGE_INFO_URL =
  "https://testnet.binancefuture.com/fapi/v1/exchangeInfo";

function countDecimals(value: string) {
  const [, decimals] = value.split(".");
  return decimals?.length ?? 0;
}

function normalizeDecimal(value: string, precision: number) {
  const [integerPart, fractionPart = ""] = value.split(".");
  const normalizedInteger = integerPart === "" ? "0" : integerPart;
  const paddedFraction = fractionPart.padEnd(precision, "0").slice(0, precision);
  return BigInt(`${normalizedInteger}${paddedFraction}`);
}

function getStepPrecision(value: string) {
  return Math.max(countDecimals(value), 0);
}

export async function fetchSymbolFilters(symbol: string): Promise<SymbolExchangeInfo> {
  const res = await fetch(`${BINANCE_TESTNET_EXCHANGE_INFO_URL}?symbol=${encodeURIComponent(symbol)}`);
  if (!res.ok) {
    throw new Error("Failed to load exchange filters");
  }

  const data = (await res.json()) as { symbols?: Array<Record<string, unknown>> };
  const symbolData = data.symbols?.[0] as Record<string, unknown> | undefined;
  if (!symbolData) {
    throw new Error(`Symbol data not found for ${symbol}`);
  }

  const filters = symbolData.filters as Array<Record<string, string>> | undefined;
  if (!filters) {
    throw new Error("Symbol filter data not found");
  }

  const lotSize = filters.find((filter) => filter.filterType === "LOT_SIZE");
  const priceFilter = filters.find((filter) => filter.filterType === "PRICE_FILTER");

  if (!lotSize || !priceFilter) {
    throw new Error("Required Binance symbol filters are missing");
  }

  return {
    minQty: lotSize.minQty,
    maxQty: lotSize.maxQty,
    stepSize: lotSize.stepSize,
    minPrice: priceFilter.minPrice,
    maxPrice: priceFilter.maxPrice,
    tickSize: priceFilter.tickSize,
    quantityPrecision: getStepPrecision(lotSize.stepSize),
    pricePrecision: getStepPrecision(priceFilter.tickSize),
  };
}

const STORAGE_KEY = "tbot.credentials";

export interface Credentials {
  apiKey: string;
  apiSecret: string;
  backendUrl: string;
}

export function loadCredentials(): Credentials {
  if (typeof window === "undefined") {
    return { apiKey: "", apiSecret: "", backendUrl: "" };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { apiKey: "", apiSecret: "", backendUrl: "" };
    const parsed = JSON.parse(raw) as Partial<Credentials>;
    return {
      apiKey: parsed.apiKey ?? "",
      apiSecret: parsed.apiSecret ?? "",
      backendUrl: parsed.backendUrl ?? "",
    };
  } catch {
    return { apiKey: "", apiSecret: "", backendUrl: "" };
  }
}

export function saveCredentials(creds: Credentials) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(creds));
}

export function clearCredentials() {
  window.localStorage.removeItem(STORAGE_KEY);
}

/** Build a full URL respecting an optional configured backend base URL. */
function apiUrl(path: string): string {
  const { backendUrl } = loadCredentials();
  const base = backendUrl.replace(/\/$/, "");
  return base ? `${base}${path}` : path;
}

function authHeaders(): Record<string, string> {
  const { apiKey, apiSecret } = loadCredentials();
  return {
    "Content-Type": "application/json",
    "X-API-KEY": apiKey,
    "X-API-SECRET": apiSecret,
  };
}

export interface TestConnectionResult {
  success: boolean;
  message: string;
}

export async function testConnection(creds: Credentials): Promise<TestConnectionResult> {
  const base = creds.backendUrl.replace(/\/$/, "");
  const url = base ? `${base}/api/test-connection` : "/api/test-connection";
  const res = await fetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "X-API-KEY": creds.apiKey,
      "X-API-SECRET": creds.apiSecret,
    },
  });
  const data = (await res.json()) as TestConnectionResult;
  return data;
}

export async function placeOrder(payload: PlaceOrderPayload): Promise<OrderResult> {
  const res = await fetch(apiUrl("/api/place-order"), {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      message = (err.message as string) ?? (err.msg as string) ?? message;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }
  return (await res.json()) as OrderResult;
}

/** Live prices straight from the Binance Futures Testnet public API. */
const BINANCE_TESTNET_PRICE_URL =
  "https://testnet.binancefuture.com/fapi/v1/ticker/price";

export interface TickerPrice {
  symbol: string;
  price: string;
}

export async function fetchPrices(symbols: string[]): Promise<Record<string, string>> {
  const res = await fetch(BINANCE_TESTNET_PRICE_URL);
  if (!res.ok) throw new Error("Failed to load prices");
  const data = (await res.json()) as TickerPrice[];
  const map: Record<string, string> = {};
  for (const t of data) {
    if (symbols.includes(t.symbol)) map[t.symbol] = t.price;
  }
  return map;
}
