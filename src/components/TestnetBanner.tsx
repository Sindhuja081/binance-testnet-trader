import { AlertTriangle } from "lucide-react";

export function TestnetBanner() {
  return (
    <div className="flex items-center justify-center gap-2 bg-warning px-4 py-1.5 text-center text-xs font-semibold text-warning-foreground">
      <AlertTriangle className="size-3.5" />
      You are connected to Binance TESTNET — no real funds at risk
    </div>
  );
}
