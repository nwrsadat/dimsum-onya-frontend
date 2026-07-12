"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { createSupabaseClient } from "@/lib/supabase/client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setIsSubmitting(true);

    const supabase = createSupabaseClient();
    const { error: loginError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setIsSubmitting(false);

    if (loginError) {
      setError("Email atau password tidak sesuai.");
      return;
    }

    router.push("/admin/orders");
    router.refresh();
  }

  return (
    <main className="grid min-h-dvh w-screen place-items-center bg-[#fff8f9] px-4 py-10 text-zinc-900">
      <section className="w-full max-w-sm rounded-lg border border-rose-100 bg-white p-6 shadow-sm">
        <div className="mb-6">
          <p className="text-sm font-medium text-[#C5164E]">Admin</p>
          <h1 className="text-2xl font-bold">Login Dimsum Onya</h1>
          <p className="mt-2 text-sm text-zinc-500">
            Masuk untuk melihat dan mengelola pesanan.
          </p>
        </div>

        <form className="space-y-4" onSubmit={handleLogin}>
          <div>
            <label
              className="mb-1 block text-sm font-medium text-zinc-700"
              htmlFor="email"
            >
              Email
            </label>
            <input
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-[#C5164E] focus:ring-2 focus:ring-rose-100"
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="admin@dimsumonya.com"
              required
            />
          </div>

          <div>
            <label
              className="mb-1 block text-sm font-medium text-zinc-700"
              htmlFor="password"
            >
              Password
            </label>
            <input
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-[#C5164E] focus:ring-2 focus:ring-rose-100"
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Masukkan password"
              required
            />
          </div>

          {error ? (
            <p className="rounded-md bg-rose-50 px-3 py-2 text-sm text-[#C5164E]">
              {error}
            </p>
          ) : null}

          <button
            className="w-full rounded-md bg-[#E40046] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#C5164E] disabled:cursor-not-allowed disabled:bg-zinc-300"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Masuk..." : "Masuk"}
          </button>
        </form>
      </section>
    </main>
  );
}
