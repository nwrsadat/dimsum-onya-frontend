"use client"

import Link from "next/link";
import { useState } from "react";
import { CartPanel } from "@/components/CartPanel";
import { ProductCard } from "@/components/ProductCard";
import { products } from "@/data/products";
import type { Product } from "@/data/products";
import type { CartItem } from "@/types/cart";
import type { CreatedOrder, CustomerDetails } from "@/types/checkout";

export default function Page() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [completedOrder, setCompletedOrder] = useState<CreatedOrder | null>(
    null,
  );

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  )

  const cartItemCount = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  )

  function addToCart(product: Product) {
    setCompletedOrder(null);
    setCart((currentCart) => {
      const existingItem  = currentCart.find((item) => item.id === product.id) 

      if (existingItem) {
        return currentCart.map((item) => 
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }

      return [
        ...currentCart,
        {
          id: product.id,
          name: product.name,
          price: product.price,
          quantity: 1
        }
      ]
    })
  }
  
  function decreaseQuantity(id: number) {
    setCart((currentCart) =>
      currentCart.map((item) =>
        item.id === id
          ? { ...item, quantity: item.quantity - 1 }
          : item
      )
      .filter((item) => item.quantity > 0)
    )
  }

  function increaseQuantity(id: number) {
    setCart((currentCart) =>
      currentCart.map((item) =>
        item.id === id
          ? { ...item, quantity: item.quantity + 1 }
          :item
      )
    )
  }

  async function checkout(customer: CustomerDetails) {
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        customer,
        items: cart.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
        })),
      }),
    });

    const result = (await response.json()) as {
      message?: string;
      order?: CreatedOrder;
    };

    if (!response.ok || !result.order) {
      throw new Error(result.message ?? "Pesanan belum dapat dibuat.");
    }

    setCompletedOrder(result.order);
    setCart([]);
  }

  return (
    <main className="min-h-screen bg-[#fff8f9] px-4 py-6 text-zinc-900">
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1fr_360px]">
        <section>
          <div className="mb-6">
            <p className="text-sm font-medium text-[#C5164E]">Order dimsum</p>
            <h1 className="text-2xl font-bold">Dimsum Onya</h1>
            <Link
              className="mt-3 inline-flex cursor-pointer rounded-md border border-rose-200 px-3 py-2 text-sm font-semibold text-[#C5164E] hover:border-[#C5164E] hover:bg-rose-50"
              href="/track"
            >
              Cek status pesanan
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={addToCart}
              />
            ))}
          </div>

        </section>

        <CartPanel
          cart={cart}
          total={total}
          cartItemCount={cartItemCount}
          completedOrder={completedOrder}
          onDecreaseQuantity={decreaseQuantity}
          onIncreaseQuantity={increaseQuantity}
          onCheckout={checkout}
          onStartNewOrder={() => setCompletedOrder(null)}
        />
      </div>
    </main>
  );
}
