import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import {
  buildCatalogPublishPayload,
  isIonAck,
} from "@/lib/ion";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function POST(_request: NextRequest, context: RouteContext) {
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

    if (product.status !== "PUBLISHED") {
      await prisma.product.update({
        where: {
          id,
        },
        data: {
          status: "ARCHIVED",
        },
      });

      return NextResponse.json({
        message: "Product archived successfully",
        archived: true,
      });
    }

    const onixPublishUrl = process.env.ONIX_PUBLISH_URL;

    if (!onixPublishUrl) {
      return NextResponse.json(
        {
          message: "ONIX_PUBLISH_URL belum diset di environment",
        },
        { status: 500 }
      );
    }

    if (!product.imageUrl || product.imageUrl.trim().length === 0) {
      return NextResponse.json(
        {
          message: "Product belum memiliki imageUrl",
        },
        { status: 400 }
      );
    }

    const zeroStockProduct = { ...product, stock: 0 };

    const payload = buildCatalogPublishPayload(zeroStockProduct);

    const onixResponse = await fetch(onixPublishUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const onixBody = await onixResponse.json().catch(() => null);

    const ack = isIonAck(onixBody);

    if (ack) {
      await prisma.product.update({
        where: {
          id,
        },
        data: {
          status: "ARCHIVED",
          stock: 0,
        },
      });

      return NextResponse.json({
        message: "Product archived via ONIX successfully",
        archived: true,
        payload,
        onix: {
          status: onixResponse.status,
          body: onixBody,
        },
      });
    }

    return NextResponse.json(
      {
        message: "ONIX returned NACK. Product tidak diarchive.",
        archived: false,
        payload,
        onix: {
          status: onixResponse.status,
          body: onixBody,
        },
      },
      { status: 400 }
    );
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
