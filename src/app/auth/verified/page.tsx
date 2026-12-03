import { Suspense } from "react";
import { VerifiedView } from "./verified-view";

export const metadata = { title: "Verified" };

export default function VerifiedPage() {
  return (
    <div className="max-w-md mx-auto px-4 py-20">
      <Suspense>
        <VerifiedView />
      </Suspense>
    </div>
  );
}
