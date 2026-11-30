import { Suspense } from "react";
import { CheckoutForm } from "@/components/checkout-form";
import { getBusinessSettings } from "@/lib/business";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const settings = await getBusinessSettings();
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Suspense>
        <CheckoutForm settings={settings} />
      </Suspense>
    </div>
  );
}
