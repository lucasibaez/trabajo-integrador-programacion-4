import { useCartStore } from '../stores/cartStore';

export const useCart = () => {
  const { items, addItem, removeItem, updateQuantity, clearCart, subtotal, totalItems } = useCartStore();
  
  return { 
    cart: items, 
    addToCart: addItem, 
    removeFromCart: removeItem,
    updateQuantity,
    clearCart, 
    subtotal,
    totalItems 
  };
};