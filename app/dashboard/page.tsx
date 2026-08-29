"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoading, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      router.push("/auth/signin");
      return;
    }

    // Route based on account_type
    const accountType = user?.account_type;

    if (accountType === "sabat_admin") {
      router.push("/dashboard/admin");
    } else if (accountType === "agency_admin") {
      router.push("/dashboard/agency");
    } else if (accountType === "employee") {
      router.push("/dashboard/employee");
    } else {
      // Fallback - shouldn't happen
      router.push("/auth/signin");
    }
  }, [isLoading, isAuthenticated, user, router]);

  return (
    <div className="w-full h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
        <p className="text-slate-300">Redirecting to your dashboard...</p>
      </div>
    </div>
  );
}
