import { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";
import "./Store.css";

const WHATSAPP_NUMBER = "593963223306";
const PAYPAL_ME_URL = "https://www.paypal.com/paypalme/labodyec";

// Fotos editoriales de campaña mientras subes las tuyas en Supabase
const EDITORIAL_FALLBACKS = [
  "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=85",
];

const COLOR_MAP = {
  champagne: "#d9c8b4",
  negro: "#1c1c1a",
  black: "#1c1c1a",
  blanco: "#f7f6f2",
  white: "#f7f6f2",
  crema: "#f2ece1",
  ivory: "#f2ece1",
  marfil: "#f2ece1",
  beige: "#d8c7b0",
  arena: "#cfc0aa",
  camel: "#b68e65",
  cafe: "#4e3629",
  moka: "#5c4033",
  chocolate: "#3b261d",
  vino: "#5c1d28",
  rojo: "#9e2323",
  rosa: "#e6b8c2",
  rosado: "#e6b8c2",
  nude: "#dcbba6",
  celeste: "#9ab6cc",
  azul: "#233d63",
  marino: "#1a2b49",
  verde: "#3c4b33",
  "verde oliva": "#3c4b33",
  oliva: "#3c4b33",
  salvia: "#8a9985",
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
  return "#cbbba6";
}

export default function Store() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeNav, setActiveNav] = useState("COLECCIÓN");
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeCardColor, setActiveCardColor] = useState({});
  const [wishlist, setWishlist] = useState([]);

  // Mobile Hero Featured Selector
  const [featuredSize, setFeaturedSize] = useState("S");

  // Quick View Modal
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [modalColor, setModalColor] = useState("");
  const [modalSize, setModalSize] = useState("");

  // Bag Drawer
  const [bagOpen, setBagOpen] = useState(false);
  const [bag, setBag] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [customerCity, setCustomerCity] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");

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
      const price = Number(row.precio_venta ?? row.precio ?? 28);
      const color = (row.color || "Champagne").trim();
      const talla = (row.talla || "S").trim().toUpperCase();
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

    return Array.from(map.values()).map((p, idx) => ({
      ...p,
      colors: Array.from(p.colors),
      sizes: Array.from(p.sizes),
      displayFallback:
        p.defaultPhoto ||
        EDITORIAL_FALLBACKS[idx % EDITORIAL_FALLBACKS.length],
    }));
  }, [items]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (activeNav === "BEST SELLERS" && p.totalStock <= 0) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchName = p.name.toLowerCase().includes(q);
        const matchColor = p.colors.some((c) => c.toLowerCase().includes(q));
        if (!matchName && !matchColor) return false;
      }
      return true;
    });
  }, [products, activeNav, search]);

  const featuredProduct = products[0] || null;

  function openProductModal(product) {
    const preColor = activeCardColor[product.key] || product.colors[0] || "";
    const inStockVariant = product.variants.find(
      (v) => v.color === preColor && v.stock > 0
    );
    setSelectedProduct(product);
    setModalColor(preColor);
    setModalSize(inStockVariant?.talla || product.sizes[0] || "S");
  }

  function addItemToBag(product, color, talla) {
    const itemKey = `${product.key}-${color}-${talla}`;
    const photo =
      product.photosByColor[color] || product.displayFallback || "";

    setBag((prev) => {
      const exists = prev.find((i) => i.itemKey === itemKey);
      if (exists) {
        return prev.map((i) =>
          i.itemKey === itemKey ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [
        ...prev,
        {
          itemKey,
          name: product.name,
          color,
          talla,
          price: product.price,
          qty: 1,
          photo,
        },
      ];
    });
    setSelectedProduct(null);
    setBagOpen(true);
  }

  function sendSingleOrderWhatsApp(product, color, talla) {
    const msg = [
      `Hola *LaBODY.EC*, me gustaría pedir:`,
      `• *${product.name}*`,
      `• Color: ${color}`,
      `• Talla: ${talla}`,
      `• Precio: $${product.price.toFixed(2)}`,
    ].join("\n");
    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`,
      "_blank"
    );
  }

  function updateQty(itemKey, delta) {
    setBag((prev) =>
      prev
        .map((i) => (i.itemKey === itemKey ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  }

  const totalBagCount = bag.reduce((acc, i) => acc + i.qty, 0);
  const subtotal = bag.reduce((acc, i) => acc + i.price * i.qty, 0);

  async function checkoutBagWhatsApp() {
    if (bag.length === 0) return;
    try {
      await supabase.from("pedidos_web").insert([
        {
          cliente_nombre: customerName || "Cliente Web",
          ciudad: customerCity || "",
          direccion: customerAddress || "",
          items: bag,
          total: subtotal,
          estado: "pendiente",
        },
      ]);
    } catch (_) {}

    const lines = bag.map(
      (i) =>
        `• ${i.qty}x ${i.name} (${i.talla} - ${i.color}) $${(
          i.price * i.qty
        ).toFixed(2)}`
    );
    const msg = [
      `Hola *LaBODY.EC*, quiero confirmar mi bolsa de compras:`,
      ``,
      ...lines,
      ``,
      `*Subtotal:* $${subtotal.toFixed(2)}`,
      customerName ? `*Cliente:* ${customerName}` : "",
      customerCity ? `*Ciudad:* ${customerCity}` : "",
      customerAddress ? `*Dirección:* ${customerAddress}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`,
      "_blank"
    );
  }

  function checkoutPayPal(amount) {
    window.open(`${PAYPAL_ME_URL}/${amount.toFixed(2)}`, "_blank");
  }

  return (
    <div>
      {/* CINTILLO SUPERIOR */}
      <div className="lb-announcement">
        <strong>Envíos a todo el Ecuador</strong> · Compra en línea o vía
        WhatsApp
      </div>

      {/* HEADER */}
      <header className="lb-header">
        <div className="lb-header-inner">
          {/* NAV IZQUIERDA DESKTOP */}
          <nav className="lb-nav-links">
            {["COLECCIÓN", "BEST SELLERS", "BODYS", "NUEVO"].map((tab) => (
              <button
                key={tab}
                className={`lb-nav-btn ${activeNav === tab ? "active" : ""}`}
                onClick={() => setActiveNav(tab)}
              >
                {tab}
              </button>
            ))}
          </nav>

          {/* HAMBURGUESA MÓVIL */}
          <button
            className="lb-mobile-menu-btn"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Menú"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <line x1="3" y1="7" x2="21" y2="7" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="17" x2="21" y2="17" />
            </svg>
          </button>

          {/* LOGO CENTRAL (LaBODY en PC / LB dorado en móvil) */}
          <div
            className="lb-brand"
            onClick={() => {
              setActiveNav("COLECCIÓN");
              setSearch("");
            }}
          >
            <span className="lb-brand-desktop">LaBODY</span>
            <span className="lb-brand-mobile-lb">LB</span>
          </div>

          {/* ICONOS DERECHA (LUPA, BOLSA, CORAZÓN) */}
          <div className="lb-header-icons">
            <button
              className="lb-icon-btn"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Buscar"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <circle cx="11" cy="11" r="7" />
                <line x1="16.65" y1="16.65" x2="21" y2="21" />
              </svg>
            </button>

            <button
              className="lb-icon-btn"
              onClick={() => setBagOpen(true)}
              aria-label="Bolsa"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M6 7h12l1 13H5L6 7z" />
                <path d="M9 7V5a3 3 0 0 1 6 0v2" />
              </svg>
              {totalBagCount > 0 && (
                <span className="lb-icon-badge">{totalBagCount}</span>
              )}
            </button>

            <button
              className="lb-icon-btn lb-heart-desktop"
              onClick={() => setBagOpen(true)}
              aria-label="Favoritos"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M12 20.5s-7-4.5-9-9.2C1.4 7.6 4.2 4.5 7.5 4.5c2 0 3.6 1 4.5 2.4.9-1.4 2.5-2.4 4.5-2.4 3.3 0 6.1 3.1 4.5 6.8-2 4.7-9 9.2-9 9.2z" />
              </svg>
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="lb-search-drawer">
            <div className="lb-search-drawer-inner">
              <input
                type="text"
                placeholder="Buscar modelo o color (ej. Alma, Champagne, Oliva)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                autoFocus
              />
              <button
                className="lb-icon-btn"
                onClick={() => {
                  setSearch("");
                  setSearchOpen(false);
                }}
              >
                ✕
              </button>
            </div>
          </div>
        )}
      </header>

      {/* PORTADA DIVIDIDA DESKTOP (EXACTA AL MOCKUP) */}
      <section className="lb-split-hero">
        <div className="lb-split-hero-inner">
          <div className="lb-hero-copy">
            <h1 className="lb-hero-title">
              LA SILUETA PERFECTA — COLECCIÓN BODYS
            </h1>
            <p className="lb-hero-subtitle">
              Diseño editorial, ajuste impecable y telas premium
            </p>
            <button
              className="lb-btn-whatsapp"
              style={{ maxWidth: 240 }}
              onClick={() =>
                document
                  .getElementById("catalogo")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              Explorar Colección
            </button>
          </div>

          <div className="lb-hero-visual">
            <img
              src={
                featuredProduct?.displayFallback || EDITORIAL_FALLBACKS[0]
              }
              alt="LaBODY Colección"
            />
          </div>
        </div>
      </section>

      {/* VISTA PRINCIPAL MÓVIL (IDÉNTICA AL IPHONE DEL MOCKUP) */}
      {featuredProduct && (
        <section className="lb-mobile-featured-card">
          <img
            src={featuredProduct.displayFallback}
            alt={featuredProduct.name}
            className="lb-mobile-featured-img"
            onClick={() => openProductModal(featuredProduct)}
          />
          <div className="lb-mobile-featured-body">
            <h2 className="lb-mobile-featured-title">{featuredProduct.name}</h2>
            <p className="lb-mobile-featured-colors">
              Color: {featuredProduct.colors.join(" / ")}
            </p>

            <div className="lb-size-row">
              <span style={{ fontSize: 12, fontWeight: 600 }}>Talla:</span>
              {["XS", "S", "M", "L"].map((sz) => (
                <button
                  key={sz}
                  className={`lb-size-chip ${
                    featuredSize === sz ? "selected" : ""
                  }`}
                  onClick={() => setFeaturedSize(sz)}
                >
                  {sz}
                </button>
              ))}
            </div>

            <div className="lb-modal-cta-stack">
              <button
                className="lb-btn-whatsapp"
                onClick={() =>
                  sendSingleOrderWhatsApp(
                    featuredProduct,
                    featuredProduct.colors[0] || "Champagne",
                    featuredSize
                  )
                }
              >
                <span>✆</span> PEDIR POR WHATSAPP
              </button>
              <button
                className="lb-btn-paypal"
                onClick={() => checkoutPayPal(featuredProduct.price)}
              >
                <span>💳</span> PAGAR CON PAYPAL
              </button>
            </div>
          </div>
        </section>
      )}

      {/* CATÁLOGO DE MODELOS */}
      <main id="catalogo" className="lb-catalog-section">
        <div className="lb-catalog-heading">
          <h2 className="lb-section-title">NUESTROS MODELOS</h2>
          <p className="lb-section-sub">
            Disponibilidad en tiempo real · Elige tu talla y color
          </p>
        </div>

        {loading ? (
          <p style={{ textAlign: "center", padding: "40px 0", color: "#888" }}>
            Cargando modelos...
          </p>
        ) : (
          <div className="lb-grid">
            {filteredProducts.map((product) => {
              const currentColor =
                activeCardColor[product.key] || product.colors[0] || "";
              const cardPhoto =
                product.photosByColor[currentColor] || product.displayFallback;

              return (
                <article
                  key={product.key}
                  className="lb-card"
                  onClick={() => openProductModal(product)}
                >
                  <div className="lb-card-media">
                    <img
                      src={cardPhoto}
                      alt={product.name}
                      className="lb-card-img"
                      loading="lazy"
                    />

                    {/* BOTONES SOBRE LA TARJETA IGUAL AL MOCKUP */}
                    <div
                      className="lb-card-overlay-actions"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        className="lb-overlay-btn"
                        onClick={() =>
                          sendSingleOrderWhatsApp(
                            product,
                            currentColor,
                            product.sizes[0] || "S"
                          )
                        }
                      >
                        PEDIR POR WHATSAPP ✆
                      </button>
                      <button
                        className="lb-overlay-btn"
                        onClick={() =>
                          addItemToBag(
                            product,
                            currentColor,
                            product.sizes[0] || "S"
                          )
                        }
                      >
                        PAGO EN LÍNEA / PAYPAL
                      </button>
                    </div>
                  </div>

                  <div className="lb-card-name-line">
                    <strong>{product.name}</strong> — {currentColor}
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

                  <div className="lb-card-price">
                    ${product.price.toFixed(2)}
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

      {/* MODAL DETALLE DE MODELO */}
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
              <img
                src={
                  selectedProduct.photosByColor[modalColor] ||
                  selectedProduct.displayFallback
                }
                alt={selectedProduct.name}
              />
            </div>

            <div className="lb-modal-body">
              <h3 className="lb-modal-title">{selectedProduct.name}</h3>
              <div className="lb-modal-price">
                ${selectedProduct.price.toFixed(2)}
              </div>

              <div className="lb-modal-meta">
                Color: <strong>{modalColor}</strong>
              </div>
              <div className="lb-swatches" style={{ marginBottom: 16 }}>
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

              <div className="lb-size-row">
                <span style={{ fontSize: 12, fontWeight: 600 }}>Talla:</span>
                {selectedProduct.sizes.map((sz) => {
                  const variant = selectedProduct.variants.find(
                    (v) => v.color === modalColor && v.talla === sz
                  );
                  const available = !variant || variant.stock > 0;
                  return (
                    <button
                      key={sz}
                      disabled={!available}
                      className={`lb-size-chip ${
                        modalSize === sz ? "selected" : ""
                      }`}
                      onClick={() => setModalSize(sz)}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>

              <div className="lb-modal-cta-stack">
                <button
                  className="lb-btn-whatsapp"
                  onClick={() =>
                    sendSingleOrderWhatsApp(
                      selectedProduct,
                      modalColor,
                      modalSize
                    )
                  }
                >
                  ✆ PEDIR POR WHATSAPP
                </button>
                <button
                  className="lb-btn-paypal"
                  onClick={() =>
                    addItemToBag(selectedProduct, modalColor, modalSize)
                  }
                >
                  AGREGAR A BOLSA / PAYPAL
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BOLSA DE COMPRAS LATERAL */}
      {bagOpen && (
        <div
          className="lb-drawer-backdrop"
          onClick={() => setBagOpen(false)}
        >
          <aside className="lb-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="lb-drawer-header">
              <span className="lb-drawer-title">BOLSA DE COMPRAS</span>
              <button
                style={{
                  background: "none",
                  border: "none",
                  fontSize: 16,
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
                    fontSize: 12.5,
                    textAlign: "center",
                    marginTop: 40,
                  }}
                >
                  Tu bolsa de compras está vacía.
                </p>
              ) : (
                <>
                  {bag.map((item) => (
                    <div key={item.itemKey} className="lb-bag-item">
                      <img
                        src={item.photo}
                        alt={item.name}
                        className="lb-bag-thumb"
                      />
                      <div className="lb-bag-item-info">
                        <h4>{item.name}</h4>
                        <p>
                          {item.talla} · {item.color}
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
                      <div style={{ fontSize: 12, fontWeight: 600 }}>
                        ${(item.price * item.qty).toFixed(2)}
                      </div>
                    </div>
                  ))}

                  <div className="lb-checkout-inputs">
                    <input
                      className="lb-input"
                      placeholder="Tu nombre"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                    />
                    <input
                      className="lb-input"
                      placeholder="Ciudad de envío"
                      value={customerCity}
                      onChange={(e) => setCustomerCity(e.target.value)}
                    />
                    <input
                      className="lb-input"
                      placeholder="Dirección exacta"
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                    />
                  </div>
                </>
              )}
            </div>

            {bag.length > 0 && (
              <div className="lb-drawer-footer">
                <div className="lb-subtotal-row">
                  <span>Subtotal</span>
                  <span>${subtotal.toFixed(2)}</span>
                </div>
                <button
                  className="lb-btn-whatsapp"
                  onClick={checkoutBagWhatsApp}
                >
                  ✆ Pedir por WhatsApp
                </button>
                <button
                  className="lb-btn-paypal"
                  onClick={() => checkoutPayPal(subtotal)}
                >
                  💳 Pagar con PayPal
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* MENÚ MÓVIL */}
      {mobileMenuOpen && (
        <div
          className="lb-drawer-backdrop"
          style={{ justifyContent: "flex-start" }}
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="lb-mobile-drawer"
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontFamily: "var(--serif)", fontSize: 22 }}>
                LaBODY
              </span>
              <button
                style={{ background: "none", border: "none", fontSize: 18 }}
                onClick={() => setMobileMenuOpen(false)}
              >
                ✕
              </button>
            </div>
            {["COLECCIÓN", "BEST SELLERS", "BODYS", "NUEVO"].map((tab) => (
              <button
                key={tab}
                className="lb-nav-btn"
                style={{ textAlign: "left", fontSize: 13, padding: "8px 0" }}
                onClick={() => {
                  setActiveNav(tab);
                  setMobileMenuOpen(false);
                }}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="lb-footer">
        <div className="lb-footer-brand">LaBODY</div>
        <div className="lb-footer-copy">
          © {new Date().getFullYear()} LaBODY.EC · Envíos a todo el Ecuador
        </div>
      </footer>
    </div>
  );
}
