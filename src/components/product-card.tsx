import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import { AddToCartButton } from "@/components/add-to-cart-button";
import type { ProductWithImages } from "@/lib/data";

export function ProductCard({ product }: { product: ProductWithImages }) {
  const image = product.images[0]?.url;
  const price = Number(product.price);
  const compareAt = product.compareAtPrice ? Number(product.compareAtPrice) : null;
  const discount = compareAt && compareAt > price ? Math.round((1 - price / compareAt) * 100) : 0;
  const outOfStock = product.stockQuantity <= 0;

  return (
    <article className="group bg-white rounded-2xl border border-blush-100 overflow-hidden shadow-soft hover:shadow-card hover:-translate-y-1 transition-all duration-300 flex flex-col">
      <Link href={`/products/${product.slug}`} className="relative block aspect-[4/5] bg-gradient-to-br from-blush-100 to-blush-200 overflow-hidden">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={product.images[0]?.alt ?? product.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full grid place-items-center text-7xl">👗</div>
        )}
        {discount > 0 && (
          <span className="absolute top-3 left-3 bg-blush-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-full">
            -{discount}%
          </span>
        )}
        {product.isNewArrival && (
          <span className="absolute top-3 right-3 bg-plum-900/80 text-white text-[10px] font-bold px-2.5 py-1 rounded-full">
            NEW
          </span>
        )}
        {outOfStock && (
          <span className="absolute inset-x-0 bottom-0 bg-ink/70 text-white text-[10px] font-bold text-center py-1.5 tracking-widest uppercase">
            Sold out
          </span>
        )}
      </Link>
      <div className="p-4 flex flex-col flex-1">
        <p className="text-[9.5px] font-bold tracking-[0.18em] text-blush-600 uppercase">
          {product.category.name}
        </p>
        <Link href={`/products/${product.slug}`}>
          <h3 className="mt-1 text-[15px] font-bold text-ink leading-snug line-clamp-2 group-hover:text-blush-700 transition">
            {product.name}
          </h3>
        </Link>
        <div className="mt-auto pt-3 flex items-end justify-between gap-2">
          <div>
            <span className="text-[15px] font-extrabold text-blush-700">
              {formatCurrency(price)}
            </span>
            {compareAt && compareAt > price && (
              <span className="block text-[11px] text-muted line-through">
                {formatCurrency(compareAt)}
              </span>
            )}
          </div>
          <AddToCartButton
            product={{
              id: product.id,
              slug: product.slug,
              name: product.name,
              price,
              compareAtPrice: compareAt ?? undefined,
              image: image ?? undefined,
              stock: product.stockQuantity,
            }}
            disabled={outOfStock}
          />
        </div>
      </div>
    </article>
  );
}
