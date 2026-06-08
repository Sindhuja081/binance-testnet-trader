import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";

import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { useOrderHistory } from "@/lib/order-history";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "Order History — FuturesBot Testnet" },
      {
        name: "description",
        content: "Review the simulated futures orders placed during this session.",
      },
      { property: "og:title", content: "Order History — FuturesBot Testnet" },
      {
        property: "og:description",
        content: "Session log of testnet futures orders.",
      },
    ],
  }),
  component: HistoryPage,
});

function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function HistoryPage() {
  const { orders, clearOrders } = useOrderHistory();

  return (
    <AppLayout>
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Order History</h1>
            <p className="text-sm text-muted-foreground">
              {orders.length} order{orders.length === 1 ? "" : "s"} this session
            </p>
          </div>
          <Button
            onClick={clearOrders}
            variant="outline"
            disabled={orders.length === 0}
            type="button"
          >
            <Trash2 className="size-4" /> Clear History
          </Button>
        </div>

        {orders.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-card py-16 text-center">
            <p className="text-sm text-muted-foreground">No orders placed yet.</p>
            <Link
              to="/"
              className="mt-3 inline-block text-sm font-medium text-primary hover:underline"
            >
              Place your first order →
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Time</th>
                  <th className="px-4 py-3 font-medium">Symbol</th>
                  <th className="px-4 py-3 font-medium">Side</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 text-right font-medium">Qty</th>
                  <th className="px-4 py-3 text-right font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Order ID</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr
                    key={o.id}
                    className={cn(
                      "border-b border-border/60 last:border-0",
                      o.side === "BUY" ? "bg-buy/5" : "bg-sell/5",
                    )}
                  >
                    <td className="tabular px-4 py-3 text-muted-foreground">
                      {formatTime(o.time)}
                    </td>
                    <td className="px-4 py-3 font-medium">{o.symbol}</td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "font-semibold",
                          o.side === "BUY" ? "text-buy" : "text-sell",
                        )}
                      >
                        {o.side}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{o.type}</td>
                    <td className="tabular px-4 py-3 text-right">{o.quantity}</td>
                    <td className="tabular px-4 py-3 text-right">
                      {o.price != null ? o.price : "—"}
                    </td>
                    <td className="px-4 py-3">{o.status}</td>
                    <td className="tabular px-4 py-3 text-muted-foreground">{o.orderId}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
