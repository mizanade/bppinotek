import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";

import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { createProductSchema } from "@/lib/validations/product";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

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

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      orderBy: {
        createdAt: "desc",
      },
      include: {
        merchant: true,
      },
    });

    return NextResponse.json({
      data: products,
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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const parsed = createProductSchema.safeParse(body);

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

    const sku =
      data.sku && data.sku.trim().length > 0
        ? normalizeSku(data.sku)
        : normalizeSku(`${slugify(data.name)}-${randomUUID().slice(0, 8)}`);

    const product = await prisma.product.create({
      data: {
        merchantId: data.merchantId,
        name: data.name.trim(),
        shortDesc: data.shortDesc.trim(),
        longDesc: emptyToNull(data.longDesc),
        sku,
        price: data.price,
        stock: data.stock,
        weightGram: data.weightGram ?? 500,
        imageUrl: data.imageUrl.trim(),
        logisticsServiceType:
          data.logisticsServiceType && data.logisticsServiceType.trim().length > 0
            ? data.logisticsServiceType.trim()
            : "DOMESTIC_SURFACE",
        countryOfOrigin:
          data.countryOfOrigin && data.countryOfOrigin.trim().length > 0
            ? data.countryOfOrigin.trim()
            : "IDN",
        ageRestricted: data.ageRestricted ?? false,
        status: "DRAFT",
      },
      include: {
        merchant: true,
      },
    });

    return NextResponse.json(
      {
        message: "Product created successfully",
        data: product,
      },
      { status: 201 }
    );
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
