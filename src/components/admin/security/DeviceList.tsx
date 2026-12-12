"use client";

import * as React from "react";
import { useTransition } from "react";
import { Laptop } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/admin/StatusBadge";
import { useToast } from "@/components/admin/ToastProvider";
import { signOutDevice, signOutOtherDevices } from "@/lib/actions/security";

export interface DeviceRow {
  id: string;
  device: string;
  /** Already formatted on the server, so the server and browser never disagree about the time zone. */
  signedInLabel: string;
  lastSeenLabel: string;
  current: boolean;
}

export function DeviceList({ devices }: { devices: readonly DeviceRow[] }) {
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const others = devices.filter((device) => !device.current);

  function signOutOne(id: string, name: string) {
    setBusyId(id);
    startTransition(async () => {
      const result = await signOutDevice(id);
      setBusyId(null);
      toast(result.error ? { title: result.error, tone: "error" } : { title: `${name} was signed out`, tone: "success" });
    });
  }

  function signOutAll() {
    setBusyId("all");
    startTransition(async () => {
      const result = await signOutOtherDevices();
      setBusyId(null);
      toast({ title: result.count === 1 ? "1 other device was signed out" : `${result.count} other devices were signed out`, tone: "success" });
    });
  }

  return (
    <div className="space-y-4">
      <ul className="divide-y divide-[var(--color-border)]">
        {devices.map((device) => (
          <li key={device.id} className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <Laptop className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-text-subtle)]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  {device.device}
                  {device.current && <Badge tone="brand">This device</Badge>}
                </p>
                <p className="text-xs text-[var(--color-text-subtle)]">
                  Signed in {device.signedInLabel}. Last active {device.lastSeenLabel}.
                </p>
              </div>
            </div>
            {!device.current && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={pending}
                loading={pending && busyId === device.id}
                onClick={() => signOutOne(device.id, device.device)}
              >
                Sign out
              </Button>
            )}
          </li>
        ))}
      </ul>
      {others.length > 0 && (
        <Button type="button" variant="secondary" size="sm" disabled={pending} loading={pending && busyId === "all"} onClick={signOutAll}>
          Sign out all other devices
        </Button>
      )}
    </div>
  );
}
