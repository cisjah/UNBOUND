
import { useEffect, useState } from "react";

const STORAGE_PREFIX = "unbound-cart-v2";

function getStorageKey(userId) {
  return userId
    ? `${STORAGE_PREFIX}-user-${userId}`
    : `${STORAGE_PREFIX}-guest`;
}

function readCart(storageKey) {
  try {
    const saved = localStorage.getItem(storageKey);
    const parsed = saved ? JSON.parse(saved) : [];

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        Number.isFinite(Number(item.price)) &&
        Number(item.price) >= 0 &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0
    );
  } catch {
    return [];
  }
}

export default function useShoppingCart(userId = null) {
  const storageKey = getStorageKey(userId);

  const [cartState, setCartState] = useState(() => ({
    key: storageKey,
    items: readCart(storageKey)
  }));

  const [cartMessage, setCartMessage] = useState("");

  const cart =
    cartState.key === storageKey
      ? cartState.items
      : readCart(storageKey);

  function updateCart(updater) {
    const currentCart =
      cartState.key === storageKey
        ? cartState.items
        : readCart(storageKey);

    const nextCart =
      typeof updater === "function"
        ? updater(currentCart)
        : updater;

    setCartState({
      key: storageKey,
      items: nextCart
    });

    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify(nextCart)
      );
    } catch {
      // Cart can still work if browser storage is unavailable.
    }
  }

  useEffect(() => {
    setCartState({
      key: storageKey,
      items: readCart(storageKey)
    });

    setCartMessage("");
  }, [storageKey]);

  function addProduct(product) {
    if (
      product.stock !== undefined &&
      product.stock <= 0
    ) {
      setCartMessage("This product is out of stock.");
      return;
    }

    const existing = cart.find(
      (item) => item.id === product.id
    );

    if (
      existing &&
      product.stock !== undefined &&
      existing.quantity >= product.stock
    ) {
      setCartMessage(
        "You have reached the available stock."
      );
      return;
    }

    updateCart((old) => {
      const found = old.find(
        (item) => item.id === product.id
      );

      if (found) {
        return old.map((item) =>
          item.id === product.id
            ? {
                ...item,
                quantity: item.quantity + 1
              }
            : item
        );
      }

      return [
        ...old,
        {
          ...product,
          quantity: 1
        }
      ];
    });

    setCartMessage(
      `${product.name} added to your bag!`
    );
  }

  function increase(id) {
    updateCart((old) =>
      old.map((item) => {
        if (item.id !== id) return item;

        if (
          item.stock !== undefined &&
          item.quantity >= item.stock
        ) {
          return item;
        }

        return {
          ...item,
          quantity: item.quantity + 1
        };
      })
    );
  }

  function decrease(id) {
    updateCart((old) =>
      old
        .map((item) =>
          item.id === id
            ? {
                ...item,
                quantity: item.quantity - 1
              }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function remove(id) {
    updateCart((old) =>
      old.filter((item) => item.id !== id)
    );
  }

  function clearCart() {
    updateCart([]);
  }

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  return {
    cart,
    cartCount,
    cartMessage,
    setCartMessage,
    addProduct,
    increase,
    decrease,
    remove,
    clearCart
  };
}
