
import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import {
  ArrowLeft,
  ClipboardList,
  RefreshCw,
  Package,
  MapPin,
  Phone,
  User,
  Truck,
  Save
} from "lucide-react";

const formatPrice = (amount) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP"
  }).format(Number(amount || 0));

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleString("en-PH", {
        dateStyle: "medium",
        timeStyle: "short"
      })
    : "Date unavailable";

const defaultFulfillment = {
  status: "Pending",
  courier_name: "",
  tracking_number: "",
  tracking_url: ""
};

const getStatusStyle = (status) => {
  const styles = {
    pending: { background: "#f3f4f6", color: "#4b5563" },
    processing: { background: "#eff6ff", color: "#1d4ed8" },
    shipped: { background: "#f5f3ff", color: "#6d28d9" },
    delivered: { background: "#ecfdf5", color: "#047857" },
    completed: { background: "#ecfdf5", color: "#047857" },
    cancelled: { background: "#fef2f2", color: "#b91c1c" }
  };

  return styles[(status || "Pending").toLowerCase()] || {
    background: "#f3f4f6",
    color: "#4b5563"
  };
};

export default function SellerOrders({ user, onBack }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingOrder, setSavingOrder] = useState(null);
  const [saveMessages, setSaveMessages] = useState({});

  async function loadOrders() {
    if (!user?.id) {
      setOrders([]);
      setLoading(false);
      setError("Please log in to view seller orders.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data: items, error: itemsError } = await supabase
        .from("order_items")
        .select("*")
        .eq("seller_id", user.id);

      if (itemsError) throw itemsError;

      if (!items || items.length === 0) {
        setOrders([]);
        return;
      }

      const orderIds = [...new Set(items.map((item) => item.order_id))];

      const { data: orderData, error: ordersError } = await supabase
        .from("orders")
        .select("*")
        .in("id", orderIds)
        .order("created_at", { ascending: false });

      if (ordersError) throw ordersError;

      const { data: fulfillmentData, error: fulfillmentError } =
        await supabase
          .from("seller_order_fulfillments")
          .select("*")
          .eq("seller_id", user.id)
          .in("order_id", orderIds);

      if (fulfillmentError) throw fulfillmentError;

      const groupedOrders = (orderData || []).map((order) => {
        const fulfillment = (fulfillmentData || []).find(
          (record) => record.order_id === order.id
        );

        return {
          ...order,
          items: items.filter((item) => item.order_id === order.id),
          fulfillment: {
            ...defaultFulfillment,
            ...(fulfillment || {})
          }
        };
      });

      setOrders(groupedOrders);
    } catch (err) {
      console.error("SELLER ORDERS ERROR:", err);
      setError(err.message || "Unable to load customer orders.");
    } finally {
      setLoading(false);
    }
  }

  function updateFulfillment(orderId, field, value) {
    setOrders((currentOrders) =>
      currentOrders.map((order) =>
        order.id === orderId
          ? {
              ...order,
              fulfillment: {
                ...order.fulfillment,
                [field]: value
              }
            }
          : order
      )
    );

    setSaveMessages((current) => ({
      ...current,
      [orderId]: ""
    }));
  }

  async function saveFulfillment(order) {
    if (!user?.id) return;

    const fulfillment = order.fulfillment || defaultFulfillment;

    const courierName = String(fulfillment.courier_name ?? "").trim();
    const trackingNumber = String(fulfillment.tracking_number ?? "").trim();
    const trackingUrl = String(fulfillment.tracking_url ?? "").trim();

    if (trackingUrl && !/^https?:\/\/.+/i.test(trackingUrl)) {
      setSaveMessages((current) => ({
        ...current,
        [order.id]:
          "Enter a valid tracking URL starting with https:// or http://."
      }));
      return;
    }

    setSavingOrder(order.id);
    setSaveMessages((current) => ({
      ...current,
      [order.id]: ""
    }));

    try {
      const { error: saveError } = await supabase
        .from("seller_order_fulfillments")
        .upsert(
          {
            order_id: order.id,
            seller_id: user.id,
            status: fulfillment.status || "Pending",
            courier_name: courierName || null,
            tracking_number: trackingNumber || null,
            tracking_url: trackingUrl || null,
            updated_at: new Date().toISOString()
          },
          {
            onConflict: "order_id,seller_id"
          }
        );

      if (saveError) throw saveError;

      setSaveMessages((current) => ({
        ...current,
        [order.id]: "Delivery information saved successfully."
      }));

      await loadOrders();
    } catch (err) {
      console.error("SAVE FULFILLMENT ERROR:", err);

      setSaveMessages((current) => ({
        ...current,
        [order.id]: err.message || "Unable to save delivery information."
      }));
    } finally {
      setSavingOrder(null);
    }
  }

  useEffect(() => {
    loadOrders();
  }, [user?.id]);

  return (
    <div className="dashboard seller-orders-page">
      <style>{`
        .seller-orders-page {
          min-height: 100vh;
          background: #f8f9fa;
          color: #171717;
        }

        .seller-orders-page .nav {
          background: #fff;
          border-bottom: 1px solid #e5e7eb;
        }

        .seller-orders-page .orders-content {
          max-width: 1150px;
          margin: 0 auto;
          padding: 48px 28px 70px;
        }

        .seller-orders-page .orders-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 20px;
          flex-wrap: wrap;
          margin-bottom: 30px;
        }

        .seller-orders-page .orders-heading h1 {
          font-size: clamp(30px, 4vw, 42px);
          letter-spacing: -1.5px;
          margin: 8px 0;
        }

        .seller-orders-page .orders-heading .muted {
          color: #737373;
          font-size: 13px;
          line-height: 1.7;
        }

        .seller-orders-page .orders-panel {
          background: #fff;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 26px;
          margin-bottom: 20px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, .025);
        }

        .seller-orders-page .order-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 15px;
          flex-wrap: wrap;
          border-bottom: 1px solid #eeeeee;
          padding-bottom: 18px;
          margin-bottom: 22px;
        }

        .seller-orders-page .order-id {
          font-size: 12px;
          overflow-wrap: anywhere;
          color: #525252;
          line-height: 1.6;
          margin: 6px 0;
        }

        .seller-orders-page .order-date {
          font-size: 12px;
          color: #737373;
          margin: 0;
        }

        .seller-orders-page .order-status {
          display: inline-flex;
          align-items: center;
          padding: 7px 12px;
          border-radius: 4px;
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: .6px;
        }

        .seller-orders-page .order-details-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 22px;
          margin-bottom: 28px;
        }

        .seller-orders-page .detail-label {
          display: flex;
          align-items: center;
          gap: 6px;
          color: #737373;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .6px;
          margin: 0 0 8px;
        }

        .seller-orders-page .detail-value {
          font-size: 13px;
          line-height: 1.7;
          color: #262626;
          overflow-wrap: anywhere;
          margin: 0;
        }

        .seller-orders-page .items-heading {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 14px;
          margin: 0 0 10px;
        }

        .seller-orders-page .seller-order-item {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 15px;
          padding: 14px 0;
          border-bottom: 1px solid #f0f0f0;
          font-size: 13px;
        }

        .seller-orders-page .seller-order-item:last-child {
          border-bottom: none;
        }

        .seller-orders-page .seller-order-item strong {
          overflow-wrap: anywhere;
        }

        .seller-orders-page .seller-order-item .muted {
          font-size: 12px;
          color: #737373;
          line-height: 1.6;
        }

        .seller-orders-page .order-total {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          border-top: 1px solid #e5e7eb;
          padding-top: 18px;
          margin-top: 12px;
          font-size: 13px;
          font-weight: 700;
        }

        .seller-orders-page .payment-note {
          font-size: 11px;
          color: #737373;
          margin-top: 12px;
        }

        .seller-orders-page .fulfillment-section {
          background: #fafafa;
          border: 1px solid #e5e7eb;
          border-radius: 6px;
          padding: 22px;
          margin-top: 26px;
        }

        .seller-orders-page .fulfillment-section h3 {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 14px;
          margin: 0 0 20px;
        }

        .seller-orders-page .fulfillment-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 17px;
        }

        .seller-orders-page .fulfillment-field {
          display: flex;
          flex-direction: column;
          gap: 8px;
          min-width: 0;
        }

        .seller-orders-page .fulfillment-field label {
          color: #525252;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .6px;
        }

        .seller-orders-page .fulfillment-field input,
        .seller-orders-page .fulfillment-field select {
          width: 100%;
          min-width: 0;
          box-sizing: border-box;
          padding: 12px;
          border: 1px solid #d4d4d4;
          border-radius: 4px;
          background: #fff;
          color: #171717;
          font: inherit;
          font-size: 13px;
          outline: none;
          transition: border-color .2s, box-shadow .2s;
        }

        .seller-orders-page .fulfillment-field input:focus,
        .seller-orders-page .fulfillment-field select:focus {
          border-color: #525252;
          box-shadow: 0 0 0 3px rgba(0, 0, 0, .05);
        }

        .seller-orders-page .orders-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 42px;
          padding: 0 16px;
          background: #171717;
          color: white;
          border: 1px solid #171717;
          border-radius: 4px;
          cursor: pointer;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .6px;
          transition: background .2s, border-color .2s;
        }

        .seller-orders-page .orders-button:hover:not(:disabled) {
          background: #404040;
          border-color: #404040;
        }

        .seller-orders-page .orders-button:disabled {
          opacity: .55;
          cursor: not-allowed;
        }

        .seller-orders-page .fulfillment-save {
          margin-top: 20px;
        }

        .seller-orders-page .save-message {
          font-size: 12px;
          margin: 13px 0 0;
          line-height: 1.6;
          overflow-wrap: anywhere;
          color: #404040;
        }

        .seller-orders-page .tracking-link {
          display: inline-block;
          margin-top: 12px;
          color: #404040;
          font-size: 12px;
          text-decoration: underline;
          overflow-wrap: anywhere;
        }

        .seller-orders-page .orders-empty {
          text-align: center;
          padding: 65px 20px;
          background: #fff;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
        }

        .seller-orders-page .orders-empty h2 {
          font-size: 19px;
          margin: 16px 0 8px;
        }

        .seller-orders-page .orders-empty p {
          font-size: 13px;
          line-height: 1.7;
          color: #737373;
        }

        .seller-orders-page .orders-count {
          color: #737373;
          font-size: 12px;
          margin-bottom: 18px;
        }

        @media (max-width: 650px) {
          .seller-orders-page .orders-content {
            padding: 32px 16px 50px;
          }

          .seller-orders-page .orders-panel {
            padding: 19px;
          }

          .seller-orders-page .order-details-grid,
          .seller-orders-page .fulfillment-grid {
            grid-template-columns: 1fr;
            gap: 17px;
          }

          .seller-orders-page .fulfillment-section {
            padding: 16px;
          }

          .seller-orders-page .orders-heading {
            align-items: flex-start;
          }

          .seller-orders-page .seller-order-item {
            gap: 10px;
          }
        }
      `}</style>

      <header className="nav">
        <button className="wordmark" onClick={onBack}>
          UNBOUND
        </button>

        <button className="text-button" onClick={onBack}>
          <ArrowLeft size={16} /> SELLER DASHBOARD
        </button>
      </header>

      <main className="orders-content">
        <div className="orders-heading">
          <div>
            <p className="eyebrow">SELLER STUDIO / ORDERS</p>
            <h1>Customer Orders</h1>
            <p className="muted">
              Review orders containing your listed products.
            </p>
          </div>

          <button
            className="orders-button"
            onClick={loadOrders}
            disabled={loading}
          >
            <RefreshCw size={15} />
            {loading ? "LOADING..." : "REFRESH ORDERS"}
          </button>
        </div>

        {loading ? (
          <div className="orders-empty">
            <p>Loading your customer orders...</p>
          </div>
        ) : error ? (
          <div className="orders-empty">
            <p className="notice">{error}</p>
            <button className="orders-button" onClick={loadOrders}>
              TRY AGAIN
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="orders-empty">
            <ClipboardList size={43} strokeWidth={1.3} />
            <h2>No customer orders yet.</h2>
            <p>
              Orders containing your products will appear here.
            </p>
          </div>
        ) : (
          <>
            <p className="orders-count">
              {orders.length} order{orders.length === 1 ? "" : "s"} found
            </p>

            {orders.map((order) => {
              const sellerTotal = order.items.reduce(
                (sum, item) => sum + Number(item.subtotal || 0),
                0
              );

              const fulfillment =
                order.fulfillment || defaultFulfillment;

              return (
                <section className="orders-panel" key={order.id}>
                  <div className="order-top">
                    <div>
                      <p className="eyebrow">ORDER ID</p>
                      <p className="order-id">{order.id}</p>
                      <p className="order-date">
                        {formatDate(order.created_at)}
                      </p>
                    </div>

                    <span
                      className="order-status"
                      style={getStatusStyle(fulfillment.status)}
                    >
                      {fulfillment.status || "Pending"}
                    </span>
                  </div>

                  <div className="order-details-grid">
                    <div>
                      <p className="detail-label">
                        <User size={13} />
                        RECIPIENT
                      </p>
                      <p className="detail-value">
                        {order.shipping_full_name || "Not provided"}
                      </p>
                    </div>

                    <div>
                      <p className="detail-label">
                        <Phone size={13} />
                        PHONE NUMBER
                      </p>
                      <p className="detail-value">
                        {order.shipping_phone || "Not provided"}
                      </p>
                    </div>

                    <div>
                      <p className="detail-label">
                        <MapPin size={13} />
                        DELIVERY ADDRESS
                      </p>
                      <p className="detail-value">
                        {[
                          order.shipping_address,
                          order.shipping_barangay,
                          order.shipping_city,
                          order.shipping_province,
                          order.shipping_postal_code
                        ].filter(Boolean).join(", ") || "Not provided"}
                      </p>
                    </div>

                    <div>
                      <p className="detail-label">
                        DELIVERY INSTRUCTIONS
                      </p>
                      <p className="detail-value">
                        {order.delivery_instructions || "None"}
                      </p>
                    </div>
                  </div>

                  <h3 className="items-heading">
                    <Package size={16} />
                    Your Products in This Order
                  </h3>

                  {order.items.map((item) => (
                    <div className="seller-order-item" key={item.id}>
                      <div>
                        <strong>{item.product_name}</strong>
                        <p className="muted" style={{ margin: "5px 0 0" }}>
                          Quantity: {item.quantity} ×{" "}
                          {formatPrice(item.unit_price)}
                        </p>
                      </div>

                      <strong>{formatPrice(item.subtotal)}</strong>
                    </div>
                  ))}

                  <div className="order-total">
                    <span>Your Item Subtotal</span>
                    <span>{formatPrice(sellerTotal)}</span>
                  </div>

                  <p className="payment-note">
                    Payment method: Cash on Delivery
                  </p>

                  <div className="fulfillment-section">
                    <h3>
                      <Truck size={17} />
                      Order Status & Delivery Tracking
                    </h3>

                    <div className="fulfillment-grid">
                      <div className="fulfillment-field">
                        <label htmlFor={`status-${order.id}`}>
                          ORDER STATUS
                        </label>
                        <select
                          id={`status-${order.id}`}
                          value={fulfillment.status || "Pending"}
                          onChange={(event) =>
                            updateFulfillment(
                              order.id,
                              "status",
                              event.target.value
                            )
                          }
                        >
                          <option value="Pending">Pending</option>
                          <option value="Processing">Processing</option>
                          <option value="Shipped">Shipped</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </div>

                      <div className="fulfillment-field">
                        <label htmlFor={`courier-${order.id}`}>
                          COURIER NAME
                        </label>
                        <input
                          id={`courier-${order.id}`}
                          type="text"
                          placeholder="e.g. J&T Express"
                          value={fulfillment.courier_name || ""}
                          onChange={(event) =>
                            updateFulfillment(
                              order.id,
                              "courier_name",
                              event.target.value
                            )
                          }
                        />
                      </div>

                      <div className="fulfillment-field">
                        <label htmlFor={`tracking-${order.id}`}>
                          TRACKING NUMBER
                        </label>
                        <input
                          id={`tracking-${order.id}`}
                          type="text"
                          placeholder="Enter tracking number"
                          value={fulfillment.tracking_number || ""}
                          onChange={(event) =>
                            updateFulfillment(
                              order.id,
                              "tracking_number",
                              event.target.value
                            )
                          }
                        />
                      </div>

                      <div className="fulfillment-field">
                        <label htmlFor={`tracking-url-${order.id}`}>
                          TRACKING URL
                        </label>
                        <input
                          id={`tracking-url-${order.id}`}
                          type="url"
                          placeholder="https://courier-tracking-link.com"
                          value={fulfillment.tracking_url || ""}
                          onChange={(event) =>
                            updateFulfillment(
                              order.id,
                              "tracking_url",
                              event.target.value
                            )
                          }
                        />
                      </div>
                    </div>

                    <button
                      className="orders-button fulfillment-save"
                      onClick={() => saveFulfillment(order)}
                      disabled={savingOrder === order.id}
                    >
                      <Save size={15} />
                      {savingOrder === order.id
                        ? "SAVING..."
                        : "SAVE DELIVERY INFORMATION"}
                    </button>

                    {saveMessages[order.id] && (
                      <p className="save-message" role="status">
                        {saveMessages[order.id]}
                      </p>
                    )}

                    {fulfillment.tracking_url && (
                      <a
                        className="tracking-link"
                        href={fulfillment.tracking_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open tracking page →
                      </a>
                    )}
                  </div>
                </section>
              );
            })}
          </>
        )}
      </main>
    </div>
  );
}
