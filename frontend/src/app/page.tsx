"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import {
  checkHealth,
  fetchCities,
  fetchPlatforms,
  formatINR,
  searchComparisons,
} from "@/lib/api";
import type { ItemComparison, PlatformOut, SortOption } from "@/lib/types";
import { ComparisonCard } from "@/components/ComparisonCard";
import { PriceHistoryModal } from "@/components/PriceHistoryModal";
import { UpdatePriceModal } from "@/components/UpdatePriceModal";

const QUICK_SEARCHES = ["Biryani", "Dosa", "Pizza", "Mutton", "Paneer", "Idli"];

export default function HomePage() {
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("All");
  const [vegOnly, setVegOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("savings");

  const [cities, setCities] = useState<string[]>([]);
  const [platforms, setPlatforms] = useState<PlatformOut[]>([]);
  const [results, setResults] = useState<ItemComparison[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [historyItem, setHistoryItem] = useState<ItemComparison | null>(null);
  const [updateItem, setUpdateItem] = useState<ItemComparison | null>(null);

  useEffect(() => {
    Promise.all([checkHealth(), fetchCities(), fetchPlatforms()])
      .then(([, cityList, platformList]) => {
        setApiOnline(true);
        setCities(cityList);
        setPlatforms(platformList);
      })
      .catch(() => {
        setApiOnline(false);
      });
  }, []);

  const runSearch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await searchComparisons({
        q: query,
        city,
        vegOnly,
        sortBy,
      });
      setResults(data.results);
      setApiOnline(true);
    } catch (err) {
      setApiOnline(false);
      setError(
        err instanceof Error
          ? err.message
          : "Could not reach the FastAPI backend."
      );
    } finally {
      setLoading(false);
    }
  }, [query, city, vegOnly, sortBy]);

  useEffect(() => {
    const timer = setTimeout(() => {
      runSearch();
    }, 180);
    return () => clearTimeout(timer);
  }, [runSearch]);

  const totalMaxSavings = results.reduce((sum, r) => sum + r.max_savings, 0);

  function handleUpdated(updated: ItemComparison) {
    setResults((prev) =>
      prev.map((item) => (item.item_id === updated.item_id ? updated : item))
    );
    setUpdateItem(null);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-slate-900">
                FoodCompare
              </div>
              <div className="text-[11px] font-medium text-slate-500">
                Zomato · Swiggy · ONDC · Direct
              </div>
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
              apiOnline === true
                ? "bg-emerald-50 text-emerald-700"
                : apiOnline === false
                ? "bg-rose-50 text-rose-700"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                apiOnline === true
                  ? "bg-emerald-500"
                  : apiOnline === false
                  ? "bg-rose-500"
                  : "bg-slate-400"
              }`}
            />
            {apiOnline === true
              ? "API Live"
              : apiOnline === false
              ? "API Offline"
              : "Connecting..."}
          </div>
        </div>
      </header>

      {/* Hero Search */}
      <section className="border-b border-slate-200 bg-gradient-to-b from-white to-slate-50">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
              True Payable Price Comparison (Fees + GST + Coupons)
            </div>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Compare food prices before you order.
            </h1>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Search any dish or restaurant to instantly see which delivery app
              gives you the lowest final bill.
            </p>
          </div>

          {/* Search & Controls */}
          <div className="mx-auto mt-7 max-w-3xl rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search biryani, dosa, pizza, or restaurant..."
                  className="w-full rounded-xl bg-slate-50 py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>

              <div className="relative sm:w-44">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full appearance-none rounded-xl bg-slate-50 py-3 pl-9 pr-4 text-sm font-medium text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                >
                  <option value="All">All Cities</option>
                  {cities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Quick Chips */}
          <div className="mx-auto mt-4 flex max-w-3xl flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-medium text-slate-400">Popular:</span>
            {QUICK_SEARCHES.map((dish) => {
              const active = query.toLowerCase() === dish.toLowerCase();
              return (
                <button
                  key={dish}
                  type="button"
                  onClick={() => setQuery(active ? "" : dish)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                  }`}
                >
                  {dish}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {/* Toolbar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-slate-900">
              {results.length} {results.length === 1 ? "dish" : "dishes"} found
            </span>
            {results.length > 0 && (
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                Total potential savings: {formatINR(totalMaxSavings)}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={vegOnly}
                onChange={(e) => setVegOnly(e.target.checked)}
                className="h-3.5 w-3.5 accent-emerald-600"
              />
              Veg Only
            </label>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              <option value="savings">Sort: Biggest Savings</option>
              <option value="best_price">Sort: Lowest Price</option>
              <option value="eta">Sort: Fastest Delivery</option>
            </select>
          </div>
        </div>

        {/* Backend Offline Banner */}
        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <div className="font-semibold">FastAPI backend is not reachable</div>
              <p className="mt-1 text-xs text-rose-700">
                Start the backend server in{" "}
                <code className="rounded bg-rose-100 px-1.5 py-0.5 font-mono">
                  backend/
                </code>{" "}
                using{" "}
                <code className="rounded bg-rose-100 px-1.5 py-0.5 font-mono">
                  uvicorn app.main:app --reload
                </code>{" "}
                and refresh.
              </p>
            </div>
          </div>
        )}

        {/* Results */}
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-2 py-20 text-sm text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
            Comparing prices across platforms...
          </div>
        ) : results.length === 0 && !error ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
            <p className="text-base font-semibold text-slate-800">
              No dishes matched your filters
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try clearing your search or turning off the Veg Only filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCity("All");
                setVegOnly(false);
              }}
              className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {results.map((item) => (
              <ComparisonCard
                key={item.item_id}
                item={item}
                onViewHistory={setHistoryItem}
                onUpdatePrice={setUpdateItem}
              />
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-slate-200 bg-white py-6">
        <div className="mx-auto max-w-5xl px-4 text-center text-xs text-slate-500 sm:px-6">
          FoodCompare Portfolio Project · Powered by FastAPI, SQLAlchemy &amp;
          Next.js. Demo uses realistic seed pricing data plus crowdsourced
          updates.
        </div>
      </footer>

      {/* Modals */}
      {historyItem && (
        <PriceHistoryModal
          item={historyItem}
          onClose={() => setHistoryItem(null)}
        />
      )}

      {updateItem && (
        <UpdatePriceModal
          item={updateItem}
          platforms={platforms}
          onClose={() => setUpdateItem(null)}
          onUpdated={handleUpdated}
        />
      )}
    </div>
  );
}
