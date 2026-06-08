from typing import Optional


def validate_order_input(
    symbol: str,
    side: str,
    order_type: str,
    quantity: float,
    price: Optional[float] = None,
) -> dict:
    if not isinstance(symbol, str) or not symbol.strip():
        raise ValueError("Symbol must be a non-empty string.")

    cleaned_symbol = symbol.strip().upper()

    if not isinstance(side, str) or not side.strip():
        raise ValueError("Side must be provided as BUY or SELL.")

    cleaned_side = side.strip().upper()
    if cleaned_side not in {"BUY", "SELL"}:
        raise ValueError('Side must be exactly BUY or SELL.')

    if not isinstance(order_type, str) or not order_type.strip():
        raise ValueError("Order type must be provided as MARKET or LIMIT.")

    cleaned_order_type = order_type.strip().upper()
    if cleaned_order_type not in {"MARKET", "LIMIT"}:
        raise ValueError('Order type must be exactly MARKET or LIMIT.')

    try:
        quantity_value = float(quantity)
    except (TypeError, ValueError):
        raise ValueError("Quantity must be a number.")

    if quantity_value <= 0:
        raise ValueError("Quantity must be a positive number greater than 0.")

    cleaned_price = None
    if cleaned_order_type == "LIMIT":
        if price is None:
            raise ValueError("Price is required for LIMIT orders.")
        try:
            cleaned_price_value = float(price)
        except (TypeError, ValueError):
            raise ValueError("Price must be a number.")
        if cleaned_price_value <= 0:
            raise ValueError("Price must be a positive number greater than 0.")
        cleaned_price = cleaned_price_value
    else:
        cleaned_price = None

    return {
        "symbol": cleaned_symbol,
        "side": cleaned_side,
        "order_type": cleaned_order_type,
        "quantity": quantity_value,
        "price": cleaned_price,
    }
