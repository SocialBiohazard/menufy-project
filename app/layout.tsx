import type { Metadata } from "next";
import {
  Fraunces,
  Inter,
  Space_Grotesk,
  Playfair_Display,
  DM_Serif_Display,
  Sora,
  Geist,
  Newsreader,
} from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

// Every font loads "latin-ext" too: without it Turkish ş, ğ, ı, İ fall back to
// a system font mid-word. Inter also carries Cyrillic for the Russian menu.
// (next/font needs the options written out literally in each call.)

// Admin UI font.
const geist = Geist({ subsets: ["latin", "latin-ext"], variable: "--font-sans" });

// Menu style font library. A style picks its display/body font by referencing
// one of these CSS variables (see lib/themes.ts).
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin", "latin-ext"], display: "swap" });
const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext", "cyrillic"], display: "swap" });
const spaceGrotesk = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin", "latin-ext"], display: "swap" });
const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin", "latin-ext", "cyrillic"], display: "swap" });
const dmSerif = DM_Serif_Display({ variable: "--font-dm-serif", subsets: ["latin", "latin-ext"], weight: "400", display: "swap" });
const sora = Sora({ variable: "--font-sora", subsets: ["latin", "latin-ext"], display: "swap" });
// Text serif for the printed-menu style: long descriptions read well in it.
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Deniz Ajans",
  description: "Digital QR menus for restaurants",
};

const fontVars = [
  geist.variable,
  fraunces.variable,
  inter.variable,
  spaceGrotesk.variable,
  playfair.variable,
  dmSerif.variable,
  sora.variable,
  newsreader.variable,
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={cn("h-full antialiased font-sans", ...fontVars)}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
