
import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";

const formatPrice = (amount) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP"
  }).format(Number(amount || 0));

const formatDate = (date) =>
  new Date(date).toLocaleString("en-PH", {
    dateStyle: "medium",
    timeStyle: "short"
  });

const getStatusStyle = (status) => {
  const normalized = (status || "Pending").toLowerCase();

  const styles = {
    pending: { background: "#f3f4f6", color: "#4b5563" },
    processing: { background: "#eff6ff", color: "#1d4ed8" },
    shipped: { background: "#f5f3ff", color: "#6d28d9" },
    delivered: { background: "#ecfdf5", color: "#047857" },
    completed: { background: "#ecfdf5", color: "#047857" },
    cancelled: { background: "#fef2f2", color: "#b91c1c" }
  };

  return styles[normalized] || {
    background: "#f3f4f6",
    color: "#4b5563"
  };
};

export default function CustomerOrderHistory({ user, onBack }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadOrders() {
    if (!user?.id) {
      setError("Please sign in to view your orders.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data: orderData, error: orderError } = await supabase
        .from("orders")
        .select(`
          id,
          status,
          total,
          created_at,
          shipping_full_name,
          shipping_phone,
          shipping_address,
          shipping_barangay,
          shipping_city,
          shipping_province,
          shipping_postal_code,
          delivery_instructions
        `)
        .eq("customer_id", user.id)
        .order("created_at", { ascending: false });

      if (orderError) throw orderError;

      const orderList = orderData || [];

      if (orderList.length === 0) {
        setOrders([]);
        return;
      }

      const orderIds = orderList.map((order) => order.id);

      const { data: itemData, error: itemError } = await supabase
        .from("order_items")
        .select("id, order_id, seller_id, product_name, quantity, unit_price, subtotal")
        .in("order_id", orderIds);

      if (itemError) throw itemError;

      const { data: fulfillmentData, error: fulfillmentError } =
        await supabase
          .from("seller_order_fulfillments")
          .select(`
            id,
            order_id,
            seller_id,
            status,
            courier_name,
            tracking_number,
            tracking_url,
            updated_at
          `)
          .in("order_id", orderIds);

      if (fulfillmentError) throw fulfillmentError;

      const groupedOrders = orderList.map((order) => {
        const orderItems = (itemData || []).filter(
          (item) => item.order_id === order.id
        );

        const sellerIds = [
          ...new Set(
            orderItems
              .map((item) => item.seller_id)
              .filter(Boolean)
          )
        ];

        const sellerDeliveries = sellerIds.map((sellerId) => {
          const sellerItems = orderItems.filter(
            (item) => item.seller_id === sellerId
          );

          const fulfillment = (fulfillmentData || []).find(
            (record) =>
              record.order_id === order.id &&
              record.seller_id === sellerId
          );

          return {
            sellerId,
            items: sellerItems,
            fulfillment: fulfillment || null
          };
        });

        return {
          ...order,
          items: orderItems,
          sellerDeliveries
        };
      });

      setOrders(groupedOrders);
    } catch (err) {
      console.error("CUSTOMER ORDER HISTORY ERROR:", err);
      setError(err.message || "Unable to load your orders.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, [user?.id]);

  return (
    <div className="dashboard order-history-page">
      <style>{`
        .order-history-page {
          background: #f8f9fa;
          min-height: 100vh;
          color: #171717;
        }

        .order-history-page .nav {
          background: #fff;
          border-bottom: 1px solid #e5e7eb;
        }

        .order-history-page .order-history-content {
          max-width: 1000px;
          margin: 0 auto;
          padding-top: 55px;
          padding-bottom: 65px;
        }

        .order-history-page .order-page-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          flex-wrap: wrap;
          gap: 20px;
          margin-bottom: 30px;
        }

        .order-history-page .order-page-heading h1 {
          font-size: clamp(30px, 4vw, 42px);
          letter-spacing: -1.5px;
          margin: 8px 0;
          color: #171717;
        }

        .order-history-page .order-page-heading .muted {
          color: #737373;
          font-size: 14px;
          line-height: 1.7;
        }

        .order-history-page .order-refresh {
          min-height: 42px;
          padding: 0 18px;
          border: 1px solid #d4d4d4;
          background: #fff;
          color: #171717;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .6px;
          cursor: pointer;
          transition: background .2s, border-color .2s;
        }

        .order-history-page .order-refresh:hover:not(:disabled) {
          background: #f3f4f6;
          border-color: #a3a3a3;
        }

        .order-history-page .order-refresh:disabled {
          opacity: .55;
          cursor: not-allowed;
        }

        .order-history-page .order-list {
          display: grid;
          gap: 20px;
        }

        .order-history-page .order-card {
          background: #fff;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 28px;
          text-align: left;
          box-shadow: 0 2px 8px rgba(0, 0, 0, .025);
        }

        .order-history-page .order-card-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          flex-wrap: wrap;
          gap: 18px;
        }

        .order-history-page .order-status {
          display: inline-flex;
          align-items: center;
          padding: 7px 12px;
          border-radius: 4px;
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: .6px;
        }

        .order-history-page .order-id {
          font-size: 13px;
          font-weight: 700;
          line-height: 1.6;
          overflow-wrap: anywhere;
          margin: 5px 0;
        }

        .order-history-page .order-date {
          font-size: 12px;
          color: #737373;
        }

        .order-history-page .order-section {
          border-top: 1px solid #eeeeee;
          padding-top: 22px;
          margin-top: 22px;
        }

        .order-history-page .order-section-title {
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .9px;
          margin: 0 0 18px;
          text-transform: uppercase;
          color: #404040;
        }

        .order-history-page .shipping-details {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
        }

        .order-history-page .shipping-detail-label {
          font-size: 10px;
          color: #737373;
          text-transform: uppercase;
          letter-spacing: .7px;
          margin: 0 0 6px;
        }

        .order-history-page .shipping-detail-value {
          font-size: 13px;
          font-weight: 500;
          color: #262626;
          overflow-wrap: anywhere;
          line-height: 1.7;
          margin: 0;
        }

        .order-history-page .order-item-row {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 16px;
          padding: 12px 0;
          border-bottom: 1px solid #f1f1f1;
        }

        .order-history-page .order-item-row:first-of-type {
          padding-top: 0;
        }

        .order-history-page .order-item-row:last-child {
          border-bottom: 0;
          padding-bottom: 0;
        }

        .order-history-page .order-item-name {
          font-size: 13px;
          font-weight: 600;
          color: #262626;
          margin: 0 0 5px;
        }

        .order-history-page .order-item-price {
          font-size: 13px;
          font-weight: 700;
          white-space: nowrap;
        }

        .order-history-page .order-item-meta {
          font-size: 12px;
          color: #737373;
          margin: 0;
        }

        .order-history-page .seller-delivery-card {
          background: #fafafa;
          border: 1px solid #e5e7eb;
          border-radius: 6px;
          padding: 18px;
          margin-bottom: 12px;
        }

        .order-history-page .seller-delivery-card:last-child {
          margin-bottom: 0;
        }

        .order-history-page .seller-delivery-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 16px;
        }

        .order-history-page .seller-items {
          font-size: 13px;
          font-weight: 600;
          line-height: 1.6;
          color: #262626;
          overflow-wrap: anywhere;
        }

        .order-history-page .delivery-details {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }

        .order-history-page .tracking-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          margin-top: 17px;
          padding: 11px 16px;
          background: #171717;
          color: #fff;
          border-radius: 4px;
          text-decoration: none;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .7px;
          transition: background .2s;
        }

        .order-history-page .tracking-link:hover {
          background: #404040;
        }

        .order-history-page .delivery-pending {
          font-size: 12px;
          color: #737373;
          line-height: 1.7;
          margin: 0;
        }

        .order-history-page .order-payment {
          font-size: 12px;
          color: #525252;
          margin-bottom: 16px;
        }

        .order-history-page .order-total-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding-top: 17px;
          border-top: 1px solid #eeeeee;
          font-size: 14px;
        }

        .order-history-page .order-total-amount {
          font-size: 19px;
          font-weight: 700;
          color: #171717;
        }

        .order-history-page .order-empty,
        .order-history-page .order-error {
          background: #fff;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 38px 25px;
          text-align: center;
        }

        .order-history-page .order-empty h3 {
          font-size: 19px;
          margin: 0 0 9px;
        }

        .order-history-page .order-empty p,
        .order-history-page .order-error p {
          color: #737373;
          font-size: 13px;
          line-height: 1.7;
        }

        .order-history-page .order-back-bottom {
          margin-top: 28px;
        }

        .order-history-page .order-back-bottom button {
          min-height: 44px;
        }

        @media (max-width: 600px) {
          .order-history-page .order-history-content {
            padding: 35px 18px 50px;
          }

          .order-history-page .order-page-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .order-history-page .order-card {
            padding: 19px;
          }

          .order-history-page .shipping-details,
          .order-history-page .delivery-details {
            grid-template-columns: 1fr;
            gap: 14px;
          }

          .order-history-page .order-total-amount {
            font-size: 17px;
          }

          .order-history-page .seller-delivery-card {
            padding: 15px;
          }
        }
      `}</style>

      <header className="nav">
        <button className="wordmark" onClick={onBack}>
          UNBOUND
        </button>

        <button className="text-button" onClick={onBack}>
          BACK TO ACCOUNT
        </button>
      </header>

      <section className="dashboard-content order-history-content">
        <div className="order-page-heading">
          <div>
            <p className="eyebrow">YOUR ACCOUNT</p>
            <h1>My Orders</h1>
            <p className="muted">
              View your purchases, delivery information, and order status.
            </p>
          </div>

          <button
            className="order-refresh"
            onClick={loadOrders}
            disabled={loading}
          >
            {loading ? "LOADING..." : "↻  REFRESH ORDERS"}
          </button>
        </div>

        {loading ? (
          <div className="order-empty">
            <p className="muted">Loading your orders...</p>
          </div>
        ) : error ? (
          <div className="order-error">
            <p className="notice">{error}</p>
            <button className="btn btn-dark" onClick={loadOrders}>
              TRY AGAIN
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="order-empty">
            <h3>No orders yet</h3>
            <p>
              Your purchases will appear here after checkout.
            </p>
          </div>
        ) : (
          <div className="order-list">
            {orders.map((order) => {
              const statusStyle = getStatusStyle(order.status);

              const fullAddress = [
                order.shipping_address,
                order.shipping_barangay,
                order.shipping_city,
                order.shipping_province,
                order.shipping_postal_code
              ]
                .filter(Boolean)
                .join(", ");

              return (
                <article className="order-card" key={order.id}>
                  <div className="order-card-header">
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <p className="eyebrow">ORDER ID</p>
                      <p className="order-id">{order.id}</p>
                      <p className="order-date">
                        Ordered: {formatDate(order.created_at)}
                      </p>
                    </div>

                    <div>
                      <p className="eyebrow">ORDER STATUS</p>
                      <span
                        className="order-status"
                        style={statusStyle}
                      >
                        {order.status || "Pending"}
                      </span>
                    </div>
                  </div>

                  <div className="order-section">
                    <h3 className="order-section-title">
                      Order Items
                    </h3>

                    {order.items.length === 0 ? (
                      <p className="delivery-pending">
                        No item details available.
                      </p>
                    ) : (
                      order.items.map((item) => (
                        <div className="order-item-row" key={item.id}>
                          <div>
                            <p className="order-item-name">
                              {item.product_name}
                            </p>
                            <p className="order-item-meta">
                              Quantity: {item.quantity} ×{" "}
                              {formatPrice(item.unit_price)}
                            </p>
                          </div>

                          <strong className="order-item-price">
                            {formatPrice(item.subtotal)}
                          </strong>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="order-section">
                    <h3 className="order-section-title">
                      Delivery Information
                    </h3>

                    <div className="shipping-details">
                      <div>
                        <p className="shipping-detail-label">
                          Recipient Name
                        </p>
                        <p className="shipping-detail-value">
                          {order.shipping_full_name || "Not available"}
                        </p>
                      </div>

                      <div>
                        <p className="shipping-detail-label">
                          Contact Number
                        </p>
                        <p className="shipping-detail-value">
                          {order.shipping_phone || "Not available"}
                        </p>
                      </div>

                      <div style={{ gridColumn: "1 / -1" }}>
                        <p className="shipping-detail-label">
                          Shipping Address
                        </p>
                        <p className="shipping-detail-value">
                          {fullAddress || "Not available"}
                        </p>
                      </div>

                      <div style={{ gridColumn: "1 / -1" }}>
                        <p className="shipping-detail-label">
                          Delivery Instructions
                        </p>
                        <p className="shipping-detail-value">
                          {order.delivery_instructions ||
                            "No instructions provided"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="order-section">
                    <h3 className="order-section-title">
                      Seller Delivery Updates
                    </h3>

                    {order.sellerDeliveries.length === 0 ? (
                      <p className="delivery-pending">
                        No seller delivery information is available yet.
                      </p>
                    ) : (
                      order.sellerDeliveries.map((delivery) => {
                        const fulfillment = delivery.fulfillment;
                        const sellerStatus =
                          fulfillment?.status || "Pending";

                        return (
                          <div
                            className="seller-delivery-card"
                            key={delivery.sellerId}
                          >
                            <div className="seller-delivery-header">
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <p className="shipping-detail-label">
                                  SELLER ITEMS
                                </p>
                                <div className="seller-items">
                                  {delivery.items
                                    .map((item) => item.product_name)
                                    .join(", ")}
                                </div>
                              </div>

                              <span
                                className="order-status"
                                style={getStatusStyle(sellerStatus)}
                              >
                                {sellerStatus}
                              </span>
                            </div>

                            {!fulfillment ? (
                              <p className="delivery-pending">
                                The seller has not provided delivery
                                information yet.
                              </p>
                            ) : (
                              <>
                                <div className="delivery-details">
                                  <div>
                                    <p className="shipping-detail-label">
                                      Courier
                                    </p>
                                    <p className="shipping-detail-value">
                                      {fulfillment.courier_name ||
                                        "Not provided yet"}
                                    </p>
                                  </div>

                                  <div>
                                    <p className="shipping-detail-label">
                                      Tracking Number
                                    </p>
                                    <p className="shipping-detail-value">
                                      {fulfillment.tracking_number ||
                                        "Not provided yet"}
                                    </p>
                                  </div>

                                  <div>
                                    <p className="shipping-detail-label">
                                      Last Updated
                                    </p>
                                    <p className="shipping-detail-value">
                                      {fulfillment.updated_at
                                        ? formatDate(fulfillment.updated_at)
                                        : "Not available"}
                                    </p>
                                  </div>
                                </div>

                                {fulfillment.tracking_url && (
                                  <a
                                    className="tracking-link"
                                    href={fulfillment.tracking_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    TRACK PACKAGE →
                                  </a>
                                )}
                              </>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="order-section">
                    <div className="order-payment">
                      Payment method: <strong>Cash on Delivery</strong>
                    </div>

                    <div className="order-total-row">
                      <strong>Order Total</strong>
                      <strong className="order-total-amount">
                        {formatPrice(order.total)}
                      </strong>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="order-back-bottom">
          <button className="btn btn-dark" onClick={onBack}>
            BACK TO ACCOUNT
          </button>
        </div>
      </section>
    </div>
  );
}
