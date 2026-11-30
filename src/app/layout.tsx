import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import { getBusinessSettings } from "@/lib/business";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { QueryProvider } from "@/components/query-provider";
import { CartProvider } from "@/components/cart-provider";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export async function generateMetadata(): Promise<Metadata> {
  const s = await getBusinessSettings();
  return {
    title: { default: `${s.storeName} | ${s.tagline}`, template: `%s | ${s.storeName}` },
    description: `${s.slogan} Shop bags, shoes, slippers and accessories at ${s.storeName}, ${s.location}.`,
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const settings = await getBusinessSettings();
  return (
    <html lang="en" className={`${poppins.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <QueryProvider>
          <CartProvider>
            <div className="bg-blush-700 text-white text-center text-[11px] font-medium tracking-[0.14em] uppercase py-2.5 px-4">
              {settings.announcement}
            </div>
            <SiteHeader settings={settings} />
            <main className="flex-1">{children}</main>
            <SiteFooter settings={settings} />
          </CartProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
