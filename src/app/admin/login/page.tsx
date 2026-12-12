import type { Metadata } from "next";
import { Suspense } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] px-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="font-display text-xl font-semibold">Cavdity Admin</p>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">Sign in to manage the site.</p>
        </div>
        <GlassCard>
          <Suspense fallback={null}>
            <LoginForm />
          </Suspense>
        </GlassCard>
      </div>
    </div>
  );
}
