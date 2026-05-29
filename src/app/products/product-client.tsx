"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Merchant, Product } from "@/generated/prisma/client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

type ProductWithMerchant = Product & {
  merchant: Merchant;
};

type ProductClientProps = {
  products: ProductWithMerchant[];
};

const statusFilters = ["ALL", "DRAFT", "PUBLISHED", "ARCHIVED"] as const;

type StatusFilter = (typeof statusFilters)[number];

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
  }).format(new Date(value));
}

function getStatusVariant(status: string) {
  switch (status) {
    case "PUBLISHED":
      return "success";
    case "DRAFT":
      return "warning";
    case "ARCHIVED":
      return "default";
    default:
      return "default";
  }
}

function needsRepublish(product: Product) {
  return (
    product.status === "PUBLISHED" &&
    product.lastPublishedAt &&
    new Date(product.updatedAt).getTime() >
      new Date(product.lastPublishedAt).getTime()
  );
}

function getActionProductId(
  productId: string,
  publishingId: string,
  archivingId: string,
  deletingId: string
) {
  if (publishingId === productId) return "publishing";
  if (archivingId === productId) return "archiving";
  if (deletingId === productId) return "deleting";
  return null;
}

export function ProductClient({ products }: ProductClientProps) {
  const router = useRouter();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [publishingProductId, setPublishingProductId] = useState("");
  const [archivingProductId, setArchivingProductId] = useState("");
  const [deletingProductId, setDeletingProductId] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [debugMessage, setDebugMessage] = useState("");

  async function handlePublish(productId: string) {
    setPublishingProductId(productId);
    setSuccessMessage("");
    setErrorMessage("");
    setDebugMessage("");

    try {
      const response = await fetch(`/api/products/${productId}/publish`, {
        method: "POST",
      });

      const result = await response.json();

      if (!response.ok || !result.ack) {
        setErrorMessage(result.message || "Gagal publish product ke ION");

        const onixBody = result.onix?.body
          ? JSON.stringify(result.onix.body, null, 2)
          : "";

        const onixRaw = result.onix?.raw || "";

        setDebugMessage(onixBody || onixRaw || "");
        return;
      }

      setSuccessMessage("Product berhasil dipublish ke ION.");
      router.refresh();
    } catch (error) {
      console.error(error);
      setErrorMessage("Terjadi kesalahan saat publish product.");
    } finally {
      setPublishingProductId("");
    }
  }

  async function handleArchive(productId: string) {
    if (
      !window.confirm(
        "Archive produk ini dari katalog ION? Produk akan menjadi OUT_OF_STOCK."
      )
    ) {
      return;
    }

    setArchivingProductId(productId);
    setSuccessMessage("");
    setErrorMessage("");
    setDebugMessage("");

    try {
      const response = await fetch(`/api/products/${productId}/archive`, {
        method: "POST",
      });

      const result = await response.json();

      if (!response.ok || !result.archived) {
        setErrorMessage(result.message || "Gagal archive product");

        const onixBody = result.onix?.body
          ? JSON.stringify(result.onix.body, null, 2)
          : "";

        setDebugMessage(onixBody || "");
        return;
      }

      setSuccessMessage("Product berhasil diarchive.");
      router.refresh();
    } catch (error) {
      console.error(error);
      setErrorMessage("Terjadi kesalahan saat archive product.");
    } finally {
      setArchivingProductId("");
    }
  }

  async function handleDelete(productId: string) {
    if (
      !window.confirm(
        "Hapus produk ini? Aksi ini tidak bisa dibatalkan."
      )
    ) {
      return;
    }

    setDeletingProductId(productId);
    setSuccessMessage("");
    setErrorMessage("");
    setDebugMessage("");

    try {
      const response = await fetch(`/api/products/${productId}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        setErrorMessage(result.message || "Gagal hapus product");
        return;
      }

      setSuccessMessage("Product berhasil dihapus.");
      router.refresh();
    } catch (error) {
      console.error(error);
      setErrorMessage("Terjadi kesalahan saat hapus product.");
    } finally {
      setDeletingProductId("");
    }
  }

  const filteredProducts = useMemo(() => {
    if (statusFilter === "ALL") {
      return products;
    }

    return products.filter((product) => product.status === statusFilter);
  }, [products, statusFilter]);

  const publishedCount = products.filter(
    (product) => product.status === "PUBLISHED"
  ).length;

  const draftCount = products.filter(
    (product) => product.status === "DRAFT"
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-medium text-[#3285e6]">
            Catalog Management
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-950">
            Products
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">
            Kelola produk fashion UMKM, cek status publish, dan siapkan katalog
            untuk ION Open Network.
          </p>
        </div>

        <Link href="/products/new">
          <Button>Tambah Produk</Button>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm text-slate-500">Total Produk</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">
            {products.length}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-sm text-slate-500">Published</p>
          <p className="mt-2 text-3xl font-bold text-[#3285e6]">
            {publishedCount}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-sm text-slate-500">Draft</p>
          <p className="mt-2 text-3xl font-bold text-amber-500">
            {draftCount}
          </p>
        </Card>
      </div>

      <Card className="p-5">
        <div className="mb-5 flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">
              Daftar Produk
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Produk yang tersimpan di BPP dan siap dipublish ke ION.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {statusFilters.map((status) => {
              const isActive = statusFilter === status;

              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={
                    isActive
                      ? "rounded-full bg-[#3285e6] px-4 py-2 text-sm font-semibold text-white shadow-sm"
                      : "rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                  }
                >
                  {status === "ALL" ? "All" : status.charAt(0) + status.slice(1).toLowerCase()}
                </button>
              );
            })}
          </div>
        </div>

        {successMessage ? (
          <div className="mb-5 rounded-2xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-800">
            <div className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-green-200 text-xs font-bold text-green-700">
                ✓
              </span>
              {successMessage}
            </div>
          </div>
        ) : null}

        {errorMessage ? (
          <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800">
            <div className="flex items-start gap-2">
              <span className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-200 text-xs font-bold text-red-700">
                ✕
              </span>
              <div className="flex-1">
                <div className="font-semibold">{errorMessage}</div>
                {debugMessage ? (
                  <pre className="mt-3 max-h-56 overflow-auto rounded-xl bg-white p-3 text-xs text-red-900">
                    {debugMessage}
                  </pre>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        {filteredProducts.length === 0 ? (
          <EmptyState
            title={
              statusFilter === "ALL"
                ? "Belum ada produk"
                : `Belum ada produk dengan status ${statusFilter}`
            }
            description={
              statusFilter === "ALL"
                ? "Tambahkan produk fashion pertama agar bisa dipublish ke katalog ION."
                : "Coba filter lain atau tambah produk baru."
            }
          />
        ) : (
          <div className="space-y-4">
            {filteredProducts.map((product) => {
              const actionState = getActionProductId(
                product.id,
                publishingProductId,
                archivingProductId,
                deletingProductId
              );

              const isPublishing = actionState === "publishing";
              const isArchiving = actionState === "archiving";
              const isDeleting = actionState === "deleting";

              const statusVariant = getStatusVariant(product.status);
              const showNeedsRepublish = needsRepublish(product);

              return (
                <div
                  key={product.id}
                  className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-200 hover:shadow-md"
                >
                  <div className="grid gap-5 lg:grid-cols-[96px_1fr_220px]">
                    {/* Image */}
                    <div className="h-24 w-24 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 lg:h-24 lg:w-24">
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    {/* Product Info */}
                    <div className="min-w-0 space-y-2">
                      <div>
                        <Link
                          href={`/products/${product.id}/edit`}
                          className="font-semibold text-slate-950 hover:text-[#3285e6]"
                        >
                          {product.name}
                        </Link>
                        <p className="mt-0.5 line-clamp-2 text-sm text-slate-500">
                          {product.shortDesc}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                        <span className="font-medium text-slate-600">
                          {product.merchant.name}
                        </span>
                        <span className="hidden sm:inline">•</span>
                        <span>{product.merchant.ionProviderId}</span>
                        <span className="hidden sm:inline">•</span>
                        <code className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-slate-600">
                          {product.sku}
                        </code>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-sm">
                        <span className="font-semibold text-slate-800">
                          {formatRupiah(product.price)}
                        </span>
                        <span className="text-slate-300">|</span>
                        <span className="text-slate-500">
                          Stok:{" "}
                          <span className="font-medium text-slate-700">
                            {product.stock}
                          </span>
                        </span>
                        <span className="hidden text-slate-300 sm:inline">
                          |
                        </span>
                        <span className="text-slate-400">
                          {formatDate(product.createdAt)}
                        </span>
                      </div>
                    </div>

                    {/* Status + Actions */}
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-wrap items-start gap-2">
                        <Badge variant={statusVariant}>
                          {product.status}
                        </Badge>

                        {showNeedsRepublish ? (
                          <Badge variant="warning">
                            Needs republish
                          </Badge>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {/* PUBLISHED actions */}
                        {product.status === "PUBLISHED" ? (
                          <>
                            {showNeedsRepublish ? (
                              <Button
                                type="button"
                                onClick={() =>
                                  handlePublish(product.id)
                                }
                                disabled={isPublishing}
                              >
                                {isPublishing
                                  ? "Publishing..."
                                  : "Republish"}
                              </Button>
                            ) : (
                              <Badge variant="success">Published</Badge>
                            )}

                            <Link
                              href={`/products/${product.id}/edit`}
                            >
                              <Button variant="secondary" type="button">
                                Edit
                              </Button>
                            </Link>

                            <Button
                              type="button"
                              variant="secondary"
                              onClick={() =>
                                handleArchive(product.id)
                              }
                              disabled={isArchiving}
                            >
                              {isArchiving ? "Archiving..." : "Archive"}
                            </Button>
                          </>
                        ) : null}

                        {/* DRAFT / ACTIVE actions */}
                        {product.status !== "PUBLISHED" &&
                        product.status !== "ARCHIVED" ? (
                          <>
                            <Button
                              type="button"
                              onClick={() =>
                                handlePublish(product.id)
                              }
                              disabled={isPublishing}
                            >
                              {isPublishing
                                ? "Publishing..."
                                : "Publish to ION"}
                            </Button>

                            <Link
                              href={`/products/${product.id}/edit`}
                            >
                              <Button variant="secondary" type="button">
                                Edit
                              </Button>
                            </Link>

                            <Button
                              type="button"
                              variant="danger"
                              onClick={() => handleDelete(product.id)}
                              disabled={isDeleting}
                            >
                              {isDeleting ? "Deleting..." : "Delete"}
                            </Button>
                          </>
                        ) : null}

                        {/* ARCHIVED actions */}
                        {product.status === "ARCHIVED" ? (
                          <Link href={`/products/${product.id}/edit`}>
                            <Button variant="secondary" type="button">
                              Edit
                            </Button>
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {/* ION Metadata */}
                  {product.ionCatalogId ||
                  product.ionResourceId ||
                  product.ionOfferId ? (
                    <div className="mt-4 border-t border-slate-100 pt-4">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-medium text-slate-400">
                          ION IDs:
                        </span>
                        {product.ionCatalogId ? (
                          <code className="rounded-lg bg-slate-100 px-2 py-1 font-mono text-slate-600">
                            Catalog: {product.ionCatalogId}
                          </code>
                        ) : null}
                        {product.ionResourceId ? (
                          <code className="rounded-lg bg-slate-100 px-2 py-1 font-mono text-slate-600">
                            Resource: {product.ionResourceId}
                          </code>
                        ) : null}
                        {product.ionOfferId ? (
                          <code className="rounded-lg bg-slate-100 px-2 py-1 font-mono text-slate-600">
                            Offer: {product.ionOfferId}
                          </code>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
