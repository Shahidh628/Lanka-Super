export type GuestCartItem = {
  productId: string;
  name: string;
  price: number;
  unit: string;
  sellByWeight: boolean;
  minQuantity: number | null;
  imageUrl: string | null;
  quantity: number;
};

const KEY = "lankasuper_guest_cart";

function read(): GuestCartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function write(items: GuestCartItem[]) {
  localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("guest-cart-changed"));
}

export function getGuestCart(): GuestCartItem[] {
  return read();
}

export function guestCartCount(): number {
  return read().reduce((s, i) => s + i.quantity, 0);
}

export function addToGuestCart(item: Omit<GuestCartItem, "quantity">, quantity = 1) {
  const items = read();
  const existing = items.find((i) => i.productId === item.productId);
  if (existing) {
    existing.quantity += quantity;
  } else {
    items.push({ ...item, quantity });
  }
  write(items);
}

export function updateGuestCartQty(productId: string, quantity: number) {
  const items = read();
  if (quantity < 1) {
    write(items.filter((i) => i.productId !== productId));
    return;
  }
  const item = items.find((i) => i.productId === productId);
  if (item) {
    item.quantity = quantity;
    write(items);
  }
}

export function removeFromGuestCart(productId: string) {
  write(read().filter((i) => i.productId !== productId));
}

export function clearGuestCart() {
  write([]);
}
