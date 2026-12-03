import type { ProductWithImages } from "@/lib/data";
import { ProductCardClient } from "@/components/product-card-client";

export function ProductCard({ product, index = 0 }: { product: ProductWithImages; index?: number }) {
  const image = product.images[0]?.url;
  const compareAt = product.compareAtPrice ? Number(product.compareAtPrice) : null;

  return (
    <ProductCardClient
      index={index}
      product={{
        id: product.id,
        slug: product.slug,
        name: product.name,
        description: product.description,
        categoryName: product.category.name,
        price: Number(product.price),
        compareAtPrice: compareAt,
        image: image ?? undefined,
        stock: product.stockQuantity,
        isNewArrival: product.isNewArrival,
      }}
    />
  );
}
