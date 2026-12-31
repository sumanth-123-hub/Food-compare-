"""Seed realistic restaurants, platforms, menu items, prices, and 14-day history.

Uses a clean, legal local seed dataset because Zomato/Swiggy do not expose
free public pricing APIs. Replace or extend with live feeds/crowdsourced updates.
"""

from datetime import datetime, timedelta, timezone
import random
from sqlalchemy.orm import Session

from app.comparison import calculate_total_price
from app.models import MenuItem, Platform, PlatformPrice, PriceHistory, Restaurant

PLATFORMS_DATA = [
    {
        "slug": "zomato",
        "name": "Zomato",
        "base_url": "https://www.zomato.com",
        "brand_color": "#E23744",
    },
    {
        "slug": "swiggy",
        "name": "Swiggy",
        "base_url": "https://www.swiggy.com",
        "brand_color": "#FC8019",
    },
    {
        "slug": "ondc",
        "name": "ONDC (Magicpin)",
        "base_url": "https://magicpin.in",
        "brand_color": "#6C2BD9",
    },
    {
        "slug": "direct",
        "name": "Direct Restaurant",
        "base_url": "",
        "brand_color": "#16A34A",
    },
]

RESTAURANTS_DATA = [
    {
        "name": "Paradise Biryani",
        "city": "Hyderabad",
        "area": "Secunderabad",
        "cuisine": "Hyderabadi, Biryani",
        "rating": 4.3,
        "items": [
            {
                "name": "Hyderabadi Chicken Dum Biryani",
                "category": "Biryani",
                "is_veg": False,
                "description": "Classic saffron dum biryani served with mirchi ka salan and raita.",
                "prices": {
                    "zomato": (349, 25, 39, 10, 50, "TRYNEW", 32),
                    "swiggy": (339, 20, 45, 10, 40, "SWIGGYIT", 28),
                    "ondc": (310, 15, 29, 0, 30, "ONDC30", 38),
                    "direct": (299, 15, 0, 0, 0, None, 40),
                },
            },
            {
                "name": "Paneer Dum Biryani",
                "category": "Biryani",
                "is_veg": True,
                "description": "Spiced cottage cheese layered with fragrant basmati rice.",
                "prices": {
                    "zomato": (299, 20, 35, 10, 40, "VEG40", 30),
                    "swiggy": (289, 20, 39, 10, 50, "SAVE50", 27),
                    "ondc": (275, 15, 25, 0, 20, None, 36),
                },
            },
        ],
    },
    {
        "name": "Chutneys",
        "city": "Hyderabad",
        "area": "Banjara Hills",
        "cuisine": "South Indian, Tiffins",
        "rating": 4.5,
        "items": [
            {
                "name": "Ghee Karam Masala Dosa",
                "category": "South Indian",
                "is_veg": True,
                "description": "Crispy dosa roasted in pure ghee with spicy karam podi and potato masala.",
                "prices": {
                    "zomato": (195, 15, 35, 10, 25, "BREAKFAST", 26),
                    "swiggy": (185, 15, 29, 10, 0, None, 24),
                    "ondc": (170, 10, 20, 0, 15, "MAGIC15", 32),
                },
            },
            {
                "name": "Babai Idli (2 pcs)",
                "category": "South Indian",
                "is_veg": True,
                "description": "Soft steamed idlis topped with white butter and karam podi.",
                "prices": {
                    "zomato": (135, 12, 30, 10, 0, None, 25),
                    "swiggy": (129, 12, 25, 10, 20, "TIF20", 22),
                    "direct": (110, 10, 0, 0, 0, None, 30),
                },
            },
        ],
    },
    {
        "name": "Bawarchi Restaurant",
        "city": "Hyderabad",
        "area": "RTC X Roads",
        "cuisine": "Hyderabadi, North Indian",
        "rating": 4.2,
        "items": [
            {
                "name": "Chicken Biryani (Full)",
                "category": "Biryani",
                "is_veg": False,
                "description": "Signature spicy Hyderabadi chicken biryani, generous portion.",
                "prices": {
                    "zomato": (280, 20, 32, 10, 30, "ZOM30", 35),
                    "swiggy": (275, 18, 28, 10, 40, "BINGE40", 31),
                    "ondc": (250, 15, 25, 0, 20, None, 40),
                    "direct": (240, 10, 0, 0, 0, None, 38),
                },
            },
            {
                "name": "Mutton Dum Biryani",
                "category": "Biryani",
                "is_veg": False,
                "description": "Tender marinated mutton slow-cooked with aromatic spices.",
                "prices": {
                    "zomato": (410, 25, 39, 10, 60, "FEAST60", 38),
                    "swiggy": (395, 25, 35, 10, 45, "MEAT45", 34),
                    "ondc": (365, 20, 29, 0, 30, "ONDC30", 42),
                },
            },
        ],
    },
    {
        "name": "Meghana Foods",
        "city": "Bengaluru",
        "area": "Koramangala",
        "cuisine": "Andhra, Biryani",
        "rating": 4.6,
        "items": [
            {
                "name": "Chicken Boneless Biryani",
                "category": "Biryani",
                "is_veg": False,
                "description": "Popular Andhra-style fiery boneless chicken biryani.",
                "prices": {
                    "zomato": (360, 25, 42, 10, 50, "MEGH50", 29),
                    "swiggy": (355, 25, 36, 10, 60, "SWIG60", 26),
                    "ondc": (325, 20, 28, 0, 25, "ONDC25", 36),
                },
            },
            {
                "name": "Paneer 65 Starter",
                "category": "Starters",
                "is_veg": True,
                "description": "Crispy fried paneer tossed with curry leaves and green chillies.",
                "prices": {
                    "zomato": (265, 15, 35, 10, 30, "STARTER30", 28),
                    "swiggy": (255, 15, 29, 10, 20, None, 25),
                    "direct": (230, 12, 0, 0, 0, None, 32),
                },
            },
        ],
    },
    {
        "name": "Dominos Pizza",
        "city": "Hyderabad",
        "area": "Madhapur",
        "cuisine": "Pizza, Fast Food",
        "rating": 4.1,
        "items": [
            {
                "name": "Margherita Pizza (Medium)",
                "category": "Pizza",
                "is_veg": True,
                "description": "Classic hand-tossed pizza with rich mozzarella cheese.",
                "prices": {
                    "zomato": (269, 15, 39, 10, 40, "PIZZA40", 30),
                    "swiggy": (269, 15, 35, 10, 50, "CHEESE50", 28),
                    "direct": (239, 0, 0, 0, 40, "DOM40", 25),
                },
            },
            {
                "name": "Farmhouse Pizza (Medium)",
                "category": "Pizza",
                "is_veg": True,
                "description": "Loaded with crisp capsicum, succulent mushrooms, and fresh tomatoes.",
                "prices": {
                    "zomato": (459, 20, 39, 10, 75, "YUM75", 32),
                    "swiggy": (459, 20, 32, 10, 60, "SWIG60", 29),
                    "direct": (419, 0, 0, 0, 80, "DOM80", 26),
                },
            },
        ],
    },
]


def seed_database(db: Session) -> None:
    """Idempotent seed: inserts demo records only if the platforms table is empty."""
    if db.query(Platform).first() is not None:
        return

    rng = random.Random(42)
    platforms_by_slug: dict[str, Platform] = {}

    for p_data in PLATFORMS_DATA:
        platform = Platform(**p_data)
        db.add(platform)
        db.flush()
        platforms_by_slug[platform.slug] = platform

    now = datetime.now(timezone.utc)

    for r_data in RESTAURANTS_DATA:
        restaurant = Restaurant(
            name=r_data["name"],
            city=r_data["city"],
            area=r_data["area"],
            cuisine=r_data["cuisine"],
            rating=r_data["rating"],
        )
        db.add(restaurant)
        db.flush()

        for item_data in r_data["items"]:
            menu_item = MenuItem(
                restaurant_id=restaurant.id,
                name=item_data["name"],
                category=item_data["category"],
                is_veg=item_data["is_veg"],
                description=item_data["description"],
            )
            db.add(menu_item)
            db.flush()

            for slug, price_tuple in item_data["prices"].items():
                base, pack, delivery, plat_fee, discount, coupon, eta = price_tuple
                platform = platforms_by_slug[slug]

                pp = PlatformPrice(
                    menu_item_id=menu_item.id,
                    platform_id=platform.id,
                    base_price=float(base),
                    packaging_fee=float(pack),
                    delivery_fee=float(delivery),
                    platform_fee=float(plat_fee),
                    discount_amount=float(discount),
                    coupon_code=coupon,
                    eta_minutes=eta,
                    source="seed",
                    deep_link=platform.base_url,
                    updated_at=now,
                )
                db.add(pp)

                _, current_total = calculate_total_price(
                    base_price=float(base),
                    packaging_fee=float(pack),
                    delivery_fee=float(delivery),
                    platform_fee=float(plat_fee),
                    discount_amount=float(discount),
                )

                # Generate 14 days of realistic historical prices
                for days_ago in range(13, -1, -1):
                    jitter = rng.uniform(-15.0, 20.0) if days_ago > 0 else 0.0
                    hist_total = round(max(current_total + jitter, 50.0), 2)
                    db.add(
                        PriceHistory(
                            menu_item_id=menu_item.id,
                            platform_id=platform.id,
                            total_price=hist_total,
                            recorded_at=now - timedelta(days=days_ago),
                        )
                    )

    db.commit()
