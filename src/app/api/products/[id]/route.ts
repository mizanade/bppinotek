import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { updateProductSchema } from "@/lib/validations/product";

function emptyToNull(value?: string) {
  if (!value) return null;

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : null;
}

function normalizeSku(value: string) {
  return value
    .toUpperCase()
    .trim()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;

    const product = await prisma.product.findUnique({
      where: {
        id,
      },
      include: {
        merchant: true,
      },
    });

    if (!product) {
      return NextResponse.json(
        {
          message: "Product tidak ditemukan",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      data: product,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        message: "Internal server error",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const parsed = updateProductSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          message: "Validation error",
          errors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    const existingProduct = await prisma.product.findUnique({
      where: {
        id,
      },
    });

    if (!existingProduct) {
      return NextResponse.json(
        {
          message: "Product tidak ditemukan",
        },
        { status: 404 }
      );
    }

    if (data.merchantId) {
      const merchant = await prisma.merchant.findUnique({
        where: {
          id: data.merchantId,
        },
      });

      if (!merchant) {
        return NextResponse.json(
          {
            message: "Merchant tidak ditemukan",
          },
          { status: 404 }
        );
      }
    }

    const product = await prisma.product.update({
      where: {
        id,
      },
      data: {
        merchantId: data.merchantId,
        name: data.name?.trim(),
        shortDesc: data.shortDesc?.trim(),
        longDesc:
          data.longDesc === undefined ? undefined : emptyToNull(data.longDesc),
        sku: data.sku ? normalizeSku(data.sku) : undefined,
        price: data.price,
        stock: data.stock,
        weightGram: data.weightGram,
        imageUrl: data.imageUrl?.trim(),
        logisticsServiceType:
          data.logisticsServiceType === undefined
            ? undefined
            : data.logisticsServiceType.trim().length > 0
              ? data.logisticsServiceType.trim()
              : "DOMESTIC_SURFACE",
        countryOfOrigin:
          data.countryOfOrigin === undefined
            ? undefined
            : data.countryOfOrigin.trim().length > 0
              ? data.countryOfOrigin.trim()
              : "IDN",
        ageRestricted: data.ageRestricted,
        status: data.status,
      },
      include: {
        merchant: true,
      },
    });

    return NextResponse.json({
      message: "Product updated successfully",
      data: product,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        {
          message: "SKU sudah digunakan",
        },
        { status: 409 }
      );
    }

    console.error(error);

    return NextResponse.json(
      {
        message: "Internal server error",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;

    const existingProduct = await prisma.product.findUnique({
      where: {
        id,
      },
      include: {
        orderItems: true,
      },
    });

    if (!existingProduct) {
      return NextResponse.json(
        {
          message: "Product tidak ditemukan",
        },
        { status: 404 }
      );
    }

    if (existingProduct.status === "PUBLISHED") {
      return NextResponse.json(
        {
          message:
            "Produk sudah published. Gunakan archive/unpublish, bukan delete.",
        },
        { status: 409 }
      );
    }

    if (existingProduct.orderItems.length > 0) {
      return NextResponse.json(
        {
          message:
            "Produk sudah memiliki order dan tidak bisa dihapus permanen.",
        },
        { status: 409 }
      );
    }

    await prisma.product.delete({
      where: {
        id,
      },
    });

    return NextResponse.json({
      message: "Product deleted successfully",
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        message: "Internal server error",
      },
      { status: 500 }
    );
  }
}
