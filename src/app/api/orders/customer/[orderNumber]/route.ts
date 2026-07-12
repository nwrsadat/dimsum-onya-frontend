import { NextResponse } from "next/server";
import { OrderStatus } from "@/generated/prisma/enums";
import { products } from "@/data/products";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const cannotEditMessage =
  "Mohon maaf ya, pesanan kamu sudah tidak bisa di-edit karena sudah tercatat di sistem kami. Terima kasih :)";

type CustomerOrderRequest = {
  customer?: {
    name?: unknown;
    phone?: unknown;
    notes?: unknown;
  };
  items?: unknown;
};

type RequestedItem = {
  productId: number;
  quantity: number;
};

function normalizeOrderNumber(orderNumber: string) {
  return orderNumber.trim().toUpperCase();
}

function isRequestedItem(value: unknown): value is RequestedItem {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const item = value as Record<string, unknown>;

  return (
    Number.isInteger(item.productId) &&
    Number.isInteger(item.quantity) &&
    Number(item.quantity) > 0 &&
    Number(item.quantity) <= 100
  );
}

async function findOrder(orderNumber: string) {
  return prisma.order.findUnique({
    where: {
      orderNumber: normalizeOrderNumber(orderNumber),
    },
    include: {
      items: {
        orderBy: {
          productName: "asc",
        },
      },
    },
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ orderNumber: string }> },
) {
  const { orderNumber } = await params;
  const order = await findOrder(orderNumber);

  if (!order) {
    return NextResponse.json(
      { message: "Pesanan tidak ditemukan." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    order,
  });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ orderNumber: string }> },
) {
  const { orderNumber } = await params;
  const existingOrder = await findOrder(orderNumber);

  if (!existingOrder) {
    return NextResponse.json(
      { message: "Pesanan tidak ditemukan." },
      { status: 404 },
    );
  }

  let body: CustomerOrderRequest;

  try {
    body = (await request.json()) as CustomerOrderRequest;
  } catch {
    return NextResponse.json(
      { message: "Format request tidak valid." },
      { status: 400 },
    );
  }

  if (existingOrder.status !== OrderStatus.PENDING) {
    return NextResponse.json(
      { message: cannotEditMessage },
      { status: 409 },
    );
  }

  const name =
    typeof body.customer?.name === "string"
      ? body.customer.name.trim()
      : "";
  const phone =
    typeof body.customer?.phone === "string"
      ? body.customer.phone.trim()
      : "";
  const notes =
    typeof body.customer?.notes === "string"
      ? body.customer.notes.trim()
      : "";

  if (name.length < 2 || name.length > 100) {
    return NextResponse.json(
      { message: "Nama customer harus terdiri dari 2-100 karakter." },
      { status: 400 },
    );
  }

  if (!/^\+?[0-9\s-]{9,20}$/.test(phone)) {
    return NextResponse.json(
      { message: "Nomor WhatsApp tidak valid." },
      { status: 400 },
    );
  }

  if (notes.length > 200) {
    return NextResponse.json(
      { message: "Catatan maksimal 200 karakter." },
      { status: 400 },
    );
  }

  if (
    !Array.isArray(body.items) ||
    body.items.length === 0 ||
    !body.items.every(isRequestedItem)
  ) {
    return NextResponse.json(
      { message: "Item pesanan tidak valid." },
      { status: 400 },
    );
  }

  const quantities = new Map<number, number>();

  for (const item of body.items) {
    const currentQuantity = quantities.get(item.productId) ?? 0;
    const nextQuantity = currentQuantity + item.quantity;

    if (nextQuantity > 100) {
      return NextResponse.json(
        { message: "Jumlah maksimal setiap produk adalah 100." },
        { status: 400 },
      );
    }

    quantities.set(item.productId, nextQuantity);
  }

  const orderItems = Array.from(quantities, ([productId, quantity]) => {
    const product = products.find((item) => item.id === productId);

    if (!product) {
      return null;
    }

    return {
      productId: product.id,
      productName: product.name,
      price: product.price,
      quantity,
      subtotal: product.price * quantity,
    };
  });

  if (orderItems.some((item) => item === null)) {
    return NextResponse.json(
      { message: "Salah satu produk tidak ditemukan." },
      { status: 400 },
    );
  }

  const validOrderItems = orderItems.filter(
    (item): item is NonNullable<typeof item> => item !== null,
  );
  const total = validOrderItems.reduce(
    (sum, item) => sum + item.subtotal,
    0,
  );

  const order = await prisma.order.update({
    where: {
      id: existingOrder.id,
    },
    data: {
      customerName: name,
      customerPhone: phone,
      notes: notes || null,
      total,
      items: {
        deleteMany: {},
        create: validOrderItems,
      },
    },
    include: {
      items: {
        orderBy: {
          productName: "asc",
        },
      },
    },
  });

  return NextResponse.json({
    message: "Pesanan berhasil diperbarui.",
    order,
  });
}
