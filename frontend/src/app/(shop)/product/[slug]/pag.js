import { api } from "../../../../lib/api";
import { notFound } from "next/navigation";
import AddToCartButton from "./AddToCartButton";

export const dynamic = "force-dynamic";

export default async function ProductDetail({ params }) {
  let product;
  try {
    product = await api.getProduct(params.slug);
  } catch {
    notFound();
  }

  return (
    <div className="detail">
      <img
        src={product.image || "https://via.placeholder.com/600"}
        alt={product.name}
      />
      <div>
        <h1>{product.name}</h1>
        <p style={{ color: "#64748b" }}>{product.category}</p>
        <div className="price">${product.price.toFixed(2)}</div>
        <p style={{ lineHeight: 1.6, marginBottom: "1.5rem" }}>
          {product.description || "No description."}
        </p>
        <AddToCartButton product={product} />
      </div>
    </div>
  );
}