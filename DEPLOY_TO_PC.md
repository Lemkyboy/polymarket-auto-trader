# 🚀 Deploy Polymarket Auto-Trader to Your PC

## Prerequisites
- Anaconda or Miniconda installed
- Git installed (or GitHub Desktop)
- Windows PC

## Quick Start Commands for Anaconda Prompt

### Step 1: Clone Repository
```bash
cd %USERPROFILE%\Documents
git clone https://github.com/Lemkyboy/polymarket-auto-trader.git
cd polymarket-auto-trader
```

### Step 2: Create Conda Environment
```bash
conda create -n polymarket python=3.11 -y
conda activate polymarket
```

### Step 3: Install Dependencies
```bash
cd backend
pip install fastapi uvicorn httpx python-dotenv
cd ..
```

### Step 4: Create Configuration
```bash
cd backend
echo POLYMARKET_API_KEY=your_api_key_here > .env
echo POLYMARKET_BASE_URL=https://clob.polymarket.com >> .env
echo TRADING_MODE=paper >> .env
cd ..
```

### Step 5: Fix Import Issue
```bash
cd backend\services
type nul > __init__.py
cd ..\..
```

### Step 6: Start Server
```bash
cd backend
python app/main.py
```

Server runs at: http://localhost:8000

## Automated Start (Use start_polymarket.bat)

Just double-click `start_polymarket.bat` in the project root!

