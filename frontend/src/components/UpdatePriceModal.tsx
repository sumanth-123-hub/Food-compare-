"use client";

import { useState, type FormEvent } from "react";
import { Loader2, Pencil, X } from "lucide-react";
import { submitPriceUpdate } from "@/lib/api";
import type { ItemComparison, PlatformOut } from "@/lib/types";

interface UpdatePriceModalProps {
  item: ItemComparison;
  platforms: PlatformOut[];
  onClose: () => void;
  onUpdated: (updated: ItemComparison) => void;
}

export function UpdatePriceModal({
  item,
  platforms,
  onClose,
  onUpdated,
}: UpdatePriceModalProps) {
  const initialSlug = item.prices[0]?.platform_slug ?? "zomato";
  const initialPrice = item.prices[0];

  const [platformSlug, setPlatformSlug] = useState(initialSlug);
  const [basePrice, setBasePrice] = useState(String(initialPrice?.base_price ?? 250));
  const [packagingFee, setPackagingFee] = useState(String(initialPrice?.packaging_fee ?? 15));
  const [deliveryFee, setDeliveryFee] = useState(String(initialPrice?.delivery_fee ?? 30));
  const [platformFee, setPlatformFee] = useState(String(initialPrice?.platform_fee ?? 10));
  const [discountAmount, setDiscountAmount] = useState(String(initialPrice?.discount_amount ?? 0));
  const [couponCode, setCouponCode] = useState(initialPrice?.coupon_code ?? "");
  const [etaMinutes, setEtaMinutes] = useState(String(initialPrice?.eta_minutes ?? 30));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handlePlatformChange(slug: string) {
    setPlatformSlug(slug);
    const existing = item.prices.find((p) => p.platform_slug === slug);
    if (existing) {
      setBasePrice(String(existing.base_price));
      setPackagingFee(String(existing.packaging_fee));
      setDeliveryFee(String(existing.delivery_fee));
      setPlatformFee(String(existing.platform_fee));
      setDiscountAmount(String(existing.discount_amount));
      setCouponCode(existing.coupon_code ?? "");
      setEtaMinutes(String(existing.eta_minutes));
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const updated = await submitPriceUpdate(item.item_id, {
        platform_slug: platformSlug,
        base_price: Number(basePrice),
        packaging_fee: Number(packagingFee),
        delivery_fee: Number(deliveryFee),
        platform_fee: Number(platformFee),
        discount_amount: Number(discountAmount),
        coupon_code: couponCode.trim() ? couponCode.trim().toUpperCase() : null,
        eta_minutes: Number(etaMinutes),
      });
      onUpdated(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save update");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 p-5">
          <div>
            <div className="flex items-center gap-2 text-slate-600">
              <Pencil className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wide">
                Crowdsourced Price Update
              </span>
            </div>
            <h2 className="mt-1 text-lg font-bold text-slate-900">
              {item.item_name}
            </h2>
            <p className="text-xs text-slate-500">{item.restaurant_name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Platform
            </label>
            <select
              value={platformSlug}
              onChange={(e) => handlePlatformChange(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            >
              {platforms.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-slate-700">
              Base Price (₹)
              <input
                type="number"
                required
                min="1"
                step="0.01"
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Packaging Fee (₹)
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={packagingFee}
                onChange={(e) => setPackagingFee(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Delivery Fee (₹)
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={deliveryFee}
                onChange={(e) => setDeliveryFee(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Platform Fee (₹)
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={platformFee}
                onChange={(e) => setPlatformFee(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Discount Amount (₹)
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={discountAmount}
                onChange={(e) => setDiscountAmount(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              ETA (minutes)
              <input
                type="number"
                required
                min="5"
                max="180"
                value={etaMinutes}
                onChange={(e) => setEtaMinutes(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </label>
          </div>

          <label className="block text-xs font-medium text-slate-700">
            Coupon Code (optional)
            <input
              type="text"
              maxLength={40}
              placeholder="e.g. SAVE50"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase focus:border-slate-900 focus:outline-none"
            />
          </label>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Save &amp; Recalculate
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
