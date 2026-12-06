
import { useEffect, useRef, useState } from "react";
import { supabase } from "./supabaseClient";
import { getUserRole } from "./roles";
import { placeOrder } from "./checkout";
import {
  requestPasswordReset,
  updatePassword
} from "./auth";

import SellerProducts from "./SellerProducts";
import ShoppingCart from "./ShoppingCart";
import useShoppingCart from "./useShoppingCart";

import {
  Search,
  Heart,
  ShoppingBag,
  ArrowUpRight,
  Menu,
  X,
  CheckCircle2
} from "lucide-react";

const demoProducts = [
  {
    id: "demo-1",
    name: "The Linen Overshirt",
    price: 1290,
    rating: "4.9",
    category: "Women",
    image_url:
      "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80",
    demo: true
  },
  {
    id: "demo-2",
    name: "The Ease Blazer",
    price: 2490,
    rating: "4.8",
    category: "Women",
    image_url:
      "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=900&q=80",
    demo: true
  },
  {
    id: "demo-3",
    name: "Everyday Sneaker",
    price: 1890,
    rating: "4.7",
    category: "Accessories",
    image_url:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80",
    demo: true
  },
  {
    id: "demo-4",
    name: "Cloud Cotton Knit",
    price: 1490,
    rating: "4.9",
    category: "Men",
    image_url:
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80",
    demo: true
  }
];

const photo = (id) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;

const formatPrice = (price) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP"
  }).format(Number(price));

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

  // Password recovery states
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [recoveryLoading, setRecoveryLoading] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const [favorites, setFavorites] = useState([]);
  const [notice, setNotice] = useState("");

  const [storeProducts, setStoreProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");

  const [selectedProduct, setSelectedProduct] = useState(null);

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
      .select(
        "id, seller_id, name, category, price, stock, image_url, created_at"
      )
      .order("created_at", { ascending: false });

    if (error) {
      setProductsError(error.message);
      setStoreProducts([]);
    } else {
      setStoreProducts(data || []);
    }

    setProductsLoading(false);
  }

  useEffect(() => {
    loadStoreProducts();
  }, []);

  // Authentication and password recovery listener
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

  // Request password recovery email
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

      setNotice(
        error.message || "Unable to send recovery email."
      );
    } finally {
      setRecoveryLoading(false);
    }
  }

  // Save the new password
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

      setNotice(
        error.message || "Unable to update password."
      );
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

  function addToCart(product) {
    addProduct(product);
  }

  function toggleFavorite(product) {
    setFavorites((old) =>
      old.includes(product.id)
        ? old.filter((id) => id !== product.id)
        : [...old, product.id]
    );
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

  // Checkout
  async function handleCheckout() {
    if (checkoutInProgress.current) return;

    setCheckoutMessage("");

    if (!authReady) {
      setCheckoutMessage(
        "Please wait while we check your account."
      );
      return;
    }

    if (!user) {
      setNotice(
        "Please log in first. Your shopping bag is saved."
      );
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
        throw new Error(
          "Your session has expired. Please log in again."
        );
      }

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role")
          .eq("id", currentUser.id)
          .maybeSingle();

      if (profileError) throw profileError;

      if (!profile) {
        throw new Error(
          "Your account profile could not be found."
        );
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

      const orderId = await placeOrder(cart);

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

      setCheckoutMessage(
        error.message || "Could not place your order."
      );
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

  // FORGOT PASSWORD PAGE
  if (page === "forgot-password") {
    return (
      <main className="auth-page">
        <button
          className="wordmark auth-brand"
          onClick={() => setPage("home")}
        >
          UNBOUND
        </button>

        <section className="auth-card">
          <p className="eyebrow">ACCOUNT RECOVERY</p>

          <h1>Forgot your password?</h1>

          <p className="muted">
            Enter your seller account email to receive a recovery link.
          </p>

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

            <button
              className="btn btn-dark full"
              type="submit"
              disabled={recoveryLoading}
            >
              {recoveryLoading
                ? "SENDING..."
                : "SEND RECOVERY LINK"}
            </button>
          </form>

          {notice && (
            <p className="notice" role="status">
              {notice}
            </p>
          )}

          <button
            className="text-button underline"
            onClick={() => {
              setNotice("");
              setPage("login");
            }}
          >
            Back to login
          </button>
        </section>
      </main>
    );
  }

  // RESET PASSWORD PAGE
  if (page === "reset-password" && recoveryMode) {
    return (
      <main className="auth-page">
        <button
          className="wordmark auth-brand"
          onClick={() => setPage("home")}
        >
          UNBOUND
        </button>

        <section className="auth-card">
          <p className="eyebrow">ACCOUNT RECOVERY</p>

          <h1>Reset your password.</h1>

          <p className="muted">
            Enter and confirm your new password below.
          </p>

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

            <button
              className="btn btn-dark full"
              type="submit"
              disabled={recoveryLoading}
            >
              {recoveryLoading
                ? "SAVING..."
                : "SAVE NEW PASSWORD"}
            </button>
          </form>

          {notice && (
            <p className="notice" role="status">
              {notice}
            </p>
          )}
        </section>
      </main>
    );
  }

  // PRODUCT DETAILS PAGE
  if (page === "product-details" && selectedProduct) {
    return (
      <div className="dashboard">
        <header className="nav">
          <button
            className="wordmark"
            onClick={() => setPage("home")}
          >
            UNBOUND
          </button>

          <button
            className="text-button"
            onClick={() => setPage("home")}
          >
            ← Back to Shop
          </button>

          <button
            aria-label="Shopping bag"
            onClick={openCart}
          >
            <ShoppingBag size={19} />
            <sup>{cartCount}</sup>
          </button>
        </header>

        <main
          className="dashboard-content"
          style={{
            maxWidth: 1100,
            margin: "0 auto",
            padding: "40px 24px"
          }}
        >
          <button
            className="text-button"
            onClick={() => setPage("home")}
            style={{ marginBottom: 25 }}
          >
            ← Continue browsing
          </button>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
              gap: 40,
              alignItems: "start"
            }}
          >
            <div
              style={{
                background: "#eeeae5",
                minHeight: 350,
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              {selectedProduct.image_url ? (
                <img
                  src={selectedProduct.image_url}
                  alt={selectedProduct.name}
                  style={{
                    width: "100%",
                    maxHeight: 600,
                    objectFit: "contain",
                    display: "block"
                  }}
                />
              ) : (
                <span style={{ color: "#777" }}>
                  UNBOUND
                </span>
              )}
            </div>

            <div style={{ paddingTop: 10 }}>
              <p className="eyebrow">
                PRODUCT DETAILS
              </p>

              <h1
                style={{
                  fontSize: 34,
                  marginBottom: 15
                }}
              >
                {selectedProduct.name}
              </h1>

              <h2 style={{ marginBottom: 25 }}>
                {formatPrice(selectedProduct.price)}
              </h2>

              <hr
                style={{
                  border: 0,
                  borderTop: "1px solid #ddd",
                  marginBottom: 25
                }}
              />

              <p>
                <strong>Category:</strong>{" "}
                {selectedProduct.category || "Uncategorized"}
              </p>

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
                  <strong>Rating:</strong>{" "}
                  {selectedProduct.rating || "Not rated"} / 5
                </p>
              )}

              <p
                className="muted"
                style={{
                  marginTop: 25,
                  lineHeight: 1.7
                }}
              >
                Discover this item from UNBOUND.
                Add it to your shopping bag to keep
                shopping.
              </p>

              <button
                className="btn btn-dark full"
                style={{ marginTop: 30 }}
                disabled={
                  !selectedProduct.demo &&
                  selectedProduct.stock <= 0
                }
                onClick={() => addToCart(selectedProduct)}
              >
                {!selectedProduct.demo &&
                selectedProduct.stock <= 0
                  ? "OUT OF STOCK"
                  : "ADD TO BAG"}
              </button>

              <button
                className="btn btn-outline full"
                style={{ marginTop: 12 }}
                onClick={() => toggleFavorite(selectedProduct)}
              >
                <Heart
                  size={17}
                  fill={
                    favorites.includes(selectedProduct.id)
                      ? "currentColor"
                      : "none"
                  }
                  style={{
                    verticalAlign: "middle",
                    marginRight: 8
                  }}
                />

                {favorites.includes(selectedProduct.id)
                  ? "SAVED TO WISHLIST"
                  : "ADD TO WISHLIST"}
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ORDER CONFIRMATION
  if (page === "order-success") {
    return (
      <div className="dashboard">
        <header className="nav">
          <button
            className="wordmark"
            onClick={() => setPage("home")}
          >
            UNBOUND
          </button>
        </header>

        <section
          className="dashboard-content"
          style={{
            maxWidth: 650,
            margin: "0 auto",
            textAlign: "center",
            paddingTop: 70
          }}
        >
          <CheckCircle2
            size={64}
            color="#47785b"
            strokeWidth={1.5}
          />

          <p
            className="eyebrow"
            style={{ marginTop: 24 }}
          >
            ORDER CONFIRMED
          </p>

          <h1>Thank you for your order!</h1>

          <p className="muted">
            Your UNBOUND order has been saved successfully.
          </p>

          <div
            style={{
              padding: 24,
              margin: "30px 0",
              border: "1px solid #ddd",
              background: "#fff",
              textAlign: "left"
            }}
          >
            <p className="muted">Order ID</p>

            <p
              style={{
                fontWeight: "bold",
                overflowWrap: "anywhere"
              }}
            >
              {confirmedOrder?.id || "Unavailable"}
            </p>

            <p className="muted">
              Items ordered: {confirmedOrder?.itemCount || 0}
            </p>

            <p className="muted">
              Status: Pending
            </p>
          </div>

          <p className="muted">
            This is a school-project order confirmation.
            No payment has been collected.
          </p>

          <button
            className="btn btn-dark"
            onClick={() => {
              loadStoreProducts();
              setPage("home");
            }}
            style={{ marginTop: 20 }}
          >
            CONTINUE SHOPPING
          </button>
        </section>
      </div>
    );
  }

  // SHOPPING CART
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

  // LOGIN / SIGNUP
  if (page === "login" || page === "signup") {
    return (
      <main className="auth-page">
        <button
          className="wordmark auth-brand"
          onClick={() => setPage("home")}
        >
          UNBOUND
        </button>

        <section className="auth-card">
          <p className="eyebrow">STYLE WITHOUT LIMITS</p>

          <h1>
            {page === "login"
              ? "Welcome back."
              : "Join UNBOUND."}
          </h1>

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
                  autoComplete={
                    page === "login"
                      ? "current-password"
                      : "new-password"
                  }
                />

                <button
                  type="button"
                  className="text-button"
                  onClick={() => setShowPassword(!showPassword)}
                >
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
                <button
                  type="button"
                  className="text-button underline"
                  onClick={() => {
                    setNotice("");
                    setPage("forgot-password");
                  }}
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button
              className="btn btn-dark full"
              type="submit"
              disabled={authLoading}
            >
              {authLoading
                ? "PLEASE WAIT..."
                : page === "login"
                  ? "LOG IN"
                  : "CREATE ACCOUNT"}
            </button>
          </form>

          {notice && (
            <p className="notice" role="status">
              {notice}
            </p>
          )}

          <p className="auth-switch">
            {page === "login"
              ? "New to UNBOUND?"
              : "Already have an account?"}{" "}

            <button
              className="text-button underline"
              onClick={() => {
                setNotice("");
                setPage(
                  page === "login" ? "signup" : "login"
                );
              }}
            >
              {page === "login"
                ? "Create an account"
                : "Log in"}
            </button>
          </p>

          <p className="tiny-note">
            New accounts start as customers.
            Seller and admin roles are assigned separately.
          </p>
        </section>
      </main>
    );
  }

  // SELLER PRODUCT MANAGEMENT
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

  // ACCOUNT DASHBOARD
  if (page === "dashboard") {
    const dashboardData = {
      customer: {
        eyebrow: "YOUR ACCOUNT",
        title: "Your account",
        cards: [
          ["Your orders", "Review purchases and order status"],
          ["Wishlist", `${favorites.length} saved items`],
          ["Shopping bag", `${cartCount} items in your bag`]
        ]
      },
      seller: {
        eyebrow: "SELLER STUDIO",
        title: "Seller dashboard",
        cards: [
          ["Products", "Add and manage listings"],
          ["Orders", "Prepare customer orders"],
          ["Sales", "Review sales summary"]
        ]
      },
      admin: {
        eyebrow: "PLATFORM MANAGEMENT",
        title: "Admin dashboard",
        cards: [
          ["Customers", "Manage user accounts"],
          ["Seller applications", "Review seller access"],
          ["Products & orders", "Moderate marketplace activity"]
        ]
      }
    };

    const dashboard = dashboardData[role];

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

          <button
            className="text-button"
            onClick={() => {
              loadStoreProducts();
              setPage("home");
            }}
          >
            ← Back to store
          </button>
        </header>

        <section className="dashboard-content">
          {!user ? (
            <>
              <h1>Please log in</h1>

              <button
                className="btn btn-dark"
                onClick={() => setPage("login")}
              >
                LOG IN
              </button>
            </>
          ) : roleLoading ? (
            <>
              <h1>Loading your dashboard...</h1>

              <p className="muted">
                Checking your account permissions.
              </p>
            </>
          ) : roleError ? (
            <>
              <h1>Unable to load your account</h1>

              <p className="notice">{roleError}</p>
            </>
          ) : !dashboard ? (
            <>
              <h1>Account role unavailable</h1>

              <p className="muted">
                Your account does not have a recognized role.
              </p>
            </>
          ) : (
            <>
              <p className="eyebrow">
                {dashboard.eyebrow}
              </p>

              <h1>{dashboard.title}</h1>

              <p className="muted">
                Signed in as {user.email}
              </p>

              <p className="muted">
                Account role: <strong>{role}</strong>
              </p>

              <p className="muted">
                Some dashboard features are still being built.
              </p>

              {role === "seller" && (
                <button
                  className="btn btn-dark"
                  style={{ marginBottom: 24 }}
                  onClick={() => setSellerPage("products")}
                >
                  MANAGE PRODUCTS
                </button>
              )}

              {role === "customer" && (
                <button
                  className="btn btn-dark"
                  style={{ marginBottom: 24 }}
                  onClick={openCart}
                >
                  VIEW SHOPPING BAG
                </button>
              )}

              <div className="dashboard-grid">
                {dashboard.cards.map(
                  ([title, description]) => (
                    <article
                      className="dash-card"
                      key={title}
                    >
                      <h3>{title}</h3>
                      <p>{description}</p>

                      <span className="muted tiny-note">
                        {role === "seller" &&
                        title === "Products"
                          ? "Use Manage Products above"
                          : role === "customer" &&
                              title === "Shopping bag"
                            ? "Use View Shopping Bag above"
                            : "Coming in next build"}
                      </span>
                    </article>
                  )
                )}
              </div>

              <button
                className="btn btn-dark"
                onClick={logout}
              >
                LOG OUT
              </button>
            </>
          )}
        </section>
      </div>
    );
  }

  // MAIN STOREFRONT
  return (
    <>
      <header className="nav">
        <button
          className="wordmark"
          onClick={() => setPage("home")}
        >
          UNBOUND
        </button>

        <nav
          className={
            menuOpen ? "nav-links open" : "nav-links"
          }
        >
          <button
            onClick={() => {
              setPage("home");
              setMenuOpen(false);
            }}
          >
            Home
          </button>

          <button
            onClick={() => scrollToSection("trending")}
          >
            Shop
          </button>

          <button
            onClick={() => scrollToSection("explore")}
          >
            Categories
          </button>

          <button
            onClick={() => scrollToSection("studio")}
          >
            About
          </button>

          <button
            onClick={() =>
              setNotice("Contact page will be added later.")
            }
          >
            Contact
          </button>
        </nav>

        <div className="nav-actions">
          <button
            aria-label="Search"
            onClick={() =>
              setNotice("Search functionality is coming next.")
            }
          >
            <Search size={19} />
          </button>

          <button
            aria-label="Wishlist"
            onClick={() =>
              setNotice(
                `You have ${favorites.length} saved items.`
              )
            }
          >
            <Heart size={19} />
            <sup>{favorites.length}</sup>
          </button>

          <button
            aria-label="Shopping bag"
            onClick={openCart}
          >
            <ShoppingBag size={19} />
            <sup>{cartCount}</sup>
          </button>

          {user ? (
            <>
              <button
                className="login-link"
                onClick={openDashboard}
              >
                My Account
              </button>

              <button
                className="login-link"
                onClick={logout}
              >
                Log out
              </button>
            </>
          ) : (
            <button
              className="login-link"
              onClick={() => {
                setNotice("");
                setPage("login");
              }}
            >
              Log in
            </button>
          )}

          <button
            className="mobile-menu"
            aria-label="Toggle menu"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      {notice && (
        <div className="toast" role="status">
          {notice}

          <button
            onClick={() => setNotice("")}
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      )}

      <main>
        <section className="hero">
          <img
            src={photo(
              "photo-1539109136881-3be0616acf4b"
            )}
            alt="Minimal fashion editorial"
          />

          <div className="hero-shade"></div>

          <div className="hero-copy">
            <p className="eyebrow">
              THE AUTUMN EDIT
            </p>

            <h1>Break Free. Define Your Style.</h1>

            <p>
              Everyday pieces with room to move,
              made for the version of you that
              refuses to stand still.
            </p>

            <button
              className="btn btn-light"
              onClick={() =>
                scrollToSection("trending")
              }
            >
              SHOP NOW <ArrowUpRight size={15} />
            </button>
          </div>
        </section>

        <section className="section" id="explore">
          <p className="eyebrow">EXPLORE</p>
          <h2>Made to be worn your way.</h2>

          <div className="category-grid">
            {[
              [
                "Women",
                "photo-1483985988355-763728e1935b"
              ],
              [
                "Men",
                "photo-1519085360753-af0119f7cbe7"
              ],
              [
                "New Arrivals",
                "photo-1521572163474-6864f9cf17ab"
              ],
              [
                "Accessories",
                "photo-1490481651871-ab68de25d43d"
              ]
            ].map(([name, id]) => (
              <button
                className="category-card"
                key={name}
                onClick={() =>
                  setNotice(
                    `${name} category selected — filtering is coming next.`
                  )
                }
              >
                <img src={photo(id)} alt="" />
                <span>{name}</span>
              </button>
            ))}
          </div>
        </section>

        <section
          className="section trending"
          id="trending"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">
                JUST LANDED
              </p>

              <h2>Trending Now</h2>
            </div>

            <button
              className="btn btn-outline"
              onClick={loadStoreProducts}
            >
              REFRESH PRODUCTS
            </button>
          </div>

          {productsLoading && (
            <p className="muted">
              Loading products...
            </p>
          )}

          {productsError && (
            <p className="notice" role="status">
              Unable to load products:{" "}
              {productsError}
            </p>
          )}

          {!productsLoading &&
            !productsError &&
            storeProducts.length === 0 && (
              <p className="muted">
                Showing sample products until
                sellers add listings.
              </p>
            )}

          <div className="product-grid">
            {!productsLoading &&
              visibleProducts.map((product) => (
                <article
                  className="product"
                  key={product.id}
                >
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
                      aria-label={`Save ${product.name}`}
                      onClick={() =>
                        toggleFavorite(product)
                      }
                    >
                      <Heart
                        size={18}
                        fill={
                          favorites.includes(product.id)
                            ? "currentColor"
                            : "none"
                        }
                      />
                    </button>

                    <button
                      className="quick-add"
                      disabled={
                        !product.demo &&
                        product.stock <= 0
                      }
                      onClick={() =>
                        addToCart(product)
                      }
                    >
                      {!product.demo &&
                      product.stock <= 0
                        ? "OUT OF STOCK"
                        : "ADD TO BAG"}
                    </button>
                  </div>

                  <div className="product-meta">
                    <h3
                      onClick={() => openProduct(product)}
                      style={{ cursor: "pointer" }}
                      title="View product details"
                    >
                      {product.name}
                    </h3>

                    <p>
                      {formatPrice(product.price)}
                    </p>

                    {product.demo ? (
                      <span>
                        ★★★★★{" "}
                        <small>
                          {product.rating}
                        </small>
                      </span>
                    ) : (
                      <span>
                        <small>
                          {product.category} · Stock:{" "}
                          {product.stock}
                        </small>
                      </span>
                    )}
                  </div>
                </article>
              ))}
          </div>
        </section>

        <section className="studio" id="studio">
          <img
            src={photo(
              "photo-1483985988355-763728e1935b"
            )}
            alt="UNBOUND studio editorial"
          />

          <div>
            <p className="eyebrow">
              UNBOUND STUDIO
            </p>

            <h2>Wear what moves you.</h2>

            <p>
              A considered wardrobe of tactile
              essentials, designed to take
              you anywhere.
            </p>

            <button
              className="btn btn-light"
              onClick={() =>
                setNotice(
                  "The UNBOUND Studio edit is coming soon."
                )
              }
            >
              DISCOVER THE EDIT{" "}
              <ArrowUpRight size={15} />
            </button>
          </div>
        </section>

        <section className="newsletter">
          <p className="eyebrow">
            KEEP IN TOUCH
          </p>

          <h2>Notes from UNBOUND.</h2>

          <p>
            New collections, quiet inspiration,
            and first access — delivered
            occasionally.
          </p>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              setNotice(
                "Thanks! Newsletter signup will be connected later."
              );
            }}
          >
            <input
              type="email"
              required
              placeholder="Your email address"
              aria-label="Your email address"
            />

            <button className="btn btn-dark">
              SIGN ME UP
            </button>
          </form>
        </section>
      </main>

      <footer>
        <div>
          <button
            className="wordmark"
            onClick={() => setPage("home")}
          >
            UNBOUND
          </button>

          <p>
            Uncomplicated pieces for wherever
            you're headed next.
          </p>
        </div>

        <div>
          <h4>SHOP</h4>

          <button
            onClick={() =>
              scrollToSection("trending")
            }
          >
            Shop all
          </button>

          <button
            onClick={() =>
              setNotice("Women category selected.")
            }
          >
            Women
          </button>

          <button
            onClick={() =>
              setNotice("Men category selected.")
            }
          >
            Men
          </button>
        </div>

        <div>
          <h4>FOLLOW</h4>

          <a
            href="https://instagram.com"
            target="_blank"
            rel="noreferrer"
          >
            Instagram
          </a>

          <a
            href="https://tiktok.com"
            target="_blank"
            rel="noreferrer"
          >
            TikTok
          </a>

          <a
            href="https://pinterest.com"
            target="_blank"
            rel="noreferrer"
          >
            Pinterest
          </a>
        </div>

        <div className="footer-account">
          <h4>YOUR ACCOUNT</h4>

          {user ? (
            <>
              <button onClick={openDashboard}>
                My dashboard
              </button>

              <button onClick={logout}>
                Log out
              </button>
            </>
          ) : (
            <button
              onClick={() => {
                setNotice("");
                setPage("login");
              }}
            >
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
