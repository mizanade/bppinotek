import { prisma } from "@/lib/prisma";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { OrdersClient } from "./orders-client";

export default async function OrdersPage() {
  const orders = await prisma.order.findMany({
    orderBy: {
      createdAt: "desc",
    },
    include: {
      items: {
        include: {
          product: {
            include: {
              merchant: true,
            },
          },
        },
      },
    },
  });

  const serializedOrders = orders.map((order) => ({
    ...order,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    rawPayload: order.rawPayload as unknown,
    items: order.items.map((item) => ({
      ...item,
      createdAt: item.createdAt.toISOString(),
      product: {
        ...item.product,
        createdAt: item.product.createdAt.toISOString(),
        updatedAt: item.product.updatedAt.toISOString(),
        lastPublishedAt: item.product.lastPublishedAt
          ? item.product.lastPublishedAt.toISOString()
          : null,
        merchant: {
          ...item.product.merchant,
          createdAt: item.product.merchant.createdAt.toISOString(),
          updatedAt: item.product.merchant.updatedAt.toISOString(),
        },
      },
    })),
  }));

  return (
    <DashboardShell>
      <OrdersClient orders={serializedOrders} />
    </DashboardShell>
  );
}
