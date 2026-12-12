import type { Metadata, Viewport } from "next";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";

export const metadata: Metadata = {
  title: "Sahadevan & Sons — Order groceries on WhatsApp",
  description: "Shop daily groceries and household essentials from Sahadevan & Sons, Kozhikode. Order on WhatsApp.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#D71920" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh antialiased">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
