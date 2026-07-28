"use client";
import { useState } from "react";
import { lineTotal, formatQuantity } from "@/utils/unit";
import { formatRs } from "@/utils/format";
import AddToCartButton from "./AddToCartButton";
import QuantityUnitInput from "./QuantityUnitInput";

type Product = {
  id: string;
  name: string;
  price: number;
  unit: string;
  sellByWeight: boolean;
  minQuantity: number | null;
  imageUrl: string | null;
  stock: number;
};

export default function ProductPurchasePanel({ product }: { product: Product }) {
  const isWeight = product.sellByWeight;
  const min = product.minQuantity ?? 1;
  const [amount, setAmount] = useState(min);

  const productSnapshot = {
    name: product.name,
    price: product.price,
    unit: product.unit,
    sellByWeight: product.sellByWeight,
    minQuantity: product.minQuantity,
    imageUrl: product.imageUrl,
  };

  if (!isWeight) {
    return <AddToCartButton productId={product.id} disabled={product.stock === 0} product={productSnapshot} />;
  }

  const validAmount = amount >= min;

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-sm font-medium mb-1 text-gray-700">Quantity</label>
        <QuantityUnitInput unit={product.unit} min={min} value={amount} onChange={setAmount} />
        <p className="text-xs text-gray-400 mt-1">Minimum {formatQuantity(product, min)}</p>
        {!validAmount && <p className="text-xs text-red-600 mt-1">Enter at least {formatQuantity(product, min)}</p>}
      </div>
      {validAmount && (
        <p className="text-sm text-gray-600">{formatRs(lineTotal(product, amount))} for {formatQuantity(product, amount)}</p>
      )}
      <AddToCartButton
        productId={product.id}
        disabled={product.stock === 0 || !validAmount}
        quantity={validAmount ? amount : min}
        product={productSnapshot}
      />
    </div>
  );
}
