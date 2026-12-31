"use client";

import { useEffect, useState } from "react";
import { Loader2, TrendingUp, X } from "lucide-react";
import { fetchPriceHistory, formatINR } from "@/lib/api";
import type { ItemComparison, PriceHistoryPoint } from "@/lib/types";

const PLATFORM_COLORS: Record<string, string> = {
  zomato: "#E23744",
  swiggy: "#FC8019",
  ondc: "#6C2BD9",
  direct: "#16A34A",
};

interface PriceHistoryModalProps {
  item: ItemComparison;
  onClose: () => void;
}

export function PriceHistoryModal({ item, onClose }: PriceHistoryModalProps) {
  const [history, setHistory] = useState<PriceHistoryPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPriceHistory(item.item_id, 14)
      .then((res) => {
        if (active) setHistory(res.history);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Error loading history");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [item.item_id]);

  // Group history by platform
  const byPlatform = new Map<string, { name: string; color: string; points: PriceHistoryPoint[] }>();
  for (const pt of history) {
    if (!byPlatform.has(pt.platform_slug)) {
      byPlatform.set(pt.platform_slug, {
        name: pt.platform_name,
        color: PLATFORM_COLORS[pt.platform_slug] ?? "#475569",
        points: [],
      });
    }
    byPlatform.get(pt.platform_slug)!.points.push(pt);
  }

  const allTotals = history.map((p) => p.total_price);
  const minVal = allTotals.length ? Math.floor(Math.min(...allTotals) - 10) : 0;
  const maxVal = allTotals.length ? Math.ceil(Math.max(...allTotals) + 10) : 100;
  const range = Math.max(maxVal - minVal, 1);

  const width = 640;
  const height = 240;
  const padX = 48;
  const padY = 24;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 p-5">
          <div>
            <div className="flex items-center gap-2 text-indigo-600">
              <TrendingUp className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wide">
                14-Day Price Trend
              </span>
            </div>
            <h2 className="mt-1 text-lg font-bold text-slate-900">
              {item.item_name}
            </h2>
            <p className="text-xs text-slate-500">
              {item.restaurant_name} · {item.area}, {item.city}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5">
          {loading ? (
            <div className="flex h-56 items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading historical trends...
            </div>
          ) : error ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              {error}
            </div>
          ) : history.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-sm text-slate-500">
              No historical price data available yet.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <svg
                  viewBox={`0 0 ${width} ${height}`}
                  className="h-60 w-full min-w-[460px]"
                  role="img"
                  aria-label="Platform price history chart"
                >
                  {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                    const y = padY + t * plotH;
                    const val = maxVal - t * range;
                    return (
                      <g key={t}>
                        <line
                          x1={padX}
                          y1={y}
                          x2={width - padX}
                          y2={y}
                          stroke="#e2e8f0"
                          strokeDasharray="4 4"
                        />
                        <text
                          x={padX - 8}
                          y={y + 4}
                          textAnchor="end"
                          className="fill-slate-400 text-[10px]"
                        >
                          ₹{Math.round(val)}
                        </text>
                      </g>
                    );
                  })}

                  {[...byPlatform.entries()].map(([slug, series]) => {
                    const coords = series.points.map((pt, idx) => {
                      const x =
                        series.points.length > 1
                          ? padX + (idx / (series.points.length - 1)) * plotW
                          : padX + plotW / 2;
                      const y = padY + ((maxVal - pt.total_price) / range) * plotH;
                      return { x, y, pt };
                    });
                    const d = coords
                      .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x} ${c.y}`)
                      .join(" ");

                    return (
                      <g key={slug}>
                        <path
                          d={d}
                          fill="none"
                          stroke={series.color}
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        {coords.map((c, idx) => (
                          <circle
                            key={idx}
                            cx={c.x}
                            cy={c.y}
                            r="3"
                            fill={series.color}
                          >
                            <title>
                              {series.name}: {formatINR(c.pt.total_price)}
                            </title>
                          </circle>
                        ))}
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap items-center gap-4">
                  {[...byPlatform.entries()].map(([slug, series]) => {
                    const latest = series.points[series.points.length - 1];
                    return (
                      <div key={slug} className="flex items-center gap-2 text-xs">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: series.color }}
                        />
                        <span className="font-medium text-slate-700">
                          {series.name}
                        </span>
                        <span className="text-slate-500">
                          ({formatINR(latest.total_price)})
                        </span>
                      </div>
                    );
                  })}
                </div>
                <span className="text-[11px] text-slate-400">
                  Hover points for exact INR totals
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
