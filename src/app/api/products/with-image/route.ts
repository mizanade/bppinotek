import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";

import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { createProductSchema } from "@/lib/validations/product";
import {
  uploadBufferToCloudinary,
  validateImageFile,
} from "@/lib/cloudinary";

export const runtime = "nodejs";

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

function formValueToString(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return "";
  return value;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          message: "File gambar wajib dikirim dengan field 'file'",
        },
        { status: 400 }
      );
    }

    const imageValidation = validateImageFile(file);

    if (!imageValidation.valid) {
      return NextResponse.json(
        {
          message: imageValidation.message,
          receivedType: file.type,
          receivedSizeBytes: file.size,
        },
        { status: 400 }
      );
    }

    const rawProductData = {
      merchantId: formValueToString(formData.get("merchantId")),
      name: formValueToString(formData.get("name")),
      shortDesc: formValueToString(formData.get("shortDesc")),
      longDesc: formValueToString(formData.get("longDesc")),
      sku: formValueToString(formData.get("sku")),
      price: formValueToString(formData.get("price")),
      stock: formValueToString(formData.get("stock")),
      weightGram: formValueToString(formData.get("weightGram")) || "500",

      imageUrl: "https://placeholder.local/temporary-image.jpg",

      logisticsServiceType:
        formValueToString(formData.get("logisticsServiceType")) ||
        "DOMESTIC_SURFACE",
      countryOfOrigin:
        formValueToString(formData.get("countryOfOrigin")) || "IDN",
      ageRestricted:
        formValueToString(formData.get("ageRestricted")) || "false",
    };

    const parsed = createProductSchema.safeParse(rawProductData);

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

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploadResult = await uploadBufferToCloudinary(
      buffer,
      file.name || "product-image"
    );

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
        imageUrl: uploadResult.secure_url,
        logisticsServiceType:
          data.logisticsServiceType &&
          data.logisticsServiceType.trim().length > 0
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
        message: "Product with image created successfully",
        data: product,
        upload: {
          secureUrl: uploadResult.secure_url,
          publicId: uploadResult.public_id,
          format: uploadResult.format,
          width: uploadResult.width,
          height: uploadResult.height,
          bytes: uploadResult.bytes,
        },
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
        message: "Create product with image failed",
        error:
          error instanceof Error
            ? error.message
            : "Unknown error",
      },
      { status: 500 }
    );
  }
}
