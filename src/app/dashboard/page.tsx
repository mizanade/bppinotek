import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getDashboardStats } from "@/lib/dashboard";

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

function statusBadgeVariant(
  status: string
): "success" | "warning" | "danger" | "blue" | "default" {
  switch (status) {
    case "PUBLISHED":
    case "DELIVERED":
      return "success";
    case "DRAFT":
    case "PACKING":
      return "warning";
    case "CANCELLED":
      return "danger";
    case "CONFIRMED":
    case "SHIPPED":
      return "blue";
    default:
      return "default";
  }
}

export default async function DashboardPage() {
  const { stats, recentProducts, recentOrders } =
    await getDashboardStats();

  const statCards = [
    { label: "Total Merchants", value: stats.totalMerchants, color: "text-[#3285e6]" },
    { label: "Active Merchants", value: stats.activeMerchants, color: "text-green-600" },
    { label: "Total Products", value: stats.totalProducts, color: "text-[#3285e6]" },
    { label: "Published", value: stats.publishedProducts, color: "text-purple-600" },
    { label: "Draft", value: stats.draftProducts, color: "text-yellow-600" },
    { label: "Total Orders", value: stats.totalOrders, color: "text-[#3285e6]" },
    { label: "Confirmed", value: stats.confirmedOrders, color: "text-blue-600" },
    { label: "Delivered", value: stats.deliveredOrders, color: "text-green-600" },
  ];

  return (
    <DashboardShell>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#172033]">INOTEK BPP Dashboard</h1>
        <p className="text-sm text-[#667085] mt-1">
          Kelola katalog UMKM, publish produk ke ION, dan pantau order.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map((stat) => (
          <Card key={stat.label}>
            <p className="text-sm text-[#667085]">{stat.label}</p>
            <p className={`text-3xl font-bold mt-1 ${stat.color}`}>
              {stat.value}
            </p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-0">
          <div className="p-6 border-b border-[#e5e7eb]">
            <h2 className="text-base font-semibold text-[#172033]">
              Recent Products
            </h2>
          </div>
          {recentProducts.length === 0 ? (
            <div className="p-6 text-center text-sm text-[#667085]">
              Belum ada data. Mulai dengan menambahkan merchant dan produk.
            </div>
          ) : (
            <div className="divide-y divide-[#e5e7eb]">
              {recentProducts.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center gap-4 p-4"
                >
                  <div className="w-12 h-12 rounded-xl bg-gray-100 overflow-hidden shrink-0">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-[#667085]">
                        No img
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#172033] truncate">
                      {product.name}
                    </p>
                    <p className="text-xs text-[#667085]">
                      {product.sku} &middot; {product.merchant.name}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-medium text-[#172033]">
                      {formatRupiah(product.price)}
                    </p>
                    <Badge variant={statusBadgeVariant(product.status)}>
                      {product.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-0">
          <div className="p-6 border-b border-[#e5e7eb]">
            <h2 className="text-base font-semibold text-[#172033]">
              Recent Orders
            </h2>
          </div>
          {recentOrders.length === 0 ? (
            <div className="p-6 text-center text-sm text-[#667085]">
              Belum ada data. Mulai dengan menambahkan merchant dan produk.
            </div>
          ) : (
            <div className="divide-y divide-[#e5e7eb]">
              {recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between p-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#172033] truncate">
                      {order.externalOrderId || order.id}
                    </p>
                    <p className="text-xs text-[#667085]">
                      {order.buyerName || "Unknown"} &middot;{" "}
                      {formatDate(new Date(order.createdAt))}
                    </p>
                  </div>
                  <div className="text-right shrink-0 ml-4">
                    <p className="text-sm font-medium text-[#172033]">
                      {formatRupiah(order.totalAmount)}
                    </p>
                    <Badge variant={statusBadgeVariant(order.status)}>
                      {order.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </DashboardShell>
  );
}
