import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminLogoutButton } from "@/components/AdminLogoutButton";
import { CancelOrderButton } from "@/components/CancelOrderButton";
import { OrderStatusSelect } from "@/components/OrderStatusSelect";
import { OrderStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatRupiah } from "@/utils/formatRupiah";

const statusLabels: Record<string, string> = {
  PENDING: "Menunggu",
  CONFIRMED: "Dikonfirmasi",
  PROCESSING: "Diproses",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
};

const statusStyles: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700",
  CONFIRMED: "bg-sky-50 text-sky-700",
  PROCESSING: "bg-violet-50 text-violet-700",
  COMPLETED: "bg-emerald-50 text-emerald-700",
  CANCELLED: "bg-rose-50 text-[#C5164E]",
};

const statusFilters: Array<{ label: string; value: OrderStatus | "ALL" }> = [
  { label: "Semua", value: "ALL" },
  { label: "Menunggu", value: "PENDING" },
  { label: "Dikonfirmasi", value: "CONFIRMED" },
  { label: "Diproses", value: "PROCESSING" },
  { label: "Selesai", value: "COMPLETED" },
  { label: "Dibatalkan", value: "CANCELLED" },
];

const filterStyles: Record<OrderStatus | "ALL", string> = {
  ALL: "border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100",
  PENDING: "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100",
  CONFIRMED: "border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100",
  PROCESSING:
    "border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100",
  COMPLETED:
    "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
  CANCELLED: "border-rose-200 bg-rose-50 text-[#C5164E] hover:bg-rose-100",
};

const activeFilterStyles: Record<OrderStatus | "ALL", string> = {
  ALL: "border-[#C5164E] bg-rose-50 text-[#C5164E] ring-1 ring-[#C5164E]",
  PENDING:
    "border-amber-500 bg-amber-100 text-amber-800 ring-1 ring-amber-300",
  CONFIRMED: "border-sky-500 bg-sky-100 text-sky-800 ring-1 ring-sky-300",
  PROCESSING:
    "border-violet-500 bg-violet-100 text-violet-800 ring-1 ring-violet-300",
  COMPLETED:
    "border-emerald-500 bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300",
  CANCELLED:
    "border-[#C5164E] bg-rose-100 text-[#C5164E] ring-1 ring-rose-300",
};

const ordersPerPage = 10;

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function isOrderStatus(value: string | undefined): value is OrderStatus {
  return Object.values(OrderStatus).includes(value as OrderStatus);
}

function parsePage(value: string | undefined) {
  const page = Number(value);

  return Number.isInteger(page) && page > 0 ? page : 1;
}

function createAdminOrdersHref(
  status: OrderStatus | null,
  page: number,
  search: string,
) {
  const searchParams = new URLSearchParams();

  if (status) {
    searchParams.set("status", status);
  }

  if (search) {
    searchParams.set("q", search);
  }

  if (page > 1) {
    searchParams.set("page", String(page));
  }

  const query = searchParams.toString();

  return query ? `/admin/orders?${query}` : "/admin/orders";
}

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string; q?: string }>;
}) {
  const { status, page, q } = await searchParams;
  const selectedStatus = isOrderStatus(status) ? status : null;
  const search = typeof q === "string" ? q.trim() : "";
  const currentPage = parsePage(page);
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const orderWhere = {
    ...(selectedStatus ? { status: selectedStatus } : {}),
    ...(search
      ? {
          OR: [
            {
              orderNumber: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              customerName: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              customerPhone: {
                contains: search,
              },
            },
          ],
        }
      : {}),
  };
  const totalOrders = await prisma.order.count({
    where: orderWhere,
  });
  const totalPages = Math.max(1, Math.ceil(totalOrders / ordersPerPage));
  const visiblePage = Math.min(currentPage, totalPages);
  const skip = (visiblePage - 1) * ordersPerPage;
  const orders = await prisma.order.findMany({
    skip,
    take: ordersPerPage,
    where: orderWhere,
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

  const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);
  const paginationPages = Array.from(
    { length: totalPages },
    (_, index) => index + 1,
  );

  return (
    <main className="min-h-screen bg-[#fff8f9] px-4 py-6 text-zinc-900">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-[#C5164E]">Admin</p>
            <h1 className="text-2xl font-bold">Daftar Pesanan</h1>
            <p className="mt-1 text-sm text-zinc-500">
              Menampilkan {orders.length} dari {totalOrders} pesanan Dimsum
              Onya.
            </p>
            <Link
              className="mt-3 inline-flex items-center justify-center rounded-md px-3 py-2 text-sm font-semibold text-white transition"
              href="/api/orders/export"
              prefetch={false}
              style={{
                backgroundColor: "#E40046",
              }}
            >
              Export Excel
            </Link>
          </div>

          <div className="flex flex-col gap-3 rounded-lg border border-rose-100 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center">
            <div>
              <p className="text-xs text-zinc-500">Login sebagai</p>
              <p className="text-sm font-semibold">{user.email}</p>
            </div>
            <AdminLogoutButton />
          </div>
        </header>

        <section className="mb-4 rounded-lg border border-rose-100 bg-white p-3 shadow-sm">
          <form className="flex flex-col gap-2 sm:flex-row" action="/admin/orders">
            {selectedStatus ? (
              <input type="hidden" name="status" value={selectedStatus} />
            ) : null}
            <div className="min-w-0 flex-1">
              <label className="sr-only" htmlFor="order-search">
                Cari nomor order atau customer
              </label>
              <input
                className="w-full rounded-md border border-rose-200 px-3 py-2 text-sm outline-none focus:border-[#C5164E] focus:ring-2 focus:ring-rose-100"
                defaultValue={search}
                id="order-search"
                name="q"
                placeholder="Cari nomor order, nama customer, atau WhatsApp"
                type="search"
              />
            </div>
            <button
              className="rounded-md bg-[#C5164E] px-4 py-2 text-sm font-semibold text-white"
              type="submit"
            >
              Cari
            </button>
            {search ? (
              <Link
                className="rounded-md border border-rose-200 px-4 py-2 text-center text-sm font-semibold text-[#C5164E] hover:bg-rose-50"
                href={createAdminOrdersHref(selectedStatus, 1, "")}
              >
                Reset
              </Link>
            ) : null}
          </form>
        </section>

        <section className="mb-4 rounded-lg border border-rose-100 bg-white p-3 shadow-sm">
          <p className="mb-2 text-sm font-medium text-zinc-600">
            Filter status
          </p>
          <div className="flex flex-wrap gap-2">
            {statusFilters.map((filter) => {
              const isActive =
                filter.value === "ALL"
                  ? selectedStatus === null
                  : selectedStatus === filter.value;

              return (
                <Link
                  className={`rounded-md border px-3 py-2 text-sm font-semibold transition ${
                    isActive
                      ? activeFilterStyles[filter.value]
                      : filterStyles[filter.value]
                  }`}
                  href={
                    filter.value === "ALL"
                      ? createAdminOrdersHref(null, 1, search)
                      : createAdminOrdersHref(filter.value, 1, search)
                  }
                  key={filter.value}
                  style={
                    isActive && filter.value === "ALL"
                      ? {
                          backgroundColor: "#C5164E",
                          borderColor: "#C5164E",
                          color: "#ffffff",
                        }
                      : undefined
                  }
                >
                  {filter.label}
                </Link>
              );
            })}
          </div>
        </section>

        <section className="mb-6 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-rose-100 bg-white p-4 shadow-sm">
            <p className="text-sm text-zinc-500">Total pesanan tampil</p>
            <p className="mt-1 text-2xl font-bold">{orders.length}</p>
          </div>

          <div className="rounded-lg border border-rose-100 bg-white p-4 shadow-sm">
            <p className="text-sm text-zinc-500">Total nilai pesanan</p>
            <p className="mt-1 text-2xl font-bold">
              {formatRupiah(totalRevenue)}
            </p>
          </div>
        </section>

        {orders.length === 0 ? (
          <section className="rounded-lg border border-rose-100 bg-white p-6 text-center shadow-sm">
            <p className="font-semibold">Belum ada pesanan</p>
            <p className="mt-1 text-sm text-zinc-500">
              Pesanan customer akan muncul di halaman ini.
            </p>
          </section>
        ) : (
          <>
            <section className="space-y-3">
              {orders.map((order) => (
                <article
                  className="rounded-lg border border-rose-100 bg-white p-4 shadow-sm"
                  key={order.id}
                >
                <div className="flex flex-col gap-3 border-b border-rose-50 pb-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-bold">{order.orderNumber}</h2>
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-semibold ${
                          statusStyles[order.status] ??
                          "bg-zinc-100 text-zinc-700"
                        }`}
                      >
                        {statusLabels[order.status] ?? order.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-zinc-500">
                      {formatDate(order.createdAt)}
                    </p>
                  </div>

                  <p className="text-lg font-bold">
                    {formatRupiah(order.total)}
                  </p>
                </div>

                <div className="mt-3 grid gap-4 md:grid-cols-[240px_1fr]">
                  <div className="text-sm">
                    <p className="font-semibold">{order.customerName}</p>
                    <p className="text-zinc-500">{order.customerPhone}</p>
                    {order.notes ? (
                      <p className="mt-2 rounded-md bg-zinc-50 px-3 py-2 text-zinc-600">
                        {order.notes}
                      </p>
                    ) : null}
                    {order.cancellationReason ? (
                      <p className="mt-2 rounded-md bg-rose-50 px-3 py-2 text-[#C5164E]">
                        Alasan batal: {order.cancellationReason}
                      </p>
                    ) : null}
                    <div className="mt-3">
                      <OrderStatusSelect
                        orderId={order.id}
                        currentStatus={order.status}
                      />
                    </div>
                    {order.status !== "COMPLETED" &&
                    order.status !== "CANCELLED" ? (
                      <div className="mt-2">
                        <CancelOrderButton orderId={order.id} />
                      </div>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    {order.items.map((item) => (
                      <div
                        className="flex items-center justify-between gap-3 text-sm"
                        key={item.id}
                      >
                        <div>
                          <p className="font-medium">{item.productName}</p>
                          <p className="text-zinc-500">
                            {item.quantity} x {formatRupiah(item.price)}
                          </p>
                        </div>
                        <p className="font-semibold">
                          {formatRupiah(item.subtotal)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
                </article>
              ))}
            </section>

            {totalPages > 1 ? (
              <nav
                aria-label="Pagination pesanan"
                className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-100 bg-white p-3 shadow-sm"
              >
                <p className="text-sm text-zinc-500">
                  Halaman {visiblePage} dari {totalPages}
                </p>

                <div className="flex flex-wrap gap-2">
                  <Link
                    aria-disabled={visiblePage === 1}
                    className={`rounded-md border px-3 py-2 text-sm font-semibold ${
                      visiblePage === 1
                        ? "pointer-events-none border-zinc-200 text-zinc-300"
                        : "border-rose-200 text-[#C5164E] hover:bg-rose-50"
                    }`}
                    href={createAdminOrdersHref(
                      selectedStatus,
                      Math.max(1, visiblePage - 1),
                      search,
                    )}
                  >
                    Sebelumnya
                  </Link>

                  {paginationPages.map((pageNumber) => (
                    <Link
                      className={`rounded-md border px-3 py-2 text-sm font-semibold ${
                        pageNumber === visiblePage
                          ? "border-[#C5164E] bg-[#C5164E] text-white"
                          : "border-rose-200 text-[#C5164E] hover:bg-rose-50"
                      }`}
                      href={createAdminOrdersHref(
                        selectedStatus,
                        pageNumber,
                        search,
                      )}
                      key={pageNumber}
                      style={
                        pageNumber === visiblePage
                          ? {
                              backgroundColor: "#C5164E",
                              borderColor: "#C5164E",
                              color: "#ffffff",
                            }
                          : undefined
                      }
                    >
                      {pageNumber}
                    </Link>
                  ))}

                  <Link
                    aria-disabled={visiblePage === totalPages}
                    className={`rounded-md border px-3 py-2 text-sm font-semibold ${
                      visiblePage === totalPages
                        ? "pointer-events-none border-zinc-200 text-zinc-300"
                        : "border-rose-200 text-[#C5164E] hover:bg-rose-50"
                    }`}
                    href={createAdminOrdersHref(
                      selectedStatus,
                      Math.min(totalPages, visiblePage + 1),
                      search,
                    )}
                  >
                    Berikutnya
                  </Link>
                </div>
              </nav>
            ) : null}
          </>
        )}
      </div>
    </main>
  );
}
