import { prisma } from "@/lib/prisma";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { MerchantClient } from "./merchant-client";

export default async function MerchantsPage() {
  const merchants = await prisma.merchant.findMany({
    orderBy: {
      createdAt: "desc",
    },
    include: {
      _count: {
        select: {
          products: true,
        },
      },
    },
  });

  return (
    <DashboardShell>
      <MerchantClient merchants={merchants} />
    </DashboardShell>
  );
}
