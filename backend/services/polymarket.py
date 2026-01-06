"""Polymarket API service for fetching markets, trades, and detecting insider signals."""

import httpx
import asyncio
import logging
from typing import List, Dict, Optional
from datetime import datetime, timedelta
from statistics import mean, stdev
from dataclasses import dataclass

logger = logging.getLogger(__name__)

# Data models
@dataclass
class Market:
    id: str
    question: str
    outcomes: List[str]
    volume_24h: float
    last_updated: datetime

@dataclass
class Trade:
    id: str
    market_id: str
    wallet: str
    outcome: str
    size: float
    price: float
    timestamp: datetime

@dataclass
class Alert:
    wallet: str
    market_id: str
    signal_score: float
    trades_in_window: int
    timestamp: datetime
    reason: str

class PolymarketService:
    """Service for interacting with Polymarket CLOB API and detecting signals."""
    
    def __init__(self, base_url: str = "https://clob.polymarket.com"):
        self.base_url = base_url
        self.client = httpx.AsyncClient(base_url=base_url, timeout=30.0)
        self.tracked_wallets: Dict[str, List[Trade]] = {}
        self.trade_history: List[Trade] = []
        
    async def fetch_markets(self, limit: int = 100) -> List[Market]:
        """Fetch live Polymarket markets."""
        try:
            response = await self.client.get(
                "/markets",
                params={"limit": limit}
            )
            response.raise_for_status()
            markets_data = response.json()
            return [self._parse_market(m) for m in markets_data]
        except Exception as e:
            logger.error(f"Error fetching markets: {e}")
            return []
    
    async def fetch_trades(self, market_id: Optional[str] = None) -> List[Trade]:
        """Fetch trades from Polymarket, optionally filtered by market."""
        try:
            params = {}
            if market_id:
                params["market"] = market_id
                
            response = await self.client.get("/trades", params=params)
            response.raise_for_status()
            trades_data = response.json()
            trades = [self._parse_trade(t) for t in trades_data]
            self.trade_history.extend(trades)
            return trades
        except Exception as e:
            logger.error(f"Error fetching trades: {e}")
            return []
    
    async def watch_wallet(self, wallet_address: str):
        """Start tracking a specific wallet."""
        if wallet_address not in self.tracked_wallets:
            self.tracked_wallets[wallet_address] = []
        logger.info(f"Now watching wallet: {wallet_address}")
    
    async def get_wallet_trades(self, wallet_address: str) -> List[Trade]:
        """Get recent trades for a specific wallet."""
        return self.tracked_wallets.get(wallet_address, [])
    
    def detect_anomalies(self, wallet_address: str, window_minutes: int = 60) -> Optional[Alert]:
        """Detect unusual activity for a wallet using z-score analysis."""
        trades = self.tracked_wallets.get(wallet_address, [])
        
        if len(trades) < 3:
            return None
        
        now = datetime.utcnow()
        cutoff = now - timedelta(minutes=window_minutes)
        recent_trades = [t for t in trades if t.timestamp > cutoff]
        
        if not recent_trades:
            return None
        
        # Z-score analysis on trade sizes
        sizes = [t.size for t in trades[-100:]]  # Last 100 trades
        
        if len(sizes) < 3:
            return None
        
        try:
            mean_size = mean(sizes)
            std_size = stdev(sizes)
            
            # Check if recent trades are anomalously large
            recent_mean = mean([t.size for t in recent_trades])
            z_score = (recent_mean - mean_size) / std_size if std_size > 0 else 0
            
            # Flags: large z-score, rapid clustering, or repeated market hits
            is_anomalous = (
                abs(z_score) > 2.0 or  
                len(recent_trades) > 5 or  
                len(set(t.market_id for t in recent_trades)) == 1  
            )
            
            if is_anomalous:
                signal_score = min(abs(z_score) * 25 + len(recent_trades) * 5, 100)
                
                reason = []
                if abs(z_score) > 2.0:
                    reason.append(f"Large trade size (z={z_score:.2f})")
                if len(recent_trades) > 5:
                    reason.append(f"Rapid clustering ({len(recent_trades)} trades in {window_minutes}m)")
                if len(set(t.market_id for t in recent_trades)) == 1:
                    reason.append("Repeated hits on single market")
                
                return Alert(
                    wallet=wallet_address,
                    market_id=recent_trades[0].market_id if recent_trades else "",
                    signal_score=signal_score,
                    trades_in_window=len(recent_trades),
                    timestamp=now,
                    reason="; ".join(reason)
                )
        except Exception as e:
            logger.error(f"Error detecting anomalies: {e}")
        
        return None
    
    def _parse_market(self, data: Dict) -> Market:
        """Parse market data from API response."""
        return Market(
            id=data.get("id", ""),
            question=data.get("question", ""),
            outcomes=data.get("outcomes", []),
            volume_24h=float(data.get("volume24h", 0)),
            last_updated=datetime.utcnow()
        )
    
    def _parse_trade(self, data: Dict) -> Trade:
        """Parse trade data from API response."""
        return Trade(
            id=data.get("id", ""),
            market_id=data.get("market_id", ""),
            wallet=data.get("trader", ""),
            outcome=data.get("outcome", ""),
            size=float(data.get("size", 0)),
            price=float(data.get("price", 0)),
            timestamp=datetime.utcnow()
        )
    
    async def close(self):
        """Close the HTTP client."""
        await self.client.aclose()


async def main():
    """Example usage."""
    service = PolymarketService()
    
    try:
        # Fetch and display markets
        markets = await service.fetch_markets(limit=10)
        logger.info(f"Fetched {len(markets)} markets")
        
        # Fetch trades
        trades = await service.fetch_trades()
        logger.info(f"Fetched {len(trades)} trades")
        
    finally:
        await service.close()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(main())
