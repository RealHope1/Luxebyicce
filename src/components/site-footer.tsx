import Link from "next/link";
import Image from "next/image";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { FacebookIcon, InstagramIcon, TikTokIcon } from "@/components/social-icons";
import type { BusinessSettings } from "@/lib/business";
import { whatsappLink } from "@/lib/business";

export function SiteFooter({ settings }: { settings: BusinessSettings }) {
  return (
    <footer className="bg-plum-900 text-blush-100 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid gap-10 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2.5 mb-4">
            <Image
              src="/logo.jpeg"
              alt={settings.storeName}
              width={36}
              height={36}
              className="w-9 h-9 rounded-xl object-cover"
            />
            <span className="text-sm font-extrabold tracking-[0.14em]">
              {settings.storeName.toUpperCase()}
            </span>
          </div>
          <p className="text-xs text-blush-300/80 leading-relaxed">
            {settings.slogan}. Premium fashion and lifestyle pieces, delivered across Ghana.
          </p>
          <div className="mt-5 flex items-center gap-2.5">
            {[
              { href: settings.instagramUrl, label: "Instagram", Icon: InstagramIcon },
              { href: settings.tiktokUrl, label: "TikTok", Icon: TikTokIcon },
              { href: settings.facebookUrl, label: "Facebook", Icon: FacebookIcon },
            ].map(({ href, label, Icon }) =>
              href ? (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-blush-600 grid place-items-center transition"
                >
                  <Icon className="w-4 h-4" />
                </a>
              ) : null
            )}
          </div>
        </div>
        <div>
          <h4 className="text-xs font-bold tracking-[0.18em] uppercase text-white mb-4">Shop</h4>
          <ul className="space-y-2.5 text-sm text-blush-200/80">
            <li><Link className="hover:text-white" href="/products">All products</Link></li>
            <li><Link className="hover:text-white" href="/products?sort=newest">New arrivals</Link></li>
            <li><Link className="hover:text-white" href="/products?sort=price-asc">Best prices</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-bold tracking-[0.18em] uppercase text-white mb-4">Help</h4>
          <ul className="space-y-2.5 text-sm text-blush-200/80">
            <li><Link className="hover:text-white" href="/track-order">Track your order</Link></li>
            <li><Link className="hover:text-white" href="/account">My account</Link></li>
            <li><Link className="hover:text-white" href="/checkout">Checkout</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-bold tracking-[0.18em] uppercase text-white mb-4">Contact</h4>
          <ul className="space-y-2.5 text-sm text-blush-200/80">
            <li className="flex items-center gap-2"><MapPin className="w-4 h-4" /> {settings.location}</li>
            <li className="flex items-center gap-2"><Phone className="w-4 h-4" /> {settings.whatsappPrimary}</li>
            <li className="flex items-center gap-2"><Mail className="w-4 h-4" /> {settings.email}</li>
            {settings.googleBusinessUrl && (
              <li>
                <a
                  href={settings.googleBusinessUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 mt-1 text-blush-200/80 hover:text-white transition"
                >
                  <MapPin className="w-4 h-4" /> Find us on Google
                </a>
              </li>
            )}
            <li>
              <a
                href={whatsappLink(settings.whatsappPrimary, "Hello Luxebyicce! I need help.")}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 mt-2 px-4 py-2 rounded-full bg-[#25D366] text-white text-xs font-bold hover:opacity-90"
              >
                <MessageCircle className="w-4 h-4" /> Chat on WhatsApp
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-[11px] text-blush-300/60">
        © {new Date().getFullYear()} {settings.storeName}. All rights reserved. Payments secured by Paystack.
      </div>
    </footer>
  );
}
