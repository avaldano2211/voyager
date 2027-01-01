import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import Link from "next/link";
import { OfflineSupport } from "@/components/offline-support";
import { Toaster } from "@/components/toaster";
import "./globals.css";

const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});
const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["600", "700"],
});

export const metadata: Metadata = {
  title: "Voyager",
  description: "Organiza tus viajes: plan por días, reservas, gastos y maleta.",
  appleWebApp: { title: "Voyager" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f1f4f3" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1b21" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className={`${barlow.variable} ${barlowCondensed.variable} antialiased`}>
        <div className="mx-auto max-w-6xl px-4 pb-24 sm:px-6 print:max-w-none print:p-0">
          <header className="py-4 print:hidden">
            <Link href="/" className="font-display text-2xl font-bold text-accent">
              Voyager
            </Link>
          </header>
          <main>{children}</main>
        </div>
        <Toaster />
        <OfflineSupport />
      </body>
    </html>
  );
}
