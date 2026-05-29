import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import {
  buildCatalogPublishPayload,
  generateProductIonIds,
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

    const onixPublishUrl = process.env.ONIX_PUBLISH_URL;

    if (!onixPublishUrl) {
      return NextResponse.json(
        {
          message: "ONIX_PUBLISH_URL belum diset di environment",
        },
        { status: 500 }
      );
    }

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

    if (!product.merchant) {
      return NextResponse.json(
        {
          message: "Product belum memiliki merchant/provider",
        },
        { status: 400 }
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

    const payload = buildCatalogPublishPayload(product);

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
      const { ionCatalogId, ionResourceId, ionOfferId } =
        generateProductIonIds(product);

      const updatedProduct = await prisma.product.update({
        where: {
          id: product.id,
        },
        data: {
          status: "PUBLISHED",
          ionCatalogId,
          ionResourceId,
          ionOfferId,
          lastPublishedAt: new Date(),
        },
        include: {
          merchant: true,
        },
      });

      return NextResponse.json({
        message: "Product published successfully",
        ack: true,
        data: updatedProduct,
        payload,
        onix: {
          status: onixResponse.status,
          body: onixBody,
        },
      });
    }

    return NextResponse.json(
      {
        message: "ONIX returned NACK or non-ACK response",
        ack: false,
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
