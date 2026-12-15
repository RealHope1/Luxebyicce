import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { generateOrderNumber } from "@/lib/utils";
import { getBusinessSettings } from "@/lib/business";
import { checkoutSchema } from "@/lib/validation";
import { normalizePhone } from "@/lib/security";
import { isDbConfigured } from "@/lib/env";

export class OrderError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

export interface CheckoutItemInput {
  productId: string;
  variantId?: string;
  quantity: number;
}

export interface CreatedOrder {
  orderId: string;
  orderNumber: string;
  total: number;
  currency: string;
  paymentReference: string | null;
  alreadyPaid: boolean;
}

// Server-authoritative checkout: re-prices everything from the database.
export async function createOrderFromCheckout(input: unknown, profileId?: string | null): Promise<CreatedOrder> {
  if (!isDbConfigured) {
    throw new OrderError("The store database is not configured yet. Please contact us on WhatsApp to place your order.", 503);
  }
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    throw new OrderError(parsed.error.issues[0]?.message ?? "Invalid checkout data");
  }
  const data = parsed.data;

  const settings = await getBusinessSettings();

  // Idempotency: same phone+items within 2 minutes returns the existing pending order.
  const recent = await prisma.order.findFirst({
    where: {
      phone: normalizePhone(data.phone),
      status: "PENDING_PAYMENT",
      createdAt: { gte: new Date(Date.now() - 2 * 60 * 1000) },
    },
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });
  if (recent && recent.items.length === data.items.length) {
    // Cheap duplicate check — same item count + same phone within window.
    const sameItems = recent.items.every((ri) =>
      data.items.some(
        (ci) =>
          ci.productId === ri.productId &&
          (ci.variantId ?? null) === (ri.variantId ?? null) &&
          ci.quantity === ri.quantity
      )
    );
    if (sameItems) {
      const payment = await prisma.payment.findFirst({ where: { orderId: recent.id } });
      return {
        orderId: recent.id,
        orderNumber: recent.orderNumber,
        total: Number(recent.total),
        currency: recent.currency,
        paymentReference: payment?.reference ?? null,
        alreadyPaid: false,
      };
    }
  }

  // Load products/variants and compute real prices server-side.
  const productIds = [...new Set(data.items.map((i) => i.productId))];
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, status: "ACTIVE" },
    include: { variants: true },
  });
  const productMap = new Map(products.map((p) => [p.id, p]));

  const lines: {
    productId: string;
    variantId: string | null;
    name: string;
    sku: string | null;
    unitPrice: Prisma.Decimal;
    quantity: number;
    lineTotal: Prisma.Decimal;
    stock: number;
  }[] = [];

  for (const item of data.items) {
    const product = productMap.get(item.productId);
    if (!product) throw new OrderError(`Product ${item.productId} not found`);

    let unitPrice = product.price;
    const stock = product.stockQuantity;
    let name = product.name;
    let sku: string | null = product.sku;
    let variantId: string | null = null;

    if (item.variantId) {
      const variant = product.variants.find((v) => v.id === item.variantId && v.isActive);
      if (!variant) throw new OrderError("Selected option is unavailable");
      variantId = variant.id;
      unitPrice = new Prisma.Decimal(Number(product.price) + Number(variant.priceDelta ?? 0));
      name = `${product.name} — ${variant.name}`;
      sku = variant.sku ?? sku;
    }

    if (stock < item.quantity) {
      throw new OrderError(`Only ${stock} left of "${product.name}"`);
    }

    lines.push({
      productId: product.id,
      variantId,
      name,
      sku,
      unitPrice,
      quantity: item.quantity,
      lineTotal: unitPrice.mul(item.quantity),
      stock,
    });
  }

  const subtotal = lines.reduce((sum, l) => sum.add(l.lineTotal), new Prisma.Decimal(0));

  // Delivery fee
  let deliveryFee = new Prisma.Decimal(settings.deliveryFeeGhs);
  if (
    settings.freeDeliveryThresholdGhs != null &&
    subtotal.gte(settings.freeDeliveryThresholdGhs)
  ) {
    deliveryFee = new Prisma.Decimal(0);
  }

  // Coupon
  let discountTotal = new Prisma.Decimal(0);
  let couponId: string | null = null;
  let couponCode: string | null = null;
  if (data.couponCode) {
    const coupon = await prisma.coupon.findUnique({
      where: { code: data.couponCode.toUpperCase() },
    });
    const valid =
      coupon?.isActive &&
      (!coupon.expiresAt || coupon.expiresAt > new Date()) &&
      (coupon.maxUses == null || coupon.usedCount < coupon.maxUses) &&
      (coupon.minOrderAmount == null || subtotal.gte(coupon.minOrderAmount));
    if (valid) {
      discountTotal =
        coupon!.type === "PERCENT"
          ? subtotal.mul(coupon!.value).div(100)
          : Prisma.Decimal.min(coupon!.value, subtotal);
      couponId = coupon!.id;
      couponCode = coupon!.code;
    }
  }

  const total = Prisma.Decimal.max(subtotal.add(deliveryFee).sub(discountTotal), new Prisma.Decimal(0));
  const orderNumber = generateOrderNumber();
  const phone = normalizePhone(data.phone);

  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        orderNumber,
        profileId: profileId ?? null,
        customerName: data.customerName,
        phone,
        email: data.email || null,
        address: data.address,
        region: data.region,
        city: data.city,
        instructions: data.instructions || null,
        subtotal,
        deliveryFee,
        discountTotal,
        total,
        currency: settings.currency,
        couponId,
        couponCode,
        items: {
          create: lines.map((l) => ({
            productId: l.productId,
            variantId: l.variantId,
            name: l.name,
            sku: l.sku,
            unitPrice: l.unitPrice,
            quantity: l.quantity,
            lineTotal: l.lineTotal,
          })),
        },
        statusHistory: {
          create: { toStatus: "PENDING_PAYMENT", note: "Order created", changedBy: "system" },
        },
      },
    });

    if (couponId) {
      await tx.coupon.update({
        where: { id: couponId },
        data: { usedCount: { increment: 1 } },
      });
    }
    return created;
  });

  // Keep the customer profile in sync with the details they typed at checkout.
  // Runs after the order transaction so a profile conflict can never block a sale.
  if (profileId) {
    try {
      const existing = await prisma.profile.findUnique({ where: { id: profileId } });
      if (existing) {
        const update: Prisma.ProfileUpdateInput = {};
        if (data.customerName && existing.fullName !== data.customerName) {
          update.fullName = data.customerName;
        }
        if (!existing.phone) update.phone = phone;
        if (!existing.email && data.email) update.email = data.email.toLowerCase();
        if (Object.keys(update).length > 0) {
          await prisma.profile.update({ where: { id: profileId }, data: update });
        }
      }
    } catch {
      // Non-fatal — order details remain the source of truth on the order itself.
    }
  }

  return {
    orderId: order.id,
    orderNumber,
    total: Number(total),
    currency: settings.currency,
    paymentReference: null,
    alreadyPaid: false,
  };
}
