import { requireAdminPage } from "@/lib/auth/session";
import { notFound } from "next/navigation";
import { catalog } from "@/lib/products";
import { ProductForm } from "../../ProductForm";

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const pid = Number(id);
  if (!Number.isInteger(pid)) notFound();
  const [product, categories] = await Promise.all([catalog.getProduct(pid), catalog.listCategories()]);
  if (!product) notFound();
  return <div className="space-y-3"><h1 className="text-xl font-bold">Edit product</h1><ProductForm product={product} categories={categories} /></div>;
}
