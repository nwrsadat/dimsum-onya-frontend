"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createSupabaseClient } from "@/lib/supabase/client";

export function AdminLogoutButton() {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleLogout() {
    setIsSigningOut(true);

    const supabase = createSupabaseClient();
    await supabase.auth.signOut();

    router.push("/admin/login");
    router.refresh();
  }

  return (
    <button
      className="rounded-md border border-rose-200 px-3 py-2 text-sm font-semibold text-[#C5164E] transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:border-zinc-200 disabled:text-zinc-400"
      type="button"
      onClick={handleLogout}
      disabled={isSigningOut}
    >
      {isSigningOut ? "Keluar..." : "Logout"}
    </button>
  );
}
