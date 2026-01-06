import React, { useState, useEffect } from 'react';
import './App.css';

interface Alert {
  wallet: string;
  market_id: string;
  signal_score: number;
  trades_in_window: number;
  timestamp: string;
  reason: string;
}

interface Market {
  id: string;
  question: string;
  outcomes: string[];
  volume_24h: number;
  last_updated: string;
}

interface BotConfig {
  trading_mode: string;
  max_stake_per_market: number;
  daily_loss_limit: number;
}

const API_BASE = 'http://localhost:8000/api';

function App() {
  const [activeTab, setActiveTab] = useState<'alerts' | 'markets' | 'bots'>('alerts');
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [botConfig, setBotConfig] = useState<BotConfig | null>(null);
  const [botStatus, setBotStatus] = useState<'stopped' | 'running'>('stopped');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch alerts
  const fetchAlerts = async () => {
    try {
      const res = await fetch(`${API_BASE}/alerts`);
      if (res.ok) {
        const data = await res.json();
        setAlerts(data.alerts || []);
      }
    } catch (err) {
      console.error('Failed to fetch alerts:', err);
    }
  };

  // Fetch markets
  const fetchMarkets = async () => {
    try {
      const res = await fetch(`${API_BASE}/markets`);
      if (res.ok) {
        const data = await res.json();
        setMarkets(data.markets || []);
      }
    } catch (err) {
      console.error('Failed to fetch markets:', err);
    }
  };

  // Fetch bot config
  const fetchBotConfig = async () => {
    try {
      const res = await fetch(`${API_BASE}/bots/config`);
      if (res.ok) {
        const data = await res.json();
        setBotConfig(data);
      }
    } catch (err) {
      console.error('Failed to fetch bot config:', err);
    }
  };

  // Start bot
  const startBot = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/bots/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bot_id: 'default' }),
      });
      if (res.ok) {
        setBotStatus('running');
        setError(null);
      }
    } catch (err) {
      setError(`Failed to start bot: ${err}`);
    } finally {
      setLoading(false);
    }
  };

  // Stop bot
  const stopBot = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/bots/stop`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bot_id: 'default' }),
      });
      if (res.ok) {
        setBotStatus('stopped');
        setError(null);
      }
    } catch (err) {
      setError(`Failed to stop bot: ${err}`);
    } finally {
      setLoading(false);
    }
  };

  // Poll data
  useEffect(() => {
    fetchAlerts();
    fetchMarkets();
    fetchBotConfig();

    const interval = setInterval(() => {
      if (activeTab === 'alerts') fetchAlerts();
      if (activeTab === 'markets') fetchMarkets();
    }, 5000); // Refresh every 5s

    return () => clearInterval(interval);
  }, [activeTab]);

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="header-content">
          <h1>⚡ Polymarket Auto-Trader</h1>
          <div className="status-indicator">
            <span className={`status-dot ${botStatus}`}></span>
            <span className="status-text">Bot: {botStatus.toUpperCase()}</span>
          </div>
        </div>
      </header>

      {/* Error Banner */}
      {error && <div className="error-banner">{error}</div>}

      {/* Tab Navigation */}
      <nav className="tab-nav">
        <button
          className={`tab-btn ${activeTab === 'alerts' ? 'active' : ''}`}
          onClick={() => setActiveTab('alerts')}
        >
          🚨 Real-Time Alerts ({alerts.length})
        </button>
        <button
          className={`tab-btn ${activeTab === 'markets' ? 'active' : ''}`}
          onClick={() => setActiveTab('markets')}
        >
          📊 Markets ({markets.length})
        </button>
        <button
          className={`tab-btn ${activeTab === 'bots' ? 'active' : ''}`}
          onClick={() => setActiveTab('bots')}
        >
          🤖 Bot Control
        </button>
      </nav>

      {/* Content Panels */}
      <main className="content">
        {/* Alerts Tab */}
        {activeTab === 'alerts' && (
          <div className="panel">
            <h2>Real-Time Alerts Feed</h2>
            {alerts.length === 0 ? (
              <p className="empty-state">No alerts detected. Waiting for suspicious activity...</p>
            ) : (
              <div className="alerts-table">
                <div className="table-header">
                  <div>Wallet</div>
                  <div>Score</div>
                  <div>Trades</div>
                  <div>Market</div>
                  <div>Reason</div>
                  <div>Time</div>
                </div>
                {alerts.map((alert, idx) => (
                  <div key={idx} className="table-row">
                    <div className="wallet">{alert.wallet.slice(0, 10)}...</div>
                    <div className={`score score-${Math.round(alert.signal_score / 25)}`}>
                      {alert.signal_score.toFixed(1)}
                    </div>
                    <div>{alert.trades_in_window}</div>
                    <div className="market">{alert.market_id.slice(0, 8)}</div>
                    <div className="reason">{alert.reason}</div>
                    <div className="time">{new Date(alert.timestamp).toLocaleTimeString()}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Markets Tab */}
        {activeTab === 'markets' && (
          <div className="panel">
            <h2>Live Markets</h2>
            {markets.length === 0 ? (
              <p className="empty-state">Loading markets...</p>
            ) : (
              <div className="markets-grid">
                {markets.slice(0, 10).map((market) => (
                  <div key={market.id} className="market-card">
                    <h3>{market.question.slice(0, 50)}...</h3>
                    <p className="volume">24h Vol: ${market.volume_24h.toFixed(0)}</p>
                    <div className="outcomes">
                      {market.outcomes.map((outcome, idx) => (
                        <span key={idx} className="outcome-tag">
                          {outcome}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Bots Tab */}
        {activeTab === 'bots' && (
          <div className="panel">
            <h2>Bot Control Panel</h2>
            <div className="bot-control">
              <div className="control-section">
                <h3>Status</h3>
                <p className={`bot-status ${botStatus}`}>Bot is {botStatus.toUpperCase()}</p>
              </div>

              <div className="control-section">
                <h3>Configuration</h3>
                {botConfig && (
                  <div className="config-display">
                    <p><strong>Mode:</strong> {botConfig.trading_mode}</p>
                    <p><strong>Max Stake/Market:</strong> ${botConfig.max_stake_per_market}</p>
                    <p><strong>Daily Loss Limit:</strong> ${botConfig.daily_loss_limit}</p>
                  </div>
                )}
              </div>

              <div className="control-section">
                <h3>Actions</h3>
                <div className="button-group">
                  <button
                    className="btn btn-start"
                    onClick={startBot}
                    disabled={botStatus === 'running' || loading}
                  >
                    {loading ? 'Processing...' : '▶ Start Bot'}
                  </button>
                  <button
                    className="btn btn-stop"
                    onClick={stopBot}
                    disabled={botStatus === 'stopped' || loading}
                  >
                    {loading ? 'Processing...' : '⏹ Stop Bot'}
                  </button>
                </div>
              </div>

              <div className="warning-box">
                <p>⚠️ <strong>WARNING:</strong> This bot operates in PAPER mode by default. Always verify configuration before enabling live trading.</p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
