import type { Merchant, Product } from "@/generated/prisma/client";
import { randomUUID } from "crypto";

type ProductWithMerchant = Product & {
  merchant: Merchant;
};

function toIonId(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function generateProductIonIds(product: Product) {
  const normalizedSku = toIonId(product.sku);

  return {
    ionCatalogId: `catalog-${normalizedSku}`,
    ionResourceId: `res-${normalizedSku}`,
    ionOfferId: `offer-${normalizedSku}`,
  };
}

export function buildCatalogPublishPayload(product: ProductWithMerchant) {
  const { ionCatalogId, ionResourceId, ionOfferId } =
    generateProductIonIds(product);

  const version = process.env.ION_VERSION || "2.0.0";
  const networkId = process.env.ION_NETWORK_ID || "ion-sandbox";
  const bppId = process.env.ION_BPP_ID || "";
  const bppUri = process.env.ION_BPP_URI || "";

  return {
    context: {
      version,
      action: "catalog/publish",
      timestamp: new Date().toISOString(),
      messageId: randomUUID(),
      transactionId: randomUUID(),
      bppId,
      bppUri,
      ttl: "PT30S",
      networkId,
    },
    message: {
      catalogs: [
        {
          id: ionCatalogId,
          descriptor: {
            name: product.name,
            shortDesc: product.shortDesc,
          },
          provider: {
            id: product.merchant.ionProviderId,
            descriptor: {
              name: product.merchant.name,
              shortDesc:
                product.merchant.shortDesc ||
                "UMKM fashion binaan INOTEK Foundation",
            },
          },
          resources: [
            {
              id: ionResourceId,
              descriptor: {
                name: product.name,
                shortDesc: product.shortDesc,
              },
              resourceAttributes: {
                "@context":
                  "https://raw.githubusercontent.com/indonesiaopennetwork/ion-specs/refs/heads/ion-launch/schema/extensions/trade/resource/v1/context.jsonld",
                "@type": "ion:TradeResource",
                quantity: {
                  value: 1,
                  unit: "PIECE",
                },
                resourceStructure: "PLAIN",
                resourceTangibility: "PHYSICAL",
                images: [product.imageUrl],
                logisticsServiceType:
                  product.logisticsServiceType || "DOMESTIC_SURFACE",
                availability: {
                  status: product.stock > 0 ? "IN_STOCK" : "OUT_OF_STOCK",
                  maxOrderQty: Math.min(product.stock, 10),
                  backorderAllowed: false,
                  substitutionAllowed: false,
                },
                ageRestricted: product.ageRestricted,
                countryOfOrigin: product.countryOfOrigin || "IDN",
              },
            },
          ],
          offers: [
            {
              id: ionOfferId,
              descriptor: {
                name: product.name,
              },
              resourceIds: [ionResourceId],
              price: {
                currency: "IDR",
                value: String(product.price),
              },
              offerAttributes: {
                "@context":
                  "https://raw.githubusercontent.com/indonesiaopennetwork/ion-specs/refs/heads/ion-launch/schema/extensions/trade/offer/v1/context.jsonld",
                "@type": "ion:TradeOffer",
                returnable: false,
                returnPolicy: "ion://policy/return.standard.none",
                warrantyPolicy: "ion://policy/warranty.standard.none",
                disputePolicy: "ion://policy/dispute.consumer.bpsk",
                timeToShip: "PT24H",
                availableOnCod: false,
                contactDetailsConsumerCare:
                  "INOTEK Customer Service,cs@inotek.org,08001234567",
                displayLanguage: ["id", "en"],
                cancellationPolicy: "ion://policy/cancel.prepacked.free",
                grievanceSlaPolicy:
                  "ion://policy/grievance-sla.consumer.standard",
                paymentTermsPolicy:
                  "ion://policy/payment-terms.upfront.full",
              },
            },
          ],
        },
      ],
    },
  };
}

export function isIonAck(responseBody: unknown) {
  if (typeof responseBody !== "object" || responseBody === null) {
    return false;
  }

  const body = responseBody as {
    status?: string;
    message?: {
      ack?: {
        status?: string;
      };
    };
  };

  return (
    body.status === "ACK" ||
    body.message?.ack?.status === "ACK"
  );
}
