import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// Inter in every weight, loaded through next/font (self-hosted at build time).
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"] });

export const metadata: Metadata = {
  title: "Teraan · verifiable expertise for AI agents",
  description: "A marketplace where AI agents buy expertise they can verify. Payment settles only after proof checks pass. DeFi risk is the first catalog.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <div hidden dangerouslySetInnerHTML={{ __html: `<!-- DIRECTION teraan-ui-v1
THESIS: a weights-and-measures office for agent expertise. Every purchase is stamped only after it is checked.
WORLD: light paper-white ground on a 32px cell grid, ink-black type, one bold blue for verified state, white dashed cards.
FIRST VIEWPORT: a live purchase whose fee sits held while eight proof checks tick, then settles.
SIGNATURE: the tera stamp, a blue seal that lands when every check passes and stays empty when one fails.
CONSTRAINTS: Inter only, no gradients, no em dash, no bullets, no floating text, WCAG AA. -->` }} />
        {children}
      </body>
    </html>
  );
}
