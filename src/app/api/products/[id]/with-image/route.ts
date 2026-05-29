import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import {
  uploadBufferToCloudinary,
  validateImageFile,
} from "@/lib/cloudinary";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

function formValueToString(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return "";
  return value;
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

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;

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

    const formData = await request.formData();

    const file = formData.get("file");

    let imageUrl = existingProduct.imageUrl;

    if (file instanceof File) {
      const imageValidation = validateImageFile(file);

      if (!imageValidation.valid) {
        return NextResponse.json(
          {
            message: imageValidation.message,
          },
          { status: 400 }
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const uploadResult = await uploadBufferToCloudinary(
        buffer,
        file.name || "product-image"
      );

      imageUrl = uploadResult.secure_url;
    }

    const merchantId =
      formValueToString(formData.get("merchantId")) ||
      existingProduct.merchantId;

    if (merchantId !== existingProduct.merchantId) {
      const merchant = await prisma.merchant.findUnique({
        where: {
          id: merchantId,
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

    const name = formValueToString(formData.get("name"));
    const shortDesc = formValueToString(formData.get("shortDesc"));
    const longDesc = formValueToString(formData.get("longDesc"));
    const sku = formValueToString(formData.get("sku"));
    const price = formValueToString(formData.get("price"));
    const stock = formValueToString(formData.get("stock"));
    const weightGram = formValueToString(formData.get("weightGram"));
    const logisticsServiceType = formValueToString(
      formData.get("logisticsServiceType")
    );
    const countryOfOrigin = formValueToString(
      formData.get("countryOfOrigin")
    );
    const ageRestricted = formValueToString(
      formData.get("ageRestricted")
    );

    const product = await prisma.product.update({
      where: {
        id,
      },
      data: {
        merchantId,
        name: name.trim(),
        shortDesc: shortDesc.trim(),
        longDesc: longDesc === undefined ? undefined : emptyToNull(longDesc),
        sku: sku.trim().length > 0 ? normalizeSku(sku) : existingProduct.sku,
        price: parseInt(price, 10),
        stock: parseInt(stock, 10),
        weightGram: parseInt(weightGram, 10) || existingProduct.weightGram,
        imageUrl,
        logisticsServiceType:
          logisticsServiceType.trim().length > 0
            ? logisticsServiceType.trim()
            : "DOMESTIC_SURFACE",
        countryOfOrigin:
          countryOfOrigin.trim().length > 0
            ? countryOfOrigin.trim()
            : "IDN",
        ageRestricted: ageRestricted === "true",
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
