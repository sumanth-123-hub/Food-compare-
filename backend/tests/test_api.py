import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.comparison import calculate_total_price
from app.database import Base, get_db
from app.main import app
from app.seed import seed_database


@pytest.fixture
def client():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        future=True,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine, future=True)
    Base.metadata.create_all(bind=test_engine)

    db = TestingSessionLocal()
    seed_database(db)
    db.close()

    def override_get_db():
        session = TestingSessionLocal()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def test_calculate_total_price_with_discount_and_gst():
    gst, total = calculate_total_price(
        base_price=300,
        packaging_fee=20,
        delivery_fee=40,
        platform_fee=10,
        discount_amount=50,
    )
    # Taxable = (300 - 50) + 20 = 270; 5% GST = 13.50
    assert gst == 13.5
    # Total = 300 + 20 + 40 + 10 + 13.50 - 50 = 333.50
    assert total == 333.5


def test_health_and_catalog(client: TestClient):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["restaurants"] >= 4
    assert res.json()["menu_items"] >= 8

    platforms = client.get("/api/platforms").json()
    slugs = {p["slug"] for p in platforms}
    assert {"zomato", "swiggy", "ondc"}.issubset(slugs)


def test_search_and_compare_biryani(client: TestClient):
    res = client.get("/api/search", params={"q": "biryani", "city": "Hyderabad"})
    assert res.status_code == 200
    body = res.json()
    assert body["total_results"] >= 3

    first = body["results"][0]
    totals = [p["total_price"] for p in first["prices"]]
    assert totals == sorted(totals)
    assert first["prices"][0]["is_best_price"] is True
    assert first["max_savings"] >= 0


def test_crowdsourced_price_update_and_history(client: TestClient):
    search = client.get("/api/search", params={"q": "Masala Dosa"}).json()
    item_id = search["results"][0]["item_id"]

    update_res = client.post(
        f"/api/items/{item_id}/prices",
        json={
            "platform_slug": "zomato",
            "base_price": 120,
            "packaging_fee": 10,
            "delivery_fee": 0,
            "platform_fee": 5,
            "discount_amount": 15,
            "coupon_code": "FLASH15",
            "eta_minutes": 20,
        },
    )
    assert update_res.status_code == 200
    updated = update_res.json()
    assert updated["best_platform"] == "Zomato"
    assert updated["prices"][0]["source"] == "crowdsourced"

    hist_res = client.get(f"/api/items/{item_id}/history", params={"days": 7})
    assert hist_res.status_code == 200
    assert len(hist_res.json()["history"]) > 0
