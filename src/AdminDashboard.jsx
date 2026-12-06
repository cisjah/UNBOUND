
import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import {
  LayoutDashboard,
  Users,
  Package,
  ClipboardList,
  BarChart3,
  Truck,
  RefreshCw,
  Archive,
  ArrowLeft,
  ShieldCheck,
  TrendingUp,
  CheckCircle2,
  X,
  ExternalLink
} from "lucide-react";

const formatPrice = (amount) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP"
  }).format(Number(amount || 0));

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleDateString("en-PH", {
        year: "numeric",
        month: "short",
        day: "numeric"
      })
    : "—";

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "users", label: "User Management", icon: Users },
  { id: "products", label: "Products", icon: Package },
  { id: "orders", label: "Orders", icon: ClipboardList },
  { id: "deliveries", label: "Deliveries", icon: Truck },
  { id: "sales", label: "Sales Overview", icon: BarChart3 }
];

const getStatusClass = (status) => {
  const value = String(status || "").toLowerCase();

  if (value === "delivered") return "delivered";
  if (value === "shipped") return "shipped";
  if (value === "processing") return "processing";
  if (value === "cancelled") return "cancelled";
  if (value === "pending") return "pending";

  return "default";
};

export default function AdminDashboard({ onBack }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [profiles, setProfiles] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [orderItems, setOrderItems] = useState([]);
  const [fulfillments, setFulfillments] = useState([]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotice("");

    try {
      const {
        data: authData,
        error: authError
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!authData.user) {
        throw new Error("Please sign in again.");
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", authData.user.id)
        .single();

      if (profileError) throw profileError;

      if (String(profile?.role || "").toLowerCase() !== "admin") {
        throw new Error("You do not have administrator access.");
      }

      const results = await Promise.all([
        supabase
          .from("profiles")
          .select("id, role, created_at"),

        supabase
          .from("products")
          .select("id, seller_id, name, category, price, stock, description, created_at, is_active")
          .order("created_at", { ascending: false }),

        supabase
          .from("orders")
          .select("id, customer_id, status, total, created_at, shipping_full_name, shipping_city, shipping_province")
          .order("created_at", { ascending: false }),

        supabase
          .from("order_items")
          .select("id, order_id, seller_id, product_name, quantity, unit_price, subtotal"),

        supabase
          .from("seller_order_fulfillments")
          .select("id, order_id, seller_id, status, courier_name, tracking_number, tracking_url, updated_at")
          .order("updated_at", { ascending: false })
      ]);

      const labels = [
        "User accounts",
        "Products",
        "Orders",
        "Order items",
        "Delivery records"
      ];

      results.forEach((result, index) => {
        if (result.error) {
          throw new Error(`${labels[index]}: ${result.error.message}`);
        }
      });

      setProfiles(results[0].data || []);
      setProducts(results[1].data || []);
      setOrders(results[2].data || []);
      setOrderItems(results[3].data || []);
      setFulfillments(results[4].data || []);
    } catch (err) {
      console.error("Admin dashboard error:", err);
      setError(err.message || "Unable to load the admin dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function deleteProduct(productId) {
    const confirmed = window.confirm(
      "Archive this product? It will disappear from the storefront, but existing order records will be preserved."
    );

    if (!confirmed) return;

    setDeletingId(productId);
    setNotice("");

    try {
      const { error } = await supabase
        .from("products")
        .update({ is_active: false })
        .eq("id", productId);

      if (error) throw error;

      setProducts((current) =>
        current.map((product) =>
          product.id === productId
            ? { ...product, is_active: false }
            : product
        )
      );

      setNotice("Product archived successfully.");
    } catch (err) {
      setNotice(err.message || "Unable to archive product.");
    } finally {
      setDeletingId(null);
    }
  }

  const customers = profiles.filter(
    (item) => String(item.role || "").toLowerCase() === "customer"
  );

  const sellers = profiles.filter(
    (item) => String(item.role || "").toLowerCase() === "seller"
  );

  const admins = profiles.filter(
    (item) => String(item.role || "").toLowerCase() === "admin"
  );

  const activeProducts = products.filter(
    (product) => product.is_active !== false
  );

  const archivedProducts = products.filter(
    (product) => product.is_active === false
  );

  const getOrderItems = (orderId) =>
    orderItems.filter((item) => item.order_id === orderId);

  const getFulfillment = (orderId) =>
    fulfillments.filter((item) => item.order_id === orderId);

  const getDeliveredOrders = () =>
    orders.filter((order) => {
      const items = getOrderItems(order.id);

      if (items.length === 0) {
        return String(order.status || "").toLowerCase() === "delivered";
      }

      const sellerIds = [
        ...new Set(items.map((item) => item.seller_id))
      ];

      return sellerIds.every((sellerId) => {
        const fulfillment = fulfillments.find(
          (item) =>
            item.order_id === order.id &&
            item.seller_id === sellerId
        );

        return (
          String(fulfillment?.status || "").toLowerCase() === "delivered"
        );
      });
    });

  const deliveredOrders = getDeliveredOrders();

  const deliveredSales = orderItems.reduce((sum, item) => {
    const fulfillment = fulfillments.find(
      (record) =>
        record.order_id === item.order_id &&
        record.seller_id === item.seller_id
    );

    const isDelivered =
      String(fulfillment?.status || "").toLowerCase() === "delivered";

    return isDelivered
      ? sum + Number(item.subtotal || 0)
      : sum;
  }, 0);

  const totalSales = orders.reduce(
    (sum, order) => sum + Number(order.total || 0),
    0
  );

  function renderOverview() {
    const cards = [
      { label: "Customers", value: customers.length, icon: Users },
      { label: "Sellers", value: sellers.length, icon: ShieldCheck },
      { label: "Active Products", value: activeProducts.length, icon: Package },
      { label: "Total Orders", value: orders.length, icon: ClipboardList },
      { label: "Delivered Orders", value: deliveredOrders.length, icon: Truck },
      { label: "Delivered Sales", value: formatPrice(deliveredSales), icon: BarChart3 }
    ];

    return (
      <>
        <div className="admin-stats-grid">
          {cards.map((card) => {
            const Icon = card.icon;

            return (
              <article className="admin-stat-card" key={card.label}>
                <div className="admin-stat-top">
                  <span>{card.label}</span>
                  <div className="admin-stat-icon">
                    <Icon size={19} />
                  </div>
                </div>
                <div className="admin-stat-value">{card.value}</div>
              </article>
            );
          })}
        </div>

        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <p className="admin-eyebrow">MARKETPLACE ACTIVITY</p>
              <h3>Recent Orders</h3>
            </div>
            <button
              className="admin-small-link"
              onClick={() => setActiveTab("orders")}
            >
              View all
            </button>
          </div>

          {orders.length === 0 ? (
            <div className="admin-empty">
              <ClipboardList size={26} />
              <p>No orders found.</p>
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Date</th>
                    <th>Customer</th>
                    <th>Status</th>
                    <th>Total</th>
                  </tr>
                </thead>

                <tbody>
                  {orders.slice(0, 5).map((order) => (
                    <tr key={order.id}>
                      <td className="admin-id">
                        {order.id.slice(0, 8)}...
                      </td>
                      <td>{formatDate(order.created_at)}</td>
                      <td>
                        {order.shipping_full_name ||
                          order.customer_id?.slice(0, 8) ||
                          "—"}
                      </td>
                      <td>
                        <span className={`admin-status ${getStatusClass(order.status)}`}>
                          {order.status || "Unknown"}
                        </span>
                      </td>
                      <td className="admin-money">
                        {formatPrice(order.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="admin-overview-bottom">
          <article className="admin-mini-card">
            <div className="admin-mini-icon">
              <TrendingUp size={19} />
            </div>
            <div>
              <span>Total Order Value</span>
              <strong>{formatPrice(totalSales)}</strong>
            </div>
          </article>

          <article className="admin-mini-card">
            <div className="admin-mini-icon">
              <CheckCircle2 size={19} />
            </div>
            <div>
              <span>Completed Sales</span>
              <strong>{formatPrice(deliveredSales)}</strong>
            </div>
          </article>
        </section>
      </>
    );
  }

  function renderUsers() {
    return (
      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <p className="admin-eyebrow">ACCOUNT DIRECTORY</p>
            <h3>Registered Accounts</h3>
            <p className="admin-muted">
              Account information currently available in your profiles table.
            </p>
          </div>
          <span className="admin-count">{profiles.length} accounts</span>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>User ID</th>
                <th>Role</th>
                <th>Registered</th>
              </tr>
            </thead>

            <tbody>
              {profiles.map((profile) => (
                <tr key={profile.id}>
                  <td className="admin-id">{profile.id}</td>
                  <td>
                    <span className={`admin-role ${String(profile.role || "").toLowerCase()}`}>
                      {profile.role}
                    </span>
                  </td>
                  <td>{formatDate(profile.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="admin-user-summary">
          <span>Customers <strong>{customers.length}</strong></span>
          <span>Sellers <strong>{sellers.length}</strong></span>
          <span>Admins <strong>{admins.length}</strong></span>
        </div>
      </section>
    );
  }

  function renderProducts() {
    return (
      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <p className="admin-eyebrow">CATALOG MANAGEMENT</p>
            <h3>Marketplace Products</h3>
            <p className="admin-muted">
              Review marketplace listings and archive products when necessary.
            </p>
          </div>
          <span className="admin-count">{products.length} products</span>
        </div>

        {products.length === 0 ? (
          <div className="admin-empty">
            <Package size={26} />
            <p>No products found.</p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Seller ID</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {products.map((product) => {
                  const isArchived = product.is_active === false;

                  return (
                    <tr key={product.id}>
                      <td>
                        <div className="admin-product-name">
                          <strong>{product.name}</strong>
                          {product.description && (
                            <span>{product.description}</span>
                          )}
                        </div>
                      </td>
                      <td>{product.category || "—"}</td>
                      <td className="admin-money">
                        {formatPrice(product.price)}
                      </td>
                      <td>{product.stock}</td>
                      <td className="admin-id">
                        {product.seller_id?.slice(0, 8) || "—"}...
                      </td>
                      <td>
                        <span className={`admin-status ${isArchived ? "cancelled" : "delivered"}`}>
                          {isArchived ? "Archived" : "Active"}
                        </span>
                      </td>
                      <td>
                        {isArchived ? (
                          <span className="admin-muted">Archived</span>
                        ) : (
                          <button
                            className="admin-icon-button archive"
                            onClick={() => deleteProduct(product.id)}
                            disabled={deletingId === product.id}
                            title="Archive product"
                            aria-label="Archive product"
                          >
                            {deletingId === product.id ? (
                              <RefreshCw size={16} className="admin-spin" />
                            ) : (
                              <Archive size={16} />
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="admin-product-summary">
          <span>Active products: <strong>{activeProducts.length}</strong></span>
          <span>Archived products: <strong>{archivedProducts.length}</strong></span>
        </div>
      </section>
    );
  }

  function renderOrders() {
    return (
      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <p className="admin-eyebrow">TRANSACTION RECORDS</p>
            <h3>All Customer Orders</h3>
            <p className="admin-muted">
              Monitor orders placed across the marketplace.
            </p>
          </div>
          <span className="admin-count">{orders.length} orders</span>
        </div>

        {orders.length === 0 ? (
          <div className="admin-empty">
            <ClipboardList size={26} />
            <p>No orders found.</p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Items</th>
                  <th>Status</th>
                  <th>Total</th>
                </tr>
              </thead>

              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="admin-id">
                      {order.id.slice(0, 8)}...
                    </td>
                    <td>
                      {order.shipping_full_name ||
                        order.customer_id?.slice(0, 8) ||
                        "—"}
                    </td>
                    <td>{formatDate(order.created_at)}</td>
                    <td>
                      {getOrderItems(order.id).reduce(
                        (sum, item) => sum + Number(item.quantity || 0),
                        0
                      )}
                    </td>
                    <td>
                      <span className={`admin-status ${getStatusClass(order.status)}`}>
                        {order.status || "Unknown"}
                      </span>
                    </td>
                    <td className="admin-money">
                      {formatPrice(order.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    );
  }

  function renderDeliveries() {
    return (
      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <p className="admin-eyebrow">FULFILLMENT MONITORING</p>
            <h3>Delivery Records</h3>
            <p className="admin-muted">
              Review seller delivery updates and tracking information.
            </p>
          </div>
          <span className="admin-count">{fulfillments.length} records</span>
        </div>

        {fulfillments.length === 0 ? (
          <div className="admin-empty">
            <Truck size={26} />
            <p>No delivery records found.</p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Seller ID</th>
                  <th>Status</th>
                  <th>Courier</th>
                  <th>Tracking</th>
                  <th>Updated</th>
                </tr>
              </thead>

              <tbody>
                {fulfillments.map((item) => (
                  <tr key={item.id}>
                    <td className="admin-id">
                      {item.order_id?.slice(0, 8) || "—"}...
                    </td>
                    <td className="admin-id">
                      {item.seller_id?.slice(0, 8) || "—"}...
                    </td>
                    <td>
                      <span className={`admin-status ${getStatusClass(item.status)}`}>
                        {item.status || "Unknown"}
                      </span>
                    </td>
                    <td>{item.courier_name || "—"}</td>
                    <td>
                      {item.tracking_url ? (
                        <a
                          className="admin-tracking-link"
                          href={item.tracking_url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {item.tracking_number || "Track package"}
                          <ExternalLink size={12} />
                        </a>
                      ) : (
                        item.tracking_number || "—"
                      )}
                    </td>
                    <td>{formatDate(item.updated_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    );
  }

  function renderSales() {
    return (
      <>
        <div className="admin-stats-grid admin-sales-grid">
          <article className="admin-stat-card">
            <div className="admin-stat-top">
              <span>Total Order Value</span>
              <div className="admin-stat-icon">
                <TrendingUp size={19} />
              </div>
            </div>
            <div className="admin-stat-value">
              {formatPrice(totalSales)}
            </div>
            <p className="admin-stat-description">
              Value of all customer orders
            </p>
          </article>

          <article className="admin-stat-card">
            <div className="admin-stat-top">
              <span>Delivered Sales</span>
              <div className="admin-stat-icon">
                <CheckCircle2 size={19} />
              </div>
            </div>
            <div className="admin-stat-value">
              {formatPrice(deliveredSales)}
            </div>
            <p className="admin-stat-description">
              Sales from delivered seller items
            </p>
          </article>

          <article className="admin-stat-card">
            <div className="admin-stat-top">
              <span>Delivered Orders</span>
              <div className="admin-stat-icon">
                <Truck size={19} />
              </div>
            </div>
            <div className="admin-stat-value">
              {deliveredOrders.length}
            </div>
            <p className="admin-stat-description">
              Orders with all seller items delivered
            </p>
          </article>
        </div>

        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <p className="admin-eyebrow">FINANCIAL ACTIVITY</p>
              <h3>Order Sales Breakdown</h3>
              <p className="admin-muted">
                Review the total value and status of each customer order.
              </p>
            </div>
          </div>

          {orders.length === 0 ? (
            <div className="admin-empty">
              <BarChart3 size={26} />
              <p>No sales records found.</p>
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Order Total</th>
                  </tr>
                </thead>

                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td className="admin-id">
                        {order.id.slice(0, 8)}...
                      </td>
                      <td>{formatDate(order.created_at)}</td>
                      <td>
                        <span className={`admin-status ${getStatusClass(order.status)}`}>
                          {order.status || "Unknown"}
                        </span>
                      </td>
                      <td className="admin-money">
                        {formatPrice(order.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="admin-sales-note">
          <strong>Understanding the sales figures</strong>
          <p>
            Total Order Value includes all customer orders. Delivered Sales
            counts only order items whose seller fulfillment status is
            Delivered. An order is considered delivered when all its sellers'
            items have been marked Delivered.
          </p>
        </div>
      </>
    );
  }

  function renderActiveSection() {
    switch (activeTab) {
      case "users":
        return renderUsers();
      case "products":
        return renderProducts();
      case "orders":
        return renderOrders();
      case "deliveries":
        return renderDeliveries();
      case "sales":
        return renderSales();
      default:
        return renderOverview();
    }
  }

  if (loading) {
    return (
      <div className="admin-loading-page">
        <style>{adminStyles}</style>
        <RefreshCw className="admin-spin" size={25} />
        <p>Loading Admin Dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-error-page">
        <style>{adminStyles}</style>
        <div className="admin-error-card">
          <div className="admin-error-icon">
            <X size={23} />
          </div>
          <h2>Unable to load Admin Dashboard</h2>
          <p>{error}</p>
          <button className="admin-primary-btn" onClick={loadDashboard}>
            <RefreshCw size={15} />
            Try Again
          </button>
          {onBack && (
            <button className="admin-secondary-btn" onClick={onBack}>
              <ArrowLeft size={15} />
              Back
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <style>{adminStyles}</style>

      <header className="admin-header">
        <div className="admin-header-main">
          <p className="admin-eyebrow">UNBOUND ADMINISTRATION</p>
          <h1>Admin Dashboard</h1>
          <p>Manage and monitor your marketplace.</p>
        </div>

        <div className="admin-header-actions">
          <button
            onClick={loadDashboard}
            className="admin-secondary-btn"
          >
            <RefreshCw size={15} />
            Refresh
          </button>

          {onBack && (
            <button
              onClick={onBack}
              className="admin-secondary-btn"
            >
              <ArrowLeft size={15} />
              Back
            </button>
          )}
        </div>
      </header>

      <div className="admin-layout">
        <aside className="admin-sidebar">
          <p className="admin-sidebar-label">MENU</p>

          {tabs.map((tab) => {
            const Icon = tab.icon;

            return (
              <button
                key={tab.id}
                className={`admin-nav-item ${
                  activeTab === tab.id ? "active" : ""
                }`}
                onClick={() => {
                  setActiveTab(tab.id);
                  setNotice("");
                }}
              >
                <Icon size={18} />
                <span>{tab.label}</span>
              </button>
            ); 
          })}
        </aside>

        <main className="admin-main">
          <div className="admin-section-heading">
            <div>
              <p className="admin-eyebrow">ADMINISTRATION</p>
              <h2>
                {tabs.find((tab) => tab.id === activeTab)?.label}
              </h2>
            </div>
          </div>

          {notice && (
            <div className="admin-notice">
              <CheckCircle2 size={17} />
              <span>{notice}</span>
              <button
                onClick={() => setNotice("")}
                aria-label="Dismiss notification"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {renderActiveSection()}
        </main>
      </div>
    </div>
  );
}

const adminStyles = `
.admin-dashboard,
.admin-loading-page,
.admin-error-page {
  font-family: 'DM Sans', sans-serif;
  color: #191c20;
}

.admin-dashboard * ,
.admin-loading-page *,
.admin-error-page * {
  box-sizing: border-box;
}

.admin-dashboard {
  min-height: 100vh;
  background: #f7f8fa;
  padding: 36px 32px 60px;
}

.admin-header {
  max-width: 1500px;
  margin: 0 auto 34px;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
}

.admin-eyebrow {
  color: #9299a2;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1.5px;
  margin: 0 0 9px;
}

.admin-header h1 {
  color: #191c20;
  font-size: clamp(28px, 4vw, 36px);
  font-weight: 700;
  letter-spacing: -1.2px;
  margin: 0;
}

.admin-header-main > p:last-child {
  color: #858d97;
  font-size: 13px;
  margin: 9px 0 0;
}

.admin-header-actions {
  display: flex;
  gap: 9px;
  flex-wrap: wrap;
}

.admin-secondary-btn,
.admin-primary-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 40px;
  padding: 0 14px;
  border-radius: 7px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s ease, border-color 0.2s ease;
}

.admin-secondary-btn {
  background: #fff;
  border: 1px solid #e2e5e9;
  color: #414851;
}

.admin-secondary-btn:hover {
  background: #f1f3f5;
  border-color: #cbd1d8;
}

.admin-primary-btn {
  background: #202328;
  border: 1px solid #202328;
  color: #fff;
}

.admin-primary-btn:hover {
  background: #383e45;
}

.admin-layout {
  max-width: 1500px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 225px minmax(0, 1fr);
  gap: 25px;
  align-items: start;
}

.admin-sidebar {
  position: sticky;
  top: 20px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 16px 10px;
  background: #fff;
  border: 1px solid #e9ebee;
  border-radius: 9px;
  box-shadow: 0 2px 8px rgba(20, 25, 30, 0.025);
}

.admin-sidebar-label {
  color: #a0a6ae;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 1.4px;
  padding: 4px 11px 10px;
  margin: 0;
}

.admin-nav-item {
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  min-height: 43px;
  padding: 0 12px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: #737c86;
  text-align: left;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: color 0.2s ease, background 0.2s ease;
}

.admin-nav-item:hover {
  background: #f5f6f8;
  color: #242930;
}

.admin-nav-item.active {
  background: #202328;
  color: #fff;
}

.admin-nav-item span {
  min-width: 0;
}

.admin-main {
  min-width: 0;
}

.admin-section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 2px 0 22px;
}

.admin-section-heading h2 {
  color: #191c20;
  font-size: 23px;
  font-weight: 700;
  letter-spacing: -0.6px;
  margin: 0;
}

.admin-stats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 15px;
  margin-bottom: 23px;
}

.admin-stat-card {
  min-width: 0;
  background: #fff;
  border: 1px solid #e9ebee;
  border-radius: 9px;
  padding: 21px;
  box-shadow: 0 2px 8px rgba(20, 25, 30, 0.025);
}

.admin-stat-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.admin-stat-top > span {
  color: #747d87;
  font-size: 11px;
  font-weight: 600;
}

.admin-stat-icon,
.admin-mini-icon {
  width: 35px;
  height: 35px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  background: #f1f3f5;
  color: #424a53;
  border-radius: 8px;
}

.admin-stat-value {
  color: #191c20;
  font-size: clamp(21px, 2.5vw, 27px);
  font-weight: 700;
  letter-spacing: -0.8px;
  margin-top: 18px;
  overflow-wrap: anywhere;
}

.admin-stat-description {
  color: #969da6;
  font-size: 10px;
  margin: 7px 0 0;
  line-height: 1.5;
}

.admin-panel {
  min-width: 0;
  background: #fff;
  border: 1px solid #e9ebee;
  border-radius: 9px;
  padding: 24px;
  margin-bottom: 22px;
  box-shadow: 0 2px 8px rgba(20, 25, 30, 0.025);
}

.admin-panel-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 22px;
}

.admin-panel-heading h3 {
  color: #20242a;
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.3px;
  margin: 0;
}

.admin-muted {
  color: #9299a2;
  font-size: 11px;
  line-height: 1.6;
  margin: 7px 0 0;
}

.admin-count {
  flex-shrink: 0;
  padding: 7px 11px;
  border-radius: 20px;
  background: #f2f4f6;
  color: #69727d;
  font-size: 10px;
  font-weight: 600;
}

.admin-small-link {
  flex-shrink: 0;
  border: 0;
  background: transparent;
  color: #4d5864;
  font-family: inherit;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.admin-small-link:hover {
  color: #111;
}

.admin-table-wrap {
  width: 100%;
  overflow-x: auto;
}

.admin-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  white-space: nowrap;
}

.admin-table th {
  padding: 13px 14px;
  background: #fafbfc;
  border-top: 1px solid #eef0f2;
  border-bottom: 1px solid #e9ebee;
  color: #89919b;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.8px;
  text-transform: uppercase;
}

.admin-table td {
  padding: 15px 14px;
  border-bottom: 1px solid #f0f1f3;
  color: #626b75;
  font-size: 11px;
  vertical-align: middle;
}

.admin-table tbody tr:last-child td {
  border-bottom: 0;
}

.admin-table tbody tr:hover {
  background: #fafbfc;
}

.admin-id {
  color: #747e89 !important;
  font-family: monospace;
  font-size: 10px !important;
}

.admin-money {
  color: #252a30 !important;
  font-weight: 700;
}

.admin-status,
.admin-role {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 6px 9px;
  border-radius: 20px;
  background: #f0f2f4;
  color: #68717b;
  font-size: 9px;
  font-weight: 700;
  text-transform: capitalize;
}

.admin-status.delivered,
.admin-role.admin {
  background: #edf7f0;
  color: #34734a;
}

.admin-status.shipped {
  background: #edf3fb;
  color: #3d6595;
}

.admin-status.processing {
  background: #f0effb;
  color: #6555a0;
}

.admin-status.pending {
  background: #fff5e8;
  color: #9a6b28;
}

.admin-status.cancelled {
  background: #fbeded;
  color: #a14b4b;
}

.admin-role.seller {
  background: #edf3fb;
  color: #3d6595;
}

.admin-role.customer {
  background: #f1f3f5;
  color: #606a75;
}

.admin-icon-button {
  width: 32px;
  height: 32px;
  display: inline-grid;
  place-items: center;
  border: 1px solid #e9ebee;
  border-radius: 6px;
  background: #fff;
  color: #707983;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease;
}

.admin-icon-button.archive:hover {
  background: #fbeded;
  border-color: #f0dada;
  color: #a14b4b;
}

.admin-icon-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.admin-product-name {
  display: flex;
  flex-direction: column;
  gap: 5px;
  max-width: 220px;
  white-space: normal;
}

.admin-product-name strong {
  color: #292e34;
  font-size: 11px;
}

.admin-product-name span {
  color: #9299a2;
  font-size: 10px;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.admin-tracking-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: #485f7c;
  font-size: 11px;
  font-weight: 600;
  text-decoration: none;
}

.admin-tracking-link:hover {
  text-decoration: underline;
}

.admin-user-summary,
.admin-product-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 22px;
  padding-top: 18px;
  margin-top: 18px;
  border-top: 1px solid #eef0f2;
}

.admin-user-summary span,
.admin-product-summary span {
  color: #818a94;
  font-size: 11px;
}

.admin-user-summary strong,
.admin-product-summary strong {
  color: #252a30;
  margin-left: 5px;
}

.admin-notice {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 13px 15px;
  margin-bottom: 18px;
  border: 1px solid #dceee1;
  border-radius: 7px;
  background: #f2faf4;
  color: #39724a;
  font-size: 11px;
  font-weight: 600;
}

.admin-notice span {
  flex: 1;
}

.admin-notice button {
  display: grid;
  place-items: center;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.admin-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 160px;
  color: #a0a7af;
  border-top: 1px solid #eef0f2;
}

.admin-empty p {
  margin: 0;
  font-size: 12px;
}

.admin-overview-bottom {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 15px;
}

.admin-mini-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 19px;
  background: #fff;
  border: 1px solid #e9ebee;
  border-radius: 9px;
}

.admin-mini-card > div:last-child {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.admin-mini-card span {
  color: #828b95;
  font-size: 10px;
}

.admin-mini-card strong {
  color: #20242a;
  font-size: 17px;
  overflow-wrap: anywhere;
}

.admin-sales-note {
  padding: 18px 20px;
  background: #fff;
  border: 1px solid #e9ebee;
  border-radius: 8px;
}

.admin-sales-note strong {
  display: block;
  color: #414a54;
  font-size: 11px;
  margin-bottom: 7px;
}

.admin-sales-note p {
  color: #858d97;
  font-size: 11px;
  line-height: 1.7;
  margin: 0;
}

.admin-loading-page,
.admin-error-page {
  min-height: 65vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 30px;
  background: #f7f8fa;
  color: #858d97;
  font-size: 13px;
}

.admin-loading-page p {
  margin: 0;
}

.admin-spin {
  animation: admin-rotate 0.8s linear infinite;
}

@keyframes admin-rotate {
  to {
    transform: rotate(360deg);
  }
}

.admin-error-card {
  width: 100%;
  max-width: 420px;
  padding: 32px;
  background: #fff;
  border: 1px solid #e9ebee;
  border-radius: 10px;
  text-align: center;
}

.admin-error-icon {
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  margin: 0 auto 16px;
  background: #fbeded;
  color: #a14b4b;
  border-radius: 50%;
}

.admin-error-card h2 {
  color: #252a30;
  font-size: 18px;
  margin: 0;
}

.admin-error-card p {
  color: #818a94;
  font-size: 12px;
  line-height: 1.6;
  margin: 12px 0 22px;
}

.admin-error-card .admin-primary-btn,
.admin-error-card .admin-secondary-btn {
  width: 100%;
  margin-top: 9px;
}

@media (max-width: 1100px) {
  .admin-layout {
    grid-template-columns: 190px minmax(0, 1fr);
    gap: 18px;
  }

  .admin-dashboard {
    padding: 28px 20px 50px;
  }

  .admin-stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .admin-layout {
    grid-template-columns: 1fr;
  }

  .admin-sidebar {
    position: static;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
    padding: 10px;
  }

  .admin-sidebar-label {
    grid-column: 1 / -1;
  }

  .admin-nav-item {
    justify-content: center;
    flex-direction: column;
    gap: 5px;
    min-height: 62px;
    padding: 7px 5px;
    text-align: center;
    font-size: 9px;
  }

  .admin-nav-item span {
    white-space: normal;
  }

  .admin-main {
    width: 100%;
  }
}

@media (max-width: 520px) {
  .admin-dashboard {
    padding: 22px 14px 40px;
  }

  .admin-header {
    align-items: flex-start;
    flex-direction: column;
    gap: 18px;
    margin-bottom: 25px;
  }

  .admin-header-actions {
    width: 100%;
  }

  .admin-header-actions button {
    flex: 1;
  }

  .admin-stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .admin-stat-card {
    padding: 15px;
  }

  .admin-stat-top > span {
    font-size: 10px;
  }

  .admin-stat-icon {
    width: 30px;
    height: 30px;
  }

  .admin-stat-value {
    font-size: 20px;
    margin-top: 15px;
  }

  .admin-panel {
    padding: 17px 13px;
  }

  .admin-panel-heading {
    gap: 10px;
  }

  .admin-panel-heading h3 {
    font-size: 15px;
  }

  .admin-overview-bottom {
    grid-template-columns: 1fr;
  }

  .admin-section-heading h2 {
    font-size: 20px;
  }

  .admin-user-summary,
  .admin-product-summary {
    gap: 12px;
  }
}

@media (max-width: 350px) {
  .admin-stats-grid {
    grid-template-columns: 1fr;
  }

  .admin-sidebar {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
`;
 