"use client";

import { useState } from "react";
import { CheckoutForm } from "@/components/CheckoutForm";
import type { CartItem } from "@/types/cart";
import type { CreatedOrder, CustomerDetails } from "@/types/checkout";
import { formatRupiah } from "@/utils/formatRupiah";

type CartPanelProps = {
  cart: CartItem[];
  total: number;
  cartItemCount: number;
  completedOrder: CreatedOrder | null;
  onDecreaseQuantity: (id: number) => void;
  onIncreaseQuantity: (id: number) => void;
  onCheckout: (customer: CustomerDetails) => Promise<void>;
  onStartNewOrder: () => void;
};

export function CartPanel({
  cart,
  total,
  cartItemCount,
  completedOrder,
  onDecreaseQuantity,
  onIncreaseQuantity,
  onCheckout,
  onStartNewOrder,
}: CartPanelProps) {
  const [showCheckoutForm, setShowCheckoutForm] = useState(false);

  async function handleCheckout(customer: CustomerDetails) {
    await onCheckout(customer);
    setShowCheckoutForm(false);
  }

  return (
    <aside className="h-fit rounded-lg border border-rose-100 bg-white p-4 shadow-sm lg:sticky lg:top-6">
      <div className="mb-4 flex items-center justify-between border-b border-rose-100 pb-3">
        <h2 className="text-lg font-bold">Cart</h2>
        <span className="rounded-full bg-[#C5164E] px-2.5 py-1 text-sm font-medium text-zinc-100">
          {cartItemCount}
        </span>
      </div>

      {completedOrder ? (
        <div className="rounded-md bg-rose-50 p-4">
          <p className="font-semibold text-[#C5164E]">
            Pesanan berhasil dibuat
          </p>
          <p className="mt-2 text-sm text-zinc-600">Nomor pesanan</p>
          <p className="font-bold">{completedOrder.orderNumber}</p>
          <div className="mt-3 flex items-center justify-between text-sm">
            <span>Total</span>
            <strong>{formatRupiah(completedOrder.total)}</strong>
          </div>
          <button
            type="button"
            onClick={onStartNewOrder}
            className="mt-4 w-full rounded-md border border-rose-200 px-3 py-2 text-sm font-semibold text-[#C5164E] hover:border-[#C5164E] hover:bg-rose-50"
          >
            Pesan lagi
          </button>
        </div>
      ) : cart.length === 0 ? (
        <div className="mt-4 rounded-md bg-rose-50 p-4 text-sm text-zinc-500">
          Cart masih kosong.
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {cart.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 border-b border-rose-100 pb-3"
            >
              <div>
                <p className="font-medium">{item.name}</p>
                <p className="text-sm text-zinc-500">
                  {formatRupiah(item.price)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onDecreaseQuantity(item.id)}
                  className="grid h-7 w-7 place-items-center rounded-md border border-rose-200 text-[#C5164E] hover:border-[#C5164E] hover:bg-rose-50"
                  aria-label={`Kurangi jumlah ${item.name}`}
                >
                  -
                </button>

                <span className="w-5 text-center text-sm font-semibold">
                  {item.quantity}
                </span>

                <button
                  type="button"
                  onClick={() => onIncreaseQuantity(item.id)}
                  className="grid h-7 w-7 place-items-center rounded-md border border-rose-200 text-[#C5164E] hover:border-[#C5164E] hover:bg-rose-50"
                  aria-label={`Tambah jumlah ${item.name}`}
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!completedOrder && (
        <>
          <div className="mt-4 flex items-center justify-between">
            <span className="font-bold">Total</span>
            <strong className="text-base text-[#C5164E]">
              {formatRupiah(total)}
            </strong>
          </div>

          {showCheckoutForm && cart.length > 0 ? (
            <CheckoutForm
              total={total}
              onCancel={() => setShowCheckoutForm(false)}
              onSubmit={handleCheckout}
            />
          ) : (
            <button
              type="button"
              onClick={() => setShowCheckoutForm(true)}
              disabled={cart.length === 0}
              className="mt-4 w-full rounded-md bg-[#C5164E] px-3 py-2 text-sm font-semibold text-white hover:bg-[#A91140] disabled:cursor-not-allowed disabled:bg-zinc-300"
            >
              Checkout
            </button>
          )}
        </>
      )}
    </aside>
  );
}
