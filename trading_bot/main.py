from typing import Optional

import requests
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from bot.client import BinanceAPIError, BinanceClient, NetworkError
from bot.orders import place_limit_order, place_market_order
from bot.validators import validate_order_input

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class OrderRequest(BaseModel):
    symbol: str
    side: str
    order_type: str
    quantity: float
    price: Optional[float] = None
    api_key: str
    api_secret: str


@app.get("/api/test-connection")
def test_connection(api_key: str = Query(...), api_secret: str = Query(...)):
    client = BinanceClient(api_key=api_key, api_secret=api_secret)
    try:
        account_info = client.test_connection()
        return {
            "success": True,
            "message": "Connected to Binance Testnet successfully",
            "data": account_info,
        }
    except BinanceAPIError as error:
        raise HTTPException(status_code=400, detail={"success": False, "message": error.message})
    except NetworkError:
        raise HTTPException(
            status_code=503,
            detail={"success": False, "message": "Network error — check your connection"},
        )


@app.post("/api/place-order")
def place_order(request: OrderRequest):
    try:
        validated = validate_order_input(
            request.symbol,
            request.side,
            request.order_type,
            request.quantity,
            request.price,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail={"success": False, "message": str(exc)})

    client = BinanceClient(api_key=request.api_key, api_secret=request.api_secret)

    try:
        if validated["order_type"] == "MARKET":
            order_result = place_market_order(
                client,
                validated["symbol"],
                validated["side"],
                validated["quantity"],
            )
        else:
            order_result = place_limit_order(
                client,
                validated["symbol"],
                validated["side"],
                validated["quantity"],
                validated["price"],
            )
        return {"success": True, **order_result}
    except BinanceAPIError as error:
        raise HTTPException(status_code=400, detail={"success": False, "message": error.message})
    except NetworkError:
        raise HTTPException(status_code=503, detail={"success": False, "message": "Network error"})


@app.get("/api/prices")
def prices():
    try:
        response = requests.get("https://testnet.binancefuture.com/fapi/v1/ticker/price", timeout=10)
        response.raise_for_status()
        data = response.json()
    except requests.exceptions.RequestException:
        raise HTTPException(status_code=503, detail={"success": False, "message": "Network error"})

    symbols = {"BTCUSDT", "ETHUSDT", "BNBUSDT"}
    prices = {item["symbol"]: item["price"] for item in data if item.get("symbol") in symbols}
    return {"prices": prices}
