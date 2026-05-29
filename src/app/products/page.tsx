import { prisma } from "@/lib/prisma";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ProductClient } from "./product-client";

export default async function ProductsPage() {
  const products = await prisma.product.findMany({
    orderBy: {
      createdAt: "desc",
    },
    include: {
      merchant: true,
    },
  });

  return (
    <DashboardShell>
      <ProductClient products={products} />
    </DashboardShell>
  );
}
