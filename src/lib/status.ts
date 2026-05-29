export function getProductStatusVariant(status: string) {
  switch (status) {
    case "PUBLISHED":
      return "blue" as const;
    case "ACTIVE":
      return "success" as const;
    case "DRAFT":
      return "warning" as const;
    case "ARCHIVED":
      return "danger" as const;
    default:
      return "default" as const;
  }
}

export function getOrderStatusVariant(status: string) {
  switch (status) {
    case "DELIVERED":
      return "success" as const;
    case "CONFIRMED":
      return "blue" as const;
    case "PACKING":
      return "warning" as const;
    case "SHIPPED":
      return "blue" as const;
    case "CANCELLED":
      return "danger" as const;
    case "CREATED":
      return "default" as const;
    default:
      return "default" as const;
  }
}

export function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDate(value: Date | string) {
  const date = typeof value === "string" ? new Date(value) : value;

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
