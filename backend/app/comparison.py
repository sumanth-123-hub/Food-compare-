"""Core pricing calculation and cross-platform comparison engine."""

from app.models import MenuItem, PlatformPrice
from app.schemas import ItemComparison, PlatformPriceBreakdown

GST_RATE = 0.05  # 5% standard restaurant GST on food + packaging in India


def calculate_total_price(
    base_price: float,
    packaging_fee: float = 0.0,
    delivery_fee: float = 0.0,
    platform_fee: float = 0.0,
    discount_amount: float = 0.0,
    gst_rate: float = GST_RATE,
) -> tuple[float, float]:
    """Return (gst_estimate, final_payable_total) rounded to 2 decimal places.

    GST applies to the discounted food subtotal plus packaging fee.
    """
    taxable_amount = max(base_price - discount_amount, 0.0) + packaging_fee
    gst_estimate = round(taxable_amount * gst_rate, 2)
    raw_total = base_price + packaging_fee + delivery_fee + platform_fee + gst_estimate - discount_amount
    final_total = round(max(raw_total, 0.0), 2)
    return gst_estimate, final_total


def build_breakdown(pp: PlatformPrice) -> PlatformPriceBreakdown:
    gst_estimate, total_price = calculate_total_price(
        base_price=pp.base_price,
        packaging_fee=pp.packaging_fee,
        delivery_fee=pp.delivery_fee,
        platform_fee=pp.platform_fee,
        discount_amount=pp.discount_amount,
    )
    return PlatformPriceBreakdown(
        platform_slug=pp.platform.slug,
        platform_name=pp.platform.name,
        brand_color=pp.platform.brand_color,
        base_price=round(pp.base_price, 2),
        packaging_fee=round(pp.packaging_fee, 2),
        delivery_fee=round(pp.delivery_fee, 2),
        platform_fee=round(pp.platform_fee, 2),
        gst_estimate=gst_estimate,
        discount_amount=round(pp.discount_amount, 2),
        total_price=total_price,
        coupon_code=pp.coupon_code,
        eta_minutes=pp.eta_minutes,
        source=pp.source,
        deep_link=pp.deep_link,
        updated_at=pp.updated_at,
    )


def compare_menu_item(item: MenuItem, sort_by: str = "price") -> ItemComparison | None:
    """Compare all platform prices for a single menu item and flag cheapest/costliest."""
    if not item.platform_prices:
        return None

    breakdowns = [build_breakdown(pp) for pp in item.platform_prices]
    breakdowns.sort(key=lambda b: (b.total_price, b.eta_minutes))

    best = breakdowns[0]
    highest = breakdowns[-1]

    max_savings = round(highest.total_price - best.total_price, 2)
    savings_percent = (
        round((max_savings / highest.total_price) * 100, 1)
        if highest.total_price > 0
        else 0.0
    )

    for b in breakdowns:
        b.is_best_price = b.total_price == best.total_price
        b.is_most_expensive = b.total_price == highest.total_price and max_savings > 0
        b.diff_from_best = round(b.total_price - best.total_price, 2)

    if sort_by == "eta":
        breakdowns.sort(key=lambda b: (b.eta_minutes, b.total_price))

    return ItemComparison(
        item_id=item.id,
        item_name=item.name,
        category=item.category,
        is_veg=item.is_veg,
        description=item.description,
        restaurant_id=item.restaurant.id,
        restaurant_name=item.restaurant.name,
        city=item.restaurant.city,
        area=item.restaurant.area,
        restaurant_rating=item.restaurant.rating,
        best_platform=best.platform_name,
        best_price=best.total_price,
        highest_price=highest.total_price,
        max_savings=max_savings,
        savings_percent=savings_percent,
        prices=breakdowns,
    )
