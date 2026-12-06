
import { supabase } from "./supabaseClient";

export async function placeOrder(cart, shippingInfo) {
  if (!Array.isArray(cart) || cart.length === 0) {
    throw new Error("Your shopping bag is empty.");
  }

  if (cart.some((item) => item.demo)) {
    throw new Error(
      "Sample products cannot be ordered. Please choose a seller-listed product."
    );
  }

  if (!shippingInfo) {
    throw new Error("Please provide your shipping information.");
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;

  if (!user) {
    throw new Error("No authenticated user was found during checkout.");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", user.id)
    .maybeSingle();

  console.log("CHECKOUT SESSION:", {
    authenticatedUserId: user.id,
    profile,
    profileError,
  });

  if (profileError) throw profileError;

  if (!profile) {
    throw new Error("No profile was found for the authenticated account.");
  }

  const cartItems = cart.map((item) => ({
    product_id: item.id,
    quantity: item.quantity,
  }));

  const { data, error } = await supabase.rpc("place_order", {
    cart_items: cartItems,
    shipping_info: shippingInfo,
  });

  if (error) throw error;

  if (!data) {
    throw new Error("The order could not be confirmed.");
  }

  return data;
}
