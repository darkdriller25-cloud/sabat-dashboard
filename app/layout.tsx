import React from "react"
import type { Metadata } from 'next'
import { Analytics } from '@vercel/analytics/next'
import { I18nProvider } from '@/components/i18n-provider'
import { ThemeProvider } from '@/components/theme-provider'
import './globals.css'

export const metadata: Metadata = {
  title: 'SABAT - Professional Corporate Travel Management',
  description: 'Accommodation, executive hospitality and travel operations — managed by one dedicated partner.',
  generator: 'v0.app',
  icons: {
    icon: '/sabat-logo.png',
    shortcut: '/sabat-logo.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html className="bg-background" dir="ltr" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                try {
                  var stored = localStorage.getItem('theme');
                  var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  document.documentElement.classList.toggle('dark', stored ? stored === 'dark' : prefersDark);
                } catch (_) {}
              })();
            `,
          }}
        />
        <link rel="preload" href="/map-dark.svg" as="image" type="image/svg+xml" />
        <link rel="preload" href="/map.svg" as="image" type="image/svg+xml" />
        <link rel="preload" href="/sabat-logo.png" as="image" type="image/png" />
        <link
          rel="stylesheet"
          href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
          integrity="sha256-o9N1j7kK+LQp4UJp6dktYt1z2ztHh6Qf0cpvYXc+R6U="
          crossOrigin=""
        />
        <link rel="icon" href="/sabat-logo.png" />
        <link rel="shortcut icon" href="/sabat-logo.png" />
      </head>
      <body className="font-sans antialiased">
        <ThemeProvider>
          <I18nProvider>
            {children}
          </I18nProvider>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  )
}
