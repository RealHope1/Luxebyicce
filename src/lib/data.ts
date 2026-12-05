import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { Category, Product, Prisma } from "@prisma/client";

const PUBLIC_REVALIDATE = 300;

function cached<Args extends unknown[], R>(
  fn: (...args: Args) => Promise<R>,
  key: string
) {
  return unstable_cache(fn, [key], { revalidate: PUBLIC_REVALIDATE, tags: [key] });
}

export type CategoryWithCover = Category & { coverImage: string | null };

async function fetchCategories(): Promise<CategoryWithCover[]> {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { position: "asc" },
      include: {
        products: {
          take: 1,
          include: { images: { take: 1, orderBy: { position: "asc" } } },
        },
      },
    });
    return categories.map(({ products, ...c }) => ({
      ...c,
      coverImage: c.imageUrl ?? products[0]?.images[0]?.url ?? null,
    }));
  } catch {
    return [];
  }
}

export const getCategories = cached(fetchCategories, "categories");

export type ProductWithImages = Product & { images: { url: string; alt: string | null }[]; category: Category };

async function fetchProducts(query: {
  q?: string;
  categorySlug?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  sort?: "newest" | "price-asc" | "price-desc" | "popular";
  featured?: boolean;
  isNewArrival?: boolean;
  page?: number;
  pageSize?: number;
}): Promise<{ items: ProductWithImages[]; total: number }> {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 12;
  try {
    const where: Prisma.ProductWhereInput = {
      status: "ACTIVE",
      ...(query.featured ? { isFeatured: true } : {}),
      ...(query.isNewArrival ? { isNewArrival: true } : {}),
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: "insensitive" } },
              { description: { contains: query.q, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(query.categorySlug
        ? { category: { slug: query.categorySlug } }
        : {}),
      ...(query.minPrice != null || query.maxPrice != null
        ? {
            price: {
              ...(query.minPrice != null ? { gte: query.minPrice } : {}),
              ...(query.maxPrice != null ? { lte: query.maxPrice } : {}),
            },
          }
        : {}),
      ...(query.inStock ? { stockQuantity: { gt: 0 } } : {}),
    };

    const orderBy: Prisma.ProductOrderByWithRelationInput =
      query.sort === "price-asc"
        ? { price: "asc" }
        : query.sort === "price-desc"
          ? { price: "desc" }
          : query.sort === "popular"
            ? { soldCount: "desc" }
            : { createdAt: "desc" };

    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { images: { take: 1, orderBy: { position: "asc" } }, category: true },
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.product.count({ where }),
    ]);
    return { items, total };
  } catch {
    return { items: [], total: 0 };
  }
}

export const getProducts = cached(fetchProducts, "products");

async function fetchProductBySlug(slug: string) {
  try {
    return await prisma.product.findFirst({
      where: { slug, status: "ACTIVE" },
      include: {
        images: { orderBy: { position: "asc" } },
        category: true,
        variants: { where: { isActive: true } },
        reviews: {
          where: { status: "APPROVED" },
          include: { profile: { select: { fullName: true } } },
          orderBy: { createdAt: "desc" },
          take: 20,
        },
      },
    });
  } catch {
    return null;
  }
}

export const getProductBySlug = cached(fetchProductBySlug, "product-by-slug");

async function fetchRelatedProducts(productId: string, categoryId: string, limit = 4) {
  try {
    return await prisma.product.findMany({
      where: { status: "ACTIVE", categoryId, id: { not: productId } },
      include: { images: { take: 1, orderBy: { position: "asc" } }, category: true },
      take: limit,
    });
  } catch {
    return [];
  }
}

export const getRelatedProducts = cached(fetchRelatedProducts, "related-products");

async function fetchPromotions() {
  try {
    const now = new Date();
    return await prisma.promotion.findMany({
      where: {
        isActive: true,
        OR: [{ startsAt: null }, { startsAt: { lte: now } }],
        AND: [{ OR: [{ endsAt: null }, { endsAt: { gte: now } }] }],
      },
      orderBy: { position: "asc" },
    });
  } catch {
    return [];
  }
}

export const getPromotions = cached(fetchPromotions, "promotions");
