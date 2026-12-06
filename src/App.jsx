
import { useEffect, useRef, useState } from "react";
import { supabase } from "./supabaseClient";
import { getUserRole } from "./roles";
import { placeOrder } from "./checkout";
import { requestPasswordReset, updatePassword } from "./auth";

import SellerProducts from "./SellerProducts";
import SellerOrders from "./SellerOrders";
import SellerSalesOverview from "./SellerSalesOverview";
import CustomerOrderHistory from "./CustomerOrderHistory";
import AdminDashboard from "./AdminDashboard";
import ShoppingCart from "./ShoppingCart";
import useShoppingCart from "./useShoppingCart";

import {
  Search,
  Heart,
  ShoppingBag,
  ArrowUpRight,
  Menu,
  X,
  CheckCircle2,
  Trash2,
  Package,
  UserRound,
  Users,
  Store,
  ClipboardList,
  BarChart3,
  ShieldCheck,
  Boxes
} from "lucide-react";

const demoProducts = [
  {
    id: "demo-1",
    name: "The Linen Overshirt",
    price: 1290,
    rating: "4.9",
    category: "Women",
    description: "A lightweight linen-inspired overshirt for everyday wear.",
    image_url: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80",
    demo: true
  },
  {
    id: "demo-2",
    name: "The Ease Blazer",
    price: 2490,
    rating: "4.8",
    category: "Women",
    description: "A versatile blazer designed for a polished everyday look.",
    image_url: "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=900&q=80",
    demo: true
  },
  {
    id: "demo-3",
    name: "Everyday Sneaker",
    price: 1890,
    rating: "4.7",
    category: "Accessories",
    description: "A casual everyday sneaker that pairs easily with different outfits.",
    image_url: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80",
    demo: true
  },
  {
    id: "demo-4",
    name: "Cloud Cotton Knit",
    price: 1490,
    rating: "4.9",
    category: "Men",
    description: "A comfortable cotton knit for relaxed everyday styling.",
    image_url: "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80",
    demo: true
  }
];

const photo = (id) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;

const formatPrice = (price) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP"
  }).format(Number(price || 0));

export default function App() {
  const [page, setPage] = useState("home");
  const [sellerPage, setSellerPage] = useState("dashboard");

  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [role, setRole] = useState(null);
  const [roleLoading, setRoleLoading] = useState(true);
  const [roleError, setRoleError] = useState("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  const [recoveryMode, setRecoveryMode] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [recoveryLoading, setRecoveryLoading] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const [favorites, setFavorites] = useState([]);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [wishlistError, setWishlistError] = useState("");
  const [notice, setNotice] = useState("");

  const [storeProducts, setStoreProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");

  const [selectedProduct, setSelectedProduct] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef(null);

  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const checkoutInProgress = useRef(false);
  const [checkoutMessage, setCheckoutMessage] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const {
    cart,
    cartCount,
    cartMessage,
    setCartMessage,
    addProduct,
    increase,
    decrease,
    remove,
    clearCart
  } = useShoppingCart(user?.id ?? null);

  async function loadStoreProducts() {
    setProductsLoading(true);
    setProductsError("");

    const { data, error } = await supabase
      .from("products")
      .select("id, seller_id, name, description, category, price, stock, image_url, created_at")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) {
      setProductsError(error.message);
      setStoreProducts([]);
    } else {
      setStoreProducts(data || []);
    }

    setProductsLoading(false);
  }

  async function loadWishlist(customerId) {
    if (!customerId) {
      setFavorites([]);
      return;
    }

    setWishlistLoading(true);
    setWishlistError("");

    const { data, error } = await supabase
      .from("wishlist_items")
      .select("id, product_id")
      .eq("customer_id", customerId);

    if (error) {
      console.error("WISHLIST LOAD ERROR:", error);
      setWishlistError(error.message);
      setWishlistLoading(false);
      return;
    }

    setFavorites((data || []).map((item) => item.product_id));
    setWishlistLoading(false);
  }

  useEffect(() => {
    loadStoreProducts();
  }, []);

  useEffect(() => {
    let active = true;

    supabase.auth.getUser().then(({ data, error }) => {
      if (!active) return;

      setUser(error ? null : data.user ?? null);
      setAuthReady(true);
    });

    const { data: listener } =
      supabase.auth.onAuthStateChange((event, session) => {
        if (!active) return;

        setUser(session?.user ?? null);
        setAuthReady(true);

        if (event === "PASSWORD_RECOVERY") {
          setRecoveryMode(true);
          setPage("reset-password");
          setNotice("");
        }
      });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!authReady) return;

    if (user?.id) {
      loadWishlist(user.id);
    } else {
      setFavorites([]);
      setWishlistError("");
      setWishlistLoading(false);
    }
  }, [authReady, user?.id]);

  useEffect(() => {
    let active = true;

    if (!authReady) return;

    if (!user) {
      setRole(null);
      setRoleError("");
      setRoleLoading(false);
      return;
    }

    setRoleLoading(true);
    setRole(null);
    setRoleError("");

    getUserRole()
      .then((result) => {
        if (active) setRole(result);
      })
      .catch((error) => {
        if (active) {
          setRoleError(error.message || "Unable to load role.");
        }
      })
      .finally(() => {
        if (active) setRoleLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authReady, user?.id]);

  useEffect(() => {
    if (cartMessage) {
      setNotice(cartMessage);
      setCartMessage("");
    }
  }, [cartMessage, setCartMessage]);

  async function login(event) {
    event.preventDefault();

    if (authLoading) return;

    setAuthLoading(true);
    setNotice("");

    try {
      if (page === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim() }
          }
        });

        if (error) throw error;

        setPassword("");

        if (data.session) {
          setUser(data.user);
          setPage("home");
          setNotice("Welcome to UNBOUND!");
        } else {
          setNotice(
            "Registration submitted. Check your email to confirm your account, then log in."
          );
        }
      } else {
        const { data, error } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password
          });

        if (error) throw error;

        setUser(data.user);
        setPassword("");
        setPage("home");
        setNotice("Welcome back! Open your bag to continue checkout.");
      }
    } catch (error) {
      setNotice(error.message || "Something went wrong.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function sendRecoveryEmail(event) {
    event.preventDefault();

    if (recoveryLoading) return;

    setRecoveryLoading(true);
    setNotice("");

    try {
      await requestPasswordReset(email.trim());
      setNotice(
        "Password recovery email sent. Check your inbox and use the newest link."
      );
    } catch (error) {
      console.error("PASSWORD RECOVERY EMAIL ERROR:", error);
      setNotice(error.message || "Unable to send recovery email.");
    } finally {
      setRecoveryLoading(false);
    }
  }

  async function saveNewPassword(event) {
    event.preventDefault();

    if (recoveryLoading) return;

    if (newPassword.length < 8) {
      setNotice("Your password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setNotice("Your passwords do not match.");
      return;
    }

    setRecoveryLoading(true);
    setNotice("");

    try {
      await updatePassword(newPassword);

      setNewPassword("");
      setConfirmPassword("");
      setPassword("");
      setRecoveryMode(false);
      setPage("login");

      setNotice(
        "Password updated successfully! You can now log in with your new password."
      );
    } catch (error) {
      console.error("PASSWORD UPDATE ERROR:", error);
      setNotice(error.message || "Unable to update password.");
    } finally {
      setRecoveryLoading(false);
    }
  }

  async function logout() {
    if (checkoutInProgress.current) return;

    const { error } = await supabase.auth.signOut();

    if (error) {
      setNotice(error.message);
      return;
    }

    setUser(null);
    setRole(null);
    setFavorites([]);
    setSellerPage("dashboard");
    setPage("home");
    setNotice("You have logged out.");
  }

  function openDashboard() {
    if (!user) {
      setNotice("");
      setPage("login");
      return;
    }

    setSellerPage("dashboard");
    setPage("dashboard");
  }

  function openCart() {
    setCheckoutMessage("");
    setPage("cart");
    setMenuOpen(false);
  }

  function openWishlist() {
    if (!user) {
      setNotice("Please log in to save and view your wishlist.");
      setPage("login");
      return;
    }

    setPage("wishlist");
    setMenuOpen(false);
    setNotice("");
  }

  function addToCart(product) {
    addProduct(product);
  }

  async function toggleFavorite(product) {
    if (!user) {
      setNotice("Please log in to use your wishlist.");
      setPage("login");
      return;
    }

    if (!product || product.demo || String(product.id).startsWith("demo-")) {
      setNotice("Sample products cannot be saved to your wishlist.");
      return;
    }

    if (wishlistLoading) return;

    const alreadySaved = favorites.includes(product.id);

    if (alreadySaved) {
      const { error } = await supabase
        .from("wishlist_items")
        .delete()
        .eq("customer_id", user.id)
        .eq("product_id", product.id);

      if (error) {
        setNotice(`Unable to remove wishlist item: ${error.message}`);
        return;
      }

      setFavorites((old) => old.filter((id) => id !== product.id));
      setNotice("Product removed from your wishlist.");
    } else {
      const { error } = await supabase
        .from("wishlist_items")
        .insert({
          customer_id: user.id,
          product_id: product.id
        });

      if (error) {
        setNotice(`Unable to save product: ${error.message}`);
        return;
      }

      setFavorites((old) =>
        old.includes(product.id) ? old : [...old, product.id]
      );

      setNotice("Product added to your wishlist!");
    }
  }

  async function removeFromWishlist(productId) {
    if (!user) return;

    const { error } = await supabase
      .from("wishlist_items")
      .delete()
      .eq("customer_id", user.id)
      .eq("product_id", productId);

    if (error) {
      setNotice(`Unable to remove product: ${error.message}`);
      return;
    }

    setFavorites((old) => old.filter((id) => id !== productId));
    setNotice("Product removed from your wishlist.");
  }

  async function moveToBag(product) {
    addToCart(product);
    await removeFromWishlist(product.id);
  }

  function openProduct(product) {
    setSelectedProduct(product);
    setPage("product-details");
    setMenuOpen(false);
    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function scrollToSection(id) {
    setPage("home");
    setMenuOpen(false);

    setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({
        behavior: "smooth"
      });
    }, 0);
  }

  function selectCategory(category) {
    setActiveCategory(category);
    setSearchQuery("");
    scrollToSection("trending");
  }

  function openSearch() {
    setSearchOpen(true);
    setPage("home");
    setMenuOpen(false);

    setTimeout(() => {
      document.getElementById("trending")?.scrollIntoView({
        behavior: "smooth"
      });
      searchInputRef.current?.focus();
    }, 100);
  }

  async function handleCheckout(shippingInfo) {
    if (checkoutInProgress.current) return;

    setCheckoutMessage("");

    if (!shippingInfo) {
      setCheckoutMessage("Please complete your delivery information.");
      return;
    }

    if (!authReady) {
      setCheckoutMessage("Please wait while we check your account.");
      return;
    }

    if (!user) {
      setCheckoutMessage("Please log in first. Your shopping bag is saved.");
      setPage("login");
      return;
    }

    if (cart.length === 0) {
      setCheckoutMessage("Your shopping bag is empty.");
      return;
    }

    if (cart.some((item) => item.demo)) {
      setCheckoutMessage(
        "Sample products cannot be ordered. Please choose real seller products."
      );
      return;
    }

    checkoutInProgress.current = true;
    setCheckoutLoading(true);

    try {
      const {
        data: { user: currentUser },
        error: authError
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!currentUser) {
        throw new Error("Your session has expired. Please log in again.");
      }

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role")
          .eq("id", currentUser.id)
          .maybeSingle();

      if (profileError) throw profileError;

      if (!profile) {
        throw new Error("Your account profile could not be found.");
      }

      const currentRole = String(profile.role || "")
        .trim()
        .toLowerCase();

      setRole(currentRole);

      if (currentRole !== "customer") {
        throw new Error(
          `Checkout requires a customer account. Detected role: ${currentRole || "unknown"}.`
        );
      }

      const orderId = await placeOrder(cart, shippingInfo);

      setConfirmedOrder({
        id: orderId,
        itemCount: cartCount
      });

      clearCart();
      await loadStoreProducts();

      setPage("order-success");
      setNotice("");
    } catch (error) {
      console.error("CHECKOUT ERROR:", error);
      setCheckoutMessage(error.message || "Could not place your order.");
    } finally {
      checkoutInProgress.current = false;
      setCheckoutLoading(false);
    }
  }

  const visibleProducts =
    storeProducts.length > 0
      ? storeProducts
      : productsError
        ? []
        : demoProducts;

  const filteredProducts = visibleProducts.filter((product) => {
    const query = searchQuery.trim().toLowerCase();

    const matchesSearch =
      !query ||
      product.name?.toLowerCase().includes(query) ||
      product.description?.toLowerCase().includes(query) ||
      product.category?.toLowerCase().includes(query);

    const matchesCategory =
      activeCategory === "All" ||
      activeCategory === "New Arrivals" ||
      product.category?.toLowerCase() === activeCategory.toLowerCase();

    return matchesSearch && matchesCategory;
  });

  const displayedProducts =
    activeCategory === "New Arrivals"
      ? filteredProducts.slice(0, 8)
      : filteredProducts;

  const wishlistProducts = storeProducts.filter((product) =>
    favorites.includes(product.id)
  );

  if (page === "forgot-password") {
    return (
      <main className="auth-page">
        <button className="wordmark auth-brand" onClick={() => setPage("home")}>
          UNBOUND
        </button>

        <section className="auth-card">
          <p className="eyebrow">ACCOUNT RECOVERY</p>
          <h1>Forgot your password?</h1>
          <p className="muted">Enter your account email to receive a recovery link.</p>

          <form onSubmit={sendRecoveryEmail}>
            <label>
              Email address
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </label>

            <button className="btn btn-dark full" type="submit" disabled={recoveryLoading}>
              {recoveryLoading ? "SENDING..." : "SEND RECOVERY LINK"}
            </button>
          </form>

          {notice && <p className="notice" role="status">{notice}</p>}

          <button className="text-button underline" onClick={() => {
            setNotice("");
            setPage("login");
          }}>
            Back to login
          </button>
        </section>
      </main>
    );
  }

  if (page === "reset-password" && recoveryMode) {
    return (
      <main className="auth-page">
        <button className="wordmark auth-brand" onClick={() => setPage("home")}>
          UNBOUND
        </button>

        <section className="auth-card">
          <p className="eyebrow">ACCOUNT RECOVERY</p>
          <h1>Reset your password.</h1>
          <p className="muted">Enter and confirm your new password below.</p>

          <form onSubmit={saveNewPassword}>
            <label>
              New password
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                autoComplete="new-password"
              />
            </label>

            <label>
              Confirm new password
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm your password"
                autoComplete="new-password"
              />
            </label>

            <button className="btn btn-dark full" type="submit" disabled={recoveryLoading}>
              {recoveryLoading ? "SAVING..." : "SAVE NEW PASSWORD"}
            </button>
          </form>

          {notice && <p className="notice" role="status">{notice}</p>}
        </section>
      </main>
    );
  }

  if (page === "wishlist") {
    return (
      <div className="dashboard">
        <header className="nav">
          <button className="wordmark" onClick={() => setPage("home")}>
            UNBOUND
          </button>

          <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
            <button className="text-button" onClick={openCart}>
              <ShoppingBag size={17} style={{ verticalAlign: "middle" }} /> BAG ({cartCount})
            </button>
            <button className="text-button" onClick={() => setPage("dashboard")}>
              MY ACCOUNT
            </button>
            <button className="text-button" onClick={() => setPage("home")}>
              BACK TO STORE
            </button>
          </div>
        </header>

        <main className="dashboard-content" style={{ maxWidth: 1100, margin: "0 auto" }}>
          <p className="eyebrow">YOUR ACCOUNT</p>
          <h1>My Wishlist</h1>
          <p className="muted">
            Your favorite pieces, saved for whenever you're ready.
          </p>

          {wishlistLoading ? (
            <p className="muted" style={{ marginTop: 30 }}>Loading your wishlist...</p>
          ) : wishlistError ? (
            <div style={{ marginTop: 25 }}>
              <p className="notice">{wishlistError}</p>
              <button className="btn btn-dark" onClick={() => loadWishlist(user.id)}>
                TRY AGAIN
              </button>
            </div>
          ) : wishlistProducts.length === 0 ? (
            <div style={{ textAlign: "center", padding: "65px 20px" }}>
              <Heart size={42} strokeWidth={1.3} />
              <h2 style={{ marginTop: 18 }}>Your wishlist is empty</h2>
              <p className="muted">
                Save products you love and come back to them later.
              </p>
              <button className="btn btn-dark" onClick={() => setPage("home")} style={{ marginTop: 18 }}>
                EXPLORE PRODUCTS
              </button>
            </div>
          ) : (
            <div className="product-grid" style={{ marginTop: 30 }}>
              {wishlistProducts.map((product) => (
                <article className="product" key={product.id}>
                  <div className="product-image">
                    <img
                      src={product.image_url || ""}
                      alt={product.name}
                      onClick={() => openProduct(product)}
                      style={{ cursor: "pointer" }}
                    />

                    <button
                      className="heart-btn"
                      aria-label={`Remove ${product.name} from wishlist`}
                      onClick={() => removeFromWishlist(product.id)}
                    >
                      <Heart size={18} fill="currentColor" />
                    </button>
                  </div>

                  <div className="product-meta">
                    <h3>{product.name}</h3>
                    <p>{formatPrice(product.price)}</p>
                    <p className="muted">
                      {product.category || "Uncategorized"}
                    </p>

                    <button
                      className="btn btn-dark full"
                      disabled={product.stock <= 0}
                      onClick={() => moveToBag(product)}
                      style={{ marginTop: 12 }}
                    >
                      {product.stock <= 0 ? "OUT OF STOCK" : "MOVE TO SHOPPING BAG"}
                    </button>

                    <button
                      className="text-button underline"
                      onClick={() => removeFromWishlist(product.id)}
                      style={{ marginTop: 12 }}
                    >
                      <Trash2 size={14} style={{ verticalAlign: "middle" }} /> REMOVE
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </main>
      </div>
    );
  }

  if (page === "product-details" && selectedProduct) {
    return (
      <div className="dashboard">
        <header className="nav">
          <button className="wordmark" onClick={() => setPage("home")}>UNBOUND</button>
          <button className="text-button" onClick={() => setPage("home")}>← Back to Shop</button>
          <button aria-label="Shopping bag" onClick={openCart}>
            <ShoppingBag size={19} /><sup>{cartCount}</sup>
          </button>
        </header>

        <main className="dashboard-content" style={{ maxWidth: 1100, margin: "0 auto", padding: "40px 24px" }}>
          <button className="text-button" onClick={() => setPage("home")} style={{ marginBottom: 25 }}>
            ← Continue browsing
          </button>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
            gap: 40,
            alignItems: "start"
          }}>
            <div style={{ background: "#eeeae5", minHeight: 350 }}>
              {selectedProduct.image_url ? (
                <img
                  src={selectedProduct.image_url}
                  alt={selectedProduct.name}
                  style={{ width: "100%", maxHeight: 600, objectFit: "contain", display: "block" }}
                />
              ) : <span>UNBOUND</span>}
            </div>

            <div style={{ paddingTop: 10 }}>
              <p className="eyebrow">PRODUCT DETAILS</p>
              <h1 style={{ fontSize: 34, marginBottom: 15 }}>{selectedProduct.name}</h1>
              <h2 style={{ marginBottom: 25 }}>{formatPrice(selectedProduct.price)}</h2>
              <hr style={{ border: 0, borderTop: "1px solid #ddd", marginBottom: 25 }} />

              <p><strong>Category:</strong> {selectedProduct.category || "Uncategorized"}</p>

              <p style={{ marginTop: 15 }}>
                <strong>Availability:</strong>{" "}
                {selectedProduct.demo
                  ? "Sample product"
                  : selectedProduct.stock > 0
                    ? `In stock (${selectedProduct.stock} available)`
                    : "Out of stock"}
              </p>

              {selectedProduct.demo && (
                <p style={{ marginTop: 15 }}>
                  <strong>Rating:</strong> {selectedProduct.rating || "Not rated"} / 5
                </p>
              )}

              <div style={{ marginTop: 25 }}>
                <h3 style={{ marginBottom: 10 }}>Product Description</h3>
                <p className="muted" style={{ lineHeight: 1.8, whiteSpace: "pre-wrap" }}>
                  {selectedProduct.description?.trim()
                    ? selectedProduct.description
                    : "No product description provided."}
                </p>
              </div>

              <button
                className="btn btn-dark full"
                style={{ marginTop: 30 }}
                disabled={!selectedProduct.demo && selectedProduct.stock <= 0}
                onClick={() => addToCart(selectedProduct)}
              >
                {!selectedProduct.demo && selectedProduct.stock <= 0 ? "OUT OF STOCK" : "ADD TO BAG"}
              </button>

              <button
                className="btn btn-outline full"
                style={{ marginTop: 12 }}
                onClick={() => toggleFavorite(selectedProduct)}
              >
                <Heart
                  size={17}
                  fill={favorites.includes(selectedProduct.id) ? "currentColor" : "none"}
                  style={{ verticalAlign: "middle", marginRight: 8 }}
                />
                {favorites.includes(selectedProduct.id) ? "SAVED TO WISHLIST" : "ADD TO WISHLIST"}
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (page === "order-success") {
    return (
      <div className="dashboard">
        <header className="nav">
          <button className="wordmark" onClick={() => setPage("home")}>UNBOUND</button>
        </header>

        <section className="dashboard-content" style={{ maxWidth: 650, margin: "0 auto", textAlign: "center", paddingTop: 70 }}>
          <CheckCircle2 size={64} color="#47785b" strokeWidth={1.5} />
          <p className="eyebrow" style={{ marginTop: 24 }}>ORDER CONFIRMED</p>
          <h1>Thank you for your order!</h1>
          <p className="muted">Your UNBOUND order has been saved successfully.</p>

          <div style={{ padding: 24, margin: "30px 0", border: "1px solid #ddd", background: "#fff", textAlign: "left" }}>
            <p className="muted">Order ID</p>
            <p style={{ fontWeight: "bold", overflowWrap: "anywhere" }}>{confirmedOrder?.id || "Unavailable"}</p>
            <p className="muted">Items ordered: {confirmedOrder?.itemCount || 0}</p>
            <p className="muted">Status: Pending</p>
          </div>

          <p className="muted">Payment method: Cash on Delivery. Please pay when your order is delivered.</p>

          <button className="btn btn-dark" onClick={() => {
            loadStoreProducts();
            setPage("home");
          }} style={{ marginTop: 20 }}>
            CONTINUE SHOPPING
          </button>
        </section>
      </div>
    );
  }

  if (page === "cart") {
    return (
      <ShoppingCart
        cart={cart}
        onBack={() => {
          loadStoreProducts();
          setPage("home");
        }}
        onIncrease={increase}
        onDecrease={decrease}
        onRemove={remove}
        onCheckout={handleCheckout}
        checkoutLoading={checkoutLoading}
        message={checkoutMessage}
      />
    );
  }

  if (page === "login" || page === "signup") {
    return (
      <main className="auth-page">
        <button className="wordmark auth-brand" onClick={() => setPage("home")}>UNBOUND</button>

        <section className="auth-card">
          <p className="eyebrow">STYLE WITHOUT LIMITS</p>
          <h1>{page === "login" ? "Welcome back." : "Join UNBOUND."}</h1>
          <p className="muted">
            {page === "login"
              ? "Sign in to continue your journey."
              : "Create an account to discover your style."}
          </p>

          <form onSubmit={login}>
            {page === "signup" && (
              <label>
                Full name
                <input
                  required
                  placeholder="Your name"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </label>
            )}

            <label>
              Email address
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </label>

            <label>
              Password
              <div className="password-wrap">
                <input
                  required
                  minLength={8}
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  autoComplete={page === "login" ? "current-password" : "new-password"}
                />
                <button type="button" className="text-button" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </label>

            {page === "signup" && (
              <label>
                Account type
                <select value="customer" disabled>
                  <option value="customer">Customer</option>
                </select>
              </label>
            )}

            {page === "login" && (
              <div className="forgot">
                <button type="button" className="text-button underline" onClick={() => {
                  setNotice("");
                  setPage("forgot-password");
                }}>
                  Forgot password?
                </button>
              </div>
            )}

            <button className="btn btn-dark full" type="submit" disabled={authLoading}>
              {authLoading ? "PLEASE WAIT..." : page === "login" ? "LOG IN" : "CREATE ACCOUNT"}
            </button>
          </form>

          {notice && <p className="notice" role="status">{notice}</p>}

          <p className="auth-switch">
            {page === "login" ? "New to UNBOUND?" : "Already have an account?"}{" "}
            <button className="text-button underline" onClick={() => {
              setNotice("");
              setPage(page === "login" ? "signup" : "login");
            }}>
              {page === "login" ? "Create an account" : "Log in"}
            </button>
          </p>

          <p className="tiny-note">
            New accounts start as customers. Seller and admin roles are assigned separately.
          </p>
        </section>
      </main>
    );
  }

  if (
    page === "dashboard" &&
    sellerPage === "products" &&
    user &&
    role === "seller" &&
    !roleLoading &&
    !roleError
  ) {
    return (
      <SellerProducts
        user={user}
        onBack={() => {
          setSellerPage("dashboard");
          loadStoreProducts();
        }}
      />
    );
  }

  if (
    page === "dashboard" &&
    sellerPage === "orders" &&
    user &&
    role === "seller" &&
    !roleLoading &&
    !roleError
  ) {
    return (
      <SellerOrders
        user={user}
        onBack={() => setSellerPage("dashboard")}
      />
    );
  }

  if (
    page === "dashboard" &&
    sellerPage === "sales" &&
    user &&
    role === "seller" &&
    !roleLoading &&
    !roleError
  ) {
    return (
      <SellerSalesOverview
        user={user}
        onBack={() => setSellerPage("dashboard")}
      />
    );
  }

  if (
    page === "dashboard" &&
    user &&
    role === "admin" &&
    !roleLoading &&
    !roleError
  ) {
    return (
      <AdminDashboard
        onBack={() => {
          setPage("home");
        }}
      />
    );
  }

  if (page === "customer-orders") {
    return (
      <CustomerOrderHistory
        user={user}
        onBack={() => setPage("dashboard")}
      />
    );
  }

  if (page === "dashboard") {
    const dashboardCards = {
      customer: [
        {
          title: "My Orders",
          description: "View your purchases, delivery details, and order status.",
          actionLabel: "VIEW ORDER HISTORY",
          icon: Package,
          action: () => setPage("customer-orders"),
          available: true
        },
        {
          title: "My Wishlist",
          description: `${favorites.length} saved items in your wishlist.`,
          actionLabel: "VIEW SAVED ITEMS",
          icon: Heart,
          action: openWishlist,
          available: true
        },
        {
          title: "Shopping Bag",
          description: `${cartCount} items currently in your shopping bag.`,
          actionLabel: "OPEN SHOPPING BAG",
          icon: ShoppingBag,
          action: openCart,
          available: true
        },
        {
          title: "Account Details",
          description: "Review your personal account information.",
          actionLabel: "VIEW ACCOUNT DETAILS",
          icon: UserRound,
          action: () =>
            document.getElementById("dashboard-profile")?.scrollIntoView({
              behavior: "smooth"
            }),
          available: true
        }
      ],

      seller: [
        {
          title: "Product Management",
          description: "Add new products and manage your existing listings.",
          actionLabel: "MANAGE PRODUCTS",
          icon: Store,
          action: () => setSellerPage("products"),
          available: true
        },
        {
          title: "Customer Orders",
          description: "Review and prepare orders placed by customers.",
          actionLabel: "VIEW CUSTOMER ORDERS",
          icon: ClipboardList,
          action: () => setSellerPage("orders"),
          available: true
        },
        {
          title: "Sales Overview",
          description: "Monitor your sales and marketplace performance.",
          actionLabel: "VIEW SALES OVERVIEW",
          icon: BarChart3,
          action: () => setSellerPage("sales"),
          available: true
        }
      ],

      admin: [
        {
          title: "Customer Management",
          description: "Manage and review customer accounts.",
          actionLabel: "COMING SOON",
          icon: Users,
          available: false
        },
        {
          title: "Seller Applications",
          description: "Review seller access and application records.",
          actionLabel: "COMING SOON",
          icon: ShieldCheck,
          available: false
        },
        {
          title: "Products & Orders",
          description: "Monitor marketplace products and customer orders.",
          actionLabel: "COMING SOON",
          icon: Boxes,
          available: false
        }
      ]
    };

    const dashboardTitles = {
      customer: {
        eyebrow: "YOUR ACCOUNT",
        title: "Welcome to your account.",
        description: "Everything you need for your UNBOUND shopping experience."
      },
      seller: {
        eyebrow: "SELLER STUDIO",
        title: "Your seller workspace.",
        description: "Manage your products and keep track of your marketplace activity."
      },
      admin: {
        eyebrow: "PLATFORM MANAGEMENT",
        title: "UNBOUND administration.",
        description: "Your central workspace for marketplace management."
      }
    };

    const dashboard = dashboardTitles[role];
    const cards = dashboardCards[role] || [];

    const displayName =
      user?.user_metadata?.full_name ||
      user?.email?.split("@")[0] ||
      "User";

    return (
      <div className="dashboard">
        <header className="nav">
          <button
            className="wordmark"
            onClick={() => {
              loadStoreProducts();
              setPage("home");
            }}
          >
            UNBOUND
          </button>

          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <button
              className="text-button"
              onClick={() => {
                loadStoreProducts();
                setPage("home");
              }}
            >
              ← BACK TO STORE
            </button>

            <button
              className="text-button"
              onClick={logout}
            >
              LOG OUT
            </button>
          </div>
        </header>

        <main className="dashboard-content">
          {!user ? (
            <div>
              <h1>Please log in</h1>
              <p className="muted">
                Sign in to access your UNBOUND account.
              </p>
              <button
                className="btn btn-dark"
                onClick={() => setPage("login")}
              >
                LOG IN
              </button>
            </div>
          ) : roleLoading ? (
            <div>
              <p className="eyebrow">YOUR ACCOUNT</p>
              <h1>Loading your dashboard...</h1>
              <p className="muted">
                Checking your account permissions.
              </p>
            </div>
          ) : roleError ? (
            <div>
              <p className="eyebrow">ACCOUNT ERROR</p>
              <h1>Unable to load your account.</h1>
              <p className="notice">{roleError}</p>
              <button
                className="btn btn-dark"
                onClick={() => window.location.reload()}
              >
                TRY AGAIN
              </button>
            </div>
          ) : !dashboard ? (
            <div>
              <p className="eyebrow">YOUR ACCOUNT</p>
              <h1>Account role unavailable.</h1>
              <p className="muted">
                Your account does not have a recognized role.
              </p>
            </div>
          ) : (
            <>
              <section className="dashboard-welcome">
                <p className="eyebrow">{dashboard.eyebrow}</p>

                <h1>{dashboard.title}</h1>

                <p className="muted">
                  {dashboard.description}
                </p>

                <div className="dashboard-profile">
                  <div>
                    <p className="eyebrow">SIGNED-IN ACCOUNT</p>
                    <h2>{displayName}</h2>
                    <p>
                      <strong>Email:</strong> {user.email}
                    </p>
                    <p>
                      <strong>Account type:</strong>{" "}
                      {role.charAt(0).toUpperCase() + role.slice(1)}
                    </p>
                  </div>
                </div>
              </section>

              <section>
                <h2 className="dashboard-section-title">
                  {role === "customer"
                    ? "Your account shortcuts"
                    : role === "seller"
                      ? "Seller workspace"
                      : "Management tools"}
                </h2>

                <div className="dashboard-grid">
                  {cards.map((card) => {
                    const Icon = card.icon;

                    return (
                      <article
                        className={`dash-card ${card.available ? "dash-card-active" : "dash-card-disabled"}`}
                        key={card.title}
                        onClick={card.available ? card.action : undefined}
                        onKeyDown={(event) => {
                          if (
                            card.available &&
                            (event.key === "Enter" || event.key === " ")
                          ) {
                            event.preventDefault();
                            card.action();
                          }
                        }}
                        role={card.available ? "button" : undefined}
                        tabIndex={card.available ? 0 : undefined}
                        aria-disabled={!card.available}
                      >
                        <Icon
                          className="dash-card-icon"
                          size={25}
                          strokeWidth={1.5}
                        />

                        {card.available && (
                          <ArrowUpRight
                            className="dash-card-arrow"
                            size={18}
                          />
                        )}

                        <h3>{card.title}</h3>

                        <p>{card.description}</p>

                        <span className="dash-card-action">
                          {card.actionLabel}
                        </span>
                      </article>
                    );
                  })}
                </div>
              </section>

              {role === "customer" && (
                <section
                  id="dashboard-profile"
                  className="dashboard-profile dashboard-account-details"
                >
                  <p className="eyebrow">PERSONAL INFORMATION</p>
                  <h2>Account Details</h2>

                  <div className="shipping-details">
                    <div>
                      <p className="shipping-detail-label">Full Name</p>
                      <p className="shipping-detail-value">
                        {user.user_metadata?.full_name || "Not provided"}
                      </p>
                    </div>

                    <div>
                      <p className="shipping-detail-label">Email Address</p>
                      <p className="shipping-detail-value">
                        {user.email || "Not available"}
                      </p>
                    </div>

                    <div>
                      <p className="shipping-detail-label">Account Type</p>
                      <p className="shipping-detail-value">
                        Customer
                      </p>
                    </div>
                  </div>
                </section>
              )}

              <div style={{ marginTop: 35 }}>
                <button
                  className="btn btn-outline"
                  onClick={logout}
                >
                  LOG OUT OF YOUR ACCOUNT
                </button>
              </div>
            </>
          )}
        </main>
      </div>
    );
  }

  return (
    <>
      <header className="nav">
        <button className="wordmark" onClick={() => setPage("home")}>UNBOUND</button>

        <nav className={menuOpen ? "nav-links open" : "nav-links"}>
          <button onClick={() => {
            setPage("home");
            setMenuOpen(false);
          }}>Home</button>

          <button onClick={() => scrollToSection("trending")}>Shop</button>
          <button onClick={() => scrollToSection("explore")}>Categories</button>
          <button onClick={() => scrollToSection("studio")}>About</button>
          <button onClick={() => setNotice("Contact page will be added later.")}>Contact</button>
        </nav>

        <div className="nav-actions">
          <button aria-label="Search products" onClick={openSearch}>
            <Search size={19} />
          </button>

          <button aria-label="Wishlist" onClick={openWishlist}>
            <Heart size={19} />
            <sup>{favorites.length}</sup>
          </button>

          <button aria-label="Shopping bag" onClick={openCart}>
            <ShoppingBag size={19} />
            <sup>{cartCount}</sup>
          </button>

          {user ? (
            <>
              <button className="login-link" onClick={openDashboard}>My Account</button>
              <button className="login-link" onClick={logout}>Log out</button>
            </>
          ) : (
            <button className="login-link" onClick={() => {
              setNotice("");
              setPage("login");
            }}>
              Log in
            </button>
          )}

          <button className="mobile-menu" aria-label="Toggle menu" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      {notice && (
        <div className="toast" role="status">
          {notice}
          <button onClick={() => setNotice("")} aria-label="Dismiss">×</button>
        </div>
      )}

      <main>
        <section className="hero">
          <img src={photo("photo-1539109136881-3be0616acf4b")} alt="Minimal fashion editorial" />
          <div className="hero-shade"></div>

          <div className="hero-copy">
            <p className="eyebrow">THE AUTUMN EDIT</p>
            <h1>Break Free. Define Your Style.</h1>
            <p>
              Everyday pieces with room to move, made for the version of you that refuses to stand still.
            </p>
            <button className="btn btn-light" onClick={() => scrollToSection("trending")}>
              SHOP NOW <ArrowUpRight size={15} />
            </button>
          </div>
        </section>

        <section className="section" id="explore">
          <p className="eyebrow">EXPLORE</p>
          <h2>Made to be worn your way.</h2>

          <div className="category-grid">
            {[
              ["Women", "photo-1483985988355-763728e1935b"],
              ["Men", "photo-1519085360753-af0119f7cbe7"],
              ["New Arrivals", "photo-1521572163474-6864f9cf17ab"],
              ["Accessories", "photo-1490481651871-ab68de25d43d"]
            ].map(([name, id]) => (
              <button
                className="category-card"
                key={name}
                onClick={() => selectCategory(name)}
              >
                <img src={photo(id)} alt="" />
                <span>{name}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="section trending" id="trending">
          <div className="section-heading">
            <div>
              <p className="eyebrow">JUST LANDED</p>
              <h2>Trending Now</h2>
            </div>

            <button className="btn btn-outline" onClick={loadStoreProducts}>
              REFRESH PRODUCTS
            </button>
          </div>

          <div className="product-tools">
            <div className="product-search">
              <Search size={18} />
              <input
                ref={searchInputRef}
                type="search"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                aria-label="Search products"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="clear-search"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <div className="product-filters" aria-label="Filter products by category">
              {["All", "Women", "Men", "Accessories", "New Arrivals"].map((category) => (
                <button
                  key={category}
                  type="button"
                  className={`filter-chip ${activeCategory === category ? "active" : ""}`}
                  onClick={() => setActiveCategory(category)}
                  aria-pressed={activeCategory === category}
                >
                  {category === "All" ? "All Products" : category}
                </button>
              ))}
            </div>
          </div>

          {productsLoading && <p className="muted">Loading products...</p>}

          {productsError && (
            <p className="notice" role="status">
              Unable to load products: {productsError}
            </p>
          )}

          {!productsLoading && !productsError && storeProducts.length === 0 && (
            <p className="muted">Showing sample products until sellers add listings.</p>
          )}

          {!productsLoading && displayedProducts.length === 0 && (
            <div className="no-products">
              <h3>No products found</h3>
              <p className="muted">
                Try another search term or select a different category.
              </p>
              <button
                className="btn btn-outline"
                onClick={() => {
                  setSearchQuery("");
                  setActiveCategory("All");
                }}
              >
                CLEAR FILTERS
              </button>
            </div>
          )}

          <div className="product-grid">
            {!productsLoading && displayedProducts.map((product) => (
              <article className="product" key={product.id}>
                <div className="product-image">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      onClick={() => openProduct(product)}
                      style={{ cursor: "pointer" }}
                      title="View product details"
                    />
                  ) : (
                    <div
                      onClick={() => openProduct(product)}
                      style={{
                        width: "100%",
                        height: "100%",
                        minHeight: 280,
                        background: "#eeeae5",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#777",
                        fontSize: 14,
                        cursor: "pointer"
                      }}
                    >
                      UNBOUND
                    </div>
                  )}

                  <button
                    className="heart-btn"
                    aria-label={`${favorites.includes(product.id) ? "Remove" : "Save"} ${product.name}`}
                    onClick={() => toggleFavorite(product)}
                  >
                    <Heart
                      size={18}
                      fill={favorites.includes(product.id) ? "currentColor" : "none"}
                    />
                  </button>

                  <button
                    className="quick-add"
                    disabled={!product.demo && product.stock <= 0}
                    onClick={() => addToCart(product)}
                  >
                    {!product.demo && product.stock <= 0 ? "OUT OF STOCK" : "ADD TO BAG"}
                  </button>
                </div>

                <div className="product-meta">
                  <h3 onClick={() => openProduct(product)} style={{ cursor: "pointer" }} title="View product details">
                    {product.name}
                  </h3>

                  <p>{formatPrice(product.price)}</p>

                  {product.demo ? (
                    <span>★★★★★ <small>{product.rating}</small></span>
                  ) : (
                    <span><small>{product.category} · Stock: {product.stock}</small></span>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="studio" id="studio">
          <img src={photo("photo-1483985988355-763728e1935b")} alt="UNBOUND studio editorial" />

          <div>
            <p className="eyebrow">UNBOUND STUDIO</p>
            <h2>Wear what moves you.</h2>
            <p>A considered wardrobe of tactile essentials, designed to take you anywhere.</p>
            <button className="btn btn-light" onClick={() => setNotice("The UNBOUND Studio edit is coming soon.")}>
              DISCOVER THE EDIT <ArrowUpRight size={15} />
            </button>
          </div>
        </section>

        <section className="newsletter">
          <p className="eyebrow">KEEP IN TOUCH</p>
          <h2>Notes from UNBOUND.</h2>
          <p>New collections, quiet inspiration, and first access — delivered occasionally.</p>

          <form onSubmit={(event) => {
            event.preventDefault();
            setNotice("Thanks! Newsletter signup will be connected later.");
          }}>
            <input type="email" required placeholder="Your email address" aria-label="Your email address" />
            <button className="btn btn-dark">SIGN ME UP</button>
          </form>
        </section>
      </main>

      <footer>
        <div>
          <button className="wordmark" onClick={() => setPage("home")}>UNBOUND</button>
          <p>Uncomplicated pieces for wherever you're headed next.</p>
        </div>

        <div>
          <h4>SHOP</h4>
          <button onClick={() => {
            setActiveCategory("All");
            setSearchQuery("");
            scrollToSection("trending");
          }}>Shop all</button>
          <button onClick={() => selectCategory("Women")}>Women</button>
          <button onClick={() => selectCategory("Men")}>Men</button>
        </div>

        <div>
          <h4>FOLLOW</h4>
          <a href="https://instagram.com" target="_blank" rel="noreferrer">Instagram</a>
          <a href="https://tiktok.com" target="_blank" rel="noreferrer">TikTok</a>
          <a href="https://pinterest.com" target="_blank" rel="noreferrer">Pinterest</a>
        </div>

        <div className="footer-account">
          <h4>YOUR ACCOUNT</h4>
          {user ? (
            <>
              <button onClick={openDashboard}>My dashboard</button>
              <button onClick={logout}>Log out</button>
            </>
          ) : (
            <button onClick={() => {
              setNotice("");
              setPage("login");
            }}>
              Log in / Sign up
            </button>
          )}
        </div>
      </footer>

      <div className="footer-bottom">
        © 2026 UNBOUND. School project prototype.
      </div>
    </>
  );
}
