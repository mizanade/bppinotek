"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { OrderStatus } from "@/generated/prisma/client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/select";

type SerializedMerchant = {
  id: string;
  ionProviderId: string;
  name: string;
  shortDesc: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
};

type SerializedProduct = {
  id: string;
  merchantId: string;
  name: string;
  shortDesc: string;
  longDesc: string | null;
  category: string;
  sku: string;
  price: number;
  stock: number;
  weightGram: number;
  imageUrl: string;
  logisticsServiceType: string;
  countryOfOrigin: string;
  ageRestricted: boolean;
  status: string;
  ionCatalogId: string | null;
  ionResourceId: string | null;
  ionOfferId: string | null;
  lastPublishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  merchant: SerializedMerchant;
};

type SerializedOrderItem = {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  price: number;
  createdAt: string;
  product: SerializedProduct;
};

type SerializedOrder = {
  id: string;
  externalOrderId: string | null;
  transactionId: string | null;
  buyerName: string | null;
  buyerPhone: string | null;
  buyerEmail: string | null;
  buyerAddress: string | null;
  totalAmount: number;
  status: OrderStatus;
  rawPayload: unknown;
  createdAt: string;
  updatedAt: string;
  items: SerializedOrderItem[];
};

type OrdersClientProps = {
  orders: SerializedOrder[];
};

const orderStatuses: OrderStatus[] = [
  "CREATED",
  "CONFIRMED",
  "PACKING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function getStatusVariant(status: string) {
  switch (status) {
    case "DELIVERED":
      return "success";
    case "CONFIRMED":
      return "blue";
    case "PACKING":
      return "warning";
    case "SHIPPED":
      return "blue";
    case "CANCELLED":
      return "danger";
    case "CREATED":
      return "default";
    default:
      return "default";
  }
}

export function OrdersClient({ orders }: OrdersClientProps) {
  const router = useRouter();

  const [updatingOrderId, setUpdatingOrderId] = useState("");
  const [selectedStatuses, setSelectedStatuses] = useState<Record<string, OrderStatus>>({});
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const stats = useMemo(() => {
    return {
      total: orders.length,
      confirmed: orders.filter((order) => order.status === "CONFIRMED").length,
      packing: orders.filter((order) => order.status === "PACKING").length,
      delivered: orders.filter((order) => order.status === "DELIVERED").length,
    };
  }, [orders]);

  function getSelectedStatus(order: SerializedOrder) {
    return selectedStatuses[order.id] || order.status;
  }

  function setOrderStatus(orderId: string, status: OrderStatus) {
    setSelectedStatuses((current) => ({
      ...current,
      [orderId]: status,
    }));
  }

  async function handleUpdateStatus(order: SerializedOrder) {
    const nextStatus = getSelectedStatus(order);

    setUpdatingOrderId(order.id);
    setSuccessMessage("");
    setErrorMessage("");

    try {
      const response = await fetch(`/api/orders/${order.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: nextStatus,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setErrorMessage(result.message || "Gagal update status order");
        return;
      }

      setSuccessMessage(`Status order berhasil diubah menjadi ${nextStatus}`);
      router.refresh();
    } catch (error) {
      console.error(error);
      setErrorMessage("Terjadi kesalahan saat update status order");
    } finally {
      setUpdatingOrderId("");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-medium text-[#3285e6]">
            Order Management
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-950">
            Orders
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">
            Pantau order dari flow confirm/on_confirm dan update status fulfillment
            untuk kebutuhan on_status.
          </p>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-700">
          Total order: <span className="font-bold">{orders.length}</span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-5">
          <p className="text-sm text-slate-500">Total Orders</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{stats.total}</p>
        </Card>

        <Card className="p-5">
          <p className="text-sm text-slate-500">Confirmed</p>
          <p className="mt-2 text-3xl font-bold text-[#3285e6]">
            {stats.confirmed}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-sm text-slate-500">Packing</p>
          <p className="mt-2 text-3xl font-bold text-amber-500">
            {stats.packing}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-sm text-slate-500">Delivered</p>
          <p className="mt-2 text-3xl font-bold text-green-600">
            {stats.delivered}
          </p>
        </Card>
      </div>

      {successMessage ? (
        <div className="rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {successMessage}
        </div>
      ) : null}

      {errorMessage ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMessage}
        </div>
      ) : null}

      <Card className="p-5">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-slate-950">
            Daftar Order
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Order yang dibuat dari endpoint confirm/on_confirm.
          </p>
        </div>

        {orders.length === 0 ? (
          <EmptyState
            title="Belum ada order"
            description="Order akan muncul setelah flow confirm/on_confirm berhasil dijalankan."
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-950">
                        {order.externalOrderId || order.id}
                      </h3>
                      <Badge variant={getStatusVariant(order.status)}>
                        {order.status}
                      </Badge>
                    </div>

                    <div className="grid gap-2 text-sm text-slate-600 md:grid-cols-2">
                      <div>
                        <span className="text-slate-400">Buyer:</span>{" "}
                        <span className="font-medium text-slate-700">
                          {order.buyerName || "Unknown Buyer"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">Phone:</span>{" "}
                        {order.buyerPhone || "-"}
                      </div>
                      <div>
                        <span className="text-slate-400">Transaction:</span>{" "}
                        <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">
                          {order.transactionId || "-"}
                        </code>
                      </div>
                      <div>
                        <span className="text-slate-400">Created:</span>{" "}
                        {formatDate(order.createdAt)}
                      </div>
                    </div>

                    {order.buyerAddress ? (
                      <p className="max-w-3xl text-sm text-slate-500">
                        <span className="font-medium text-slate-600">
                          Address:
                        </span>{" "}
                        {order.buyerAddress}
                      </p>
                    ) : null}
                  </div>

                  <div className="min-w-[220px] rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs uppercase tracking-wide text-slate-400">
                      Total Amount
                    </p>
                    <p className="mt-1 text-xl font-bold text-slate-950">
                      {formatRupiah(order.totalAmount)}
                    </p>

                    <div className="mt-4 space-y-2">
                      <label className="block text-xs font-medium text-slate-500">
                        Update Status
                      </label>
                      <Select
                        value={getSelectedStatus(order)}
                        onChange={(event) =>
                          setOrderStatus(order.id, event.target.value as OrderStatus)
                        }
                      >
                        {orderStatuses.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </Select>

                      <Button
                        type="button"
                        className="w-full"
                        disabled={updatingOrderId === order.id}
                        onClick={() => handleUpdateStatus(order)}
                      >
                        {updatingOrderId === order.id
                          ? "Updating..."
                          : "Update Status"}
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4">
                  <p className="mb-3 text-sm font-semibold text-slate-800">
                    Items
                  </p>

                  <div className="grid gap-3">
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3"
                      >
                        <div className="h-14 w-14 overflow-hidden rounded-xl border border-slate-200 bg-white">
                          <img
                            src={item.product.imageUrl}
                            alt={item.product.name}
                            className="h-full w-full object-cover"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-slate-900">
                            {item.product.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            SKU: {item.product.sku} • Merchant:{" "}
                            {item.product.merchant.name}
                          </p>
                        </div>

                        <div className="text-right text-sm">
                          <p className="font-semibold text-slate-900">
                            {formatRupiah(item.price)}
                          </p>
                          <p className="text-xs text-slate-500">
                            Qty: {item.quantity}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 rounded-xl bg-blue-50 px-4 py-3 text-xs text-blue-700">
                  Untuk cek status dari sisi BAP, gunakan POST /api/ion/status
                  dengan contract.id:{" "}
                  <code className="font-semibold">
                    {order.externalOrderId || order.id}
                  </code>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
