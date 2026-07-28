// How many grams/ml make up one whole "unit" for weight/volume-based products.
const SUB_UNITS_PER_BASE: Record<string, number> = { kg: 1000, g: 1, l: 1000, ml: 1 };
// What the smaller increment should be labeled as.
const SUB_UNIT_LABEL: Record<string, string> = { kg: "g", g: "g", l: "ml", ml: "ml" };

export function isWeightVolumeUnit(unit: string): boolean {
  return Object.prototype.hasOwnProperty.call(SUB_UNITS_PER_BASE, unit.trim().toLowerCase());
}

export function subUnitLabel(unit: string): string {
  return SUB_UNIT_LABEL[unit.trim().toLowerCase()] ?? unit;
}

export type SellByWeightProduct = {
  price: number;
  unit: string;
  sellByWeight: boolean;
  minQuantity: number | null; // smallest orderable amount, in grams/ml — only meaningful when sellByWeight
};

/** Price per single gram/ml (for weight/volume units). */
export function pricePerSubUnit(product: SellByWeightProduct): number {
  const subUnitsPerBase = SUB_UNITS_PER_BASE[product.unit.trim().toLowerCase()] ?? 1;
  return product.price / subUnitsPerBase;
}

/**
 * Total price for a given quantity.
 * - Sold by weight: quantity is grams/ml, priced per sub-unit.
 * - Regular product: quantity is a whole-unit count, priced per unit.
 */
export function lineTotal(product: SellByWeightProduct, quantity: number): number {
  if (!product.sellByWeight) return product.price * quantity;
  return pricePerSubUnit(product) * quantity;
}

/** Human-friendly label for a quantity, e.g. 300 -> "300g", 1500 -> "1.5kg". */
export function formatQuantity(product: SellByWeightProduct, quantity: number): string {
  if (!product.sellByWeight) {
    return `${quantity} ${product.unit}`;
  }
  const label = subUnitLabel(product.unit);
  if (label === "g" && quantity >= 1000) {
    const kgVal = quantity / 1000;
    return `${Number.isInteger(kgVal) ? kgVal : kgVal.toFixed(2)}kg`;
  }
  if (label === "ml" && quantity >= 1000) {
    const lVal = quantity / 1000;
    return `${Number.isInteger(lVal) ? lVal : lVal.toFixed(2)}L`;
  }
  return `${quantity}${label}`;
}
