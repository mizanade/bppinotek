import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";

import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { generateProductIonIds } from "@/lib/ion";

type ConfirmContext = {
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

type ContractParticipant = {
  id?: string;
  role?: string;
  person?: {
    name?: string;
  };
  contact?: {
    phone?: string;
    email?: string;
  };
  address?: {
    name?: string;
    building?: string;
    locality?: string;
    city?: string;
    state?: string;
    country?: string;
    area_code?: string;
  };
};

type ConfirmPayload = {
  context?: ConfirmContext;
  message?: {
    contract?: {
      participants?: ContractParticipant[];
      commitments?: Array<{
        id?: string;
        resources?: Array<{
          id?: string;
          quantity?: {
            count?: number;
            value?: number;
          };
        }>;
        offers?: Array<{
          id?: string;
        }>;
      }>;
      performance?: Array<{
        id?: string;
        performanceAttributes?: Record<string, unknown>;
        stops?: unknown[];
      }>;
      settlements?: Array<{
        id?: string;
        settlementAttributes?: {
          status?: string;
          method?: string;
          paymentRail?: string;
          collectedBy?: string;
          [key: string]: unknown;
        };
      }>;
    };
  };
};

function buildOnConfirmContext(originalContext?: ConfirmContext) {
  return {
    ...originalContext,
    action: "on_confirm",
    timestamp: new Date().toISOString(),
    messageId: randomUUID(),
  };
}

function extractSelectedResource(payload: ConfirmPayload) {
  const commitment = payload.message?.contract?.commitments?.[0];
  const resource = commitment?.resources?.[0];
  const offer = commitment?.offers?.[0];

  const resourceId = resource?.id;
  const offerId = offer?.id;

  const rawQuantity =
    resource?.quantity?.count ??
    resource?.quantity?.value ??
    1;

  const quantity =
    Number.isFinite(rawQuantity) && rawQuantity > 0
      ? rawQuantity
      : 1;

  return {
    commitmentId: commitment?.id || "commitment-001",
    resourceId,
    offerId,
    quantity,
  };
}

function extractBuyer(payload: ConfirmPayload) {
  const participants = payload.message?.contract?.participants || [];

  const buyer = participants.find((participant) => {
    return participant.role === "BUYER";
  });

  return {
    id: buyer?.id || "buyer-unknown",
    name: buyer?.person?.name || "Unknown Buyer",
    phone: buyer?.contact?.phone || "",
    email: buyer?.contact?.email || "",
    address: buyer?.address || null,
  };
}

function formatBuyerAddress(address: ContractParticipant["address"] | null) {
  if (!address) return "";

  return [
    address.name,
    address.building,
    address.locality,
    address.city,
    address.state,
    address.country,
    address.area_code,
  ]
    .filter(Boolean)
    .join(", ");
}

function extractSettlement(payload: ConfirmPayload) {
  const settlement =
    payload.message?.contract?.settlements?.[0]?.settlementAttributes;

  return {
    status: settlement?.status || "PAID",
    method: settlement?.method || "PREPAID",
    paymentRail: settlement?.paymentRail || "QRIS",
    collectedBy: settlement?.collectedBy || "BAP",
  };
}

async function findProductByResourceId(resourceId: string) {
  const directProduct = await prisma.product.findFirst({
    where: {
      ionResourceId: resourceId,
    },
    include: {
      merchant: true,
    },
  });

  if (directProduct) {
    return directProduct;
  }

  const products = await prisma.product.findMany({
    include: {
      merchant: true,
    },
  });

  return (
    products.find((product) => {
      const ids = generateProductIonIds(product);
      return ids.ionResourceId === resourceId;
    }) || null
  );
}

function buildErrorResponse(
  originalContext: ConfirmContext | undefined,
  code: string,
  message: string,
  status = 400
) {
  return NextResponse.json(
    {
      context: buildOnConfirmContext(originalContext),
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

function buildOrderExternalId() {
  return `ORD-INOTEK-${Date.now()}-${randomUUID().slice(0, 8)}`;
}

export async function POST(request: NextRequest) {
  try {
    const payload = (await request.json()) as ConfirmPayload;

    const transactionId = payload.context?.transactionId;

    const { commitmentId, resourceId, offerId, quantity } =
      extractSelectedResource(payload);

    if (!resourceId) {
      return buildErrorResponse(
        payload.context,
        "RESOURCE_ID_MISSING",
        "Resource ID tidak ditemukan di payload confirm",
        400
      );
    }

    const product = await findProductByResourceId(resourceId);

    if (!product) {
      return buildErrorResponse(
        payload.context,
        "PRODUCT_NOT_FOUND",
        `Product dengan resourceId ${resourceId} tidak ditemukan`,
        404
      );
    }

    if (product.status !== "PUBLISHED") {
      return buildErrorResponse(
        payload.context,
        "PRODUCT_NOT_PUBLISHED",
        "Product belum berstatus PUBLISHED",
        400
      );
    }

    const existingOrder =
      transactionId
        ? await prisma.order.findFirst({
            where: {
              transactionId,
            },
            include: {
              items: {
                include: {
                  product: true,
                },
              },
            },
          })
        : null;

    if (existingOrder) {
      return NextResponse.json({
        context: buildOnConfirmContext(payload.context),
        message: {
          contract: {
            id: existingOrder.externalOrderId || existingOrder.id,
            status: existingOrder.status,
            participants: [
              {
                id: product.merchant.ionProviderId,
                role: "PROVIDER",
                descriptor: {
                  name: product.merchant.name,
                  shortDesc:
                    product.merchant.shortDesc ||
                    "UMKM fashion binaan INOTEK Foundation",
                },
              },
            ],
            consideration: {
              considerationAttributes: {
                totalAmount: {
                  currency: "IDR",
                  value: String(existingOrder.totalAmount),
                },
              },
            },
          },
        },
        debug: {
          duplicate: true,
          orderId: existingOrder.id,
          externalOrderId: existingOrder.externalOrderId,
          transactionId,
          message:
            "Order dengan transactionId ini sudah ada. Stok tidak dikurangi ulang.",
        },
      });
    }

    if (product.stock < quantity) {
      return buildErrorResponse(
        payload.context,
        "OUT_OF_STOCK",
        "Stok product tidak mencukupi",
        409
      );
    }

    const ids = generateProductIonIds(product);
    const resolvedOfferId =
      offerId || product.ionOfferId || ids.ionOfferId;

    const buyer = extractBuyer(payload);
    const settlement = extractSettlement(payload);

    const itemTotal = product.price * quantity;
    const deliveryFee = 10000;
    const totalAmount = itemTotal + deliveryFee;
    const externalOrderId = buildOrderExternalId();

    const createdOrder = await prisma.$transaction(async (tx) => {
      const freshProduct = await tx.product.findUnique({
        where: {
          id: product.id,
        },
      });

      if (!freshProduct) {
        throw new Error("PRODUCT_NOT_FOUND_DURING_TRANSACTION");
      }

      if (freshProduct.stock < quantity) {
        throw new Error("OUT_OF_STOCK_DURING_TRANSACTION");
      }

      const order = await tx.order.create({
        data: {
          externalOrderId,
          transactionId,
          buyerName: buyer.name,
          buyerPhone: buyer.phone,
          buyerEmail: buyer.email,
          buyerAddress: formatBuyerAddress(buyer.address),
          totalAmount,
          status: "CONFIRMED",
          rawPayload: payload as unknown as Prisma.InputJsonValue,
          items: {
            create: [
              {
                productId: product.id,
                quantity,
                price: product.price,
              },
            ],
          },
        },
        include: {
          items: {
            include: {
              product: true,
            },
          },
        },
      });

      await tx.product.update({
        where: {
          id: product.id,
        },
        data: {
          stock: {
            decrement: quantity,
          },
        },
      });

      return order;
    });

    return NextResponse.json({
      context: buildOnConfirmContext(payload.context),
      message: {
        contract: {
          id: createdOrder.externalOrderId,
          status: "CONFIRMED",
          participants: [
            {
              id: product.merchant.ionProviderId,
              role: "PROVIDER",
              descriptor: {
                name: product.merchant.name,
                shortDesc:
                  product.merchant.shortDesc ||
                  "UMKM fashion binaan INOTEK Foundation",
              },
            },
            {
              id: buyer.id,
              role: "BUYER",
              person: {
                name: buyer.name,
              },
              contact: {
                phone: buyer.phone,
                email: buyer.email,
              },
              address: buyer.address,
            },
          ],
          commitments: [
            {
              id: commitmentId,
              resources: [
                {
                  id: resourceId,
                  descriptor: {
                    name: product.name,
                    shortDesc: product.shortDesc,
                  },
                  quantity: {
                    count: quantity,
                  },
                },
              ],
              offers: [
                {
                  id: resolvedOfferId,
                  price: {
                    currency: "IDR",
                    value: String(product.price),
                  },
                },
              ],
            },
          ],
          consideration: {
            considerationAttributes: {
              breakup: [
                {
                  title: "Item Total",
                  price: {
                    currency: "IDR",
                    value: String(itemTotal),
                  },
                },
                {
                  title: "Delivery Fee",
                  price: {
                    currency: "IDR",
                    value: String(deliveryFee),
                  },
                },
              ],
              totalAmount: {
                currency: "IDR",
                value: String(totalAmount),
              },
            },
          },
          performance: [
            {
              id: "performance-001",
              status: {
                descriptor: {
                  code: "PACKING",
                },
              },
              performanceAttributes: {
                performanceMode: "DELIVERY",
                sla: "PT24H",
              },
              stops:
                payload.message?.contract?.performance?.[0]?.stops || [],
            },
          ],
          settlements: [
            {
              id: "settlement-001",
              settlementAttributes: {
                status: settlement.status,
                method: settlement.method,
                paymentRail: settlement.paymentRail,
                collectedBy: settlement.collectedBy,
              },
            },
          ],
        },
      },
      debug: {
        orderId: createdOrder.id,
        externalOrderId: createdOrder.externalOrderId,
        transactionId,
        productId: product.id,
        sku: product.sku,
        quantity,
        unitPrice: product.price,
        itemTotal,
        deliveryFee,
        totalAmount,
        remainingStock: product.stock - quantity,
        buyerName: buyer.name,
        buyerAddress: formatBuyerAddress(buyer.address),
        settlement,
      },
    });
  } catch (error) {
    console.error(error);

    if (
      error instanceof Error &&
      error.message === "OUT_OF_STOCK_DURING_TRANSACTION"
    ) {
      return NextResponse.json(
        {
          message: "Stok product tidak mencukupi",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        message: "Internal server error",
      },
      { status: 500 }
    );
  }
}
