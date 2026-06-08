import { Link, useRouterState } from "@tanstack/react-router";
import { Activity, History, Settings, TrendingUp } from "lucide-react";
import { usePrices } from "@/lib/use-prices";
import { cn } from "@/lib/utils";

const TICKER_SYMBOLS = ["BTCUSDT", "ETHUSDT"];

function formatPrice(p?: string) {
  if (!p) return "—";
  const n = Number(p);
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function TickerItem({
  label,
  price,
  prev,
}: {
  label: string;
  price?: string;
  prev?: string;
}) {
  const up = price && prev ? Number(price) >= Number(prev) : true;
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <span className={cn("tabular text-sm font-semibold", up ? "text-buy" : "text-sell")}>
        ${formatPrice(price)}
      </span>
    </div>
  );
}

const navItems = [
  { to: "/", label: "Trade", icon: TrendingUp },
  { to: "/history", label: "History", icon: History },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

export function TopBar() {
  const { prices, prev, error } = usePrices(TICKER_SYMBOLS, 10_000);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-sidebar/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        <Link to="/" className="flex items-center gap-2 font-semibold">
          <Activity className="size-5 text-primary" />
          <span className="hidden sm:inline">FuturesBot</span>
        </Link>

        <div className="flex items-center gap-4 rounded-md border border-border bg-card px-3 py-1.5">
          <TickerItem label="BTC" price={prices.BTCUSDT} prev={prev.BTCUSDT} />
          <span className="h-4 w-px bg-border" />
          <TickerItem label="ETH" price={prices.ETHUSDT} prev={prev.ETHUSDT} />
          {error && <span className="text-xs text-sell">offline</span>}
        </div>

        <nav className="ml-auto flex items-center gap-1">
          {navItems.map((item) => {
            const active = pathname === item.to;
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-accent text-foreground"
                    : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                )}
              >
                <Icon className="size-4" />
                <span className="hidden sm:inline">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
