import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import { getBusinessSettings } from "@/lib/business";
import { env } from "@/lib/env";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { QueryProvider } from "@/components/query-provider";
import { CartProvider } from "@/components/cart-provider";
import { AuthHashNotice } from "@/components/auth-hash-notice";
import { jsonLdScript } from "@/lib/utils";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f7e8ec",
};

export async function generateMetadata(): Promise<Metadata> {
  const s = await getBusinessSettings();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://icceclassic.shop";
  const title = `${s.storeName} | ${s.tagline}`;
  const description = `${s.slogan} Shop premium handbags, ladies' shoes, slippers and fashion accessories at ${s.storeName} in ${s.location}, Ghana. Order online with MTN MoMo, Telecel Cash & card payments via Paystack.`;
  return {
    metadataBase: new URL(siteUrl),
    title: { default: title, template: `%s | ${s.storeName}` },
    description,
    keywords: [
      s.storeName, "handbags Ghana", "ladies bags Kumasi", "women shoes Ghana",
      "ladies slippers Ghana", "fashion accessories Ghana", "buy bags online Ghana",
      "luxury bags Kumasi", "icce fashion", "women fashion store Ghana",
      "MTN MoMo shopping", "Paystack Ghana store",
    ],
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      locale: "en_GH",
      url: siteUrl,
      siteName: s.storeName,
      title,
      description,
      images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: `${s.storeName} — premium fashion` }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og-image.jpg"],
    },
    robots: { index: true, follow: true },
    verification: env.GOOGLE_SITE_VERIFICATION
      ? { google: env.GOOGLE_SITE_VERIFICATION }
      : undefined,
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
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{
                __html: jsonLdScript({
                  "@context": "https://schema.org",
                  "@type": "ClothingStore",
                  name: settings.storeName,
                  slogan: settings.slogan,
                  description: settings.slogan,
                  logo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://icceclassic.shop"}/logo.jpeg`,
                  image: `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://icceclassic.shop"}/og-image.jpg`,
                  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://icceclassic.shop",
                  telephone: settings.whatsappPrimary || "+233247559387",
                  address: {
                    "@type": "PostalAddress",
                    addressLocality: "Kumasi",
                    addressRegion: "Ashanti",
                    addressCountry: "GH",
                  },
                  areaServed: "Ghana",
                  sameAs: [
                    settings.instagramUrl,
                    settings.tiktokUrl,
                    settings.facebookUrl,
                    settings.googleBusinessUrl,
                  ].filter(Boolean),
                  priceRange: "GH₵",
                  currenciesAccepted: "GHS",
                  paymentAccepted: "Mobile Money, MTN MoMo, Telecel Cash, AT Money, Visa, Mastercard",
                }),
              }}
            />
            <main className="flex-1">{children}</main>
            <SiteFooter settings={settings} />
            <AuthHashNotice />
          </CartProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
