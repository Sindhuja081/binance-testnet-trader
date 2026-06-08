export type OrderSide = "BUY" | "SELL";
export type OrderType = "MARKET" | "LIMIT";

export interface PlaceOrderPayload {
  symbol: string;
  side: OrderSide;
  type: OrderType;
  quantity: number;
  price?: number;
}

export interface OrderResult {
  orderId: string | number;
  status: string;
  executedQty?: string | number;
  avgPrice?: string | number;
  [key: string]: unknown;
}

export interface OrderRecord {
  id: string;
  time: number;
  symbol: string;
  side: OrderSide;
  type: OrderType;
  quantity: number;
  price?: number;
  status: string;
  orderId: string | number;
}

export const SYMBOLS = ["BTCUSDT", "ETHUSDT", "BNBUSDT"] as const;
