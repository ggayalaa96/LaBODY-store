import { useState, useEffect, useMemo, useRef } from "react";
import "./Store.css";
import { supabase } from "./supabase";

const STORE_WHATSAPP_NUMBER = "593963223306";
// Cuando tengas tu Client ID de PayPal Developer, pégalo aquí (o en VITE_PAYPAL_CLIENT_ID):
const PAYPAL_CLIENT_ID =
  import.meta?.env?.VITE_PAYPAL_CLIENT_ID || "sb";

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "UNICA", "ÚNICA"];

const MODEL_ORDER = [
  "ALMA",
  "SARA",
  "IVO",
  "DUA",
  "MIA",
  "LUCI",
  "ZOE",
  "LOLA",
  "MONI",
];

const COLOR_HEX_MAP = {
  champagne: "#e5d3b3",
  champan: "#e5d3b3",
  champán: "#e5d3b3",
  "verde oliva": "#556b2f",
  oliva: "#556b2f",
  salvia: "#8f9e85",
  verde: "#2e5a36",
  crema: "#f5efe2",
  marfil: "#f8f4ea",
  beige: "#dfd1bc",
  blanco: "#ffffff",
  negro: "#181818",
  cafe: "#5c4033",
  café: "#5c4033",
  "cafe oscuro": "#3d281e",
  "café oscuro": "#3d281e",
  rosado: "#e7b8c0",
  rojo: "#9e2a2b",
  azul: "#2b4c7e",
  celeste: "#a6c5d8",
  morado: "#6d4c7d",
  gris: "#9ea3a8",
  dorado: "#c6a046",
};

function getColorHex(colorName) {
  const key = String(colorName || "")
    .trim()
    .toLowerCase();
  return COLOR_HEX_MAP[key] || "#d6cbb8";
}

function resolveModelName(item) {
  const rawModel = String(item.model || "").trim().toUpperCase();
  const rawName = String(item.name || "").trim().toUpperCase();
  const genericWords = new Set(["BODY", "BODYS", "BLUSA", "BLUSAS", "ROPA", "PRENDA"]);

  if (rawModel && !genericWords.has(rawModel)) return rawModel;
  if (rawName && !genericWords.has(rawName)) return rawName;
  return rawModel || rawName || "MODELO";
}

function getSizeIndex(size) {
  const s = String(size || "").trim().toUpperCase();
  const idx = SIZE_ORDER.indexOf(s);
  return idx === -1 ? 99 : idx;
}

function MonogramLB({ size = 34 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
    >
      <text
        x="15"
        y="74"
        fill="#d4af37"
        fontFamily="Cormorant Garamond, Georgia, serif"
        fontSize="72"
        fontWeight="600"
      >
        L
      </text>
      <text
        x="43"
        y="74"
        fill="#d4af37"
        fontFamily="Cormorant Garamond, Georgia, serif"
        fontSize="72"
        fontWeight="600"
      >
        B
      </text>
    </svg>
  );
}

function PayPalButtonBox({ total, disabled, onSuccess, onError }) {
  const containerRef = useRef(null);
  const [sdkReady, setSdkReady] = useState(false);
  const [sdkFailed, setSdkFailed] = useState(false);

  useEffect(() => {
    if (!PAYPAL_CLIENT_ID || PAYPAL_CLIENT_ID === "sb") {
      setSdkFailed(true);
      return;
    }

    if (window.paypal) {
      setSdkReady(true);
      return;
    }

    const scriptId = "labody-paypal-sdk";
    let script = document.getElementById(scriptId);

    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(
        PAYPAL_CLIENT_ID
      )}&currency=USD&intent=capture`;
      script.async = true;
      script.onload = () => setSdkReady(true);
      script.onerror = () => setSdkFailed(true);
      document.body.appendChild(script);
    } else {
      script.addEventListener("load", () => setSdkReady(true));
      script.addEventListener("error", () => setSdkFailed(true));
    }
  }, []);

  useEffect(() => {
    if (!sdkReady || !window.paypal || !containerRef.current || disabled) return;

    containerRef.current.innerHTML = "";
    try {
      window.paypal
        .Buttons({
          style: {
            layout: "horizontal",
            color: "gold",
            shape: "rect",
            label: "paypal",
            height: 44,
            tagline: false,
          },
          createOrder: (_data, actions) => {
            return actions.order.create({
              purchase_units: [
                {
                  description: "Compra en LaBODY.EC",
                  amount: {
                    currency_code: "USD",
                    value: Number(total || 0).toFixed(2),
                  },
                },
              ],
            });
          },
          onApprove: async (_data, actions) => {
            const details = await actions.order.capture();
            if (onSuccess) onSuccess(details);
          },
          onError: (err) => {
            console.error("Error PayPal:", err);
            if (onError) onError(err);
          },
        })
        .render(containerRef.current);
    } catch (err) {
      console.error("Error renderizando PayPal:", err);
      setSdkFailed(true);
    }
  }, [sdkReady, total, disabled, onSuccess, onError]);

  if (sdkFailed) {
    return (
      <div
        style={{
          fontSize: "11px",
          color: "#667067",
          textAlign: "center",
          padding: "8px 10px",
          background: "#ffffff",
          border: "1px dashed #d7c4a3",
        }}
      >
        💳 Pago con tarjeta / PayPal listo para activar con tu{" "}
        <strong>Client ID de PayPal</strong>.
      </div>
    );
  }

  return <div ref={containerRef} style={{ minHeight: "44px" }} />;
}

export default function Store({ onOpenAdmin }) {
  const [variants, setVariants] = useState([]);
  const [loading, setLoading] = useState(true);

  const [activeFilter, setActiveFilter] = useState("TODOS");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // Modal de producto
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedSize, setSelectedSize] = useState("");

  // Bolsa de compras (Carrito)
  const [bagOpen, setBagOpen] = useState(false);
  const [bag, setBag] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerCity, setCustomerCity] = useState("");
  const [checkoutNotice, setCheckoutNotice] = useState("");
  const [submittingOrder, setSubmittingOrder] = useState(false);

  useEffect(() => {
    let alive = true;

    async function loadPublicCatalog() {
      setLoading(true);
      try {
        // 1. Intentar leer desde la vista segura `public_catalog` (sin costos ni stock numérico)
        const { data: viewData, error: viewErr } = await supabase
          .from("public_catalog")
          .select("id, name, model, category, size, color, price, image_url, in_stock");

        if (!viewErr && Array.isArray(viewData)) {
          if (alive) {
            setVariants(
              viewData.map((row) => ({
                id: row.id,
                model: resolveModelName(row),
                garment: row.name || "Body",
                category: row.category || "Ropa",
                size: String(row.size || "M").trim().toUpperCase(),
                color: String(row.color || "Único").trim(),
                price: Number(row.price) || 0,
                imageUrl: row.image_url || "",
                inStock: Boolean(row.in_stock),
              }))
            );
          }
          return;
        }

        // 2. Respaldo si aún no crean la vista SQL: pedir ÚNICAMENTE columnas públicas (jamás `cost`)
        const { data: prodData, error: prodErr } = await supabase
          .from("products")
          .select("id, name, model, category, size, color, price, image_url, stock");

        if (prodErr) throw prodErr;

        if (alive) {
          setVariants(
            (prodData || []).map((row) => ({
              id: row.id,
              model: resolveModelName(row),
              garment: row.name || "Body",
              category: row.category || "Ropa",
              size: String(row.size || "M").trim().toUpperCase(),
              color: String(row.color || "Único").trim(),
              price: Number(row.price) || 0,
              imageUrl: row.image_url || "",
              inStock: (Number(row.stock) || 0) > 0,
            }))
          );
        }
      } catch (err) {
        console.error("Error cargando catálogo público:", err);
      } finally {
        if (alive) setLoading(false);
      }
    }

    loadPublicCatalog();
    return () => {
      alive = false;
    };
  }, []);

  // Agrupar variantes por Modelo para vista editorial limpia tipo Zara
  const modelGroups = useMemo(() => {
    const map = new Map();

    variants.forEach((v) => {
      const key = v.model;
      if (!map.has(key)) {
        map.set(key, {
          model: key,
          garment: v.garment,
          category: v.category,
          price: v.price,
          imageUrl: v.imageUrl,
          variants: [],
          colors: [],
          sizes: [],
          hasAnyStock: false,
        });
      }

      const group = map.get(key);
      group.variants.push(v);
      if (!group.imageUrl && v.imageUrl) {
        group.imageUrl = v.imageUrl;
      }
      if (v.inStock) {
        group.hasAnyStock = true;
      }

      if (
        v.color &&
        !group.colors.some((c) => c.toLowerCase() === v.color.toLowerCase())
      ) {
        group.colors.push(v.color);
      }

      if (v.size && !group.sizes.includes(v.size)) {
        group.sizes.push(v.size);
      }
    });

    const list = Array.from(map.values()).map((g) => ({
      ...g,
      sizes: [...g.sizes].sort((a, b) => getSizeIndex(a) - getSizeIndex(b)),
    }));

    return list.sort((a, b) => {
      const idxA = MODEL_ORDER.indexOf(a.model);
      const idxB = MODEL_ORDER.indexOf(b.model);
      const rankA = idxA === -1 ? 99 : idxA;
      const rankB = idxB === -1 ? 99 : idxB;
      if (rankA !== rankB) return rankA - rankB;
      return a.model.localeCompare(b.model, "es");
    });
  }, [variants]);

  const filteredGroups = useMemo(() => {
    return modelGroups.filter((g) => {
      if (activeFilter === "DISPONIBLES" && !g.hasAnyStock) return false;
      if (activeFilter === "BEST SELLERS") {
        const topSet = new Set(["ALMA", "SARA", "IVO", "DUA"]);
        if (!topSet.has(g.model)) return false;
      }
      const term = searchTerm.trim().toLowerCase();
      if (!term) return true;
      const haystack = [g.model, g.garment, ...g.colors, ...g.sizes]
        .join(" ")
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [modelGroups, activeFilter, searchTerm]);

  function openProductModal(group, preferredColor = "") {
    const initialColor = preferredColor || group.colors[0] || "";
    const matchingByColor = group.variants.filter(
      (v) => v.color.toLowerCase() === initialColor.toLowerCase()
    );
    const firstAvailable =
      matchingByColor.find((v) => v.inStock) ||
      matchingByColor[0] ||
      group.variants[0];

    setSelectedGroup(group);
    setSelectedColor(initialColor);
    setSelectedSize(firstAvailable ? firstAvailable.size : group.sizes[0] || "");
  }

  const activeModalVariant = useMemo(() => {
    if (!selectedGroup) return null;
    return (
      selectedGroup.variants.find(
        (v) =>
          v.color.toLowerCase() === selectedColor.toLowerCase() &&
          v.size === selectedSize
      ) ||
      selectedGroup.variants.find(
        (v) => v.color.toLowerCase() === selectedColor.toLowerCase()
      ) ||
      selectedGroup.variants[0] ||
      null
    );
  }, [selectedGroup, selectedColor, selectedSize]);

  function handleAddToBag() {
    if (!selectedGroup || !activeModalVariant || !activeModalVariant.inStock) {
      return;
    }

    setBag((prev) => {
      const existingIdx = prev.findIndex(
        (it) => String(it.variantId) === String(activeModalVariant.id)
      );
      if (existingIdx !== -1) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: updated[existingIdx].quantity + 1,
        };
        return updated;
      }
      return [
        ...prev,
        {
          variantId: activeModalVariant.id,
          model: selectedGroup.model,
          size: activeModalVariant.size,
          color: activeModalVariant.color,
          price: activeModalVariant.price,
          imageUrl: activeModalVariant.imageUrl || selectedGroup.imageUrl,
          quantity: 1,
        },
      ];
    });

    setSelectedGroup(null);
    setCheckoutNotice("");
    setBagOpen(true);
  }

  function updateBagQty(variantId, delta) {
    setBag((prev) =>
      prev
        .map((it) =>
          String(it.variantId) === String(variantId)
            ? { ...it, quantity: Math.max(0, it.quantity + delta) }
            : it
        )
        .filter((it) => it.quantity > 0)
    );
  }

  const bagTotalUnits = bag.reduce((sum, it) => sum + it.quantity, 0);
  const bagSubtotal = bag.reduce(
    (sum, it) => sum + it.price * it.quantity,
    0
  );

  async function saveWebOrderInSupabase(paymentMethodLabel, noteExtra = "") {
    if (bag.length === 0) return;
    const summaryText = bag
      .map((it) => `${it.model} (${it.size} · ${it.color}) x${it.quantity}`)
      .join(", ");

    const payload = {
      product_id: bag[0]?.variantId || null,
      customer_name: customerName.trim() || "Clienta Web",
      customer_phone: customerPhone.trim() || null,
      customer_city: customerCity.trim() || null,
      product_name: summaryText,
      quantity: bagTotalUnits,
      total: Number(bagSubtotal.toFixed(2)),
      status:
        paymentMethodLabel === "PayPal"
          ? "Pagado / Por preparar"
          : "Apartado / Por pagar",
      delivery_type: "Envío / Courier",
      notes: [`Web (${paymentMethodLabel})`, noteExtra]
        .filter(Boolean)
        .join(" · "),
    };

    try {
      await supabase.from("orders").insert([payload]);
    } catch (err) {
      console.warn("No se pudo registrar orden automática:", err);
    }
  }

  async function handleOrderWhatsApp() {
    if (bag.length === 0 || submittingOrder) return;
    setSubmittingOrder(true);

    try {
      await saveWebOrderInSupabase("WhatsApp");

      const lines = bag.map(
        (it) =>
          `• *${it.model}* — Talla ${it.size} · Color ${it.color} (x${it.quantity}): $${(
            it.price * it.quantity
          ).toFixed(2)}`
      );

      const clientLines = [
        customerName.trim() ? `Nombre: ${customerName.trim()}` : "",
        customerPhone.trim() ? `Celular: ${customerPhone.trim()}` : "",
        customerCity.trim() ? `Ciudad: ${customerCity.trim()}` : "",
      ].filter(Boolean);

      const message = [
        "Hola *LaBODY.EC* ✨ Quisiera realizar el siguiente pedido:",
        "",
        ...lines,
        "",
        `*Total estimado: $${bagSubtotal.toFixed(2)}*`,
        ...(clientLines.length > 0 ? ["", ...clientLines] : []),
        "",
        "Quedo atenta para coordinar el envío y pago. 💚",
      ].join("\n");

      const waUrl = `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(
        message
      )}`;
      window.open(waUrl, "_blank", "noopener,noreferrer");
      setCheckoutNotice(
        "¡Listo! Se abrió WhatsApp con tu pedido armado para coordinar el envío."
      );
    } finally {
      setSubmittingOrder(false);
    }
  }

  async function handlePayPalSuccess(details) {
    const payerName =
      details?.payer?.name?.given_name || customerName.trim() || "Clienta PayPal";
    const orderCode = details?.id || "";
    await saveWebOrderInSupabase("PayPal", orderCode ? `ID: ${orderCode}` : "");
    setBag([]);
    setCheckoutNotice(
      `¡Gracias ${payerName}! Tu pago en línea fue confirmado. Te contactaremos pronto para el envío.`
    );
  }

  return (
    <div className="lb-store">
      {/* Barra superior */}
      <div className="lb-announcement">
        Envíos a todo el Ecuador · <span>Compra en línea o vía WhatsApp</span>
      </div>

      {/* Header minimalista */}
      <header className="lb-header">
        <div className="lb-header-inner">
          <nav className="lb-nav-links" aria-label="Categorías">
            {[
              ["TODOS", "Colección"],
              ["BEST SELLERS", "Best Sellers"],
              ["DISPONIBLES", "Disponibles"],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`lb-nav-btn ${activeFilter === val ? "active" : ""}`}
                onClick={() => setActiveFilter(val)}
              >
                {label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            className="lb-brand-logo"
            onClick={() => {
              setActiveFilter("TODOS");
              setSearchTerm("");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            <div className="lb-monogram-badge">
              <MonogramLB size={24} />
            </div>
            <span className="lb-wordmark">LaBODY</span>
          </button>

          <div className="lb-header-actions">
            <button
              type="button"
              className="lb-icon-btn"
              aria-label="Buscar modelo"
              onClick={() => setSearchOpen((prev) => !prev)}
            >
              🔍
            </button>

            <button
              type="button"
              className="lb-icon-btn"
              aria-label="Abrir bolsa de compras"
              onClick={() => setBagOpen(true)}
            >
              <span>BOLSA</span>
              <span className="lb-bag-count">{bagTotalUnits}</span>
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="lb-search-bar">
            <div className="lb-search-input-wrap">
              <input
                type="text"
                className="lb-search-input"
                autoFocus
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar modelo (Alma, Sara, Ivo, Dua), color o talla..."
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#667067",
                  }}
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Editorial */}
      <section className="lb-hero">
        <div className="lb-hero-inner">
          <div>
            <span className="lb-hero-kicker">COLECCIÓN BODYS · ECUADOR</span>
            <h1 className="lb-hero-title">
              LA SILUETA PERFECTA, DISEÑADA PARA TI
            </h1>
            <p className="lb-hero-sub">
              Cortes limpios, telas suaves de ajuste impecable y tonos
              atemporales. Explora cada modelo, elige tu talla y pídelo en un
              toque.
            </p>
            <button
              type="button"
              className="lb-hero-cta"
              onClick={() => {
                document
                  .getElementById("lb-catalogo")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              Explorar colección
            </button>
          </div>

          <div className="lb-hero-emblem-card">
            <MonogramLB size={86} />
            <span>LaBODY · ESSENTIALS</span>
          </div>
        </div>
      </section>

      {/* Catálogo por Modelo */}
      <section id="lb-catalogo" className="lb-catalog-section">
        <div className="lb-section-head">
          <h2>Nuestros Modelos</h2>
          <p>Disponibilidad actualizada en tiempo real</p>
        </div>

        {loading ? (
          <div
            style={{
              textAlign: "center",
              padding: "48px 16px",
              color: "#667067",
              fontSize: "13px",
              letterSpacing: "0.1em",
            }}
          >
            CARGANDO COLECCIÓN...
          </div>
        ) : filteredGroups.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "48px 16px",
              color: "#667067",
              fontSize: "13px",
            }}
          >
            No encontramos modelos con ese filtro.
          </div>
        ) : (
          <div className="lb-grid">
            {filteredGroups.map((group) => (
              <article
                key={group.model}
                className="lb-card"
                onClick={() => openProductModal(group)}
              >
                <div className="lb-card-media">
                  {group.imageUrl ? (
                    <img
                      src={group.imageUrl}
                      alt={`Body ${group.model} LaBODY.EC`}
                      loading="lazy"
                    />
                  ) : (
                    <div className="lb-editorial-placeholder">
                      <MonogramLB size={46} />
                      <div className="lb-ph-model">{group.model}</div>
                      <div className="lb-ph-sub">LaBODY · ECUADOR</div>
                    </div>
                  )}

                  {!group.hasAnyStock && (
                    <span className="lb-card-badge soldout">Agotado</span>
                  )}
                </div>

                <div className="lb-card-info">
                  <div className="lb-card-title-row">
                    <h3 className="lb-card-title">BODY {group.model}</h3>
                    <span className="lb-card-price">
                      ${group.price.toFixed(2)}
                    </span>
                  </div>

                  {group.colors.length > 0 && (
                    <div
                      className="lb-swatches"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {group.colors.map((color) => (
                        <button
                          key={color}
                          type="button"
                          title={color}
                          aria-label={`Color ${color}`}
                          className="lb-swatch"
                          style={{ backgroundColor: getColorHex(color) }}
                          onClick={() => openProductModal(group, color)}
                        />
                      ))}
                    </div>
                  )}

                  <div className="lb-card-sizes">
                    Tallas:{" "}
                    {group.sizes.map((sz, idx) => {
                      const sizeAvailable = group.variants.some(
                        (v) => v.size === sz && v.inStock
                      );
                      return (
                        <span key={sz}>
                          <span className={sizeAvailable ? "" : "unavailable"}>
                            {sz}
                          </span>
                          {idx < group.sizes.length - 1 ? " · " : ""}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Modal de Producto (Selección de Color y Talla) */}
      {selectedGroup && (
        <div
          className="lb-modal-backdrop"
          onClick={() => setSelectedGroup(null)}
        >
          <div
            className="lb-product-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="lb-modal-close"
              aria-label="Cerrar"
              onClick={() => setSelectedGroup(null)}
            >
              ✕
            </button>

            <div className="lb-modal-media">
              {activeModalVariant?.imageUrl || selectedGroup.imageUrl ? (
                <img
                  src={activeModalVariant?.imageUrl || selectedGroup.imageUrl}
                  alt={`Body ${selectedGroup.model}`}
                />
              ) : (
                <div className="lb-editorial-placeholder">
                  <MonogramLB size={64} />
                  <div className="lb-ph-model">{selectedGroup.model}</div>
                  <div className="lb-ph-sub">LaBODY · ECUADOR</div>
                </div>
              )}
            </div>

            <div className="lb-modal-body">
              <div>
                <span className="lb-modal-kicker">COLECCIÓN LaBODY.EC</span>
                <h2 className="lb-modal-title">BODY {selectedGroup.model}</h2>
                <div className="lb-modal-price">
                  $
                  {(activeModalVariant?.price ?? selectedGroup.price).toFixed(2)}
                </div>

                {/* Selector de Color */}
                {selectedGroup.colors.length > 0 && (
                  <div style={{ marginBottom: "20px" }}>
                    <span className="lb-option-label">
                      Color: <strong>{selectedColor}</strong>
                    </span>
                    <div style={{ display: "flex", gap: "10px" }}>
                      {selectedGroup.colors.map((color) => {
                        const isSelected =
                          color.toLowerCase() === selectedColor.toLowerCase();
                        return (
                          <button
                            key={color}
                            type="button"
                            title={color}
                            onClick={() => {
                              setSelectedColor(color);
                              const validSize = selectedGroup.variants.find(
                                (v) =>
                                  v.color.toLowerCase() ===
                                    color.toLowerCase() && v.inStock
                              );
                              if (validSize) {
                                setSelectedSize(validSize.size);
                              }
                            }}
                            className={`lb-swatch ${
                              isSelected ? "selected" : ""
                            }`}
                            style={{
                              width: "22px",
                              height: "22px",
                              backgroundColor: getColorHex(color),
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Selector de Talla */}
                <div>
                  <span className="lb-option-label">Talla</span>
                  <div className="lb-size-pills">
                    {selectedGroup.sizes.map((sz) => {
                      const variantForSize = selectedGroup.variants.find(
                        (v) =>
                          v.color.toLowerCase() ===
                            selectedColor.toLowerCase() && v.size === sz
                      );
                      const available = Boolean(variantForSize?.inStock);
                      return (
                        <button
                          key={sz}
                          type="button"
                          disabled={!available}
                          className={`lb-size-pill ${
                            selectedSize === sz ? "active" : ""
                          }`}
                          onClick={() => setSelectedSize(sz)}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div style={{ display: "grid", gap: "10px" }}>
                <button
                  type="button"
                  className="lb-btn-primary"
                  disabled={!activeModalVariant?.inStock}
                  onClick={handleAddToBag}
                >
                  {activeModalVariant?.inStock
                    ? "Añadir a la bolsa"
                    : "Talla agotada"}
                </button>
                <div
                  style={{
                    fontSize: "11px",
                    color: "#667067",
                    textAlign: "center",
                  }}
                >
                  Envíos seguros a todo Ecuador · Cambios por talla sujetos a
                  disponibilidad
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Drawer de Bolsa de Compras (WhatsApp + PayPal) */}
      {bagOpen && (
        <div
          className="lb-drawer-backdrop"
          onClick={() => setBagOpen(false)}
        >
          <div className="lb-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="lb-drawer-header">
              <h3>Bolsa de compras ({bagTotalUnits})</h3>
              <button
                type="button"
                onClick={() => setBagOpen(false)}
                style={{
                  background: "none",
                  border: "none",
                  fontSize: "18px",
                  cursor: "pointer",
                  color: "#1a211b",
                }}
              >
                ✕
              </button>
            </div>

            <div className="lb-drawer-items">
              {checkoutNotice && (
                <div
                  style={{
                    padding: "10px 12px",
                    background: "#eef2eb",
                    border: "1px solid #c9d5c0",
                    color: "#123c26",
                    fontSize: "12px",
                    lineHeight: 1.45,
                  }}
                >
                  {checkoutNotice}
                </div>
              )}

              {bag.length === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    padding: "48px 16px",
                    color: "#667067",
                    fontSize: "13px",
                  }}
                >
                  Tu bolsa está vacía. Explora nuestros modelos y elige tu
                  favorito.
                </div>
              ) : (
                bag.map((item) => (
                  <div key={item.variantId} className="lb-bag-item">
                    <div className="lb-bag-thumb">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.model} />
                      ) : (
                        <span>LB</span>
                      )}
                    </div>

                    <div>
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: 600,
                          letterSpacing: "0.08em",
                          textTransform: "uppercase",
                        }}
                      >
                        BODY {item.model}
                      </div>
                      <div
                        style={{
                          fontSize: "11px",
                          color: "#667067",
                          marginTop: "2px",
                        }}
                      >
                        {item.size} · {item.color}
                      </div>
                      <div className="lb-qty-box">
                        <button
                          type="button"
                          aria-label="Quitar uno"
                          onClick={() => updateBagQty(item.variantId, -1)}
                        >
                          −
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          aria-label="Sumar uno"
                          onClick={() => updateBagQty(item.variantId, 1)}
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div style={{ fontSize: "13px", fontWeight: 500 }}>
                      ${(item.price * item.quantity).toFixed(2)}
                    </div>
                  </div>
                ))
              )}
            </div>

            {bag.length > 0 && (
              <div className="lb-drawer-footer">
                <div className="lb-checkout-fields">
                  <input
                    type="text"
                    className="lb-checkout-input"
                    placeholder="Tu nombre"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    style={{ gridColumn: "1 / -1" }}
                  />
                  <input
                    type="tel"
                    className="lb-checkout-input"
                    placeholder="WhatsApp / Celular"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                  />
                  <input
                    type="text"
                    className="lb-checkout-input"
                    placeholder="Ciudad de envío"
                    value={customerCity}
                    onChange={(e) => setCustomerCity(e.target.value)}
                  />
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: "14px",
                    padding: "4px 0",
                  }}
                >
                  <span style={{ letterSpacing: "0.1em", fontSize: "12px" }}>
                    SUBTOTAL
                  </span>
                  <strong>${bagSubtotal.toFixed(2)} USD</strong>
                </div>

                <button
                  type="button"
                  className="lb-btn-primary"
                  disabled={submittingOrder}
                  onClick={handleOrderWhatsApp}
                >
                  {submittingOrder
                    ? "Preparando pedido..."
                    : "Pedir por WhatsApp"}
                </button>

                <PayPalButtonBox
                  total={bagSubtotal}
                  disabled={bag.length === 0}
                  onSuccess={handlePayPalSuccess}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer minimalista con acceso discreto al panel privado */}
      <footer className="lb-footer">
        <div className="lb-footer-inner">
          <MonogramLB size={42} />
          <div
            style={{
              fontFamily: "Cormorant Garamond, Georgia, serif",
              fontSize: "22px",
              letterSpacing: "0.18em",
            }}
          >
            LaBODY.EC
          </div>
          <div className="lb-footer-links">
            <a
              href={`https://wa.me/${STORE_WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noreferrer"
            >
              WhatsApp +593 96 322 3306
            </a>
            {onOpenAdmin && (
              <button type="button" onClick={onOpenAdmin}>
                Acceso equipo
              </button>
            )}
          </div>
          <div style={{ fontSize: "11px", opacity: 0.7 }}>
            © {new Date().getFullYear()} LaBODY.EC · Todos los derechos
            reservados
          </div>
        </div>
      </footer>
    </div>
  );
}
