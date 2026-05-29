import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";

import { prisma } from "@/lib/prisma";
import { generateProductIonIds } from "@/lib/ion";

type InitContext = {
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

type InitPayload = {
  context?: InitContext;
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
        settlementAttributes?: Record<string, unknown>;
      }>;
    };
  };
};

function buildOnInitContext(originalContext?: InitContext) {
  return {
    ...originalContext,
    action: "on_init",
    timestamp: new Date().toISOString(),
    messageId: randomUUID(),
  };
}

function extractSelectedResource(payload: InitPayload) {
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

function extractBuyer(payload: InitPayload) {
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
  originalContext: InitContext | undefined,
  code: string,
  message: string,
  status = 400
) {
  return NextResponse.json(
    {
      context: buildOnInitContext(originalContext),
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

export async function POST(request: NextRequest) {
  try {
    const payload = (await request.json()) as InitPayload;

    const { commitmentId, resourceId, offerId, quantity } =
      extractSelectedResource(payload);

    if (!resourceId) {
      return buildErrorResponse(
        payload.context,
        "RESOURCE_ID_MISSING",
        "Resource ID tidak ditemukan di payload init",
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

    const itemTotal = product.price * quantity;
    const deliveryFee = 10000;
    const totalAmount = itemTotal + deliveryFee;

    return NextResponse.json({
      context: buildOnInitContext(payload.context),
      message: {
        contract: {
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
                method: "PREPAID",
                paymentRail: "QRIS",
                collectedBy: "BAP",
                status: "PENDING",
                methodDetail: [
                  {
                    qrisString:
                      "00020101021226660016ID.CO.SANDBOX.WWW01189360000000000000000215QRIS-SANDBOX5204581253033605407" +
                      String(totalAmount) +
                      "5802ID5909INOTEK UMKM6006MALANG6105651416304ABCD",
                  },
                ],
              },
            },
          ],
        },
      },
      debug: {
        productId: product.id,
        sku: product.sku,
        stock: product.stock,
        quantity,
        unitPrice: product.price,
        itemTotal,
        deliveryFee,
        totalAmount,
        buyerName: buyer.name,
        buyerAddress: formatBuyerAddress(buyer.address),
        bapId: payload.context?.bapId,
        bapUri: payload.context?.bapUri,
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
