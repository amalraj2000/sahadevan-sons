export type Category = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  productCount?: number;
};

export type Product = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  categoryId: number;
  categoryName?: string;
  imageUrl: string | null;
  unitLabel: string;
  pricePaise: number;
  originalPricePaise: number | null;
  stockQuantity: number | null;
  isAvailable: boolean;
  isActive: boolean;
  displayOrder: number;
  isSample: boolean;
  externalProductId: string | null;
  lockedFields: string[];
  createdAt: string;
  updatedAt: string;
};

/** What the public site needs. Never includes admin-only fields. */
export type PublicProduct = {
  id: number;
  name: string;
  description: string | null;
  categoryId: number;
  imageUrl: string | null;
  unitLabel: string;
  pricePaise: number;
  originalPricePaise: number | null;
  inStock: boolean;
  maxQuantity: number | null;
  isSample: boolean;
};

export type PublicCategory = { id: number; name: string; slug: string; description: string | null; imageUrl: string | null };

export type ProductInput = {
  name: string;
  description: string | null;
  categoryId: number;
  imageUrl: string | null;
  unitLabel: string;
  pricePaise: number;
  originalPricePaise: number | null;
  stockQuantity: number | null;
  isAvailable: boolean;
  isActive: boolean;
  displayOrder: number;
};

export type CategoryInput = {
  name: string;
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
  isActive: boolean;
};

export type ProductFilter = { q?: string; categoryId?: number; status?: "active" | "inactive" | "out" | "all"; limit?: number; offset?: number };

export type StoreSettings = {
  storeName: string;
  whatsappNumber: string | null;
  contactPhone: string | null;
  address: string | null;
  deliveryArea: string | null;
  deliveryInstructions: string | null;
  deliveryChargePaise: number | null;
  minimumOrderPaise: number | null;
  currencySymbol: string;
  updatedAt: string;
};

export type DeleteCategoryResult = { ok: true } | { ok: false; reason: "has_products"; count: number } | { ok: false; reason: "not_found" };
