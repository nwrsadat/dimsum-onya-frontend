import Link from "next/link";
import { CustomerOrderPanel } from "@/components/CustomerOrderPanel";

export default function TrackOrderPage() {
  return (
    <main className="min-h-screen bg-[#fff8f9] px-4 py-6 text-zinc-900">
      <div className="mx-auto max-w-3xl">
        <header className="mb-6">
          <p className="text-sm font-medium text-[#C5164E]">Tracking</p>
          <h1 className="text-2xl font-bold">Cek status pesanan</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Masukkan nomor pesanan untuk melihat status atau mengedit pesanan
            yang masih menunggu.
          </p>
          <Link
            className="mt-3 inline-flex rounded-md border border-rose-200 px-3 py-2 text-sm font-semibold text-[#C5164E] hover:bg-rose-50"
            href="/"
          >
            Kembali order
          </Link>
        </header>

        <CustomerOrderPanel />
      </div>
    </main>
  );
}
