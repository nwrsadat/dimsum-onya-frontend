"use client";

import { useState, type FormEvent } from "react";
import type { CustomerDetails } from "@/types/checkout";
import { formatRupiah } from "@/utils/formatRupiah";

type CheckoutFormProps = {
  total: number;
  onCancel: () => void;
  onSubmit: (customer: CustomerDetails) => Promise<void>;
};

export function CheckoutForm({
  total,
  onCancel,
  onSubmit,
}: CheckoutFormProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      await onSubmit({
        name: name.trim(),
        phone: phone.trim(),
        notes: notes.trim(),
      });
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Pesanan belum dapat dibuat.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-4 space-y-4 border-t border-rose-100 pt-4"
    >
      <h3 className="font-semibold">Data customer</h3>

      <div>
        <label htmlFor="customer-name" className="text-sm font-medium">
          Nama
        </label>
        <input
          id="customer-name"
          name="name"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          autoComplete="name"
          className="mt-1 w-full rounded-md border border-rose-200 px-3 py-2 text-sm outline-none focus:border-[#C5164E] focus:ring-2 focus:ring-rose-100"
        />
      </div>

      <div>
        <label htmlFor="customer-phone" className="text-sm font-medium">
          Nomor WhatsApp
        </label>
        <input
          id="customer-phone"
          name="phone"
          type="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          required
          minLength={9}
          maxLength={15}
          inputMode="tel"
          autoComplete="tel"
          placeholder="Contoh: 081234567890"
          className="mt-1 w-full rounded-md border border-rose-200 px-3 py-2 text-sm outline-none focus:border-[#C5164E] focus:ring-2 focus:ring-rose-100"
        />
      </div>

      <div>
        <label htmlFor="customer-notes" className="text-sm font-medium">
          Catatan
        </label>
        <textarea
          id="customer-notes"
          name="notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={200}
          rows={3}
          placeholder="Opsional"
          className="mt-1 w-full resize-none rounded-md border border-rose-200 px-3 py-2 text-sm outline-none focus:border-[#C5164E] focus:ring-2 focus:ring-rose-100"
        />
      </div>

      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">Total pesanan</span>
        <strong className="text-[#C5164E]">{formatRupiah(total)}</strong>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="rounded-md border border-rose-200 px-3 py-2 text-sm font-semibold text-[#C5164E] hover:border-[#C5164E] hover:bg-rose-50"
        >
          Kembali
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-md bg-[#C5164E] px-3 py-2 text-sm font-semibold text-white hover:bg-[#A91140] disabled:cursor-wait disabled:bg-rose-300"
        >
          {isSubmitting ? "Menyimpan..." : "Buat pesanan"}
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}
    </form>
  );
}
