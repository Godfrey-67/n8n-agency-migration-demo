import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Godfrey · n8n Migration Systems — Zapier ROI Calculator & Live Proof",
  description:
    "Calculate what Zapier per-task pricing costs your agency, then run a live 7-step ad lead router on a $15/mo self-hosted n8n server.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;600;700&family=Google+Sans+Code:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#0A0A0C] text-white font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
