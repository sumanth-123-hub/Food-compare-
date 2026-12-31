# FoodCompare — Multi-Platform Food Price Comparison App

A full-stack portfolio project that compares true final payable food prices across **Zomato**, **Swiggy**, **ONDC (Magicpin)**, and **Direct Restaurant** ordering—factoring in packaging charges, delivery fees, platform fees, GST estimates, and coupon discounts.

## Architecture

```mermaid
flowchart LR
    U[User / Next.js UI] -->|REST API| F[FastAPI Backend]
    F --> C[Price Comparison Engine]
    F --> D[(SQLite Local / Supabase PostgreSQL)]
    C -->|Ranked Totals & Savings| U
    U -->|Crowdsourced Price Updates| F
```

## Tech Stack (100% Free)
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend:** Python, FastAPI, SQLAlchemy 2.0, Pydantic v2, Uvicorn
- **Database:** SQLite (zero-setup local dev) → swap `DATABASE_URL` to **Supabase (PostgreSQL)** for free production hosting
- **Testing:** Pytest + FastAPI TestClient
- **Deployment:** Vercel (frontend free tier) + Render/Railway/Fly.io (backend free tier)

## Project Structure

```text
food-price-compare/
├── backend/
│   ├── app/
│   │   ├── config.py        # Environment-driven configuration
│   │   ├── database.py      # SQLAlchemy engine & session management
│   │   ├── models.py        # Restaurant, Platform, MenuItem, PlatformPrice, PriceHistory
│   │   ├── schemas.py       # Pydantic v2 request/response contracts
│   │   ├── comparison.py    # True payable total + GST + savings calculator
│   │   ├── seed.py          # Idempotent realistic seed dataset (Hyderabad & Bengaluru)
│   │   └── main.py          # FastAPI routes, CORS, lifespan seeding
│   ├── tests/
│   │   └── test_api.py      # Unit & integration tests (in-memory SQLite)
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/             # Next.js App Router (layout, globals, home search page)
│   │   ├── components/      # ComparisonCard, PriceHistoryModal, UpdatePriceModal
│   │   └── lib/             # TypeScript API types & REST client helpers
│   ├── .env.local.example
│   └── package.json
└── README.md
```

## Quick Start (Windows PowerShell)

### 1. Start the Backend (Terminal 1)
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```
Interactive API Docs (Swagger UI): `http://127.0.0.1:8000/docs`

Run backend tests:
```powershell
.\.venv\Scripts\python.exe -m pytest -v
```

### 2. Start the Frontend (Terminal 2)
```powershell
cd frontend
npm install
npm run dev
```
Open **`http://localhost:3000`** in your browser.

## Key API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/health` | Health check with restaurant/item counts |
| `GET` | `/api/platforms` | List supported platforms |
| `GET` | `/api/cities` | List available cities |
| `GET` | `/api/restaurants?city=Hyderabad` | Browse restaurants with menu item counts |
| `GET` | `/api/search?q=biryani&city=Hyderabad&veg_only=false&sort_by=savings` | Search & compare true payable prices across platforms |
| `GET` | `/api/items/{id}/compare` | Detailed side-by-side fee breakdown for one item |
| `GET` | `/api/items/{id}/history?days=14` | Historical price trend points for charting |
| `POST` | `/api/items/{id}/prices` | Crowdsourced price/coupon update + live history logging |
