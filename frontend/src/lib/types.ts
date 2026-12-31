export interface PlatformPriceBreakdown {
  platform_slug: string;
  platform_name: string;
  brand_color: string;
  base_price: number;
  packaging_fee: number;
  delivery_fee: number;
  platform_fee: number;
  gst_estimate: number;
  discount_amount: number;
  total_price: number;
  coupon_code: string | null;
  eta_minutes: number;
  source: string;
  deep_link: string;
  is_best_price: boolean;
  is_most_expensive: boolean;
  diff_from_best: number;
  updated_at: string;
}

export interface ItemComparison {
  item_id: number;
  item_name: string;
  category: string;
  is_veg: boolean;
  description: string;
  restaurant_id: number;
  restaurant_name: string;
  city: string;
  area: string;
  restaurant_rating: number;
  best_platform: string;
  best_price: number;
  highest_price: number;
  max_savings: number;
  savings_percent: number;
  prices: PlatformPriceBreakdown[];
}

export interface SearchResponse {
  query: string;
  city: string | null;
  total_results: number;
  results: ItemComparison[];
}

export interface PlatformOut {
  id: number;
  slug: string;
  name: string;
  brand_color: string;
}

export interface PriceUpdatePayload {
  platform_slug: string;
  base_price: number;
  packaging_fee: number;
  delivery_fee: number;
  platform_fee: number;
  discount_amount: number;
  coupon_code?: string | null;
  eta_minutes: number;
}

export interface PriceHistoryPoint {
  platform_slug: string;
  platform_name: string;
  total_price: number;
  recorded_at: string;
}

export interface PriceHistoryResponse {
  item_id: number;
  item_name: string;
  days: number;
  history: PriceHistoryPoint[];
}

export type SortOption = "best_price" | "savings" | "eta";
