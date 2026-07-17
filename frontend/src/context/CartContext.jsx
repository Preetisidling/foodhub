import { createContext, useContext, useState } from "react";
import api from "../api/axios";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [cart, setCart] = useState({ items: [], totalAmount: 0 });

  const fetchCart = async () => {
    try {
      const res = await api.get("/api/cart");
      setCart(res.data);
    } catch {
      setCart({ items: [], totalAmount: 0 });
    }
  };

  const addItem = async (item) => {
    const res = await api.post("/api/cart/items", { item });
    setCart(res.data);
  };

  const removeItem = async (itemId) => {
    const res = await api.delete(`/api/cart/items/${itemId}`);
    setCart(res.data);
  };

  const clearCart = async () => {
    await api.delete("/api/cart");
    setCart({ items: [], totalAmount: 0 });
  };

  return (
    <CartContext.Provider value={{ cart, fetchCart, addItem, removeItem, clearCart }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
