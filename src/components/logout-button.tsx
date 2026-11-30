"use client";

import { useFormStatus } from "react-dom";
import { LogOut } from "lucide-react";

export function LogoutButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-[13px] font-bold text-red-600 bg-red-50 hover:bg-red-100 transition disabled:opacity-50"
    >
      <LogOut className="w-4 h-4" /> {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
