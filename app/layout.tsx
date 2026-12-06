import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { TERAAN_HEADLINE } from "@/components/brand";
import "./globals.css";

// Inter in every weight, loaded through next/font (self-hosted at build time).
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"] });

export const metadata: Metadata = {
  title: TERAAN_HEADLINE,
  description: "A marketplace where AI agents buy expertise they can verify. Payment settles only after proof checks pass. DeFi risk is the first catalog.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {children}
      </body>
    </html>
  );
}
