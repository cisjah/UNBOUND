
import { useState } from "react";
import {
  ShoppingBag,
  Trash2,
  Minus,
  Plus,
  ArrowLeft,
  LoaderCircle,
  MapPin,
  Package,
  Banknote,
  Truck,
  ShieldCheck,
  ArrowRight
} from "lucide-react";

const formatPrice = (amount) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP"
  }).format(Number(amount || 0));

function ShippingInput({
  label,
  name,
  value,
  onChange,
  placeholder,
  type = "text",
  autoComplete,
  disabled
}) {
  return (
    <label className="checkout-field">
      <span>{label} *</span>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required
        disabled={disabled}
      />
    </label>
  );
}

export default function ShoppingCart({
  cart,
  onBack,
  onIncrease,
  onDecrease,
  onRemove,
  onCheckout,
  checkoutLoading = false,
  message = ""
}) {
  const [shippingInfo, setShippingInfo] = useState({
    shipping_full_name: "",
    shipping_phone: "",
    shipping_address: "",
    shipping_barangay: "",
    shipping_city: "",
    shipping_province: "",
    shipping_postal_code: "",
    delivery_instructions: ""
  });

  const total = cart.reduce(
    (sum, item) => sum + Number(item.price || 0) * item.quantity,
    0
  );

  const quantity = cart.reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0
  );

  function handleChange(event) {
    const { name, value } = event.target;

    setShippingInfo((previous) => ({
      ...previous,
      [name]: value
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (checkoutLoading) return;

    onCheckout(shippingInfo);
  }

  return (
    <div className="dashboard unbound-checkout">
      <style>{`
        .unbound-checkout {
          min-height: 100vh;
          background: #f7f8fa;
          color: #17191c;
          font-family: 'DM Sans', sans-serif;
        }

        .unbound-checkout *,
        .unbound-checkout *::before,
        .unbound-checkout *::after {
          box-sizing: border-box;
        }

        .unbound-checkout .nav {
          min-height: 76px;
          padding: 0 6%;
          background: #fff;
          border-bottom: 1px solid #e9eaec;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
        }

        .unbound-checkout .wordmark {
          font-size: 23px;
          font-weight: 800;
          letter-spacing: 3px;
          color: #17191c;
          background: none;
          border: none;
          cursor: pointer;
        }

        .unbound-checkout .checkout-back {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          border: none;
          background: transparent;
          color: #555d68;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
        }

        .unbound-checkout .checkout-back:hover {
          color: #111;
        }

        .unbound-checkout .checkout-back:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .unbound-checkout .checkout-content {
          max-width: 1200px;
          margin: 0 auto;
          padding: 55px 28px 85px;
        }

        .unbound-checkout .checkout-eyebrow {
          color: #818894;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1.7px;
          margin: 0 0 13px;
        }

        .unbound-checkout .checkout-heading {
          font-size: clamp(30px, 5vw, 45px);
          line-height: 1.15;
          letter-spacing: -1.8px;
          font-weight: 700;
          margin: 0 0 12px;
        }

        .unbound-checkout .checkout-intro {
          color: #747b86;
          font-size: 14px;
          line-height: 1.7;
          margin: 0;
        }

        .unbound-checkout .checkout-security {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          color: #68717d;
          font-size: 12px;
          margin-top: 20px;
          padding: 10px 13px;
          background: #fff;
          border: 1px solid #e7e9ed;
          border-radius: 5px;
        }

        .unbound-checkout .checkout-security svg {
          color: #303943;
        }

        .unbound-checkout .checkout-layout {
          display: grid;
          grid-template-columns: minmax(0, 1.5fr) minmax(300px, .8fr);
          gap: 25px;
          align-items: start;
          margin-top: 35px;
        }

        .unbound-checkout .checkout-left,
        .unbound-checkout .checkout-right {
          display: grid;
          gap: 22px;
          min-width: 0;
        }

        .unbound-checkout .checkout-panel {
          background: #fff;
          border: 1px solid #e7e9ed;
          border-radius: 8px;
          padding: 27px;
          min-width: 0;
        }

        .unbound-checkout .checkout-panel-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }

        .unbound-checkout .checkout-section-title {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 17px;
          font-weight: 700;
          letter-spacing: -.35px;
          margin: 0;
        }

        .unbound-checkout .checkout-section-title svg {
          color: #454d58;
          flex-shrink: 0;
        }

        .unbound-checkout .checkout-subtitle {
          font-size: 12px;
          color: #818894;
          margin: 9px 0 23px;
          line-height: 1.6;
        }

        .unbound-checkout .checkout-count {
          font-size: 11px;
          color: #727986;
          background: #f2f4f6;
          padding: 7px 10px;
          border-radius: 30px;
          white-space: nowrap;
        }

        .unbound-checkout .checkout-product {
          display: flex;
          gap: 16px;
          padding: 19px 0;
          border-bottom: 1px solid #edf0f2;
        }

        .unbound-checkout .checkout-product:last-child {
          border-bottom: none;
          padding-bottom: 0;
        }

        .unbound-checkout .checkout-product-image {
          width: 94px;
          height: 112px;
          flex-shrink: 0;
          background: #f0f1f3;
          overflow: hidden;
          border-radius: 5px;
        }

        .unbound-checkout .checkout-product-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .unbound-checkout .checkout-product-info {
          flex: 1;
          min-width: 0;
        }

        .unbound-checkout .checkout-product-name {
          font-size: 14px;
          font-weight: 700;
          line-height: 1.5;
          margin: 1px 0 5px;
          color: #202329;
        }

        .unbound-checkout .checkout-product-category {
          color: #89909a;
          font-size: 11px;
          margin: 0;
        }

        .unbound-checkout .checkout-product-price {
          color: #252a31;
          font-size: 13px;
          font-weight: 700;
          margin: 10px 0;
        }

        .unbound-checkout .checkout-quantity {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 12px;
        }

        .unbound-checkout .checkout-quantity button {
          width: 29px;
          height: 29px;
          border: 1px solid #e1e4e8;
          background: #fff;
          color: #303640;
          border-radius: 4px;
          display: grid;
          place-items: center;
          cursor: pointer;
          transition: background .2s, border-color .2s;
        }

        .unbound-checkout .checkout-quantity button:hover:not(:disabled) {
          background: #f1f3f5;
          border-color: #c5cbd2;
        }

        .unbound-checkout .checkout-quantity button:disabled {
          opacity: .4;
          cursor: not-allowed;
        }

        .unbound-checkout .checkout-quantity strong {
          font-size: 12px;
          min-width: 14px;
          text-align: center;
        }

        .unbound-checkout .checkout-product-side {
          text-align: right;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          align-items: flex-end;
          gap: 12px;
        }

        .unbound-checkout .checkout-line-total {
          font-size: 13px;
          font-weight: 700;
          white-space: nowrap;
        }

        .unbound-checkout .checkout-remove {
          border: none;
          background: none;
          color: #7c858f;
          cursor: pointer;
          font-size: 11px;
          display: flex;
          align-items: center;
          gap: 5px;
          padding: 5px 0;
        }

        .unbound-checkout .checkout-remove:hover {
          color: #c03939;
        }

        .unbound-checkout .checkout-remove:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .unbound-checkout .checkout-form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 19px 16px;
        }

        .unbound-checkout .checkout-full {
          grid-column: 1 / -1;
        }

        .unbound-checkout .checkout-form-label {
          color: #747c87;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1.2px;
          margin: 0 0 15px;
        }

        .unbound-checkout .checkout-field {
          display: block;
          min-width: 0;
        }

        .unbound-checkout .checkout-field span {
          display: block;
          font-size: 11px;
          font-weight: 700;
          color: #414954;
          margin-bottom: 8px;
        }

        .unbound-checkout .checkout-field input,
        .unbound-checkout .checkout-instructions {
          display: block;
          width: 100%;
          min-width: 0;
          padding: 13px 14px;
          border: 1px solid #e0e4e8;
          border-radius: 5px;
          background: #fff;
          color: #252a31;
          font-family: inherit;
          font-size: 13px;
          outline: none;
          transition: border-color .2s, box-shadow .2s;
        }

        .unbound-checkout .checkout-field input::placeholder,
        .unbound-checkout .checkout-instructions::placeholder {
          color: #a3a9b1;
        }

        .unbound-checkout .checkout-field input:focus,
        .unbound-checkout .checkout-instructions:focus {
          border-color: #707984;
          box-shadow: 0 0 0 3px rgba(80, 91, 105, .08);
        }

        .unbound-checkout .checkout-field input:disabled,
        .unbound-checkout .checkout-instructions:disabled {
          background: #f4f5f6;
          cursor: not-allowed;
        }

        .unbound-checkout .checkout-instructions {
          resize: vertical;
          min-height: 95px;
          line-height: 1.6;
        }

        .unbound-checkout .checkout-summary {
          position: sticky;
          top: 25px;
        }

        .unbound-checkout .checkout-summary-row {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          font-size: 12px;
          margin-bottom: 16px;
        }

        .unbound-checkout .checkout-muted {
          color: #838b96;
        }

        .unbound-checkout .checkout-total-wrap {
          border-top: 1px solid #e9ecef;
          padding-top: 19px;
          margin-top: 10px;
        }

        .unbound-checkout .checkout-total {
          font-size: 25px;
          font-weight: 750;
          letter-spacing: -.9px;
          color: #171a20;
          white-space: nowrap;
        }

        .unbound-checkout .checkout-total-note {
          color: #8a929d;
          font-size: 10px;
          line-height: 1.6;
          margin: 8px 0 0;
        }

        .unbound-checkout .checkout-payment {
          border-top: 1px solid #e9ecef;
          padding-top: 21px;
          margin-top: 22px;
        }

        .unbound-checkout .checkout-payment-title {
          font-size: 13px;
          font-weight: 700;
          margin: 0 0 13px;
        }

        .unbound-checkout .checkout-payment-option {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px;
          border: 1px solid #e0e4e8;
          border-radius: 6px;
          background: #fafbfc;
        }

        .unbound-checkout .checkout-payment-icon {
          width: 39px;
          height: 39px;
          display: grid;
          place-items: center;
          background: #edf0f3;
          color: #303944;
          border-radius: 5px;
          flex-shrink: 0;
        }

        .unbound-checkout .checkout-payment-name {
          font-size: 12px;
          font-weight: 700;
          margin: 0;
        }

        .unbound-checkout .checkout-payment-description {
          color: #838b96;
          font-size: 10px;
          margin: 5px 0 0;
        }

        .unbound-checkout .checkout-submit {
          width: 100%;
          min-height: 52px;
          padding: 15px;
          background: #171a20;
          color: #fff;
          border: 1px solid #171a20;
          border-radius: 5px;
          font-family: inherit;
          font-weight: 700;
          letter-spacing: 1px;
          font-size: 11px;
          cursor: pointer;
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 10px;
          margin-top: 23px;
          transition: background .2s, transform .2s;
        }

        .unbound-checkout .checkout-submit:hover:not(:disabled) {
          background: #343a43;
          transform: translateY(-1px);
        }

        .unbound-checkout .checkout-submit:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .unbound-checkout .checkout-submit svg {
          flex-shrink: 0;
        }

        .unbound-checkout .checkout-delivery-note {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          color: #838b96;
          font-size: 10px;
          line-height: 1.5;
          margin-top: 16px;
          text-align: center;
        }

        .unbound-checkout .checkout-empty {
          text-align: center;
          padding: 75px 20px;
          margin-top: 35px;
        }

        .unbound-checkout .checkout-empty-icon {
          width: 68px;
          height: 68px;
          border-radius: 50%;
          background: #f0f2f4;
          display: grid;
          place-items: center;
          margin: 0 auto 20px;
          color: #444d58;
        }

        .unbound-checkout .checkout-empty h2 {
          font-size: 21px;
          margin: 0 0 9px;
        }

        .unbound-checkout .checkout-empty p {
          font-size: 13px;
          color: #838b96;
          margin: 0;
        }

        .unbound-checkout .checkout-empty-button {
          margin-top: 22px;
        }

        .unbound-checkout .checkout-error {
          margin-top: 22px;
          padding: 13px 15px;
          border: 1px solid #f0d6d6;
          border-radius: 5px;
          background: #fff7f7;
          color: #a33b3b;
          font-size: 12px;
          line-height: 1.6;
        }

        @media (max-width: 850px) {
          .unbound-checkout .checkout-layout {
            grid-template-columns: 1fr;
          }

          .unbound-checkout .checkout-summary {
            position: static;
          }
        }

        @media (max-width: 560px) {
          .unbound-checkout .nav {
            min-height: 66px;
            padding: 0 17px;
          }

          .unbound-checkout .wordmark {
            font-size: 19px;
          }

          .unbound-checkout .checkout-back {
            font-size: 11px;
          }

          .unbound-checkout .checkout-content {
            padding: 35px 15px 50px;
          }

          .unbound-checkout .checkout-panel {
            padding: 19px;
          }

          .unbound-checkout .checkout-layout {
            gap: 16px;
            margin-top: 25px;
          }

          .unbound-checkout .checkout-left,
          .unbound-checkout .checkout-right {
            gap: 16px;
          }

          .unbound-checkout .checkout-form-grid {
            grid-template-columns: 1fr;
            gap: 16px;
          }

          .unbound-checkout .checkout-full {
            grid-column: auto;
          }

          .unbound-checkout .checkout-product {
            gap: 11px;
          }

          .unbound-checkout .checkout-product-image {
            width: 73px;
            height: 94px;
          }

          .unbound-checkout .checkout-product-name {
            font-size: 12px;
          }

          .unbound-checkout .checkout-product-price {
            font-size: 12px;
          }

          .unbound-checkout .checkout-line-total {
            font-size: 11px;
          }

          .unbound-checkout .checkout-section-title {
            font-size: 15px;
          }

          .unbound-checkout .checkout-total {
            font-size: 22px;
          }
        }

        @media (max-width: 360px) {
          .unbound-checkout .checkout-product {
            flex-wrap: wrap;
          }

          .unbound-checkout .checkout-product-side {
            flex-direction: row;
            width: 100%;
            align-items: center;
          }
        }
      `}</style>

      <header className="nav">
        <button
          type="button"
          className="wordmark"
          onClick={onBack}
        >
          UNBOUND
        </button>

        <button
          type="button"
          className="checkout-back"
          onClick={onBack}
          disabled={checkoutLoading}
        >
          <ArrowLeft size={16} />
          Continue shopping
        </button>
      </header>

      <main className="checkout-content">
        <div>
          <p className="checkout-eyebrow">
            UNBOUND / SHOPPING BAG / CHECKOUT
          </p>

          <h1 className="checkout-heading">
            Complete Your Order
          </h1>

          <p className="checkout-intro">
            Review your items and enter your delivery information.
          </p>

          <div className="checkout-security">
            <ShieldCheck size={16} />
            Secure checkout · Cash on Delivery
          </div>
        </div>

        {message && (
          <div className="checkout-error" role="alert">
            {message}
          </div>
        )}

        {cart.length === 0 ? (
          <section className="checkout-panel checkout-empty">
            <div className="checkout-empty-icon">
              <ShoppingBag size={29} strokeWidth={1.5} />
            </div>

            <h2>Your bag is empty.</h2>

            <p>
              Find something that matches your style.
            </p>

            <button
              type="button"
              className="btn btn-dark checkout-empty-button"
              onClick={onBack}
            >
              EXPLORE PRODUCTS
            </button>
          </section>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="checkout-layout">

              <div className="checkout-left">

                <section className="checkout-panel">
                  <div className="checkout-panel-heading">
                    <h2 className="checkout-section-title">
                      <ShoppingBag size={19} />
                      Your Shopping Bag
                    </h2>

                    <span className="checkout-count">
                      {quantity} item{quantity === 1 ? "" : "s"}
                    </span>
                  </div>

                  <div style={{ marginTop: 10 }}>
                    {cart.map((item) => (
                      <article
                        className="checkout-product"
                        key={item.id}
                      >
                        <div className="checkout-product-image">
                          {item.image_url ? (
                            <img
                              src={item.image_url}
                              alt={item.name}
                            />
                          ) : (
                            <div style={{
                              height: "100%",
                              display: "grid",
                              placeItems: "center",
                              fontSize: 11,
                              color: "#858d97"
                            }}>
                              UNBOUND
                            </div>
                          )}
                        </div>

                        <div className="checkout-product-info">
                          <h3 className="checkout-product-name">
                            {item.name}
                          </h3>

                          <p className="checkout-product-category">
                            {item.category || "Uncategorized"}
                          </p>

                          <p className="checkout-product-price">
                            {formatPrice(item.price)}
                          </p>

                          <div className="checkout-quantity">
                            <button
                              type="button"
                              aria-label={`Decrease ${item.name}`}
                              disabled={checkoutLoading}
                              onClick={() => onDecrease(item.id)}
                            >
                              <Minus size={13} />
                            </button>

                            <strong>{item.quantity}</strong>

                            <button
                              type="button"
                              aria-label={`Increase ${item.name}`}
                              disabled={
                                checkoutLoading ||
                                (item.stock !== undefined &&
                                  item.quantity >= item.stock)
                              }
                              onClick={() => onIncrease(item.id)}
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                        </div>

                        <div className="checkout-product-side">
                          <strong className="checkout-line-total">
                            {formatPrice(
                              Number(item.price) * item.quantity
                            )}
                          </strong>

                          <button
                            type="button"
                            className="checkout-remove"
                            disabled={checkoutLoading}
                            onClick={() => onRemove(item.id)}
                          >
                            <Trash2 size={13} />
                            Remove
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>

                <section className="checkout-panel">
                  <h2 className="checkout-section-title">
                    <MapPin size={20} />
                    Delivery Information
                  </h2>

                  <p className="checkout-subtitle">
                    Where should we deliver your order?
                  </p>

                  <div className="checkout-form-grid">
                    <div className="checkout-full">
                      <p className="checkout-form-label">
                        RECIPIENT DETAILS
                      </p>
                    </div>

                    <ShippingInput
                      label="Full Name"
                      name="shipping_full_name"
                      value={shippingInfo.shipping_full_name}
                      onChange={handleChange}
                      placeholder="Recipient's full name"
                      autoComplete="name"
                      disabled={checkoutLoading}
                    />

                    <ShippingInput
                      label="Phone Number"
                      name="shipping_phone"
                      value={shippingInfo.shipping_phone}
                      onChange={handleChange}
                      placeholder="09XXXXXXXXX"
                      type="tel"
                      autoComplete="tel"
                      disabled={checkoutLoading}
                    />

                    <div className="checkout-full">
                      <p className="checkout-form-label" style={{ marginTop: 8 }}>
                        DELIVERY ADDRESS
                      </p>
                    </div>

                    <div className="checkout-full">
                      <ShippingInput
                        label="House No. / Street / Building"
                        name="shipping_address"
                        value={shippingInfo.shipping_address}
                        onChange={handleChange}
                        placeholder="House number, street, or building"
                        autoComplete="street-address"
                        disabled={checkoutLoading}
                      />
                    </div>

                    <ShippingInput
                      label="Barangay"
                      name="shipping_barangay"
                      value={shippingInfo.shipping_barangay}
                      onChange={handleChange}
                      placeholder="Enter barangay"
                      disabled={checkoutLoading}
                    />

                    <ShippingInput
                      label="City / Municipality"
                      name="shipping_city"
                      value={shippingInfo.shipping_city}
                      onChange={handleChange}
                      placeholder="Enter city or municipality"
                      disabled={checkoutLoading}
                    />

                    <ShippingInput
                      label="Province"
                      name="shipping_province"
                      value={shippingInfo.shipping_province}
                      onChange={handleChange}
                      placeholder="Enter province"
                      disabled={checkoutLoading}
                    />

                    <ShippingInput
                      label="Postal Code"
                      name="shipping_postal_code"
                      value={shippingInfo.shipping_postal_code}
                      onChange={handleChange}
                      placeholder="Enter postal code"
                      disabled={checkoutLoading}
                    />

                    <div className="checkout-full">
                      <label className="checkout-field">
                        <span>
                          Delivery Instructions (Optional)
                        </span>

                        <textarea
                          className="checkout-instructions"
                          name="delivery_instructions"
                          value={shippingInfo.delivery_instructions}
                          onChange={handleChange}
                          placeholder="Additional directions for the rider..."
                          rows={3}
                          disabled={checkoutLoading}
                        />
                      </label>
                    </div>
                  </div>
                </section>
              </div>

              <aside className="checkout-right">
                <section className="checkout-panel checkout-summary">
                  <h2 className="checkout-section-title">
                    <Package size={19} />
                    Order Summary
                  </h2>

                  <p className="checkout-subtitle">
                    Review your purchase before confirming.
                  </p>

                  <div className="checkout-summary-row">
                    <span className="checkout-muted">
                      Items ({quantity})
                    </span>
                    <strong>{formatPrice(total)}</strong>
                  </div>

                  <div className="checkout-summary-row">
                    <span className="checkout-muted">Delivery</span>
                    <span>To be arranged</span>
                  </div>

                  <div className="checkout-total-wrap">
                    <div className="checkout-summary-row" style={{ alignItems: "center" }}>
                      <strong>Total</strong>
                      <span className="checkout-total">
                        {formatPrice(total)}
                      </span>
                    </div>

                    <p className="checkout-total-note">
                      Final amount is verified by the server.
                    </p>
                  </div>

                  <div className="checkout-payment">
                    <h3 className="checkout-payment-title">
                      Payment Method
                    </h3>

                    <div className="checkout-payment-option">
                      <div className="checkout-payment-icon">
                        <Banknote size={21} />
                      </div>

                      <div>
                        <p className="checkout-payment-name">
                          Cash on Delivery
                        </p>

                        <p className="checkout-payment-description">
                          Pay when your order arrives.
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="checkout-submit"
                    disabled={checkoutLoading}
                  >
                    {checkoutLoading ? (
                      <>
                        <LoaderCircle size={17} className="checkout-spinner" />
                        PLACING ORDER...
                      </>
                    ) : (
                      <>
                        CONFIRM ORDER
                        <ArrowRight size={16} />
                      </>
                    )}
                  </button>

                  <div className="checkout-delivery-note">
                    <Truck size={15} />
                    Your order will be processed after confirmation.
                  </div>
                </section>
              </aside>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
