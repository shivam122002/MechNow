import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MECHNOW | Roadside help, made simple",
  description: "Find a trusted mechanic nearby. Get a clear estimate and follow every step from your phone.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
