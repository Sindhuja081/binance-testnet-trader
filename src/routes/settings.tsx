import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Eye, EyeOff, Loader2, Trash2, XCircle } from "lucide-react";

import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  clearCredentials,
  loadCredentials,
  saveCredentials,
  testConnection,
  type Credentials,
} from "@/lib/trading-api";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "API Settings — FuturesBot Testnet" },
      {
        name: "description",
        content: "Configure your Binance Futures Testnet API key and secret and test the connection.",
      },
      { property: "og:title", content: "API Settings — FuturesBot Testnet" },
      {
        property: "og:description",
        content: "Configure Binance Futures Testnet API credentials.",
      },
    ],
  }),
  component: SettingsPage,
});

type Status = { ok: boolean; message: string } | null;

function SettingsPage() {
  const [creds, setCreds] = useState<Credentials>({ apiKey: "", apiSecret: "", backendUrl: "" });
  const [showSecret, setShowSecret] = useState(false);
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  useEffect(() => {
    setCreds(loadCredentials());
  }, []);

  function update<K extends keyof Credentials>(key: K, value: Credentials[K]) {
    setCreds((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSaveAndTest() {
    if (!creds.apiKey.trim() || !creds.apiSecret.trim()) {
      toast.error("Enter both API key and secret");
      return;
    }
    saveCredentials(creds);
    setTesting(true);
    setStatus(null);
    try {
      const res = await testConnection(creds);
      setStatus({ ok: res.success, message: res.message });
      if (res.success) toast.success("Connection successful");
      else toast.error(res.message || "Connection failed");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not reach backend. Check the Backend URL.";
      setStatus({ ok: false, message });
      toast.error(message);
    } finally {
      setTesting(false);
    }
  }

  function handleClear() {
    clearCredentials();
    setCreds({ apiKey: "", apiSecret: "", backendUrl: "" });
    setStatus(null);
    toast.success("Credentials cleared");
  }

  return (
    <AppLayout>
      <div className="mx-auto max-w-xl">
        <h1 className="mb-1 text-2xl font-bold">API Configuration</h1>
        <p className="mb-6 text-sm text-muted-foreground">
          Connect to the Binance Futures Testnet using your testnet API credentials.
        </p>

        <div className="mb-5 rounded-md border border-warning/40 bg-warning/10 p-3 text-xs text-warning">
          ⚠️ Testnet only. Use credentials generated at testnet.binancefuture.com — never enter
          real, production API keys here. Credentials are stored locally in your browser
          (localStorage).
        </div>

        <div className="space-y-5 rounded-lg border border-border bg-card p-5">
          <div className="space-y-2">
            <Label htmlFor="apiKey">API Key</Label>
            <Input
              id="apiKey"
              type="password"
              autoComplete="off"
              placeholder="Your testnet API key"
              value={creds.apiKey}
              onChange={(e) => update("apiKey", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="apiSecret">API Secret</Label>
            <div className="relative">
              <Input
                id="apiSecret"
                type={showSecret ? "text" : "password"}
                autoComplete="off"
                placeholder="Your testnet API secret"
                value={creds.apiSecret}
                onChange={(e) => update("apiSecret", e.target.value)}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowSecret((s) => !s)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label={showSecret ? "Hide secret" : "Show secret"}
              >
                {showSecret ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="backendUrl">Backend URL (optional)</Label>
            <Input
              id="backendUrl"
              type="url"
              placeholder="http://localhost:8000"
              value={creds.backendUrl}
              onChange={(e) => update("backendUrl", e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Base URL of your Python backend. Leave blank to use same-origin /api routes.
            </p>
          </div>

          <div className="flex gap-2">
            <Button onClick={handleSaveAndTest} disabled={testing} className="flex-1 font-semibold">
              {testing ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Testing…
                </>
              ) : (
                "Save & Test Connection"
              )}
            </Button>
            <Button onClick={handleClear} variant="outline" type="button">
              <Trash2 className="size-4" /> Clear
            </Button>
          </div>

          {status && (
            <div
              className={cn(
                "flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium",
                status.ok
                  ? "border-buy/40 bg-buy/15 text-buy"
                  : "border-sell/40 bg-sell/15 text-sell",
              )}
            >
              {status.ok ? (
                <CheckCircle2 className="size-4 shrink-0" />
              ) : (
                <XCircle className="size-4 shrink-0" />
              )}
              {status.message || (status.ok ? "Connected successfully" : "Connection failed")}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
