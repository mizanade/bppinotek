import { z } from "zod";

export const createMerchantSchema = z.object({
  ionProviderId: z
    .string()
    .trim()
    .min(3, "ION Provider ID minimal 3 karakter")
    .optional()
    .or(z.literal("")),

  name: z.string().trim().min(2, "Nama UMKM wajib diisi"),

  shortDesc: z.string().trim().optional().or(z.literal("")),
  email: z.string().trim().email("Format email tidak valid").optional().or(z.literal("")),
  phone: z.string().trim().optional().or(z.literal("")),
  address: z.string().trim().optional().or(z.literal("")),
});

export type CreateMerchantInput = z.infer<typeof createMerchantSchema>;
