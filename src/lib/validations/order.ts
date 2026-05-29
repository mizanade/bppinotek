import { z } from "zod";

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    "CREATED",
    "CONFIRMED",
    "PACKING",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
  ]),
});

export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
