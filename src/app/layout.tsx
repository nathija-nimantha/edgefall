import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["SOFT", "opsz"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Edgefall: push them over the edge",
    template: "%s · Edgefall",
  },
  description:
    "Edgefall is a two-player marble strategy game on a hexagonal board. Move in lines, outnumber to push, and knock six marbles off the edge. Play a bot, a friend online, or pass and play.",
  applicationName: "Edgefall",
  openGraph: {
    title: "Edgefall",
    description: "A two-player marble strategy game of pressure and edges.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0b0f",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
