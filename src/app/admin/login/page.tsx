import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";

export const metadata = { title: "Admin sign in" };

export default function AdminLoginPage() {
  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <Suspense>
        <LoginForm scope="admin" />
      </Suspense>
    </div>
  );
}
