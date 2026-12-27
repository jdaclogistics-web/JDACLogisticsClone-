import type { Metadata, Viewport } from "next";
import { ReactNode } from "react";
import { brand } from "@/lib/brand";
import { StoreProvider } from "@/components/Store";
import Shell from "@/components/Shell";
import "./globals.css";
export const metadata: Metadata = { title: `${brand.full} | ${brand.tagline}`, description: "JDAC Logistics franchise panel" };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hind:wght@400;500;600;700&family=Lexend:wght@500;600;700;800&display=swap" />
      </head>
      <body><StoreProvider><Shell>{children}</Shell></StoreProvider></body>
    </html>
  );
}
