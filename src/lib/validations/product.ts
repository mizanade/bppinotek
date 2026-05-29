import { z } from "zod";

export const createProductSchema = z.object({
  merchantId: z.string().trim().min(1, "Merchant wajib dipilih"),

  name: z.string().trim().min(2, "Nama produk wajib diisi"),
  shortDesc: z.string().trim().min(3, "Deskripsi singkat wajib diisi"),
  longDesc: z.string().trim().optional().or(z.literal("")),

  sku: z.string().trim().optional().or(z.literal("")),

  price: z.coerce.number().int().positive("Harga harus lebih dari 0"),
  stock: z.coerce.number().int().min(0, "Stok tidak boleh negatif"),
  weightGram: z.coerce.number().int().positive("Berat harus lebih dari 0").default(500),

  imageUrl: z.string().trim().url("Image URL harus berupa URL valid"),

  logisticsServiceType: z.string().trim().optional().or(z.literal("")),
  countryOfOrigin: z.string().trim().optional().or(z.literal("")),
  ageRestricted: z.coerce.boolean().optional(),
});

export const updateProductSchema = createProductSchema.partial().extend({
  status: z
    .enum(["DRAFT", "ACTIVE", "PUBLISHED", "ARCHIVED"])
    .optional(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
