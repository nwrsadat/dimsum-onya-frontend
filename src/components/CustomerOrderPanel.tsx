"use client";

import { useState, type FormEvent } from "react";
import { products } from "@/data/products";
import { formatRupiah } from "@/utils/formatRupiah";

type CustomerOrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "COMPLETED"
  | "CANCELLED";

type CustomerOrder = {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  notes: string | null;
  status: CustomerOrderStatus;
  total: number;
  cancellationReason: string | null;
  items: Array<{
    productId: number;
    productName: string;
    price: number;
    quantity: number;
    subtotal: number;
  }>;
};

const statusLabels: Record<CustomerOrderStatus, string> = {
  PENDING: "Menunggu",
  CONFIRMED: "Dikonfirmasi",
  PROCESSING: "Diproses",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
};

const statusStyles: Record<CustomerOrderStatus, string> = {
  PENDING: "bg-amber-50 text-amber-700",
  CONFIRMED: "bg-sky-50 text-sky-700",
  PROCESSING: "bg-violet-50 text-violet-700",
  COMPLETED: "bg-emerald-50 text-emerald-700",
  CANCELLED: "bg-rose-50 text-[#C5164E]",
};

const cannotEditMessage =
  "Mohon maaf ya, pesanan kamu sudah tidak bisa di-edit karena sudah tercatat di sistem kami. Terima kasih :)";

function createInitialQuantities(order: CustomerOrder) {
  return products.reduce<Record<number, number>>((quantities, product) => {
    const orderItem = order.items.find((item) => item.productId === product.id);

    return {
      ...quantities,
      [product.id]: orderItem?.quantity ?? 0,
    };
  }, {});
}

export function CustomerOrderPanel() {
  const [orderNumber, setOrderNumber] = useState("");
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const editTotal = products.reduce(
    (sum, product) => sum + product.price * (quantities[product.id] ?? 0),
    0,
  );
  const canEdit = order?.status === "PENDING";

  function fillOrderForm(nextOrder: CustomerOrder) {
    setOrder(nextOrder);
    setName(nextOrder.customerName);
    setPhone(nextOrder.customerPhone);
    setNotes(nextOrder.notes ?? "");
    setQuantities(createInitialQuantities(nextOrder));
  }

  async function findOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsLoading(true);

    const response = await fetch(
      `/api/orders/customer/${encodeURIComponent(orderNumber.trim())}`,
    );
    const result = (await response.json()) as {
      message?: string;
      order?: CustomerOrder;
    };

    setIsLoading(false);

    if (!response.ok || !result.order) {
      setOrder(null);
      setError(result.message ?? "Pesanan tidak ditemukan.");
      return;
    }

    fillOrderForm(result.order);
  }

  function changeQuantity(productId: number, quantity: number) {
    setQuantities((currentQuantities) => ({
      ...currentQuantities,
      [productId]: Math.max(0, quantity),
    }));
  }

  async function saveOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!order) {
      return;
    }

    const items = products
      .map((product) => ({
        productId: product.id,
        quantity: quantities[product.id] ?? 0,
      }))
      .filter((item) => item.quantity > 0);

    if (items.length === 0) {
      setError("Pesanan harus memiliki minimal 1 item.");
      return;
    }

    setError("");
    setMessage("");
    setIsSaving(true);

    const response = await fetch(
      `/api/orders/customer/${encodeURIComponent(order.orderNumber)}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customer: {
            name,
            phone,
            notes,
          },
          items,
        }),
      },
    );
    const result = (await response.json()) as {
      message?: string;
      order?: CustomerOrder;
    };

    setIsSaving(false);

    if (!response.ok || !result.order) {
      setError(result.message ?? "Pesanan belum dapat diperbarui.");
      return;
    }

    fillOrderForm(result.order);
    setMessage(result.message ?? "Pesanan berhasil diperbarui.");
  }

  return (
    <section className="mt-8 rounded-lg border border-rose-100 bg-white p-4 shadow-sm">
      <div className="mb-4">
        <p className="text-sm font-medium text-[#C5164E]">Cek pesanan</p>
        <h2 className="text-lg font-bold">Status dan edit pesanan</h2>
      </div>

      <form className="flex flex-col gap-2 sm:flex-row" onSubmit={findOrder}>
        <div className="min-w-0 flex-1">
          <label className="sr-only" htmlFor="lookup-order-number">
            Nomor pesanan
          </label>
          <input
            className="w-full rounded-md border border-rose-200 px-3 py-2 text-sm outline-none focus:border-[#C5164E] focus:ring-2 focus:ring-rose-100"
            id="lookup-order-number"
            type="text"
            value={orderNumber}
            onChange={(event) => setOrderNumber(event.target.value)}
            placeholder="Contoh: DO-4FC933"
            required
          />
        </div>
        <button
          className="rounded-md bg-[#C5164E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A91140] disabled:cursor-wait disabled:bg-rose-300"
          type="submit"
          disabled={isLoading}
        >
          {isLoading ? "Mencari..." : "Cek"}
        </button>
      </form>

      {error ? (
        <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </p>
      ) : null}

      {order ? (
        <div className="mt-4 border-t border-rose-100 pt-4">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <p className="font-bold">{order.orderNumber}</p>
            <span
              className={`rounded-full px-2 py-1 text-xs font-semibold ${
                statusStyles[order.status]
              }`}
            >
              {statusLabels[order.status]}
            </span>
          </div>

          {!canEdit ? (
            <div className="rounded-md bg-zinc-50 p-3 text-sm text-zinc-600">
              <p>{cannotEditMessage}</p>
              <div className="mt-3 space-y-2">
                {order.items.map((item) => (
                  <div
                    key={item.productId}
                    className="flex items-start justify-between gap-3 rounded-md bg-white px-3 py-2"
                  >
                    <div>
                      <p className="font-semibold text-zinc-900">
                        {item.productName}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {item.quantity} x {formatRupiah(item.price)}
                      </p>
                    </div>
                    <strong className="text-xs text-zinc-900">
                      {formatRupiah(item.subtotal)}
                    </strong>
                  </div>
                ))}
              </div>
              <p className="mt-1">Total: {formatRupiah(order.total)}</p>
              {order.cancellationReason ? (
                <p className="mt-1 text-[#C5164E]">
                  Alasan batal: {order.cancellationReason}
                </p>
              ) : null}
            </div>
          ) : (
            <form className="space-y-4" onSubmit={saveOrder}>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-sm font-medium" htmlFor="edit-name">
                    Nama
                  </label>
                  <input
                    className="mt-1 w-full rounded-md border border-rose-200 px-3 py-2 text-sm outline-none focus:border-[#C5164E] focus:ring-2 focus:ring-rose-100"
                    id="edit-name"
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="text-sm font-medium" htmlFor="edit-phone">
                    Nomor WhatsApp
                  </label>
                  <input
                    className="mt-1 w-full rounded-md border border-rose-200 px-3 py-2 text-sm outline-none focus:border-[#C5164E] focus:ring-2 focus:ring-rose-100"
                    id="edit-phone"
                    type="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium" htmlFor="edit-notes">
                  Catatan
                </label>
                <textarea
                  className="mt-1 w-full resize-none rounded-md border border-rose-200 px-3 py-2 text-sm outline-none focus:border-[#C5164E] focus:ring-2 focus:ring-rose-100"
                  id="edit-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  rows={3}
                  maxLength={200}
                  placeholder="Opsional"
                />
              </div>

              <div className="space-y-2">
                {products.map((product) => (
                  <div
                    className="flex items-center justify-between gap-3 rounded-md bg-rose-50 px-3 py-2"
                    key={product.id}
                  >
                    <div>
                      <p className="text-sm font-semibold">{product.name}</p>
                      <p className="text-xs text-zinc-500">
                        {formatRupiah(product.price)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        className="grid h-7 w-7 place-items-center rounded-md border border-rose-200 bg-white text-[#C5164E] hover:border-[#C5164E] hover:bg-rose-100"
                        type="button"
                        onClick={() =>
                          changeQuantity(
                            product.id,
                            (quantities[product.id] ?? 0) - 1,
                          )
                        }
                      >
                        -
                      </button>
                      <span className="w-5 text-center text-sm font-bold">
                        {quantities[product.id] ?? 0}
                      </span>
                      <button
                        className="grid h-7 w-7 place-items-center rounded-md border border-rose-200 bg-white text-[#C5164E] hover:border-[#C5164E] hover:bg-rose-100"
                        type="button"
                        onClick={() =>
                          changeQuantity(
                            product.id,
                            (quantities[product.id] ?? 0) + 1,
                          )
                        }
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between">
                <span className="font-bold">Total baru</span>
                <strong className="text-[#C5164E]">
                  {formatRupiah(editTotal)}
                </strong>
              </div>

              <button
                className="w-full rounded-md bg-[#C5164E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A91140] disabled:cursor-wait disabled:bg-rose-300"
                type="submit"
                disabled={isSaving}
              >
                {isSaving ? "Menyimpan..." : "Simpan perubahan"}
              </button>
            </form>
          )}
        </div>
      ) : null}
    </section>
  );
}
