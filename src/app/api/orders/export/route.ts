import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const statusLabels: Record<string, string> = {
  PENDING: "Menunggu",
  CONFIRMED: "Dikonfirmasi",
  PROCESSING: "Diproses",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
};

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function createFilename() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
    .formatToParts(now);
  const datePart = ["year", "month", "day", "hour", "minute", "second"]
    .map((type) => parts.find((part) => part.type === type)?.value ?? "")
    .join("");

  return `${datePart}-orders-dimsum-onya.xlsx`;
}

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { message: "Anda tidak memiliki akses." },
      { status: 401 },
    );
  }

  const orders = await prisma.order.findMany({
    orderBy: {
      createdAt: "desc",
    },
    include: {
      items: {
        orderBy: {
          productName: "asc",
        },
      },
    },
  });

  const rows = orders.flatMap((order) =>
    order.items.map((item) => ({
      "Nomor Order": order.orderNumber,
      Tanggal: formatDate(order.createdAt),
      "Nama Customer": order.customerName,
      "Nomor WhatsApp": order.customerPhone,
      Status: statusLabels[order.status] ?? order.status,
      Produk: item.productName,
      Qty: item.quantity,
      Harga: item.price,
      Subtotal: item.subtotal,
      "Total Order": order.total,
      Catatan: order.notes ?? "",
      "Alasan Batal": order.cancellationReason ?? "",
    })),
  );

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(workbook, worksheet, "Orders");

  const buffer = XLSX.write(workbook, {
    bookType: "xlsx",
    type: "buffer",
  }) as Buffer;

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Disposition": `attachment; filename="${createFilename()}"`,
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Cache-Control": "no-store",
    },
  });
}
