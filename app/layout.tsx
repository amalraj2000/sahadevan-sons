import type { Metadata, Viewport } from "next";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";
import { PwaRegister } from "@/components/PwaRegister";

export const metadata: Metadata = {
  appleWebApp: { capable: true, title: "S&S Store", statusBarStyle: "default" },
  title: "Sahadevan & Sons — Order groceries on WhatsApp",
  description: "Shop daily groceries and household essentials from Sahadevan & Sons, Kozhikode. Order on WhatsApp.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#D71920" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh antialiased">
        <CartProvider>{children}</CartProvider>
        <PwaRegister />
      </body>
    </html>
  );
}
