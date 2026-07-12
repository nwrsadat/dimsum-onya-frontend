import Image from "next/image";
import type { Product } from "@/data/products";
import { formatRupiah } from "@/utils/formatRupiah";

type ProductCardProps = {
  product: Product;
  onAddToCart: (product: Product) => void;
};

export function ProductCard({
  product,
  onAddToCart,
}: ProductCardProps) {
  return (
    <article className="rounded-lg border border-rose-100 bg-white p-3 shadow-sm">
      <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-rose-100">
        <Image
          src={product.image}
          alt={product.name}
          fill
          className="object-cover"
        />
      </div>

      <div className="mt-3">
        <h2 className="font-semibold">{product.name}</h2>
        <p className="mt-1 text-sm text-zinc-500">
          {formatRupiah(product.price)}
        </p>
      </div>

      <button
        type="button"
        onClick={() => onAddToCart(product)}
        className="mt-3 w-full rounded-md bg-[#C5164E] px-3 py-2 text-sm font-semibold text-white hover:bg-[#A91140]"
      >
        Tambah
      </button>
    </article>
  );
}
