@echo off
echo ========================================
echo   Polymarket Auto-Trader Startup
echo ========================================
echo.

REM Get script directory
cd /d "%~dp0"

echo [1/4] Activating conda environment...
call conda activate polymarket
if errorlevel 1 (
    echo ERROR: Could not activate conda environment
    echo Please run setup first: conda create -n polymarket python=3.11
    pause
    exit /b 1
)

echo [2/4] Checking dependencies...
cd backend
pip show fastapi >nul 2>&1
if errorlevel 1 (
    echo Installing dependencies...
    pip install fastapi uvicorn httpx python-dotenv
)

echo [3/4] Checking configuration...
if not exist ".env" (
    echo Creating default .env file...
    echo POLYMARKET_API_KEY=your_api_key_here > .env
    echo POLYMARKET_BASE_URL=https://clob.polymarket.com >> .env
    echo TRADING_MODE=paper >> .env
    echo MAX_STAKE_PER_MARKET=1000 >> .env
    echo DAILY_LOSS_LIMIT=5000 >> .env
)

echo [4/4] Starting backend server...
echo.
echo Server will start on http://localhost:8000
echo Press CTRL+C to stop the server
echo.
python app/main.py

if errorlevel 1 (
    echo.
    echo ERROR: Server failed to start
    pause
)
