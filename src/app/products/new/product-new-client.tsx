"use client";

import { ChangeEvent, FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Merchant } from "@/generated/prisma/client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";

type ProductNewClientProps = {
  merchants: Merchant[];
};

const initialForm = {
  merchantId: "",
  name: "",
  shortDesc: "",
  longDesc: "",
  sku: "",
  price: "",
  stock: "10",
  weightGram: "500",
  logisticsServiceType: "DOMESTIC_SURFACE",
  countryOfOrigin: "IDN",
  ageRestricted: "false",
};

function formatFileSize(bytes: number) {
  const mb = bytes / 1024 / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function ProductNewClient({ merchants }: ProductNewClientProps) {
  const router = useRouter();

  const [form, setForm] = useState({
    ...initialForm,
    merchantId: merchants[0]?.id || "",
  });

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const selectedMerchant = useMemo(() => {
    return merchants.find((merchant) => merchant.id === form.merchantId);
  }, [merchants, form.merchantId]);

  function updateField(field: keyof typeof initialForm, value: string) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0];

    setErrorMessage("");

    if (!selectedFile) {
      setFile(null);
      setPreviewUrl("");
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(selectedFile.type)) {
      setErrorMessage("Format gambar harus JPG, PNG, atau WEBP.");
      setFile(null);
      setPreviewUrl("");
      return;
    }

    const maxSize = 5 * 1024 * 1024;

    if (selectedFile.size > maxSize) {
      setErrorMessage("Ukuran gambar maksimal 5MB.");
      setFile(null);
      setPreviewUrl("");
      return;
    }

    setFile(selectedFile);
    setPreviewUrl(URL.createObjectURL(selectedFile));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setErrorMessage("");

    if (!file) {
      setErrorMessage("Foto produk wajib diupload.");
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();

      formData.append("merchantId", form.merchantId);
      formData.append("name", form.name);
      formData.append("shortDesc", form.shortDesc);
      formData.append("longDesc", form.longDesc);
      formData.append("sku", form.sku);
      formData.append("price", form.price);
      formData.append("stock", form.stock);
      formData.append("weightGram", form.weightGram);
      formData.append("logisticsServiceType", form.logisticsServiceType);
      formData.append("countryOfOrigin", form.countryOfOrigin);
      formData.append("ageRestricted", form.ageRestricted);
      formData.append("file", file);

      const response = await fetch("/api/products/with-image", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        setErrorMessage(result.message || "Gagal membuat produk");
        return;
      }

      router.push("/products");
      router.refresh();
    } catch (error) {
      console.error(error);
      setErrorMessage("Terjadi kesalahan saat membuat produk");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-medium text-[#3285e6]">
            Product Management
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-950">
            Tambah Produk
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">
            Tambahkan produk fashion UMKM, upload foto, lalu publish ke katalog
            ION dari halaman products.
          </p>
        </div>

        <Link href="/products">
          <Button variant="secondary">Kembali</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card className="p-5">
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-slate-950">
                Informasi Produk
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Data ini akan digunakan untuk membuat resource dan offer di katalog ION.
              </p>
            </div>

            <div className="grid gap-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Merchant / UMKM
                </label>
                <Select
                  value={form.merchantId}
                  onChange={(event) =>
                    updateField("merchantId", event.target.value)
                  }
                  required
                >
                  {merchants.map((merchant) => (
                    <option key={merchant.id} value={merchant.id}>
                      {merchant.name}
                    </option>
                  ))}
                </Select>

                {selectedMerchant ? (
                  <p className="mt-1 text-xs text-slate-400">
                    Provider ID: {selectedMerchant.ionProviderId}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Nama Produk
                </label>
                <Input
                  value={form.name}
                  onChange={(event) => updateField("name", event.target.value)}
                  placeholder="Kemeja Batik INOTEK"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Deskripsi Singkat
                </label>
                <Input
                  value={form.shortDesc}
                  onChange={(event) =>
                    updateField("shortDesc", event.target.value)
                  }
                  placeholder="Kemeja batik fashion UMKM binaan INOTEK"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Deskripsi Panjang
                </label>
                <Textarea
                  value={form.longDesc}
                  onChange={(event) =>
                    updateField("longDesc", event.target.value)
                  }
                  placeholder="Ceritakan detail produk, bahan, kegunaan, dan keunggulannya."
                  rows={4}
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    SKU
                  </label>
                  <Input
                    value={form.sku}
                    onChange={(event) => updateField("sku", event.target.value)}
                    placeholder="KEMEJA-BATIK-001"
                  />
                  <p className="mt-1 text-xs text-slate-400">
                    Jika kosong, sistem akan generate otomatis.
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Harga
                  </label>
                  <Input
                    value={form.price}
                    onChange={(event) => updateField("price", event.target.value)}
                    placeholder="150000"
                    type="number"
                    min="1"
                    required
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Stok
                  </label>
                  <Input
                    value={form.stock}
                    onChange={(event) => updateField("stock", event.target.value)}
                    type="number"
                    min="0"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Berat gram
                  </label>
                  <Input
                    value={form.weightGram}
                    onChange={(event) =>
                      updateField("weightGram", event.target.value)
                    }
                    type="number"
                    min="1"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Negara Asal
                  </label>
                  <Input
                    value={form.countryOfOrigin}
                    onChange={(event) =>
                      updateField("countryOfOrigin", event.target.value)
                    }
                    placeholder="IDN"
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Logistics Service Type
                  </label>
                  <Select
                    value={form.logisticsServiceType}
                    onChange={(event) =>
                      updateField("logisticsServiceType", event.target.value)
                    }
                  >
                    <option value="DOMESTIC_SURFACE">DOMESTIC_SURFACE</option>
                    <option value="HYPERLOCAL">HYPERLOCAL</option>
                  </Select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Age Restricted
                  </label>
                  <Select
                    value={form.ageRestricted}
                    onChange={(event) =>
                      updateField("ageRestricted", event.target.value)
                    }
                  >
                    <option value="false">No</option>
                    <option value="true">Yes</option>
                  </Select>
                </div>
              </div>
            </div>
          </Card>

          {errorMessage ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorMessage}
            </div>
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            <Link href="/products">
              <Button type="button" variant="secondary">
                Batal
              </Button>
            </Link>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Menyimpan..." : "Simpan Produk"}
            </Button>
          </div>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-slate-950">
                Foto Produk
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Foto akan diupload ke Cloudinary dan URL-nya masuk ke katalog ION.
              </p>
            </div>

            <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-4 text-center hover:border-[#3285e6] hover:bg-blue-50">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />

              {previewUrl ? (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <img
                    src={previewUrl}
                    alt="Preview produk"
                    className="h-64 w-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex h-64 flex-col items-center justify-center rounded-xl bg-white">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-2xl">
                    📷
                  </div>
                  <p className="mt-4 text-sm font-semibold text-slate-800">
                    Upload foto produk
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    JPG, PNG, atau WEBP. Maksimal 5MB.
                  </p>
                </div>
              )}
            </label>

            {file ? (
              <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                <div className="font-medium text-slate-800">{file.name}</div>
                <div className="mt-1 text-xs text-slate-500">
                  {file.type} • {formatFileSize(file.size)}
                </div>
              </div>
            ) : null}
          </Card>

          <Card className="border-blue-100 bg-blue-50 p-5">
            <h3 className="font-semibold text-blue-900">MVP Note</h3>
            <p className="mt-2 text-sm text-blue-700">
              Setelah produk tersimpan, status awalnya DRAFT. Kamu bisa publish
              produk ke ION dari halaman Products.
            </p>
          </Card>
        </div>
      </form>
    </div>
  );
}
