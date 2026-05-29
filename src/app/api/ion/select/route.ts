import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";

import { prisma } from "@/lib/prisma";
import { generateProductIonIds } from "@/lib/ion";

type SelectContext = {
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

type SelectPayload = {
  context?: SelectContext;
  message?: {
    contract?: {
      participants?: Array<{
        id?: string;
        role?: string;
      }>;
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
        offer?: {
          id?: string;
        };
      }>;
      performance?: unknown[];
    };
  };
};

function buildOnSelectContext(originalContext?: SelectContext) {
  return {
    ...originalContext,
    action: "on_select",
    timestamp: new Date().toISOString(),
    messageId: randomUUID(),
  };
}

function extractSelectedResource(payload: SelectPayload) {
  const commitment = payload.message?.contract?.commitments?.[0];
  const resource = commitment?.resources?.[0];

  const offerId =
    commitment?.offers?.[0]?.id ??
    commitment?.offer?.id;

  const resourceId = resource?.id;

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
  originalContext: SelectContext | undefined,
  code: string,
  message: string,
  status = 400
) {
  return NextResponse.json(
    {
      context: buildOnSelectContext(originalContext),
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
    const payload = (await request.json()) as SelectPayload;

    const { commitmentId, resourceId, offerId, quantity } =
      extractSelectedResource(payload);

    if (!resourceId) {
      return buildErrorResponse(
        payload.context,
        "RESOURCE_ID_MISSING",
        "Resource ID tidak ditemukan di payload select",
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

    const unitPrice = product.price;
    const itemTotal = unitPrice * quantity;

    return NextResponse.json({
      context: buildOnSelectContext(payload.context),
      message: {
        contract: {
          id: `${product.merchant.ionProviderId}:${product.id}`,
          status: {
            code: "DRAFT",
          },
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
          commitments: [
            {
              id: commitmentId,
              status: {
                descriptor: {
                  code: "DRAFT",
                },
              },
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
              offer: {
                id: resolvedOfferId,
                resourceIds: [resourceId],
                descriptor: {
                  name: product.name,
                },
                price: {
                  currency: "IDR",
                  value: String(unitPrice),
                },
              },
              offers: [
                {
                  id: resolvedOfferId,
                  price: {
                    currency: "IDR",
                    value: String(unitPrice),
                  },
                },
              ],
              commitmentAttributes: {
                "@context": "https://schema.ion.id/extensions/trade/commitment/v1/context.jsonld",
                "@type": "ion:TradeCommitment",
                lineId: "LINE-001",
                resourceId,
                offerId: resolvedOfferId,
                quantity: {
                  count: quantity,
                },
                price: {
                  value: String(itemTotal),
                  currency: "IDR",
                },
              },
            },
          ],
          consideration: [
            {
              id: "consideration-item-1",
              status: {
                code: "DRAFT",
                name: "Draft",
              },
              considerationAttributes: {
                "@context": "https://schema.ion.id/extensions/trade/consideration/v1/context.jsonld",
                "@type": "ion:TradeConsideration",
                breakupLineType: "ITEM",
                totalAmount: itemTotal,
                currency: "IDR",
              },
            },
            {
              id: "consideration-tax-001",
              status: {
                code: "DRAFT",
                name: "Draft",
              },
              considerationAttributes: {
                "@context": "https://schema.ion.id/extensions/trade/consideration/v1/context.jsonld",
                "@type": "ion:TradeConsideration",
                breakupLineType: "TAX",
                totalAmount: 0,
                currency: "IDR",
                ppnRate: 0,
              },
            },
          ],
          considerationSummary: {
            considerationAttributes: {
              breakup: [
                {
                  title: "Item Total",
                  price: {
                    currency: "IDR",
                    value: String(itemTotal),
                  },
                },
              ],
              totalAmount: {
                currency: "IDR",
                value: String(itemTotal),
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
            },
          ],
        },
      },
      debug: {
        productId: product.id,
        sku: product.sku,
        stock: product.stock,
        quantity,
        unitPrice,
        itemTotal,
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
