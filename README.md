# Binance Futures Testnet Trading Bot

## Prerequisites
1. Register at https://testnet.binancefuture.com
2. Generate API Key and API Secret from dashboard (Settings → API Management)
3. Python 3.8+ installed

---

## Setup

```bash
cd trading_bot
pip install -r requirements.txt
```

---

## How to Run

### Option 1: FastAPI Backend (HTTP API)

Start the server from `trading_bot/` directory:

```bash
python -m uvicorn main:app --reload --port 8000
```

Then test with cURL at `http://127.0.0.1:8000`

**Test connection:**
```bash
curl "http://127.0.0.1:8000/api/test-connection?api_key=YOUR_KEY&api_secret=YOUR_SECRET"
```

**Place order (cURL):**
```bash
curl -X POST http://127.0.0.1:8000/api/place-order \
  -H "Content-Type: application/json" \
  -d '{
    "symbol": "BTCUSDT",
    "side": "BUY",
    "order_type": "MARKET",
    "quantity": 0.01,
    "api_key": "YOUR_KEY",
    "api_secret": "YOUR_SECRET"
  }'
```

**Get prices:**
```bash
curl http://127.0.0.1:8000/api/prices
```

---

### Option 2: CLI (Command-line Interface)

Place order directly from terminal in `trading_bot/` directory:

**Market Buy:**
```bash
python cli.py --symbol BTCUSDT --side BUY --type MARKET --quantity 0.01 --api-key YOUR_KEY --api-secret YOUR_SECRET
```

**Limit Sell:**
```bash
python cli.py --symbol ETHUSDT --side SELL --type LIMIT --quantity 0.1 --price 3000 --api-key YOUR_KEY --api-secret YOUR_SECRET
```

---

## API Endpoints Reference

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/test-connection?api_key=X&api_secret=Y` | Verify connection to Binance Testnet |
| POST | `/api/place-order` | Place MARKET or LIMIT order |
| GET | `/api/prices` | Get prices for BTCUSDT, ETHUSDT, BNBUSDT |

---

## Important Notes

- ⚠️ **Testnet only** — never use real Binance API keys with this app
- LIMIT orders use `timeInForce=GTC` (Good-Till-Cancel) by default
- Quantity precision depends on symbol (Binance exchange rules)
- API keys are NOT stored — passed per-request only
- Logs saved to `trading_bot/logs/trading_bot.log`
