import argparse
import sys

from bot.client import BinanceClient, BinanceAPIError, NetworkError
from bot.logging_config import setup_logger
from bot.orders import place_limit_order, place_market_order
from bot.validators import validate_order_input

logger = setup_logger("cli")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Binance Futures Testnet Trading Bot CLI")
    parser.add_argument("--symbol", required=True, help="Trading pair, e.g. BTCUSDT")
    parser.add_argument("--side", required=True, help="BUY or SELL")
    parser.add_argument("--type", required=True, dest="order_type", help="MARKET or LIMIT")
    parser.add_argument("--quantity", required=True, type=float, help="Quantity to trade")
    parser.add_argument("--price", type=float, default=None, help="Price for LIMIT orders")
    parser.add_argument("--api-key", required=True, dest="api_key", help="Binance testnet API key")
    parser.add_argument("--api-secret", required=True, dest="api_secret", help="Binance testnet API secret")
    return parser.parse_args()


def print_order_summary(args: argparse.Namespace) -> None:
    price_text = f"{args.price}" if args.order_type.upper() == "LIMIT" else "N/A"
    print("=" * 60)
    print("ORDER SUMMARY")
    print("-" * 60)
    print(f"Symbol   : {args.symbol}")
    print(f"Side     : {args.side}")
    print(f"Type     : {args.order_type}")
    print(f"Quantity : {args.quantity}")
    print(f"Price    : {price_text}")
    print("=" * 60)


def print_order_result(result: dict) -> None:
    print("=" * 60)
    print("ORDER RESULT")
    print("-" * 60)
    print(f"Order ID     : {result.get('orderId')}")
    print(f"Status       : {result.get('status')}")
    print(f"Executed Qty : {result.get('executedQty')}")
    print(f"Avg Price    : {result.get('avgPrice')}")
    print("=" * 60)
    print("✅ Order placed successfully!")


def main() -> None:
    args = parse_args()

    try:
        validated = validate_order_input(
            args.symbol,
            args.side,
            args.order_type,
            args.quantity,
            args.price,
        )
    except ValueError as exc:
        print(f"❌ Error: {exc}")
        logger.error("Validation failed: %s", exc)
        sys.exit(1)

    print_order_summary(args)
    logger.info(
        "Submitting order | symbol=%s side=%s type=%s quantity=%s price=%s",
        validated["symbol"],
        validated["side"],
        validated["order_type"],
        validated["quantity"],
        validated.get("price"),
    )

    client = BinanceClient(api_key=args.api_key, api_secret=args.api_secret)

    try:
        if validated["order_type"] == "MARKET":
            result = place_market_order(
                client,
                validated["symbol"],
                validated["side"],
                validated["quantity"],
            )
        else:
            result = place_limit_order(
                client,
                validated["symbol"],
                validated["side"],
                validated["quantity"],
                validated["price"],
            )
        print_order_result(result)
    except BinanceAPIError as exc:
        print(f"❌ Error: {exc.message}")
        logger.error("BinanceAPIError %s | %s", exc.status_code, exc.message)
        sys.exit(1)
    except NetworkError as exc:
        print("❌ Error: Network error")
        logger.error("NetworkError: %s", exc)
        sys.exit(1)


if __name__ == "__main__":
    main()
