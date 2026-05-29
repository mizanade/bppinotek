"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import type { Merchant } from "@/generated/prisma/client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/ui/empty-state";

type MerchantWithCount = Merchant & {
  _count: {
    products: number;
  };
};

type MerchantClientProps = {
  merchants: MerchantWithCount[];
};

const initialForm = {
  ionProviderId: "",
  name: "",
  shortDesc: "",
  email: "",
  phone: "",
  address: "",
};

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function MerchantClient({ merchants }: MerchantClientProps) {
  const router = useRouter();

  const [form, setForm] = useState(initialForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  function updateField(field: keyof typeof initialForm, value: string) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setIsSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response = await fetch("/api/merchants", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok) {
        setErrorMessage(result.message || "Gagal menambahkan merchant");
        return;
      }

      setForm(initialForm);
      setSuccessMessage("Merchant berhasil ditambahkan");
      router.refresh();
    } catch (error) {
      console.error(error);
      setErrorMessage("Terjadi kesalahan saat menambahkan merchant");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-medium text-[#3285e6]">Provider Management</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-950">
            Merchants / UMKM
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">
            Kelola UMKM binaan INOTEK Foundation sebagai provider katalog ION.
            Data ini akan digunakan sebagai provider saat produk dipublish ke network.
          </p>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-700">
          Total merchant: <span className="font-bold">{merchants.length}</span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
        <Card className="p-5">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-slate-950">
              Tambah UMKM
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Buat provider baru untuk produk UMKM.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                ION Provider ID
              </label>
              <Input
                value={form.ionProviderId}
                onChange={(event) =>
                  updateField("ionProviderId", event.target.value)
                }
                placeholder="provider-fashion-inotek-001"
              />
              <p className="mt-1 text-xs text-slate-400">
                Opsional. Jika kosong, sistem akan generate otomatis.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Nama UMKM
              </label>
              <Input
                value={form.name}
                onChange={(event) => updateField("name", event.target.value)}
                placeholder="Fashion UMKM INOTEK"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Deskripsi Singkat
              </label>
              <Textarea
                value={form.shortDesc}
                onChange={(event) =>
                  updateField("shortDesc", event.target.value)
                }
                placeholder="UMKM fashion binaan INOTEK Foundation"
                rows={3}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Email
                </label>
                <Input
                  value={form.email}
                  onChange={(event) => updateField("email", event.target.value)}
                  placeholder="cs@inotek.org"
                  type="email"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Telepon
                </label>
                <Input
                  value={form.phone}
                  onChange={(event) => updateField("phone", event.target.value)}
                  placeholder="08001234567"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Alamat
              </label>
              <Textarea
                value={form.address}
                onChange={(event) => updateField("address", event.target.value)}
                placeholder="Malang, Jawa Timur, Indonesia"
                rows={3}
              />
            </div>

            {errorMessage ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {errorMessage}
              </div>
            ) : null}

            {successMessage ? (
              <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                {successMessage}
              </div>
            ) : null}

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? "Menyimpan..." : "Simpan Merchant"}
            </Button>
          </form>
        </Card>

        <Card className="p-5">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">
                Daftar UMKM
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Provider yang siap digunakan untuk publish katalog.
              </p>
            </div>
          </div>

          {merchants.length === 0 ? (
            <EmptyState
              title="Belum ada merchant"
              description="Tambahkan UMKM pertama untuk mulai membuat katalog produk."
            />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Merchant</th>
                      <th className="px-4 py-3">Provider ID</th>
                      <th className="px-4 py-3">Produk</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Dibuat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {merchants.map((merchant) => (
                      <tr key={merchant.id} className="hover:bg-slate-50">
                        <td className="px-4 py-4">
                          <div className="font-semibold text-slate-950">
                            {merchant.name}
                          </div>
                          <div className="mt-1 max-w-xs truncate text-xs text-slate-500">
                            {merchant.shortDesc || "Tidak ada deskripsi"}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <code className="rounded-lg bg-slate-100 px-2 py-1 text-xs text-slate-700">
                            {merchant.ionProviderId}
                          </code>
                        </td>
                        <td className="px-4 py-4 text-slate-700">
                          {merchant._count.products} produk
                        </td>
                        <td className="px-4 py-4">
                          <Badge
                            variant={
                              merchant.status === "ACTIVE"
                                ? "success"
                                : "warning"
                            }
                          >
                            {merchant.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-4 text-slate-500">
                          {formatDate(merchant.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
