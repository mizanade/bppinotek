import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";

import { prisma } from "@/lib/prisma";
import { generateProductIonIds } from "@/lib/ion";

type StatusContext = {
  version?: string;
  domain?: string;
  action?: string;
  timestamp?: string;
  messageId?: string;
  transactionId?: string;
  bapId?: string;
  bapUri?: string;
  bppId?: string;
  bppUri?: string;
  ttl?: string;
  networkId?: string;
  location?: unknown;
};

type StatusPayload = {
  context?: StatusContext;
  message?: {
    contract?: {
      id?: string;
    };
    orderId?: string;
    externalOrderId?: string;
  };
};

function buildOnStatusContext(originalContext?: StatusContext) {
  return {
    ...originalContext,
    action: "on_status",
    timestamp: new Date().toISOString(),
    messageId: randomUUID(),
  };
}

function buildErrorResponse(
  originalContext: StatusContext | undefined,
  code: string,
  message: string,
  status = 400
) {
  return NextResponse.json(
    {
      context: buildOnStatusContext(originalContext),
      message: {
        ack: {
          status: "NACK",
        },
        error: {
          code,
          message,
        },
      },
    },
    { status }
  );
}

function resolveOrderLookup(payload: StatusPayload) {
  const contractId = payload.message?.contract?.id;
  const externalOrderId = payload.message?.externalOrderId;
  const orderId = payload.message?.orderId;
  const transactionId = payload.context?.transactionId;

  return {
    contractId,
    externalOrderId,
    orderId,
    transactionId,
  };
}

function getPerformanceCode(orderStatus: string) {
  switch (orderStatus) {
    case "CREATED":
      return "CREATED";
    case "CONFIRMED":
      return "CONFIRMED";
    case "PACKING":
      return "PACKING";
    case "SHIPPED":
      return "SHIPPED";
    case "DELIVERED":
      return "DELIVERED";
    case "CANCELLED":
      return "CANCELLED";
    default:
      return orderStatus;
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = (await request.json()) as StatusPayload;

    const { contractId, externalOrderId, orderId, transactionId } =
      resolveOrderLookup(payload);

    if (!contractId && !externalOrderId && !orderId && !transactionId) {
      return buildErrorResponse(
        payload.context,
        "ORDER_IDENTIFIER_MISSING",
        "Order identifier tidak ditemukan. Kirim contract.id, externalOrderId, orderId, atau transactionId.",
        400
      );
    }

    const orConditions: Record<string, string>[] = [];

    if (orderId) orConditions.push({ id: orderId });
    if (contractId) orConditions.push({ externalOrderId: contractId });
    if (externalOrderId) orConditions.push({ externalOrderId });
    if (transactionId) orConditions.push({ transactionId });

    const order = await prisma.order.findFirst({
      where: {
        OR: orConditions,
      },
      include: {
        items: {
          include: {
            product: {
              include: {
                merchant: true,
              },
            },
          },
        },
      },
    });

    if (!order) {
      return buildErrorResponse(
        payload.context,
        "ORDER_NOT_FOUND",
        "Order tidak ditemukan",
        404
      );
    }

    const firstItem = order.items[0];
    const product = firstItem?.product;
    const merchant = product?.merchant;

    if (!firstItem || !product || !merchant) {
      return buildErrorResponse(
        payload.context,
        "ORDER_ITEM_NOT_FOUND",
        "Order tidak memiliki item product yang valid",
        500
      );
    }

    const ids = generateProductIonIds(product);
    const resourceId = product.ionResourceId || ids.ionResourceId;
    const offerId = product.ionOfferId || ids.ionOfferId;

    return NextResponse.json({
      context: buildOnStatusContext(payload.context),
      message: {
        contract: {
          id: order.externalOrderId || order.id,
          status: order.status,
          participants: [
            {
              id: merchant.ionProviderId,
              role: "PROVIDER",
              descriptor: {
                name: merchant.name,
                shortDesc:
                  merchant.shortDesc ||
                  "UMKM fashion binaan INOTEK Foundation",
              },
            },
            {
              id: "buyer",
              role: "BUYER",
              person: {
                name: order.buyerName || "Unknown Buyer",
              },
              contact: {
                phone: order.buyerPhone || "",
                email: order.buyerEmail || "",
              },
              address: {
                full: order.buyerAddress || "",
              },
            },
          ],
          commitments: order.items.map((item) => {
            const itemProduct = item.product;
            const itemIds = generateProductIonIds(itemProduct);

            return {
              id: `commitment-${item.id}`,
              resources: [
                {
                  id: itemProduct.ionResourceId || itemIds.ionResourceId,
                  descriptor: {
                    name: itemProduct.name,
                    shortDesc: itemProduct.shortDesc,
                  },
                  quantity: {
                    count: item.quantity,
                  },
                },
              ],
              offers: [
                {
                  id: itemProduct.ionOfferId || itemIds.ionOfferId,
                  price: {
                    currency: "IDR",
                    value: String(item.price),
                  },
                },
              ],
            };
          }),
          consideration: {
            considerationAttributes: {
              totalAmount: {
                currency: "IDR",
                value: String(order.totalAmount),
              },
            },
          },
          performance: [
            {
              id: "performance-001",
              status: {
                descriptor: {
                  code: getPerformanceCode(order.status),
                },
              },
              performanceAttributes: {
                performanceMode: "DELIVERY",
              },
            },
          ],
          settlements: [
            {
              id: "settlement-001",
              settlementAttributes: {
                status: "PAID",
                method: "PREPAID",
                paymentRail: "QRIS",
                collectedBy: "BAP",
              },
            },
          ],
        },
      },
      debug: {
        orderId: order.id,
        externalOrderId: order.externalOrderId,
        transactionId: order.transactionId,
        status: order.status,
        totalAmount: order.totalAmount,
        productId: product.id,
        sku: product.sku,
        resourceId,
        offerId,
      },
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
