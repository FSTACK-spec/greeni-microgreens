"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem } from "@/lib/types";
type Cart = {
  items: CartItem[];
  coupon: string;
  userId?: string;
  authChecked: boolean;
  replace: (items: CartItem[]) => void;
  set: (id: string, n: number) => void;
  setCoupon: (s: string) => void;
  setUserId: (id?: string) => void;
  clear: () => void;
};
export const useCart = create<Cart>()(
  persist(
    (set) => ({
      items: [],
      coupon: "",
      userId: undefined,
      authChecked: false,
      replace: (items) => set({ items }),
      set: (id, n) =>
        set((c) => ({
          items: [
            ...c.items.filter((i) => i.variant_id !== id),
            ...(n > 0 ? [{ variant_id: id, quantity: n }] : []),
          ],
        })),
      setCoupon: (coupon) => set({ coupon }),
      setUserId: (userId) => set({ userId, authChecked: true }),
      clear: () => set({ items: [], coupon: "" }),
    }),
    {
      name: "greeni-bag-v1",
      skipHydration: true,
      partialize: (s) => ({ items: s.items, coupon: s.coupon }),
    },
  ),
);
export async function post<T = Record<string, unknown>>(
  op: string,
  data: unknown,
): Promise<T> {
  const res = await fetch("/api/store/" + op, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  let result;
  try {
    result = await res.json();
  } catch {
    throw Error("Could not reach the farm shop. Please try again.");
  }
  if (!res.ok) throw Error(result.error || "Please try again.");
  return result;
}
