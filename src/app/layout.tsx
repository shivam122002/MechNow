import { hidden, site } from "@/lib/seo";
import type { Metadata } from "next";
import "./globals.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: site(),
    icons: {
      icon: [
        { url: "/icon.png", sizes: "512x512", type: "image/png" },
        { url: "/favicon.ico", sizes: "16x16 32x32 48x48 256x256" },
      ],
      apple: { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    },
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
