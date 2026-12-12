import type {
  Category, CategoryInput, DeleteCategoryResult, Product, ProductFilter, ProductInput, PublicCategory, PublicProduct, StoreSettings,
} from "./types";

/**
 * The only thing the rest of the app knows about product storage.
 * TursoProductRepository is the source of truth today; an ExternalProductRepository
 * (see external.ts) can later feed or replace it without touching UI code.
 */
export interface CatalogRepository {
  // public
  listPublicCategories(): Promise<PublicCategory[]>;
  listPublicProducts(): Promise<PublicProduct[]>;
  getPublicProduct(id: number): Promise<(PublicProduct & { categoryName: string }) | null>;
  /** Active products (in active categories) by id, for server-side order validation. */
  getOrderableProducts(ids: number[]): Promise<Map<number, PublicProduct & { name: string }>>;

  // admin: products
  listProducts(filter: ProductFilter): Promise<Product[]>;
  countProducts(filter: ProductFilter): Promise<number>;
  getProduct(id: number): Promise<Product | null>;
  createProduct(input: ProductInput): Promise<number>;
  updateProduct(id: number, input: ProductInput): Promise<boolean>;
  setProductFlags(id: number, flags: Partial<Pick<Product, "isActive" | "isAvailable">>): Promise<boolean>;
  deleteProduct(id: number): Promise<boolean>;

  // admin: categories
  listCategories(): Promise<Category[]>;
  getCategory(id: number): Promise<Category | null>;
  createCategory(input: CategoryInput): Promise<number>;
  updateCategory(id: number, input: CategoryInput): Promise<boolean>;
  setCategoryActive(id: number, active: boolean): Promise<boolean>;
  deleteCategory(id: number, reassignTo?: number | null): Promise<DeleteCategoryResult>;

  // admin: dashboard
  getStats(): Promise<{ activeProducts: number; categories: number; outOfStock: number; recent: Product[] }>;
}

export interface SettingsRepository {
  getSettings(): Promise<StoreSettings>;
  updateSettings(s: Omit<StoreSettings, "updatedAt">, adminId: number): Promise<void>;
}
