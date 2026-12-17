import type { Metadata, Viewport } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "IRCTC OneJourney",
  description:
    "IRCTC booking revamp concept for search, booking, and trip help",
  icons: {
    apple: "/irctc-mark.svg",
    icon: "/irctc-mark.svg",
  },
};

export const viewport: Viewport = {
  initialScale: 1,
  viewportFit: "cover",
  width: "device-width",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
