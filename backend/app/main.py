from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, joinedload

from app.comparison import calculate_total_price, compare_menu_item
from app.config import get_settings
from app.database import Base, SessionLocal, engine, get_db
from app.models import MenuItem, Platform, PlatformPrice, PriceHistory, Restaurant
from app.schemas import (
    ItemComparison,
    PlatformOut,
    PriceHistoryPoint,
    PriceHistoryResponse,
    PriceUpdateRequest,
    RestaurantSummary,
    SearchResponse,
)
from app.seed import seed_database

settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "Multi-platform food price comparison API (Zomato vs Swiggy vs ONDC vs Direct). "
        "Calculates true payable prices including packaging, delivery, platform fees, GST, and coupons."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["Health"])
def root() -> dict[str, str]:
    return {
        "name": settings.app_name,
        "version": settings.app_version,
        "docs": "/docs",
        "status": "ok",
    }


@app.get("/health", tags=["Health"])
def health(db: Session = Depends(get_db)) -> dict[str, object]:
    item_count = db.query(func.count(MenuItem.id)).scalar() or 0
    restaurant_count = db.query(func.count(Restaurant.id)).scalar() or 0
    return {
        "status": "healthy",
        "restaurants": restaurant_count,
        "menu_items": item_count,
    }


@app.get("/api/platforms", response_model=list[PlatformOut], tags=["Catalog"])
def list_platforms(db: Session = Depends(get_db)) -> list[Platform]:
    return db.query(Platform).order_by(Platform.name).all()


@app.get("/api/cities", response_model=list[str], tags=["Catalog"])
def list_cities(db: Session = Depends(get_db)) -> list[str]:
    rows = db.query(Restaurant.city).distinct().order_by(Restaurant.city).all()
    return [row[0] for row in rows]


@app.get("/api/restaurants", response_model=list[RestaurantSummary], tags=["Catalog"])
def list_restaurants(
    city: str | None = Query(default=None, description="Filter by city name"),
    db: Session = Depends(get_db),
) -> list[RestaurantSummary]:
    query = (
        db.query(Restaurant, func.count(MenuItem.id).label("item_count"))
        .outerjoin(MenuItem, MenuItem.restaurant_id == Restaurant.id)
        .group_by(Restaurant.id)
    )
    if city:
        query = query.filter(func.lower(Restaurant.city) == city.strip().lower())

    results: list[RestaurantSummary] = []
    for restaurant, count in query.order_by(Restaurant.rating.desc()).all():
        results.append(
            RestaurantSummary(
                id=restaurant.id,
                name=restaurant.name,
                city=restaurant.city,
                area=restaurant.area,
                cuisine=restaurant.cuisine,
                rating=restaurant.rating,
                item_count=count,
            )
        )
    return results


@app.get("/api/search", response_model=SearchResponse, tags=["Comparison"])
def search_and_compare(
    q: str = Query(default="", description="Dish or restaurant name (e.g. biryani, dosa, pizza)"),
    city: str | None = Query(default=None, description="Optional city filter"),
    veg_only: bool = Query(default=False, description="Show vegetarian items only"),
    category: str | None = Query(default=None, description="Filter by category"),
    sort_by: str = Query(default="best_price", pattern="^(best_price|savings|eta)$"),
    db: Session = Depends(get_db),
) -> SearchResponse:
    query = (
        db.query(MenuItem)
        .join(Restaurant, MenuItem.restaurant_id == Restaurant.id)
        .options(
            joinedload(MenuItem.restaurant),
            joinedload(MenuItem.platform_prices).joinedload(PlatformPrice.platform),
        )
    )

    clean_q = q.strip()
    if clean_q:
        pattern = f"%{clean_q}%"
        query = query.filter(
            or_(
                MenuItem.name.ilike(pattern),
                MenuItem.category.ilike(pattern),
                Restaurant.name.ilike(pattern),
            )
        )

    if city:
        query = query.filter(func.lower(Restaurant.city) == city.strip().lower())

    if veg_only:
        query = query.filter(MenuItem.is_veg.is_(True))

    if category:
        query = query.filter(func.lower(MenuItem.category) == category.strip().lower())

    items = query.all()
    comparisons: list[ItemComparison] = []
    inner_sort = "eta" if sort_by == "eta" else "price"

    for item in items:
        comp = compare_menu_item(item, sort_by=inner_sort)
        if comp is not None:
            comparisons.append(comp)

    if sort_by == "savings":
        comparisons.sort(key=lambda c: c.max_savings, reverse=True)
    elif sort_by == "eta":
        comparisons.sort(key=lambda c: min(p.eta_minutes for p in c.prices))
    else:
        comparisons.sort(key=lambda c: c.best_price)

    return SearchResponse(
        query=clean_q,
        city=city,
        total_results=len(comparisons),
        results=comparisons,
    )


@app.get("/api/items/{item_id}/compare", response_model=ItemComparison, tags=["Comparison"])
def compare_item_by_id(item_id: int, db: Session = Depends(get_db)) -> ItemComparison:
    item = (
        db.query(MenuItem)
        .options(
            joinedload(MenuItem.restaurant),
            joinedload(MenuItem.platform_prices).joinedload(PlatformPrice.platform),
        )
        .filter(MenuItem.id == item_id)
        .first()
    )
    if item is None:
        raise HTTPException(status_code=404, detail="Menu item not found")

    comparison = compare_menu_item(item)
    if comparison is None:
        raise HTTPException(status_code=404, detail="No platform prices available for this item")
    return comparison


@app.get("/api/items/{item_id}/history", response_model=PriceHistoryResponse, tags=["History"])
def get_item_price_history(
    item_id: int,
    days: int = Query(default=14, ge=1, le=90),
    db: Session = Depends(get_db),
) -> PriceHistoryResponse:
    item = db.query(MenuItem).filter(MenuItem.id == item_id).first()
    if item is None:
        raise HTTPException(status_code=404, detail="Menu item not found")

    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    rows = (
        db.query(PriceHistory, Platform)
        .join(Platform, PriceHistory.platform_id == Platform.id)
        .filter(PriceHistory.menu_item_id == item_id, PriceHistory.recorded_at >= cutoff)
        .order_by(PriceHistory.recorded_at.asc())
        .all()
    )

    points = [
        PriceHistoryPoint(
            platform_slug=platform.slug,
            platform_name=platform.name,
            total_price=record.total_price,
            recorded_at=record.recorded_at,
        )
        for record, platform in rows
    ]

    return PriceHistoryResponse(
        item_id=item.id,
        item_name=item.name,
        days=days,
        history=points,
    )


@app.post("/api/items/{item_id}/prices", response_model=ItemComparison, tags=["Crowdsourced Updates"])
def submit_price_update(
    item_id: int,
    payload: PriceUpdateRequest,
    db: Session = Depends(get_db),
) -> ItemComparison:
    """Allow users to submit fresh prices/coupons and recalculate live comparisons."""
    item = db.query(MenuItem).filter(MenuItem.id == item_id).first()
    if item is None:
        raise HTTPException(status_code=404, detail="Menu item not found")

    slug = payload.platform_slug.strip().lower()
    platform = db.query(Platform).filter(Platform.slug == slug).first()
    if platform is None:
        raise HTTPException(
            status_code=404,
            detail=f"Unknown platform '{slug}'. Use /api/platforms to list valid slugs.",
        )

    now = datetime.now(timezone.utc)
    existing = (
        db.query(PlatformPrice)
        .filter(PlatformPrice.menu_item_id == item_id, PlatformPrice.platform_id == platform.id)
        .first()
    )

    if existing:
        existing.base_price = payload.base_price
        existing.packaging_fee = payload.packaging_fee
        existing.delivery_fee = payload.delivery_fee
        existing.platform_fee = payload.platform_fee
        existing.discount_amount = payload.discount_amount
        existing.coupon_code = payload.coupon_code
        existing.eta_minutes = payload.eta_minutes
        existing.source = "crowdsourced"
        existing.updated_at = now
    else:
        db.add(
            PlatformPrice(
                menu_item_id=item_id,
                platform_id=platform.id,
                base_price=payload.base_price,
                packaging_fee=payload.packaging_fee,
                delivery_fee=payload.delivery_fee,
                platform_fee=payload.platform_fee,
                discount_amount=payload.discount_amount,
                coupon_code=payload.coupon_code,
                eta_minutes=payload.eta_minutes,
                source="crowdsourced",
                deep_link=platform.base_url,
                updated_at=now,
            )
        )

    _, new_total = calculate_total_price(
        base_price=payload.base_price,
        packaging_fee=payload.packaging_fee,
        delivery_fee=payload.delivery_fee,
        platform_fee=payload.platform_fee,
        discount_amount=payload.discount_amount,
    )
    db.add(
        PriceHistory(
            menu_item_id=item_id,
            platform_id=platform.id,
            total_price=new_total,
            recorded_at=now,
        )
    )
    db.commit()

    return compare_item_by_id(item_id=item_id, db=db)
