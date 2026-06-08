import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import type { OrderRecord } from "./trading-types";

interface OrderHistoryContextValue {
  orders: OrderRecord[];
  addOrder: (order: OrderRecord) => void;
  clearOrders: () => void;
}

const OrderHistoryContext = createContext<OrderHistoryContextValue | null>(null);

export function OrderHistoryProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<OrderRecord[]>([]);

  const addOrder = useCallback((order: OrderRecord) => {
    setOrders((prev) => [order, ...prev]);
  }, []);

  const clearOrders = useCallback(() => setOrders([]), []);

  return (
    <OrderHistoryContext.Provider value={{ orders, addOrder, clearOrders }}>
      {children}
    </OrderHistoryContext.Provider>
  );
}

export function useOrderHistory() {
  const ctx = useContext(OrderHistoryContext);
  if (!ctx) throw new Error("useOrderHistory must be used within OrderHistoryProvider");
  return ctx;
}
