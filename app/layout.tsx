"use client";

import { Unbounded, Onest } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const display = Unbounded({
  variable: "--font-display",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
});

const body = Onest({
  variable: "--font-body",
  subsets: ["latin", "cyrillic"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <head>
        <title>AYLAN — путешествия по Казахстану в рамках бюджета</title>
        <meta name="description" content="Планируйте поездки по Казахстану: бюджет, маршрут по дням и контроль трат." />
      </head>
      <body className={`${display.variable} ${body.variable} antialiased bg-cream text-ink min-h-screen flex flex-col`}>
        <AuthProvider>
          <Navbar />
          <div className="flex-1">{children}</div>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
