#!/bin/bash
set -e

echo "========================================"
echo "Polymarket Auto-Trader Bootstrap"
echo "========================================"

# Create directory structure
echo "Creating directory structure..."
mkdir -p backend/app backend/services backend/models backend/migrations frontend/src/components frontend/src/pages

# Backend: Create Python files
echo "Scaffolding backend..."

# requirements.txt
cat > backend/requirements.txt << 'REQS'
fastapi==0.104.1
uvicorn[standard]==0.24.0
pydantic==2.5.0
pydantic-settings==2.1.0
sqlalchemy==2.0.23
psycopg2-binary==2.9.9
redis==5.0.1
celery==5.3.4
aiohttp==3.9.1
wsaccel==0.6.1
python-dotenv==1.0.0
pytest==7.4.3
pytest-asyncio==0.21.1
REQS

# .env template
cat > backend/.env.example << 'ENV'
DATABASE_URL=postgresql://polymarket:polymarket@localhost:5432/polymarket_db
REDIS_URL=redis://localhost:6379
POLYMARKET_API_KEY=your_key_here
POLYMARKET_API_SECRET=your_secret_here
TRADING_MODE=paper
ENV

# Main FastAPI app
cat > backend/app/main.py << 'MAIN'
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

app = FastAPI(title="Polymarket Auto-Trader", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
async def health():
    return {"status": "ok", "service": "polymarket-auto-trader"}

@app.get("/api/markets")
async def get_markets():
    return {"markets": [], "count": 0}

@app.get("/api/wallets/{wallet_id}/trades")
async def get_wallet_trades(wallet_id: str):
    return {"wallet": wallet_id, "trades": [], "stats": {}}

@app.get("/api/alerts")
async def get_alerts():
    return {"alerts": [], "count": 0}

@app.post("/api/bots/start")
async def start_bot(bot_id: str):
    return {"bot_id": bot_id, "status": "started"}

@app.post("/api/bots/stop")
async def stop_bot(bot_id: str):
    return {"bot_id": bot_id, "status": "stopped"}

@app.get("/api/bots/config")
async def get_bot_config():
    return {"trading_mode": "paper", "max_stake_per_market": 1000, "daily_loss_limit": 5000}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
MAIN

echo "Creating __init__.py files..."
touch backend/app/__init__.py
touch backend/services/__init__.py
touch backend/models/__init__.py

echo "Bootstrap complete! Now:"
echo "1. cd backend"
echo "2. pip install -r requirements.txt"
echo "3. python -m app.main"
echo ""
echo "Then navigate to http://localhost:8000/docs to see the API docs"

