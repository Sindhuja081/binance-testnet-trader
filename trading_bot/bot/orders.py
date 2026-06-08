from .client import BinanceClient
from .logging_config import setup_logger

logger = setup_logger("orders")


def _normalize_order_response(order: dict) -> dict:
    return {
        "orderId": order.get("orderId"),
        "symbol": order.get("symbol"),
        "side": order.get("side"),
        "type": order.get("type"),
        "status": order.get("status"),
        "executedQty": order.get("executedQty"),
        "avgPrice": order.get("avgPrice"),
        "raw": order,
    }


def place_market_order(client: BinanceClient, symbol: str, side: str, quantity: float) -> dict:
    logger.info("Placing MARKET order | symbol=%s side=%s qty=%s", symbol, side, quantity)
    order = client.post(
        "/fapi/v1/order",
        params={
            "symbol": symbol,
            "side": side,
            "type": "MARKET",
            "quantity": str(quantity),
        },
    )
    normalized = _normalize_order_response(order)
    logger.info(
        "Order placed successfully | orderId=%s status=%s executedQty=%s avgPrice=%s",
        normalized.get("orderId"),
        normalized.get("status"),
        normalized.get("executedQty"),
        normalized.get("avgPrice"),
    )
    return normalized


def place_limit_order(client: BinanceClient, symbol: str, side: str, quantity: float, price: float) -> dict:
    logger.info(
        "Placing LIMIT order | symbol=%s side=%s qty=%s price=%s",
        symbol,
        side,
        quantity,
        price,
    )
    order = client.post(
        "/fapi/v1/order",
        params={
            "symbol": symbol,
            "side": side,
            "type": "LIMIT",
            "quantity": str(quantity),
            "price": str(price),
            "timeInForce": "GTC",
        },
    )
    normalized = _normalize_order_response(order)
    logger.info(
        "Order placed successfully | orderId=%s status=%s executedQty=%s avgPrice=%s",
        normalized.get("orderId"),
        normalized.get("status"),
        normalized.get("executedQty"),
        normalized.get("avgPrice"),
    )
    return normalized
