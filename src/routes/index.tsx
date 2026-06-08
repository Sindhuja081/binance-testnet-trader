import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";

import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useOrderHistory } from "@/lib/order-history";
import { fetchSymbolFilters, placeOrder, type SymbolExchangeInfo } from "@/lib/trading-api";
import { SYMBOLS, type OrderResult, type OrderSide, type OrderType } from "@/lib/trading-types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Place Order — FuturesBot Testnet" },
      {
        name: "description",
        content:
          "Place simulated Market and Limit futures orders on the Binance USDT-M Testnet from a clean trading dashboard.",
      },
      { property: "og:title", content: "Place Order — FuturesBot Testnet" },
      {
        property: "og:description",
        content: "Simulated Binance Futures Testnet trading dashboard.",
      },
    ],
  }),
  component: PlaceOrderPage,
});

interface FieldErrors {
  symbol?: string;
  quantity?: string;
  price?: string;
}

function countDecimals(value: string) {
  const [, decimals] = value.split(".");
  return decimals?.length ?? 0;
}

function normalizeValue(value: string, precision: number) {
  const [integerPart, fractionPart = ""] = value.split(".");
  const normalizedInteger = integerPart === "" ? "0" : integerPart;
  const paddedFraction = fractionPart.padEnd(precision, "0").slice(0, precision);
  return BigInt(`${normalizedInteger}${paddedFraction}`);
}

function isMultipleStep(value: string, step: string) {
  const precision = Math.max(countDecimals(value), countDecimals(step));
  return normalizeValue(value, precision) % normalizeValue(step, precision) === BigInt(0);
}

function PlaceOrderPage() {
  const { addOrder } = useOrderHistory();

  const [symbol, setSymbol] = useState<string>("BTCUSDT");
  const [side, setSide] = useState<OrderSide>("BUY");
  const [type, setType] = useState<OrderType>("MARKET");
  const [quantity, setQuantity] = useState("");
  const [price, setPrice] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<OrderResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [symbolInfo, setSymbolInfo] = useState<SymbolExchangeInfo | null>(null);
  const [symbolInfoError, setSymbolInfoError] = useState<string | null>(null);

  const qtyNum = Number(quantity);
  const priceNum = Number(price);

  useEffect(() => {
    let active = true;

    setSymbolInfo(null);
    setSymbolInfoError(null);

    fetchSymbolFilters(symbol)
      .then((info) => {
        if (active) setSymbolInfo(info);
      })
      .catch((err) => {
        if (!active) return;
        setSymbolInfoError(err instanceof Error ? err.message : "Unable to load symbol filters");
      });

    return () => {
      active = false;
    };
  }, [symbol]);

  const errors: FieldErrors = useMemo(() => {
    const e: FieldErrors = {};
    if (!symbol.trim()) e.symbol = "Symbol is required";

    if (!quantity.trim() || Number.isNaN(qtyNum) || qtyNum <= 0) {
      e.quantity = "Quantity must be a number greater than 0";
    } else if (symbolInfo) {
      if (qtyNum < Number(symbolInfo.minQty)) {
        e.quantity = `Minimum quantity is ${symbolInfo.minQty}`;
      } else if (qtyNum > Number(symbolInfo.maxQty)) {
        e.quantity = `Maximum quantity is ${symbolInfo.maxQty}`;
      } else if (!isMultipleStep(quantity, symbolInfo.stepSize)) {
        e.quantity = `Quantity must be a multiple of ${symbolInfo.stepSize}`;
      } else if (countDecimals(quantity) > symbolInfo.quantityPrecision) {
        e.quantity = `Quantity may have at most ${symbolInfo.quantityPrecision} decimal places`;
      }
    }

    if (type === "LIMIT") {
      if (!price.trim() || Number.isNaN(priceNum) || priceNum <= 0) {
        e.price = "Price must be greater than 0 for LIMIT orders";
      } else if (symbolInfo) {
        if (priceNum < Number(symbolInfo.minPrice)) {
          e.price = `Minimum price is ${symbolInfo.minPrice}`;
        } else if (priceNum > Number(symbolInfo.maxPrice)) {
          e.price = `Maximum price is ${symbolInfo.maxPrice}`;
        } else if (!isMultipleStep(price, symbolInfo.tickSize)) {
          e.price = `Price must be a multiple of ${symbolInfo.tickSize}`;
        } else if (countDecimals(price) > symbolInfo.pricePrecision) {
          e.price = `Price may have at most ${symbolInfo.pricePrecision} decimal places`;
        }
      }
    }

    return e;
  }, [symbol, quantity, qtyNum, type, price, priceNum, symbolInfo]);

  const isValid = Object.keys(errors).length === 0;

  const previewText = `You are placing a ${type} ${side} order for ${
    quantity || "—"
  } ${symbol}${type === "LIMIT" ? ` at price ${price || "—"}` : ""}`;

  async function submitOrder() {
    setSubmitting(true);
    setErrorMsg(null);
    setResult(null);

    try {
      const res = await placeOrder({
        symbol,
        side,
        type,
        quantity: qtyNum,
        ...(type === "LIMIT" ? { price: priceNum } : {}),
      });
      setResult(res);
      addOrder({
        id: crypto.randomUUID(),
        time: Date.now(),
        symbol,
        side,
        type,
        quantity: qtyNum,
        price: type === "LIMIT" ? priceNum : undefined,
        status: String(res.status ?? "UNKNOWN"),
        orderId: res.orderId ?? "—",
      });
      toast.success(`Order placed — ${res.status ?? "submitted"}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to place order";
      setErrorMsg(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid || submitting) return;
    setConfirmOpen(true);
  }

  async function handleConfirm() {
    setConfirmOpen(false);
    await submitOrder();
  }

  return (
    <AppLayout>
      <div className="mx-auto max-w-xl">
        <h1 className="mb-1 text-2xl font-bold">Place Order</h1>
        <p className="mb-6 text-sm text-muted-foreground">
          Submit simulated USDT-M futures orders to the testnet.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5 rounded-lg border border-border bg-card p-5">
          {/* Symbol */}
          <div className="space-y-2">
            <Label htmlFor="symbol">Symbol</Label>
            <Select value={symbol} onValueChange={setSymbol}>
              <SelectTrigger id="symbol">
                <SelectValue placeholder="Select symbol" />
              </SelectTrigger>
              <SelectContent>
                {SYMBOLS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.symbol && <p className="text-xs text-sell">{errors.symbol}</p>}
          </div>

          {/* Side */}
          <div className="space-y-2">
            <Label>Side</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSide("BUY")}
                className={cn(
                  "rounded-md border py-2 text-sm font-semibold transition-colors",
                  side === "BUY"
                    ? "border-buy bg-buy text-buy-foreground"
                    : "border-border bg-secondary text-muted-foreground hover:text-foreground",
                )}
              >
                BUY / LONG
              </button>
              <button
                type="button"
                onClick={() => setSide("SELL")}
                className={cn(
                  "rounded-md border py-2 text-sm font-semibold transition-colors",
                  side === "SELL"
                    ? "border-sell bg-sell text-sell-foreground"
                    : "border-border bg-secondary text-muted-foreground hover:text-foreground",
                )}
              >
                SELL / SHORT
              </button>
            </div>
          </div>

          {/* Order Type */}
          <div className="space-y-2">
            <Label>Order Type</Label>
            <div className="grid grid-cols-2 gap-2">
              {(["MARKET", "LIMIT"] as OrderType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={cn(
                    "rounded-md border py-2 text-sm font-semibold transition-colors",
                    type === t
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-secondary text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity */}
          <div className="space-y-2">
            <Label htmlFor="quantity">Quantity</Label>
            <Input
              id="quantity"
              type="number"
              step={symbolInfo?.stepSize ?? "any"}
              min={symbolInfo?.minQty}
              inputMode="decimal"
              placeholder="e.g. 0.01"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="tabular"
            />
            {errors.quantity && <p className="text-xs text-sell">{errors.quantity}</p>}
          </div>

          {/* Price (LIMIT only) */}
          {type === "LIMIT" && (
            <div className="space-y-2">
              <Label htmlFor="price">Price (USDT)</Label>
              <Input
                id="price"
                type="number"
                step={symbolInfo?.tickSize ?? "any"}
                min={symbolInfo?.minPrice}
                inputMode="decimal"
                placeholder="e.g. 65000"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="tabular"
              />
              {errors.price && <p className="text-xs text-sell">{errors.price}</p>}
            </div>
          )}

          {/* Preview */}
          <div className="rounded-md border border-border bg-secondary/50 p-3 text-sm">
            <span className="text-muted-foreground">Preview: </span>
            <span className="font-medium">{previewText}</span>
          </div>

          {symbolInfo && (
            <div className="rounded-md border border-border/70 bg-secondary/60 p-3 text-xs text-muted-foreground">
              <p>Quantity step: {symbolInfo.stepSize} (min {symbolInfo.minQty}, max {symbolInfo.maxQty})</p>
              <p>Price tick: {symbolInfo.tickSize} (min {symbolInfo.minPrice}, max {symbolInfo.maxPrice})</p>
            </div>
          )}

          {symbolInfoError && (
            <div className="rounded-md border border-sell/40 bg-sell/10 p-3 text-xs text-sell">
              Unable to load symbol filters: {symbolInfoError}
            </div>
          )}

          <Button
            type="submit"
            disabled={!isValid || submitting}
            className={cn(
              "w-full font-semibold",
              side === "BUY"
                ? "bg-buy text-buy-foreground hover:bg-buy/90"
                : "bg-sell text-sell-foreground hover:bg-sell/90",
            )}
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Placing…
              </>
            ) : (
              `Place ${side} Order`
            )}
          </Button>
        </form>

        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirm Order</AlertDialogTitle>
              <AlertDialogDescription>
                Please confirm the order details before submitting. This action cannot be submitted without explicit confirmation.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-2 py-4 text-sm">
              <div className="rounded-md border border-border bg-secondary/50 p-3">
                <p className="font-semibold">{side} {type} {symbol}</p>
                <p>Quantity: {quantity || "—"}</p>
                {type === "LIMIT" && <p>Price: {price || "—"}</p>}
              </div>
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction type="button" onClick={handleConfirm}>
                Confirm order
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Result */}
        {result && (
          <div className="mt-5 overflow-hidden rounded-lg border border-buy/40 bg-card">
            <div className="flex items-center gap-2 bg-buy/15 px-4 py-2 text-sm font-semibold text-buy">
              <CheckCircle2 className="size-4" /> Order submitted successfully
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 p-4 text-sm">
              <ResultRow label="Order ID" value={String(result.orderId ?? "—")} />
              <ResultRow label="Status" value={String(result.status ?? "—")} />
              <ResultRow label="Executed Qty" value={String(result.executedQty ?? "—")} />
              <ResultRow
                label="Avg Price"
                value={result.avgPrice ? String(result.avgPrice) : "—"}
              />
            </dl>
          </div>
        )}

        {errorMsg && (
          <div className="mt-5 flex items-center gap-2 rounded-lg border border-sell/40 bg-sell/15 px-4 py-3 text-sm font-medium text-sell">
            <XCircle className="size-4 shrink-0" /> {errorMsg}
          </div>
        )}
      </div>
    </AppLayout>
  );
}

function ResultRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="tabular font-semibold">{value}</dd>
    </div>
  );
}
