"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/client-api";
import { Button } from "@/components/ui/button";

type Status = { status: "not_configured" | "not_connected" | "subscribed" | "not_found" | "reconnect" | "unavailable" };

const TEXT: Record<Status["status"], string> = {
  not_configured: "The subscription check is not switched on for this site.",
  not_connected: "If you like, you can check whether your YouTube account follows LifeVerage.",
  subscribed: "You are subscribed to LifeVerage. Thank you.",
  not_found: "We did not find LifeVerage in the subscriptions Google shared with us. This changes nothing about your access.",
  reconnect: "Google access has expired or was removed. Connect again if you would like to repeat the check.",
  unavailable: "YouTube did not share this information just now. This changes nothing about your access.",
};

export function SubscriptionPanel({ returnTo, connectedNotice }: { returnTo: string; connectedNotice?: string }) {
  const [status, setStatus] = useState<Status["status"] | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const result = await apiRequest<Status>("/api/youtube/subscription");
    setStatus(result.ok ? result.data.status : "unavailable");
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request resolves
    void load();
  }, [load]);

  async function disconnect() {
    setBusy(true);
    await apiRequest("/api/youtube/subscription", { method: "DELETE" });
    await load();
    setBusy(false);
  }

  if (status === null) return <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Checking</p>;
  const connected = status === "subscribed" || status === "not_found" || status === "unavailable";
  return (
    <div className="text-sm">
      {connectedNotice && <p role="status" className="mb-3">{connectedNotice}</p>}
      <p>{TEXT[status]}</p>
      {(status === "not_connected" || status === "reconnect") && (
        <>
          <p className="mt-2 text-muted-foreground">
            Google will ask for permission to <strong className="font-medium text-foreground">view your YouTube account</strong>. It is read-only: we cannot subscribe, comment or change anything. We look only for the LifeVerage channel, do not keep your subscription list, and you can disconnect at any time. Subscribing is never required.
          </p>
          <form action="/api/youtube/connect" method="post" className="mt-4">
            <input type="hidden" name="return_to" value={returnTo} />
            <Button type="submit" variant="outline">Check with Google</Button>
          </form>
        </>
      )}
      {connected && <Button variant="outline" size="sm" className="mt-3" onClick={disconnect} disabled={busy}>Disconnect YouTube</Button>}
    </div>
  );
}
