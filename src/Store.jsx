import { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";
import "./Store.css";

const WHATSAPP_NUMBER = "593963223306";

const COLOR_MAP = {
  negro: "#181818",
  black: "#181818",
  blanco: "#f8f7f4",
  white: "#f8f7f4",
  ivory: "#f4efe6",
  marfil: "#f4efe6",
  crema: "#ede4d3",
  beige: "#d8c7b0",
  arena: "#cfc0aa",
  camel: "#b68e65",
  cafe: "#4e3629",
  moka: "#5c4033",
  chocolate: "#3b261d",
  vino: "#5c1d28",
  burgundy: "#5c1d28",
  rojo: "#9e2323",
  rosa: "#e6b8c2",
  rosado: "#e6b8c2",
  nude: "#dcbba6",
  celeste: "#9ab6cc",
  azul: "#233d63",
  marino: "#1a2b49",
  verde: "#1e3d2f",
  oliva: "#3d4a35",
  salvia: "#8fa18e",
  lila: "#b5a6c9",
  morado: "#593e67",
  gris: "#8e9194",
};

function resolveColorHex(colorName = "") {
  const key = colorName.toLowerCase().trim();
  if (COLOR_MAP[key]) return COLOR_MAP[key];
  for (const [k, hex] of Object.entries(COLOR_MAP)) {
    if (key.includes(k)) return hex;
  }
  return "#c9bfb2";
}

export default function Store() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("ALL");
  const [selectedSizeFilter, setSelectedSizeFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [activeCardColor, setActiveCardColor] = useState({});

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [modalColor, setModalColor] = useState("");
  const [modalSize, setModalSize] = useState("");

  const [bagOpen, setBagOpen] = useState(false);
  const [bag, setBag] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerCity, setCustomerCity] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchCatalog();
  }, []);

  async function fetchCatalog() {
    setLoading(true);
    try {
      let { data, error } = await supabase.from("public_catalog").select("*");
      if (error || !data) {
        const fallback = await supabase.from("productos").select("*");
        data = fallback.data || [];
      }
      setItems(data);
    } catch (err) {
      console.error("Error cargando catálogo:", err);
    } finally {
      setLoading(false);
    }
  }

  const products = useMemo(() => {
    const map = new Map();
    items.forEach((row) => {
      const rawName = (row.modelo || row.nombre || "BODY").trim();
      const key = rawName.toUpperCase();
      const stock = Number(row.stock ?? row.cantidad ?? 0);
      const price = Number(row.precio_venta ?? row.precio ?? 20);
      const color = (row.color || "Único").trim();
      const talla = (row.talla || "Única").trim().toUpperCase();
      const foto = row.foto_url || row.imagen_url || row.image_url || "";

      if (!map.has(key)) {
        map.set(key, {
          key,
          name: rawName,
          price,
          totalStock: 0,
          variants: [],
          colors: new Set(),
          sizes: new Set(),
          photosByColor: {},
          defaultPhoto: foto,
        });
      }

      const prod = map.get(key);
      prod.totalStock += stock;
      prod.colors.add(color);
      prod.sizes.add(talla);
      if (foto) {
        prod.photosByColor[color] = foto;
        if (!prod.defaultPhoto) prod.defaultPhoto = foto;
      }
      prod.variants.push({
        id: row.id,
        color,
        talla,
        stock,
        price,
        foto,
      });
    });

    return Array.from(map.values()).map((p) => ({
      ...p,
      colors: Array.from(p.colors),
      sizes: Array.from(p.sizes),
    }));
  }, [items]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (activeTab === "AVAILABLE" && p.totalStock <= 0) return false;
      if (selectedSizeFilter !== "ALL") {
        const hasSizeInStock = p.variants.some(
          (v) => v.talla === selectedSizeFilter && v.stock > 0
        );
        if (!hasSizeInStock) return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchName = p.name.toLowerCase().includes(q);
        const matchColor = p.colors.some((c) => c.toLowerCase().includes(q));
        if (!matchName && !matchColor) return false;
      }
      return true;
    });
  }, [products, activeTab, selectedSizeFilter, search]);

  function openProductModal(product) {
    const preColor = activeCardColor[product.key] || product.colors[0] || "";
    const availableSizesForColor = product.variants.filter(
      (v) => v.color === preColor && v.stock > 0
    );
    const preSize =
      availableSizesForColor[0]?.talla || product.sizes[0] || "";

    setSelectedProduct(product);
    setModalColor(preColor);
    setModalSize(preSize);
  }

  function addToBag(product, color, talla) {
    const variant =
      product.variants.find((v) => v.color === color && v.talla === talla) ||
      product.variants[0];
    if (!variant) return;

    const itemKey = `${product.key}-${color}-${talla}`;
    setBag((prev) => {
      const existing = prev.find((i) => i.itemKey === itemKey);
      if (existing) {
        return prev.map((i) =>
          i.itemKey === itemKey ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [
        ...prev,
        {
          itemKey,
          variantId: variant.id,
          name: product.name,
          color,
          talla,
          price: variant.price || product.price,
          qty: 1,
        },
      ];
    });
    setSelectedProduct(null);
    setBagOpen(true);
  }

  function updateQty(itemKey, delta) {
    setBag((prev) =>
      prev
        .map((item) =>
          item.itemKey === itemKey ? { ...item, qty: item.qty + delta } : item
        )
        .filter((item) => item.qty > 0)
    );
  }

  const totalBagCount = bag.reduce((acc, i) => acc + i.qty, 0);
  const totalBagAmount = bag.reduce((acc, i) => acc + i.price * i.qty, 0);

  async function handleWhatsAppCheckout(e) {
    e.preventDefault();
    if (bag.length === 0) return;
    setSubmitting(true);

    try {
      await supabase.from("pedidos_web").insert([
        {
          cliente_nombre: customerName || "Cliente Web",
          cliente_telefono: customerPhone || "",
          ciudad: customerCity || "",
          direccion: customerAddress || "",
          items: bag,
          total: totalBagAmount,
          estado: "pendiente",
        },
      ]);
    } catch (_) {}

    const lines = bag.map(
      (i) =>
        `• ${i.qty}x ${i.name} (${i.color} / Talla ${i.talla}) - $${(
          i.price * i.qty
        ).toFixed(2)}`
    );

    const msg = [
      `Hola *LaBODY.EC*, quiero realizar este pedido:`,
      ``,
      ...lines,
      ``,
      `*Total:* $${totalBagAmount.toFixed(2)}`,
      customerName ? `*Nombre:* ${customerName}` : "",
      customerCity ? `*Ciudad:* ${customerCity}` : "",
      customerAddress ? `*Dirección:* ${customerAddress}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    setSubmitting(false);
    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`,
      "_blank"
    );
  }

  return (
    <div>
      <div className="lb-announcement">
        Envíos a todo Ecuador · Compra en línea o WhatsApp
      </div>

      <header className="lb-header">
        <div className="lb-header-inner">
          <nav className="lb-nav-links">
            <button
              className={`lb-nav-btn ${activeTab === "ALL" ? "active" : ""}`}
              onClick={() => setActiveTab("ALL")}
            >
              Colección
            </button>
            <button
              className={`lb-nav-btn ${
                activeTab === "AVAILABLE" ? "active" : ""
              }`}
              onClick={() => setActiveTab("AVAILABLE")}
            >
              Disponibles
            </button>
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noreferrer"
              className="lb-nav-btn"
            >
              Asesoría
            </a>
          </nav>

          <div className="lb-header-left-spacer" />

          <div
            className="lb-brand"
            onClick={() => {
              setActiveTab("ALL");
              setSelectedSizeFilter("ALL");
              setSearch("");
            }}
          >
            <span className="lb-brand-monogram">LB</span>
            <span className="lb-brand-name">LaBODY</span>
          </div>

          <div className="lb-header-actions">
            <div className="lb-search-box">
              <input
                type="text"
                className="lb-search-input"
                placeholder="Buscar modelo..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <button className="lb-bag-btn" onClick={() => setBagOpen(true)}>
              <span>Bolsa</span>
              <span>({totalBagCount})</span>
            </button>
          </div>
        </div>

        {/* BARRA SECUNDARIA SOLO EN CELULAR */}
        <div className="lb-mobile-subnav">
          <div className="lb-mobile-tabs">
            <button
              className={`lb-nav-btn ${activeTab === "ALL" ? "active" : ""}`}
              onClick={() => setActiveTab("ALL")}
            >
              Colección
            </button>
            <button
              className={`lb-nav-btn ${
                activeTab === "AVAILABLE" ? "active" : ""
              }`}
              onClick={() => setActiveTab("AVAILABLE")}
            >
              Disponibles
            </button>
          </div>
          <input
            type="text"
            className="lb-mobile-search"
            placeholder="Buscar modelo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </header>

      <section className="lb-hero">
        <div className="lb-hero-inner">
          <span className="lb-hero-eyebrow">Colección Essentials · Ecuador</span>
          <h1 className="lb-hero-title">
            La silueta perfecta, <em>diseñada para ti</em>
          </h1>
          <p className="lb-hero-sub">
            Cortes limpios y telas suaves de doble forro que estilizan sin
            marcar. Elige tu modelo y pídelo en segundos.
          </p>
          <div className="lb-hero-cta-group">
            <button
              className="lb-btn-primary"
              onClick={() =>
                document
                  .getElementById("catalogo")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              Ver Catálogo
            </button>
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noreferrer"
              className="lb-btn-outline"
            >
              WhatsApp Directo
            </a>
          </div>
        </div>
      </section>

      <div className="lb-trust-strip">
        <div className="lb-trust-inner">
          <span>✦ Tejido suave de alta elasticidad</span>
          <span>✦ Stock en tiempo real</span>
          <span>✦ Envíos 24–48h a todo el país</span>
        </div>
      </div>

      <main id="catalogo" className="lb-catalog-section">
        <div className="lb-catalog-header">
          <div>
            <h2 className="lb-section-title">Nuestros Modelos</h2>
            <p className="lb-section-meta">
              {filteredProducts.length} diseños disponibles
            </p>
          </div>

          <div className="lb-filters">
            <span className="lb-filter-label">Talla:</span>
            {["ALL", "XS", "S", "M", "L", "XL"].map((size) => (
              <button
                key={size}
                className={`lb-pill ${
                  selectedSizeFilter === size ? "active" : ""
                }`}
                onClick={() => setSelectedSizeFilter(size)}
              >
                {size === "ALL" ? "Todas" : size}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p style={{ textAlign: "center", padding: "40px 0", color: "#888" }}>
            Cargando colección...
          </p>
        ) : (
          <div className="lb-grid">
            {filteredProducts.map((product) => {
              const currentColor =
                activeCardColor[product.key] || product.colors[0] || "";
              const displayPhoto =
                product.photosByColor[currentColor] || product.defaultPhoto;
              const shortTitle = product.name
                .replace(/^body\s+/i, "")
                .toUpperCase();

              return (
                <article
                  key={product.key}
                  className="lb-card"
                  onClick={() => openProductModal(product)}
                >
                  <div className="lb-card-media">
                    {product.totalStock <= 0 ? (
                      <span className="lb-badge soldout">Agotado</span>
                    ) : (
                      <span className="lb-badge">Disponible</span>
                    )}

                    {displayPhoto ? (
                      <img
                        src={displayPhoto}
                        alt={product.name}
                        className="lb-card-img"
                        loading="lazy"
                      />
                    ) : (
                      <div className="lb-editorial-placeholder">
                        <div className="lb-ph-top">
                          <span>LaBODY</span>
                          <span>ESSENTIALS</span>
                        </div>
                        <div className="lb-ph-center">
                          <div className="lb-ph-watermark">{shortTitle}</div>
                          <div className="lb-ph-caption">
                            {currentColor || "Colección"}
                          </div>
                        </div>
                        <div className="lb-ph-bottom">ECUADOR</div>
                      </div>
                    )}

                    {product.totalStock > 0 && (
                      <button
                        className="lb-quick-add"
                        onClick={(e) => {
                          e.stopPropagation();
                          openProductModal(product);
                        }}
                      >
                        Elegir Talla
                      </button>
                    )}
                  </div>

                  <div className="lb-card-row">
                    <h3 className="lb-card-title">{product.name}</h3>
                    <span className="lb-card-price">
                      ${product.price.toFixed(2)}
                    </span>
                  </div>

                  <div
                    className="lb-swatches"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {product.colors.map((c) => (
                      <button
                        key={c}
                        title={c}
                        className={`lb-swatch ${
                          currentColor === c ? "active" : ""
                        }`}
                        style={{ backgroundColor: resolveColorHex(c) }}
                        onClick={() =>
                          setActiveCardColor((prev) => ({
                            ...prev,
                            [product.key]: c,
                          }))
                        }
                      />
                    ))}
                  </div>

                  <div className="lb-card-sizes">
                    Tallas: {product.sizes.join(" · ")}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {selectedProduct && (
        <div
          className="lb-backdrop"
          onClick={() => setSelectedProduct(null)}
        >
          <div className="lb-modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="lb-modal-close"
              onClick={() => setSelectedProduct(null)}
            >
              ✕
            </button>

            <div className="lb-modal-media">
              {selectedProduct.photosByColor[modalColor] ||
              selectedProduct.defaultPhoto ? (
                <img
                  src={
                    selectedProduct.photosByColor[modalColor] ||
                    selectedProduct.defaultPhoto
                  }
                  alt={selectedProduct.name}
                />
              ) : (
                <div className="lb-editorial-placeholder">
                  <div className="lb-ph-top">
                    <span>LaBODY</span>
                    <span>ESSENTIALS</span>
                  </div>
                  <div className="lb-ph-center">
                    <div className="lb-ph-watermark">
                      {selectedProduct.name
                        .replace(/^body\s+/i, "")
                        .toUpperCase()}
                    </div>
                    <div className="lb-ph-caption">{modalColor}</div>
                  </div>
                  <div className="lb-ph-bottom">ECUADOR</div>
                </div>
              )}
            </div>

            <div className="lb-modal-body">
              <span className="lb-modal-tag">Colección LaBODY · Ecuador</span>
              <h3 className="lb-modal-title">{selectedProduct.name}</h3>
              <div className="lb-modal-price">
                ${selectedProduct.price.toFixed(2)}
              </div>
              <p className="lb-modal-desc">
                Confeccionado en tejido suave de alta recuperación que se adapta
                con naturalidad a tu silueta.
              </p>

              <div className="lb-option-group">
                <span className="lb-option-label">
                  Color: <strong>{modalColor}</strong>
                </span>
                <div className="lb-swatches">
                  {selectedProduct.colors.map((c) => (
                    <button
                      key={c}
                      title={c}
                      className={`lb-swatch ${
                        modalColor === c ? "active" : ""
                      }`}
                      style={{
                        width: 22,
                        height: 22,
                        backgroundColor: resolveColorHex(c),
                      }}
                      onClick={() => setModalColor(c)}
                    />
                  ))}
                </div>
              </div>

              <div className="lb-option-group">
                <span className="lb-option-label">Talla:</span>
                <div className="lb-size-grid">
                  {selectedProduct.sizes.map((size) => {
                    const variant = selectedProduct.variants.find(
                      (v) => v.color === modalColor && v.talla === size
                    );
                    const hasStock = variant && variant.stock > 0;
                    return (
                      <button
                        key={size}
                        disabled={!hasStock}
                        className={`lb-size-btn ${
                          modalSize === size ? "selected" : ""
                        }`}
                        onClick={() => setModalSize(size)}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                className="lb-btn-primary"
                style={{ width: "100%", marginTop: 8 }}
                disabled={!modalSize}
                onClick={() =>
                  addToBag(selectedProduct, modalColor, modalSize)
                }
              >
                Agregar a la Bolsa
              </button>
            </div>
          </div>
        </div>
      )}

      {bagOpen && (
        <div
          className="lb-drawer-backdrop"
          onClick={() => setBagOpen(false)}
        >
          <aside className="lb-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="lb-drawer-header">
              <h3 className="lb-drawer-title">Tu Bolsa ({totalBagCount})</h3>
              <button
                style={{
                  background: "none",
                  border: "none",
                  fontSize: 18,
                  cursor: "pointer",
                }}
                onClick={() => setBagOpen(false)}
              >
                ✕
              </button>
            </div>

            <div className="lb-drawer-body">
              {bag.length === 0 ? (
                <p
                  style={{
                    color: "#888",
                    fontSize: 13,
                    textAlign: "center",
                    marginTop: 40,
                  }}
                >
                  Tu bolsa está vacía. Explora la colección para añadir tus
                  favoritos.
                </p>
              ) : (
                <>
                  {bag.map((item) => (
                    <div key={item.itemKey} className="lb-bag-item">
                      <div className="lb-bag-item-info">
                        <h4>{item.name}</h4>
                        <p>
                          Color: {item.color} · Talla: {item.talla}
                        </p>
                        <div className="lb-qty-controls">
                          <button
                            className="lb-qty-btn"
                            onClick={() => updateQty(item.itemKey, -1)}
                          >
                            -
                          </button>
                          <span style={{ fontSize: 12 }}>{item.qty}</span>
                          <button
                            className="lb-qty-btn"
                            onClick={() => updateQty(item.itemKey, 1)}
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>
                        ${(item.price * item.qty).toFixed(2)}
                      </div>
                    </div>
                  ))}

                  <form
                    id="checkout-form"
                    className="lb-checkout-form"
                    onSubmit={handleWhatsAppCheckout}
                  >
                    <span
                      style={{
                        fontSize: 11,
                        letterSpacing: "0.14em",
                        textTransform: "uppercase",
                        color: "#5c635e",
                        marginTop: 8,
                      }}
                    >
                      Datos para tu envío
                    </span>
                    <input
                      className="lb-input"
                      placeholder="Tu nombre completo"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      required
                    />
                    <input
                      className="lb-input"
                      placeholder="Celular / WhatsApp"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      required
                    />
                    <input
                      className="lb-input"
                      placeholder="Ciudad (ej. Guayaquil, Quito...)"
                      value={customerCity}
                      onChange={(e) => setCustomerCity(e.target.value)}
                      required
                    />
                    <input
                      className="lb-input"
                      placeholder="Dirección de entrega"
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                    />
                  </form>
                </>
              )}
            </div>

            {bag.length > 0 && (
              <div className="lb-drawer-footer">
                <div className="lb-total-row">
                  <span>Total estimado</span>
                  <span>${totalBagAmount.toFixed(2)}</span>
                </div>
                <button
                  type="submit"
                  form="checkout-form"
                  className="lb-btn-primary"
                  style={{ width: "100%" }}
                  disabled={submitting}
                >
                  {submitting
                    ? "Procesando..."
                    : "Confirmar Pedido por WhatsApp"}
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      <footer className="lb-footer">
        <div className="lb-footer-brand">LaBODY</div>
        <p className="lb-footer-text">
          Esenciales femeninos diseñados para realzar tu silueta · Ecuador
        </p>
        <div className="lb-footer-copy">
          © {new Date().getFullYear()} LaBODY.EC — Todos los derechos reservados
        </div>
      </footer>
    </div>
  );
}
