"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  MapPin,
  Pencil,
  Star,
  Tag,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { formatINR } from "@/lib/api";
import type { ItemComparison, PlatformPriceBreakdown } from "@/lib/types";

interface ComparisonCardProps {
  item: ItemComparison;
  onViewHistory: (item: ItemComparison) => void;
  onUpdatePrice: (item: ItemComparison) => void;
}

function VegBadge({ isVeg }: { isVeg: boolean }) {
  return (
    <span
      title={isVeg ? "Vegetarian" : "Non-Vegetarian"}
      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
        isVeg ? "border-emerald-600" : "border-rose-600"
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          isVeg ? "bg-emerald-600" : "bg-rose-600"
        }`}
      />
    </span>
  );
}

function PlatformRow({ price }: { price: PlatformPriceBreakdown }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className={`rounded-xl border transition-colors ${
        price.is_best_price
          ? "border-emerald-300 bg-emerald-50/70"
          : price.is_most_expensive
          ? "border-rose-200/80 bg-rose-50/30"
          : "border-slate-200 bg-white"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="h-3 w-3 shrink-0 rounded-full"
            style={{ backgroundColor: price.brand_color }}
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-900">
                {price.platform_name}
              </span>
              {price.is_best_price && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                  <Trophy className="h-3 w-3" />
                  Best Price
                </span>
              )}
              {price.is_most_expensive && (
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-medium text-rose-700">
                  Highest
                </span>
              )}
              {price.source === "crowdsourced" && (
                <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-medium text-sky-700">
                  User Updated
                </span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {price.eta_minutes} mins
              </span>
              {price.coupon_code && (
                <span className="inline-flex items-center gap-1 rounded bg-amber-100/80 px-1.5 py-0.5 font-mono text-[11px] font-medium text-amber-800">
                  <Tag className="h-3 w-3" />
                  {price.coupon_code} (−{formatINR(price.discount_amount)})
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-lg font-bold text-slate-900">
              {formatINR(price.total_price)}
            </div>
            <div
              className={`text-xs font-medium ${
                price.is_best_price ? "text-emerald-700" : "text-slate-500"
              }`}
            >
              {price.is_best_price
                ? "Lowest final cost"
                : `+${formatINR(price.diff_from_best)} more`}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            aria-label="Toggle fee breakdown"
          >
            Fees
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-slate-200/80 bg-white/70 px-4 py-3 text-xs">
          <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 sm:grid-cols-3">
            <div className="flex justify-between">
              <span className="text-slate-500">Base price</span>
              <span className="font-medium text-slate-800">
                {formatINR(price.base_price)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Packaging</span>
              <span className="font-medium text-slate-800">
                {formatINR(price.packaging_fee)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Delivery</span>
              <span className="font-medium text-slate-800">
                {price.delivery_fee === 0
                  ? "Free"
                  : formatINR(price.delivery_fee)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Platform fee</span>
              <span className="font-medium text-slate-800">
                {formatINR(price.platform_fee)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">GST (5% est.)</span>
              <span className="font-medium text-slate-800">
                {formatINR(price.gst_estimate)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-emerald-700">Coupon discount</span>
              <span className="font-medium text-emerald-700">
                −{formatINR(price.discount_amount)}
              </span>
            </div>
          </div>
          {price.deep_link && (
            <div className="mt-3 flex justify-end">
              <a
                href={price.deep_link}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:text-indigo-800"
              >
                Open {price.platform_name}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function ComparisonCard({
  item,
  onViewHistory,
  onUpdatePrice,
}: ComparisonCardProps) {
  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <VegBadge isVeg={item.is_veg} />
            <h3 className="text-lg font-bold text-slate-900">{item.item_name}</h3>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
              {item.category}
            </span>
          </div>
          <p className="text-sm text-slate-500">{item.description}</p>
          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-600">
            <span className="font-semibold text-slate-800">
              {item.restaurant_name}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              {item.area}, {item.city}
            </span>
            <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700">
              <Star className="h-3 w-3 fill-emerald-600 text-emerald-600" />
              {item.restaurant_rating.toFixed(1)}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
          {item.max_savings > 0 && (
            <div className="rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-2 text-white shadow-sm">
              <div className="text-[11px] font-medium uppercase tracking-wide text-emerald-100">
                Save up to
              </div>
              <div className="text-xl font-extrabold leading-tight">
                {formatINR(item.max_savings)}{" "}
                <span className="text-xs font-semibold text-emerald-100">
                  ({item.savings_percent}%)
                </span>
              </div>
            </div>
          )}
          <div className="text-xs text-slate-500">
            Cheapest on{" "}
            <span className="font-semibold text-slate-800">
              {item.best_platform}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-2.5 bg-slate-50/50 p-4">
        {item.prices.map((price) => (
          <PlatformRow key={price.platform_slug} price={price} />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3 text-xs">
        <span className="text-slate-500">
          Comparing {item.prices.length} platforms · GST &amp; fees included
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onViewHistory(item)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
          >
            <TrendingUp className="h-3.5 w-3.5 text-indigo-600" />
            14-Day Trend
          </button>
          <button
            type="button"
            onClick={() => onUpdatePrice(item)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 font-medium text-white hover:bg-slate-800"
          >
            <Pencil className="h-3.5 w-3.5" />
            Update Price
          </button>
        </div>
      </div>
    </article>
  );
}
