import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { products } from "@/data/products";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

type OrderRequest = {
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

function createOrderNumber() {
  const suffix = randomUUID().slice(0, 6).toUpperCase();

  return `DO-${suffix}`;
}

function isAdminRequest(request: Request) {
  const adminApiKey = process.env.ADMIN_API_KEY;
  const authorization = request.headers.get("authorization");

  return Boolean(
    adminApiKey && authorization === `Bearer ${adminApiKey}`,
  );
}

function parsePositiveInteger(value: string | null, fallback: number) {
  const parsedValue = Number(value);

  return Number.isInteger(parsedValue) && parsedValue > 0
    ? parsedValue
    : fallback;
}

export async function GET(request: Request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json(
      { message: "Anda tidak memiliki akses." },
      { status: 401 },
    );
  }

  const { searchParams } = new URL(request.url);
  const page = parsePositiveInteger(searchParams.get("page"), 1);
  const requestedLimit = parsePositiveInteger(
    searchParams.get("limit"),
    20,
  );
  const limit = Math.min(requestedLimit, 100);
  const skip = (page - 1) * limit;

  try {
    const [totalOrders, orders] = await prisma.$transaction([
      prisma.order.count(),
      prisma.order.findMany({
        skip,
        take: limit,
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
      }),
    ]);

    return NextResponse.json(
      {
        orders,
        pagination: {
          page,
          limit,
          totalOrders,
          totalPages: Math.ceil(totalOrders / limit),
        },
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("Failed to get orders:", error);

    return NextResponse.json(
      { message: "Daftar pesanan belum dapat diambil." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  let body: OrderRequest;

  try {
    body = (await request.json()) as OrderRequest;
  } catch {
    return NextResponse.json(
      { message: "Format request tidak valid." },
      { status: 400 },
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

  try {
    const order = await prisma.order.create({
      data: {
        orderNumber: createOrderNumber(),
        customerName: name,
        customerPhone: phone,
        notes: notes || null,
        total,
        items: {
          create: validOrderItems,
        },
      },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        total: true,
        createdAt: true,
        items: {
          select: {
            productId: true,
            productName: true,
            price: true,
            quantity: true,
            subtotal: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        message: "Pesanan berhasil dibuat.",
        order,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to create order:", error);

    return NextResponse.json(
      { message: "Pesanan belum dapat disimpan." },
      { status: 500 },
    );
  }
}
