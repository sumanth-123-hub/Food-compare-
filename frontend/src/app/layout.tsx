import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FoodCompare — Zomato vs Swiggy vs ONDC Food Price Comparison",
  description:
    "Compare true payable food prices across Zomato, Swiggy, ONDC, and direct restaurant orders including packaging, delivery, platform fees, GST, and coupons.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased min-h-screen">{children}</body>
    </html>
  );
}
