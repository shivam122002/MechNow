import { hidden, site } from "@/lib/seo";
import type { Metadata } from "next";
import "./globals.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: site(),
    robots: hidden,
    verification: { google: process.env.GOOGLE_SITE_VERIFICATION || undefined },
    title: "MECHNOW | Roadside help, made simple",
    description: "Find a trusted mechanic nearby. Get a clear estimate and follow every step from your phone.",
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
