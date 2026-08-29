import React from 'react'
import { ThemeProvider } from '@/components/theme-provider-new'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider>
      <div dir="ltr" className="dashboard-shell min-h-screen" data-dashboard-direction="ltr" data-dashboard-theme-root="true">
        {children}
      </div>
    </ThemeProvider>
  );
}
