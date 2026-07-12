"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { OrderStatus } from "@/generated/prisma/enums";

type OrderStatusSelectProps = {
  orderId: string;
  currentStatus: OrderStatus;
};

const statusOptions: Array<{ value: OrderStatus; label: string }> = [
  { value: "PENDING", label: "Menunggu" },
  { value: "CONFIRMED", label: "Dikonfirmasi" },
  { value: "PROCESSING", label: "Diproses" },
  { value: "COMPLETED", label: "Selesai" },
];

export function OrderStatusSelect({
  orderId,
  currentStatus,
}: OrderStatusSelectProps) {
  const router = useRouter();
  const [status, setStatus] = useState<OrderStatus>(currentStatus);
  const [error, setError] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  async function updateStatus(nextStatus: OrderStatus) {
    const previousStatus = status;

    setStatus(nextStatus);
    setError("");
    setIsUpdating(true);

    const response = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        status: nextStatus,
      }),
    });

    const result = (await response.json()) as { message?: string };

    setIsUpdating(false);

    if (!response.ok) {
      setStatus(previousStatus);
      setError(result.message ?? "Status belum dapat diubah.");
      return;
    }

    router.refresh();
  }

  return (
    <div className="space-y-1">
      <label
        className="block text-xs font-medium text-zinc-500"
        htmlFor={`status-${orderId}`}
      >
        Status
      </label>
      <select
        className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-[#C5164E] focus:ring-2 focus:ring-rose-100 disabled:cursor-not-allowed disabled:bg-zinc-50"
        id={`status-${orderId}`}
        value={status}
        onChange={(event) => updateStatus(event.target.value as OrderStatus)}
        disabled={isUpdating || status === "CANCELLED"}
      >
        {status === "CANCELLED" ? (
          <option value="CANCELLED">Dibatalkan</option>
        ) : null}
        {statusOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error ? <p className="text-xs text-[#C5164E]">{error}</p> : null}
    </div>
  );
}
