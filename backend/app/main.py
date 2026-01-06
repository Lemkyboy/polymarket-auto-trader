from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from services.polymarket import PolymarketService, Market, Trade, Alert
import logging
from typing import List

logger = logging.getLogger(__name__)
polymarket_service: PolymarketService = None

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
