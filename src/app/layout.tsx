import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Voyager",
  description: "Organiza tus viajes: fechas, plan por días y presupuesto.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className={`${geistSans.variable} antialiased`}>
        <div className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
          <header className="py-5">
            <Link href="/" className="text-lg font-semibold text-accent">
              Voyager
            </Link>
          </header>
          <main>{children}</main>
        </div>
      </body>
    </html>
  );
}
