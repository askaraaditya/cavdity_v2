import { redirect } from "next/navigation";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { auth } from "@/auth";
import { Container } from "@/components/ui/Container";
import { GlassCard } from "@/components/ui/GlassCard";
import { PageHeader } from "@/components/admin/PageHeader";
import { ChangePasswordForm } from "@/components/admin/security/ChangePasswordForm";
import { DeviceList, type DeviceRow } from "@/components/admin/security/DeviceList";
import { TwoStepPanel } from "@/components/admin/security/TwoStepPanel";
import { getAuthSecret, getAuthUrl } from "@/lib/env";
import { listAdminSessions, listSecurityEvents, getSecurityOverview } from "@/lib/security/accounts";
import { evaluateSecurityConfig } from "@/lib/security/config-check";
import { describeSecurityEvent } from "@/lib/security/events";
import { getSiteCopy } from "@/lib/queries/copy";

export const dynamic = "force-dynamic";

const DATE = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

function SectionTitle({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="mb-4 font-display text-lg font-semibold">
      {children}
    </h2>
  );
}

export default async function AdminSecurityPage() {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");
  const userId = session.user.id;

  const [overview, sessions, events, copy] = await Promise.all([
    getSecurityOverview(userId),
    listAdminSessions(userId),
    listSecurityEvents(userId, 15),
    getSiteCopy(),
  ]);
  if (!overview) redirect("/admin/login");

  const checks = evaluateSecurityConfig({
    authSecret: getAuthSecret(),
    authUrl: getAuthUrl(),
    adminEmail: session.user.email ?? null,
    // The address visitors see, which the admin can change under Content.
    contactEmail: copy.contact.email,
    totpEnabled: overview.totpEnabled,
    passwordChanged: overview.passwordChangedAt !== null,
  });

  const devices: DeviceRow[] = sessions.map((row) => ({
    id: row.id,
    device: row.device,
    signedInLabel: DATE.format(row.createdAt),
    lastSeenLabel: DATE.format(row.lastSeenAt),
    current: row.id === session.user.sessionId,
  }));

  return (
    <Container size="form">
      <PageHeader
        title="Security"
        description="How you sign in, the devices that are signed in, and what happened on your account recently. Times are Western Indonesia Time."
        breadcrumbs={[{ label: "Security" }]}
      />

      <div className="space-y-6">
        <GlassCard as="div" aria-labelledby="checks-title">
          <SectionTitle id="checks-title">Safety checklist</SectionTitle>
          <ul className="space-y-3">
            {checks.map((check) => (
              <li key={check.id} className="flex items-start gap-3">
                {check.status === "ok" ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
                ) : (
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden="true" />
                )}
                <div>
                  <p className="text-sm font-medium">
                    {check.label}
                    <span className="font-normal text-[var(--color-text-subtle)]">
                      {check.status === "ok" ? ": in place" : ": needs attention"}
                    </span>
                  </p>
                  <p className="text-sm text-[var(--color-text-muted)]">{check.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </GlassCard>

        <GlassCard aria-labelledby="two-step-title">
          <SectionTitle id="two-step-title">Two-step sign-in</SectionTitle>
          <TwoStepPanel enabled={overview.totpEnabled} recoveryCodesRemaining={overview.recoveryCodesRemaining} />
        </GlassCard>

        <GlassCard aria-labelledby="password-title">
          <SectionTitle id="password-title">Change password</SectionTitle>
          <ChangePasswordForm />
        </GlassCard>

        <GlassCard aria-labelledby="devices-title">
          <SectionTitle id="devices-title">Signed-in devices</SectionTitle>
          <DeviceList devices={devices} />
        </GlassCard>

        <GlassCard aria-labelledby="activity-title">
          <SectionTitle id="activity-title">Recent activity</SectionTitle>
          {events.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">Nothing recorded yet.</p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {events.map((event) => (
                <li key={event.id} className="flex flex-col gap-0.5 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-baseline sm:justify-between">
                  <p className="text-sm">
                    {describeSecurityEvent(event.type)}
                    {event.detail && event.type !== "other_sessions_revoked" && (
                      <span className="text-[var(--color-text-subtle)]">{`: ${event.detail}`}</span>
                    )}
                  </p>
                  <p className="text-xs text-[var(--color-text-subtle)]">{DATE.format(event.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </GlassCard>
      </div>
    </Container>
  );
}
