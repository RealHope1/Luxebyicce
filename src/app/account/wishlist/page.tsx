import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/auth";
import { ProductCard } from "@/components/product-card";
import { Heart } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "My wishlist" };

export default async function WishlistPage() {
  const profile = await requireCustomer();
  const wishlist = await prisma.wishlist.findUnique({
    where: { profileId: profile.id },
    include: {
      items: {
        include: {
          product: {
            include: { images: { take: 1, orderBy: { position: "asc" } }, category: true },
          },
        },
      },
    },
  });

  const items = wishlist?.items.map((i) => i.product).filter((p) => p.status === "ACTIVE") ?? [];

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-ink">My wishlist</h1>
      {items.length === 0 ? (
        <div className="mt-6 bg-white rounded-2xl border border-blush-100 p-10 text-center">
          <Heart className="w-10 h-10 mx-auto text-blush-300" />
          <p className="text-muted text-sm mt-3">Nothing saved yet. Tap the heart on products you love.</p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4">
          {items.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}
