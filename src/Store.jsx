import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "./supabase";
import "./Store.css";

const WHATSAPP_NUMBER = "593963223306";
const LABODY_EMAIL = "labodyecuador@outlook.com";
const INSTAGRAM_URL = "https://www.instagram.com/labody.ec/";

const STORAGE_BAG_KEY = "labody_cart_v1";
const STORAGE_CUSTOMER_KEY = "labody_customer_v1";
const FREE_SHIPPING_THRESHOLD = 40;

const SIZE_CHART = [
  { size: "XS", chest: "74 – 81", waist: "56 – 62", hip: "80 – 87" },
  { size: "S", chest: "82 – 89", waist: "63 – 70", hip: "88 – 95" },
  { size: "M", chest: "90 – 97", waist: "71 – 78", hip: "96 – 103" },
  { size: "L", chest: "98 – 105", waist: "79 – 86", hip: "104 – 111" },
  { size: "XL", chest: "106 – 114", waist: "87 – 96", hip: "112 – 120" },
];

function WhatsAppLogoIcon({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      style={{ flexShrink: 0, display: "inline-block", verticalAlign: "middle" }}
    >
      <circle cx="16" cy="16" r="15" fill="#25D366" />
      <path
        fill="#FFFFFF"
        d="M23.3 19.2c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.2-1.3-.5-2.5-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6.1-.1.3-.4.5-.5.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5-.1-.2-.7-1.7-.9-2.3-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1.1 1-1.1 2.5s1.1 3 1.3 3.2c.2.2 2.2 3.3 5.2 4.6.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.9-.8 2.1-1.5.3-.7.3-1.3.2-1.5-.1-.1-.3-.2-.6-.4z"
      />
    </svg>
  );
}

function PayPhoneLogoIcon({ size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ flexShrink: 0, display: "inline-block", verticalAlign: "middle" }}
    >
      <circle cx="12" cy="12" r="11" fill="#FFFFFF" />
      <path
        d="M8 17.5V6.5h4.8c2.3 0 3.8 1.3 3.8 3.3 0 2.1-1.5 3.4-3.9 3.4h-2.1v4.3H8zm2.6-6.5h1.9c1 0 1.6-.4 1.6-1.2 0-.8-.6-1.2-1.6-1.2h-1.9V11z"
        fill="#FF6B00"
      />
    </svg>
  );
}

const LOCAL_SHIPPING_CITIES = [
  "guayaquil",
  "gye",
];

function calculateShippingInfo(rawCity = "", mode = "", orderSubtotal = 0) {
  if (mode === "pickup") {
    return {
      cost: 0,
      hasCity: true,
      isLocal: true,
      isPickup: true,
      isFreeByThreshold: false,
      label: "Retiro personal (sin costo)",
      shortTag: "Retiro ($0.00)",
    };
  }

  const isFree = Number(orderSubtotal) >= FREE_SHIPPING_THRESHOLD;

  if (mode === "local") {
    return {
      cost: isFree ? 0 : 3,
      hasCity: true,
      isLocal: true,
      isPickup: false,
      isFreeByThreshold: isFree,
      label: "Envío en Guayaquil",
      shortTag: isFree ? "Gratis" : "Local ($3.00)",
    };
  }
  if (mode === "national") {
    return {
      cost: isFree ? 0 : 5,
      hasCity: true,
      isLocal: false,
      isPickup: false,
      isFreeByThreshold: isFree,
      label: "Envío fuera de Guayaquil (otras ciudades y provincias)",
      shortTag: isFree ? "Gratis" : "Nacional ($5.00)",
    };
  }

  const clean = String(rawCity || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (!clean) {
    return {
      cost: 0,
      hasCity: false,
      isLocal: false,
      isPickup: false,
      isFreeByThreshold: false,
      label: "Selecciona el tipo de entrega",
      shortTag: "Por elegir",
    };
  }

  if (
    clean.includes("entrega personal") ||
    clean.includes("acordar") ||
    clean.includes("retiro") ||
    clean.includes("sin envio")
  ) {
    return {
      cost: 0,
      hasCity: true,
      isLocal: true,
      isPickup: true,
      isFreeByThreshold: false,
      label: "Retiro personal (sin costo)",
      shortTag: "Retiro ($0.00)",
    };
  }

  const normalizedLocal = LOCAL_SHIPPING_CITIES.map((c) =>
    c.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  );

  const isLocal = normalizedLocal.some(
    (token) => clean === token || clean.includes(token)
  );

  if (isLocal) {
    return {
      cost: isFree ? 0 : 3,
      hasCity: true,
      isLocal: true,
      isPickup: false,
      isFreeByThreshold: isFree,
      label: "Envío en Guayaquil",
      shortTag: isFree ? "Gratis" : "Local ($3.00)",
    };
  }

  return {
    cost: isFree ? 0 : 5,
    hasCity: true,
    isLocal: false,
    isPickup: false,
    isFreeByThreshold: isFree,
    label: "Envío fuera de Guayaquil (otras ciudades y provincias)",
    shortTag: isFree ? "Gratis" : "Nacional ($5.00)",
  };
}

function isHolidaySeason() {
  const now = new Date();
  const month = now.getMonth();
  const day = now.getDate();
  return month === 11 || (month === 0 && day <= 1);
}

const SNOW_FLAKES = [
  { left: "2%", size: 18, duration: "9s", delay: "0s", char: "❄", color: "#b88a3e" },
  { left: "7%", size: 22, duration: "12s", delay: "1.5s", char: "❅", color: "#9e2a2b" },
  { left: "12%", size: 16, duration: "10s", delay: "3.2s", char: "✦", color: "#c59b47" },
  { left: "17%", size: 24, duration: "13s", delay: "0.8s", char: "❄", color: "#a98d55" },
  { left: "22%", size: 17, duration: "11s", delay: "4.4s", char: "❅", color: "#233827" },
  { left: "27%", size: 21, duration: "9.5s", delay: "2.1s", char: "❄", color: "#b88a3e" },
  { left: "32%", size: 15, duration: "12.5s", delay: "5.1s", char: "✦", color: "#9e2a2b" },
  { left: "37%", size: 23, duration: "11.5s", delay: "1.1s", char: "❄", color: "#c59b47" },
  { left: "42%", size: 18, duration: "10s", delay: "3.7s", char: "❅", color: "#a98d55" },
  { left: "47%", size: 25, duration: "14s", delay: "0.4s", char: "❄", color: "#9e2a2b" },
  { left: "52%", size: 16, duration: "9.8s", delay: "2.9s", char: "✦", color: "#b88a3e" },
  { left: "57%", size: 22, duration: "12.8s", delay: "4.8s", char: "❄", color: "#233827" },
  { left: "62%", size: 19, duration: "10.6s", delay: "1.7s", char: "❅", color: "#c59b47" },
  { left: "67%", size: 24, duration: "13.2s", delay: "3.5s", char: "❄", color: "#9e2a2b" },
  { left: "72%", size: 16, duration: "9.2s", delay: "0.9s", char: "✦", color: "#b88a3e" },
  { left: "77%", size: 21, duration: "11.8s", delay: "4.2s", char: "❄", color: "#a98d55" },
  { left: "82%", size: 17, duration: "10.4s", delay: "2.4s", char: "❅", color: "#9e2a2b" },
  { left: "87%", size: 23, duration: "13.6s", delay: "5.3s", char: "❄", color: "#c59b47" },
  { left: "92%", size: 18, duration: "11.2s", delay: "1.3s", char: "✦", color: "#233827" },
  { left: "96%", size: 20, duration: "12.2s", delay: "3.1s", char: "❄", color: "#b88a3e" },
];

function trackWebEvent(eventType, productName = null, size = null) {
  try {
    let sessionId = sessionStorage.getItem("lb_sid");
    if (!sessionId) {
      sessionId =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      sessionStorage.setItem("lb_sid", sessionId);
    }

    if (eventType === "page_view") {
      if (sessionStorage.getItem("lb_pv_sent")) return;
      sessionStorage.setItem("lb_pv_sent", "1");
    }

    if (eventType === "product_view" && productName) {
      const pvKey = `lb_prod_${productName}`;
      if (sessionStorage.getItem(pvKey)) return;
      sessionStorage.setItem(pvKey, "1");
    }

    if (eventType === "size_select" && size) {
      const szKey = `lb_sz_${productName || "filter"}_${size}`;
      if (sessionStorage.getItem(szKey)) return;
      sessionStorage.setItem(szKey, "1");
    }

    supabase
      .from("web_analytics")
      .insert({
        event_type: eventType,
        session_id: sessionId,
        product_name: productName,
        size: size,
      })
      .then(() => {});
  } catch {
    // ignorar si sessionStorage o red fallan
  }
}

const MODEL_PRIORITY = [
  "DUA",
  "SARA",
  "IVO",
  "MIA",
  "ALMA",
  "LUCI",
  "ZOE",
  "LOLA",
  "MONI",
];

const NON_MODEL_WORDS = new Set([
  "BODY",
  "BODYS",
  "BLUSA",
  "BLUSAS",
  "ROPA",
  "CALZADO",
  "ACCESORIOS",
  "PRENDA",
  "NEGRO",
  "BLANCO",
  "AMARILLO",
  "ROJO",
  "AZUL",
  "VERDE",
  "ROSADO",
  "MORADO",
  "PURPURA",
  "PÚRPURA",
  "CELESTE",
  "TURQUESA",
  "MENTA",
  "VERDE AGUA",
  "CAFE",
  "CAFÉ",
  "CAFE OSCURO",
  "CAFÉ OSCURO",
  "BEIGE",
  "GRIS",
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
]);

const SIZE_PRIORITY = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "UNICA", "ÚNICA"];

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
  café: "#4e3629",
  "cafe oscuro": "#3b261d",
  "café oscuro": "#3b261d",
  moka: "#5c4033",
  chocolate: "#3b261d",
  vino: "#5c1d28",
  rojo: "#9e2323",
  amarillo: "#e5c85c",
  rosa: "#e6b8c2",
  rosado: "#e6b8c2",
  nude: "#dcbba6",
  celeste: "#9ab6cc",
  turquesa: "#b7d6c8",
  menta: "#b7d6c8",
  "verde agua": "#b7d6c8",
  azul: "#233d63",
  marino: "#1a2b49",
  verde: "#3c4b33",
  "verde oliva": "#3c4b33",
  oliva: "#3c4b33",
  salvia: "#8a9985",
  lila: "#b5a6c9",
  morado: "#593e67",
  purpura: "#593e67",
  púrpura: "#593e67",
  "gris oscuro": "#5b5e61",
  gris: "#8e9194",
};

function resolveColorHex(colorName = "") {
  const key = colorName.toLowerCase().trim();
  if (COLOR_MAP[key]) return COLOR_MAP[key];
  for (const [k, hex] of Object.entries(COLOR_MAP)) {
    if (key.includes(k)) return hex;
  }
  return "#d4c8b8";
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function isKnownGarmentWord(val) {
  const upper = String(val || "").trim().replace(/\s+/g, " ").toUpperCase();
  return ["BODY", "BODYS", "BLUSA", "BLUSAS", "ROPA", "CALZADO", "ACCESORIOS", "PRENDA"].includes(upper);
}

function isValidModelName(val) {
  const upper = String(val || "").trim().replace(/\s+/g, " ").toUpperCase();
  if (!upper || upper.length < 2) return false;
  if (NON_MODEL_WORDS.has(upper)) return false;
  if (/^\d+(\.\d+)?$/.test(upper)) return false;
  return true;
}

function resolveModelAndGarment(r) {
  const rawModel = String(r.model ?? r.modelo ?? "").trim().replace(/\s+/g, " ");
  const rawName = String(r.name || "").trim().replace(/\s+/g, " ");

  const modelIsGarment = isKnownGarmentWord(rawModel);
  const nameIsGarment = isKnownGarmentWord(rawName);
  const nameIsValidModel = isValidModelName(rawName);
  const modelIsValidModel = isValidModelName(rawModel);

  let model = "";
  let garment = "";

  if (modelIsValidModel && !modelIsGarment) {
    model = rawModel.toUpperCase();
    garment = nameIsGarment ? rawName : "Body";
  } else if (nameIsValidModel && !nameIsGarment) {
    model = rawName.toUpperCase();
    garment = modelIsGarment ? rawModel : "Body";
  } else {
    model = (rawModel || rawName || "BODY").toUpperCase();
    garment = "Body";
  }

  return { model, garment };
}

function getModelRank(modelName) {
  const upper = String(modelName || "").trim().toUpperCase();
  const idx = MODEL_PRIORITY.indexOf(upper);
  return idx !== -1 ? idx : MODEL_PRIORITY.length;
}

function getSizeRank(sizeName) {
  const upper = String(sizeName || "").trim().toUpperCase();
  const idx = SIZE_PRIORITY.indexOf(upper);
  return idx !== -1 ? idx : SIZE_PRIORITY.length;
}

function DynamicGarmentPhoto({
  exactPhoto,
  basePhoto,
  targetHex,
  alt,
  className,
  style,
}) {
  const canvasRef = useRef(null);
  const [fallbackToImg, setFallbackToImg] = useState(false);

  const shouldRecolor = !exactPhoto && Boolean(basePhoto);

  useEffect(() => {
    setFallbackToImg(false);
  }, [basePhoto, targetHex, exactPhoto]);

  useEffect(() => {
    if (!shouldRecolor || !canvasRef.current) return;

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      if (cancelled || !canvasRef.current) return;
      try {
        const canvas = canvasRef.current;
        const maxSide = 720;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);

        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);

        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;
        const target = hexToRgb(targetHex);

        const corners = [
          0,
          (w - 1) * 4,
          Math.floor(h * 0.15) * w * 4,
          (Math.floor(h * 0.15) * w + (w - 1)) * 4,
        ];
        let bgR = 0,
          bgG = 0,
          bgB = 0;
        corners.forEach((idx) => {
          bgR += data[idx];
          bgG += data[idx + 1];
          bgB += data[idx + 2];
        });
        bgR /= corners.length;
        bgG /= corners.length;
        bgB /= corners.length;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          const distBg =
            Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
          if (distBg < 36 || (r > 242 && g > 242 && b > 242)) {
            continue;
          }

          const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
          const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
          const isSkin =
            cr >= 133 &&
            cr <= 178 &&
            cb >= 77 &&
            cb <= 128 &&
            r > g &&
            r > b &&
            r - g > 12;

          if (isSkin) {
            continue;
          }

          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          if (lum < 0.14) {
            continue;
          }

          const shade = Math.min(1.18, lum / 0.84);
          const blend = 0.88;

          const newR = target.r * shade;
          const newG = target.g * shade;
          const newB = target.b * shade;

          data[i] = Math.min(255, Math.round(r * (1 - blend) + newR * blend));
          data[i + 1] = Math.min(255, Math.round(g * (1 - blend) + newG * blend));
          data[i + 2] = Math.min(255, Math.round(b * (1 - blend) + newB * blend));
        }

        ctx.putImageData(imageData, 0, 0);
      } catch (err) {
        console.warn("Usando foto base sin tinte:", err);
        if (!cancelled) setFallbackToImg(true);
      }
    };

    img.onerror = () => {
      if (!cancelled) setFallbackToImg(true);
    };

    img.src = basePhoto;

    return () => {
      cancelled = true;
    };
  }, [basePhoto, targetHex, shouldRecolor]);

  if (exactPhoto) {
    return (
      <img
        src={exactPhoto}
        alt={alt}
        className={className}
        style={style}
        loading="lazy"
      />
    );
  }

  if (basePhoto && !fallbackToImg) {
    return (
      <canvas
        ref={canvasRef}
        aria-label={alt}
        className={className}
        style={style}
      />
    );
  }

  if (basePhoto) {
    return (
      <img
        src={basePhoto}
        alt={alt}
        className={className}
        style={style}
        loading="lazy"
      />
    );
  }

  return null;
}

export default function Store() {
  const holidayActive = isHolidaySeason();
  const [showSnow, setShowSnow] = useState(holidayActive);

  useEffect(() => {
    if (!holidayActive) return;
    const timer = setTimeout(() => {
      setShowSnow(false);
    }, 15000);
    return () => clearTimeout(timer);
  }, [holidayActive]);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeNav, setActiveNav] = useState("COLECCIÓN");
  const [selectedSizeFilter, setSelectedSizeFilter] = useState("TODAS");
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeCardColor, setActiveCardColor] = useState({});

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [modalColor, setModalColor] = useState("");
  const [modalSize, setModalSize] = useState("");
  const [modalPhotoIndex, setModalPhotoIndex] = useState(0);
  const touchStartXRef = useRef(null);
  const [showSizeTable, setShowSizeTable] = useState(false);

  const [bagOpen, setBagOpen] = useState(false);
  const [bag, setBag] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_BAG_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [toastMsg, setToastMsg] = useState("");

  const [customerName, setCustomerName] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_CUSTOMER_KEY) || "{}").name || "";
    } catch {
      return "";
    }
  });
  const [customerPhone, setCustomerPhone] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_CUSTOMER_KEY) || "{}").phone || "";
    } catch {
      return "";
    }
  });
  const [customerEmail, setCustomerEmail] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_CUSTOMER_KEY) || "{}").email || "";
    } catch {
      return "";
    }
  });
  const [shippingMode, setShippingMode] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_CUSTOMER_KEY) || "{}").shippingMode || "";
    } catch {
      return "";
    }
  });
  const [customerCity, setCustomerCity] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_CUSTOMER_KEY) || "{}").city || "";
    } catch {
      return "";
    }
  });
  const [customerAddress, setCustomerAddress] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_CUSTOMER_KEY) || "{}").address || "";
    } catch {
      return "";
    }
  });

  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [orderSummary, setOrderSummary] = useState(null);
  const [isFirstPurchaseEligible, setIsFirstPurchaseEligible] = useState(false);
  const [checkingFirstPurchase, setCheckingFirstPurchase] = useState(false);
  const checkoutLockRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BAG_KEY, JSON.stringify(bag));
    } catch (err) {
      console.warn("No se pudo guardar carrito localmente:", err);
    }
  }, [bag]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_CUSTOMER_KEY,
        JSON.stringify({
          name: customerName,
          phone: customerPhone,
          email: customerEmail,
          city: customerCity,
          address: customerAddress,
          shippingMode,
        })
      );
    } catch {
      // ignorar si storage está bloqueado
    }
  }, [customerName, customerPhone, customerEmail, customerCity, customerAddress, shippingMode]);

  useEffect(() => {
    trackWebEvent("page_view");
    fetchRealInventory();

    const channel = supabase
      .channel("labody-store-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "products" },
        () => fetchRealInventory(true)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Detecta el regreso de PayPhone y CONFIRMA el cobro antes de crear el pedido, descontar stock y mandar alerta
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    const clientTransactionId = params.get("clientTransactionId");
    if (!id || !clientTransactionId) return;

    supabase.functions
      .invoke("payphone-confirm", {
        body: { id: Number(id), clientTxId: clientTransactionId },
      })
      .then(async ({ error }) => {
        if (error) {
          console.error("Error confirmando PayPhone:", error);
          alert(
            "No se pudo confirmar tu pago. Si se realizó el débito, escríbenos por WhatsApp con tu ref: " +
              clientTransactionId
          );
          window.history.replaceState({}, document.title, window.location.pathname);
          return;
        }

        const storageKey = `lb_pending_${clientTransactionId}`;
        const rawPending = localStorage.getItem(storageKey);
        let pending = null;
        try {
          pending = rawPending ? JSON.parse(rawPending) : null;
        } catch {
          pending = null;
        }

        let finalOrderTag = ` #${clientTransactionId}`;

        if (pending) {
          // 1. AHORA SÍ registramos el pedido en Supabase y descontamos el stock
          try {
            const { data: orderData, error: orderErr } = await supabase.rpc(
              "create_web_order",
              {
                p_customer_name: pending.customerName,
                p_customer_phone: pending.customerPhone,
                p_customer_city: pending.cityLabel,
                p_delivery_address: pending.customerEmail
                  ? `Correo: ${pending.customerEmail} | ${pending.deliveryNote}`
                  : pending.deliveryNote,
                p_payment_method: "PayPhone",
                p_items: pending.itemsPayload,
              }
            );
            if (!orderErr && orderData?.order_number) {
              finalOrderTag = ` #${orderData.order_number}`;
            }
          } catch (err) {
            console.warn("Error registrando pedido pagado:", err);
          }

          // 2. Enviamos el correo
          try {
            supabase.functions
              .invoke("send-order-email", {
                body: {
                  orderTag: finalOrderTag,
                  method: "PayPhone",
                  subtotal: pending.currentSubtotal,
                  discount: pending.currentDiscount,
                  shipping: pending.currentShipping,
                  total: pending.currentGrandTotal,
                  customer: {
                    name: pending.customerName,
                    phone: pending.customerPhone,
                    email: pending.customerEmail,
                    city: pending.cityLabel,
                    address: pending.addressText,
                  },
                  items: pending.currentItems,
                },
              })
              .catch(() => {});
          } catch {
            // ignorar
          }

          // 3. AHORA SÍ mandamos la notificación push a labody-ec
          try {
            supabase.functions
              .invoke("send-push", {
                body: {
                  title: `💰 Pedido PAGADO LaBody${finalOrderTag}`,
                  body: `${pending.customerName} · $${pending.currentGrandTotal.toFixed(2)} (PayPhone)`,
                  url: "/",
                },
              })
              .catch(() => {});
          } catch {
            // ignorar
          }

          localStorage.removeItem(storageKey);
          setBag([]);
          setIsFirstPurchaseEligible(false);
          try {
            localStorage.removeItem(STORAGE_BAG_KEY);
          } catch {
            // ignorar
          }
          fetchRealInventory(true);
        }

        setOrderSummary({
          orderTag: finalOrderTag,
          method: "PayPhone",
          isConfirmedReturn: true,
          subtotal: pending?.currentSubtotal || 0,
          discount: pending?.currentDiscount || 0,
          shipping: pending?.currentShipping || 0,
          total: pending?.currentGrandTotal || 0,
          waUrl: `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
            `Hola *LaBody.EC*, ya completé mi pago por PayPhone (Pedido${finalOrderTag}). Quedo atenta para coordinar la entrega.`
          )}`,
          mailUrl: `mailto:${LABODY_EMAIL}`,
        });
        setBagOpen(true);
        window.history.replaceState({}, document.title, window.location.pathname);
      })
      .catch((err) => {
        console.error("Fallo de red confirmando PayPhone:", err);
      });
  }, []);

  useEffect(() => {
    if (rows.length === 0 || bag.length === 0) return;

    const stockById = new Map();
    rows.forEach((r) => {
      stockById.set(r.id, Number(r.stock) || 0);
    });

    setBag((prev) => {
      let changed = false;
      const synced = prev
        .map((item) => {
          if (!item.productId || !stockById.has(item.productId)) return item;
          const liveStock = stockById.get(item.productId);
          if (liveStock <= 0) {
            changed = true;
            return null;
          }
          if (item.qty > liveStock || item.maxStock !== liveStock) {
            changed = true;
            return {
              ...item,
              qty: Math.min(item.qty, liveStock),
              maxStock: liveStock,
            };
          }
          return item;
        })
        .filter(Boolean);

      return changed ? synced : prev;
    });
  }, [rows]);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(""), 2800);
    return () => clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => {
    const digits = String(customerPhone || "").replace(/\D/g, "");
    if (digits.length < 9) {
      setIsFirstPurchaseEligible(false);
      setCheckingFirstPurchase(false);
      return;
    }

    let cancelled = false;
    setCheckingFirstPurchase(true);

    const timer = setTimeout(async () => {
      try {
        const { data, error } = await supabase.rpc(
          "check_first_purchase_eligible",
          {
            p_phone: customerPhone.trim(),
            p_email: customerEmail.trim(),
          }
        );
        if (!cancelled) {
          setIsFirstPurchaseEligible(!error && data === true);
        }
      } catch {
        if (!cancelled) setIsFirstPurchaseEligible(false);
      } finally {
        if (!cancelled) setCheckingFirstPurchase(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [customerPhone, customerEmail]);

  async function fetchRealInventory(silent = false) {
    if (!silent) setLoading(true);
    try {
      const { data, error } = await supabase
        .from("public_catalog")
        .select("*")
        .order("id", { ascending: false });

      if (!error && data && data.length > 0) {
        setRows(data);
      } else {
        const fallback = await supabase
          .from("products")
          .select("id, name, model, category, size, color, stock, price, sale_price, stock_date, image_url, image_url_back, image_url_detail")
          .order("id", { ascending: false });
        setRows(fallback.data || []);
      }
    } catch (err) {
      console.error("Error leyendo catálogo:", err);
    } finally {
      if (!silent) setLoading(false);
    }
  }

  const products = useMemo(() => {
    const map = new Map();

    rows.forEach((r) => {
      const { model: modelName, garment: garmentType } = resolveModelAndGarment(r);
      const color = String(r.color || "Único").trim();
      const size = String(r.size || r.talla || "M").trim().toUpperCase();
      const stock = Number(r.stock) || 0;
      const price = Number(r.price) || 0;
      const rawSalePrice = r.sale_price != null ? Number(r.sale_price) : 0;
      const hasSale = rawSalePrice > 0 && rawSalePrice < price;
      const salePrice = hasSale ? rawSalePrice : null;
      const photo = String(r.image_url || r.foto_url || "").trim();
      const photoBack = String(r.image_url_back || "").trim();
      const photoDetail = String(r.image_url_detail || "").trim();

      if (!map.has(modelName)) {
        map.set(modelName, {
          key: modelName,
          model: modelName,
          garment: garmentType,
          displayName: `${garmentType.toUpperCase()} ${modelName}`,
          basePrice: price,
          totalStock: 0,
          hasAnySale: false,
          variants: [],
          colorsSet: new Set(),
          sizesSet: new Set(),
          photosByColor: {},
          backPhotosByColor: {},
          detailPhotosByColor: {},
          priceByColor: {},
          saleByColor: {},
          stockByColor: {},
          defaultPhoto: photo,
          defaultBackPhoto: photoBack,
          defaultDetailPhoto: photoDetail,
        });
      }

      const group = map.get(modelName);
      group.totalStock += stock;
      if (price > 0 && group.basePrice === 0) group.basePrice = price;
      group.colorsSet.add(color);
      group.sizesSet.add(size);

      group.stockByColor[color] = (group.stockByColor[color] || 0) + stock;
      if (price > 0) {
        group.priceByColor[color] = price;
      }
      if (hasSale) {
        group.hasAnySale = true;
        group.saleByColor[color] = true;
      }

      if (photo) {
        group.photosByColor[color] = photo;
        if (!group.defaultPhoto) group.defaultPhoto = photo;
      }

      if (photoBack) {
        group.backPhotosByColor[color] = photoBack;
        if (!group.defaultBackPhoto) group.defaultBackPhoto = photoBack;
      }

      if (photoDetail) {
        group.detailPhotosByColor[color] = photoDetail;
        if (!group.defaultDetailPhoto) group.defaultDetailPhoto = photoDetail;
      }

      group.variants.push({
        id: r.id,
        model: modelName,
        garment: garmentType,
        color,
        size,
        stock,
        price: price || group.basePrice,
        salePrice,
        photo,
        photoBack,
        photoDetail,
      });
    });

    return Array.from(map.values())
      .map((g) => ({
        ...g,
        colors: Array.from(g.colorsSet),
        sizes: Array.from(g.sizesSet).sort(
          (a, b) => getSizeRank(a) - getSizeRank(b)
        ),
      }))
      .sort((a, b) => {
        const rA = getModelRank(a.model);
        const rB = getModelRank(b.model);
        if (rA !== rB) return rA - rB;
        return a.model.localeCompare(b.model, "es");
      });
  }, [rows]);

  const hasAnyActiveOffers = useMemo(() => {
    return products.some((p) =>
      p.variants.some(
        (v) =>
          v.stock > 0 &&
          v.salePrice != null &&
          v.salePrice > 0 &&
          v.salePrice < v.price
      )
    );
  }, [products]);

  // Si ya no quedan ofertas activas y el usuario estaba en la pestaña OFERTAS, volver a COLECCIÓN
  useEffect(() => {
    if (!loading && activeNav === "OFERTAS" && !hasAnyActiveOffers) {
      setActiveNav("COLECCIÓN");
    }
  }, [loading, activeNav, hasAnyActiveOffers]);

  function getMatchingColors(product) {
    const q = search.trim().toLowerCase();
    const colorMatchesSearch = q
      ? product.colors.filter((c) => c.toLowerCase().includes(q))
      : [];

    return product.colors.filter((c) => {
      if (colorMatchesSearch.length > 0 && !colorMatchesSearch.includes(c)) {
        return false;
      }
      if (selectedSizeFilter !== "TODAS") {
        return product.variants.some(
          (v) => v.color === c && v.size === selectedSizeFilter && v.stock > 0
        );
      }
      if (activeNav === "DISPONIBLES") {
        return (product.stockByColor[c] || 0) > 0;
      }
      if (activeNav === "OFERTAS") {
        return product.variants.some(
          (v) =>
            v.color === c &&
            v.stock > 0 &&
            v.salePrice != null &&
            v.salePrice > 0 &&
            v.salePrice < v.price
        );
      }
      return true;
    });
  }

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (activeNav === "DISPONIBLES" && p.totalStock <= 0) return false;
      if (activeNav === "OFERTAS") {
        const hasOfferInStock = p.variants.some(
          (v) =>
            v.stock > 0 &&
            v.salePrice != null &&
            v.salePrice > 0 &&
            v.salePrice < v.price
        );
        if (!hasOfferInStock) return false;
      }
      if (selectedSizeFilter !== "TODAS") {
        const hasSize = p.variants.some(
          (v) => v.size === selectedSizeFilter && v.stock > 0
        );
        if (!hasSize) return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchModel = p.model.toLowerCase().includes(q);
        const matchColor = p.colors.some((c) => c.toLowerCase().includes(q));
        const matchSize = p.sizes.some((s) => s.toLowerCase() === q);
        if (!matchModel && !matchColor && !matchSize) return false;
      }
      return true;
    });
  }, [products, activeNav, selectedSizeFilter, search]);

  function openProductModal(product) {
    trackWebEvent("product_view", product.model);

    const matchingColors = getMatchingColors(product);
    const savedColor = activeCardColor[product.key];
    const preColor =
      savedColor && matchingColors.includes(savedColor)
        ? savedColor
        : matchingColors[0] || product.colors[0] || "";

    const preSize =
      selectedSizeFilter !== "TODAS" &&
      product.variants.some(
        (v) =>
          v.color === preColor &&
          v.size === selectedSizeFilter &&
          v.stock > 0 &&
          (activeNav !== "OFERTAS" ||
            (v.salePrice != null && v.salePrice > 0 && v.salePrice < v.price))
      )
        ? selectedSizeFilter
        : product.variants.find(
            (v) =>
              v.color === preColor &&
              v.stock > 0 &&
              (activeNav !== "OFERTAS" ||
                (v.salePrice != null &&
                  v.salePrice > 0 &&
                  v.salePrice < v.price))
          )?.size ||
          product.variants.find((v) => v.color === preColor && v.stock > 0)
            ?.size ||
          product.sizes[0] ||
          "M";

    setSelectedProduct(product);
    setModalColor(preColor);
    setModalSize(preSize);
    setModalPhotoIndex(0);
    setShowSizeTable(false);
  }

  function addItemToBag(product, color, size) {
    const variant =
      product.variants.find((v) => v.color === color && v.size === size) ||
      product.variants.find((v) => v.color === color) ||
      product.variants[0];

    const maxStock = variant?.stock ?? 0;
    if (maxStock <= 0) {
      setToastMsg("Esta talla y color acaban de agotarse.");
      return;
    }

    const itemKey = `${product.key}-${color}-${size}`;
    const exactPhoto = variant?.photo || product.photosByColor[color] || "";
    const basePhoto = product.defaultPhoto || "";
    const regularPrice =
      variant?.price || product.priceByColor[color] || product.basePrice;
    const isOnSale =
      variant?.salePrice != null &&
      variant.salePrice > 0 &&
      variant.salePrice < regularPrice;
    const itemPrice = isOnSale ? variant.salePrice : regularPrice;

    setFeedbackMsg("");

    const alreadyInBag = bag.find((i) => i.itemKey === itemKey);
    if (alreadyInBag && alreadyInBag.qty + 1 > maxStock) {
      setToastMsg(`Ya tienes la última pieza disponible en tu carrito.`);
      setSelectedProduct(null);
      return;
    }

    setBag((prev) => {
      const exists = prev.find((i) => i.itemKey === itemKey);
      if (exists) {
        return prev.map((i) =>
          i.itemKey === itemKey ? { ...i, qty: i.qty + 1, maxStock } : i
        );
      }
      return [
        ...prev,
        {
          itemKey,
          productId: variant?.id || null,
          model: product.model,
          garment: product.garment,
          displayName: product.displayName,
          color,
          size,
          exactPhoto,
          basePhoto,
          price: itemPrice,
          originalPrice: regularPrice,
          isOnSale,
          maxStock,
          qty: 1,
        },
      ];
    });

    setSelectedProduct(null);
    setToastMsg(`✓ ${product.displayName} (${size}) agregado al carrito`);
  }

  function updateQty(itemKey, delta) {
    setFeedbackMsg("");
    setBag((prev) =>
      prev
        .map((i) => {
          if (i.itemKey !== itemKey) return i;
          const nextQty = i.qty + delta;
          if (delta > 0 && i.maxStock && nextQty > i.maxStock) {
            return i;
          }
          return { ...i, qty: nextQty };
        })
        .filter((i) => i.qty > 0)
    );
  }

  const totalBagCount = bag.reduce((acc, i) => acc + i.qty, 0);
  const subtotal = bag.reduce((acc, i) => acc + i.price * i.qty, 0);
  const eligibleSubtotalFor10 = bag.reduce(
    (acc, i) => (i.isOnSale ? acc : acc + i.price * i.qty),
    0
  );
  const firstPurchaseDiscount = isFirstPurchaseEligible
    ? Number((eligibleSubtotalFor10 * 0.1).toFixed(2))
    : 0;
  const discountedSubtotal = Math.max(0, subtotal - firstPurchaseDiscount);
  const isFreeShippingUnlocked = discountedSubtotal >= FREE_SHIPPING_THRESHOLD;
  const shippingInfo = calculateShippingInfo(
    customerCity,
    shippingMode,
    discountedSubtotal
  );
  const grandTotal = discountedSubtotal + shippingInfo.cost;
  const whatsappShippingInfo = calculateShippingInfo(
    customerCity,
    shippingMode,
    subtotal
  );
  const whatsappGrandTotal = subtotal + whatsappShippingInfo.cost;

  function buildWhatsAppOrderUrl(
    orderTag,
    itemsList,
    subtotalAmount,
    discountAmount,
    shippingCost,
    totalAmount,
    methodLabel,
    cityLabel
  ) {
    const lines = itemsList.map(
      (i) =>
        `• ${i.qty}x ${i.displayName} (${i.color} / Talla ${i.size}) - $${(
          i.price * i.qty
        ).toFixed(2)}`
    );

    const shippingLine =
      shippingCost === 0 && cityLabel !== "Retiro personal"
        ? `*Entrega (${cityLabel}):* Gratis (compra mayor a $${FREE_SHIPPING_THRESHOLD})`
        : `*Entrega (${cityLabel}):* $${shippingCost.toFixed(2)}`;

    const msg = [
      `Hola *LaBody.EC*, quiero confirmar mi pedido${orderTag}:`,
      ``,
      ...lines,
      ``,
      `*Subtotal prendas:* $${subtotalAmount.toFixed(2)}`,
      discountAmount > 0
        ? `*Descuento primera compra (10%):* -$${discountAmount.toFixed(2)}`
        : "",
      shippingLine,
      `*Total a pagar:* $${totalAmount.toFixed(2)}`,
      `*Método de pago:* ${methodLabel}`,
      `*Nombre:* ${customerName.trim()}`,
      `*WhatsApp:* ${customerPhone.trim()}`,
      customerEmail.trim() ? `*Correo:* ${customerEmail.trim()}` : "",
      customerAddress.trim() && shippingMode !== "pickup"
        ? `*Dirección:* ${customerAddress.trim()}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  }

  function buildEmailOrderUrl(
    orderTag,
    itemsList,
    subtotalAmount,
    discountAmount,
    shippingCost,
    totalAmount,
    methodLabel,
    cityLabel
  ) {
    const lines = itemsList.map(
      (i) =>
        `- ${i.qty}x ${i.displayName} (${i.color} / Talla ${i.size}): $${(
          i.price * i.qty
        ).toFixed(2)}`
    );

    const shippingLine =
      shippingCost === 0 && cityLabel !== "Retiro personal"
        ? `Entrega (${cityLabel}): Gratis (compra mayor a $${FREE_SHIPPING_THRESHOLD})`
        : `Entrega (${cityLabel}): $${shippingCost.toFixed(2)}`;

    const subject = `Pedido LaBody.EC${orderTag} - ${customerName.trim()}`;
    const body = [
      `Resumen de pedido LaBody.EC${orderTag}`,
      ``,
      ...lines,
      ``,
      `Subtotal prendas: $${subtotalAmount.toFixed(2)}`,
      discountAmount > 0
        ? `Descuento primera compra (10%): -$${discountAmount.toFixed(2)}`
        : "",
      shippingLine,
      `Total a pagar: $${totalAmount.toFixed(2)}`,
      `Método de pago: ${methodLabel}`,
      `Cliente: ${customerName.trim()}`,
      `WhatsApp: ${customerPhone.trim()}`,
      customerEmail.trim() ? `Correo cliente: ${customerEmail.trim()}` : "",
      customerAddress.trim() && shippingMode !== "pickup"
        ? `Dirección: ${customerAddress.trim()}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    const recipients = [LABODY_EMAIL, customerEmail.trim()]
      .filter(Boolean)
      .join(",");

    return `mailto:${recipients}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
  }

  async function processCheckout(method) {
    if (bag.length === 0 || submitting || checkoutLockRef.current) return;

    if (!customerName.trim()) {
      setFeedbackMsg("Por favor ingresa tu nombre completo para preparar tu envío.");
      return;
    }
    if (!customerPhone.trim()) {
      setFeedbackMsg("Por favor ingresa tu número de WhatsApp para coordinar la entrega.");
      return;
    }
    if (!shippingMode) {
      setFeedbackMsg(
        "Por favor selecciona cómo deseas recibir tu pedido (Local, Nacional o Retiro)."
      );
      return;
    }
    if (shippingMode !== "pickup" && !customerCity.trim()) {
      setFeedbackMsg("Por favor indica tu ciudad para calcular el envío.");
      return;
    }
    if (shippingMode !== "pickup" && !customerAddress.trim()) {
      setFeedbackMsg("Por favor ingresa tu dirección o referencia de entrega.");
      return;
    }
    if (method === "PayPhone" && !customerEmail.trim()) {
      setFeedbackMsg("Por favor ingresa tu correo electrónico para tu comprobante de pago.");
      return;
    }

    checkoutLockRef.current = true;
    setSubmitting(true);
    setFeedbackMsg("");

    const currentItems = [...bag];
    const currentSubtotal = subtotal;
    const currentDiscount = method === "PayPhone" ? firstPurchaseDiscount : 0;
    const currentShippingInfo = calculateShippingInfo(
      customerCity,
      shippingMode,
      Math.max(0, currentSubtotal - currentDiscount)
    );
    const currentShipping = currentShippingInfo.cost;
    const currentGrandTotal =
      Math.max(0, currentSubtotal - currentDiscount) + currentShipping;
    const referenceCode = `LB-${Date.now().toString().slice(-6)}`;
    const cityLabel =
      shippingMode === "pickup"
        ? "Retiro personal"
        : customerCity.trim();

    const itemsPayload = currentItems.map((i) => ({
      product_id: i.productId,
      qty: i.qty,
      price:
        method === "PayPhone" && isFirstPurchaseEligible && !i.isOnSale
          ? Number((i.price * 0.9).toFixed(2))
          : i.price,
      label: `${i.model} · ${i.garment} (${i.size} · ${i.color}) x${i.qty}`,
    }));

    const discountNote =
      currentDiscount > 0 ? ` | Desc. 1ra compra 10%: -$${currentDiscount.toFixed(2)}` : "";
    const addressText =
      shippingMode === "pickup" ? "Retiro personal (acordar)" : customerAddress.trim();
    const deliveryNote = `Envío: $${currentShipping.toFixed(2)}${discountNote} | ${addressText} | Ref: ${referenceCode}`;

    // Flujo PayPhone: NO se crea pedido ni se descuenta stock hasta que PayPhone confirme el pago
    if (method === "PayPhone") {
      try {
        localStorage.setItem(
          `lb_pending_${referenceCode}`,
          JSON.stringify({
            customerName: customerName.trim(),
            customerPhone: customerPhone.trim(),
            cityLabel,
            customerEmail: customerEmail.trim(),
            addressText,
            currentItems,
            currentSubtotal,
            currentDiscount,
            currentShipping,
            currentGrandTotal,
            itemsPayload,
            deliveryNote,
          })
        );

        const { data: ppData, error: ppError } = await supabase.functions.invoke(
          "payphone-create",
          {
            body: {
              amount: Math.round(currentGrandTotal * 100),
              reference: referenceCode,
              email: customerEmail.trim(),
              phone: customerPhone.trim(),
              returnUrl: window.location.origin + window.location.pathname,
            },
          }
        );

        const redirectUrl =
          ppData?.payWithCard || ppData?.payWithPayPhone || ppData?.url;

        if (ppError) {
          setSubmitting(false);
          checkoutLockRef.current = false;
          alert(
            "Error de PayPhone: " +
              (ppError.message || JSON.stringify(ppError))
          );
          return;
        }

        if (!redirectUrl) {
          setSubmitting(false);
          checkoutLockRef.current = false;
          alert("Respuesta sin enlace de PayPhone: " + JSON.stringify(ppData));
          return;
        }

        const waUrl = buildWhatsAppOrderUrl(
          ` #${referenceCode}`,
          currentItems,
          currentSubtotal,
          currentDiscount,
          currentShipping,
          currentGrandTotal,
          method,
          cityLabel
        );
        const mailUrl = buildEmailOrderUrl(
          ` #${referenceCode}`,
          currentItems,
          currentSubtotal,
          currentDiscount,
          currentShipping,
          currentGrandTotal,
          method,
          cityLabel
        );

        setSubmitting(false);
        checkoutLockRef.current = false;
        setOrderSummary({
          orderTag: ` #${referenceCode}`,
          method: "PayPhone",
          subtotal: currentSubtotal,
          discount: currentDiscount,
          shipping: currentShipping,
          total: currentGrandTotal,
          payphoneUrl: redirectUrl,
          waUrl,
          mailUrl,
        });

        window.location.href = redirectUrl;
        return;
      } catch (err) {
        setSubmitting(false);
        checkoutLockRef.current = false;
        alert("No se pudo conectar con PayPhone: " + err.message);
        return;
      }
    }

    // Flujo WhatsApp: registra pedido, descuenta stock y manda alerta push de una vez
    let orderTag = ` #${referenceCode}`;
    try {
      const { data, error } = await supabase.rpc("create_web_order", {
        p_customer_name: customerName.trim(),
        p_customer_phone: customerPhone.trim(),
        p_customer_city: cityLabel,
        p_delivery_address: customerEmail.trim()
          ? `Correo: ${customerEmail.trim()} | ${deliveryNote}`
          : deliveryNote,
        p_payment_method: method,
        p_items: itemsPayload,
      });

      if (!error && data?.order_number) {
        orderTag = ` #${data.order_number}`;
      }
    } catch (err) {
      console.warn("Pedido enviado directo a canal de confirmación:", err);
    }

    try {
      supabase.functions
        .invoke("send-order-email", {
          body: {
            orderTag,
            method,
            subtotal: currentSubtotal,
            discount: currentDiscount,
            shipping: currentShipping,
            total: currentGrandTotal,
            customer: {
              name: customerName.trim(),
              phone: customerPhone.trim(),
              email: customerEmail.trim(),
              city: cityLabel,
              address: addressText,
            },
            items: currentItems,
          },
        })
        .catch(() => {});
    } catch {
      // ignorar si aún no existe Edge Function
    }

    try {
      supabase.functions
        .invoke("send-push", {
          body: {
            title: `🛍️ Nuevo pedido LaBody${orderTag}`,
            body: `${customerName.trim()} · $${currentGrandTotal.toFixed(2)} (${method})`,
            url: "/",
          },
        })
        .catch(() => {});
    } catch {
      // ignorar si falla el push
    }

    const waUrl = buildWhatsAppOrderUrl(
      orderTag,
      currentItems,
      currentSubtotal,
      currentDiscount,
      currentShipping,
      currentGrandTotal,
      method,
      cityLabel
    );
    const mailUrl = buildEmailOrderUrl(
      orderTag,
      currentItems,
      currentSubtotal,
      currentDiscount,
      currentShipping,
      currentGrandTotal,
      method,
      cityLabel
    );

    setBag([]);
    setIsFirstPurchaseEligible(false);
    try {
      localStorage.removeItem(STORAGE_BAG_KEY);
    } catch {
      // ignorar
    }

    fetchRealInventory(true);
    setSubmitting(false);
    checkoutLockRef.current = false;

    setOrderSummary({
      orderTag,
      method,
      subtotal: currentSubtotal,
      discount: currentDiscount,
      shipping: currentShipping,
      total: currentGrandTotal,
      waUrl,
      mailUrl,
    });

    if (method === "WhatsApp") {
      window.location.href = waUrl;
    }
  }

  const modalActiveVariant = selectedProduct
    ? selectedProduct.variants.find(
        (v) => v.color === modalColor && v.size === modalSize
      )
    : null;

  const modalRegularPrice = selectedProduct
    ? modalActiveVariant?.price ||
      selectedProduct.priceByColor[modalColor] ||
      selectedProduct.basePrice
    : 0;
  const modalIsOnSale =
    modalActiveVariant?.salePrice != null &&
    modalActiveVariant.salePrice > 0 &&
    modalActiveVariant.salePrice < modalRegularPrice;
  const modalActivePrice = modalIsOnSale
    ? modalActiveVariant.salePrice
    : modalRegularPrice;

  const modalDisplayColors = selectedProduct
    ? selectedSizeFilter !== "TODAS" ||
      activeNav === "DISPONIBLES" ||
      activeNav === "OFERTAS"
      ? getMatchingColors(selectedProduct)
      : selectedProduct.colors
    : [];

  const modalFrontExact = selectedProduct
    ? selectedProduct.photosByColor[modalColor] || ""
    : "";
  const modalFrontBase = selectedProduct ? selectedProduct.defaultPhoto || "" : "";

  const modalBackExact = selectedProduct
    ? selectedProduct.backPhotosByColor[modalColor] || ""
    : "";
  const modalBackBase = selectedProduct
    ? selectedProduct.defaultBackPhoto || ""
    : "";

  const modalDetailExact = selectedProduct
    ? selectedProduct.detailPhotosByColor[modalColor] || ""
    : "";
  const modalDetailBase = selectedProduct
    ? selectedProduct.defaultDetailPhoto || ""
    : "";

  const modalGallerySlides = [];
  if (modalFrontExact || modalFrontBase) {
    modalGallerySlides.push({
      key: "front",
      exactPhoto: modalFrontExact,
      basePhoto: modalFrontBase,
    });
  }
  if (modalBackExact || modalBackBase) {
    modalGallerySlides.push({
      key: "back",
      exactPhoto: modalBackExact,
      basePhoto: modalBackBase,
    });
  }
  if (modalDetailExact || modalDetailBase) {
    modalGallerySlides.push({
      key: "detail",
      exactPhoto: modalDetailExact,
      basePhoto: modalDetailBase,
    });
  }
  const safePhotoIndex =
    modalGallerySlides.length > 0
      ? Math.min(modalPhotoIndex, modalGallerySlides.length - 1)
      : 0;
  const activeSlide = modalGallerySlides[safePhotoIndex] || null;

  return (
    <div>
      {holidayActive && (
        <style>{`
          @keyframes lbSnowFall {
            0% {
              transform: translate3d(0, -30px, 0) rotate(0deg);
              opacity: 0;
            }
            10% {
              opacity: 0.78;
            }
            50% {
              transform: translate3d(18px, 50vh, 0) rotate(180deg);
              opacity: 0.72;
            }
            90% {
              opacity: 0.65;
            }
            100% {
              transform: translate3d(-12px, 105vh, 0) rotate(360deg);
              opacity: 0;
            }
          }
          .lb-snow-layer {
            position: fixed;
            inset: 0;
            pointer-events: none;
            overflow: hidden;
            z-index: 9990;
          }
          .lb-snowflake {
            position: fixed;
            top: -30px;
            user-select: none;
            text-shadow: 0 1px 4px rgba(255, 255, 255, 0.95);
            animation-name: lbSnowFall;
            animation-timing-function: linear;
            animation-iteration-count: infinite;
          }
          .lb-holiday-announcement {
            background: linear-gradient(90deg, #1f3524 0%, #5e1f26 50%, #1f3524 100%);
            color: #fbf5ea;
            border-bottom: 1.5px solid #cbb589;
          }
          .lb-holiday-announcement strong {
            color: #f3d999;
          }
          .lb-holiday-hero {
            background: linear-gradient(135deg, #eae4d7 0%, #efe4dc 55%, #e5e8df 100%);
            border-bottom: 1px solid #d5c3a1;
          }
          .lb-holiday-stock {
            background: #5e1f26;
            color: #fbf5ea;
          }
        `}</style>
      )}

      {showSnow && (
        <div className="lb-snow-layer" aria-hidden="true">
          {SNOW_FLAKES.map((flake, idx) => (
            <span
              key={idx}
              className="lb-snowflake"
              style={{
                left: flake.left,
                fontSize: `${flake.size}px`,
                color: flake.color,
                animationDuration: flake.duration,
                animationDelay: flake.delay,
              }}
            >
              {flake.char}
            </span>
          ))}
        </div>
      )}

      <div
        className={`lb-announcement ${
          holidayActive ? "lb-holiday-announcement" : ""
        }`}
      >
        {holidayActive ? (
          <>
            <strong>10% OFF en tu primera compra</strong> · Envíos a todo el Ecuador ✨
          </>
        ) : (
          <>
            <strong>10% OFF en tu primera compra</strong> · Envíos a todo el Ecuador
          </>
        )}
      </div>

      {toastMsg && (
        <div
          style={{
            position: "fixed",
            bottom: 22,
            left: "50%",
            transform: "translateX(-50%)",
            background: "#1c2b21",
            color: "#ffffff",
            padding: "11px 18px",
            fontSize: 12,
            letterSpacing: "0.04em",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            gap: 14,
            boxShadow: "0 8px 24px rgba(0,0,0,0.22)",
            maxWidth: "92vw",
          }}
        >
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => {
              setToastMsg("");
              setOrderSummary(null);
              setBagOpen(true);
            }}
            style={{
              background: "transparent",
              border: "1px solid rgba(255,255,255,0.55)",
              color: "#fff",
              fontSize: 10.5,
              padding: "4px 8px",
              cursor: "pointer",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              whiteSpace: "nowrap",
            }}
          >
            Ver carrito
          </button>
        </div>
      )}

      <header className="lb-header">
        <div className="lb-header-inner">
          <nav className="lb-nav-links">
            {["COLECCIÓN", "DISPONIBLES"].map((tab) => (
              <button
                key={tab}
                className={`lb-nav-btn ${activeNav === tab ? "active" : ""}`}
                onClick={() => setActiveNav(tab)}
              >
                {tab}
              </button>
            ))}
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noreferrer"
              className="lb-nav-btn"
              style={{ textDecoration: "none" }}
            >
              ASESORÍA
            </a>
          </nav>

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

          <div
            className="lb-brand"
            onClick={() => {
              setActiveNav("COLECCIÓN");
              setSelectedSizeFilter("TODAS");
              setSearch("");
            }}
          >
            <span className="lb-brand-desktop">
              LaBody{holidayActive ? " 🎄" : ""}
            </span>
            <span
              className="lb-brand-mobile-lb"
              style={{
                fontSize: 24,
                color: "var(--ink-primary)",
                letterSpacing: "0.08em",
              }}
            >
              LaBody{holidayActive ? " 🎄" : ""}
            </span>
          </div>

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
              onClick={() => {
                setOrderSummary(null);
                setBagOpen(true);
              }}
              aria-label="Carrito"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M6 7h12l1 13H5L6 7z" />
                <path d="M9 7V5a3 3 0 0 1 6 0v2" />
              </svg>
              {totalBagCount > 0 && (
                <span className="lb-icon-badge">{totalBagCount}</span>
              )}
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="lb-search-drawer">
            <div className="lb-search-drawer-inner">
              <input
                type="text"
                placeholder="Buscar modelo, color o talla (ej. DUA, SARA, Negro, M)..."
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

      <section
        className={`lb-split-hero ${holidayActive ? "lb-holiday-hero" : ""}`}
      >
        <div
          className="lb-split-hero-inner"
          style={{ "--hero-img": "url('/hero-portada.jpg')" }}
        >
          <div
            className="lb-hero-copy"
            style={{ position: "relative", overflow: "hidden" }}
          >
            <div
              className="lb-desktop-hero-bg"
              style={{
                position: "absolute",
                inset: 0,
                backgroundImage:
                  "linear-gradient(to right, rgba(235, 230, 220, 0.85), rgba(235, 230, 220, 0.55)), url('/hero-modelo.jpg')",
                backgroundSize: "cover",
                backgroundPosition: "80% center",
                pointerEvents: "none",
                zIndex: 0,
              }}
            />

            <div style={{ position: "relative", zIndex: 1 }}>
              <span
                className="lb-hero-eyebrow"
                style={holidayActive ? { color: "#7a232b" } : undefined}
              >
                {holidayActive
                  ? "🎄 LaBody · Especial Navidad & Fin de Año ✨"
                  : "LaBody · Ecuador"}
              </span>
              <h1 className="lb-hero-title">
                {holidayActive
                  ? "ESPECIAL FIESTAS — BRILLA EN NAVIDAD Y FIN DE AÑO"
                  : "LA SILUETA PERFECTA — COLECCIÓN BODYS"}
              </h1>
              <p className="lb-hero-subtitle">
                {holidayActive
                  ? "El regalo perfecto o tu look ideal para celebrar estas fiestas con elegancia."
                  : "Elegancia, comodidad y estilo."}
              </p>
              <button
                className="lb-btn-whatsapp"
                style={{
                  maxWidth: 250,
                  ...(holidayActive
                    ? {
                        background: "#5e1f26",
                        borderColor: "#5e1f26",
                      }
                    : {}),
                }}
                onClick={() =>
                  document
                    .getElementById("catalogo")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
              >
                {holidayActive ? "🎁 Ver Regalos & Modelos" : "Explorar Modelos"}
              </button>
              <div
                style={{
                  marginTop: 10,
                  fontSize: 11.5,
                  letterSpacing: "0.04em",
                  color: "var(--ink-secondary)",
                }}
              >
                ✨ <strong style={{ color: "var(--ink-primary)", fontWeight: 600 }}>10% OFF en tu primera compra</strong>
              </div>
            </div>
          </div>

          <div className="lb-hero-monogram-panel">
            <div
              className="lb-hero-monogram-big"
              style={{ fontSize: 42, letterSpacing: "0.1em" }}
            >
              LaBody
            </div>
            <div className="lb-hero-monogram-sub">
              {holidayActive
                ? "🎄 Christmas & New Year Edition ✨"
                : "Essentials Collection"}
            </div>
          </div>
        </div>
      </section>

      <main id="catalogo" className="lb-catalog-section">
        <div className="lb-catalog-heading">
          <h2 className="lb-section-title">
            {holidayActive ? "COLECCIÓN BODYS" : "NUESTROS MODELOS"}
          </h2>
          <p className="lb-section-sub">
            {holidayActive
              ? "Elige tu talla y color favorito para regalar o estrenar en estas fiestas"
              : "Elige tu talla y color favorito"}
          </p>
        </div>

        <div className="lb-size-filter-bar">
          {hasAnyActiveOffers && (
            <button
              className={`lb-filter-pill ${activeNav === "OFERTAS" ? "active" : ""}`}
              onClick={() => {
                setActiveNav((prev) => (prev === "OFERTAS" ? "COLECCIÓN" : "OFERTAS"));
              }}
              style={
                activeNav === "OFERTAS"
                  ? { background: "#5e1f26", borderColor: "#5e1f26", color: "#fbf5ea" }
                  : { borderColor: "#c8a9a9", color: "#7a232b" }
              }
            >
              Ofertas
            </button>
          )}
          {["TODAS", "XS", "S", "M", "L", "XL"].map((sz) => (
            <button
              key={sz}
              className={`lb-filter-pill ${
                selectedSizeFilter === sz ? "active" : ""
              }`}
              onClick={() => {
                setSelectedSizeFilter(sz);
                if (sz !== "TODAS") {
                  trackWebEvent("size_select", null, sz);
                }
              }}
            >
              {sz === "TODAS" ? "Todas las tallas" : `Talla ${sz}`}
            </button>
          ))}
        </div>

        {loading ? (
          <p style={{ textAlign: "center", padding: "40px 0", color: "#888" }}>
            Cargando colección...
          </p>
        ) : filteredProducts.length === 0 ? (
          <p style={{ textAlign: "center", padding: "40px 0", color: "#888" }}>
            No se encontraron modelos con ese filtro.
          </p>
        ) : (
          <div className="lb-grid">
            {filteredProducts.map((product) => {
              const matchingColors = getMatchingColors(product);
              const visibleColors =
                selectedSizeFilter !== "TODAS" ||
                activeNav === "DISPONIBLES" ||
                activeNav === "OFERTAS"
                  ? matchingColors
                  : product.colors;

              const savedColor = activeCardColor[product.key];
              const currentColor =
                savedColor && visibleColors.includes(savedColor)
                  ? savedColor
                  : visibleColors[0] || product.colors[0] || "";

              const exactPhoto = product.photosByColor[currentColor] || "";
              const basePhoto = product.defaultPhoto || "";
              const hasAnyPhoto = Boolean(exactPhoto || basePhoto);
              const hex = resolveColorHex(currentColor);
              const colorStock = product.stockByColor[currentColor] || 0;
              const colorPrice =
                product.priceByColor[currentColor] || product.basePrice;

              const availableSizesForColor = product.sizes.filter((sz) =>
                product.variants.some(
                  (v) =>
                    v.color === currentColor &&
                    v.size === sz &&
                    v.stock > 0 &&
                    (activeNav !== "OFERTAS" ||
                      (v.salePrice != null &&
                        v.salePrice > 0 &&
                        v.salePrice < v.price))
                )
              );

              const preferredQuickSize =
                selectedSizeFilter !== "TODAS" &&
                availableSizesForColor.includes(selectedSizeFilter)
                  ? selectedSizeFilter
                  : availableSizesForColor[0] || product.sizes[0];

              return (
                <article
                  key={product.key}
                  className="lb-card"
                  onClick={() => openProductModal(product)}
                >
                  <div className="lb-card-media">
                    {colorStock <= 0 ? (
                      <span className="lb-stock-tag out">Agotado</span>
                    ) : product.saleByColor[currentColor] ? (
                      <span
                        className="lb-stock-tag"
                        style={{ background: "#5e1f26", color: "#fbf5ea" }}
                      >
                        Oferta
                      </span>
                    ) : (
                      <span
                        className={`lb-stock-tag ${
                          holidayActive ? "lb-holiday-stock" : ""
                        }`}
                      >
                        {holidayActive ? "🎄 En Stock" : "En Stock"}
                      </span>
                    )}

                    {hasAnyPhoto ? (
                      <DynamicGarmentPhoto
                        key={`${product.key}-${currentColor}`}
                        exactPhoto={exactPhoto}
                        basePhoto={basePhoto}
                        targetHex={hex}
                        alt={`${product.displayName} ${currentColor}`}
                        className="lb-card-img lb-photo-fade"
                      />
                    ) : (
                      <div className="lb-garment-stage">
                        <div className="lb-stage-header">
                          <span>LaBody</span>
                          <span>{product.garment}</span>
                        </div>
                        <div className="lb-stage-center">
                          <div
                            className="lb-stage-swatch-ring"
                            style={{ backgroundColor: hex }}
                          />
                          <div className="lb-stage-model">{product.model}</div>
                          <div className="lb-stage-color-name">
                            {currentColor}
                          </div>
                        </div>
                        <div className="lb-stage-footer">ECUADOR</div>
                      </div>
                    )}

                    {colorStock > 0 && (
                      <div
                        className="lb-card-overlay-actions"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          className="lb-overlay-btn"
                          onClick={() =>
                            addItemToBag(
                              product,
                              currentColor,
                              preferredQuickSize
                            )
                          }
                        >
                          AGREGAR AL CARRITO +
                        </button>
                        <button
                          className="lb-overlay-btn"
                          onClick={() => openProductModal(product)}
                        >
                          ELEGIR TALLA / PAYPHONE
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="lb-card-name-line">
                    <strong>{product.displayName}</strong> — {currentColor}
                  </div>

                  <div
                    className="lb-swatches"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {visibleColors.map((c) => (
                      <button
                        key={c}
                        type="button"
                        title={c}
                        aria-label={`Color ${c}`}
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

                  {(() => {
                    const offerVariant = product.variants.find(
                      (v) =>
                        v.color === currentColor &&
                        v.stock > 0 &&
                        v.salePrice != null &&
                        v.salePrice > 0 &&
                        v.salePrice < v.price
                    );
                    if (activeNav === "OFERTAS" && offerVariant) {
                      return (
                        <div className="lb-card-price" style={{ display: "flex", alignItems: "baseline", gap: 6, justifyContent: "center" }}>
                          <span style={{ color: "#7a232b", fontWeight: 600 }}>
                            ${offerVariant.salePrice.toFixed(2)}
                          </span>
                          <span style={{ fontSize: 11, color: "var(--ink-muted)", textDecoration: "line-through", fontWeight: 400 }}>
                            ${offerVariant.price.toFixed(2)}
                          </span>
                        </div>
                      );
                    }
                    return (
                      <div className="lb-card-price">
                        ${colorPrice.toFixed(2)}
                      </div>
                    );
                  })()}
                  <div className="lb-card-sizes">
                    Tallas:{" "}
                    {availableSizesForColor.length > 0
                      ? availableSizesForColor.join(" · ")
                      : "Agotado en este color"}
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

            <div
              className="lb-modal-media"
              style={{ position: "relative", touchAction: "pan-y" }}
              onTouchStart={(e) => {
                if (modalGallerySlides.length <= 1) return;
                touchStartXRef.current = e.touches[0].clientX;
              }}
              onTouchEnd={(e) => {
                if (
                  modalGallerySlides.length <= 1 ||
                  touchStartXRef.current === null
                ) {
                  return;
                }
                const diff = e.changedTouches[0].clientX - touchStartXRef.current;
                touchStartXRef.current = null;
                if (Math.abs(diff) < 35) return;
                if (diff < 0) {
                  setModalPhotoIndex((prev) =>
                    prev + 1 >= modalGallerySlides.length ? 0 : prev + 1
                  );
                } else {
                  setModalPhotoIndex((prev) =>
                    prev - 1 < 0 ? modalGallerySlides.length - 1 : prev - 1
                  );
                }
              }}
            >
              {activeSlide ? (
                <DynamicGarmentPhoto
                  key={`modal-${selectedProduct.key}-${modalColor}-${activeSlide.key}`}
                  exactPhoto={activeSlide.exactPhoto}
                  basePhoto={activeSlide.basePhoto}
                  targetHex={resolveColorHex(modalColor)}
                  alt={`${selectedProduct.displayName} ${modalColor}`}
                  className="lb-photo-fade"
                  style={
                    activeSlide.key === "detail"
                      ? {
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          objectPosition: "center center",
                          backgroundColor: "#e8eaed",
                          padding: 0,
                        }
                      : undefined
                  }
                />
              ) : (
                <div className="lb-garment-stage">
                  <div className="lb-stage-header">
                    <span>LaBody</span>
                    <span>{selectedProduct.garment}</span>
                  </div>
                  <div className="lb-stage-center">
                    <div
                      className="lb-stage-swatch-ring"
                      style={{
                        width: 64,
                        height: 64,
                        backgroundColor: resolveColorHex(modalColor),
                      }}
                    />
                    <div className="lb-stage-model">
                      {selectedProduct.model}
                    </div>
                    <div className="lb-stage-color-name">{modalColor}</div>
                  </div>
                  <div className="lb-stage-footer">ECUADOR</div>
                </div>
              )}

              {modalGallerySlides.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Foto anterior"
                    onClick={() =>
                      setModalPhotoIndex((prev) =>
                        prev - 1 < 0 ? modalGallerySlides.length - 1 : prev - 1
                      )
                    }
                    style={{
                      position: "absolute",
                      left: 10,
                      top: "50%",
                      transform: "translateY(-50%)",
                      width: 32,
                      height: 32,
                      borderRadius: "50%",
                      border: "1px solid rgba(0,0,0,0.08)",
                      background: "rgba(255,255,255,0.82)",
                      color: "var(--ink-primary)",
                      fontSize: 18,
                      lineHeight: 1,
                      display: "grid",
                      placeItems: "center",
                      cursor: "pointer",
                      zIndex: 4,
                      padding: 0,
                    }}
                  >
                    ‹
                  </button>

                  <button
                    type="button"
                    aria-label="Siguiente foto"
                    onClick={() =>
                      setModalPhotoIndex((prev) =>
                        prev + 1 >= modalGallerySlides.length ? 0 : prev + 1
                      )
                    }
                    style={{
                      position: "absolute",
                      right: 10,
                      top: "50%",
                      transform: "translateY(-50%)",
                      width: 32,
                      height: 32,
                      borderRadius: "50%",
                      border: "1px solid rgba(0,0,0,0.08)",
                      background: "rgba(255,255,255,0.82)",
                      color: "var(--ink-primary)",
                      fontSize: 18,
                      lineHeight: 1,
                      display: "grid",
                      placeItems: "center",
                      cursor: "pointer",
                      zIndex: 4,
                      padding: 0,
                    }}
                  >
                    ›
                  </button>

                  <div
                    style={{
                      position: "absolute",
                      bottom: 12,
                      left: "50%",
                      transform: "translateX(-50%)",
                      display: "flex",
                      alignItems: "center",
                      gap: 7,
                      zIndex: 4,
                    }}
                  >
                    {modalGallerySlides.map((slide, idx) => {
                      const active = idx === safePhotoIndex;
                      return (
                        <button
                          key={slide.key}
                          type="button"
                          aria-label={`Ver foto ${idx + 1}`}
                          onClick={() => setModalPhotoIndex(idx)}
                          style={{
                            width: active ? 18 : 7,
                            height: 7,
                            borderRadius: 999,
                            border: "none",
                            background: active
                              ? "var(--ink-primary)"
                              : "rgba(255,255,255,0.75)",
                            boxShadow: "0 1px 3px rgba(0,0,0,0.25)",
                            cursor: "pointer",
                            padding: 0,
                            transition: "all 0.2s ease",
                          }}
                        />
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <div className="lb-modal-body">
              <h3 className="lb-modal-title">{selectedProduct.displayName}</h3>
              <div className="lb-modal-price" style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                <span style={modalIsOnSale ? { color: "#7a232b" } : undefined}>
                  ${modalActivePrice.toFixed(2)}
                </span>
                {modalIsOnSale && (
                  <span
                    style={{
                      fontSize: 13,
                      color: "var(--ink-muted)",
                      textDecoration: "line-through",
                      fontWeight: 400,
                    }}
                  >
                    ${modalRegularPrice.toFixed(2)}
                  </span>
                )}
              </div>

              <div className="lb-modal-meta">
                Color: <strong>{modalColor}</strong>
              </div>
              <div className="lb-swatches" style={{ marginBottom: 16 }}>
                {(modalDisplayColors.length > 0
                  ? modalDisplayColors
                  : selectedProduct.colors
                ).map((c) => (
                  <button
                    key={c}
                    type="button"
                    title={c}
                    aria-label={`Color ${c}`}
                    className={`lb-swatch ${
                      modalColor === c ? "active" : ""
                    }`}
                    style={{
                      width: 24,
                      height: 24,
                      backgroundColor: resolveColorHex(c),
                    }}
                    onClick={() => {
                      setModalColor(c);
                      setModalPhotoIndex(0);
                      const preferredSz =
                        selectedSizeFilter !== "TODAS" &&
                        selectedProduct.variants.some(
                          (v) =>
                            v.color === c &&
                            v.size === selectedSizeFilter &&
                            v.stock > 0
                        )
                          ? selectedSizeFilter
                          : selectedProduct.variants.find(
                              (v) => v.color === c && v.stock > 0
                            )?.size ||
                            selectedProduct.sizes[0] ||
                            "M";
                      setModalSize(preferredSz);
                    }}
                  />
                ))}
              </div>

              <div className="lb-size-row" style={{ marginBottom: showSizeTable ? 10 : 22 }}>
                <span style={{ fontSize: 12, fontWeight: 600 }}>Talla:</span>
                {selectedProduct.sizes
                  .filter((sz) => {
                    if (activeNav !== "OFERTAS") return true;
                    return selectedProduct.variants.some(
                      (v) =>
                        v.color === modalColor &&
                        v.size === sz &&
                        v.stock > 0 &&
                        v.salePrice != null &&
                        v.salePrice > 0 &&
                        v.salePrice < v.price
                    );
                  })
                  .map((sz) => {
                  const variant = selectedProduct.variants.find(
                    (v) => v.color === modalColor && v.size === sz
                  );
                  const hasStock = variant && variant.stock > 0;
                  return (
                    <button
                      key={sz}
                      disabled={!hasStock}
                      className={`lb-size-chip ${
                        modalSize === sz ? "selected" : ""
                      }`}
                      onClick={() => {
                        setModalSize(sz);
                        trackWebEvent("size_select", selectedProduct.model, sz);
                      }}
                    >
                      {sz}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setShowSizeTable((v) => !v)}
                  style={{
                    background: "none",
                    border: "none",
                    borderBottom: "1px solid var(--ink-secondary)",
                    color: "var(--ink-secondary)",
                    fontSize: 11,
                    cursor: "pointer",
                    padding: "0 0 1px",
                    marginLeft: "auto",
                  }}
                >
                  {showSizeTable ? "Ocultar medidas" : "Tabla de tallas"}
                </button>
              </div>

              {showSizeTable && (
                <div
                  style={{
                    background: "var(--bg-ivory)",
                    border: "1px solid var(--border-light)",
                    padding: "10px 12px",
                    marginBottom: 18,
                    fontSize: 11,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      color: "var(--ink-muted)",
                      fontSize: 9.5,
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                      marginBottom: 6,
                    }}
                  >
                    <span>Medidas en cm</span>
                    <span>Contorno</span>
                  </div>
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      textAlign: "center",
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          borderBottom: "1px solid var(--border-light)",
                          fontSize: 9.5,
                          letterSpacing: "0.1em",
                          color: "var(--ink-secondary)",
                        }}
                      >
                        <th style={{ textAlign: "left", padding: "4px 2px" }}>TALLA</th>
                        <th style={{ padding: "4px 2px" }}>PECHO</th>
                        <th style={{ padding: "4px 2px" }}>CINTURA</th>
                        <th style={{ padding: "4px 2px" }}>CADERA</th>
                      </tr>
                    </thead>
                    <tbody>
                      {SIZE_CHART.map((row) => (
                        <tr
                          key={row.size}
                          style={{
                            borderBottom: "1px solid rgba(0,0,0,0.04)",
                            background:
                              modalSize === row.size
                                ? "rgba(35, 56, 39, 0.08)"
                                : "transparent",
                            fontWeight: modalSize === row.size ? 600 : 400,
                          }}
                        >
                          <td style={{ textAlign: "left", padding: "5px 2px", fontWeight: 600 }}>
                            {row.size}
                          </td>
                          <td style={{ padding: "5px 2px" }}>{row.chest}</td>
                          <td style={{ padding: "5px 2px" }}>{row.waist}</td>
                          <td style={{ padding: "5px 2px" }}>{row.hip}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div
                style={{
                  fontSize: 11.5,
                  color: "var(--ink-secondary)",
                  marginBottom: 10,
                  letterSpacing: "0.02em",
                }}
              >
                ✨ <strong style={{ color: "var(--ink-primary)", fontWeight: 600 }}>10% OFF en tu primera compra</strong>
              </div>

              <div className="lb-modal-cta-stack">
                <button
                  className="lb-btn-whatsapp"
                  disabled={
                    !modalActiveVariant || (modalActiveVariant.stock || 0) <= 0
                  }
                  onClick={() =>
                    addItemToBag(selectedProduct, modalColor, modalSize)
                  }
                >
                  {modalActiveVariant && modalActiveVariant.stock > 0
                    ? "AGREGAR AL CARRITO"
                    : "AGOTADO EN ESTE COLOR / TALLA"}
                </button>
              </div>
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
              <span className="lb-drawer-title">
                CARRITO DE COMPRAS ({totalBagCount})
              </span>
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
              {feedbackMsg && (
                <div
                  style={{
                    background: "#faf6f0",
                    border: "1px solid #d8c7b0",
                    color: "#4e3629",
                    fontSize: 11.5,
                    padding: "9px 12px",
                    marginBottom: 14,
                    lineHeight: 1.4,
                  }}
                >
                  {feedbackMsg}
                </div>
              )}

              {orderSummary ? (
                <div
                  style={{
                    background: "#f8f7f4",
                    border: "1px solid #dedad0",
                    padding: "20px 16px",
                    textAlign: "center",
                    marginTop: 12,
                  }}
                >
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 700,
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                      color: "#1c2b21",
                      marginBottom: 8,
                    }}
                  >
                    {orderSummary.payphoneUrl
                      ? "Completa tu pago ✨"
                      : "¡Gracias por tu compra! ✨"}
                  </div>
                  <div
                    style={{
                      fontSize: 11.5,
                      color: "#6b655c",
                      marginBottom: 10,
                    }}
                  >
                    {orderSummary.payphoneUrl
                      ? `Referencia${orderSummary.orderTag} · Pendiente de pago`
                      : `Pedido${orderSummary.orderTag} registrado`}
                  </div>
                  <p
                    style={{
                      fontSize: 12,
                      color: "#444",
                      lineHeight: 1.55,
                      marginBottom: 16,
                    }}
                  >
                    {orderSummary.method === "PayPhone"
                      ? orderSummary.payphoneUrl
                        ? "Toca el botón naranja de abajo para completar tu pago de forma segura en PayPhone."
                        : "Muchas gracias por confiar en LaBody.EC. En breve alguien de nuestro equipo se comunicará contigo por WhatsApp para coordinar la entrega de tu pedido."
                      : "Tu orden ya quedó reservada una sola vez. En breve nos comunicaremos contigo por WhatsApp para coordinar la entrega."}
                  </p>

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    {orderSummary.payphoneUrl && (
                      <a
                        href={orderSummary.payphoneUrl}
                        target="_blank"
                        rel="noopener"
                        className="lb-btn-paypal"
                        style={{
                          textDecoration: "none",
                          display: "flex",
                          justifyContent: "center",
                          alignItems: "center",
                          gap: 8,
                          background: "#FF6B00",
                          borderColor: "#FF6B00",
                          color: "#FFFFFF",
                        }}
                      >
                        <PayPhoneLogoIcon size={20} />
                        <span>IR A PAGAR EN PAYPHONE</span>
                      </a>
                    )}

                    <a
                      href={orderSummary.waUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="lb-btn-whatsapp"
                      style={{
                        textDecoration: "none",
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <WhatsAppLogoIcon size={16} />
                      <span>
                        {orderSummary.method === "PayPhone"
                          ? "COORDINAR POR WHATSAPP"
                          : "ABRIR PEDIDO EN WHATSAPP"}
                      </span>
                    </a>

                    <a
                      href={orderSummary.mailUrl}
                      className="lb-nav-btn"
                      style={{
                        textDecoration: "none",
                        border: "1px solid #ccc",
                        padding: "10px",
                        fontSize: 11,
                        textAlign: "center",
                      }}
                    >
                      ✉ ENVIAR COPIA AL CORREO
                    </a>
                  </div>
                </div>
              ) : bag.length === 0 ? (
                <p
                  style={{
                    color: "#888",
                    fontSize: 12.5,
                    textAlign: "center",
                    marginTop: 40,
                  }}
                >
                  Tu carrito de compras está vacío.
                </p>
              ) : (
                <>
                  {bag.map((item) => {
                    const isAtMax = item.maxStock && item.qty >= item.maxStock;
                    return (
                      <div key={item.itemKey} className="lb-bag-item">
                        {item.exactPhoto || item.basePhoto ? (
                          <DynamicGarmentPhoto
                            exactPhoto={item.exactPhoto}
                            basePhoto={item.basePhoto}
                            targetHex={resolveColorHex(item.color)}
                            alt={item.displayName}
                            style={{
                              width: 46,
                              height: 58,
                              objectFit: "cover",
                              border: "1px solid var(--border-light)",
                            }}
                          />
                        ) : (
                          <div className="lb-bag-swatch-box">
                            <span
                              style={{
                                width: 18,
                                height: 18,
                                borderRadius: "50%",
                                backgroundColor: resolveColorHex(item.color),
                                border: "1px solid rgba(0,0,0,0.2)",
                              }}
                            />
                            <span style={{ fontSize: 8, fontWeight: 600 }}>
                              {item.model}
                            </span>
                          </div>
                        )}

                        <div className="lb-bag-item-info">
                          <h4>{item.displayName}</h4>
                          <p>
                            Talla {item.size} · {item.color}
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
                              disabled={isAtMax}
                              style={
                                isAtMax
                                  ? { opacity: 0.35, cursor: "default" }
                                  : undefined
                              }
                              onClick={() => updateQty(item.itemKey, 1)}
                            >
                              +
                            </button>
                            {isAtMax && (
                              <span
                                style={{
                                  fontSize: 10.5,
                                  color: "#8a7a66",
                                  marginLeft: 6,
                                  fontStyle: "italic",
                                }}
                              >
                                Última disponible
                              </span>
                            )}
                          </div>
                        </div>

                        <div style={{ fontSize: 12, fontWeight: 600, textAlign: "right" }}>
                          <div style={item.isOnSale ? { color: "#7a232b" } : undefined}>
                            ${(item.price * item.qty).toFixed(2)}
                          </div>
                          {item.isOnSale && item.originalPrice > item.price && (
                            <div
                              style={{
                                fontSize: 10,
                                color: "var(--ink-muted)",
                                textDecoration: "line-through",
                                fontWeight: 400,
                              }}
                            >
                              ${(item.originalPrice * item.qty).toFixed(2)}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  <div className="lb-checkout-inputs">
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                        color: "#555",
                        marginBottom: 4,
                      }}
                    >
                      Datos para tu entrega
                    </div>
                    <input
                      className="lb-input"
                      placeholder="Tu nombre completo *"
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        if (feedbackMsg) setFeedbackMsg("");
                      }}
                    />
                    <input
                      className="lb-input"
                      placeholder="Tu WhatsApp * (ej. 0991234567)"
                      value={customerPhone}
                      onChange={(e) => {
                        setCustomerPhone(e.target.value);
                        if (feedbackMsg) setFeedbackMsg("");
                      }}
                    />
                    <input
                      className="lb-input"
                      type="email"
                      placeholder="Tu correo electrónico (para comprobante)"
                      value={customerEmail}
                      onChange={(e) => {
                        setCustomerEmail(e.target.value);
                        if (feedbackMsg) setFeedbackMsg("");
                      }}
                    />

                    {/* Selector elegante a prueba de errores */}
                    <div style={{ marginTop: 6 }}>
                      <div
                        style={{
                          fontSize: 10.5,
                          fontWeight: 600,
                          letterSpacing: "0.08em",
                          textTransform: "uppercase",
                          color: "#555",
                          marginBottom: 6,
                        }}
                      >
                        Tipo de entrega *
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {[
                          {
                            id: "local",
                            title: "Envío en Guayaquil",
                            desc: "Solo dentro de Guayaquil",
                            price: isFreeShippingUnlocked ? "Gratis" : "$3.00",
                          },
                          {
                            id: "national",
                            title: "Fuera de Guayaquil",
                            desc: "Samborondón, Daule y otras ciudades",
                            price: isFreeShippingUnlocked ? "Gratis" : "$5.00",
                          },
                          {
                            id: "pickup",
                            title: "Retiro personal",
                            desc: "Coordinamos punto de entrega",
                            price: "Gratis",
                          },
                        ].map((opt) => {
                          const active = shippingMode === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setShippingMode(opt.id);
                                if (opt.id === "pickup") {
                                  setCustomerCity("Retiro personal");
                                } else if (customerCity === "Retiro personal") {
                                  setCustomerCity(opt.id === "local" ? "Guayaquil" : "");
                                }
                                if (feedbackMsg) setFeedbackMsg("");
                              }}
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                width: "100%",
                                textAlign: "left",
                                padding: "10px 12px",
                                background: active ? "#f2f5f2" : "#ffffff",
                                border: active
                                  ? "1.5px solid #233827"
                                  : "1px solid #dedad0",
                                cursor: "pointer",
                                transition: "all 0.15s ease",
                              }}
                            >
                              <div>
                                <div
                                  style={{
                                    fontSize: 12,
                                    fontWeight: active ? 600 : 500,
                                    color: "#1c2b21",
                                  }}
                                >
                                  {active ? "● " : "○ "}
                                  {opt.title}
                                </div>
                                <div
                                  style={{
                                    fontSize: 10.5,
                                    color: "#777",
                                    marginLeft: 14,
                                    marginTop: 1,
                                  }}
                                >
                                  {opt.desc}
                                </div>
                              </div>
                              <div
                                style={{
                                  fontSize: 12,
                                  fontWeight: 600,
                                  color: opt.price === "Gratis" ? "#234d2c" : "#1c2b21",
                                  whiteSpace: "nowrap",
                                  marginLeft: 8,
                                }}
                              >
                                {opt.price}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {shippingMode && shippingMode !== "pickup" && (
                      <>
                        <input
                          className="lb-input"
                          placeholder={
                            shippingMode === "local"
                              ? "Ciudad * (Guayaquil)"
                              : "Ciudad / Provincia *"
                          }
                          value={customerCity}
                          onChange={(e) => {
                            setCustomerCity(e.target.value);
                            if (feedbackMsg) setFeedbackMsg("");
                          }}
                        />
                        <input
                          className="lb-input"
                          placeholder="Dirección de entrega o referencia *"
                          value={customerAddress}
                          onChange={(e) => {
                            setCustomerAddress(e.target.value);
                            if (feedbackMsg) setFeedbackMsg("");
                          }}
                        />
                      </>
                    )}
                  </div>

                  {isFirstPurchaseEligible ? (
                    <div
                      style={{
                        marginTop: 10,
                        padding: "8px 11px",
                        background: "#edf3ee",
                        border: "1px solid #b9cdb9",
                        color: "#1f3a25",
                        fontSize: 11,
                        lineHeight: 1.4,
                      }}
                    >
                      ✨ <strong>10% OFF primera compra (solo con PayPhone)</strong> · Ahorras{" "}
                      <strong>${firstPurchaseDiscount.toFixed(2)}</strong>
                    </div>
                  ) : (
                    <div
                      style={{
                        marginTop: 10,
                        padding: "8px 11px",
                        background: "var(--bg-ivory)",
                        border: "1px solid var(--border-light)",
                        color: "var(--ink-secondary)",
                        fontSize: 11,
                        lineHeight: 1.4,
                      }}
                    >
                      {checkingFirstPurchase
                        ? "Verificando beneficio de primera compra..."
                        : "✨ Primera compra: 10% OFF pagando con PayPhone."}
                    </div>
                  )}

                  <div
                    style={{
                      marginTop: 6,
                      fontSize: 10.5,
                      color: isFreeShippingUnlocked ? "#234d2c" : "var(--ink-muted)",
                      lineHeight: 1.45,
                      paddingLeft: 2,
                    }}
                  >
                    {isFreeShippingUnlocked
                      ? "✓ Envío gratis activado en este pedido"
                      : `✓ Envío gratis desde $${FREE_SHIPPING_THRESHOLD} · Reserva inmediata`}
                  </div>
                </>
              )}
            </div>

            {bag.length > 0 && !orderSummary && (
              <div className="lb-drawer-footer">
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 5,
                    marginBottom: 4,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 12,
                      color: "var(--ink-secondary)",
                    }}
                  >
                    <span>Subtotal prendas</span>
                    <span>${subtotal.toFixed(2)}</span>
                  </div>
                  {firstPurchaseDiscount > 0 && (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 12,
                        color: "#234d2c",
                        fontWeight: 600,
                      }}
                    >
                      <span>Descuento 1ra compra (10% · PayPhone)</span>
                      <span>-${firstPurchaseDiscount.toFixed(2)}</span>
                    </div>
                  )}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 12,
                      color:
                        shippingMode &&
                        !shippingInfo.isPickup &&
                        shippingInfo.isFreeByThreshold
                          ? "#234d2c"
                          : "var(--ink-secondary)",
                      fontWeight:
                        shippingMode &&
                        !shippingInfo.isPickup &&
                        shippingInfo.isFreeByThreshold
                          ? 600
                          : 400,
                    }}
                  >
                    <span>
                      {!shippingMode
                        ? "Entrega"
                        : shippingInfo.isPickup
                        ? "Retiro personal"
                        : `Envío (${shippingInfo.isLocal ? "Guayaquil" : "Fuera de GYE"})`}
                    </span>
                    <span>
                      {!shippingMode
                        ? "Por elegir"
                        : shippingInfo.cost === 0 && !shippingInfo.isPickup
                        ? "Gratis"
                        : `$${shippingInfo.cost.toFixed(2)}`}
                    </span>
                  </div>
                  <div
                    className="lb-subtotal-row"
                    style={{
                      borderTop: "1px solid var(--border-light)",
                      paddingTop: 7,
                      marginTop: 2,
                      fontSize: 14,
                    }}
                  >
                    <span>Total a pagar</span>
                    <span>${grandTotal.toFixed(2)}</span>
                  </div>
                </div>
                <button
                  className="lb-btn-whatsapp"
                  disabled={submitting}
                  onClick={() => processCheckout("WhatsApp")}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                  }}
                >
                  <WhatsAppLogoIcon size={18} />
                  <span>
                    {submitting
                      ? "Reservando..."
                      : `Pedir por WhatsApp ($${whatsappGrandTotal.toFixed(2)})`}
                  </span>
                </button>
                <button
                  className="lb-btn-paypal"
                  disabled={submitting}
                  onClick={() => processCheckout("PayPhone")}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    background: "#FF6B00",
                    borderColor: "#FF6B00",
                    color: "#FFFFFF",
                  }}
                >
                  <PayPhoneLogoIcon size={20} />
                  <span>
                    {submitting
                      ? "Procesando..."
                      : `Pagar con PayPhone ($${grandTotal.toFixed(2)})`}
                  </span>
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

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
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "1px solid var(--border-light)",
                paddingBottom: 14,
              }}
            >
              <span
                style={{
                  fontFamily: "var(--serif)",
                  fontSize: 22,
                  letterSpacing: "0.08em",
                }}
              >
                LaBody
              </span>
              <button
                style={{
                  background: "none",
                  border: "none",
                  fontSize: 16,
                  cursor: "pointer",
                }}
                onClick={() => setMobileMenuOpen(false)}
              >
                ✕
              </button>
            </div>

            {[
              "COLECCIÓN",
              "DISPONIBLES",
              ...(hasAnyActiveOffers ? ["OFERTAS"] : []),
            ].map((tab) => (
              <button
                key={tab}
                className={`lb-nav-btn ${activeNav === tab ? "active" : ""}`}
                style={{
                  textAlign: "left",
                  fontSize: 12,
                  ...(tab === "OFERTAS" ? { color: "#7a232b", fontWeight: 600 } : {}),
                }}
                onClick={() => {
                  setActiveNav(tab);
                  setMobileMenuOpen(false);
                }}
              >
                {tab}
              </button>
            ))}

            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noreferrer"
              className="lb-nav-btn"
              style={{ textDecoration: "none", fontSize: 12 }}
            >
              INSTAGRAM
            </a>

            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noreferrer"
              className="lb-nav-btn"
              style={{ textDecoration: "none", fontSize: 12 }}
            >
              ASESORÍA WHATSAPP
            </a>
          </div>
        </div>
      )}

      <footer
        className="lb-footer"
        style={
          holidayActive
            ? {
                background: "linear-gradient(180deg, #f8f6f1 0%, #efe6df 100%)",
                borderTop: "1px solid #d5c3a1",
              }
            : undefined
        }
      >
        <div className="lb-footer-brand">LaBody</div>
        <div
          style={{
            fontSize: "11px",
            letterSpacing: "0.05em",
            color: "var(--ink-secondary)",
            marginTop: "8px",
          }}
        >
          Envío gratis desde <strong style={{ color: "var(--ink-primary)", fontWeight: 600 }}>$40</strong> · Aceptamos tarjeta de crédito y débito
        </div>
        {holidayActive && (
          <div
            style={{
              fontSize: "10.5px",
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: "#7a232b",
              fontWeight: 600,
              marginTop: "2px",
            }}
          >
            Especial Navidad &amp; Fin de Año ✨
          </div>
        )}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: 18,
            margin: "12px 0 14px",
          }}
        >
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noreferrer"
            className="lb-icon-btn"
            aria-label="Instagram"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
            </svg>
          </a>
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}`}
            target="_blank"
            rel="noreferrer"
            className="lb-icon-btn"
            aria-label="WhatsApp"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
            </svg>
          </a>
        </div>
        <div className="lb-footer-copy">
          {holidayActive
            ? `🎄 ¡Feliz Navidad y Próspero Año Nuevo! · © ${new Date().getFullYear()} LaBody Ecuador`
            : `© ${new Date().getFullYear()} LaBody Ecuador · Todos los derechos reservados`}
        </div>
      </footer>
    </div>
  );
}
