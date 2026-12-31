import type {
  ItemComparison,
  PlatformOut,
  PriceHistoryResponse,
  PriceUpdatePayload,
  SearchResponse,
  SortOption,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

export async function checkHealth(): Promise<{
  status: string;
  restaurants: number;
  menu_items: number;
}> {
  const res = await fetch(`${API_BASE}/health`, { cache: "no-store" });
  if (!res.ok) throw new Error("Backend health check failed");
  return res.json();
}

export async function fetchCities(): Promise<string[]> {
  const res = await fetch(`${API_BASE}/api/cities`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load cities");
  return res.json();
}

export async function fetchPlatforms(): Promise<PlatformOut[]> {
  const res = await fetch(`${API_BASE}/api/platforms`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load platforms");
  return res.json();
}

export async function searchComparisons(params: {
  q: string;
  city?: string;
  vegOnly?: boolean;
  sortBy?: SortOption;
}): Promise<SearchResponse> {
  const url = new URL(`${API_BASE}/api/search`);
  if (params.q.trim()) url.searchParams.set("q", params.q.trim());
  if (params.city && params.city !== "All") url.searchParams.set("city", params.city);
  if (params.vegOnly) url.searchParams.set("veg_only", "true");
  url.searchParams.set("sort_by", params.sortBy ?? "best_price");

  const res = await fetch(url.toString(), { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch price comparisons");
  return res.json();
}

export async function fetchPriceHistory(
  itemId: number,
  days = 14
): Promise<PriceHistoryResponse> {
  const res = await fetch(`${API_BASE}/api/items/${itemId}/history?days=${days}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to fetch price history");
  return res.json();
}

export async function submitPriceUpdate(
  itemId: number,
  payload: PriceUpdatePayload
): Promise<ItemComparison> {
  const res = await fetch(`${API_BASE}/api/items/${itemId}/prices`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Update failed" }));
    throw new Error(err.detail ?? "Failed to update price");
  }
  return res.json();
}

export function formatINR(value: number): string {
  return `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}
