
import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";

const blankForm = {
  name: "",
  description: "",
  category: "Women",
  price: "",
  stock: "",
  image_url: ""
};

function formatPrice(price) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP"
  }).format(Number(price || 0));
}

export default function SellerProducts({ user, onBack }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(blankForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [archivingId, setArchivingId] = useState(null);
  const [message, setMessage] = useState("");
  const [isSeller, setIsSeller] = useState(false);

  async function loadProducts() {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("seller_id", user.id)
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(`Error: ${error.message}`);
    } else {
      setItems(data || []);
    }
  }

  useEffect(() => {
    let active = true;

    async function start() {
      setLoading(true);

      const { data, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (!active) return;

      if (error || data?.role !== "seller") {
        setIsSeller(false);
        setMessage(
          error?.message || "Only sellers can manage products."
        );
        setLoading(false);
        return;
      }

      setIsSeller(true);

      const result = await supabase
        .from("products")
        .select("*")
        .eq("seller_id", user.id)
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (!active) return;

      if (result.error) {
        setMessage(result.error.message);
      } else {
        setItems(result.data || []);
      }

      setLoading(false);
    }

    start();

    return () => {
      active = false;
    };
  }, [user.id]);

  function change(field, value) {
    setForm((old) => ({
      ...old,
      [field]: value
    }));
  }

  function clearForm() {
    setForm(blankForm);
    setEditingId(null);
  }

  async function saveProduct(event) {
    event.preventDefault();

    if (!isSeller || saving) return;

    const price = Number(form.price);
    const stock = Number(form.stock);

    if (
      !form.name.trim() ||
      form.price.trim() === "" ||
      form.stock.trim() === "" ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      setMessage("Please enter a valid name, price, and stock.");
      return;
    }

    setSaving(true);
    setMessage("");

    const values = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      category: form.category,
      price,
      stock,
      image_url: form.image_url.trim() || null
    };

    let result;

    if (editingId) {
      result = await supabase
        .from("products")
        .update(values)
        .eq("id", editingId)
        .eq("seller_id", user.id)
        .eq("is_active", true)
        .select("id");
    } else {
      result = await supabase
        .from("products")
        .insert({
          ...values,
          seller_id: user.id,
          is_active: true
        })
        .select("id");
    }

    if (result.error) {
      setMessage(`Error: ${result.error.message}`);
      setSaving(false);
      return;
    }

    if (!result.data?.length) {
      setMessage("No product was changed. Please refresh and try again.");
      setSaving(false);
      return;
    }

    const success = editingId
      ? "Product updated successfully!"
      : "Product added successfully!";

    clearForm();
    await loadProducts();
    setMessage(success);
    setSaving(false);
  }

  function editProduct(product) {
    setEditingId(product.id);

    setForm({
      name: product.name || "",
      description: product.description || "",
      category: product.category || "Women",
      price: String(product.price),
      stock: String(product.stock),
      image_url: product.image_url || ""
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteProduct(product) {
    if (!isSeller || archivingId) return;

    const yes = window.confirm(
      `Archive "${product.name}"? It will disappear from your active listings, but existing order records will be preserved.`
    );

    if (!yes) return;

    setArchivingId(product.id);
    setMessage("");

    const { data, error } = await supabase
      .from("products")
      .update({ is_active: false })
      .eq("id", product.id)
      .eq("seller_id", user.id)
      .eq("is_active", true)
      .select("id");

    if (error) {
      setMessage(`Error: ${error.message}`);
      setArchivingId(null);
      return;
    }

    if (!data?.length) {
      setMessage("Product was not archived. Please refresh and try again.");
      setArchivingId(null);
      return;
    }

    if (editingId === product.id) clearForm();

    setItems((current) =>
      current.filter((item) => item.id !== product.id)
    );

    setMessage("Product archived successfully!");
    setArchivingId(null);
  }

  return (
    <div className="dashboard seller-products-page">
      <style>{`
        .seller-products-page {
          min-height: 100vh;
          background: #f8f9fa;
          color: #171717;
        }

        .seller-products-page .nav {
          background: #fff;
          border-bottom: 1px solid #e5e7eb;
        }

        .seller-products-page .seller-products-content {
          max-width: 1120px;
          margin: 0 auto;
          padding: 52px 28px 70px;
        }

        .seller-products-page .seller-products-heading {
          margin-bottom: 30px;
        }

        .seller-products-page .seller-products-heading h1 {
          font-size: clamp(30px, 4vw, 42px);
          letter-spacing: -1.5px;
          margin: 8px 0;
        }

        .seller-products-page .seller-products-heading .muted {
          font-size: 14px;
          color: #737373;
          line-height: 1.7;
        }

        .seller-products-page .seller-form {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 22px;
          padding: 28px;
          margin: 28px 0 48px;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          background: #fff;
          box-shadow: 0 2px 8px rgba(0, 0, 0, .025);
        }

        .seller-products-page .seller-form-heading {
          grid-column: 1 / -1;
          padding-bottom: 18px;
          border-bottom: 1px solid #eeeeee;
        }

        .seller-products-page .seller-form-heading h2 {
          font-size: 19px;
          letter-spacing: -.4px;
          margin: 0 0 7px;
        }

        .seller-products-page .seller-form-heading p {
          color: #737373;
          font-size: 13px;
          margin: 0;
          line-height: 1.6;
        }

        .seller-products-page .seller-field {
          display: grid;
          gap: 8px;
          font-size: 12px;
          font-weight: 600;
          color: #404040;
        }

        .seller-products-page .seller-control {
          width: 100%;
          box-sizing: border-box;
          padding: 12px 13px;
          border: 1px solid #d4d4d4;
          border-radius: 4px;
          font: inherit;
          font-size: 13px;
          font-weight: 400;
          background: #fff;
          color: #171717;
          outline: none;
          transition: border-color .2s, box-shadow .2s;
        }

        .seller-products-page .seller-control:focus {
          border-color: #525252;
          box-shadow: 0 0 0 3px rgba(0, 0, 0, .05);
        }

        .seller-products-page textarea.seller-control {
          min-height: 125px;
          resize: vertical;
          line-height: 1.6;
        }

        .seller-products-page .seller-full-width {
          grid-column: 1 / -1;
        }

        .seller-products-page .seller-form-actions {
          grid-column: 1 / -1;
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
          padding-top: 4px;
        }

        .seller-products-page .seller-form-actions button {
          min-height: 43px;
        }

        .seller-products-page .seller-list-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          flex-wrap: wrap;
          margin-bottom: 20px;
        }

        .seller-products-page .seller-list-heading h2 {
          font-size: 20px;
          letter-spacing: -.5px;
          margin: 0;
        }

        .seller-products-page .seller-product-count {
          color: #737373;
          font-size: 12px;
        }

        .seller-products-page .seller-product-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
          gap: 20px;
          align-items: stretch;
        }

        .seller-products-page .seller-product-card {
          display: flex;
          flex-direction: column;
          min-width: 0;
          height: 100%;
          box-sizing: border-box;
          padding: 0;
          overflow: hidden;
          background: #fff;
          border: 1px solid #e5e7eb;
          border-radius: 7px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, .025);
        }

        .seller-products-page .seller-product-image {
          width: 100%;
          height: 245px;
          object-fit: cover;
          display: block;
          background: #f3f4f6;
        }

        .seller-products-page .seller-product-image-placeholder {
          width: 100%;
          height: 245px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #f3f4f6;
          color: #a3a3a3;
          font-size: 12px;
        }

        .seller-products-page .seller-product-info {
          display: flex;
          flex-direction: column;
          flex: 1;
          padding: 18px;
          min-width: 0;
        }

        .seller-products-page .seller-product-category {
          font-size: 10px;
          color: #737373;
          text-transform: uppercase;
          letter-spacing: .8px;
          margin: 0 0 8px;
        }

        .seller-products-page .seller-product-name {
          font-size: 15px;
          line-height: 1.5;
          margin: 0 0 9px;
          overflow-wrap: anywhere;
        }

        .seller-products-page .seller-product-description {
          font-size: 12px;
          line-height: 1.7;
          color: #737373;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
          margin: 0 0 15px;
        }

        .seller-products-page .seller-product-price {
          font-size: 15px;
          font-weight: 700;
          margin: 0 0 7px;
        }

        .seller-products-page .seller-product-stock {
          font-size: 12px;
          color: #737373;
          margin: 0 0 18px;
        }

        .seller-products-page .seller-product-actions {
          display: flex;
          gap: 9px;
          flex-wrap: wrap;
          margin-top: auto;
        }

        .seller-products-page .seller-product-actions button {
          flex: 1;
          min-height: 38px;
          padding: 0 10px;
          font-size: 10px;
        }

        .seller-products-page .seller-empty {
          background: #fff;
          border: 1px solid #e5e7eb;
          border-radius: 7px;
          padding: 35px 22px;
          color: #737373;
          font-size: 13px;
          line-height: 1.7;
        }

        .seller-products-page .seller-message {
          padding: 13px 16px;
          margin: 20px 0;
          border: 1px solid #e5e7eb;
          border-radius: 5px;
          background: #fff;
          color: #404040;
          font-size: 13px;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }

        .seller-products-page .seller-loading {
          padding: 30px 0;
          color: #737373;
          font-size: 13px;
        }

        @media (max-width: 650px) {
          .seller-products-page .seller-products-content {
            padding: 35px 18px 50px;
          }

          .seller-products-page .seller-form {
            grid-template-columns: 1fr;
            padding: 20px;
            gap: 18px;
          }

          .seller-products-page .seller-full-width,
          .seller-products-page .seller-form-heading,
          .seller-products-page .seller-form-actions {
            grid-column: 1;
          }

          .seller-products-page .seller-product-grid {
            grid-template-columns: repeat(auto-fill, minmax(155px, 1fr));
            gap: 12px;
          }

          .seller-products-page .seller-product-image,
          .seller-products-page .seller-product-image-placeholder {
            height: 180px;
          }

          .seller-products-page .seller-product-info {
            padding: 13px;
          }

          .seller-products-page .seller-product-actions {
            flex-direction: column;
          }

          .seller-products-page .seller-product-actions button {
            width: 100%;
          }
        }
      `}</style>

      <header className="nav">
        <button className="wordmark" onClick={onBack}>
          UNBOUND
        </button>

        <button className="text-button" onClick={onBack}>
          ← BACK TO DASHBOARD
        </button>
      </header>

      <section className="dashboard-content seller-products-content">
        <div className="seller-products-heading">
          <p className="eyebrow">UNBOUND SELLER STUDIO</p>
          <h1>Manage Products</h1>
          <p className="muted">
            Create and manage your fashion listings.
          </p>
        </div>

        {message && (
          <p className="seller-message" role="status">
            {message}
          </p>
        )}

        {loading ? (
          <p className="seller-loading">Loading products...</p>
        ) : !isSeller ? (
          <p className="seller-empty">
            This page is available to sellers only.
          </p>
        ) : (
          <>
            <form onSubmit={saveProduct} className="seller-form">
              <div className="seller-form-heading">
                <h2>
                  {editingId ? "Edit Product" : "Add New Product"}
                </h2>
                <p>
                  Enter the details of your fashion listing below.
                </p>
              </div>

              <label className="seller-field">
                Product Name
                <input
                  required
                  className="seller-control"
                  value={form.name}
                  onChange={(e) => change("name", e.target.value)}
                  placeholder="e.g. Classic Denim Jacket"
                />
              </label>

              <label className="seller-field">
                Category
                <select
                  className="seller-control"
                  value={form.category}
                  onChange={(e) => change("category", e.target.value)}
                >
                  <option value="Women">Women</option>
                  <option value="Men">Men</option>
                  <option value="Accessories">Accessories</option>
                  <option value="New Arrivals">New Arrivals</option>
                </select>
              </label>

              <label className="seller-field">
                Price (₱)
                <input
                  required
                  className="seller-control"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => change("price", e.target.value)}
                  placeholder="1299"
                />
              </label>

              <label className="seller-field">
                Stock Quantity
                <input
                  required
                  className="seller-control"
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={(e) => change("stock", e.target.value)}
                  placeholder="15"
                />
              </label>

              <label className="seller-field seller-full-width">
                Product Description
                <textarea
                  className="seller-control"
                  value={form.description}
                  onChange={(e) => change("description", e.target.value)}
                  placeholder="Describe your product, its features, material, and other details..."
                  rows={5}
                />
              </label>

              <label className="seller-field seller-full-width">
                Image URL (Optional)
                <input
                  className="seller-control"
                  type="url"
                  value={form.image_url}
                  onChange={(e) => change("image_url", e.target.value)}
                  placeholder="https://example.com/image.jpg"
                />
              </label>

              <div className="seller-form-actions">
                <button
                  className="btn btn-dark"
                  type="submit"
                  disabled={saving}
                >
                  {saving
                    ? "SAVING..."
                    : editingId
                      ? "SAVE CHANGES"
                      : "ADD PRODUCT"}
                </button>

                {editingId && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={clearForm}
                  >
                    CANCEL EDIT
                  </button>
                )}
              </div>
            </form>

            <div className="seller-list-heading">
              <h2>My Products</h2>
              <span className="seller-product-count">
                {items.length} active {items.length === 1 ? "product" : "products"}
              </span>
            </div>

            {items.length === 0 ? (
              <div className="seller-empty">
                No active products yet. Add your first product above!
              </div>
            ) : (
              <div className="seller-product-grid">
                {items.map((product) => (
                  <article
                    className="seller-product-card"
                    key={product.id}
                  >
                    {product.image_url ? (
                      <img
                        className="seller-product-image"
                        src={product.image_url}
                        alt={product.name}
                      />
                    ) : (
                      <div className="seller-product-image-placeholder">
                        NO PRODUCT IMAGE
                      </div>
                    )}

                    <div className="seller-product-info">
                      <p className="seller-product-category">
                        {product.category}
                      </p>

                      <h3 className="seller-product-name">
                        {product.name}
                      </h3>

                      {product.description && (
                        <p className="seller-product-description">
                          {product.description}
                        </p>
                      )}

                      <p className="seller-product-price">
                        {formatPrice(product.price)}
                      </p>

                      <p className="seller-product-stock">
                        Stock: {product.stock}
                      </p>

                      <div className="seller-product-actions">
                        <button
                          className="btn btn-outline"
                          type="button"
                          onClick={() => editProduct(product)}
                        >
                          EDIT
                        </button>

                        <button
                          className="btn btn-outline"
                          type="button"
                          disabled={archivingId === product.id}
                          onClick={() => deleteProduct(product)}
                        >
                          {archivingId === product.id
                            ? "ARCHIVING..."
                            : "ARCHIVE"}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
