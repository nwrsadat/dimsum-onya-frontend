"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type CancelOrderButtonProps = {
  orderId: string;
};

export function CancelOrderButton({ orderId }: CancelOrderButtonProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [reason, setReason] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  function openModal() {
    setError("");
    setReason("");
    setShowModal(true);
  }

  function closeModal() {
    if (isCancelling) {
      return;
    }

    setShowModal(false);
    setError("");
    setReason("");
  }

  async function cancelOrder() {
    const cancellationReason = reason.trim();

    if (cancellationReason.length < 3) {
      setError("Alasan minimal 3 karakter.");
      return;
    }

    setError("");
    setIsCancelling(true);

    const response = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        status: "CANCELLED",
        cancellationReason,
      }),
    });

    const result = (await response.json()) as { message?: string };

    setIsCancelling(false);

    if (!response.ok) {
      setError(result.message ?? "Pesanan belum dapat dibatalkan.");
      return;
    }

    setShowModal(false);
    setReason("");
    router.refresh();
  }

  return (
    <div className="space-y-1">
      <button
        className="w-full rounded-md border border-rose-200 px-3 py-2 text-sm font-semibold text-[#C5164E] transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:border-zinc-200 disabled:text-zinc-400"
        type="button"
        onClick={openModal}
        disabled={isCancelling}
      >
        {isCancelling ? "Membatalkan..." : "Batalkan pesanan"}
      </button>
      {error ? <p className="text-xs text-[#C5164E]">{error}</p> : null}

      {showModal ? (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 grid place-items-center bg-black/40 px-4"
          role="dialog"
        >
          <div className="w-full max-w-md rounded-lg border border-rose-100 bg-white p-5 shadow-lg">
            <div className="mb-4">
              <p className="text-sm font-medium text-[#C5164E]">
                Batalkan pesanan
              </p>
              <h2 className="text-lg font-bold">Konfirmasi pembatalan</h2>
              <p className="mt-1 text-sm text-zinc-500">
                Tulis alasan pembatalan agar tercatat di riwayat pesanan.
              </p>
            </div>

            <div>
              <label
                className="text-sm font-medium"
                htmlFor={`cancel-reason-${orderId}`}
              >
                Alasan pembatalan
              </label>
              <textarea
                className="mt-1 w-full resize-none rounded-md border border-rose-200 px-3 py-2 text-sm outline-none focus:border-[#C5164E] focus:ring-2 focus:ring-rose-100"
                id={`cancel-reason-${orderId}`}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                maxLength={200}
                rows={4}
                placeholder="Contoh: Customer ingin mengganti pesanan."
                disabled={isCancelling}
              />
            </div>

            {error ? (
              <p className="mt-3 rounded-md bg-rose-50 px-3 py-2 text-sm text-[#C5164E]">
                {error}
              </p>
            ) : null}

            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                className="rounded-md border border-rose-200 px-3 py-2 text-sm font-semibold text-[#C5164E] disabled:cursor-not-allowed disabled:text-zinc-400"
                type="button"
                onClick={closeModal}
                disabled={isCancelling}
              >
                Kembali
              </button>
              <button
                className="rounded-md bg-[#C5164E] px-3 py-2 text-sm font-semibold text-white disabled:cursor-wait disabled:bg-rose-300"
                type="button"
                onClick={cancelOrder}
                disabled={isCancelling}
              >
                {isCancelling ? "Membatalkan..." : "Ya, batalkan"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
