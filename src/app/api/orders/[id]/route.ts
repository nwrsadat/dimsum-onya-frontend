import { NextResponse } from "next/server";
import { OrderStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

type UpdateOrderRequest = {
  status?: unknown;
  cancellationReason?: unknown;
};

const orderStatuses = Object.values(OrderStatus);

function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" && orderStatuses.includes(value as OrderStatus);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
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

  let body: UpdateOrderRequest;

  try {
    body = (await request.json()) as UpdateOrderRequest;
  } catch {
    return NextResponse.json(
      { message: "Format request tidak valid." },
      { status: 400 },
    );
  }

  if (!isOrderStatus(body.status)) {
    return NextResponse.json(
      { message: "Status pesanan tidak valid." },
      { status: 400 },
    );
  }

  const cancellationReason =
    typeof body.cancellationReason === "string"
      ? body.cancellationReason.trim()
      : "";

  if (
    body.status === OrderStatus.CANCELLED &&
    (cancellationReason.length < 3 || cancellationReason.length > 200)
  ) {
    return NextResponse.json(
      { message: "Alasan pembatalan harus terdiri dari 3-200 karakter." },
      { status: 400 },
    );
  }

  const { id } = await params;

  try {
    const order = await prisma.order.update({
      where: {
        id,
      },
      data: {
        status: body.status,
        cancellationReason:
          body.status === OrderStatus.CANCELLED ? cancellationReason : null,
      },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        cancellationReason: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      message: "Status pesanan berhasil diubah.",
      order,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2025"
    ) {
      return NextResponse.json(
        { message: "Pesanan tidak ditemukan." },
        { status: 404 },
      );
    }

    console.error("Failed to update order status:", error);

    return NextResponse.json(
      { message: "Status pesanan belum dapat diubah." },
      { status: 500 },
    );
  }
}
