
import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import { ArrowLeft, RefreshCw, TrendingUp, ShoppingBag, Package, CheckCircle2 } from "lucide-react";

const formatPrice = (value) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP"
  }).format(Number(value || 0));

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
};

export default function SellerSalesOverview({ user, onBack }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [items, setItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [fulfillments, setFulfillments] = useState([]);
  const [products, setProducts] = useState([]);

  async function loadSales() {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data: orderItems, error: itemsError } = await supabase
        .from("order_items")
        .select("*")
        .eq("seller_id", user.id);

      if (itemsError) throw itemsError;

      const itemRows = orderItems || [];
      setItems(itemRows);

      const orderIds = [
        ...new Set(itemRows.map((item) => item.order_id).filter(Boolean))
      ];

      const productIds = [
        ...new Set(itemRows.map((item) => item.product_id).filter(Boolean))
      ];

      if (orderIds.length === 0) {
        setOrders([]);
        setFulfillments([]);
        setProducts([]);
        return;
      }

      const [ordersResult, fulfillmentResult, productsResult] =
        await Promise.all([
          supabase.from("orders").select("*").in("id", orderIds),
          supabase
            .from("seller_order_fulfillments")
            .select("*")
            .eq("seller_id", user.id)
            .in("order_id", orderIds),
          productIds.length
            ? supabase.from("products").select("id, name").in("id", productIds)
            : Promise.resolve({ data: [], error: null })
        ]);

      if (ordersResult.error) throw ordersResult.error;
      if (fulfillmentResult.error) throw fulfillmentResult.error;
      if (productsResult.error) throw productsResult.error;

      setOrders(ordersResult.data || []);
      setFulfillments(fulfillmentResult.data || []);
      setProducts(productsResult.data || []);
    } catch (err) {
      console.error("SALES OVERVIEW ERROR:", err);
      setError(err.message || "Unable to load sales overview.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSales();
  }, [user?.id]);

  const orderMap = Object.fromEntries(
    orders.map((order) => [order.id, order])
  );

  const fulfillmentMap = Object.fromEntries(
    fulfillments.map((record) => [record.order_id, record])
  );

  const productMap = Object.fromEntries(
    products.map((product) => [product.id, product])
  );

  const getItemPrice = (item) =>
    Number(item.price ?? item.unit_price ?? item.product_price ?? 0);

  const getQuantity = (item) => Number(item.quantity || 0);

  const deliveredItems = items.filter(
    (item) =>
      String(fulfillmentMap[item.order_id]?.status || "").toLowerCase() ===
      "delivered"
  );

  const totalSales = deliveredItems.reduce(
    (sum, item) => sum + getItemPrice(item) * getQuantity(item),
    0
  );

  const totalOrders = new Set(
    items.map((item) => item.order_id)
  ).size;

  const productsSold = items.reduce(
    (sum, item) => sum + getQuantity(item),
    0
  );

  const deliveredQuantity = deliveredItems.reduce(
    (sum, item) => sum + getQuantity(item),
    0
  );

  const recentItems = [...items]
    .sort((a, b) => {
      const dateA = new Date(
        orderMap[a.order_id]?.created_at || 0
      ).getTime();

      const dateB = new Date(
        orderMap[b.order_id]?.created_at || 0
      ).getTime();

      return dateB - dateA;
    })
    .slice(0, 10);

  const stats = [
    {
      label: "Delivered Sales",
      value: formatPrice(totalSales),
      icon: TrendingUp,
      description: "Completed sales value"
    },
    {
      label: "Total Orders",
      value: totalOrders,
      icon: ShoppingBag,
      description: "Orders containing your products"
    },
    {
      label: "Products Sold",
      value: productsSold,
      icon: Package,
      description: "Total units ordered"
    },
    {
      label: "Delivered Items",
      value: deliveredQuantity,
      icon: CheckCircle2,
      description: "Units successfully delivered"
    }
  ];

  if (loading) {
    return (
      <main className="seller-sales-page">
        <style>{salesStyles}</style>

        <div className="sales-container">
          <button className="sales-back" onClick={onBack}>
            <ArrowLeft size={16} />
            Back to dashboard
          </button>

          <div className="sales-loading">
            <div className="sales-spinner" />
            <p>Loading your sales data...</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="seller-sales-page">
      <style>{salesStyles}</style>

      <div className="sales-container">
        <button className="sales-back" onClick={onBack}>
          <ArrowLeft size={16} />
          Back to dashboard
        </button>

        <header className="sales-header">
          <div>
            <p className="sales-eyebrow">SELLER STUDIO</p>
            <h1>Sales Overview</h1>
            <p className="sales-subtitle">
              Review your store's sales and order activity.
            </p>
          </div>

          <button
            className="sales-refresh"
            onClick={loadSales}
            disabled={loading}
          >
            <RefreshCw size={15} />
            Refresh data
          </button>
        </header>

        {error ? (
          <section className="sales-error">
            <div>
              <strong>Unable to load sales data</strong>
              <p>{error}</p>
            </div>

            <button onClick={loadSales}>Try again</button>
          </section>
        ) : (
          <>
            <section className="sales-stats">
              {stats.map((stat) => {
                const Icon = stat.icon;

                return (
                  <article className="sales-stat-card" key={stat.label}>
                    <div className="sales-stat-top">
                      <span>{stat.label}</span>
                      <div className="sales-stat-icon">
                        <Icon size={19} />
                      </div>
                    </div>

                    <h2>{stat.value}</h2>
                    <p>{stat.description}</p>
                  </article>
                );
              })}
            </section>

            <section className="sales-activity">
              <div className="sales-section-header">
                <div>
                  <p className="sales-eyebrow">LATEST ACTIVITY</p>
                  <h2>Recent Sales</h2>
                  <p className="sales-subtitle">
                    Your latest 10 product order entries.
                  </p>
                </div>

                <span className="sales-count">
                  {recentItems.length} entries
                </span>
              </div>

              {recentItems.length === 0 ? (
                <div className="sales-empty">
                  <div className="sales-empty-icon">
                    <ShoppingBag size={25} />
                  </div>
                  <h3>No sales activity yet</h3>
                  <p>
                    Your product orders will appear here once customers place
                    an order.
                  </p>
                </div>
              ) : (
                <div className="sales-table-wrapper">
                  <table className="sales-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Date</th>
                        <th>Quantity</th>
                        <th>Subtotal</th>
                        <th>Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {recentItems.map((item, index) => {
                        const order = orderMap[item.order_id];
                        const fulfillment = fulfillmentMap[item.order_id];
                        const status = fulfillment?.status || "Pending";
                        const isDelivered =
                          String(status).toLowerCase() === "delivered";

                        return (
                          <tr
                            key={item.id || `${item.order_id}-${index}`}
                          >
                            <td>
                              <span className="sales-product-name">
                                {productMap[item.product_id]?.name ||
                                  item.product_name ||
                                  "Product"}
                              </span>
                            </td>

                            <td className="sales-date">
                              {formatDate(order?.created_at)}
                            </td>

                            <td>{getQuantity(item)}</td>

                            <td className="sales-subtotal">
                              {formatPrice(
                                getItemPrice(item) * getQuantity(item)
                              )}
                            </td>

                            <td>
                              <span
                                className={`sales-status ${
                                  isDelivered ? "delivered" : "other"
                                }`}
                              >
                                {status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <div className="sales-note">
              <strong>Sales calculation</strong>
              <p>
                Delivered Sales includes only items marked Delivered by the
                seller. Other order values appear in Recent Sales but are not
                counted as completed sales.
              </p>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

const salesStyles = `
.seller-sales-page {
  min-height: 100vh;
  background: #f7f8fa;
  color: #17191c;
  padding: 32px 24px 64px;
  font-family: 'DM Sans', sans-serif;
}

.seller-sales-page * {
  box-sizing: border-box;
}

.sales-container {
  width: 100%;
  max-width: 1180px;
  margin: 0 auto;
}

.sales-back {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  border: 0;
  background: transparent;
  color: #626a73;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  padding: 8px 0;
  margin-bottom: 32px;
  cursor: pointer;
  transition: color 0.2s ease;
}

.sales-back:hover {
  color: #17191c;
}

.sales-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 24px;
  margin-bottom: 30px;
}

.sales-eyebrow {
  color: #858d97;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1.5px;
  margin: 0 0 10px;
}

.sales-header h1 {
  color: #17191c;
  font-size: clamp(28px, 4vw, 36px);
  font-weight: 700;
  letter-spacing: -1.3px;
  margin: 0;
}

.sales-subtitle {
  color: #818994;
  font-size: 13px;
  line-height: 1.6;
  margin: 9px 0 0;
}

.sales-refresh {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-height: 42px;
  padding: 0 16px;
  border: 1px solid #e1e4e8;
  border-radius: 7px;
  background: #fff;
  color: #333941;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s ease, border-color 0.2s ease;
}

.sales-refresh:hover {
  background: #f2f4f6;
  border-color: #cbd0d6;
}

.sales-refresh:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.sales-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-top: 34px;
}

.sales-stat-card {
  min-width: 0;
  background: #fff;
  border: 1px solid #e9ebee;
  border-radius: 9px;
  padding: 22px;
  box-shadow: 0 2px 8px rgba(20, 25, 30, 0.025);
}

.sales-stat-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.sales-stat-top > span {
  color: #747d87;
  font-size: 12px;
  font-weight: 600;
}

.sales-stat-icon {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 8px;
  background: #f2f4f6;
  color: #414952;
}

.sales-stat-card h2 {
  color: #17191c;
  font-size: clamp(21px, 2.5vw, 27px);
  font-weight: 700;
  letter-spacing: -0.8px;
  margin: 20px 0 7px;
  overflow-wrap: anywhere;
}

.sales-stat-card p {
  color: #9299a2;
  font-size: 11px;
  margin: 0;
}

.sales-activity {
  margin-top: 48px;
  background: #fff;
  border: 1px solid #e9ebee;
  border-radius: 9px;
  padding: 26px;
  box-shadow: 0 2px 8px rgba(20, 25, 30, 0.025);
}

.sales-section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  margin-bottom: 24px;
}

.sales-section-header h2 {
  color: #17191c;
  font-size: 21px;
  font-weight: 700;
  letter-spacing: -0.5px;
  margin: 0;
}

.sales-section-header .sales-subtitle {
  margin-top: 6px;
}

.sales-count {
  flex-shrink: 0;
  color: #717983;
  background: #f3f5f7;
  border-radius: 20px;
  padding: 7px 11px;
  font-size: 11px;
  font-weight: 600;
}

.sales-table-wrapper {
  width: 100%;
  overflow-x: auto;
}

.sales-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  white-space: nowrap;
}

.sales-table th {
  color: #8a929b;
  background: #fafbfc;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.7px;
  text-transform: uppercase;
  padding: 14px 16px;
  border-top: 1px solid #eef0f2;
  border-bottom: 1px solid #e9ebee;
}

.sales-table td {
  color: #59616b;
  font-size: 12px;
  padding: 17px 16px;
  border-bottom: 1px solid #f0f1f3;
}

.sales-table tbody tr:last-child td {
  border-bottom: 0;
}

.sales-table tbody tr:hover {
  background: #fafbfc;
}

.sales-product-name {
  color: #252a30;
  font-weight: 600;
}

.sales-date {
  color: #818994 !important;
}

.sales-subtotal {
  color: #252a30 !important;
  font-weight: 600;
}

.sales-status {
  display: inline-flex;
  align-items: center;
  border-radius: 20px;
  padding: 6px 10px;
  font-size: 10px;
  font-weight: 700;
  text-transform: capitalize;
}

.sales-status.delivered {
  background: #edf7f0;
  color: #34734a;
}

.sales-status.other {
  background: #f1f3f5;
  color: #626b75;
}

.sales-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 52px 20px;
  border-top: 1px solid #eef0f2;
}

.sales-empty-icon {
  width: 54px;
  height: 54px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #f2f4f6;
  color: #737d88;
  margin-bottom: 16px;
}

.sales-empty h3 {
  color: #252a30;
  font-size: 15px;
  margin: 0 0 7px;
}

.sales-empty p {
  max-width: 340px;
  color: #89919a;
  font-size: 12px;
  line-height: 1.6;
  margin: 0;
}

.sales-note {
  margin-top: 20px;
  padding: 17px 19px;
  border: 1px solid #e9ebee;
  border-radius: 8px;
  background: #fff;
}

.sales-note strong {
  display: block;
  color: #424a53;
  font-size: 11px;
  margin-bottom: 6px;
}

.sales-note p {
  color: #858d97;
  font-size: 11px;
  line-height: 1.6;
  margin: 0;
}

.sales-error {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  margin-top: 25px;
  padding: 20px;
  background: #fff;
  border: 1px solid #f0dada;
  border-radius: 8px;
}

.sales-error strong {
  color: #9b3838;
  font-size: 13px;
}

.sales-error p {
  color: #8a6666;
  font-size: 12px;
  margin: 6px 0 0;
  overflow-wrap: anywhere;
}

.sales-error button {
  flex-shrink: 0;
  border: 0;
  border-radius: 6px;
  background: #202328;
  color: #fff;
  padding: 10px 15px;
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.sales-loading {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 50px 0;
  color: #7c858f;
  font-size: 13px;
}

.sales-spinner {
  width: 19px;
  height: 19px;
  border: 2px solid #e2e5e9;
  border-top-color: #252a30;
  border-radius: 50%;
  animation: sales-spin 0.7s linear infinite;
}

@keyframes sales-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 900px) {
  .sales-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .seller-sales-page {
    padding: 22px 16px 45px;
  }

  .sales-back {
    margin-bottom: 24px;
  }

  .sales-header {
    align-items: flex-start;
    flex-direction: column;
    gap: 18px;
  }

  .sales-refresh {
    width: 100%;
  }

  .sales-stats {
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin-top: 25px;
  }

  .sales-stat-card {
    padding: 16px;
  }

  .sales-stat-top {
    align-items: flex-start;
  }

  .sales-stat-top > span {
    font-size: 11px;
  }

  .sales-stat-icon {
    width: 31px;
    height: 31px;
  }

  .sales-stat-card h2 {
    font-size: 20px;
    margin-top: 16px;
  }

  .sales-stat-card p {
    font-size: 10px;
    line-height: 1.5;
  }

  .sales-activity {
    margin-top: 30px;
    padding: 18px 14px;
  }

  .sales-section-header {
    align-items: flex-start;
  }

  .sales-section-header h2 {
    font-size: 19px;
  }

  .sales-count {
    font-size: 10px;
  }

  .sales-table th,
  .sales-table td {
    padding: 13px 12px;
  }

  .sales-error {
    align-items: flex-start;
    flex-direction: column;
  }

  .sales-error button {
    width: 100%;
  }
}

@media (max-width: 360px) {
  .sales-stats {
    grid-template-columns: 1fr;
  }
}
`;
