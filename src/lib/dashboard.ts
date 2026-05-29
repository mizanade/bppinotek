import { prisma } from "@/lib/prisma";

export async function getDashboardStats() {
  const [
    totalMerchants,
    activeMerchants,
    totalProducts,
    publishedProducts,
    draftProducts,
    totalOrders,
    confirmedOrders,
    deliveredOrders,
    recentProducts,
    recentOrders,
  ] = await Promise.all([
    prisma.merchant.count(),
    prisma.merchant.count({
      where: {
        status: "ACTIVE",
      },
    }),
    prisma.product.count(),
    prisma.product.count({
      where: {
        status: "PUBLISHED",
      },
    }),
    prisma.product.count({
      where: {
        status: "DRAFT",
      },
    }),
    prisma.order.count(),
    prisma.order.count({
      where: {
        status: "CONFIRMED",
      },
    }),
    prisma.order.count({
      where: {
        status: "DELIVERED",
      },
    }),
    prisma.product.findMany({
      take: 5,
      orderBy: {
        createdAt: "desc",
      },
      include: {
        merchant: true,
      },
    }),
    prisma.order.findMany({
      take: 5,
      orderBy: {
        createdAt: "desc",
      },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    }),
  ]);

  return {
    stats: {
      totalMerchants,
      activeMerchants,
      totalProducts,
      publishedProducts,
      draftProducts,
      totalOrders,
      confirmedOrders,
      deliveredOrders,
    },
    recentProducts,
    recentOrders,
  };
}
