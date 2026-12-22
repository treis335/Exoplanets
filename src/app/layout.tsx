import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EXOPLANETS — Explore the worlds beyond",
  description: "Explore real exoplanets and distant planetary systems using scientific data from NASA.",
  applicationName: "EXOPLANETS",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
