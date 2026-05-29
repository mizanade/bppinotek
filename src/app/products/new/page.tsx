import Link from "next/link";

import { prisma } from "@/lib/prisma";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProductNewClient } from "./product-new-client";

export default async function NewProductPage() {
  const merchants = await prisma.merchant.findMany({
    where: {
      status: "ACTIVE",
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const content = merchants.length === 0 ? (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-[#3285e6]">
          Product Management
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-950">
          Tambah Produk
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-500">
          Tambahkan produk fashion UMKM untuk dipublish ke katalog ION.
        </p>
      </div>

      <Card className="p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-2xl">
          🏪
        </div>
        <h2 className="mt-4 text-lg font-semibold text-slate-950">
          Belum ada merchant aktif
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
          Kamu perlu menambahkan UMKM/merchant terlebih dahulu sebelum membuat
          produk.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/merchants">
            <Button>Tambah Merchant</Button>
          </Link>
          <Link href="/products">
            <Button variant="secondary">Kembali ke Products</Button>
          </Link>
        </div>
      </Card>
    </div>
  ) : (
    <ProductNewClient merchants={merchants} />
  );

  return (
    <DashboardShell>
      {content}
    </DashboardShell>
  );
}
