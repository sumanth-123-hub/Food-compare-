from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class PlatformPriceBreakdown(BaseModel):
    platform_slug: str
    platform_name: str
    brand_color: str
    base_price: float
    packaging_fee: float
    delivery_fee: float
    platform_fee: float
    gst_estimate: float
    discount_amount: float
    total_price: float
    coupon_code: str | None = None
    eta_minutes: int
    source: str
    deep_link: str = ""
    is_best_price: bool = False
    is_most_expensive: bool = False
    diff_from_best: float = 0.0
    updated_at: datetime


class ItemComparison(BaseModel):
    item_id: int
    item_name: str
    category: str
    is_veg: bool
    description: str
    restaurant_id: int
    restaurant_name: str
    city: str
    area: str
    restaurant_rating: float
    best_platform: str
    best_price: float
    highest_price: float
    max_savings: float
    savings_percent: float
    prices: list[PlatformPriceBreakdown]


class SearchResponse(BaseModel):
    query: str
    city: str | None
    total_results: int
    results: list[ItemComparison]


class RestaurantSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    city: str
    area: str
    cuisine: str
    rating: float
    item_count: int = 0


class PlatformOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str
    brand_color: str


class PriceUpdateRequest(BaseModel):
    platform_slug: str = Field(..., min_length=2, max_length=40, examples=["zomato", "swiggy"])
    base_price: float = Field(..., gt=0, le=10000)
    packaging_fee: float = Field(default=0.0, ge=0, le=500)
    delivery_fee: float = Field(default=0.0, ge=0, le=500)
    platform_fee: float = Field(default=0.0, ge=0, le=200)
    discount_amount: float = Field(default=0.0, ge=0, le=5000)
    coupon_code: str | None = Field(default=None, max_length=40)
    eta_minutes: int = Field(default=30, ge=5, le=180)


class PriceHistoryPoint(BaseModel):
    platform_slug: str
    platform_name: str
    total_price: float
    recorded_at: datetime


class PriceHistoryResponse(BaseModel):
    item_id: int
    item_name: str
    days: int
    history: list[PriceHistoryPoint]
