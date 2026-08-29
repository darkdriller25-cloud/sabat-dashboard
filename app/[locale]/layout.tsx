import React from "react"
import { Analytics } from '@vercel/analytics/next'

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode
  params: Promise<{ locale: string }>
}>) {
  const { locale } = await params;

  return (
    <html
      lang={locale}
      dir="ltr"
      className="bg-background"
    >
      <body className="font-sans antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
